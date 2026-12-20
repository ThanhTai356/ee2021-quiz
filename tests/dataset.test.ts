import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { assembleDataset } from '../src/lib/dataLoader';
import { createDefaultFilter, filterQuestions } from '../src/lib/filters';
import { getCircuitLayout, renderCircuitSvg } from '../src/components/CircuitSvg';
import type { WaveformSampleRecord } from '../src/types';

const DATA_DIR = path.resolve(__dirname, '../public/data');

function loadAllFromDisk() {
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
  const samples = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, 'waveform_samples.json'), 'utf8'),
  ) as WaveformSampleRecord[];
  return { dataset: assembleDataset(raw), samples, raw };
}

describe('Dataset structural audit & integrity', () => {
  const { dataset, samples } = loadAllFromDisk();

  it('parses all JSON files and matches validation_summary counts', () => {
    const c = dataset.validation_summary.counts;
    expect(dataset.formulas.length).toBe(c.formulas);
    expect(dataset.circuits.length).toBe(c.circuits);
    expect(dataset.switching_states.length).toBe(c.switching_states);
    expect(dataset.waveforms.length).toBe(c.waveforms);
    expect(dataset.theory_questions.length).toBe(c.theory);
    expect(dataset.formula_questions.length).toBe(c.formula_questions);
    expect(dataset.circuit_questions.length).toBe(c.circuit_questions);
    expect(dataset.switching_questions.length).toBe(c.switching_questions);
    expect(dataset.waveform_questions.length).toBe(c.waveform_questions);
    expect(dataset.source_exercises.length).toBe(c.source_exercises);
    expect(dataset.calculation_templates.length).toBe(c.calculation_templates);
    expect(dataset.personal_mistakes.length).toBe(c.mistakes);
    expect(dataset.sources.length).toBe(c.sources);
    expect(dataset.harmonic_tables.length).toBe(c.harmonic_tables);
    expect(samples.length).toBe(c.waveform_samples);
    expect(dataset.unverified_notes.length).toBe(c.unverified_notes);
  });

  it('loads all 100 original theory and 100 original source exercises', () => {
    const origTheory = dataset.theory_questions.filter((q) => typeof q.original_number === 'number');
    const origEx = dataset.source_exercises.filter((q) => typeof q.original_number === 'number');
    expect(origTheory.length).toBe(100);
    expect(origEx.length).toBe(100);
  });

  it('has globally unique IDs and resolves every explicit reference', () => {
    const allItems: Array<{ id: string } & Record<string, unknown>> = [
      ...dataset.formulas,
      ...dataset.circuits,
      ...dataset.switching_states,
      ...dataset.waveforms,
      ...dataset.harmonic_tables,
      ...dataset.allQuestions,
      ...dataset.personal_mistakes,
      ...dataset.sources,
      ...dataset.unverified_notes,
      ...samples,
    ] as unknown as Array<{ id: string } & Record<string, unknown>>;

    const ids = allItems.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    const idSet = new Set(ids);

    for (const q of dataset.allQuestions) {
      for (const s of q.sources) {
        expect(dataset.sourcesById.has(s.source_id)).toBe(true);
      }
      for (const m of q.mistake_ids) {
        expect(dataset.mistakesById.has(m)).toBe(true);
      }
      if ('formula_id' in q && q.formula_id) expect(idSet.has(q.formula_id)).toBe(true);
      if ('circuit_id' in q && q.circuit_id) expect(idSet.has(q.circuit_id)).toBe(true);
      if ('state_id' in q && q.state_id) expect(idSet.has(q.state_id)).toBe(true);
      if ('waveform_id' in q && q.waveform_id) expect(idSet.has(q.waveform_id)).toBe(true);
      if ('waveform_ids' in q && q.waveform_ids) {
        for (const wid of q.waveform_ids) expect(idSet.has(wid)).toBe(true);
      }
    }
  });

  it('ensures every MCQ answer is inside options and options have no duplicates', () => {
    for (const q of dataset.allQuestions) {
      if ('options' in q && Array.isArray(q.options) && q.options.length > 0) {
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.options).toContain(q.answer);
      }
    }
  });

  it('never leaks UNVERIFIED records into quiz filters (even when P3 enabled)', () => {
    const f = { ...createDefaultFilter(), includeP3: true, priorities: ['P1', 'P2', 'P3'] as Array<'P1' | 'P2' | 'P3'> };
    const matched = filterQuestions(dataset.allQuestions, f);
    expect(matched.every((q) => q.status !== 'UNVERIFIED')).toBe(true);
    // C-ac_3delta must not appear in circuit_questions
    expect(dataset.circuit_questions.some((q) => q.circuit_id === 'C-ac_3delta')).toBe(false);
    // C-ac_ssr must not appear in circuit_questions (same schematic as C-ac_scr)
    expect(dataset.circuit_questions.some((q) => q.circuit_id === 'C-ac_ssr')).toBe(false);
  });

  it('renders valid SVG matching every component and transformer dot for all 24 circuits', () => {
    for (const circuit of dataset.circuits) {
      const layout = getCircuitLayout(circuit);
      const svg = renderCircuitSvg(circuit, { hideTitle: true });
      expect(svg).toContain('<svg');
      // Title must stay hidden when hideTitle=true
      expect(svg).not.toContain(circuit.name);
      // Every component must be placed and rendered with ordered terminals
      for (const comp of circuit.components) {
        expect(layout.components[comp.id]).toBeDefined();
        expect(svg).toContain(`data-comp-id="${comp.id}"`);
        expect(svg).toContain(`data-t0="${comp.terminals[0]}"`);
        expect(svg).toContain(`data-t1="${comp.terminals[1]}"`);
        if (comp.dot) {
          expect(svg).toContain('class="xfmr-dot"');
        }
      }
    }
  });
});
