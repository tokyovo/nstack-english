import { PROGRESS_SCHEMA_VERSION, parseProgress } from './schema';

const lesson = {
  firstCompletedAt: '2026-11-20T08:00:00.000Z',
  lastCompletedAt: '2026-11-25T08:00:00.000Z',
  bestCorrect: 7,
  total: 10,
  timesCompleted: 2,
};

/** Saved by the first release: no practised days yet. */
const version1 = {
  schemaVersion: 1,
  profileId: 'p1',
  lessons: { 'everyday-a0-u1': lesson },
  answers: {
    'everyday-a0-u1-1': [
      { at: '2026-11-20T23:30:00.000Z', correct: false },
      { at: '2026-11-25T08:01:00.000Z', correct: true },
    ],
    'everyday-a0-u1-2': [
      { at: '2026-11-21T00:10:00.000Z', correct: true },
      { at: '2026-11-25T08:02:00.000Z', correct: true },
    ],
    'work-a0-u1-3': [],
  },
};

function withDays(days: unknown) {
  return { schemaVersion: 2, profileId: 'p1', lessons: {}, answers: {}, days };
}

describe('parseProgress', () => {
  it('upgrades a version 1 document with the UTC dates of its answers as practised days, keeping everything else', () => {
    expect(parseProgress(version1, 'p1')).toEqual({
      schemaVersion: 2,
      profileId: 'p1',
      lessons: version1.lessons,
      answers: version1.answers,
      days: ['2026-11-20', '2026-11-21', '2026-11-25'],
    });
  });

  it('upgrades a version 1 document without answers to no practised days', () => {
    expect(parseProgress({ ...version1, answers: {} }, 'p1')?.days).toEqual([]);
  });

  it('reads an upgraded document again unchanged', () => {
    const upgraded = parseProgress(version1, 'p1');

    expect(parseProgress(JSON.parse(JSON.stringify(upgraded)), 'p1')).toEqual(upgraded);
  });

  it('reads practised days sorted, each once', () => {
    expect(parseProgress(withDays(['2026-11-28', '2026-11-02', '2026-11-28']), 'p1')?.days).toEqual([
      '2026-11-02',
      '2026-11-28',
    ]);
  });

  it.each([
    ['days missing', undefined],
    ['days not a list', '2026-11-28'],
    ['a day that is not a date', ['yesterday']],
    ['a day with a time', ['2026-11-28T08:00:00.000Z']],
    ['a day without leading zeros', ['2026-1-5']],
    ['a day that is not in the calendar', ['2026-02-30']],
    ['a month that does not exist', ['2026-13-01']],
    ['a day that is a number', [20261128]],
  ])('refuses a document with %s', (_, days) => {
    expect(parseProgress(withDays(days), 'p1')).toBeNull();
  });

  it('accepts a leap day', () => {
    expect(parseProgress(withDays(['2028-02-29']), 'p1')?.days).toEqual(['2028-02-29']);
  });

  describe('with the time now', () => {
    const now = new Date('2026-11-29T20:00:00.000Z');

    it('accepts days up to one day after the UTC date of now, as east of UTC it is already tomorrow', () => {
      expect(parseProgress(withDays(['2026-11-29', '2026-11-30']), 'p1', { now })?.days).toEqual([
        '2026-11-29',
        '2026-11-30',
      ]);
    });

    it('drops a day later than that and keeps the rest', () => {
      expect(parseProgress(withDays(['2026-11-29', '2026-12-01']), 'p1', { now })?.days).toEqual(['2026-11-29']);
    });

    it('keeps a version 1 document with an answer dated later than that, without that day', () => {
      const answers = { item: [{ at: '2027-01-01T00:00:00.000Z', correct: true }] };

      const parsed = parseProgress({ ...version1, answers }, 'p1', { now });

      expect(parsed?.answers).toEqual(answers);
      expect(parsed?.days).toEqual([]);
    });

    it('still refuses a day that is not in the calendar', () => {
      expect(parseProgress(withDays(['2026-11-29', '2026-02-30']), 'p1', { now })).toBeNull();
    });
  });
});

describe('parseProgress: review boxes saved with answers', () => {
  /** Saved before review answers carried a box: what every learner has on the device and the server today. */
  const beforeBoxes = {
    schemaVersion: 2,
    profileId: 'p1',
    lessons: { 'everyday-a0-u1': lesson },
    answers: {
      'everyday-a0-u1-hello': [
        { at: '2026-11-25T08:01:00.000Z', correct: true },
        { at: '2026-11-26T08:01:00.000Z', correct: false },
      ],
    },
    days: ['2026-11-25', '2026-11-26'],
  };

  it('reads progress saved before boxes existed exactly as it was', () => {
    expect(parseProgress(beforeBoxes, 'p1')).toEqual(beforeBoxes);
  });

  it('keeps the version at 2, so an app from before boxes still reads what this one saves', () => {
    // An older app refuses a newer version (it sets the copy aside); answers with a box still pass its checks.
    expect(PROGRESS_SCHEMA_VERSION).toBe(2);
    const saved = parseProgress(
      { ...beforeBoxes, answers: { 'everyday-a0-u1-hello': [{ at: '2026-11-25T08:01:00.000Z', correct: true, box: 2 }] } },
      'p1'
    );
    expect(saved?.schemaVersion).toBe(2);
    for (const answer of saved?.answers['everyday-a0-u1-hello'] ?? []) {
      expect(typeof answer.at).toBe('string');
      expect(typeof answer.correct).toBe('boolean');
    }
  });

  it('keeps a box from 1 to 6 with its answer', () => {
    const answers = [1, 2, 3, 4, 5, 6].map((box, i) => ({ at: `2026-11-2${i}T08:00:00.000Z`, correct: true, box }));

    expect(parseProgress({ ...beforeBoxes, answers: { item: answers } }, 'p1')?.answers.item).toEqual(answers);
  });

  it('drops a box that is not a whole number from 1 to 6, and any other field, keeping the answer', () => {
    const at = '2026-11-25T08:00:00.000Z';
    for (const box of [0, 7, 2.5, '3', null, -1]) {
      const parsed = parseProgress({ ...beforeBoxes, answers: { item: [{ at, correct: true, box }] } }, 'p1');
      expect(parsed?.answers.item).toEqual([{ at, correct: true }]);
    }
    const extra = parseProgress({ ...beforeBoxes, answers: { item: [{ at, correct: false, box: 2, note: 'x' }] } }, 'p1');
    expect(extra?.answers.item).toEqual([{ at, correct: false, box: 2 }]);
  });

  it('reads answers under phrase and sentence ids like any other item', () => {
    const answers = { 'everyday-a0-u1-hello#example': [{ at: '2026-11-25T08:00:00.000Z', correct: true, box: 2 }] };

    expect(parseProgress({ ...beforeBoxes, answers }, 'p1')?.answers).toEqual(answers);
  });
});
