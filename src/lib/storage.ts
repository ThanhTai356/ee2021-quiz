import type {
  ActiveSession,
  AnyQuestion,
  DatasetBundle,
  FilterConfig,
  ProgressRecord,
  Rating,
  StoredAppState,
} from '../types';
import { createDefaultFilter } from './filters';

export const STORAGE_KEY = 'ee2021_quiz_state_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

export function createInitialState(): StoredAppState {
  return {
    schemaVersion: 1,
    theme: 'system',
    progress: {},
    filter: createDefaultFilter(),
    activeSession: null,
  };
}

export function loadAppState(storage: Pick<Storage, 'getItem'> = localStorage): StoredAppState {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== 1) {
      return createInitialState();
    }
    const base = createInitialState();
    return {
      schemaVersion: 1,
      theme: parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system' ? parsed.theme : 'system',
      progress: sanitizeProgressMap(parsed.progress),
      filter: sanitizeFilter(parsed.filter, base.filter),
      activeSession: sanitizeSession(parsed.activeSession),
    };
  } catch {
    return createInitialState();
  }
}

export function saveAppState(
  state: StoredAppState,
  storage: Pick<Storage, 'setItem'> = localStorage,
): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota exceeded or private mode; fail silently without crashing app
  }
}

function sanitizeFilter(raw: unknown, fallback: FilterConfig): FilterConfig {
  if (!raw || typeof raw !== 'object') return fallback;
  const f = raw as Partial<FilterConfig>;
  return {
    mode: typeof f.mode === 'string' ? f.mode : fallback.mode,
    chapters: Array.isArray(f.chapters) ? f.chapters.filter((x): x is string => typeof x === 'string') : [],
    topologies: Array.isArray(f.topologies) ? f.topologies.filter((x): x is string => typeof x === 'string') : [],
    priorities:
      Array.isArray(f.priorities) && f.priorities.length > 0
        ? f.priorities.filter((x): x is 'P1' | 'P2' | 'P3' => x === 'P1' || x === 'P2' || x === 'P3')
        : ['P1', 'P2'],
    includeP3: Boolean(f.includeP3),
    includeSupplementary: typeof f.includeSupplementary === 'boolean' ? f.includeSupplementary : true,
    difficulty: f.difficulty === 'easy' || f.difficulty === 'medium' || f.difficulty === 'hard' ? f.difficulty : 'all',
    method: typeof f.method === 'string' ? f.method : 'all',
    sessionSize: f.sessionSize === 10 || f.sessionSize === 20 || f.sessionSize === 50 || f.sessionSize === 0 ? f.sessionSize : 20,
  };
}

function sanitizeSession(raw: unknown): ActiveSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<ActiveSession>;
  if (typeof s.id !== 'string' || !Array.isArray(s.queue) || s.queue.length === 0) return null;
  return {
    id: s.id,
    createdAt: typeof s.createdAt === 'number' ? s.createdAt : Date.now(),
    filter: sanitizeFilter(s.filter, createDefaultFilter()),
    isWrongReview: Boolean(s.isWrongReview),
    queue: s.queue.filter((x): x is string => typeof x === 'string'),
    retryIds: Array.isArray(s.retryIds) ? s.retryIds.filter((x): x is string => typeof x === 'string') : [],
    currentIndex: typeof s.currentIndex === 'number' && s.currentIndex >= 0 ? s.currentIndex : 0,
    results: s.results && typeof s.results === 'object' ? (s.results as Record<string, Rating>) : {},
    skipped: Array.isArray(s.skipped) ? s.skipped.filter((x): x is string => typeof x === 'string') : [],
    templateInstances: s.templateInstances && typeof s.templateInstances === 'object' ? s.templateInstances : {},
  };
}

export function sanitizeProgressMap(raw: unknown): Record<string, ProgressRecord> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, ProgressRecord> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const r = val as Partial<ProgressRecord>;
    if (typeof r.questionId !== 'string' || r.questionId !== key) continue;
    out[key] = {
      questionId: r.questionId,
      correct: Math.max(0, Number(r.correct) || 0),
      wrong: Math.max(0, Number(r.wrong) || 0),
      guessed: Math.max(0, Number(r.guessed) || 0),
      unknown: Math.max(0, Number(r.unknown) || 0),
      lastAttempt: Number(r.lastAttempt) || 0,
      due: Number(r.due) || 0,
      streak: Math.max(0, Number(r.streak) || 0),
      tags: Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === 'string') : [],
    };
  }
  return out;
}

/**
 * Simple Spaced Repetition rules per ANTIGRAVITY_PROMPT.md:
 * - wrong / unknown: streak = 0, due = now + 1 day (and caller queues retry at end of session)
 * - guessed: NOT mastered (streak = 0, due = now + 1 day)
 * - correct: streak += 1; due = now + (1 day if streak==1, 3 days if streak==2, 7 days if streak>=3)
 */
export function applyRatingToProgress(
  existing: ProgressRecord | undefined,
  question: Pick<AnyQuestion, 'id' | 'chapter' | 'topology' | 'priority' | 'type'>,
  rating: Rating,
  now: number = Date.now(),
): ProgressRecord {
  const prev: ProgressRecord = existing ?? {
    questionId: question.id,
    correct: 0,
    wrong: 0,
    guessed: 0,
    unknown: 0,
    lastAttempt: 0,
    due: 0,
    streak: 0,
    tags: [question.chapter, question.topology, question.priority, question.type],
  };

  const next: ProgressRecord = {
    ...prev,
    lastAttempt: now,
    tags: Array.from(new Set([...prev.tags, question.chapter, question.topology, question.priority, question.type])),
  };

  if (rating === 'correct') {
    next.correct += 1;
    next.streak += 1;
    const days = next.streak === 1 ? 1 : next.streak === 2 ? 3 : 7;
    next.due = now + days * DAY_MS;
  } else if (rating === 'guessed') {
    next.guessed += 1;
    next.streak = 0; // guessed is NEVER treated as mastered
    next.due = now + 1 * DAY_MS;
  } else if (rating === 'unknown') {
    next.unknown += 1;
    next.streak = 0;
    next.due = now + 1 * DAY_MS;
  } else {
    next.wrong += 1;
    next.streak = 0;
    next.due = now + 1 * DAY_MS;
  }

  return next;
}

