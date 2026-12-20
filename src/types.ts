export type Priority = 'P1' | 'P2' | 'P3';
export type Status = 'VERIFIED' | 'DERIVED' | 'UNVERIFIED';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface SourceRef {
  source_id: string;
  locator: string;
}

export interface SourceDoc {
  id: string;
  title: string;
  access: string;
  locator: string;
  url: string | null;
}

export interface PersonalMistake {
  id: string;
  title: string;
  evidence: string;
  attribution: string;
  remediation: string;
  source_id: string;
  status: Status;
  priority: Priority;
}

export interface UnverifiedNote {
  id: string;
  status: Status;
  topic: string;
  reason: string;
}

export interface FormulaRecord {
  id: string;
  title: string;
  latex: string;
  variables: Record<string, string>;
  conditions: string;
  sign_convention: string;
  time_basis: string;
  explanation: string;
  common_errors: string[];
  chapter: string;
  topology: string;
  method: string;
  priority: Priority;
  status: Status;
  difficulty: Difficulty;
  sources: SourceRef[];
  mistake_ids: string[];
}

export type ComponentKind =
  | 'dc_source'
  | 'ac_source'
  | 'switch'
  | 'diode'
  | 'scr'
  | 'triac'
  | 'inductor'
  | 'capacitor'
  | 'resistor'
  | 'transformer_winding';

export interface CircuitComponent {
  id: string;
  kind: ComponentKind;
  terminals: [string, string];
  dot?: string;
  coupled_to?: string;
}

export interface CircuitRecord {
  id: string;
  name: string;
  english: string;
  nodes: string[];
  components: CircuitComponent[];
  outputs: Record<string, [string, string]>;
  recognition: string;
  notes: string;
  rendering: string;
  chapter: string;
  topology: string;
  method: string;
  priority: Priority;
  status: Status;
  difficulty: Difficulty;
  sources: SourceRef[];
  mistake_ids: string[];
}

export interface SwitchingStateRecord {
  id: string;
  interval: string;
  gate: Record<string, number | number[]> | string;
  conducting: string[];
  current_path: string;
  values: Record<string, string>;
  conditions: string;
  chapter: string;
  topology: string;
  method: string;
  priority: Priority;
  status: Status;
  difficulty: Difficulty;
  sources: SourceRef[];
  mistake_ids: string[];
}

export interface WaveformRecord {
  id: string;
  signals: string[];
  algorithm: Record<string, unknown>;
  parameters: Record<string, number>;
  conditions: string;
  chapter: string;
  topology: string;
  method: string;
  priority: Priority;
  status: Status;
  difficulty: Difficulty;
  sources: SourceRef[];
  mistake_ids: string[];
}

export interface WaveformSignalSample {
  unit: string;
  values: number[];
  render?: 'step' | 'line' | 'segment';
  segments?: Array<[number, number]>; // optional index ranges for discontinuous signals
}

export interface WaveformSampleRecord {
  id: string;
  waveform_id: string;
  parameters: Record<string, number>;
  axis: {
    unit: string;
    values: number[];
    markers?: Array<{ x: number; label: string }>;
  };
  signals: Record<string, WaveformSignalSample>;
}

export interface HarmonicTableRecord {
  id: string;
  source_id: string;
  locator: string;
  topology: string;
  normalization: string;
  ma: number[];
  rows: Record<string, Array<number | null>>;
  status: Status;
  conditions: string;
}

export interface BaseQuestion {
  id: string;
  type: string;
  modes: string[];
  prompt: string;
  explanation: string;
  conditions?: string;
  chapter: string;
  topology: string;
  method: string;
  priority: Priority;
  status: Status;
  difficulty: Difficulty;
  sources: SourceRef[];
  mistake_ids: string[];
  official_answer?: boolean;
}

export interface TheoryQuestion extends BaseQuestion {
  type: 'theory';
  answer: string;
  original_number?: number;
  options: string[];
}

export interface FormulaQuestion extends BaseQuestion {
  type: 'formula' | 'mistake';
  answer: string;
  formula_id?: string;
  options: string[];
}

export interface CircuitQuestion extends BaseQuestion {
  type: 'circuit_identification';
  circuit_id: string;
  answer: string;
  options: string[];
}

export interface SwitchingQuestion extends BaseQuestion {
  type: 'switching_state';
  circuit_id: string;
  state_id: string;
  answer: {
    conducting: string[];
    values: Record<string, string>;
  };
  options: string[];
}

export interface WaveformQuestion extends BaseQuestion {
  type: 'waveform';
  waveform_id: string;
  signal: string;
  answer: string;
  options: string[];
}

