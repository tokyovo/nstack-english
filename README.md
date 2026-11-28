# English for Vietnamese speakers

An English-learning app for Vietnamese speakers (iPhone, Android and web), built with nstack.

## Audio

Every English word and sentence a learner hears is a generated MP3 in `content/audio/` (Kokoro-82M, see `content/SOURCES.md`); device speech is only the fallback.

- `npm run audio -- generate` renders the texts that have no current file (models download once to `~/.cache/hoc-english`; up to 6 worker processes), removes files no text uses, and rewrites `content/audio/manifest.json` and `src/audio/files.ts`. Pace comes from Kokoro's own speed (a single word 1.0, a phrase or sentence 0.9, never a time-stretch); every phrase and sentence also gets a slow clip `<key>-slow.mp3` at 0.8 for "Nghe chậm" (a few texts at the pace they were heard right at, `paceFixes` in `src/audio/catalogue.ts`). Each file is loudness-normalised to -16 LUFS (true peak -1.5 dBTP), trimmed to about 0.1 s of silence at each end, mono MP3 96 kbps. Run it after changing content: the content test fails on a missing, stale or orphan file. Needs `ffmpeg`.
- `npm run audio -- check [--sample 0.1] [--seed <n>]` measures every file (loudness -16 +/- 1 LUFS, true peak <= -1.5 dBTP, at most 0.15 s of silence at each end, 96 kbps mono), transcribes a seeded sample of the texts (each clip and slow clip) back with whisper-base.en (what it mishears is heard again by whisper-small.en), and exits 1 on a level out of range or a file that does not say its text. Known Whisper mistakes on isolated words are listed with a reason in `content/audio/check-exceptions.json`, keyed by file name without `.mp3` (under 5% of the keys).
- `.npmrc` sets `onnxruntime-node-install-cuda=skip`: the CUDA download of onnxruntime-node fails, and the CPU build is all the scripts need.
