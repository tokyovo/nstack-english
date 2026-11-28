# English for Vietnamese speakers

An English-learning app for Vietnamese speakers (iPhone, Android and web), built with nstack.

## Audio

Every English word and sentence a learner hears is a generated MP3 in `content/audio/` (Kokoro-82M, see `content/SOURCES.md`); device speech is only the fallback.

- `npm run audio -- generate` renders the texts that have no current file (about 1 s per text on 4 worker processes; models download once to `~/.cache/hoc-english`), removes files no text uses, and rewrites `content/audio/manifest.json` and `src/audio/files.ts`. Run it after changing content: the content test fails on a missing, stale or orphan file. Needs `ffmpeg` with rubberband.
- `npm run audio -- check [--sample 0.1] [--seed <n>]` transcribes a seeded sample back with Whisper and exits 1 when a file does not say its text. Known Whisper mistakes on isolated words are listed with a reason in `content/audio/check-exceptions.json` (under 5% of the keys).
- `.npmrc` sets `onnxruntime-node-install-cuda=skip`: the CUDA download of onnxruntime-node fails, and the CPU build is all the scripts need.
