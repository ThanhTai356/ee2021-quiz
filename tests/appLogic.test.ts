import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { assembleDataset } from '../src/lib/dataLoader';
import { buildSessionQueue, createDefaultFilter, filterQuestions, getWrongAndDueIds } from '../src/lib/filters';
import {
  applyRatingToProgress,
  createInitialState,
  exportProgressJson,
  mergeProgressMaps,
  validateImportProgressJson,
} from '../src/lib/storage';
import { resolveSwitchingConduction } from '../src/lib/switchingHelper';
import { resolveWaveform } from '../src/lib/waveformEngine';
import { matchesSearchQuery } from '../src/lib/search';
import type { WaveformSampleRecord } from '../src/types';

const DATA_DIR = path.resolve(__dirname, '../public/data');

function loadDataset() {
  const names = [
    'formulas',
    'circuits',
    'switching_states',
    'waveforms',
    'harmonic_tables',
    'theory_questions',
    'formula_questions',
    'circuit_questions',
    'switching_questions',
    'waveform_questions',
    'source_exercises',
    'calculation_templates',
    'personal_mistakes',
    'sources',
    'unverified_notes',
    'validation_summary',
  ];
  const raw: Record<string, unknown> = {};
  for (const name of names) {
    raw[name] = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${name}.json`), 'utf8'));
  }
  const samplesArr = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, 'waveform_samples.json'), 'utf8'),
  ) as WaveformSampleRecord[];
  const samplesMap = new Map(samplesArr.map((s) => [s.waveform_id, s]));
  return { dataset: assembleDataset(raw), samplesMap };
}

describe('Filters, Queue deduplication, SRS, Import/Export, Switching & Waveforms', () => {
  const { dataset, samplesMap } = loadDataset();

  it('intersects independent mode and chapter/topology filters accurately without padding queue size', () => {
    const f = {
      ...createDefaultFilter(),
      mode: 'waveform' as const,
      chapters: ['DC-AC'],
      topologies: ['inv_h'],
      sessionSize: 50 as const,
    };
    const matched = filterQuestions(dataset.allQuestions, f);
    expect(matched.length).toBe(3); // square, bipolar, unipolar
    const queue = buildSessionQueue(matched, {}, 50);
    // Must NEVER pad 3 items to 50, and IDs must be unique
    expect(queue.length).toBe(3);
    expect(new Set(queue).size).toBe(3);

    // Method 'all' includes 'general' records; P3 excluded by default
    const defaultMatched = filterQuestions(dataset.allQuestions, createDefaultFilter());
    expect(defaultMatched.some((q) => q.method === 'general')).toBe(true);
    expect(defaultMatched.every((q) => q.priority !== 'P3')).toBe(true);

    // Enabling P3 reveals P3 records
    const withP3 = filterQuestions(dataset.allQuestions, { ...createDefaultFilter(), includeP3: true });
    expect(withP3.some((q) => q.priority === 'P3')).toBe(true);
  });

  it('applies SRS intervals correctly (guessed never mastered; wrong prioritized)', () => {
    const q = dataset.allQuestions[0];
    const t0 = 1_700_000_000_000;
    const DAY = 86_400_000;

    const r1 = applyRatingToProgress(undefined, q, 'correct', t0);
    expect(r1.streak).toBe(1);
    expect(r1.due).toBe(t0 + 1 * DAY);

    const r2 = applyRatingToProgress(r1, q, 'correct', t0);
    expect(r2.streak).toBe(2);
    expect(r2.due).toBe(t0 + 3 * DAY);

    const r3 = applyRatingToProgress(r2, q, 'correct', t0);
    expect(r3.streak).toBe(3);
    expect(r3.due).toBe(t0 + 7 * DAY);

    // Guessed must NOT count as mastered (resets streak to 0)
    const rGuess = applyRatingToProgress(r3, q, 'guessed', t0);
    expect(rGuess.streak).toBe(0);
    expect(rGuess.guessed).toBe(1);

    const rWrong = applyRatingToProgress(r3, q, 'wrong', t0);
    expect(rWrong.streak).toBe(0);
    expect(rWrong.wrong).toBe(1);

    const wrongIds = getWrongAndDueIds(dataset, { [q.id]: rWrong }, t0);
    expect(wrongIds).toContain(q.id);
  });

  it('exports, validates, and merges progress JSON safely', () => {
    const q = dataset.allQuestions[0];
    const st = createInitialState();
    st.progress[q.id] = applyRatingToProgress(undefined, q, 'correct', 1000);
    const json = exportProgressJson(st);

    const validIds = new Set(dataset.allQuestions.map((x) => x.id));
    const parsed = validateImportProgressJson(json, validIds);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.count).toBe(1);
      const merged = mergeProgressMaps({}, parsed.progress);
      expect(merged[q.id].correct).toBe(1);
    }

    const bad = validateImportProgressJson('{"schemaVersion":99}', validIds);
    expect(bad.ok).toBe(false);
  });

  it('distinguishes gate ON from actual transistor vs diode conduction based on current sign', () => {
    const st100 = dataset.statesById.get('S-inv_3y-100')!;
    // Gate upper_bits=[1,0,0]: S1, S6, S2 are gated.
    // If iA < 0 (entering pole A), D1 conducts (NOT S1!), while S1 only has gate!
    const res = resolveSwitchingConduction(st100, [-1, 1, -1]);
    expect(res.gatedSwitches).toEqual(['S1', 'S6', 'S2']);
    expect(res.conductingDevices).toEqual(['D1', 'D6', 'S2']);
  });

  it('uses WS sample when params match, falls back to W algorithm when params differ, and inverts HK241 O-A', () => {
    const wBuck = dataset.waveformsById.get('W-buck-ccm')!;
    const fromSample = resolveWaveform(wBuck, samplesMap);
    expect(fromSample.source).toBe('sample');

    const customBuck = resolveWaveform(wBuck, samplesMap, { Vs: 36, D: 0.25, L: 0.0022, C: 0.00022, fs: 20000, R: 12 });
    expect(customBuck.source).toBe('algorithm');
    expect(customBuck.signals.vL.values[0]).toBeCloseTo(27, 3); // Vs - Vo = 36 - 9 = 27 V

    // W-ac_ssr-burst has no WS sample -> generated by algorithm cleanly
    const wBurst = dataset.waveformsById.get('W-ac_ssr-burst')!;
    const burstWf = resolveWaveform(wBurst, samplesMap);
    expect(burstWf.source).toBe('algorithm');
    expect(burstWf.signals.uo.values.length).toBeGreaterThan(100);

    // HK241 half-bridge polarity inversion O-A
    const wHalf = dataset.waveformsById.get('W-inv_half-spwm')!;
    const genericHalf = resolveWaveform(wHalf, samplesMap);
    const hk241Half = resolveWaveform(wHalf, samplesMap, undefined, { invertHalfBridgePolarity: true });
    expect(hk241Half.signals.uo.values[0]).toBe(-genericHalf.signals.uo.values[0]);
  });

  it('supports Vietnamese diacritic-insensitive, English, and symbol search', () => {
    expect(matchesSearchQuery('bo nguon giam ap', 'Bộ nguồn giảm áp', 'Buck converter')).toBe(true);
    expect(matchesSearchQuery('six-step', 'Six-step điện áp pha')).toBe(true);
    expect(matchesSearchQuery('rcrit', 'R_{crit}=2Lf_s/(1-D)')).toBe(true);
  });
});
