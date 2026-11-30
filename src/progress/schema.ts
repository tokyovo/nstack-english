/**
 * The saved shape of a profile's progress. Bump PROGRESS_SCHEMA_VERSION whenever it changes and
 * add a step to MIGRATIONS that turns the previous version into the new one, so saved progress
 * is upgraded, never lost.
 */
import { mergeDays } from './merge.ts';

export const PROGRESS_SCHEMA_VERSION = 2;

/**
 * The device copy of whoever learns without a child profile: a signed-out learner or the parent.
 * A child learning on the device has its own copy, saved under the child's profile id.
 */
export const LOCAL_PROFILE_ID = 'local';

export type LessonCompletion = {
  firstCompletedAt: string;
  lastCompletedAt: string;
  bestCorrect: number;
  total: number;
  timesCompleted: number;
};

/**
 * One answer to an item. `box` (1 to 6) is the review box the answer moved the item to, saved by
 * the review (src/review/schedule.ts); lesson answers and answers saved by earlier versions have none.
 */
export type AnswerRecord = { at: string; correct: boolean; box?: number };

export type Progress = {
  schemaVersion: typeof PROGRESS_SCHEMA_VERSION;
  profileId: string;
  /** Keyed by unit id, e.g. `everyday-a0-u1`. */
  lessons: Record<string, LessonCompletion>;
  /** Keyed by item id, e.g. `everyday-a0-u1-3`; each list is oldest first. */
  answers: Record<string, AnswerRecord[]>;
  /** The days with at least one answer, `YYYY-MM-DD` in the learner's time zone, oldest first, each once. */
  days: string[];
};

type SavedDocument = Record<string, unknown>;

/** Keyed by the version a step upgrades from. */
export type Migrations = Record<number, (saved: SavedDocument) => SavedDocument>;

export const MIGRATIONS: Migrations = {
  /**
   * Version 2 adds the practised days. Their time zone was not saved, so they are rebuilt from the
   * UTC dates of the kept answers, the same on the device and the server; a few may be a day off.
   */
  1: (saved) => ({ ...saved, days: utcDaysOfAnswers(saved.answers) }),
};

export function emptyProgress(profileId: string): Progress {
  return { schemaVersion: PROGRESS_SCHEMA_VERSION, profileId, lessons: {}, answers: {}, days: [] };
}

/** The date of `time` in the device's time zone, `YYYY-MM-DD`. */
export function localDay(time: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${time.getFullYear()}-${pad(time.getMonth() + 1)}-${pad(time.getDate())}`;
}

function utcDay(time: Date): string {
  return time.toISOString().slice(0, 10);
}

/** Left for the validation to refuse when the answers are not a record of lists. */
function utcDaysOfAnswers(answers: unknown): string[] {
  if (!isRecord(answers)) return [];
  const times = Object.values(answers).flatMap((history) => (Array.isArray(history) ? history : []));
  const days = times.flatMap((answer) => (isRecord(answer) && isTime(answer.at) ? [utcDay(new Date(answer.at))] : []));
  return mergeDays(days, []);
}

function isRecord(value: unknown): value is SavedDocument {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Brings saved progress up to `targetVersion` by running each migration step in turn.
 * Returns null when it cannot: no version, a missing step, or a version newer than the app.
 */
export function upgradeProgress(
  saved: unknown,
  migrations: Migrations,
  targetVersion: number
): SavedDocument | null {
  if (!isRecord(saved) || !Number.isInteger(saved.schemaVersion)) return null;
  let document = saved;
  for (let version = Number(saved.schemaVersion); version < targetVersion; version++) {
    const step = migrations[version];
    if (!step) return null;
    document = { ...step(document), schemaVersion: version + 1 };
  }
  return document.schemaVersion === targetVersion ? document : null;
}

function isTime(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 0;
}

function isLessonCompletion(value: unknown): value is LessonCompletion {
  return (
    isRecord(value) &&
    isTime(value.firstCompletedAt) &&
    isTime(value.lastCompletedAt) &&
    isCount(value.bestCorrect) &&
    isCount(value.total) &&
    isCount(value.timesCompleted)
  );
}

function isAnswerHistory(value: unknown): value is AnswerRecord[] {
  return (
    Array.isArray(value) &&
    value.every((answer) => isRecord(answer) && isTime(answer.at) && typeof answer.correct === 'boolean')
  );
}

/**
 * Each answer as `{ at, correct }`, with its `box` only when it is a whole number from 1 to 6: a box
 * from a later version with more boxes, or any other field, is dropped rather than the document refused.
 */
function cleanAnswers(answers: Record<string, AnswerRecord[]>): Record<string, AnswerRecord[]> {
  const clean = (answer: AnswerRecord): AnswerRecord =>
    Number.isInteger(answer.box) && Number(answer.box) >= 1 && Number(answer.box) <= 6
      ? { at: answer.at, correct: answer.correct, box: answer.box }
      : { at: answer.at, correct: answer.correct };
  return Object.fromEntries(Object.entries(answers).map(([id, history]) => [id, history.map(clean)]));
}

/** A real calendar date written `YYYY-MM-DD`. */
function isDay(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    utcDay(new Date(value)) === value
  );
}

function isDays(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isDay);
}

/** The latest day a learner anywhere can be in at `now`: the UTC date plus one, as east of UTC it is already tomorrow. */
function latestDayAt(now: Date): string {
  return utcDay(new Date(now.getTime() + 24 * 60 * 60 * 1000));
}

function isRecordOf<T>(value: unknown, isEntry: (entry: unknown) => entry is T): value is Record<string, T> {
  return isRecord(value) && Object.values(value).every(isEntry);
}

type ParseOptions = {
  /**
   * When given, practised days later than the UTC date of `now` plus one day are dropped, so a
   * wrong device clock neither fills the future nor stops the rest of the document from saving.
   */
  now?: Date;
};

/** Reads progress saved by any earlier version of the app, or null when it is unreadable. */
export function parseProgress(saved: unknown, profileId: string, { now }: ParseOptions = {}): Progress | null {
  const document = upgradeProgress(saved, MIGRATIONS, PROGRESS_SCHEMA_VERSION);
  if (
    !document ||
    document.profileId !== profileId ||
    !isRecordOf(document.lessons, isLessonCompletion) ||
    !isRecordOf(document.answers, isAnswerHistory) ||
    !isDays(document.days)
  ) {
    return null;
  }
  const latest = now && latestDayAt(now);
  const days = latest === undefined ? document.days : document.days.filter((day) => day <= latest);
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    profileId,
    lessons: document.lessons,
    answers: cleanAnswers(document.answers),
    days: mergeDays(days, []),
  };
}
