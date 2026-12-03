// `npm run audio -- generate | check [--sample <fraction> | --keys <key,key,...>] [--seed <n>] [--workers <n>]`
//
// generate: renders every English text a learner hears (src/audio/catalogue.ts) with Kokoro-82M
//   to content/audio/<key>.mp3 (and <key>-slow.mp3 for a phrase or sentence), skips texts whose
//   files are current, removes files no text uses, and writes content/audio/manifest.json and
//   src/audio/files.ts. A second run renders nothing.
// check: measures every file (loudness, true peak, silence at each end, bitrate, channels), then
//   transcribes a seeded random sample of the texts, or exactly the texts of --keys, with Whisper
//   (each file of a text; what whisper-base.en mishears is heard again by whisper-small.en) and
//   compares the words with the text; exits 1 on a level out of range, or on a mismatch not listed in
//   content/audio/check-exceptions.json (keyed by file name without .mp3).
//
// Models download once to ~/.cache/hoc-english/models (never into git). Needs ffmpeg on PATH.
import { execFile, fork, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import {
  audioSettings,
  audioTexts,
  entryFiles,
  filesSource,
  isCurrent,
  levelProblems,
  plannedEntry,
  readAudioDir,
  renderFilters,
  DIALOGUE_GAP,
  type AudioEntry,
  type DialogueClipLine,
  type AudioManifest,
  type Levels,
  type Loudness,
} from '../src/audio/catalogue.ts';
import { sameWords } from '../src/audio/transcript.ts';
import { readUnits } from '../src/content/files.ts';

const root = join(import.meta.dirname, '..');
const audioDir = join(root, 'content', 'audio');
const manifestPath = join(audioDir, 'manifest.json');
const exceptionsPath = join(audioDir, 'check-exceptions.json');
const filesPath = join(root, 'src', 'audio', 'files.ts');
const cacheDir = join(homedir(), '.cache', 'hoc-english', 'models');

/**
 * whisper-base.en hears every sampled file; what it gets wrong is heard again by the larger
 * whisper-small.en, which mishears short clips far less often. A file passes when either hears its text.
 */
const recognisers = {
  base: { model: 'onnx-community/whisper-base.en', revision: '51eefc0af78b103839eda9e7e4f4186acc6517fe' },
  small: { model: 'onnx-community/whisper-small.en', revision: '482fb8ba081b6e906f92efe103622316b2a0cc69' },
} as const;
type Recogniser = keyof typeof recognisers;
// At most 6, and never more than the machine's cores: each worker holds a speech model in memory.
const maxWorkers = Math.max(1, Math.min(6, availableParallelism()));

/** One file to render or transcribe: a text's clip or its slow clip. */
/** `lines`: a dialogue, each line rendered in its own voice and joined with DIALOGUE_GAP between. */
type Job = { key: string; text: string; spoken: string; voice: string; speed: number; file: string; lines?: DialogueClipLine[] };
type Result = { key: string; file: string; transcript?: string };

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

/** The jobs for every file of an entry: its clip at its speed, and its slow clip. */
function jobsOf(key: string, entry: AudioEntry): Job[] {
  const job = { key, text: entry.text, spoken: entry.spoken, voice: entry.voice, ...(entry.lines ? { lines: entry.lines } : {}) };
  const normal = { ...job, speed: entry.speed, file: entry.file };
  return entry.slow ? [normal, { ...job, speed: entry.slow.speed, file: entry.slow.file }] : [normal];
}

/** Runs jobs on up to `count` worker processes; the first loads (and downloads) the model alone. */
async function runPool(mode: 'render' | Recogniser, jobs: Job[], count: number, onResult: (result: Result) => void) {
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
  const waiting = new Map<string, number>();
  for (const [key, entry] of planned) {
    const found = stored.manifest[key];
    if (isCurrent(found, entry) && entryFiles(entry).every((file) => stored.files.includes(file))) {
      manifest[key] = found;
      continue;
    }
    const jobs = jobsOf(key, entry);
    todo.push(...jobs);
    waiting.set(key, jobs.length);
  }
  const wanted = new Set([...planned.values()].flatMap(entryFiles));
  const unused = stored.files.filter((file) => !wanted.has(file));
  unused.forEach((file) => rmSync(join(audioDir, file)));
  writeManifest(manifest);

  process.stdout.write(`${texts.length} texts: ${waiting.size} to render (${todo.length} files), ${unused.length} unused files removed\n`);
  await runPool('render', todo, workers, ({ key }) => {
    const left = (waiting.get(key) ?? 1) - 1;
    waiting.set(key, left);
    const entry = planned.get(key);
    if (left > 0 || !entry) return;
    manifest[key] = entry;
    writeManifest(manifest);
  });
  writeFileSync(filesPath, filesSource(manifest));
  if (!existsSync(exceptionsPath)) writeFileSync(exceptionsPath, '{}\n');
  process.stdout.write(
    `Rendered ${todo.length} files for ${waiting.size} texts, kept ${texts.length - waiting.size} in ${seconds(began)} (${workers} workers)\n`
  );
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

const run = promisify(execFile);

/**
 * Seconds of silence (silencedetect at the settings' threshold) from the start of ffmpeg's log:
 * the run of detected stretches beginning at 0, joined across gaps shorter than 10 ms.
 */
function silenceAtStart(log: string): number {
  const starts = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  let reached = 0;
  for (const [i, start] of starts.entries()) {
    if (start > reached + 0.01) break;
    reached = ends[i] ?? reached;
  }
  return Number(reached.toFixed(3));
}

async function measure(file: string): Promise<Levels> {
  const path = join(audioDir, file);
  const detect = `silencedetect=n=${audioSettings.silence}dB:d=0.005`;
  const ffmpeg = (filters: string) => run('ffmpeg', ['-hide_banner', '-nostats', '-i', path, '-af', filters, '-f', 'null', '-']);
  const [forward, backward, probe] = await Promise.all([
    ffmpeg(`asetpts=PTS-STARTPTS,${detect},ebur128=peak=true:framelog=quiet`),
    ffmpeg(`areverse,asetpts=PTS-STARTPTS,${detect}`),
    run('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=bit_rate,channels', '-of', 'json', path]),
  ]);
  const summary = forward.stderr.slice(forward.stderr.lastIndexOf('Summary:'));
  const loudness = Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1]);
  const truePeak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(summary)?.[1]);
  const [stream] = JSON.parse(probe.stdout).streams as { bit_rate: string; channels: number }[];
  return {
    loudness,
    truePeak,
    leading: silenceAtStart(forward.stderr),
    trailing: silenceAtStart(backward.stderr),
    bitrate: Number(stream.bit_rate),
    channels: stream.channels,
  };
}

