import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import {
  buildOriginalExamNotationHint,
  formatFieldDisplay,
  formatLatexForDisplay,
  formatMcqOptionForDisplay,
  formatProseTerminology,
  formatSignalDisplay,
  formatSwitchingValueExpr,
  NOTATION_GLOSSARY,
} from '../src/lib/notation';
import { looksLikeLatex } from '../src/lib/katexRender';
import { matchesSearchQuery } from '../src/lib/search';
import { renderCircuitSvg } from '../src/components/CircuitSvg';
import { assembleDataset } from '../src/lib/dataLoader';
import { STORAGE_KEY } from '../src/lib/storage';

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
  return assembleDataset(raw);
}

describe('Centralized Notation Standardization & KaTeX Integrity', () => {
  const dataset = loadDataset();

  it('renders ALL 102 standardized formulas with KaTeX in strict error mode (zero warnings/errors)', () => {
    expect(dataset.formulas.length).toBe(102);
    for (const f of dataset.formulas) {
      const stdLatex = formatLatexForDisplay(f.latex, { chapter: f.chapter, topology: f.topology });
      expect(() =>
        katex.renderToString(stdLatex, {
          displayMode: true,
          throwOnError: true,
          strict: 'error',
          trust: false,
        }),
      ).not.toThrow();

      // DC-DC formulas must never leave legacy V_s or V_o or V_{S,off} or V_{D,reverse} (even adjacent to D like DV_s!)
      if (f.chapter === 'DC-DC') {
        expect(stdLatex, `Legacy V_s/V_o leaked in ${f.id}: ${stdLatex}`).not.toMatch(/V_s|V_o|V_\{S,off\}|V_\{D,reverse\}/);
      }
      // AC-AC formulas must preserve AC source RMS U_s (never blindly turned into U_d)
      if (f.chapter === 'AC-AC' && f.latex.includes('U_s')) {
        expect(stdLatex).toContain('U_s');
        expect(stdLatex).not.toContain('U_d');
      }
    }
  });

  it('preserves strict MCQ option uniqueness and valid KaTeX across ALL 122 formula/mistake & 24 waveform questions', () => {
    const mcqQuestions = [
      ...dataset.formula_questions,
      ...dataset.waveform_questions,
      ...dataset.circuit_questions,
    ].filter((q) => Array.isArray(q.options) && q.options.length > 0);

    expect(mcqQuestions.length).toBeGreaterThan(80);

    for (const q of mcqQuestions) {
      const ctx = { chapter: q.chapter, topology: q.topology };
      const dispOpts = q.options.map((o) => formatMcqOptionForDisplay(o, q.type, ctx));
      const normSet = new Set(dispOpts.map((s) => s.replace(/\s+/g, ' ').trim()));
      expect(normSet.size, `Duplicate transformed MCQ option in ${q.id}: ${JSON.stringify(dispOpts)}`).toBe(
        q.options.length,
      );

      // Answer transforms identically to one of the transformed options
      const dispAns = formatMcqOptionForDisplay(String(q.answer), q.type, ctx);
      expect(dispOpts, `Transformed answer missing from options in ${q.id}`).toContain(dispAns);

      // Every LaTeX option compiles strictly in KaTeX
      if (q.type !== 'waveform') {
        for (const opt of dispOpts) {
          if (looksLikeLatex(opt)) {
            expect(
              () =>
                katex.renderToString(opt, {
                  displayMode: false,
                  throwOnError: true,
                  strict: 'error',
                  trust: false,
                }),
              `KaTeX strict error in ${q.id} option "${opt}"`,
            ).not.toThrow();
          }
        }
      }
    }
  });

  it('distinguishes signed reverse diode voltage (uD,AK < 0) from positive reverse blocking magnitude (|uD,AK|_max)', () => {
    const buckStress = dataset.formulasById.get('F-buck-stress')!;
    const bbStress = dataset.formulasById.get('F-buckboost-stress')!;
    expect(formatLatexForDisplay(buckStress.latex, { chapter: 'DC-DC', topology: 'buck' })).toBe(
      'U_{S,\\mathrm{off},\\max}=|u_{D,AK}|_{\\max}=U_d',
    );
    expect(formatLatexForDisplay(bbStress.latex, { chapter: 'DC-DC', topology: 'buckboost' })).toBe(
      'U_{S,\\mathrm{off},\\max}=|u_{D,AK}|_{\\max}=U_d+|U_o|',
    );

    const sigDiode = formatSignalDisplay('vD_AK');
    expect(sigDiode.symbol).toBe('uD,AK');
    expect(sigDiode.nameVi).toContain('có dấu');

    const bbOnExpr = formatSwitchingValueExpr('vD_AK', '-(Vs+V)', 'buckboost');
    expect(bbOnExpr).toContain('−(Ud + |Uo|)');
    expect(bbOnExpr).toContain('có dấu A→K');

    const buckOnExpr = formatSwitchingValueExpr('vD_AK', '-(Vs)', 'buck');
    expect(buckOnExpr).toContain('−Ud');
    expect(buckOnExpr).toContain('có dấu A→K');
  });

  it('maps DC-DC fields contextually (Buck/Boost V -> Uo vs Buck-Boost V -> |Uo|) and preserves verbatim exam prompts', () => {
    expect(formatFieldDisplay('Vs', { chapter: 'DC-DC', topology: 'buck' }).plainSymbol).toBe('Ud');
    expect(formatFieldDisplay('V', { chapter: 'DC-DC', topology: 'buck' }).plainSymbol).toBe('Uo');
    expect(formatFieldDisplay('V', { chapter: 'DC-DC', topology: 'buckboost' }).plainSymbol).toBe('|Uo|');
    expect(formatFieldDisplay('Vstress', { chapter: 'DC-DC', topology: 'boost' }).plainSymbol).toBe('U_khóa,max');
    expect(formatFieldDisplay('rippleV', { chapter: 'DC-DC', topology: 'buck' }).plainSymbol).toBe('ΔUo');

    // Exact Buck gain DV_s -> DU_d check (no leading \b leak!)
    const buckGain = dataset.formulasById.get('F-buck-gain')!;
    expect(formatLatexForDisplay(buckGain.latex, { chapter: 'DC-DC', topology: 'buck' })).toBe('U_o=DU_d');

    // Original verbatim prompt is untouched when preserveOriginalExam=true
    const qb1 = dataset.source_exercises.find((x) => x.id === 'QB-001')!;
    expect(formatProseTerminology(qb1.prompt, { chapter: qb1.chapter, preserveOriginalExam: true })).toBe(qb1.prompt);
    const hint = buildOriginalExamNotationHint(qb1.prompt, qb1.chapter);
    expect(hint).toContain('Vs ≡ Ud');
    expect(hint).toContain('Vo ≡ Uo');
    expect(hint).toContain('vL ≡ uL');
  });

  it('renders standardized Ud / us labels on CircuitSvg while preserving raw netlist data-comp-id attributes', () => {
    const buck = dataset.circuitsById.get('C-buck')!;
    const buckSvg = renderCircuitSvg(buck, { hideTitle: false });
    expect(buckSvg).toContain('data-comp-id="Vdc"');
    expect(buckSvg).toContain('>U<tspan dy="3" font-size="9">d</tspan>');

    const ac = dataset.circuitsById.get('C-ac_scr')!;
    const acSvg = renderCircuitSvg(ac, { hideTitle: false });
    expect(acSvg).toContain('data-comp-id="AC"');
    expect(acSvg).toContain('>u<tspan dy="3" font-size="9">s</tspan>');
  });

  it('supports search by English terms, Vietnamese (+/- diacritics), legacy symbols, and standardized symbols', () => {
    const buckStress = dataset.formulasById.get('F-buck-stress')!;
    const stdStressLatex = formatLatexForDisplay(buckStress.latex, { chapter: buckStress.chapter, topology: buckStress.topology });
    const fields = [buckStress.title, buckStress.latex, stdStressLatex, buckStress.explanation, buckStress.topology];

    expect(matchesSearchQuery('reverse blocking voltage', ...fields)).toBe(true);
    expect(matchesSearchQuery('buck reverse blocking voltage', ...fields)).toBe(true);
    expect(matchesSearchQuery('switch stress', ...fields)).toBe(true);
    expect(matchesSearchQuery('dien ap khoa nguoc', ...fields)).toBe(true);
    expect(matchesSearchQuery('điện áp khóa ngược', ...fields)).toBe(true);
    expect(matchesSearchQuery('Vs', ...fields)).toBe(true);
    expect(matchesSearchQuery('Ud', ...fields)).toBe(true);

    const buckRip = dataset.formulasById.get('F-buck-rip')!;
    const stdRipLatex = formatLatexForDisplay(buckRip.latex, { chapter: buckRip.chapter, topology: buckRip.topology });
    const ripFields = [
      buckRip.title,
      formatProseTerminology(buckRip.title, { chapter: buckRip.chapter }),
      buckRip.latex,
      stdRipLatex,
    ];
    expect(matchesSearchQuery('ripple', ...ripFields)).toBe(true);
    expect(matchesSearchQuery('buck độ dợn sóng', ...ripFields)).toBe(true);
    expect(matchesSearchQuery('do nhap nho', ...ripFields)).toBe(true);
    expect(matchesSearchQuery('độ dợn sóng', ...ripFields)).toBe(true);
    expect(matchesSearchQuery('delta_iL', ...ripFields)).toBe(true);

    // Every glossary entry with standardLatex compiles cleanly in KaTeX strict mode
    expect(NOTATION_GLOSSARY.length).toBeGreaterThanOrEqual(15);
    for (const entry of NOTATION_GLOSSARY) {
      if (entry.standardLatex) {
        expect(() =>
          katex.renderToString(entry.standardLatex!, {
            displayMode: false,
            throwOnError: true,
            strict: 'error',
            trust: false,
          }),
        ).not.toThrow();
      }
    }
  });

  it('keeps localStorage persistence key untouched so saved student progress is preserved', () => {
    expect(STORAGE_KEY).toBe('ee2021_quiz_state_v1');
  });
});
