// `npm run sounds`: synthesises the app's three feedback sounds with ffmpeg into assets/sounds/
// (design.md "Sounds": original, under 1 s each). Every note is a sine with two soft overtones,
// a 5 ms attack and an exponential decay, so the sounds are made here and owe no licence.
// Idempotent: the same notes give the same bytes (bit-exact encoding, no metadata).
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

type Note = { hz: number; at: number; length: number; decay: number };

const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;
const A5 = 880;
const E4 = 329.63;
const C4 = 261.63;

/** Each sound as notes: when it starts (s), how long it sounds (s), how fast it fades (1/s). */
const sounds: Record<string, Note[]> = {
  // A right answer: a quick rising fifth.
  correct: [
    { hz: E5, at: 0, length: 0.12, decay: 10 },
    { hz: A5, at: 0.1, length: 0.35, decay: 9 },
  ],
  // A wrong answer: two low notes falling, soft, never harsh.
  wrong: [
    { hz: E4, at: 0, length: 0.16, decay: 8 },
    { hz: C4, at: 0.15, length: 0.35, decay: 7 },
  ],
  // A finished lesson or review: three notes rising to the octave.
  celebrate: [
    { hz: C5, at: 0, length: 0.16, decay: 7 },
    { hz: E5, at: 0.14, length: 0.16, decay: 7 },
    { hz: G5, at: 0.28, length: 0.16, decay: 7 },
    { hz: C6, at: 0.42, length: 0.5, decay: 5 },
  ],
};

function noteExpression({ hz, at, length, decay }: Note): string {
  const time = `(t-${at})`;
  const tone = `(0.65*sin(2*PI*${hz}*t)+0.25*sin(4*PI*${hz}*t)+0.1*sin(6*PI*${hz}*t))`;
  const envelope = `min(1,${time}/0.005)*exp(-${decay}*${time})`;
  return `between(t,${at},${Math.round((at + length) * 1000) / 1000})*${tone}*${envelope}`;
}

function soundLength(notes: Note[]): number {
  return Math.round(Math.max(...notes.map((note) => note.at + note.length)) * 1000) / 1000;
}

const target = join(import.meta.dirname, '..', 'assets', 'sounds');
mkdirSync(target, { recursive: true });

for (const [name, notes] of Object.entries(sounds)) {
  const length = soundLength(notes);
  if (length >= 1) throw new Error(`${name} lasts ${length} s; sounds stay under 1 s`);
  const expression = `0.5*(${notes.map(noteExpression).join('+')})`;
  const file = join(target, `${name}.mp3`);
  execFileSync('ffmpeg', [
    '-loglevel', 'error', '-y',
    // Quoted: the expression's commas would otherwise split the filter's options.
    '-f', 'lavfi', '-i', `aevalsrc='${expression}':s=44100:d=${length}`,
    '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k',
    '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact',
    file,
  ]);
  process.stdout.write(`Wrote ${file} (${length.toFixed(2)} s)\n`);
}