/** Measures every file on `count` parallel ffmpeg runs; prints each violation and the ranges seen. */
async function checkLevels(files: string[], count: number): Promise<boolean> {
  const began = Date.now();
  const queue = [...files];
  const measured: { file: string; levels: Levels }[] = [];
  await Promise.all(
    Array.from({ length: count }, async () => {
      for (let file = queue.shift(); file; file = queue.shift()) measured.push({ file, levels: await measure(file) });
    })
  );
  const bad = measured.flatMap(({ file, levels }) => {
    const problems = levelProblems(levels);
    return problems.length > 0 ? [`LEVEL ${file}: ${problems.join('; ')}`] : [];
  });
  bad.forEach((line) => process.stdout.write(`${line}\n`));
  const range = (pick: (levels: Levels) => number) => {
    const values = measured.map(({ levels }) => pick(levels));
    return `${Math.min(...values)} to ${Math.max(...values)}`;
  };
  process.stdout.write(
    `Levels of ${measured.length} files: loudness ${range((l) => l.loudness)} LUFS, true peak ${range((l) => l.truePeak)} dBTP, ` +
      `leading silence ${range((l) => l.leading)} s, trailing ${range((l) => l.trailing)} s, bitrate ${range((l) => l.bitrate / 1000)} kbps, ` +
      `channels ${range((l) => l.channels)}; ${bad.length} out of range in ${seconds(began)}\n`
  );
  return bad.length === 0;
}

