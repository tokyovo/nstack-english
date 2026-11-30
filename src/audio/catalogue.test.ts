// The audio rules the content test applies to content/audio, proven on a tiny fixture catalogue
// (src/content/__fixtures__/audio: "Hello" and "Thank you." with their files).
import { join } from 'node:path';

import type { Unit } from '@/content/schema';

import {
  audioSettings,
  audioTexts,
  checkAudio,
  entryFiles,
  filesSource,
  levelProblems,
  plannedEntry,
  readAudioDir,
  renderFilters,
  spokenText,
  voiceFor,
  type AudioManifest,
} from './catalogue';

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
    const manifest = withEntry(hello, { speed: 0.85, revision: 'old' });
    expect(checkAudio(texts, { ...stored, manifest })).toEqual([
      `${hello}: "Hello" is stale (speed 0.85, now 1; revision old, now 1939ad2a8e416c0acfeecc08a694d14ef25f2231); run \`npm run audio -- generate\``,
    ]);
  });

  it('fails on an entry rendered with another loudness target, trim or bitrate', () => {
    const manifest = withEntry(hello, { loudness: -23, trim: 0.5, bitrate: 64 });
    expect(checkAudio(texts, { ...stored, manifest })).toEqual([
      `${hello}: "Hello" is stale (bitrate 64, now 96; loudness -23, now -16; trim 0.5, now 0.1); run \`npm run audio -- generate\``,
    ]);
  });

  it('fails on a phrase whose slow clip is missing from the manifest or was rendered at another speed', () => {
    const noSlow = withEntry(thanks, { slow: undefined });
    expect(checkAudio(texts, { ...stored, manifest: noSlow })).toEqual([
      `${thanks}: "Thank you." is stale (slow none, now 0.8 ${thanks}-slow.mp3); run \`npm run audio -- generate\``,
      `${thanks}-slow.mp3: orphan file, not in content/audio/manifest.json`,
    ]);
    const otherSpeed = withEntry(thanks, { slow: { speed: 0.6, file: `${thanks}-slow.mp3` } });
    expect(checkAudio(texts, { ...stored, manifest: otherSpeed })).toEqual([
      `${thanks}: "Thank you." is stale (slow 0.6 ${thanks}-slow.mp3, now 0.8 ${thanks}-slow.mp3); run \`npm run audio -- generate\``,
    ]);
  });

  it('fails on a missing slow clip file', () => {
    const files = stored.files.filter((file) => file !== `${thanks}-slow.mp3`);
    expect(checkAudio(texts, { ...stored, files })).toEqual([
      `${thanks}: "Thank you." has no file ${thanks}-slow.mp3; run \`npm run audio -- generate\``,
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
      {
        id: 'kids-a0-u1-e4',
        type: 'listen_dialogue',
        lines: [
          { speaker: 'A', en: 'I see a cat.', vi: 'Tớ thấy một con mèo.' },
          { speaker: 'B', en: 'I see a dog.', vi: 'Tớ thấy một con chó.' },
        ],
        question: 'Bạn B thấy con gì?',
        options: ['Con chó', 'Con mèo', 'Con cá'],
        answer: 'Con chó',
      },
    ],
  };

  it('lists each distinct text a learner hears once, trimmed: word audio or English, examples, listen and speak items', () => {
    expect(audioTexts([unit]).sort()).toEqual(['I see a cat.', 'I see a cat.\nI see a dog.', 'I see a dog.', 'cat', 'dog']);
  });
});

describe('plannedEntry', () => {
  it('renders a single word at the voice\'s normal speed and gives it no slow clip', () => {
    const { entry } = plannedEntry('fish');
    expect(entry.speed).toBe(1);
    expect(entry.slow).toBeUndefined();
  });

  it('renders a phrase or sentence at 0.9 and a slow clip at 0.8', () => {
    expect(plannedEntry('Thank you.').entry).toMatchObject({ speed: 0.9, slow: { speed: 0.8, file: `${thanks}-slow.mp3` } });
  });

  it('renders a text at the pace it was found to be heard right at', () => {
    expect(plannedEntry('next to').entry).toMatchObject({ speed: 0.9, slow: { speed: 0.85, file: '19859c8a55aa7dd1-slow.mp3' } });
    expect(plannedEntry("It's a").entry).toMatchObject({ speed: 0.95, slow: { speed: 0.85 } });
  });
});

