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

Sign-in limits, per 15 minutes:
- A device the account has signed in on before has 10 failed sign-ins for that email of its own. Nobody else's failures count against it.
- Any other client (an IPv4 address or an IPv6 /64), including a known device that has used up its own 10: 10 failed sign-ins for one email from one address, and 20 for one email from all addresses together. Past that, only known devices may still try, so guesses spread over many addresses stop. Before this change the limit was 10 for an email from everywhere together.
- A right password clears the count it was counted under.

How a device becomes known: after the right password at sign-up or sign-in, the server makes a device token (32 random bytes) for that account and gives it to the app. A token the app chose, or one made for another account, is never kept. The app keeps one token per email that signed in on it, in the keychain (localStorage on web), also after signing out. The server stores only the hash, for 180 days after last use. A sign-in with a known token counts on its own, wherever the device connects from (mobile data changes address often).

So someone who knows a learner's email cannot lock the learner out of a device they have signed in on since device tokens were added. They can block, for up to 15 minutes at a time, only sign-ins from devices without one. That includes a device still signed in from before this change, until it next signs in, and a learner on a device they have never signed in on. Telling those learners apart from an attacker needs a second factor.

Nothing limits one client over many emails. Failures typed at a shared address (a carrier NAT, a school) therefore never block the other learners behind it.
