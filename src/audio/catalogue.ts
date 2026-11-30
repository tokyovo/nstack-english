// The generated audio catalogue in content/audio: which texts a learner hears, the settings each
// file is rendered with, and the checks that every text has a current file and nothing else is there.
// For Node (the audio script, tests), never the app. Imports by path with the extension, so Node loads it.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { dialogueText, wordAudio, type Unit } from '../content/schema.ts';
import { audioKey, audioText } from './key.ts';

export const voices = ['af_heart', 'am_michael'] as const;
export type Voice = (typeof voices)[number];

/**
 * What every file is rendered with now; an entry that differs in any of these is stale.
 * Pace comes from Kokoro's own speed only (`pace`), never a time-stretch afterwards: stretching
 * sounds robotic. `limiter` is the ceiling (dBFS, sample peak at 96 kHz) the raised speech is held
 * under, so loudnorm reaches `loudness` in its linear mode; `trim` is the silence kept at each end.
 */
export const audioSettings = {
  model: 'onnx-community/Kokoro-82M-v1.0-ONNX',
  revision: '1939ad2a8e416c0acfeecc08a694d14ef25f2231',
  dtype: 'fp32',
  bitrate: 96,
  sampleRate: 24000,
  loudness: -16,
  truePeak: -1.5,
  limiter: -2.5,
  silence: -50,
  trim: 0.1,
} as const;

/**
 * Kokoro's speed for a single word, for a phrase or sentence, and for the slow clip of a phrase or
 * sentence. A single word stays at 1: below 1 Kokoro puts a vowel before it ("a station"). Slow
 * clips are 0.8, not 0.7: at 0.7 both recognisers heard a sound before the first word in 31 of
 * 390 slow clips ("A tea, please."), at 0.8 in 8.
 */
export const pace = { word: 1, phrase: 0.9, slow: 0.8 } as const;

export type SlowClip = { speed: number; file: string };

export type AudioEntry = {
  text: string;
  /** What the voice was given (spokenText); a change to those rules makes the entry stale. */
  spoken: string;
  voice: Voice;
  speed: number;
  model: string;
  revision: string;
  dtype: string;
  bitrate: number;
  sampleRate: number;
  loudness: number;
  truePeak: number;
  limiter: number;
  silence: number;
  trim: number;
  file: string;
  /** Phrases and sentences only: the same text rendered slower, for "Nghe chậm". */
  slow?: SlowClip;
  /**
   * A dialogue only (a text of several lines): each line as given to the voice, in its speaker's
   * voice, rendered one after another with `DIALOGUE_GAP` seconds between, as one file.
   */
  lines?: DialogueClipLine[];
};

export type DialogueClipLine = { spoken: string; voice: Voice };

/** The pause between two lines of a dialogue, in seconds: a turn, not a breath. */
export const DIALOGUE_GAP = 0.45;

/** A dialogue's clip text holds one line per speaker turn (dialogueText in content/schema.ts). */
export function isDialogue(text: string): boolean {
  return audioText(text).includes('\n');
}

/** Speaker A, who opens every dialogue, has the female voice; B the male one. */
function dialogueLines(text: string): DialogueClipLine[] {
  return audioText(text)
    .split('\n')
    .map((line, i) => ({ spoken: spokenText(line), voice: voices[i % 2] }));
}

/** content/audio/manifest.json: key -> how its file was rendered. */
export type AudioManifest = Record<string, AudioEntry>;

export type StoredAudio = { manifest: AudioManifest; files: string[] };

/** The lowest bit of the key: even keys get the female voice, odd keys the male one. */
export function voiceFor(key: string): Voice {
  return voices[parseInt(key.slice(-1), 16) & 1];
}

/** Spellings the voice says wrongly, written as they are said: kokoro-js reads "Ms." as "Miss". */
const sayAs: [RegExp, string][] = [
  [/\bMs\./g, 'Mizz'],
  // An email address as it is read out; written with "@" and "." the voice runs it together.
  [/([a-z0-9])@([a-z0-9]+)\.([a-z]+)/gi, '$1 at $2 dot $3'],
  // A past tense before "the": a short pause keeps its final sound, which otherwise sounds like the present.
  [/\b(checked|cleaned|closed) the\b/g, '$1, the'],
];

