import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { assembleDataset } from '../src/lib/dataLoader';
import { FORMULA_DISPLAY_MAP, EXTRA_FORMULA_QUESTION_MAP, MISTAKE_DISPLAY_MAP } from '../src/lib/formulaCopy';
import {
  CIRCUIT_RECOGNITION_VI,
  formatSourceRefDisplay,
  formatSwitchingCurrentPathVi,
  formatSwitchingIntervalVi,
  formatSwitchingStateLabel,
  formatWaveformLabel,
  getExamPriorityRank,
  getFormulaRelevance,
  getPolishedQuestionText,
  getQuestionRelevance,
  getRelevantTemplateStepKeys,
  polishTheoryAnswerDisplay,
} from '../src/lib/questionCopy';
import {
  convertHarmonicCoeff,
  getHarmonicTableDisplayMeta,
  HARMONIC_TABLE_COMPARISON,
  TABLE_4_2_SLIDE_REFERENCE,
} from '../src/lib/harmonicReference';
import { formatGateSummary } from '../src/lib/switchingHelper';
import { filterRelevantFormulaVars, formatMcqOptionForDisplay } from '../src/lib/notation';
import { buildSessionQueue, filterQuestions } from '../src/lib/filters';
import { evaluateTemplateForVars } from '../src/lib/templateSolver';
import { loadAppState, STORAGE_KEY } from '../src/lib/storage';
import { looksLikeLatex, renderOptionHtml, renderRichText } from '../src/lib/katexRender';
import type { CalculationTemplate, FilterConfig, ProgressRecord } from '../src/types';

function loadDatasetFromFs() {
  const dataDir = path.resolve(__dirname, '../public/data');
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
    raw[name] = JSON.parse(fs.readFileSync(path.join(dataDir, `${name}.json`), 'utf8'));
  }
  return assembleDataset(raw);
}

const dataset = loadDatasetFromFs();

