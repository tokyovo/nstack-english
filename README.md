# English for Vietnamese speakers

An English-learning app for Vietnamese speakers (iPhone, Android and web), built with nstack.

## Audio

Every English word and sentence a learner hears is a generated MP3 in `content/audio/` (Kokoro-82M, see `content/SOURCES.md`); device speech is only the fallback.

- `npm run audio -- generate` renders the texts that have no current file (models download once to `~/.cache/hoc-english`; up to 6 worker processes), removes files no text uses, and rewrites `content/audio/manifest.json` and `src/audio/files.ts`. Pace comes from Kokoro's own speed (a single word 1.0, a phrase or sentence 0.9, never a time-stretch); every phrase and sentence also gets a slow clip `<key>-slow.mp3` at 0.8 for "Nghe chậm" (a few texts at the pace they were heard right at, `paceFixes` in `src/audio/catalogue.ts`). Each file is loudness-normalised to -16 LUFS (true peak -1.5 dBTP), trimmed to about 0.1 s of silence at each end, mono MP3 96 kbps. Run it after changing content: the content test fails on a missing, stale or orphan file. Needs `ffmpeg`.
- `npm run audio -- check [--sample 0.1] [--seed <n>]` measures every file (loudness -16 +/- 1 LUFS, true peak <= -1.5 dBTP, at most 0.15 s of silence at each end, 96 kbps mono), transcribes a seeded sample of the texts (each clip and slow clip) back with whisper-base.en (what it mishears is heard again by whisper-small.en), and exits 1 on a level out of range or a file that does not say its text. Known Whisper mistakes on isolated words are listed with a reason in `content/audio/check-exceptions.json`, keyed by file name without `.mp3` (under 5% of the keys).
- `.npmrc` sets `onnxruntime-node-install-cuda=skip`: the CUDA download of onnxruntime-node fails, and the CPU build is all the scripts need.

## Server

`npm run server` starts the API (and the exported web app when `WEB_DIR` is set). Settings, all from the environment:

- `PORT` (default 8787), `DB_PATH` (default `./data/dev.sqlite`), `WEB_DIR`.
- `HOST`: the address to listen on, default `127.0.0.1` (this machine only). `HOST=0.0.0.0` lets a phone on the same network reach a dev server at `http://<this machine's LAN address>:8787`.
- `TRUST_PROXY`: set only when a reverse proxy sits in front and the server cannot be reached around it. `cloudflare` takes the client address from `CF-Connecting-IP`; `x-forwarded-for` from the last `X-Forwarded-For` entry (the one the proxy adds). Unset, those headers are ignored and the socket peer is the client, since any client can send them.
- `SIGNUPS_PER_ADDRESS` (default 30): sign-ups from one client address per 15 minutes.

Sign-in limits, per 15 minutes, with a client being an IPv4 address or an IPv6 /64:
- 10 failed sign-ins for one email from one client. A right password clears that count.
- 50 failed sign-ins for one email from all clients. Past that, only clients the account signed up or signed in from in the last 90 days may still try, so guesses spread over many addresses stop. The learner can still sign in from their usual phone or home network.

Nothing limits one client over many emails. Failures typed at a shared address (a carrier NAT, a school) therefore never block the other learners behind it. Someone who knows a learner's email can lock the learner out of new addresses only, never out of an address the learner has used.
