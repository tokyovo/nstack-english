// A child's picture is stored and synced as an emoji key (src/profiles/child-profile.ts) and
// drawn as the Fluent Emoji 3D file of that animal. Keys are written as escapes so that no
// emoji character sits outside the data-key file.
import type { ProfilePicture } from '../profiles/child-profile.ts';

export const avatarPicture: Readonly<Record<ProfilePicture, string>> = {
  '\u{1F431}': 'cat_face',
  '\u{1F436}': 'dog_face',
  '\u{1F430}': 'rabbit_face',
  '\u{1F43B}': 'bear',
  '\u{1F43C}': 'panda',
  '\u{1F98A}': 'fox',
  '\u{1F42F}': 'tiger_face',
  '\u{1F428}': 'koala',
};