/**
 * Texts the transcription check found misheard with their own ending (or a full stop), and the
 * ending each was then heard right with (`npm run audio -- check`): "" for none. Only the
 * punctuation changes, never the words.
 */
const endings: Record<string, string> = {
  'A red apple': '',
  'Close your book!': '…',
  'Good night, Mom!': '…',
  'Hi, Lan!': '.',
  'I have a': ',',
  "I'm a": ',',
  "It's a cat.": '…',
  'next to': '…',
  arm: '!',
  cheap: '…',
  cook: ',',
  cake: ',',
  cup: ',',
  foot: '…',
  home: '',
  in: '!',
  "It's in the": '…',
  'Do you like football?': '!',
  key: ',',
  sheet: '!',
  the: '!',
  treat: '!',
  went: '',
};

/**
 * Texts the transcription check found misheard at the usual pace, and the speeds each was then
 * heard right at. Slowed below about 0.85, Kokoro sometimes puts a sound before the first word.
 */
const paceFixes: Record<string, { speed?: number; slow?: number }> = {
  "It's a": { speed: 0.95, slow: 0.85 },
  'Can you help me?': { slow: 0.85 },
  'Sign here, please': { slow: 0.87 },
  'How about you?': { slow: 0.85 },
  'Look! Rain!': { slow: 0.85 },
  'Look! Rain!\nRain! It\'s cold!': { slow: 0.85 },
  "What's this?\nIt's a duck.": { slow: 0.85 },
  'wet floor': { slow: 0.85 },
  'see a doctor': { slow: 0.85 },
  'Good morning, Nam. Where is the meeting room?\nIt\'s there.\nWhere is the printer?\nThe printer? It\'s here.': { speed: 0.85 },
  'Do you like football?': { slow: 0.88 },
  'Nam, what do you think?': { slow: 0.85 },
  'next to': { slow: 0.85 },
};

/**
 * What the voice is given to say for a text; the file still says exactly the text. A bare word
 * or phrase gets a full stop: without one Kokoro often blurs it ("vase" for "face").
 */
export function spokenText(text: string): string {
  const written = audioText(text);
  const said = sayAs.reduce((spoken, [pattern, as]) => spoken.replace(pattern, as), written);
  const ending = endings[written];
  if (ending !== undefined) return said.replace(/[.!?]$/, '') + ending;
  return /[.!?]$/.test(said) ? said : `${said}.`;
}

/** One token, no space: spoken at normal speed, with no slow clip. */
function isSingleWord(text: string): boolean {
  return !/\s/.test(audioText(text));
}

/** The entry a text should have with the current settings. */
export function plannedEntry(text: string): { key: string; entry: AudioEntry } {
  const key = audioKey(text);
  const word = isSingleWord(text);
  const fix = paceFixes[audioText(text)] ?? {};
  if (isDialogue(text)) {
    const lines = dialogueLines(text);
    const fix = paceFixes[audioText(text)] ?? {};
    const dialogue: AudioEntry = {
      text: audioText(text),
      spoken: lines.map((line) => line.spoken).join('\n'),
      voice: lines[0].voice,
      speed: fix.speed ?? pace.phrase,
      ...audioSettings,
      file: `${key}.mp3`,
      slow: { speed: fix.slow ?? pace.slow, file: `${key}-slow.mp3` },
      lines,
    };
    return { key, entry: dialogue };
  }
  const entry: AudioEntry = {
    text: audioText(text),
    spoken: spokenText(text),
    voice: voiceFor(key),
    speed: fix.speed ?? (word ? pace.word : pace.phrase),
    ...audioSettings,
    file: `${key}.mp3`,
  };
  if (word) return { key, entry };
  return { key, entry: { ...entry, slow: { speed: fix.slow ?? pace.slow, file: `${key}-slow.mp3` } } };
}

/** Every file an entry has: its clip, and its slow clip when it has one. */
export function entryFiles(entry: AudioEntry): string[] {
  return entry.slow ? [entry.file, entry.slow.file] : [entry.file];
}