export interface ProgressExportPayload {
  app: 'ee2021-quiz';
  schemaVersion: 1;
  exportedAt: string;
  progress: Record<string, ProgressRecord>;
}

export function exportProgressJson(state: StoredAppState): string {
  const payload: ProgressExportPayload = {
    app: 'ee2021-quiz',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    progress: state.progress,
  };
  return JSON.stringify(payload, null, 2);
}

export function validateImportProgressJson(
  jsonText: string,
  validQuestionIds?: Set<string>,
): { ok: true; progress: Record<string, ProgressRecord>; count: number; skippedUnknown: number } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'File JSON không hợp lệ (lỗi cú pháp).' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Dữ liệu JSON phải là một đối tượng.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.schemaVersion !== 1 || typeof obj.progress !== 'object' || obj.progress === null) {
    return { ok: false, error: 'Sai cấu trúc schemaVersion (yêu cầu schemaVersion: 1 và trường progress).' };
  }

  const sanitized = sanitizeProgressMap(obj.progress);
  const filtered: Record<string, ProgressRecord> = {};
  let skippedUnknown = 0;

  for (const [id, rec] of Object.entries(sanitized)) {
    if (validQuestionIds && !validQuestionIds.has(id)) {
      skippedUnknown++;
      continue;
    }
    filtered[id] = rec;
  }

  return {
    ok: true,
    progress: filtered,
    count: Object.keys(filtered).length,
    skippedUnknown,
  };
}

export function mergeProgressMaps(
  current: Record<string, ProgressRecord>,
  incoming: Record<string, ProgressRecord>,
): Record<string, ProgressRecord> {
  const merged: Record<string, ProgressRecord> = { ...current };
  for (const [id, inc] of Object.entries(incoming)) {
    const cur = merged[id];
    if (!cur) {
      merged[id] = inc;
    } else {
      // Keep newer lastAttempt for streak/due, sum or max counts conservatively
      const newer = inc.lastAttempt >= cur.lastAttempt ? inc : cur;
      merged[id] = {
        questionId: id,
        correct: Math.max(cur.correct, inc.correct),
        wrong: Math.max(cur.wrong, inc.wrong),
        guessed: Math.max(cur.guessed, inc.guessed),
        unknown: Math.max(cur.unknown, inc.unknown),
        lastAttempt: Math.max(cur.lastAttempt, inc.lastAttempt),
        due: newer.due,
        streak: newer.streak,
        tags: Array.from(new Set([...cur.tags, ...inc.tags])),
      };
    }
  }
  return merged;
}

export interface GroupStats {
  key: string;
  total: number;
  attempted: number;
  mastered: number; // streak >= 1 and not due or correct > wrong
  wrongPending: number;
  due: number;
}

export function computeDetailedStats(
  dataset: DatasetBundle,
  progress: Record<string, ProgressRecord>,
  now: number = Date.now(),
): {
  overall: GroupStats;
  byChapter: GroupStats[];
  byMode: GroupStats[];
  byTopology: GroupStats[];
  byPriority: GroupStats[];
} {
  const eligible = dataset.allQuestions.filter((q) => q.status === 'VERIFIED' || q.status === 'DERIVED');

  const init = (key: string): GroupStats => ({
    key,
    total: 0,
    attempted: 0,
    mastered: 0,
    wrongPending: 0,
    due: 0,
  });

  const add = (bucket: GroupStats, q: AnyQuestion) => {
    bucket.total += 1;
    const p = progress[q.id];
    if (!p) return;
    bucket.attempted += 1;
    if (p.streak >= 1) bucket.mastered += 1;
    if ((p.wrong > 0 || p.unknown > 0) && p.streak === 0) bucket.wrongPending += 1;
    if (p.due <= now) bucket.due += 1;
  };

  const overall = init('all');
  const chMap = new Map<string, GroupStats>();
  const modeMap = new Map<string, GroupStats>();
  const topMap = new Map<string, GroupStats>();
  const prioMap = new Map<string, GroupStats>();

  for (const q of eligible) {
    add(overall, q);

    if (!chMap.has(q.chapter)) chMap.set(q.chapter, init(q.chapter));
    add(chMap.get(q.chapter)!, q);

    if (!topMap.has(q.topology)) topMap.set(q.topology, init(q.topology));
    add(topMap.get(q.topology)!, q);

    if (!prioMap.has(q.priority)) prioMap.set(q.priority, init(q.priority));
    add(prioMap.get(q.priority)!, q);

    const primaryMode = q.type === 'mistake' ? 'mistake' : q.type === 'exam_drill' ? 'quick_calculation' : q.modes[0] ?? q.type;
    if (!modeMap.has(primaryMode)) modeMap.set(primaryMode, init(primaryMode));
    add(modeMap.get(primaryMode)!, q);
  }

  return {
    overall,
    byChapter: Array.from(chMap.values()),
    byMode: Array.from(modeMap.values()),
    byTopology: Array.from(topMap.values()).sort((a, b) => b.total - a.total),
    byPriority: ['P1', 'P2', 'P3'].map((k) => prioMap.get(k) ?? init(k)),
  };
}
