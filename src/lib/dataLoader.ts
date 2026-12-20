import type {
  AnyQuestion,
  CalculationTemplate,
  CircuitQuestion,
  CircuitRecord,
  DatasetBundle,
  FormulaQuestion,
  FormulaRecord,
  HarmonicTableRecord,
  PersonalMistake,
  SourceDoc,
  SourceExerciseQuestion,
  SwitchingQuestion,
  SwitchingStateRecord,
  TheoryQuestion,
  UnverifiedNote,
  ValidationSummary,
  WaveformQuestion,
  WaveformRecord,
  WaveformSampleRecord,
} from '../types';

const CORE_FILES = [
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
] as const;

export function assembleDataset(raw: Record<string, unknown>): DatasetBundle {
  const formulas = raw.formulas as FormulaRecord[];
  const circuits = raw.circuits as CircuitRecord[];
  const switching_states = raw.switching_states as SwitchingStateRecord[];
  const waveforms = raw.waveforms as WaveformRecord[];
  const harmonic_tables = raw.harmonic_tables as HarmonicTableRecord[];
  const theory_questions = raw.theory_questions as TheoryQuestion[];
  const formula_questions = raw.formula_questions as FormulaQuestion[];
  const circuit_questions = raw.circuit_questions as CircuitQuestion[];
  const switching_questions = raw.switching_questions as SwitchingQuestion[];
  const waveform_questions = raw.waveform_questions as WaveformQuestion[];
  const source_exercises = raw.source_exercises as SourceExerciseQuestion[];
  const calculation_templates = raw.calculation_templates as CalculationTemplate[];
  const personal_mistakes = raw.personal_mistakes as PersonalMistake[];
  const sources = raw.sources as SourceDoc[];
  const unverified_notes = raw.unverified_notes as UnverifiedNote[];
  const validation_summary = raw.validation_summary as ValidationSummary;

  const formulasById = new Map(formulas.map((x) => [x.id, x]));
  const circuitsById = new Map(circuits.map((x) => [x.id, x]));
  const statesById = new Map(switching_states.map((x) => [x.id, x]));
  const waveformsById = new Map(waveforms.map((x) => [x.id, x]));
  const sourcesById = new Map(sources.map((x) => [x.id, x]));
  const mistakesById = new Map(personal_mistakes.map((x) => [x.id, x]));

  const allQuestions: AnyQuestion[] = [
    ...theory_questions,
    ...formula_questions,
    ...circuit_questions,
    ...switching_questions,
    ...waveform_questions,
    ...source_exercises,
    ...calculation_templates,
  ];
  const questionsById = new Map(allQuestions.map((q) => [q.id, q]));

  return {
    formulas,
    circuits,
    switching_states,
    waveforms,
    harmonic_tables,
    theory_questions,
    formula_questions,
    circuit_questions,
    switching_questions,
    waveform_questions,
    source_exercises,
    calculation_templates,
    personal_mistakes,
    sources,
    unverified_notes,
    validation_summary,
    formulasById,
    circuitsById,
    statesById,
    waveformsById,
    sourcesById,
    mistakesById,
    allQuestions,
    questionsById,
  };
}

export async function loadCoreDataset(basePath = './data'): Promise<DatasetBundle> {
  const entries = await Promise.all(
    CORE_FILES.map(async (name) => {
      const res = await fetch(`${basePath}/${name}.json`);
      if (!res.ok) {
        throw new Error(`Không thể tải ${name}.json (HTTP ${res.status})`);
      }
      const data = await res.json();
      return [name, data] as const;
    }),
  );
  const raw: Record<string, unknown> = {};
  for (const [k, v] of entries) {
    raw[k] = v;
  }
  return assembleDataset(raw);
}

let cachedSamplesPromise: Promise<Map<string, WaveformSampleRecord>> | null = null;
let cachedSamplesMap: Map<string, WaveformSampleRecord> | null = null;

/**
 * Lazily loads waveform_samples.json (5.1 MB) on demand and caches in memory.
 */
export async function loadWaveformSamples(
  basePath = './data',
): Promise<Map<string, WaveformSampleRecord>> {
  if (cachedSamplesMap) return cachedSamplesMap;
  if (!cachedSamplesPromise) {
    cachedSamplesPromise = fetch(`${basePath}/waveform_samples.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<WaveformSampleRecord[]>;
      })
      .then((arr) => {
        const map = new Map<string, WaveformSampleRecord>();
        for (const ws of arr) {
          map.set(ws.waveform_id, ws);
        }
        cachedSamplesMap = map;
        return map;
      })
      .catch((err) => {
        cachedSamplesPromise = null;
        throw err;
      });
  }
  return cachedSamplesPromise;
}

export function getLoadedWaveformSamples(): Map<string, WaveformSampleRecord> | null {
  return cachedSamplesMap;
}