export interface ToleranceSpec {
  relative: number;
  absolute: number;
}

export interface SourceExerciseQuestion extends BaseQuestion {
  type: 'source_exercise' | 'exam_drill';
  original_number?: number;
  answer: Record<string, number | string | Array<number | string>>;
  parameters?: Record<string, number>;
  tolerance: ToleranceSpec;
  complete_model_values?: Record<string, number | string>;
  waveform_ids?: string[];
  condition_check?: string;
  official_key_summary?: string;
  numeric_units?: Record<string, string>;
}

export interface CalculationTemplate extends BaseQuestion {
  type: 'calculation_template';
  variables: Record<string, number[]>;
  preconditions: string[];
  expressions: Array<[string, string]>;
  target: string;
  answer: {
    expression: string;
    unit: string;
  };
  tolerance: ToleranceSpec;
}

export type AnyQuestion =
  | TheoryQuestion
  | FormulaQuestion
  | CircuitQuestion
  | SwitchingQuestion
  | WaveformQuestion
  | SourceExerciseQuestion
  | CalculationTemplate;

export type ContentMode =
  | 'formula_recall'
  | 'formula_mcq'
  | 'circuit_identification'
  | 'switching_state'
  | 'waveform'
  | 'theory'
  | 'quick_calculation'
  | 'source_exercise'
  | 'mistake'
  | 'mixed';

export interface ValidationSummary {
  counts: Record<string, number>;
  unique_ids: number;
  template_trials_accepted: number;
  bank_A: number;
  bank_B: number;
  DC_checks: number;
  default_excluded: string[];
  by_chapter: Record<string, number>;
  formula_mcq_count: number;
  sample_signal_points: number;
}

export interface DatasetBundle {
  formulas: FormulaRecord[];
  circuits: CircuitRecord[];
  switching_states: SwitchingStateRecord[];
  waveforms: WaveformRecord[];
  harmonic_tables: HarmonicTableRecord[];
  theory_questions: TheoryQuestion[];
  formula_questions: FormulaQuestion[];
  circuit_questions: CircuitQuestion[];
  switching_questions: SwitchingQuestion[];
  waveform_questions: WaveformQuestion[];
  source_exercises: SourceExerciseQuestion[];
  calculation_templates: CalculationTemplate[];
  personal_mistakes: PersonalMistake[];
  sources: SourceDoc[];
  unverified_notes: UnverifiedNote[];
  validation_summary: ValidationSummary;
  // Lookup maps
  formulasById: Map<string, FormulaRecord>;
  circuitsById: Map<string, CircuitRecord>;
  statesById: Map<string, SwitchingStateRecord>;
  waveformsById: Map<string, WaveformRecord>;
  sourcesById: Map<string, SourceDoc>;
  mistakesById: Map<string, PersonalMistake>;
  allQuestions: AnyQuestion[];
  questionsById: Map<string, AnyQuestion>;
}

export type Rating = 'correct' | 'guessed' | 'unknown' | 'wrong';

export interface ProgressRecord {
  questionId: string;
  correct: number;
  wrong: number;
  guessed: number;
  unknown: number;
  lastAttempt: number; // epoch ms
  due: number; // epoch ms
  streak: number;
  tags: string[];
}

export interface FilterConfig {
  mode: ContentMode;
  chapters: string[]; // empty = all
  topologies: string[]; // empty = all
  priorities: Priority[]; // default ['P1', 'P2']
  includeP3: boolean; // explicit separate P3 checkbox
  includeSupplementary?: boolean; // default true; uncheck to focus strictly on core exam items
  difficulty: 'all' | Difficulty;
  method: string; // 'all' or specific method
  sessionSize: 10 | 20 | 50 | 0; // 0 = unlimited
}

export interface TemplateInstance {
  vars: Record<string, number>;
  computed: Record<string, number>;
  expected: number;
  unit: string;
}

export interface ActiveSession {
  id: string;
  createdAt: number;
  filter: FilterConfig;
  isWrongReview: boolean;
  queue: string[]; // ordered unique IDs (retry items appended at end)
  retryIds: string[]; // IDs scheduled for end-of-session repeat
  currentIndex: number;
  results: Record<string, Rating>;
  skipped: string[];
  templateInstances: Record<string, TemplateInstance>;
}

export interface StoredAppState {
  schemaVersion: 1;
  theme: 'system' | 'light' | 'dark';
  progress: Record<string, ProgressRecord>;
  filter: FilterConfig;
  activeSession: ActiveSession | null;
}