/** loudnorm's measurement of a pass (`print_format=json`), fed to the next pass. */
export type Loudness = { input_i: string; input_tp: string; input_lra: string; input_thresh: string; target_offset: string };

/**
 * The ffmpeg filters of the three render passes over Kokoro's output: (1) measure the trimmed
 * speech; (2) measure it again raised by `gain` to the target and held under the limiter (at
 * 96 kHz, so sample peaks stand for true peaks); (3) the same, with loudnorm applying the second
 * measurement linearly. Silence at each end is cut to `trim` seconds.
 */
export function renderFilters(pass: { gain?: number; measured?: Loudness } = {}): string {
  const { loudness, truePeak, limiter, silence, trim, sampleRate } = audioSettings;
  const cut = `silenceremove=start_periods=1:start_threshold=${silence}dB:start_silence=${trim}`;
  const filters = [cut, 'areverse', cut, 'areverse'];
  if (pass.gain !== undefined) {
    const ceiling = (10 ** (limiter / 20)).toFixed(4);
    filters.push(`volume=${pass.gain}dB`, 'aresample=96000', `alimiter=limit=${ceiling}:attack=1:release=50:level=false`, `aresample=${sampleRate}`);
  }
  const target = `loudnorm=I=${loudness}:TP=${truePeak}`;
  const { measured } = pass;
  if (!measured) return [...filters, `${target}:print_format=json`].join(',');
  const known = `measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}`;
  const linear = `${target}:linear=true:${known}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}`;
  return [...filters, linear, `aresample=${sampleRate}`].join(',');
}

/** What `npm run audio -- check` measures in a file (ffmpeg ebur128 and silencedetect, ffprobe). */
export type Levels = { loudness: number; truePeak: number; leading: number; trailing: number; bitrate: number; channels: number };

const maxSilence = 0.15;

/** How a file's measured levels break the rules, one line per measure; empty when all is well. */
export function levelProblems(levels: Levels): string[] {
  const { loudness, truePeak, bitrate } = audioSettings;
  const kbps = Math.round(levels.bitrate / 1000);
  const problems: string[] = [];
  if (Math.abs(levels.loudness - loudness) > 1) problems.push(`loudness ${levels.loudness} LUFS (want ${loudness} +/- 1)`);
  if (levels.truePeak > truePeak) problems.push(`true peak ${levels.truePeak} dBTP (want <= ${truePeak})`);
  if (levels.leading > maxSilence) problems.push(`leading silence ${levels.leading} s (want <= ${maxSilence})`);
  if (levels.trailing > maxSilence) problems.push(`trailing silence ${levels.trailing} s (want <= ${maxSilence})`);
  if (kbps !== bitrate) problems.push(`bitrate ${kbps} kbps (want ${bitrate})`);
  if (levels.channels !== 1) problems.push(`${levels.channels} channels (want mono)`);
  return problems;
}

/** Every distinct English text the lesson player speaks: word audio (or the word), examples, listen and speak items. */
export function audioTexts(units: readonly Unit[]): string[] {
  const texts = units.flatMap((unit) => [
    ...unit.words.flatMap((word) => [wordAudio(word), ...(word.example ? [word.example.en] : [])]),
    ...unit.exercises.flatMap((exercise) => {
      if (exercise.type === 'listen_choose') return [exercise.audio];
      if (exercise.type === 'speak') return [exercise.text];
      if (exercise.type === 'listen_dialogue') return [dialogueText(exercise.lines)];
      return [];
    }),
  ]);
  return [...new Set(texts.map(audioText))];
}

/** The manifest and the .mp3 file names in `dir`; an empty manifest when there is none yet. */
export function readAudioDir(dir: string): StoredAudio {
  if (!existsSync(dir)) return { manifest: {}, files: [] };
  const manifestPath = join(dir, 'manifest.json');
  const manifest: AudioManifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
  const files = readdirSync(dir).filter((name) => name.endsWith('.mp3'));
  return { manifest, files };
}

const regenerate = 'run `npm run audio -- generate`';

