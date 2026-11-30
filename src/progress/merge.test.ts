import { KEPT_DAYS, mergeProgress } from './merge';
import type { Progress } from './schema';

const PROFILE = 'p1';

function progress(lessons: Progress['lessons'], answers: Progress['answers'] = {}, days: string[] = []): Progress {
  return { schemaVersion: 2, profileId: PROFILE, lessons, answers, days };
}

/** The `n`th day after 1 January 2025. */
function day(n: number): string {
  return new Date(Date.UTC(2025, 0, 1) + n * 86_400_000).toISOString().slice(0, 10);
}

function span(from: number, count: number): string[] {
  return Array.from({ length: count }, (_, n) => day(from + n));
}

const phone = progress(
  {
    'everyday-a0-u1': {
      firstCompletedAt: '2026-11-20T08:00:00.000Z',
      lastCompletedAt: '2026-11-25T08:00:00.000Z',
      bestCorrect: 7,
      total: 10,
      timesCompleted: 2,
    },
    'everyday-a0-u2': {
      firstCompletedAt: '2026-11-26T08:00:00.000Z',
      lastCompletedAt: '2026-11-26T08:00:00.000Z',
      bestCorrect: 10,
      total: 10,
      timesCompleted: 1,
    },
  },
  {
    'everyday-a0-u1-1': [
      { at: '2026-11-20T08:01:00.000Z', correct: false },
      { at: '2026-11-25T08:01:00.000Z', correct: true },
    ],
  },
  ['2026-11-20', '2026-11-25', '2026-11-26']
);

const web = progress(
  {
    'everyday-a0-u1': {
      firstCompletedAt: '2026-11-22T08:00:00.000Z',
      lastCompletedAt: '2026-11-27T08:00:00.000Z',
      bestCorrect: 9,
      total: 10,
      timesCompleted: 1,
    },
    'work-a0-u1': {
      firstCompletedAt: '2026-11-27T09:00:00.000Z',
      lastCompletedAt: '2026-11-27T09:00:00.000Z',
      bestCorrect: 4,
      total: 12,
      timesCompleted: 1,
    },
  },
  {
    'everyday-a0-u1-1': [
      { at: '2026-11-22T08:01:00.000Z', correct: true },
      { at: '2026-11-25T08:01:00.000Z', correct: true },
    ],
    'work-a0-u1-2': [{ at: '2026-11-27T09:01:00.000Z', correct: false }],
  },
  ['2026-11-22', '2026-11-25', '2026-11-27']
);

