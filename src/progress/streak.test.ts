import { streak, weekOf } from '@/progress/streak';

describe('streak', () => {
  it('is 0 with no practised day', () => {
    expect(streak([], '2026-11-25')).toBe(0);
  });

  it('counts today when today has an answer', () => {
    expect(streak(['2026-11-25'], '2026-11-25')).toBe(1);
  });

  it('starts from yesterday when today has no answer yet: today is not a gap', () => {
    expect(streak(['2026-11-23', '2026-11-24'], '2026-11-25')).toBe(2);
  });

  it('skips one missed day between two practised days without counting it', () => {
    expect(streak(['2026-11-21', '2026-11-23', '2026-11-25'], '2026-11-25')).toBe(3);
  });

  it('skips one missed day before today when today has no answer yet', () => {
    expect(streak(['2026-11-22', '2026-11-23'], '2026-11-25')).toBe(2);
  });

  it('ends at two missed days in a row', () => {
    expect(streak(['2026-11-20', '2026-11-21', '2026-11-24', '2026-11-25'], '2026-11-25')).toBe(2);
  });

  it('is 0 when the last practised day is three days ago', () => {
    expect(streak(['2026-11-21', '2026-11-22'], '2026-11-25')).toBe(0);
  });

  it('walks back across a month boundary', () => {
    expect(streak(['2026-10-30', '2026-10-31', '2026-11-01'], '2026-11-01')).toBe(3);
  });

  it('walks back across a year boundary with a skipped day', () => {
    expect(streak(['2025-12-30', '2026-01-01', '2026-01-02'], '2026-01-02')).toBe(3);
  });

  it('ignores a day later than today (another device ahead in time)', () => {
    expect(streak(['2026-11-25', '2026-11-26'], '2026-11-25')).toBe(1);
  });
});

describe('weekOf', () => {
  it('lists Monday to Sunday of the week holding a Wednesday', () => {
    expect(weekOf('2026-11-25')).toEqual([
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
    ]);
  });

  it('puts a Sunday at the end of its week, across a month and year boundary', () => {
    expect(weekOf('2027-01-03')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });

  it('starts on the day itself when it is a Monday', () => {
    expect(weekOf('2026-11-30')[0]).toBe('2026-11-30');
  });
});
