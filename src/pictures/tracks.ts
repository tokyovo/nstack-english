// The picture of each track on its home card and its header band. Imports by path with the
// extension, so Node (`npm run pictures`) can load it too.
import type { Track } from '../content/schema.ts';

/** Fluent Emoji 3D slugs drawn from the learner's day: a bowl of noodle soup, a briefcase, a balloon. */
export const trackPictures: Readonly<Record<Track, string>> = {
  everyday: 'steaming_bowl',
  work: 'briefcase',
  kids: 'balloon',
};
