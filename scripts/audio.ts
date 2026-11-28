// `npm run audio -- generate | check [--sample <fraction>] [--seed <n>] [--workers <n>]`
//
// generate: renders every English text a learner hears (src/audio/catalogue.ts) with Kokoro-82M
//   to content/audio/<key>.mp3, skips files that are current, removes files no text uses, and
//   writes content/audio/manifest.json and src/audio/files.ts. A second run renders nothing.
// check: transcribes a seeded random sample of the files with Whisper and compares the words
//   with each text; exits 1 on a mismatch not listed in content/audio/check-exceptions.json.
//
// Models download once to ~/.cache/hoc-english/models (never into git). Needs ffmpeg on PATH.
import { fork, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

import {
  audioSettings,
  audioTexts,
  filesSource,
  plannedEntry,
  readAudioDir,
  spokenText,
  type AudioManifest,
} from '../src/audio/catalogue.ts';
import { sameWords } from '../src/audio/transcript.ts';
import { readUnits } from '../src/content/files.ts';

const root = join(import.meta.dirname, '..');
const audioDir = join(root, 'content', 'audio');
const manifestPath = join(audioDir, 'manifest.json');
const exceptionsPath = join(audioDir, 'check-exceptions.json');
const filesPath = join(root, 'src', 'audio', 'files.ts');
const cacheDir = join(homedir(), '.cache', 'hoc-english', 'models');

const whisper = { model: 'onnx-community/whisper-base.en', revision: '51eefc0af78b103839eda9e7e4f4186acc6517fe' };
const maxWorkers = 4;

type Job = { key: string; text: string; voice: string; file: string };
type Result = { key: string; transcript?: string };

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(2);
}

function option(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
}

function requireFfmpeg() {
  if (spawnSync('ffmpeg', ['-version']).status !== 0) {
    fail('ffmpeg is missing: install it (e.g. `sudo apt install ffmpeg`) and run again.');
  }
}

function writeManifest(manifest: AudioManifest) {
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(manifestPath, `${JSON.stringify(sorted, null, 2)}\n`);
}

function seconds(since: number): string {
  return `${((Date.now() - since) / 1000).toFixed(1)} s`;
}

/** Runs jobs on up to `count` worker processes; the first loads (and downloads) the model alone. */
async function runPool(mode: 'render' | 'transcribe', jobs: Job[], count: number, onResult: (result: Result) => void) {
  const queue = [...jobs];
  let done = 0;
  const start = (): Promise<ChildProcess> =>
    new Promise((resolve, reject) => {
      const child = fork(import.meta.filename, ['worker', mode], {
        execArgv: ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON'],
      });
      child.once('message', () => resolve(child));
      child.once('exit', (code) => reject(new Error(`${mode} worker exited with ${code}`)));
    });
  const drain = (child: ChildProcess) =>
    new Promise<void>((resolve, reject) => {
      const next = () => {
        const job = queue.shift();
        if (!job) {
          child.removeAllListeners('exit');
          child.kill();
          resolve();
          return;
        }
        child.send(job);
      };
      child.on('message', (result: Result) => {
        onResult(result);
        done += 1;
        if (done % 25 === 0) process.stdout.write(`  ${done}/${jobs.length}\n`);
        next();
      });
      child.on('exit', (code) => reject(new Error(`${mode} worker exited with ${code}`)));
      next();
    });

  if (jobs.length === 0) return;
  const first = await start();
  const others = await Promise.all(Array.from({ length: Math.min(count, jobs.length) - 1 }, start));
  await Promise.all([first, ...others].map(drain));
}

async function generate(workers: number) {
  requireFfmpeg();
  const began = Date.now();
  mkdirSync(audioDir, { recursive: true });
  const texts = audioTexts(readUnits(join(root, 'content')));
  const stored = readAudioDir(audioDir);
  const planned = new Map(texts.map((text) => [plannedEntry(text).key, plannedEntry(text).entry]));

  const manifest: AudioManifest = {};
  const todo: Job[] = [];
  for (const [key, entry] of planned) {
    const found = stored.manifest[key];
    const current = found && JSON.stringify(found) === JSON.stringify(entry) && stored.files.includes(entry.file);
    if (current) manifest[key] = found;
    else todo.push({ key, text: entry.text, voice: entry.voice, file: entry.file });
  }
  const wanted = new Set([...planned.values()].map((entry) => entry.file));
  const unused = stored.files.filter((file) => !wanted.has(file));
  unused.forEach((file) => rmSync(join(audioDir, file)));
  writeManifest(manifest);

  process.stdout.write(`${texts.length} texts: ${todo.length} to render, ${unused.length} unused files removed\n`);
  await runPool('render', todo, workers, ({ key }) => {
    const entry = planned.get(key);
    if (entry) manifest[key] = entry;
    writeManifest(manifest);
  });
  writeFileSync(filesPath, filesSource(manifest));
  if (!existsSync(exceptionsPath)) writeFileSync(exceptionsPath, '{}\n');
  process.stdout.write(`Rendered ${todo.length}, kept ${texts.length - todo.length} in ${seconds(began)} (${workers} workers)\n`);
}