describe('mergeProgress', () => {
  it('keeps the earliest first completion, the latest last completion and the best score of a lesson', () => {
    const merged = mergeProgress(phone, web);

    expect(merged.lessons['everyday-a0-u1']).toEqual({
      firstCompletedAt: '2026-11-20T08:00:00.000Z',
      lastCompletedAt: '2026-11-27T08:00:00.000Z',
      bestCorrect: 9,
      total: 10,
      timesCompleted: 2,
    });
  });

  it('keeps lessons completed on only one side', () => {
    const merged = mergeProgress(phone, web);

    expect(Object.keys(merged.lessons).sort()).toEqual(['everyday-a0-u1', 'everyday-a0-u2', 'work-a0-u1']);
    expect(merged.lessons['everyday-a0-u2']).toEqual(phone.lessons['everyday-a0-u2']);
    expect(merged.lessons['work-a0-u1']).toEqual(web.lessons['work-a0-u1']);
  });

  it('unions the answers to each item, oldest first, keeping an answer both sides have once', () => {
    const merged = mergeProgress(phone, web);

    expect(merged.answers).toEqual({
      'everyday-a0-u1-1': [
        { at: '2026-11-20T08:01:00.000Z', correct: false },
        { at: '2026-11-22T08:01:00.000Z', correct: true },
        { at: '2026-11-25T08:01:00.000Z', correct: true },
      ],
      'work-a0-u1-2': [{ at: '2026-11-27T09:01:00.000Z', correct: false }],
    });
  });

  it('keeps a right and a wrong answer given at the same time as two answers', () => {
    const a = progress({}, { item: [{ at: '2026-11-20T08:00:00.000Z', correct: true }] });
    const b = progress({}, { item: [{ at: '2026-11-20T08:00:00.000Z', correct: false }] });

    expect(mergeProgress(a, b).answers.item).toEqual([
      { at: '2026-11-20T08:00:00.000Z', correct: false },
      { at: '2026-11-20T08:00:00.000Z', correct: true },
    ]);
  });

  it('keeps only the last 7 answers to an item, so a history stops growing', () => {
    const times = Array.from({ length: 10 }, (_, i) => `2026-11-2${i}T08:00:00.000Z`);
    const a = progress({}, { item: times.slice(0, 6).map((at) => ({ at, correct: true })) });
    const b = progress({}, { item: times.slice(6).map((at) => ({ at, correct: false })) });

    expect(mergeProgress(a, b).answers.item).toEqual([
      { at: '2026-11-23T08:00:00.000Z', correct: true },
      { at: '2026-11-24T08:00:00.000Z', correct: true },
      { at: '2026-11-25T08:00:00.000Z', correct: true },
      { at: '2026-11-26T08:00:00.000Z', correct: false },
      { at: '2026-11-27T08:00:00.000Z', correct: false },
      { at: '2026-11-28T08:00:00.000Z', correct: false },
      { at: '2026-11-29T08:00:00.000Z', correct: false },
    ]);
  });

  it('still converges in any order when histories are cut to the last 7', () => {
    const history = (day: number, count: number, correct: boolean) =>
      Array.from({ length: count }, (_, i) => ({ at: `2026-11-${10 + day + i}T08:00:00.000Z`, correct }));
    const a = progress({}, { item: history(0, 5, true) });
    const b = progress({}, { item: history(3, 5, false) });
    const c = progress({}, { item: history(6, 5, true) });

    const abc = mergeProgress(mergeProgress(a, b), c);
    expect(mergeProgress(a, mergeProgress(b, c))).toEqual(abc);
    expect(mergeProgress(mergeProgress(c, a), b)).toEqual(abc);
    expect(mergeProgress(abc, b)).toEqual(abc);
  });

  it('unions the practised days, oldest first, keeping a day both sides have once', () => {
    expect(mergeProgress(phone, web).days).toEqual([
      '2026-11-20',
      '2026-11-22',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
    ]);
  });

  it('keeps only the latest 400 practised days, so the list stops growing', () => {
    const evenDays = Array.from({ length: 300 }, (_, n) => day(2 * n));
    const oddDays = Array.from({ length: 300 }, (_, n) => day(2 * n + 1));

    const days = mergeProgress(progress({}, {}, evenDays), progress({}, {}, oddDays)).days;

    expect(KEPT_DAYS).toBe(400);
    expect(days).toHaveLength(400);
    expect(days[0]).toBe('2025-07-20');
    expect(days[399]).toBe('2026-08-23');
  });

  it('still converges in any order when the practised days are cut to the latest 400', () => {
    const a = progress({}, {}, span(0, 250));
    const b = progress({}, {}, span(150, 250));
    const c = progress({}, {}, span(300, 250));

    const abc = mergeProgress(mergeProgress(a, b), c);
    expect(abc.days).toEqual(span(150, 400));
    expect(mergeProgress(a, mergeProgress(b, c))).toEqual(abc);
    expect(mergeProgress(mergeProgress(c, a), b)).toEqual(abc);
    expect(mergeProgress(abc, b)).toEqual(abc);
  });

  it('is idempotent: merging a document with itself, or merging the same one twice, changes nothing', () => {
    expect(mergeProgress(phone, phone)).toEqual(phone);

    const once = mergeProgress(phone, web);
    expect(mergeProgress(once, web)).toEqual(once);
  });

  it('is commutative: the order of the two documents does not matter', () => {
    expect(mergeProgress(web, phone)).toEqual(mergeProgress(phone, web));
  });

  it('is associative: three devices converge whichever syncs first', () => {
    const tablet = progress(
      {
        'everyday-a0-u1': {
          firstCompletedAt: '2026-11-19T08:00:00.000Z',
          lastCompletedAt: '2026-11-19T08:00:00.000Z',
          bestCorrect: 5,
          total: 10,
          timesCompleted: 3,
        },
      },
      { 'everyday-a0-u1-1': [{ at: '2026-11-19T08:01:00.000Z', correct: false }] },
      ['2026-11-19', '2026-11-26']
    );

    expect(mergeProgress(mergeProgress(phone, web), tablet)).toEqual(
      mergeProgress(phone, mergeProgress(web, tablet))
    );
  });

  it('merging with an empty document returns the same progress', () => {
    expect(mergeProgress(progress({}), web)).toEqual(web);
  });

  it('keeps a unit or item whose id is __proto__ as an ordinary entry', () => {
    const saved = JSON.parse(
      '{"schemaVersion":2,"profileId":"p1","lessons":{},"days":[],"answers":{"__proto__":[{"at":"2026-11-20T08:00:00.000Z","correct":true}]}}'
    ) as Progress;

    const merged = mergeProgress(progress({}), saved);

    expect(Object.keys(merged.answers)).toEqual(['__proto__']);
    expect(Object.getPrototypeOf(merged.answers)).toBe(Object.prototype);
  });
});

describe('mergeProgress with review boxes', () => {
  const at = (day: number) => `2026-11-${String(10 + day).padStart(2, '0')}T08:00:00.000Z`;

  it('keeps the box saved with an answer through a merge', () => {
    const a = progress({}, { item: [{ at: at(0), correct: true, box: 2 }] });
    const b = progress({}, { item: [{ at: at(1), correct: false, box: 1 }] });

    expect(mergeProgress(a, b).answers.item).toEqual([
      { at: at(0), correct: true, box: 2 },
      { at: at(1), correct: false, box: 1 },
    ]);
  });

  it('merges an older copy without boxes with a newer one with boxes, in any order, to the same history', () => {
    const old = progress({}, { item: [0, 1, 2, 3, 4].map((day) => ({ at: at(day), correct: day !== 2 })) });
    const fresh = progress({}, { item: [5, 6, 7].map((day, i) => ({ at: at(day), correct: true, box: 4 + i })) });
    const other = progress({}, { item: [{ at: at(8), correct: false, box: 5 }] });

    const abc = mergeProgress(mergeProgress(old, fresh), other);
    expect(mergeProgress(old, mergeProgress(fresh, other))).toEqual(abc);
    expect(mergeProgress(mergeProgress(other, old), fresh)).toEqual(abc);
    expect(mergeProgress(abc, abc)).toEqual(abc);
    // Cut to the latest 7, the newest answer, with its box, is always kept.
    expect(abc.answers.item).toHaveLength(7);
    expect(abc.answers.item.at(-1)).toEqual({ at: at(8), correct: false, box: 5 });
  });

  it('keeps the same answer saved with and without a box as two answers, the one without first', () => {
    const a = progress({}, { item: [{ at: at(0), correct: true }] });
    const b = progress({}, { item: [{ at: at(0), correct: true, box: 2 }] });

    expect(mergeProgress(a, b)).toEqual(mergeProgress(b, a));
    expect(mergeProgress(a, b).answers.item).toEqual([
      { at: at(0), correct: true },
      { at: at(0), correct: true, box: 2 },
    ]);
  });
});