describe('plannedEntry for a dialogue', () => {
  const text = "Hi, Lan! How are you?\nI'm fine, thanks.\nGood";

  it('says each line in its speaker\'s voice, A female and B male, with a slow clip, pace from the voice alone', () => {
    const { entry } = plannedEntry(text);

    expect(entry.lines).toEqual([
      { spoken: 'Hi, Lan! How are you?', voice: 'af_heart' },
      { spoken: "I'm fine, thanks.", voice: 'am_michael' },
      { spoken: 'Good.', voice: 'af_heart' },
    ]);
    expect(entry).toMatchObject({ voice: 'af_heart', speed: 0.9, slow: { speed: 0.8 } });
  });

  it('is stale when a line was rendered in another voice', () => {
    const { key, entry } = plannedEntry(text);
    const lines = entry.lines?.map((line, i) => (i === 1 ? { ...line, voice: 'af_heart' as const } : line));
    const files = entryFiles(entry);

    const errors = checkAudio([text], { manifest: { [key]: { ...entry, lines } }, files });

    expect(errors).toEqual([expect.stringContaining('is stale (lines')]);
  });
});

describe('renderFilters', () => {
  const measured = { input_i: '-16.9', input_tp: '-2.5', input_lra: '1.2', input_thresh: '-27.0', target_offset: '0.1' };
  const passes = [renderFilters(), renderFilters({ gain: 3.7 }), renderFilters({ gain: 3.7, measured })];

  it('never time-stretches: pace comes from the voice\'s own speed', () => {
    for (const filters of passes) expect(filters).not.toMatch(/rubberband|atempo/);
    expect(Object.keys(audioSettings)).not.toContain('stretch');
  });

  it('trims the silence at both ends to 0.1 s and normalises to -16 LUFS with a true peak of -1.5 dBTP', () => {
    const final = passes[2];
    expect(final).toContain('silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.1');
    expect(final).toContain('loudnorm=I=-16:TP=-1.5:linear=true:measured_I=-16.9:measured_TP=-2.5');
    expect(final).toContain('volume=3.7dB');
  });
});

describe('levelProblems', () => {
  const good = { loudness: -16.4, truePeak: -2, leading: 0.09, trailing: 0.1, bitrate: 96000, channels: 1 };

  it('passes a file at -16 +/- 1 LUFS, peaks at or under -1.5 dBTP, at most 0.15 s silence at each end, 96 kbps mono', () => {
    expect(levelProblems(good)).toEqual([]);
    expect(levelProblems({ ...good, loudness: -15, truePeak: -1.5, leading: 0.15, trailing: 0.15 })).toEqual([]);
  });

  it('names every measure out of range', () => {
    expect(levelProblems({ loudness: -17.2, truePeak: -1.2, leading: 0.3, trailing: 0.2, bitrate: 64000, channels: 2 })).toEqual([
      'loudness -17.2 LUFS (want -16 +/- 1)',
      'true peak -1.2 dBTP (want <= -1.5)',
      'leading silence 0.3 s (want <= 0.15)',
      'trailing silence 0.2 s (want <= 0.15)',
      'bitrate 64 kbps (want 96)',
      '2 channels (want mono)',
    ]);
  });
});

describe('filesSource', () => {
  it('maps each key to its file and slow clip by key alone, never by the text', () => {
    const source = filesSource(stored.manifest);
    expect(source).toContain(`'${hello}': { normal: require('../../content/audio/${hello}.mp3') },`);
    expect(source).toContain(
      `'${thanks}': { normal: require('../../content/audio/${thanks}.mp3'), slow: require('../../content/audio/${thanks}-slow.mp3') },`
    );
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
    expect(spokenText("It's a cat.")).toBe("It's a cat…");
    expect(spokenText('arm')).toBe('arm!');
    expect(spokenText('home')).toBe('home');
  });
});