async function check(fraction: number, seed: number, workers: number, only?: string[]) {
  requireFfmpeg();
  const began = Date.now();
  const { manifest } = readAudioDir(audioDir);
  const keys = Object.keys(manifest).sort();
  const unknown = only?.filter((key) => !manifest[key]) ?? [];
  if (unknown.length > 0) fail(`--keys not in content/audio/manifest.json: ${unknown.join(', ')}`);
  const levelsPass = await checkLevels(keys.flatMap((key) => entryFiles(manifest[key])), workers);

  // Proper names a recogniser cannot spell ("Nam", "Da Nang"); a title before one ("Ms.") is still checked.
  const names = [...new Set(readUnits(join(root, 'content')).flatMap((unit) => unit.names ?? []))].map((name) =>
    name.replace(/^(Mr|Ms|Mrs)\. /, '')
  );
  const exceptions: Record<string, { reason: string }> = existsSync(exceptionsPath)
    ? JSON.parse(readFileSync(exceptionsPath, 'utf8'))
    : {};
  const random = seeded(seed);
  const shuffled = keys.map((key) => ({ key, order: random() })).sort((a, b) => a.order - b.order);
  const sample = only ?? shuffled.slice(0, Math.ceil(keys.length * fraction)).map(({ key }) => key);
  const jobs = sample.flatMap((key) => jobsOf(key, manifest[key]));
  process.stdout.write(`Transcribing ${jobs.length} files of ${sample.length} of ${keys.length} texts (seed ${seed})\n`);

  const heardAt = Date.now();
  const misheard = async (recogniser: Recogniser, of: Job[]) => {
    const heard = new Map<string, string>();
    await runPool(recogniser, of, workers, ({ file, transcript = '' }) => heard.set(file, transcript.trim()));
    return of.filter((job) => !sameWords(job.text, heard.get(job.file) ?? '', names)).map((job) => ({ job, heard: heard.get(job.file) }));
  };
  const byBase = await misheard('base', jobs);
  process.stdout.write(`whisper-base.en misheard ${byBase.length}; hearing them again with whisper-small.en\n`);
  const bySmall = await misheard('small', byBase.map(({ job }) => job));

  const mismatches: string[] = [];
  const excepted: string[] = [];
  for (const { job, heard } of bySmall) {
    const id = job.file.replace(/\.mp3$/, '');
    const base = byBase.find((miss) => miss.job.file === job.file)?.heard;
    const line = `${id} (${job.voice}): "${job.text}" heard as "${base}" (base), "${heard}" (small)`;
    (exceptions[id] ? excepted : mismatches).push(line);
  }

  excepted.forEach((line) => process.stdout.write(`excepted ${line}\n`));
  mismatches.forEach((line) => process.stdout.write(`MISMATCH ${line}\n`));
  const listed = Object.keys(exceptions).length;
  const tooMany = listed >= keys.length * 0.05;
  if (tooMany) process.stdout.write(`${listed} exceptions is not under 5% of ${keys.length} keys\n`);
  process.stdout.write(
    `${jobs.length - mismatches.length - excepted.length} match (${byBase.length - bySmall.length} by whisper-small.en only), ` +
      `${excepted.length} excepted, ${mismatches.length} mismatch ` +
      `(transcription ${seconds(heardAt)}, all ${seconds(began)}; ${workers} workers, seed ${seed})\n`
  );
  process.exit(mismatches.length > 0 || tooMany || !levelsPass ? 1 : 0);
}

/** Runs ffmpeg on Kokoro's 24 kHz float samples; returns its log (stderr). */
function ffmpegOnSamples(pcm: Buffer, filters: string, output: string[]): string {
  const { sampleRate } = audioSettings;
  const input = ['-hide_banner', '-nostats', '-y', '-f', 'f32le', '-ar', String(sampleRate), '-ac', '1', '-i', 'pipe:0'];
  const result = spawnSync('ffmpeg', [...input, '-af', filters, ...output], { input: pcm });
  if (result.status !== 0) throw new Error(`ffmpeg failed: ${result.stderr.toString()}`);
  return result.stderr.toString();
}

function loudnessOf(log: string): Loudness {
  return JSON.parse(log.slice(log.lastIndexOf('{'), log.lastIndexOf('}') + 1));
}

