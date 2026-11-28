import type { Unit } from '../content/schema';
import { fluentPath, pictureMapSource, picturesListSource, requiredPictures } from './sources';

function unit(id: string, pictures: (string | undefined)[], picture = 'cat_face'): Unit {
  return {
    id,
    track: 'kids',
    level: 'a0',
    number: 1,
    title: 'Thử',
    picture,
    goals: [],
    source: 'original',
    words: pictures.map((picture, i) =>
      picture
        ? { id: `${id}-w${i}`, en: 'x', vi: 'x', picture }
        : { id: `${id}-w${i}`, en: 'x', vi: 'x', abstract: true as const }
    ),
    exercises: [],
  };
}

describe('requiredPictures', () => {
  it('lists every unit and word picture, profile avatar, track picture and screen illustration once, sorted', () => {
    const slugs = requiredPictures([
      unit('kids-a0-u1', ['dog_face', undefined, 'bird'], 'dog_face'),
      unit('kids-a0-u2', ['bird'], 'teddy_bear'),
    ]);
    expect(slugs).toEqual([
      'balloon',
      'bear',
      'bird',
      'briefcase',
      'cat_face',
      'dog_face',
      'fox',
      'hourglass_not_done',
      'koala',
      'open_book',
      'panda',
      'people_hugging',
      'rabbit_face',
      'steaming_bowl',
      'teddy_bear',
      'thinking_face',
      'thumbs_up',
      'tiger_face',
    ]);
  });
});

describe('fluentPath', () => {
  const tree = [
    'assets/Cat face/3D/cat_face_3d.png',
    'assets/Cat face/Color/cat_face_color.svg',
    'assets/Waving hand/Default/3D/waving_hand_3d_default.png',
    'assets/Waving hand/Dark/3D/waving_hand_3d_dark.png',
  ];

  it('finds the 3D PNG of a slug, and the default skin tone where there are several', () => {
    expect(fluentPath(tree, 'cat_face')).toBe('assets/Cat face/3D/cat_face_3d.png');
    expect(fluentPath(tree, 'waving_hand')).toBe('assets/Waving hand/Default/3D/waving_hand_3d_default.png');
  });

  it('finds nothing for a slug the set does not have', () => {
    expect(fluentPath(tree, 'cat')).toBeUndefined();
  });
});

describe('pictureMapSource', () => {
  it('requires each picture file by slug', () => {
    const source = pictureMapSource(['bird', 'cat_face']);
    expect(source).toContain("  bird: require('../../assets/pictures/bird.png'),");
    expect(source).toContain("  cat_face: require('../../assets/pictures/cat_face.png'),");
  });

  it('quotes a slug that is not a plain name', () => {
    expect(pictureMapSource(['t-shirt'])).toContain("  't-shirt': require('../../assets/pictures/t-shirt.png'),");
  });
});

describe('picturesListSource', () => {
  it('lists the slugs between the markers of SOURCES.md', () => {
    expect(picturesListSource(['bird', 'cat_face'])).toBe(
      '<!-- pictures:start (written by `npm run pictures`) -->\n`bird`, `cat_face`\n<!-- pictures:end -->'
    );
  });
});
