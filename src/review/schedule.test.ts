import type { Exercise, Unit } from '@/content';
import { mergeProgress } from '@/progress/merge';
import { emptyProgress, type AnswerRecord, type Progress } from '@/progress/schema';
import { boxAfter, dueItems, learnedItems, type ScheduledItem } from '@/review/schedule';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

function unit(id: string, wordIds: string[], exercises: Exercise[] = []): Unit {
  const [track] = id.split('-');
  return {
    id,
    track: track === 'kids' || track === 'work' ? track : 'everyday',
    level: 'a0',
    number: Number(id.slice(id.lastIndexOf('u') + 1)),
    title: id,
    picture: 'open_book',
    goals: [],
    source: 'original',
    words: wordIds.map((word) => ({ id: `${id}-${word}`, en: word, vi: word })),
    exercises,
  };
}

const u1 = unit('everyday-a0-u1', ['hello', 'goodbye', 'thank-you']);
/** A unit whose words have example phrases and which has two build_sentence exercises. */
const u3: Unit = {
  ...unit('everyday-a0-u3', ['coffee', 'tea'], [
    { id: 'everyday-a0-u3-e01', type: 'choose_meaning', prompt: 'everyday-a0-u3-coffee', options: ['coffee', 'tea', 'x'], answer: 'coffee' },
    { id: 'everyday-a0-u3-e02', type: 'build_sentence', prompt: 'Cho tôi trà.', tiles: ['tea', 'A', 'please'], answer: ['A', 'tea', 'please'] },
    { id: 'everyday-a0-u3-e03', type: 'build_sentence', prompt: 'Tôi thích cà phê.', tiles: ['like', 'I', 'coffee'], answer: ['I', 'like', 'coffee'] },
  ]),
};
u3.words[0] = { ...u3.words[0], example: { en: 'A coffee, please.', vi: 'Cho tôi một cà phê.' } };
const u2 = unit('everyday-a0-u2', ['one', 'two']);
const units = [u1, u2];

const COMPLETED = '2026-11-27T08:00:00.000Z';
const completedAt = Date.parse(COMPLETED);

function at(offset: number): string {
  return new Date(completedAt + offset).toISOString();
}

function progressWith(lessons: Record<string, string>, answers: Record<string, AnswerRecord[]> = {}): Progress {
  const progress = emptyProgress('local');
  for (const [unitId, time] of Object.entries(lessons)) {
    progress.lessons[unitId] = {
      firstCompletedAt: time,
      lastCompletedAt: time,
      bestCorrect: 10,
      total: 10,
      timesCompleted: 1,
    };
  }
  return { ...progress, answers };
}

function dueIds(progress: Progress, now: number, among: readonly Unit[] = units): string[] {
  return dueItems(progress, among, new Date(now)).map((entry) => entry.id);
}

function scheduleOf(progress: Progress, itemId: string, among: readonly Unit[] = units) {
  const entry = learnedItems(progress, among).find((e) => e.id === itemId);
  if (!entry) throw new Error(`${itemId} is not learned`);
  return { box: entry.box, dueAt: entry.dueAt.toISOString() };
}

const wordOf = (entry: ScheduledItem) => (entry.kind === 'sentence' ? undefined : entry.word);

