import { tracks, type Track, type UnitSummary } from '@/content';

import type { Progress } from './schema';

/** The track of the lesson completed most recently; a tie goes to the track earlier in `tracks`. */
function latestTrack(progress: Progress, units: readonly UnitSummary[]): Track | undefined {
  let latest: { track: Track; at: number } | undefined;
  for (const unit of units) {
    const lesson = progress.lessons[unit.id];
    if (!lesson) continue;
    const at = Date.parse(lesson.lastCompletedAt);
    const earlierTrack = latest && at === latest.at && tracks.indexOf(unit.track) < tracks.indexOf(latest.track);
    if (!latest || at > latest.at || earlierTrack) latest = { track: unit.track, at };
  }
  return latest?.track;
}

/**
 * The one obvious next step on home: in the track of the most recent completion, the first unit
 * in content order (`units` as `unitsOf` lists them) that is not completed and that the learner
 * may open. Undefined before any lesson is completed, or when that track has none left to open.
 */
export function nextLesson(
  progress: Progress,
  units: readonly UnitSummary[],
  isUnlocked: (unit: UnitSummary) => boolean
): UnitSummary | undefined {
  const track = latestTrack(progress, units);
  if (!track) return undefined;
  return units.find((unit) => unit.track === track && !(unit.id in progress.lessons) && isUnlocked(unit));
}
