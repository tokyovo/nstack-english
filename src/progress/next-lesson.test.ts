import type { Access, Track, UnitSummary } from '@/content';
import { nextLesson } from '@/progress/next-lesson';
import { emptyProgress, type Progress } from '@/progress/schema';

function summary(track: Track, number: number, access: Access = 'free'): UnitSummary {
  return { id: `${track}-a0-u${number}`, track, level: 'a0', number, title: `${track} ${number}`, picture: 'open_book', access };
}

/** Three free and two premium units per track, in content order, as the catalogue lists them. */
const units: UnitSummary[] = (['everyday', 'work', 'kids'] as const).flatMap((track) => [
  summary(track, 1),
  summary(track, 2),
  summary(track, 3),
  summary(track, 4, 'premium'),
  summary(track, 5, 'premium'),
]);

const freeOnly = (unit: UnitSummary) => unit.access === 'free';
const everything = () => true;

/** Progress with each unit id completed last at the given time. */
function completed(lessons: Record<string, string>): Progress {
  const progress = emptyProgress('local');
  for (const [unitId, at] of Object.entries(lessons)) {
    progress.lessons[unitId] = { firstCompletedAt: at, lastCompletedAt: at, bestCorrect: 10, total: 12, timesCompleted: 1 };
  }
  return progress;
}

describe('nextLesson', () => {
  it('is none before any lesson is completed (choosing a track comes first)', () => {
    expect(nextLesson(emptyProgress('local'), units, everything)).toBeUndefined();
  });

  it('is the unit after the one just completed, in the same track', () => {
    const progress = completed({ 'everyday-a0-u1': '2026-11-27T08:00:00.000Z' });

    expect(nextLesson(progress, units, freeOnly)?.id).toBe('everyday-a0-u2');
  });

  it('follows the track of the most recent completion', () => {
    const progress = completed({
      'everyday-a0-u1': '2026-11-27T08:00:00.000Z',
      'work-a0-u1': '2026-11-28T08:00:00.000Z',
    });

    expect(nextLesson(progress, units, freeOnly)?.id).toBe('work-a0-u2');
  });

  it('is the first unit not completed in content order, even before the last one completed', () => {
    const progress = completed({
      'kids-a0-u1': '2026-11-27T08:00:00.000Z',
      'kids-a0-u3': '2026-11-28T08:00:00.000Z',
    });

    expect(nextLesson(progress, units, freeOnly)?.id).toBe('kids-a0-u2');
  });

  it('breaks a tie on the completion time towards the earlier track', () => {
    const at = '2026-11-27T08:00:00.000Z';
    const progress = completed({ 'kids-a0-u1': at, 'work-a0-u1': at });

    expect(nextLesson(progress, units, freeOnly)?.id).toBe('work-a0-u2');
  });

  it('breaks a tie towards the earlier track in tracks, whatever order the units are listed in', () => {
    const at = '2026-11-27T08:00:00.000Z';
    const progress = completed({ 'kids-a0-u1': at, 'work-a0-u1': at });
    const kidsListedFirst = [...units.filter((u) => u.track === 'kids'), ...units.filter((u) => u.track !== 'kids')];

    expect(nextLesson(progress, kidsListedFirst, freeOnly)?.id).toBe('work-a0-u2');
  });

  it('skips a premium unit the learner may not open, and is none when nothing open is left', () => {
    const progress = completed({
      'everyday-a0-u1': '2026-11-27T08:00:00.000Z',
      'everyday-a0-u2': '2026-11-27T09:00:00.000Z',
      'everyday-a0-u3': '2026-11-27T10:00:00.000Z',
    });

    expect(nextLesson(progress, units, freeOnly)).toBeUndefined();
    expect(nextLesson(progress, units, everything)?.id).toBe('everyday-a0-u4');
  });

  it('is none when every unit of the track is completed, though other tracks have lessons left', () => {
    const progress = completed(
      Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`work-a0-u${n}`, `2026-11-2${n}T08:00:00.000Z`]))
    );

    expect(nextLesson(progress, units, everything)).toBeUndefined();
  });

  it('ignores a completion of a unit that is not in the catalogue', () => {
    const progress = completed({
      'everyday-a0-u1': '2026-11-27T08:00:00.000Z',
      'retired-a0-u9': '2026-11-28T08:00:00.000Z',
    });

    expect(nextLesson(progress, units, freeOnly)?.id).toBe('everyday-a0-u2');
  });
});
