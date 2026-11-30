// When each learned item comes back for review: Leitner boxes worked out from the progress the
// store already keeps, so the schedule has no state of its own.
//
// Three kinds of item are reviewed, each read under its own id in `progress.answers`:
// - a word (its id), from when its unit is first finished;
// - a word's example phrase (`exampleItemId`), from when the word first reaches box 3, so a
//   phrase comes once its word is known;
// - a sentence a build_sentence exercise asks for (`sentenceItemId`), from when its unit is first
//   finished. Lesson answers to the exercise are saved under the exercise id and never move it.
// An item enters box 1. A right answer moves it up one box, a wrong one down one box (box 1
// stays box 1). An answer saved with a `box` (as the review saves them) puts the item in that box,
// so the box never depends on answers older than the last such one, which a merge may have cut.
// Every answer the review saves has one; only an app from before boxes saves answers without, and
// seven of those in a row after the last boxed one can cut it, which then walks from box 1.
import { exampleItemId, sentenceItemId, type Exercise, type Track, type Unit, type Word } from '@/content';
import type { AnswerRecord, Progress } from '@/progress';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

export type Box = 1 | 2 | 3 | 4 | 5 | 6;

/** How long an item waits in each box before it is due again. */
const INTERVALS: Record<Box, number> = {
  1: 10 * MINUTE,
  2: 1 * DAY,
  3: 3 * DAY,
  4: 7 * DAY,
  5: 16 * DAY,
  6: 35 * DAY,
};

/** The box a word must reach before its example phrase comes into review. */
const PHRASE_FROM_BOX: Box = 3;

/** Where an answer moves an item: one box up when right, one down when wrong, within box 1 to 6. */
export function boxAfter(box: Box, correct: boolean): Box {
  return (correct ? Math.min(box + 1, 6) : Math.max(box - 1, 1)) as Box;
}

type BuildSentence = Extract<Exercise, { type: 'build_sentence' }>;

type Timing = { box: Box; dueAt: Date; /** Whether the item has been answered since it was learned. */ reviewed: boolean };
type Origin = { id: string; unitId: string; track: Track };

export type ScheduledItem = Origin &
  Timing &
  (
    | { kind: 'word'; word: Word }
    | { kind: 'phrase'; word: Word & { example: NonNullable<Word['example']> } }
    | { kind: 'sentence'; exercise: BuildSentence }
  );

/** Why nothing is due: no lesson finished, items learned but never reviewed yet, or all reviewed for now. */
export type NothingDue = 'notLearned' | 'firstReviewSoon' | 'allReviewed';

function isBox(value: unknown): value is Box {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 6;
}

/** The answers from `enteredAt` on, walked from box 1; `reachedAt` is when the walk first reached box `reach`. */
function walk(enteredAt: number, answers: readonly AnswerRecord[], reach?: Box): Timing & { reachedAt?: number } {
  let box: Box = 1;
  let lastSeen = enteredAt;
  let reachedAt: number | undefined;
  for (const answer of answers) {
    const answeredAt = Date.parse(answer.at);
    if (answeredAt < enteredAt) continue;
    box = isBox(answer.box) ? answer.box : boxAfter(box, answer.correct);
    lastSeen = answeredAt;
    if (reach !== undefined && reachedAt === undefined && box >= reach) reachedAt = answeredAt;
  }
  return { box, dueAt: new Date(lastSeen + INTERVALS[box]), reviewed: lastSeen !== enteredAt, reachedAt };
}

function timing({ box, dueAt, reviewed }: Timing): Timing {
  return { box, dueAt, reviewed };
}

/**
 * When a phrase came into review: when its word first reached box 3, or its own first answer if
 * that is earlier (the word's history may since have been cut). Undefined while neither happened.
 */
function phraseEnteredAt(wordReachedAt: number | undefined, own: readonly AnswerRecord[], unitEnteredAt: number) {
  const ownFirst = own.map((answer) => Date.parse(answer.at)).filter((time) => time >= unitEnteredAt);
  const times = [...(wordReachedAt === undefined ? [] : [wordReachedAt]), ...ownFirst];
  return times.length === 0 ? undefined : Math.min(...times);
}

function itemsOfUnit(progress: Progress, unit: Unit): ScheduledItem[] {
  const completion = progress.lessons[unit.id];
  if (!completion) return [];
  const enteredAt = Date.parse(completion.firstCompletedAt);
  const answersOf = (id: string) => progress.answers[id] ?? [];
  const origin = (id: string): Origin => ({ id, unitId: unit.id, track: unit.track });

  const words: ScheduledItem[] = [];
  const phrases: ScheduledItem[] = [];
  for (const word of unit.words) {
    const scheduled = walk(enteredAt, answersOf(word.id), PHRASE_FROM_BOX);
    words.push({ ...origin(word.id), kind: 'word', word, ...timing(scheduled) });
    const { example } = word;
    if (!example) continue;
    const id = exampleItemId(word);
    const phraseAt = phraseEnteredAt(scheduled.reachedAt, answersOf(id), enteredAt);
    if (phraseAt === undefined) continue;
    phrases.push({ ...origin(id), kind: 'phrase', word: { ...word, example }, ...timing(walk(phraseAt, answersOf(id))) });
  }
  const sentences = unit.exercises.flatMap((exercise): ScheduledItem[] =>
    exercise.type === 'build_sentence'
      ? [{ ...origin(sentenceItemId(exercise)), kind: 'sentence', exercise, ...timing(walk(enteredAt, answersOf(sentenceItemId(exercise)))) }]
      : []
  );
  return [...words, ...sentences, ...phrases];
}

/** Every item of a finished unit, in the order of `units`, with its box and when it is due. */
export function learnedItems(progress: Progress, units: readonly Unit[]): ScheduledItem[] {
  return units.flatMap((unit) => itemsOfUnit(progress, unit));
}

/** The items due at `now`, the one waiting longest first. */
export function dueItems(progress: Progress, units: readonly Unit[], now: Date): ScheduledItem[] {
  return learnedItems(progress, units)
    .filter((entry) => entry.dueAt.getTime() <= now.getTime())
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime());
}

/** Why nothing is due, for when `dueItems` is empty. */
export function whyNothingDue(progress: Progress, units: readonly Unit[]): NothingDue {
  const learned = learnedItems(progress, units);
  if (learned.length === 0) return 'notLearned';
  return learned.some((entry) => !entry.reviewed) ? 'firstReviewSoon' : 'allReviewed';
}