describe('review schedule', () => {
  it('has nothing to review before any lesson is finished', () => {
    const progress = emptyProgress('local');

    expect(learnedItems(progress, units)).toEqual([]);
    expect(dueIds(progress, completedAt + 365 * DAY)).toEqual([]);
  });

  it('never brings back a word from a unit that is not finished', () => {
    const progress = progressWith({ 'everyday-a0-u1': COMPLETED });

    const due = dueIds(progress, completedAt + 365 * DAY);

    expect(due).toEqual(['everyday-a0-u1-hello', 'everyday-a0-u1-goodbye', 'everyday-a0-u1-thank-you']);
    expect(due).not.toContain('everyday-a0-u2-one');
  });

  it('puts the words of a finished unit in box 1, due 10 minutes later', () => {
    const progress = progressWith({ 'everyday-a0-u1': COMPLETED });

    expect(scheduleOf(progress, 'everyday-a0-u1-hello')).toEqual({
      box: 1,
      dueAt: '2026-11-27T08:10:00.000Z',
    });
    expect(dueIds(progress, completedAt + 9 * MINUTE)).toEqual([]);
    expect(dueIds(progress, completedAt + 10 * MINUTE)).toHaveLength(3);
  });

  it('waits 1, 3, 7, 16 and 35 days after each right answer in a row, then stays at 35 days', () => {
    const answers: AnswerRecord[] = [];
    const expected = [
      { box: 2, dueAt: '2026-11-28T08:00:00.000Z' },
      { box: 3, dueAt: '2026-11-30T08:00:00.000Z' },
      { box: 4, dueAt: '2026-12-04T08:00:00.000Z' },
      { box: 5, dueAt: '2026-12-13T08:00:00.000Z' },
      { box: 6, dueAt: '2027-01-01T08:00:00.000Z' },
      { box: 6, dueAt: '2027-01-01T08:00:00.000Z' },
    ];
    const seen = expected.map((_, i) => {
      answers.push({ at: COMPLETED, correct: true });
      return scheduleOf(
        progressWith({ 'everyday-a0-u1': COMPLETED }, { 'everyday-a0-u1-hello': [...answers] }),
        'everyday-a0-u1-hello',
      );
    });

    expect(seen).toEqual(expected);
  });

  it('counts each interval from the last answer', () => {
    const progress = progressWith(
      { 'everyday-a0-u1': COMPLETED },
      {
        'everyday-a0-u1-hello': [
          { at: at(10 * MINUTE), correct: true },
          { at: at(2 * DAY), correct: true },
        ],
      },
    );

    expect(scheduleOf(progress, 'everyday-a0-u1-hello')).toEqual({
      box: 3,
      dueAt: '2026-12-02T08:00:00.000Z',
    });
  });

  it('moves a word answered wrongly down one box, not back to box 1', () => {
    const progress = progressWith(
      { 'everyday-a0-u1': COMPLETED },
      {
        'everyday-a0-u1-hello': [
          { at: at(10 * MINUTE), correct: true },
          { at: at(1 * DAY), correct: true },
          { at: at(4 * DAY), correct: true },
          { at: at(11 * DAY), correct: false },
        ],
      },
    );

    // Box 4 after three right answers; the miss leaves it in box 3, due 3 days later.
    expect(scheduleOf(progress, 'everyday-a0-u1-hello')).toEqual({
      box: 3,
      dueAt: '2026-12-11T08:00:00.000Z',
    });
  });

  it('a miss in box 1 keeps the word in box 1, due 10 minutes later', () => {
    const progress = progressWith(
      { 'everyday-a0-u1': COMPLETED },
      { 'everyday-a0-u1-hello': [{ at: at(1 * DAY), correct: false }] },
    );

    expect(scheduleOf(progress, 'everyday-a0-u1-hello')).toEqual({ box: 1, dueAt: '2026-11-28T08:10:00.000Z' });
  });

  it('a miss in the last box drops the word to box 5, due 16 days later', () => {
    const answers: AnswerRecord[] = [1, 2, 4, 8, 16, 40].map((day, i) => ({ at: at(day * DAY), correct: i < 5 }));
    const progress = progressWith({ 'everyday-a0-u1': COMPLETED }, { 'everyday-a0-u1-hello': answers });

    expect(scheduleOf(progress, 'everyday-a0-u1-hello')).toEqual({ box: 5, dueAt: '2027-01-22T08:00:00.000Z' });
  });

  it('moves one box up for a right answer and one down for a miss, between box 1 and box 6', () => {
    expect([1, 2, 3, 4, 5, 6].map((box) => boxAfter(box as 1, true))).toEqual([2, 3, 4, 5, 6, 6]);
    expect([1, 2, 3, 4, 5, 6].map((box) => boxAfter(box as 1, false))).toEqual([1, 1, 2, 3, 4, 5]);
  });

  it('takes the box saved with an answer as it is, and walks only the answers after it', () => {
    const progress = progressWith(
      { 'everyday-a0-u1': COMPLETED },
      {
        'everyday-a0-u1-hello': [
          { at: at(1 * DAY), correct: true, box: 5 },
          { at: at(20 * DAY), correct: false },
        ],
      },
    );

    expect(scheduleOf(progress, 'everyday-a0-u1-hello')).toEqual({ box: 4, dueAt: '2026-12-24T08:00:00.000Z' });
  });

  it('an older app history with no saved boxes is read with the new rule: a miss drops one box', () => {
    // Saved by an earlier version, which sent a miss back to box 1 (it would be due on 2026-12-01 08:10).
    const progress = progressWith(
      { 'everyday-a0-u1': COMPLETED },
      {
        'everyday-a0-u1-hello': [
          { at: at(10 * MINUTE), correct: true },
          { at: at(1 * DAY), correct: true },
          { at: at(4 * DAY), correct: false },
        ],
      },
    );

    expect(scheduleOf(progress, 'everyday-a0-u1-hello')).toEqual({ box: 2, dueAt: '2026-12-02T08:00:00.000Z' });
  });

  it('brings a word answered wrongly back before the same word answered rightly', () => {
    const answeredAt = at(10 * MINUTE);
    const progress = progressWith(
      { 'everyday-a0-u1': COMPLETED },
      {
        'everyday-a0-u1-hello': [{ at: answeredAt, correct: false }],
        'everyday-a0-u1-goodbye': [{ at: answeredAt, correct: true }],
        'everyday-a0-u1-thank-you': [{ at: answeredAt, correct: true }],
      },
    );

    expect(dueIds(progress, completedAt + 30 * MINUTE)).toEqual(['everyday-a0-u1-hello']);
    expect(dueIds(progress, completedAt + 2 * DAY)).toEqual([
      'everyday-a0-u1-hello',
      'everyday-a0-u1-goodbye',
      'everyday-a0-u1-thank-you',
    ]);
  });

  it('lists the longest-waiting word first', () => {
    const progress = progressWith(
      { 'everyday-a0-u1': COMPLETED, 'everyday-a0-u2': at(1 * DAY) },
      { 'everyday-a0-u1-hello': [{ at: at(2 * DAY), correct: false }] },
    );

    expect(dueIds(progress, completedAt + 3 * DAY)).toEqual([
      'everyday-a0-u1-goodbye',
      'everyday-a0-u1-thank-you',
      'everyday-a0-u2-one',
      'everyday-a0-u2-two',
      'everyday-a0-u1-hello',
    ]);
  });

  it('ignores answers given before the unit was finished', () => {
    const progress = progressWith(
      { 'everyday-a0-u1': COMPLETED },
      { 'everyday-a0-u1-hello': [{ at: at(-1 * DAY), correct: true }] },
    );

    expect(scheduleOf(progress, 'everyday-a0-u1-hello')).toEqual({
      box: 1,
      dueAt: '2026-11-27T08:10:00.000Z',
    });
  });

  it('reads the clock it is given, never the system clock', () => {
    const progress = progressWith({ 'everyday-a0-u1': COMPLETED });
    const spy = jest.spyOn(Date, 'now').mockReturnValue(completedAt + 365 * DAY);

    expect(dueIds(progress, completedAt)).toEqual([]);
    spy.mockRestore();
  });

  it('tells which unit and track each word comes from', () => {
    const progress = progressWith({ 'everyday-a0-u2': COMPLETED });

    expect(learnedItems(progress, units).map((e) => [wordOf(e)?.en, e.unitId, e.track])).toEqual([
      ['one', 'everyday-a0-u2', 'everyday'],
      ['two', 'everyday-a0-u2', 'everyday'],
    ]);
  });
});

