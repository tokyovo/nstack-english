// A child's picture is stored and synced as an emoji key (src/profiles/child-profile.ts) and
// drawn as the Fluent Emoji 3D file of that animal. Keys are written as escapes so that no
// emoji character sits outside the data-key file.
import type { MessageKey } from '../i18n/index.ts';
import type { ProfilePicture } from '../profiles/child-profile.ts';

/** The picture slug of each avatar key, and its Vietnamese name, read out in its place. */
export const avatars: Readonly<Record<ProfilePicture, { slug: string; name: MessageKey }>> = {
  '\u{1F431}': { slug: 'cat_face', name: 'picture.cat' },
  '\u{1F436}': { slug: 'dog_face', name: 'picture.dog' },
  '\u{1F430}': { slug: 'rabbit_face', name: 'picture.rabbit' },
  '\u{1F43B}': { slug: 'bear', name: 'picture.bear' },
  '\u{1F43C}': { slug: 'panda', name: 'picture.panda' },
  '\u{1F98A}': { slug: 'fox', name: 'picture.fox' },
  '\u{1F42F}': { slug: 'tiger_face', name: 'picture.tiger' },
  '\u{1F428}': { slug: 'koala', name: 'picture.koala' },
};