const FORBIDDEN_LEAK_PATTERNS: Array<{ name: string; re: RegExp }> = [
  { name: 'raw topology slug', re: /\b(inv_3y|inv_3delta|inv_half|inv_h|ac_scr|ac_triac|ac_3y|ac_3delta|chopper_1q|chopper_2q|chopper_4q|iso_pushpull|iso_half|iso_full|buckboost)\b/ },
  { name: 'raw internal record ID', re: /\b(QF-[a-z0-9_-]+|QM-M-[a-z0-9_-]+|QI-[a-z0-9_-]+|QS-[a-z0-9_-]+|QW-[a-z0-9_-]+|QC-[a-z0-9_-]+|F-[a-z]{2,}[a-z0-9_-]*|HT-[a-z0-9_-]+|S-[a-z]{2,}_[a-z0-9_-]+|W-[a-z]{2,}[a-z0-9_-]*|U-[A-Z]{2,}[A-Z0-9-]*)\b/ },
  { name: 'developer metadata string', re: /(official_answer|circuits\.json|switching_states\.json|personal_mistakes\.json|Render the netlist|Evaluate expressions|random samples|upper_bits|\{"S"|phi_deg|საშუალ)/ },
  { name: 'legacy telegraphic suffix', re: /—\s*r tham chiếu chuẩn hóa|\bViết công thức\.\s*$/ },
];

function assertNoLeaks(label: string, text: string | null | undefined): void {
  if (!text) return;
  for (const { name, re } of FORBIDDEN_LEAK_PATTERNS) {
    expect(text, `Leak (${name}) found in ${label}: "${text}"`).not.toMatch(re);
  }
}

describe('HCMUT EE2021 Content Polish, Metadata Hygiene & Harmonic Rules', () => {
  it('covers 100% of 102 formulas, 18 mistakes, 24 circuits, 62 states, and 27 waveforms with zero metadata leaks', () => {
    expect(dataset.formulas.length).toBe(102);
    for (const f of dataset.formulas) {
      const copy = FORMULA_DISPLAY_MAP[f.id];
      expect(copy, `Missing FORMULA_DISPLAY_MAP entry for ${f.id}`).toBeDefined();
      assertNoLeaks(`${f.id}.title`, copy.title);
      assertNoLeaks(`${f.id}.prompt`, copy.prompt);
      assertNoLeaks(`${f.id}.conditions`, copy.conditions);
      assertNoLeaks(`${f.id}.explanation`, copy.explanation);
      assertNoLeaks(`${f.id}.signConvention`, copy.signConvention);
      assertNoLeaks(`${f.id}.timeBasis`, copy.timeBasis);

      const relVars = filterRelevantFormulaVars(f.latex, f.variables);
      expect(relVars.length).toBeGreaterThan(0);

      for (const s of f.sources) {
        const src = formatSourceRefDisplay(s, dataset.sourcesById.get(s.source_id));
        expect(src.label.length).toBeGreaterThan(2);
        expect(src.label).not.toMatch(/^(BANK|EX241|EX221|P07|CHAT|C3|C4|C5|INV1|INV3):/);
      }
    }

    expect(dataset.personal_mistakes.length).toBe(18);
    for (const m of dataset.personal_mistakes) {
      const mc = MISTAKE_DISPLAY_MAP[m.id];
      expect(mc, `Missing MISTAKE_DISPLAY_MAP entry for ${m.id}`).toBeDefined();
      assertNoLeaks(`${m.id}.title`, mc.title);
      assertNoLeaks(`${m.id}.evidence`, mc.evidence);
      assertNoLeaks(`${m.id}.remediation`, mc.remediation);
      expect(EXTRA_FORMULA_QUESTION_MAP[`QM-${m.id}`]).toBeDefined();
    }

    expect(dataset.circuits.length).toBe(24);
    for (const c of dataset.circuits) {
      const ci = CIRCUIT_RECOGNITION_VI[c.id];
      expect(ci, `Missing CIRCUIT_RECOGNITION_VI entry for ${c.id}`).toBeDefined();
      assertNoLeaks(`${c.id}.recognition`, ci.recognition);
    }

    expect(dataset.switching_states.length).toBe(62);
    for (const s of dataset.switching_states) {
      const gateText = formatGateSummary(s.gate);
      assertNoLeaks(`${s.id}.gate`, gateText);
      expect(gateText).not.toContain('{"');
      expect(gateText).not.toContain('"none"');
      assertNoLeaks(`${s.id}.label`, formatSwitchingStateLabel(s));
      assertNoLeaks(`${s.id}.interval`, formatSwitchingIntervalVi(s.interval));
      assertNoLeaks(`${s.id}.current_path`, formatSwitchingCurrentPathVi(s.current_path));
    }

    expect(dataset.waveforms.length).toBe(27);
    for (const w of dataset.waveforms) {
      const label = formatWaveformLabel(w.id);
      assertNoLeaks(`${w.id}.label`, label);
      expect(label).not.toBe(w.id);
    }
  });

  it('produces zero internal code/metadata leaks across ALL 485 questions in learner display text', () => {
    expect(dataset.allQuestions.length).toBe(485);

    for (const q of dataset.allQuestions) {
      const stateObj = q.type === 'switching_state' ? dataset.statesById.get(q.state_id) : undefined;
      const polished = getPolishedQuestionText(q, stateObj);

      expect(polished.prompt.trim().length, `Empty prompt for ${q.id}`).toBeGreaterThan(8);
      expect(polished.explanation.trim().length, `Empty explanation for ${q.id}`).toBeGreaterThan(5);

      // Keep original bank/exercise prompts verbatim where specified
      if (q.type === 'source_exercise' || (q.type === 'theory' && typeof q.original_number === 'number')) {
        expect(polished.prompt).toBe(q.prompt);
      } else {
        assertNoLeaks(`${q.id}.prompt`, polished.prompt);
      }

      assertNoLeaks(`${q.id}.conditions`, polished.conditions);
      assertNoLeaks(`${q.id}.explanation`, polished.explanation);
      assertNoLeaks(`${q.id}.officialKeySummary`, polished.officialKeySummary);

      if (q.type === 'theory') {
        const dispAns = polishTheoryAnswerDisplay(q.id, String(q.answer), {
          chapter: q.chapter,
          topology: q.topology,
        });
        assertNoLeaks(`${q.id}.answer`, dispAns);
      }

      if ('options' in q && Array.isArray(q.options)) {
        for (const rawOpt of q.options) {
          const dispOpt = formatMcqOptionForDisplay(rawOpt, q.type, {
            chapter: q.chapter,
            topology: q.topology,
          });
          assertNoLeaks(`${q.id}.option`, dispOpt);
        }
      }
    }
  });

  it('rewrites the two reference examples (QF-dlocal and QF-inv_3y-pwm) in natural HCMUT exam style', () => {
    const qDlocal = dataset.questionsById.get('QF-dlocal')!;
    const pDlocal = getPolishedQuestionText(qDlocal);
    expect(pDlocal.prompt).toContain('nhánh nghịch lưu');
    expect(pDlocal.prompt).toContain('sóng mang tam giác');
    expect(pDlocal.prompt).toContain('khóa trên');
    expect(pDlocal.prompt).not.toContain('[-1,1]');

    const qInv3y = dataset.questionsById.get('QF-inv_3y-pwm')!;
    const pInv3y = getPolishedQuestionText(qInv3y);
    expect(pInv3y.prompt).toContain('nghịch lưu áp ba pha');
    expect(pInv3y.prompt).toContain('nối sao');
    expect(pInv3y.prompt).toContain('SinPWM');
    expect(pInv3y.prompt).toContain('điện áp pha');
    expect(pInv3y.prompt).not.toContain('inv_3y');
  });

  it('enforces three strictly distinct conversion rules for SinPWM Tables 4.1, 4.2, and 4.3', () => {
    const k = 0.8;
    const ud = 400;

    // Bảng 4.1: peak / (Ud/2) -> peak = 160 V, RMS = 160/sqrt(2) ≈ 113.137 V
    const r41 = convertHarmonicCoeff('table_4_1_half_peak', k, ud);
    expect(r41.peakV).toBeCloseTo(160, 6);
    expect(r41.rmsV).toBeCloseTo(400 * 0.8 / (2 * Math.SQRT2), 6);

    // Bảng 4.2: peak / Ud -> peak = 320 V, RMS = 320/sqrt(2) ≈ 226.274 V (2x Bảng 4.1)
    const r42 = convertHarmonicCoeff('table_4_2_full_peak', k, ud);
    expect(r42.peakV).toBeCloseTo(320, 6);
    expect(r42.rmsV).toBeCloseTo(400 * 0.8 / Math.SQRT2, 6);
    expect(r42.rmsV).toBeCloseTo(r41.rmsV * 2, 6);

    // Bảng 4.3: line RMS / Ud -> U_LL,rms = 320 V (NO /sqrt(2)!), U_pha,rms = 320/sqrt(3)
    const r43 = convertHarmonicCoeff('table_4_3_three_line_rms', k, ud);
    expect(r43.rmsV).toBeCloseTo(320, 6);
    expect(r43.phaseRmsV).toBeCloseTo(320 / Math.sqrt(3), 6);

    // All three RMS outputs must be strictly different!
    expect(Math.abs(r41.rmsV - r42.rmsV)).toBeGreaterThan(50);
    expect(Math.abs(r42.rmsV - r43.rmsV)).toBeGreaterThan(50);
    expect(Math.abs(r41.rmsV - r43.rmsV)).toBeGreaterThan(100);

    // Verify metadata routing for all 3 dataset tables + slide Table 4.2 reference
    expect(HARMONIC_TABLE_COMPARISON.length).toBe(3);
    expect(getHarmonicTableDisplayMeta(dataset.harmonic_tables.find((t) => t.id === 'HT-half-slide')!).kind).toBe(
      'table_4_1_half_peak',
    );
    expect(getHarmonicTableDisplayMeta(dataset.harmonic_tables.find((t) => t.id === 'HT-half241')!).kind).toBe(
      'table_4_1_half_peak',
    );
    expect(getHarmonicTableDisplayMeta(TABLE_4_2_SLIDE_REFERENCE).kind).toBe('table_4_2_full_peak');
    expect(TABLE_4_2_SLIDE_REFERENCE.rows['mf'][2]).toBe(1.006); // Slide 50-51 verified at ma = 0.6
    expect(TABLE_4_2_SLIDE_REFERENCE.rows['2mf±1'][3]).toBe(0.314); // Slide 50-51 verified at ma = 0.8
    expect(getHarmonicTableDisplayMeta(dataset.harmonic_tables.find((t) => t.id === 'HT-three68')!).kind).toBe(
      'table_4_3_three_line_rms',
    );
  });

  it('fixes discovered raw-JSON display defects cleanly without mutating original JSON', () => {
    // 1. QT-090 Georgian typo in raw explanation fixed in display layer while raw JSON remains intact
    const qt90 = dataset.questionsById.get('QT-090')!;
    expect(String(qt90.explanation)).toContain('საშუალ');
    const qt90Polished = getPolishedQuestionText(qt90);
    expect(qt90Polished.explanation).not.toContain('საშუალ');
    expect(qt90Polished.explanation).toContain('trung bình');

    // 2. Push-pull & Full-bridge isolated gain explanations do NOT repeat half-bridge "Vs/2" error
    expect(FORMULA_DISPLAY_MAP['F-iso_pushpull-gain'].explanation).not.toMatch(/V_s\/2|U_d\/2/);
    expect(FORMULA_DISPLAY_MAP['F-iso_full-gain'].explanation).not.toMatch(/V_s\/2|U_d\/2/);

    // 3. 1-phase inverter calculation templates filter out copy-pasted 3-phase "Uline" step
    const onePhaseInvTemplates = dataset.calculation_templates.filter(
      (t) => t.topology === 'inv_half' || t.topology === 'inv_h',
    );
    expect(onePhaseInvTemplates.length).toBe(8);
    for (const t of onePhaseInvTemplates) {
      const relevant = getRelevantTemplateStepKeys(t as CalculationTemplate);
      expect(relevant).toContain(t.target);
      expect(relevant).not.toContain('Uline');
    }

    // 4. Three ac_scr switching questions have 3 distinct prompts distinguishing conduction intervals
    const scrPrompts = ['QS-ac_scr-positive', 'QS-ac_scr-negative', 'QS-ac_scr-off'].map((id) => {
      const q = dataset.questionsById.get(id)!;
      const st = q.type === 'switching_state' ? dataset.statesById.get(q.state_id) : undefined;
      return getPolishedQuestionText(q, st).prompt;
    });
    expect(new Set(scrPrompts).size).toBe(3);

    // 5. 3-phase delta switching state clarifies equivalent star phase voltage vs actual branch uAB
    const qDelta = dataset.questionsById.get('QS-inv_3delta-100')!;
    const sDelta = dataset.statesById.get('S-inv_3delta-100')!;
    const pDelta = getPolishedQuestionText(qDelta, sDelta);
    expect(pDelta.explanation).toContain('tải sao cân bằng');
  });

  it('marks supplementary/auto-generated items clearly and prioritizes exam-core items first in default queues', () => {
    // All 40 calculation templates are marked supplementary
    for (const ct of dataset.calculation_templates) {
      expect(getQuestionRelevance(ct).isSupplementary).toBe(true);
    }

    // Derived P2/P3 formulas (e.g. F-unip-local, F-buck-dcm, F-esr) are supplementary; core slide formulas are not
    expect(getFormulaRelevance(dataset.formulasById.get('F-buck-gain')!).isSupplementary).toBe(false);
    expect(getFormulaRelevance(dataset.formulasById.get('F-inv_3y-pwm')!).isSupplementary).toBe(false);
    expect(getFormulaRelevance(dataset.formulasById.get('F-unip-local')!).isSupplementary).toBe(true);
    expect(getFormulaRelevance(dataset.formulasById.get('F-buck-dcm')!).isSupplementary).toBe(true);

    // Exam drills rank strictly before core, bank, and auto-generated questions
    const qExam = dataset.questionsById.get('QX241-1')!;
    const qCore = dataset.questionsById.get('QF-buck-gain')!;
    const qAuto = dataset.questionsById.get('QC-buck-V')!;
    expect(getExamPriorityRank(qExam)).toBe(0);
    expect(getExamPriorityRank(qCore)).toBeLessThan(getExamPriorityRank(qAuto));

    // Default mixed queue (fresh progress) puts exam/core questions ahead of auto-generated QC-* items
    const baseFilter: FilterConfig = {
      mode: 'mixed',
      chapters: [],
      topologies: [],
      priorities: ['P1', 'P2'],
      includeP3: false,
      includeSupplementary: true,
      method: 'all',
      difficulty: 'all',
      sessionSize: 20,
    };
    const allMatched = filterQuestions(dataset.allQuestions, baseFilter);
    const coreOnlyMatched = filterQuestions(dataset.allQuestions, {
      ...baseFilter,
      includeSupplementary: false,
    });
    expect(coreOnlyMatched.length).toBeGreaterThan(200);
    expect(coreOnlyMatched.length).toBeLessThan(allMatched.length);
    expect(coreOnlyMatched.every((q) => !getQuestionRelevance(q).isSupplementary)).toBe(true);

    // In a 20-question fresh session from allMatched, exam_drill items appear at the very front & no QC-* pushes out core items
    const queue = buildSessionQueue(allMatched, {}, 20);
    expect(queue.length).toBe(20);
    const firstNineTypes = queue.slice(0, 9).map((id) => dataset.questionsById.get(id)!.type);
    expect(firstNineTypes.every((t) => t === 'exam_drill')).toBe(true);
    expect(queue.some((id) => id.startsWith('QC-'))).toBe(false);

    // SRS due/wrong items still take priority over unseen exam drills
    const progress: Record<string, ProgressRecord> = {
      'QC-buck-V': {
        attempts: 1,
        correct: 0,
        wrong: 1,
        guessed: 0,
        unknown: 0,
        streak: 0,
        lastRatedAt: Date.now() - 1000,
        nextDueAt: Date.now() - 500,
        lastRating: 'wrong',
      },
    };
    const queueWithWrong = buildSessionQueue(allMatched, progress, 10);
    expect(queueWithWrong[0]).toBe('QC-buck-V');
  });

  it('safely distinguishes Vietnamese prose with subscripts from pure KaTeX math and escapes HTML', () => {
    expect(looksLikeLatex('Chưa xác định được vì chưa biết chiều dòng i_A')).toBe(false);
    expect(looksLikeLatex('U_{1,rms}=\\frac{m_a U_d}{2\\sqrt{2}}')).toBe(true);
    expect(renderOptionHtml('Chưa xác định được vì chưa biết chiều dòng i_A', false)).toContain('i<sub>A</sub>');

    const rich = renderRichText('Xác định U_{1,rms} theo m_a, 3m_f và U_d (<script>x</script>)');
    expect(rich).toContain('U<sub>1,rms</sub>');
    expect(rich).toContain('m<sub>a</sub>');
    expect(rich).toContain('3m<sub>f</sub>');
    expect(rich).toContain('U<sub>d</sub>');
    expect(rich).not.toContain('<script>');
  });

  it('confirms dead Uline in 1-phase inverter templates never alters solver expected output and preserves old localStorage progress across PWA updates', () => {
    const invHalfU1 = dataset.calculation_templates.find((t) => t.id === 'QC-inv_half-U1')!;
    const instHalf = evaluateTemplateForVars(invHalfU1, { Ud: 400, ma: 0.8, R: 10, L: 0.03, f1: 50 });
    expect(instHalf?.expected).toBeCloseTo(400 * 0.8 / (2 * Math.SQRT2), 9);

    const invHP1 = dataset.calculation_templates.find((t) => t.id === 'QC-inv_h-P1')!;
    const instH = evaluateTemplateForVars(invHP1, { Ud: 400, ma: 0.6, R: 10, L: 0.05, f1: 50 });
    const u1H = 400 * 0.6 / Math.SQRT2;
    const z1H = Math.hypot(10, 2 * Math.PI * 50 * 0.05);
    expect(instH?.expected).toBeCloseTo(10 * (u1H / z1H) ** 2, 9);

    // Simulate legacy device localStorage payload from older production release (no includeSupplementary field)
    const legacyPayload = JSON.stringify({
      schemaVersion: 1,
      theme: 'dark',
      progress: {
        'QX241-1': {
          questionId: 'QX241-1',
          attempts: 3,
          correct: 2,
          wrong: 1,
          guessed: 0,
          unknown: 0,
          streak: 2,
          lastRating: 'correct',
          lastSeen: 1700000000000,
          due: 1700500000000,
        },
      },
      filter: {
        mode: 'mixed',
        chapters: ['DC-AC'],
        topologies: [],
        priorities: ['P1', 'P2'],
        includeP3: false,
        difficulty: 'all',
        method: 'all',
        sessionSize: 20,
      },
      activeSession: null,
    });
    const fakeStorage = {
      getItem: (k: string) => (k === STORAGE_KEY ? legacyPayload : null),
    };
    const migrated = loadAppState(fakeStorage);
    expect(migrated.theme).toBe('dark');
    expect(migrated.progress['QX241-1']?.correct).toBe(2);
    expect(migrated.progress['QX241-1']?.streak).toBe(2);
    expect(migrated.filter.chapters).toEqual(['DC-AC']);
    expect(migrated.filter.includeSupplementary).toBe(true);
  });
});