/** Levels Kokoro's samples (see renderFilters) and encodes them as MP3 to `path`. */
function encode(pcm: Buffer, path: string) {
  const { loudness, bitrate, sampleRate } = audioSettings;
  const discard = ['-f', 'null', '-'];
  const first = loudnessOf(ffmpegOnSamples(pcm, renderFilters(), discard));
  let gain = Number((loudness - Number(first.input_i)).toFixed(2));
  if (!Number.isFinite(gain)) throw new Error(`no speech to level in ${path}`);
  let measured = loudnessOf(ffmpegOnSamples(pcm, renderFilters({ gain }), discard));
  // Speech with sharp peaks loses loudness to the limiter: raise the gain until it reaches the
  // target, or loudnorm (which never passes the true peak) would leave it up to 2 LU short.
  for (let tries = 0; tries < 6 && loudness - Number(measured.input_i) > 0.2; tries += 1) {
    gain = Number((gain + loudness - Number(measured.input_i)).toFixed(2));
    measured = loudnessOf(ffmpegOnSamples(pcm, renderFilters({ gain }), discard));
  }
  ffmpegOnSamples(pcm, renderFilters({ gain, measured }), [
    '-c:a', 'libmp3lame', '-b:a', `${bitrate}k`, '-ac', '1', '-ar', String(sampleRate),
    '-fflags', '+bitexact', '-flags:a', '+bitexact', '-map_metadata', '-1', '-f', 'mp3', path,
  ]);
}

async function renderWorker() {
  const { StyleTextToSpeech2Model, AutoTokenizer, env } = await import('@huggingface/transformers');
  const { KokoroTTS } = await import('kokoro-js');
  env.cacheDir = cacheDir;
  const { model: id, revision, dtype, sampleRate } = audioSettings;
  const session_options = { intraOpNumThreads: 2 };
  const model = await StyleTextToSpeech2Model.from_pretrained(id, { revision, dtype, device: 'cpu', session_options });
  const tokenizer = await AutoTokenizer.from_pretrained(id, { revision });
  const tts = new KokoroTTS(model, tokenizer);
  process.on('message', async (job: Job) => {
    const say = async (spoken: string, voice: string) => {
      const audio = await tts.generate(spoken, { voice: voice as 'af_heart', speed: job.speed });
      if (audio.sampling_rate !== sampleRate) throw new Error(`Kokoro rendered ${audio.sampling_rate} Hz, expected ${sampleRate}`);
      return audio.audio;
    };
    let samples: Float32Array;
    if (job.lines) {
      // Each line in its speaker's voice, a short pause between turns, as one clip.
      const gap = new Float32Array(Math.round(DIALOGUE_GAP * sampleRate));
      const parts: Float32Array[] = [];
      for (const [i, line] of job.lines.entries()) {
        if (i > 0) parts.push(gap);
        parts.push(await say(line.spoken, line.voice));
      }
      samples = new Float32Array(parts.reduce((length, part) => length + part.length, 0));
      parts.reduce((offset, part) => (samples.set(part, offset), offset + part.length), 0);
    } else {
      samples = await say(job.spoken, job.voice);
    }
    const partial = join(audioDir, `${job.file}.part`);
    encode(Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength), partial);
    renameSync(partial, join(audioDir, job.file));
    process.send?.({ key: job.key, file: job.file });
  });
  process.send?.('ready');
}

async function transcribeWorker(recogniser: Recogniser) {
  const { pipeline, env } = await import('@huggingface/transformers');
  env.cacheDir = cacheDir;
  const { model, revision } = recognisers[recogniser];
  const recognise = await pipeline('automatic-speech-recognition', model, {
    revision,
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
    process.send?.({ key: job.key, file: job.file, transcript });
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
    const only = option(args, '--keys')?.split(',').filter(Boolean);
    if (!(fraction > 0 && fraction <= 1) || !Number.isInteger(seed)) fail('--sample takes a fraction in (0, 1], --seed a whole number');
    await check(fraction, seed, workers, only);
    break;
  }
  case 'worker':
    await (args[0] === 'render' ? renderWorker() : transcribeWorker(args[0] === 'small' ? 'small' : 'base'));
    break;
  default:
    fail('Usage: npm run audio -- generate | check [--sample <fraction> | --keys <key,key,...>] [--seed <n>] [--workers <n>]');
}
