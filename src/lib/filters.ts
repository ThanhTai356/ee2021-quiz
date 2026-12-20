import type { AnyQuestion, ContentMode, DatasetBundle, FilterConfig, Priority, ProgressRecord } from '../types';
import { fisherYatesShuffle } from './templateSolver';
import { getExamPriorityRank, getQuestionRelevance } from './questionCopy';

export function createDefaultFilter(): FilterConfig {
  return {
    mode: 'mixed',
    chapters: [],
    topologies: [],
    priorities: ['P1', 'P2'],
    includeP3: false,
    includeSupplementary: true,
    difficulty: 'all',
    method: 'all',
    sessionSize: 20,
  };
}

/**
 * Strictly checks whether a question is eligible for quiz pools.
 * UNVERIFIED records NEVER enter default quiz pools.
 */
export function isQuizEligibleStatus(status: string): boolean {
  return status === 'VERIFIED' || status === 'DERIVED';
}

export function matchesContentMode(q: AnyQuestion, mode: ContentMode): boolean {
  if (mode === 'mixed') {
    return true;
  }
  if (mode === 'formula_mcq') {
    return q.modes.includes('formula_mcq') && 'options' in q && Array.isArray(q.options) && q.options.length > 0;
  }
  if (mode === 'formula_recall') {
    return q.modes.includes('formula_recall');
  }
  if (mode === 'quick_calculation') {
    return q.modes.includes('quick_calculation');
  }
  if (mode === 'source_exercise') {
    return q.modes.includes('source_exercise');
  }
  return q.modes.includes(mode);
}

/**
 * Two independent simultaneous filters:
 * 1) Content Mode (Recall / MCQ / Circuit ID / Switching / Waveform / Theory / Quick Calc / Source Exercise / Mistake / Mixed)
 * 2) Chapter / Topology multi-select
 * Plus Priority (P1/P2 default, separate P3 checkbox), Difficulty, and Method.
 * Records with method="general" are always visible when filter.method === 'all'.
 */
export function filterQuestions(
  questions: readonly AnyQuestion[],
  filter: FilterConfig,
): AnyQuestion[] {
  const activePriorities = new Set<Priority>(filter.priorities);
  if (filter.includeP3) {
    activePriorities.add('P3');
  } else {
    activePriorities.delete('P3');
  }

  const chapterSet = new Set(filter.chapters);
  const topologySet = new Set(filter.topologies);
  const methodNorm = filter.method.toLowerCase();

  return questions.filter((q) => {
    // Never include UNVERIFIED in quiz
    if (!isQuizEligibleStatus(q.status)) return false;

    // 1. Content mode filter
    if (!matchesContentMode(q, filter.mode)) return false;

    // 2. Priority filter
    if (activePriorities.size > 0 && !activePriorities.has(q.priority)) return false;
    if (activePriorities.size === 0) return false;

    // 3. Chapter & Topology multi-select filter
    if (chapterSet.size > 0 && !chapterSet.has(q.chapter)) return false;
    if (topologySet.size > 0 && !topologySet.has(q.topology)) return false;

    // 4. Difficulty filter
    if (filter.difficulty !== 'all' && q.difficulty !== filter.difficulty) return false;

    // 5. Method filter (case-insensitive so 'spwm' matches 'SPWM'; 'general' always visible in 'all')
    if (methodNorm !== 'all') {
      if (q.method.toLowerCase() !== methodNorm) return false;
    }

    // 6. Optional supplementary toggle (when explicitly unchecked, keep strictly core exam/lecturer items)
    if (filter.includeSupplementary === false && getQuestionRelevance(q).isSupplementary) {
      return false;
    }

    return true;
  });
}

/**
 * Builds a deduplicated session queue respecting SRS priority (wrong/due first),
 * never repeating an ID in the initial queue, and never padding beyond available matches.
 */
