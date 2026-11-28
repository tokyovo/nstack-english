import { Image, type ImageStyle, type StyleProp } from 'react-native';

import { pictureFiles } from '@/pictures/files';

type Props = {
  /** A Fluent Emoji 3D slug from content or the avatar map, e.g. "cat_face". */
  slug: string;
  /** Width and height in px; the files are 192 px. */
  size: number;
  style?: StyleProp<ImageStyle>;
};

/**
 * A drawn picture of a word, track or avatar. Decorative: the text beside it says what it is.
 * Draws nothing for a slug this build does not ship (a premium unit from a newer server).
 */
export function Picture({ slug, size, style }: Props) {
  const source = pictureFiles[slug];
  if (source === undefined) return null;
  return (
    <Image
      source={source}
      testID={`picture-${slug}`}
      aria-hidden
      accessible={false}
      resizeMode="contain"
      style={[{ width: size, height: size }, style]}
    />
  );
}