/** mulberry32: a small seeded generator, so a sample can be drawn again from its printed seed. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function check(fraction: number, seed: number, workers: number) {
  requireFfmpeg();
  const began = Date.now();
  const { manifest } = readAudioDir(audioDir);
  // Proper names a recogniser cannot spell ("Nam", "Da Nang"); a title before one ("Ms.") is still checked.
  const names = [...new Set(readUnits(join(root, 'content')).flatMap((unit) => unit.names ?? []))].map((name) =>
    name.replace(/^(Mr|Ms|Mrs)\. /, '')
  );
  const exceptions: Record<string, { reason: string }> = existsSync(exceptionsPath)
    ? JSON.parse(readFileSync(exceptionsPath, 'utf8'))
    : {};
  const keys = Object.keys(manifest).sort();
  const random = seeded(seed);
  const shuffled = keys.map((key) => ({ key, order: random() })).sort((a, b) => a.order - b.order);
  const sample = shuffled.slice(0, Math.ceil(keys.length * fraction)).map(({ key }) => key);
  process.stdout.write(`Checking ${sample.length} of ${keys.length} files (seed ${seed})\n`);

  const mismatches: string[] = [];
  const excepted: string[] = [];
  const jobs = sample.map((key) => ({ key, text: manifest[key].text, voice: manifest[key].voice, file: manifest[key].file }));
  await runPool('transcribe', jobs, workers, ({ key, transcript = '' }) => {
    const { text, voice } = manifest[key];
    if (sameWords(text, transcript, names)) return;
    const line = `${key} (${voice}): "${text}" heard as "${transcript.trim()}"`;
    (exceptions[key] ? excepted : mismatches).push(line);
  });

  excepted.forEach((line) => process.stdout.write(`excepted ${line}\n`));
  mismatches.forEach((line) => process.stdout.write(`MISMATCH ${line}\n`));
  const listed = Object.keys(exceptions).length;
  const tooMany = listed >= keys.length * 0.05;
  if (tooMany) process.stdout.write(`${listed} exceptions is not under 5% of ${keys.length} keys\n`);
  process.stdout.write(
    `${sample.length - mismatches.length - excepted.length} match, ${excepted.length} excepted, ${mismatches.length} mismatch in ${seconds(began)} (${workers} workers, seed ${seed})\n`
  );
  process.exit(mismatches.length > 0 || tooMany ? 1 : 0);
}

async function renderWorker() {
  const { StyleTextToSpeech2Model, AutoTokenizer, env } = await import('@huggingface/transformers');
  const { KokoroTTS } = await import('kokoro-js');
  env.cacheDir = cacheDir;
  const { model: id, revision, dtype, speed, stretch, bitrate, sampleRate } = audioSettings;
  const session_options = { intraOpNumThreads: 2 };
  const model = await StyleTextToSpeech2Model.from_pretrained(id, { revision, dtype, device: 'cpu', session_options });
  const tokenizer = await AutoTokenizer.from_pretrained(id, { revision });
  const tts = new KokoroTTS(model, tokenizer);
  process.on('message', async (job: Job) => {
    const audio = await tts.generate(spokenText(job.text), { voice: job.voice as 'af_heart', speed: 1 });
    if (audio.sampling_rate !== sampleRate) throw new Error(`Kokoro rendered ${audio.sampling_rate} Hz, expected ${sampleRate}`);
    const partial = join(audioDir, `${job.file}.part`);
    const pcm = Buffer.from(audio.audio.buffer, audio.audio.byteOffset, audio.audio.byteLength);
    const encoded = spawnSync(
      'ffmpeg',
      ['-loglevel', 'error', '-y', '-f', 'f32le', '-ar', String(sampleRate), '-ac', '1', '-i', 'pipe:0',
        '-af', `${stretch}=tempo=${speed}`, '-c:a', 'libmp3lame', '-b:a', `${bitrate}k`, '-ac', '1', '-ar', String(sampleRate),
        '-fflags', '+bitexact', '-flags:a', '+bitexact', '-map_metadata', '-1', '-f', 'mp3', partial],
      { input: pcm }
    );
    if (encoded.status !== 0) throw new Error(`ffmpeg failed for ${job.key}: ${encoded.stderr.toString()}`);
    renameSync(partial, join(audioDir, job.file));
    process.send?.({ key: job.key });
  });
  process.send?.('ready');
}

async function transcribeWorker() {
  const { pipeline, env } = await import('@huggingface/transformers');
  env.cacheDir = cacheDir;
  const recognise = await pipeline('automatic-speech-recognition', whisper.model, {
    revision: whisper.revision,
    dtype: 'fp32',
    device: 'cpu',
    session_options: { intraOpNumThreads: 2 },
  });
  process.on('message', async (job: Job) => {
    // A second of silence either side: Whisper hears a short clip better with room around it.
    const decoded = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', join(audioDir, job.file), '-af', 'adelay=1000,apad=pad_dur=1', '-f', 'f32le', '-ac', '1', '-ar', '16000', 'pipe:1'], {
      maxBuffer: 64 * 1024 * 1024,
    });
    if (decoded.status !== 0) throw new Error(`ffmpeg could not decode ${job.file}`);
    const bytes = new Uint8Array(decoded.stdout);
    const samples = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
    const output = await recognise(samples);
    const transcript = Array.isArray(output) ? output.map((o) => o.text).join(' ') : output.text;
    process.send?.({ key: job.key, transcript });
  });
  process.send?.('ready');
}

const [command, ...args] = process.argv.slice(2);
const workers = Math.min(maxWorkers, Math.max(1, Number(option(args, '--workers') ?? maxWorkers)));
switch (command) {
  case 'generate':
    await generate(workers);
    break;
  case 'check': {
    const fraction = Number(option(args, '--sample') ?? 0.1);
    const seed = Number(option(args, '--seed') ?? Math.floor(Math.random() * 2 ** 31));
    if (!(fraction > 0 && fraction <= 1) || !Number.isInteger(seed)) fail('--sample takes a fraction in (0, 1], --seed a whole number');
    await check(fraction, seed, workers);
    break;
  }
  case 'worker':
    await (args[0] === 'render' ? renderWorker() : transcribeWorker());
    break;
  default:
    fail('Usage: npm run audio -- generate | check [--sample <fraction>] [--seed <n>] [--workers <n>]');
}