describe('review schedule: phrases and sentences', () => {
  const coffee = 'everyday-a0-u3-coffee';
  const coffeePhrase = 'everyday-a0-u3-coffee#example';
  const among = [u3];
  const kinds = (progress: Progress) => learnedItems(progress, among).map((e) => [e.kind, e.id]);

  it('a finished unit brings its words and its build_sentence answers into review, not its other exercises', () => {
    const progress = progressWith({ 'everyday-a0-u3': COMPLETED });

    expect(kinds(progress)).toEqual([
      ['word', 'everyday-a0-u3-coffee'],
      ['word', 'everyday-a0-u3-tea'],
      ['sentence', 'everyday-a0-u3-e02#sentence'],
      ['sentence', 'everyday-a0-u3-e03#sentence'],
    ]);
    expect(scheduleOf(progress, 'everyday-a0-u3-e02#sentence', among)).toEqual({ box: 1, dueAt: '2026-11-27T08:10:00.000Z' });
  });

  it('a sentence is scheduled from its review answers, read under its own id, never from the lesson exercise', () => {
    const progress = progressWith(
      { 'everyday-a0-u3': COMPLETED },
      {
        // Lesson answers, before and after the unit was finished (a replay), do not move it.
        'everyday-a0-u3-e02': [
          { at: at(-5 * MINUTE), correct: false },
          { at: at(3 * DAY), correct: false },
        ],
        'everyday-a0-u3-e02#sentence': [
          { at: at(1 * DAY), correct: true },
          { at: at(2 * DAY), correct: true },
          { at: at(5 * DAY), correct: false },
        ],
      },
    );

    expect(scheduleOf(progress, 'everyday-a0-u3-e02#sentence', among)).toEqual({ box: 2, dueAt: '2026-12-03T08:00:00.000Z' });
  });

  it("a word's example phrase comes into review once the word reaches box 3, in box 1, 10 minutes later", () => {
    const once = progressWith({ 'everyday-a0-u3': COMPLETED }, { [coffee]: [{ at: at(1 * DAY), correct: true }] });
    expect(kinds(once).map(([, id]) => id)).not.toContain(coffeePhrase);

    const twice = progressWith(
      { 'everyday-a0-u3': COMPLETED },
      { [coffee]: [{ at: at(1 * DAY), correct: true }, { at: at(2 * DAY), correct: true }] },
    );
    expect(scheduleOf(twice, coffeePhrase, among)).toEqual({ box: 1, dueAt: '2026-11-29T08:10:00.000Z' });
  });

  it('a word with no example has no phrase to review', () => {
    const answers = [1, 2, 4].map((day) => ({ at: at(day * DAY), correct: true }));
    const progress = progressWith({ 'everyday-a0-u3': COMPLETED }, { 'everyday-a0-u3-tea': answers });

    expect(kinds(progress).map(([, id]) => id)).not.toContain('everyday-a0-u3-tea#example');
  });

  it('a phrase moves up and down a box with its own answers, as a word does', () => {
    const progress = progressWith(
      { 'everyday-a0-u3': COMPLETED },
      {
        [coffee]: [{ at: at(1 * DAY), correct: true }, { at: at(2 * DAY), correct: true }],
        [coffeePhrase]: [
          { at: at(2 * DAY + 10 * MINUTE), correct: true },
          { at: at(4 * DAY), correct: true },
          { at: at(8 * DAY), correct: false },
        ],
      },
    );

    expect(scheduleOf(progress, coffeePhrase, among)).toEqual({ box: 2, dueAt: '2026-12-06T08:00:00.000Z' });
  });

  it('a phrase already answered stays in review even when its word falls back below box 3', () => {
    const progress = progressWith(
      { 'everyday-a0-u3': COMPLETED },
      {
        [coffee]: [
          { at: at(1 * DAY), correct: true },
          { at: at(2 * DAY), correct: true },
          { at: at(5 * DAY), correct: false },
          { at: at(6 * DAY), correct: false },
        ],
        [coffeePhrase]: [{ at: at(3 * DAY), correct: true }],
      },
    );

    expect(scheduleOf(progress, coffeePhrase, among)).toEqual({ box: 2, dueAt: '2026-12-01T08:00:00.000Z' });
  });

  it('lists due words, phrases and sentences together, the longest-waiting first', () => {
    const progress = progressWith(
      { 'everyday-a0-u3': COMPLETED },
      {
        [coffee]: [{ at: at(1 * DAY), correct: true }, { at: at(2 * DAY), correct: true }],
        'everyday-a0-u3-tea': [{ at: at(1 * DAY), correct: true }],
        'everyday-a0-u3-e03#sentence': [{ at: at(1 * DAY), correct: true }],
      },
    );

    expect(dueIds(progress, completedAt + 2 * DAY + 10 * MINUTE, among)).toEqual([
      'everyday-a0-u3-e02#sentence',
      'everyday-a0-u3-tea',
      'everyday-a0-u3-e03#sentence',
      coffeePhrase,
    ]);
  });
});