function describeSlow(slow: SlowClip | undefined): string {
  return slow ? `${slow.speed} ${slow.file}` : 'none';
}

const renderedWith = ['spoken', 'voice', 'speed', 'model', 'revision', 'dtype', 'bitrate', 'sampleRate', 'loudness', 'truePeak', 'limiter', 'silence', 'trim', 'file'] as const;

/** How `stored` differs from `planned`, as "field old, now new"; empty when current. */
function staleFields(stored: AudioEntry, planned: AudioEntry): string[] {
  const changed = renderedWith
    .filter((field) => stored[field] !== planned[field])
    .map((field) => `${field} ${String(stored[field])}, now ${String(planned[field])}`);
  const [slowBefore, slowNow] = [describeSlow(stored.slow), describeSlow(planned.slow)];
  if (slowBefore !== slowNow) changed.push(`slow ${slowBefore}, now ${slowNow}`);
  const [linesBefore, linesNow] = [JSON.stringify(stored.lines ?? null), JSON.stringify(planned.lines ?? null)];
  if (linesBefore !== linesNow) changed.push(`lines ${linesBefore}, now ${linesNow}`);
  return changed;
}

/** Whether a stored entry was rendered exactly as `planned` says. */
export function isCurrent(stored: AudioEntry | undefined, planned: AudioEntry): boolean {
  return stored !== undefined && stored.text === planned.text && staleFields(stored, planned).length === 0;
}

/** Every problem with the stored audio for these texts, as "<key or file>: <what>"; empty when all is well. */
export function checkAudio(texts: readonly string[], stored: StoredAudio): string[] {
  const errors: string[] = [];
  const planned = new Map<string, AudioEntry>();
  for (const text of texts) {
    const { key, entry } = plannedEntry(text);
    const other = planned.get(key);
    if (other && other.text !== entry.text) errors.push(`${key}: key collision between "${other.text}" and "${entry.text}"`);
    planned.set(key, entry);
  }

  for (const [key, entry] of planned) {
    const found = stored.manifest[key];
    if (!found) {
      errors.push(`${key}: "${entry.text}" has no audio; ${regenerate}`);
      continue;
    }
    if (found.text !== entry.text) {
      errors.push(`${key}: key collision between "${entry.text}" and "${found.text}"`);
      continue;
    }
    const stale = staleFields(found, entry);
    if (stale.length > 0) errors.push(`${key}: "${entry.text}" is stale (${stale.join('; ')}); ${regenerate}`);
    for (const file of entryFiles(entry)) {
      if (!stored.files.includes(file)) errors.push(`${key}: "${entry.text}" has no file ${file}; ${regenerate}`);
    }
  }

  for (const [key, entry] of Object.entries(stored.manifest)) {
    if (!planned.has(key)) errors.push(`${key}: "${entry.text}" is in the manifest but no content text uses it`);
  }
  const listed = new Set(Object.values(stored.manifest).flatMap(entryFiles));
  for (const file of stored.files) {
    if (!listed.has(file)) errors.push(`${file}: orphan file, not in content/audio/manifest.json`);
  }
  return errors;
}

/** The source of src/audio/files.ts: each key to its bundled clips. Keys only, so no text reaches the bundle. */
export function filesSource(manifest: AudioManifest): string {
  const keys = Object.keys(manifest).sort();
  const asset = (file: string) => `require('../../content/audio/${file}')`;
  const clips = ({ file, slow }: AudioEntry) =>
    slow ? `{ normal: ${asset(file)}, slow: ${asset(slow.file)} }` : `{ normal: ${asset(file)} }`;
  return [
    '// Generated by `npm run audio -- generate`. Do not edit: the content test fails when it disagrees',
    '// with content/audio/manifest.json. Keys only (src/audio/key.ts), never the English text.',
    '',
    '/** A text\'s clip, and its slow clip (phrases and sentences, for "Nghe chậm"). */',
    'export type AudioClips = { normal: number; slow?: number };',
    '',
    'export const audioFiles: Readonly<Record<string, AudioClips>> = {',
    ...keys.map((key) => `  '${key}': ${clips(manifest[key])},`),
    '};',
    '',
  ].join('\n');
}
