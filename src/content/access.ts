// Which units are free and which need Premium. Shared by the app, the server and the
// manifest script, which load it by path, so it imports by path with the extension.
import { inTeachingOrder } from './check.ts';
import { tracks, type Unit } from './schema.ts';

/** Free units at the start of every track; the rest need Premium (a business decision, see needs-human.md). */
export const FREE_UNITS_PER_TRACK = 3;

export type Access = 'free' | 'premium';

/**
 * What the app knows of every unit, free or premium, without its words and exercises;
 * `picture` is the picture of its first pictured word, which shows the unit in a list.
 */
export type UnitSummary = Pick<Unit, 'id' | 'track' | 'level' | 'number' | 'title'> & {
  access: Access;
  picture?: string;
};

/** Summaries of `units`, grouped by track in `tracks` order, each track in teaching order. */
export function catalogOf(units: readonly Unit[]): UnitSummary[] {
  return tracks.flatMap((track) =>
    inTeachingOrder(units.filter((unit) => unit.track === track)).map(
      ({ id, level, number, title, words }, i): UnitSummary => {
        const picture = words.find((word) => word.picture)?.picture;
        return {
          id,
          track,
          level,
          number,
          title,
          access: i < FREE_UNITS_PER_TRACK ? 'free' : 'premium',
          ...(picture && { picture }),
        };
      }
    )
  );
}