describe('review schedule with answer histories cut to the last 7', () => {
  /** A seeded generator (mulberry32), so every run checks the same histories. */
  function random(seed: number): () => number {
    let state = seed;
    return () => {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  it('gives every item the same box and due time as its full history when the review saves each box, over 2000 random histories', () => {
    const next = random(20261128);
    const wordId = 'everyday-a0-u1-hello';
    for (let run = 0; run < 2000; run += 1) {
      const length = Math.floor(next() * 30);
      // Answers from a day before the lesson (ignored by the schedule) to 60 days after.
      let time = completedAt - DAY;
      const answers: AnswerRecord[] = [];
      for (let i = 0; i < length; i += 1) {
        time += Math.floor(next() * 4 * DAY);
        const correct = next() < 0.75;
        const before = progressWith({ 'everyday-a0-u1': COMPLETED }, { [wordId]: [...answers] });
        // As the review saves it: the box the answer leads to, from the schedule before it.
        const entry = learnedItems(before, units).find((e) => e.id === wordId);
        const at = new Date(time).toISOString();
        answers.push(time < completedAt || !entry ? { at, correct } : { at, correct, box: boxAfter(entry.box, correct) });
      }
      const full = progressWith({ 'everyday-a0-u1': COMPLETED }, { [wordId]: answers });

      const cut = mergeProgress(full, emptyProgress('local'));

      expect(cut.answers[wordId].length).toBeLessThanOrEqual(7);
      expect(scheduleOf(cut, wordId)).toEqual(scheduleOf(full, wordId));
    }
  });
});
