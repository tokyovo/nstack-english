// The generated audio catalogue in content/audio: which texts a learner hears, the settings each
// file is rendered with, and the checks that every text has a current file and nothing else is there.
// For Node (the audio script, tests), never the app. Imports by path with the extension, so Node loads it.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Unit } from '../content/schema.ts';
import { audioKey, audioText } from './key.ts';

export const voices = ['af_heart', 'am_michael'] as const;
export type Voice = (typeof voices)[number];

/**
 * What every file is rendered with now; an entry that differs in any of these is stale.
 * Kokoro speaks at its own speed and rubberband slows the file to `speed`: Kokoro's own speed
 * below 1 puts a vowel before isolated words ("a station" for "station").
 */
export const audioSettings = {
  speed: 0.85,
  stretch: 'rubberband',
  model: 'onnx-community/Kokoro-82M-v1.0-ONNX',
  revision: '1939ad2a8e416c0acfeecc08a694d14ef25f2231',
  dtype: 'fp32',
  bitrate: 64,
  sampleRate: 24000,
} as const;

export type AudioEntry = {
  text: string;
  /** What the voice was given (spokenText); a change to those rules makes the entry stale. */
  spoken: string;
  voice: Voice;
  speed: number;
  stretch: string;
  model: string;
  revision: string;
  dtype: string;
  bitrate: number;
  sampleRate: number;
  file: string;
};

/** content/audio/manifest.json: key -> how its file was rendered. */
export type AudioManifest = Record<string, AudioEntry>;

export type StoredAudio = { manifest: AudioManifest; files: string[] };

/** The lowest bit of the key: even keys get the female voice, odd keys the male one. */
export function voiceFor(key: string): Voice {
  return voices[parseInt(key.slice(-1), 16) & 1];
}

/** Spellings the voice says wrongly, written as they are said: kokoro-js reads "Ms." as "Miss". */
const sayAs: [RegExp, string][] = [[/\bMs\./g, 'Mizz']];

/**
 * Texts the transcription check found misheard with a full stop, and the ending each was then
 * heard right with (`npm run audio -- check`). Only the punctuation changes, never the words.
 */
const endings: Record<string, string> = {
  'next to': '…',
  'You should take medicine.': '…',
  'This is a pen.': '…',
  'I have a': ',',
  cat: '…',
  hot: '…',
  house: '!',
  arm: '!',
  in: '!',
  pink: ',',
  at: ',',
};

/**
 * What the voice is given to say for a text; the file still says exactly the text. A bare word
 * or phrase gets a full stop: without one Kokoro often blurs it ("vase" for "face").
 */
export function spokenText(text: string): string {
  const written = audioText(text);
  const said = sayAs.reduce((spoken, [pattern, as]) => spoken.replace(pattern, as), written);
  const ending = endings[written];
  if (ending) return said.replace(/[.!?]$/, '') + ending;
  return /[.!?]$/.test(said) ? said : `${said}.`;
}

/** The entry a text should have with the current settings. */
export function plannedEntry(text: string): { key: string; entry: AudioEntry } {
  const key = audioKey(text);
  return { key, entry: { text: audioText(text), spoken: spokenText(text), voice: voiceFor(key), ...audioSettings, file: `${key}.mp3` } };
}

/** Every distinct English text the lesson player speaks: word audio (or the word), examples, listen and speak items. */
export function audioTexts(units: readonly Unit[]): string[] {
  const texts = units.flatMap((unit) => [
    ...unit.words.flatMap((word) => [word.audio ?? word.en, ...(word.example ? [word.example.en] : [])]),
    ...unit.exercises.flatMap((exercise) => {
      if (exercise.type === 'listen_choose') return [exercise.audio];
      if (exercise.type === 'speak') return [exercise.text];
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

/** How `stored` differs from `planned`, as "field old, now new"; empty when current. */
function staleFields(stored: AudioEntry, planned: AudioEntry): string[] {
  const fields: (keyof AudioEntry)[] = ['spoken', 'voice', 'speed', 'stretch', 'model', 'revision', 'dtype', 'bitrate', 'sampleRate', 'file'];
  return fields
    .filter((field) => stored[field] !== planned[field])
    .map((field) => `${field} ${String(stored[field])}, now ${String(planned[field])}`);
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
    if (!stored.files.includes(entry.file)) errors.push(`${key}: "${entry.text}" has no file ${entry.file}; ${regenerate}`);
  }

  for (const [key, entry] of Object.entries(stored.manifest)) {
    if (!planned.has(key)) errors.push(`${key}: "${entry.text}" is in the manifest but no content text uses it`);
  }
  const listed = new Set(Object.values(stored.manifest).map((entry) => entry.file));
  for (const file of stored.files) {
    if (!listed.has(file)) errors.push(`${file}: orphan file, not in content/audio/manifest.json`);
  }
  return errors;
}

/** The source of src/audio/files.ts: each key to its bundled file. Keys only, so no text reaches the bundle. */
export function filesSource(manifest: AudioManifest): string {
  const keys = Object.keys(manifest).sort();
  return [
    '// Generated by `npm run audio -- generate`. Do not edit: the content test fails when it disagrees',
    '// with content/audio/manifest.json. Keys only (src/audio/key.ts), never the English text.',
    '',
    'export const audioFiles: Readonly<Record<string, number>> = {',
    ...keys.map((key) => `  '${key}': require('../../content/audio/${manifest[key].file}'),`),
    '};',
    '',
  ].join('\n');
}