export function buildSessionQueue(
  matched: readonly AnyQuestion[],
  progress: Record<string, ProgressRecord>,
  sessionSize: 10 | 20 | 50 | 0,
  now: number = Date.now(),
  rng: () => number = Math.random,
): string[] {
  // Deduplicate by ID first
  const uniqueMap = new Map<string, AnyQuestion>();
  for (const q of matched) {
    if (!uniqueMap.has(q.id)) uniqueMap.set(q.id, q);
  }
  const unique = Array.from(uniqueMap.values());

  // Bucket by SRS urgency:
  // Bucket 0: Previously wrong/unknown and due (or streak === 0 with wrong/unknown > 0)
  // Bucket 1: Due for review (due <= now) or guessed
  // Bucket 2: Never seen
  // Bucket 3: Not yet due (mastered/scheduled in future)
  const b0: AnyQuestion[] = [];
  const b1: AnyQuestion[] = [];
  const b2: AnyQuestion[] = [];
  const b3: AnyQuestion[] = [];

  for (const q of unique) {
    const p = progress[q.id];
    if (!p) {
      b2.push(q);
    } else if ((p.wrong > 0 || p.unknown > 0) && p.streak === 0) {
      b0.push(q);
    } else if (p.due <= now || (p.guessed > 0 && p.streak === 0)) {
      b1.push(q);
    } else {
      b3.push(q);
    }
  }

  const shuffleByExamRelevance = (items: AnyQuestion[]): AnyQuestion[] => {
    const groups = new Map<number, AnyQuestion[]>();
    for (const q of items) {
      const rank = getExamPriorityRank(q);
      if (!groups.has(rank)) groups.set(rank, []);
      groups.get(rank)!.push(q);
    }
    const ranks = Array.from(groups.keys()).sort((a, b) => a - b);
    const out: AnyQuestion[] = [];
    for (const r of ranks) {
      out.push(...fisherYatesShuffle(groups.get(r)!, rng));
    }
    return out;
  };

  const ordered = [
    ...fisherYatesShuffle(b0, rng),
    ...fisherYatesShuffle(b1, rng),
    ...shuffleByExamRelevance(b2),
    ...shuffleByExamRelevance(b3),
  ];

  const ids = ordered.map((q) => q.id);
  if (sessionSize > 0 && ids.length > sessionSize) {
    return ids.slice(0, sessionSize);
  }
  return ids;
}

/**
 * Returns IDs for "Ôn sai / Đến hạn" quick mode.
 */
export function getWrongAndDueIds(
  dataset: DatasetBundle,
  progress: Record<string, ProgressRecord>,
  now: number = Date.now(),
): string[] {
  const result: Array<{ id: string; score: number }> = [];
  for (const q of dataset.allQuestions) {
    if (!isQuizEligibleStatus(q.status)) continue;
    const p = progress[q.id];
    if (!p) continue;
    const hasMistake = (p.wrong > 0 || p.unknown > 0) && p.streak === 0;
    const isGuessedOnly = p.guessed > 0 && p.streak === 0;
    const isDue = p.due <= now;
    if (hasMistake || isGuessedOnly || isDue) {
      const score = (hasMistake ? 100 : 0) + (isGuessedOnly ? 50 : 0) + (isDue ? 20 : 0) + p.wrong * 5;
      result.push({ id: q.id, score });
    }
  }
  result.sort((a, b) => b.score - a.score);
  return result.map((r) => r.id);
}

export function getAvailableChaptersAndTopologies(dataset: DatasetBundle): {
  chapters: string[];
  topologiesByChapter: Record<string, string[]>;
  methods: string[];
} {
  const chapterOrder = ['General', 'DC-DC', 'DC-AC', 'AC-AC'];
  const topoMap = new Map<string, Set<string>>();
  const methodSet = new Set<string>();

  for (const q of dataset.allQuestions) {
    if (!isQuizEligibleStatus(q.status)) continue;
    if (!topoMap.has(q.chapter)) topoMap.set(q.chapter, new Set());
    topoMap.get(q.chapter)!.add(q.topology);
    methodSet.add(q.method.toLowerCase());
  }

  const chapters = chapterOrder.filter((c) => topoMap.has(c));
  const topologiesByChapter: Record<string, string[]> = {};
  for (const c of chapters) {
    topologiesByChapter[c] = Array.from(topoMap.get(c)!).sort();
  }

  // Canonical method order
  const canonicalMethods = ['all', 'general', 'square', 'spwm', 'bipolar', 'unipolar', 'r', 'l', 'rl'];
  const methods: string[] = ['all'];
  for (const m of canonicalMethods.slice(1)) {
    if (methodSet.has(m)) {
      methods.push(m === 'r' ? 'R' : m === 'l' ? 'L' : m === 'rl' ? 'RL' : m);
    }
  }

  return { chapters, topologiesByChapter, methods };
}
