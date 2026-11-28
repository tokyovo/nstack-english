// The audio rules the content test applies to content/audio, proven on a tiny fixture catalogue
// (src/content/__fixtures__/audio: "Hello" and "Thank you." with their files).
import { join } from 'node:path';

import type { Unit } from '@/content/schema';

import { audioTexts, checkAudio, filesSource, readAudioDir, spokenText, voiceFor, type AudioManifest } from './catalogue';

const fixtures = join(__dirname, '..', 'content', '__fixtures__', 'audio');
const stored = readAudioDir(fixtures);
const texts = ['Hello', 'Thank you.'];

const hello = '63f0bfacf2c00f6b';
const thanks = '1b2127d025026962';

function withEntry(key: string, change: object): AudioManifest {
  return { ...stored.manifest, [key]: { ...stored.manifest[key], ...change } };
}

describe('checkAudio', () => {
  it('passes when every text has a current entry and its file', () => {
    expect(checkAudio(texts, stored)).toEqual([]);
  });

  it('fails on a text with no manifest entry', () => {
    expect(checkAudio([...texts, 'Goodbye'], stored)).toEqual([
      '030db975e3449e90: "Goodbye" has no audio; run `npm run audio -- generate`',
    ]);
  });

  it('fails on an entry rendered with other settings', () => {
    const manifest = withEntry(hello, { speed: 1, revision: 'old' });
    expect(checkAudio(texts, { ...stored, manifest })).toEqual([
      `${hello}: "Hello" is stale (speed 1, now 0.85; revision old, now 1939ad2a8e416c0acfeecc08a694d14ef25f2231); run \`npm run audio -- generate\``,
    ]);
  });

  it('fails on an entry whose voice is not the one its key picks', () => {
    const manifest = withEntry(hello, { voice: 'af_heart' });
    expect(checkAudio(texts, { ...stored, manifest })).toEqual([
      `${hello}: "Hello" is stale (voice af_heart, now am_michael); run \`npm run audio -- generate\``,
    ]);
  });

  it('fails on a missing file', () => {
    const files = stored.files.filter((file) => file !== `${thanks}.mp3`);
    expect(checkAudio(texts, { ...stored, files })).toEqual([
      `${thanks}: "Thank you." has no file ${thanks}.mp3; run \`npm run audio -- generate\``,
    ]);
  });

  it('fails on a file the manifest does not list', () => {
    const files = [...stored.files, 'ffffffffffffffff.mp3'];
    expect(checkAudio(texts, { ...stored, files })).toEqual([
      'ffffffffffffffff.mp3: orphan file, not in content/audio/manifest.json',
    ]);
  });

  it('fails on an entry no content text uses', () => {
    expect(checkAudio(['Hello'], { ...stored, files: [`${hello}.mp3`] })).toEqual([
      `${thanks}: "Thank you." is in the manifest but no content text uses it`,
    ]);
  });

  it('fails on a key whose entry holds another text', () => {
    const manifest = withEntry(hello, { text: 'Hi' });
    expect(checkAudio(texts, { ...stored, manifest })).toEqual([
      `${hello}: key collision between "Hello" and "Hi"`,
    ]);
  });
});

describe('voiceFor', () => {
  it('picks the female voice for an even key and the male voice for an odd one', () => {
    expect(voiceFor(thanks)).toBe('af_heart');
    expect(voiceFor(hello)).toBe('am_michael');
  });
});

describe('audioTexts', () => {
  const unit: Unit = {
    id: 'kids-a0-u1',
    track: 'kids',
    level: 'a0',
    number: 1,
    title: 'Con vật',
    picture: 'cat_face',
    goals: [],
    source: 'original',
    words: [
      { id: 'kids-a0-u1-w1', en: 'cat', vi: 'con mèo', example: { en: 'I see a cat.', vi: 'Tôi thấy một con mèo.' } },
      { id: 'kids-a0-u1-w2', en: 'a dog', vi: 'con chó', audio: 'dog' },
    ],
    exercises: [
      { id: 'kids-a0-u1-e1', type: 'listen_choose', audio: ' cat ', options: ['cat', 'dog', 'fish'], answer: 'cat' },
      { id: 'kids-a0-u1-e2', type: 'speak', text: 'I see a dog.', vi: 'Tôi thấy một con chó.' },
      { id: 'kids-a0-u1-e3', type: 'choose_english', prompt: 'con cá', options: ['fish', 'cat', 'dog'], answer: 'fish' },
    ],
  };

  it('lists each distinct text a learner hears once, trimmed: word audio or English, examples, listen and speak items', () => {
    expect(audioTexts([unit]).sort()).toEqual(['I see a cat.', 'I see a dog.', 'cat', 'dog']);
  });
});

describe('filesSource', () => {
  it('maps each key to its file by key alone, never by the text', () => {
    const source = filesSource(stored.manifest);
    expect(source).toContain(`'${hello}': require('../../content/audio/${hello}.mp3'),`);
    expect(source).toContain(`'${thanks}': require('../../content/audio/${thanks}.mp3'),`);
    expect(source).not.toContain('Hello');
  });
});

describe('spokenText', () => {
  it('spells "Ms." as it is said, because the voice would read it as "Miss"', () => {
    expect(spokenText('Good afternoon, Ms. Hoa.')).toBe('Good afternoon, Mizz Hoa.');
  });

  it('leaves other text as written', () => {
    expect(spokenText('Good morning, Mr. Brown.')).toBe('Good morning, Mr. Brown.');
    expect(spokenText('Where is it?')).toBe('Where is it?');
  });

  it('ends a word or phrase with a full stop, which the voice says more clearly than a bare word', () => {
    expect(spokenText('fish')).toBe('fish.');
  });

  it('gives a text the ending it was found to be said clearly with, keeping its words', () => {
    expect(spokenText('next to')).toBe('next to…');
    expect(spokenText('This is a pen.')).toBe('This is a pen…');
    expect(spokenText('arm')).toBe('arm!');
  });
});
