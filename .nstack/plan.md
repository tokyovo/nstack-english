# Plan

## Slice: voices (branch nstack/voices)
Owner request 2026-11-28: the device text-to-speech sounds terrible. Learners hear every English word, example and exercise sentence in a natural neural voice, the same on every phone and browser, offline; the device voice is used only when a file cannot play. New and changed content cannot ship without its audio.

Acceptance criteria:
1. `npm run audio -- generate` renders every distinct English audio text in content/ (word `audio` or `en`, example `en`, every exercise text a learner hears: listen_choose audio, speak text, and any other field the player passes to speech today) with Kokoro-82M (kokoro-js, Apache-2.0, model `onnx-community/Kokoro-82M-v1.0-ONNX` at a pinned revision, cached under ~/.cache/hoc-english, never in git), two voices (US female `af_heart`, US male `am_michael`) chosen deterministically per text; it skips texts whose file is current and is idempotent (second run renders nothing). **Spec change 2026-11-28 (owner: the rubberband clips sound robotic):** pace comes from Kokoro's own `speed` only, never a time-stretch afterwards (no rubberband, no atempo anywhere in the script): a single isolated word (one token, no space) at speed 1.0, a phrase or sentence at 0.9; every file is loudness-normalised (`loudnorm=I=-16:TP=-1.5`), leading and trailing silence trimmed to about 0.1 s, mono MP3 96 kbps. Phrases and sentences also get a slow clip rendered by the model at speed 0.7 (for Nghe chậm, T45); single words get none (Kokoro below 1 adds a vowel before them).
2. `content/audio/manifest.json` (not bundled into the app) records per key: text, voice, speed, model revision, file name, and the slow clip's speed and file when there is one; files are `content/audio/<key>.mp3`, key = 16 hex chars of FNV-1a 64 over the NFC-normalised trimmed text (`src/audio/key.ts`, used by the script, the test and the app). The content test fails on a text with no manifest entry, an entry whose voice/speed/model differ from the current settings (stale), a missing file, a file not in the manifest (orphan), or a key collision.
3. `npm run audio -- check [--sample 0.1]` transcribes a random sample (seeded, printed) back with Whisper (transformers.js `onnx-community/whisper-base.en`, Apache-2.0/MIT) and compares normalised words with the text (case, punctuation, number words); exits 1 on a mismatch. The whole catalogue is checked once in this slice; each mismatch is fixed by re-rendering (other voice or the word inside a carrier text is not allowed: the file must say exactly the text) or, when Whisper itself is wrong on an isolated short word, listed with the reason in `content/audio/check-exceptions.json` (each listed key re-checked by ear is impossible here, so the list stays under 5% of keys and the review reads it).
4. The app plays the file for a text through expo-audio from a generated require map (`src/audio/files.ts`, key -> asset, covering every key, so premium units also play offline; the map holds keys only, never the English text, so `e2e/bundle.spec.ts` stays green); `playEnglish(text)` falls back to `speakEnglish` when the text has no file or playback fails; "Nghe" shows when the text has a file or the device can speak English. Jest proves file, missing-file fallback and error fallback; e2e proves pressing Nghe in a lesson loads an `.mp3` with status 200 and logs no console error.
5. `content/SOURCES.md` lists the Kokoro model and voices and the Whisper model with licences; design.md "Sources" says generated audio, device speech as fallback.

Answers for builders (plan check):
- Decision: bundle every audio file (about 590 texts plus slow clips for phrases and sentences, at 96 kbps about 25 MB; spec change 2026-11-28) instead of streaming premium audio from the server: one mechanism on all platforms, offline for premium too, keys reveal no premium text. Reversible: serve premium keys from the server later if app size matters.
- Decision: kokoro-js through Node (no pip on this machine; same model as kokoro-onnx). Install with `--onnxruntime-node-install-cuda=skip` (the CUDA binary download 404s); record that flag where `npm ci` runs (CI and README) or set it in `.npmrc`. kokoro-js and @huggingface/transformers are devDependencies: generation and checking run on a developer machine; CI only runs the content test against committed files.
- Rendering about 590 texts takes over an hour single-threaded (spike: 8-18 s per phrase on q8 CPU); run several worker processes (at most 4) and log the time.
- MP3 encoding through the system ffmpeg (present at /usr/bin/ffmpeg); the script exits with a clear message when ffmpeg is missing.

- Fresh reader's questions, answered:
  1. T39 adds a small "Nghe" for the word card's example sentence too (examples are rendered and played).
  2. Voice = lowest bit of the key: even `af_heart`, odd `am_michael`; a word and its example are chosen independently.
  3. `npm run audio -- generate` also writes `src/audio/files.ts`; a Jest test fails when it disagrees with the manifest (like the content manifest test).
  4. Red-first tests run on `src/content/__fixtures__` (a tiny manifest and a few tiny committed mp3s); the real catalogue is checked by the same function in the content test.
  5. Stale = any of voice (from the rule), speed, model revision, bitrate or sample rate differs from the script's current settings, all stored per entry.
  6. The 5% limit counts all keys; listed keys are still transcribed and reported as "excepted" but do not fail. Equal after: lower case, punctuation removed, contractions expanded on both sides, digits 0-100 = number words, "o'clock" kept as a word.
  7. `check` uses the same limit of 4 workers; no time budget, log the time.
  8. The no-voice text path remains for texts without a file (covered in Jest); e2e specs that assert "no Nghe without a device voice" are rewritten: Nghe now shows from the file (spec change, logged).
  9. e2e: the mp3 response is 200, no console error, and the page's media element reports it started (`!paused` or a `playing` event); no faking.
  10. Yes: the speak exercise's listen wording follows "has a file or the device can speak".
  11. A second press restarts the clip; leaving the step stops it; playback stops before the recogniser starts; iOS plays in silent mode (`playsInSilentMode: true`).
  12. expo-audio is native: T39's proof rebuilds with `drive android-build` and adds taps on `listen-word`/`listen-exercise` to `.maestro/steps/answer-step.yaml`. MP3s go in plain git (~12 MB). The CUDA skip goes in `.npmrc` (`onnxruntime-node-install-cuda=skip`).

- Spec change answers (2026-11-28): a test asserts the script's ffmpeg filter chain contains no `rubberband`/`atempo` and the settings have no `stretch`; stale also covers loudness target, trim, pace and the slow clip's settings, so the whole catalogue re-renders. Measured proof: every file's integrated loudness within -16 ± 1 LUFS and true peak <= -1.5 dBTP (ffmpeg `ebur128`), leading and trailing silence <= 0.15 s (`silencedetect` at -50 dB), 96 kbps mono; the script's `check` reports these for every file (not a sample) and exits 1 on a violation. Whisper checks every normal and every slow clip once; `check-exceptions.json` is rebuilt from scratch (old entries were heard under the stretched pipeline) and stays under 5%. The `endings`/`sayAs` hacks stay only where the new check still needs them (remove the ones it does not). `src/audio/files.ts` maps key -> { normal, slow? }; `playEnglish(text, { slow })` plays the slow clip when asked and present.
- [ ] T38 Generated audio for every text, manifest, content test, transcription check. Proof: `npm test` (content test red first on a missing file, a stale entry and an orphan), `npm run audio -- generate` twice (second renders 0), `npm run audio -- check --sample 1` exit 0. Content: yes. Needs: none
- [ ] T39 Play generated audio with device speech as fallback. Proof: Jest (file, no file, error), `npm run e2e` (mp3 200 on Nghe), Android flow taps Nghe on the emulator without a crash. Platforms: web, Android. Needs: T38

## Slice: colour (branch nstack/colour)
Owner request 2026-11-28: the app must be colourful and visually attractive like the most beautiful apps: a colour per track, drawn colour icons, a picture on every concrete word, depth and celebratory feedback. Every screen is redesigned to `.nstack/design.md` (direction rewritten 2026-11-28 from research.md "Design bar").

Acceptance criteria:
1. Tokens in `src/constants/theme.ts` match design.md (brand ink, three track colours each with base/deep/tint, success, danger, neutrals; light and dark); `src/constants/theme.test.ts` checks contrast of every text/background pairing the components use (4.5:1 text, 3:1 large text and control edges). Components use tokens only (existing lint/grep rule extended if one exists, else a Jest test that fails on a hex colour outside theme.ts).
2. Pressable buttons and cards have the 4 px lip that collapses on press, and every control keeps default, focus-visible, pressed, disabled and loading states (Jest on the primitive's styles per state).
3. Every word whose thing can be pictured has a `picture` (a Fluent Emoji 3D asset slug); a word without one must say `"abstract": true`; the content test fails otherwise, and on a slug with no file. Files come from `npm run pictures` (pinned commit of microsoft/fluentui-emoji, MIT, 3D PNG resized to 192 px with ffmpeg, idempotent) into `assets/pictures/`, with a generated require map; SOURCES.md lists the set. No emoji character remains in `src/` or `content/` (test scans for Extended_Pictographic).
4. Home: three track cards, each in its colour with its picture, name, description and progress; the review card. Track: a header band in the track colour with its picture, units grouped by level as tiles with an icon tile, completion and a Lucide lock on premium units.
5. Lesson: intro in the track colour; word card with picture, the English word in the track deep colour on the tinted ô-ly grid, Vietnamese gloss, Nghe, and Nghe chậm where a slow clip exists; choices show pictures where their words have one; a progress bar in the track colour; on check a success- or danger-tinted bottom sheet with an icon and Continue; a right choice bounces.
6. Results (lesson and review): a 1.6 s burst of ô-ly squares in the track colours, a count-up of words learned, a rising sound; correct and wrong answers play short sounds; tap skips; with reduced motion no burst or count-up. Sounds are original, made by `npm run sounds` (ffmpeg synthesis, committed output).
7. Review session, account, profiles (avatars are pictures), premium, not-found, parent gate and offline notice use the new tokens, Lucide icons on coloured tiles, and an illustrated empty state where a list can be empty.
8. Each changed screen passes the nine design critique lines at 1280 and 390 px in light and dark (`drive screens`), logged per screen; the axe e2e has no serious or critical violation; all existing e2e and Maestro flows pass (selectors kept or updated with the spec change logged).

Answers for builders:
- Decision: Lucide via `lucide-react-native` + `react-native-svg` (Expo-supported) for UI icons; Fluent Emoji 3D PNGs (not SVG) for pictures because the 3D style carries the depth the owner asked for and PNG needs no runtime renderer.
- Decision: the content builder decides which words are abstract (greetings, function words); numbers use Fluent's keycap digit pictures where they exist; the native reader checks that every `abstract: true` word truly has no fitting picture.
- Animations with react-native-reanimated (already a dependency); respect `useReducedMotion`.
- Sounds need expo-audio, which arrives with the voices slice (T39): T46 waits until voices is merged into main and nstack/colour is synced with main.
- Screens tickets keep testIDs and visible strings that e2e and Maestro use; new strings go through `src/i18n/vi.ts`.

- Fresh reader's questions, answered:
  1. Profile avatars stay emoji keys in stored and synced data (no migration; server and `src/profiles/child-profile.ts` unchanged) and are drawn as Fluent PNGs through a key -> slug map; the emoji scan allows emoji only in those two data-key files. Content pictures change to slugs (content is not stored user data).
  2. Spec change 2026-11-28 (owner): Nghe chậm plays the separately rendered slow clip (Kokoro speed 0.7, from the voices slice), never a playback-rate change; it shows only for texts with a slow clip (phrases and sentences: an isolated word has none, so a word card shows Nghe chậm for its example only); the device-speech fallback, when a text has no file, uses rate 0.6.
  3. No fallback plan: T45 and T46 wait for voices to merge; they do not add expo-audio themselves.
  4. Dark mode: lips and white-text fills use the light -deep values (same contrast); dark tints are fixed hex values (18% of the base over #1A1F2B) stored in theme.ts.
  5. theme.ts exports the list of text/background pairings components may use; theme.test.ts checks every pair in it. mango-deep text on mango-tint is allowed (4.61:1); mango itself never carries text.
  6. A Jest scan of every .ts/.tsx under src/ except theme.ts fails on `#rgb`/`#rrggbb` and `rgb(`/`rgba(` literals; the shadow colour moves into theme.ts.
  7. Colour words use Fluent's coloured circle or square of that colour; clock times use Fluent clock faces; numbers above 10, prices and days are `abstract: true` unless a clearly fitting picture exists; the native reader judges fit.
  8. The builder pins the current fluentui-emoji commit SHA in the script; resized PNGs and the require map are committed; CI only runs the content test.
  9. Result and answer-sheet states are reached by an e2e that plays a unit through (it already exists for lesson and review); it saves screenshots when `SCREENS_DIR` is set, including one 600 ms into the burst; the critique uses those.
  10. Yes: web proof is the sound request answering 200 with no console error; Android proof is the Maestro flows passing without a crash.
  11. testIDs `feedback` and `continue` stay; the sheet appears only after check and covers the bottom of the screen, never the options before an answer; a tap on a result cuts the burst and count-up only.
  12. Widths: lesson, review session, account, profiles and premium 480 px; home and track 640 px (`MaxContentWidth` gains a `wide` value).

- [x] T40 Tokens, track colours and pressable primitives (lip, states). Proof: Jest theme and primitive tests, `drive screens` at both widths. Needs: none
- [x] T41 Pictures: fetch script, require map, `Picture` component, every concrete word pictured in all tracks, emoji removed. Proof: content test (red first on a missing picture and a bad slug), emoji scan test, native reader verdict on picture fit, screenshot of word cards. Content: yes. Needs: none
- [x] T42 Home and track screens redesigned. Proof: Jest, e2e tracks/premium, drive screens + critique at 1280/390 light/dark. Needs: T40, T41
- [x] T43 Lesson screens redesigned with answer sheet, bounce and progress bar. Proof: Jest lesson-player/exercise-step, e2e lesson, drive screens + critique, Maestro lesson flow on the emulator. Platforms: web, Android. Needs: T40, T41
- [x] T44 Review session, account, profiles, premium, not-found, gate, offline notice and empty states redesigned. Proof: Jest, e2e account/profiles/child-mode/review, drive screens + critique, axe e2e. Needs: T40, T41
- [x] T47 Critique fixes: a unit-level `picture` in content for unit tiles (content test: every unit has one), options of one exercise are all pictured or none, neutral Tactile visible on white surfaces (border or tint), track not-found shows one way back. Proof: content test red first, Jest on choice-list and Tactile, drive screens of track, a choice step and not-found. Content: yes. Needs: T42, T43, T44
- [ ] T45 Nghe chậm (slow replay) on word cards and listen exercises. Proof: Jest (slow clip chosen, no rate change, hidden without a slow clip), e2e (the slow mp3 answers 200 and plays). Needs: T43, voices merged
- [ ] T46 Celebration and sounds: result bursts, count-up, answer sounds, `npm run sounds`. Proof: Jest (reduced motion skips the burst), e2e results, Maestro flows, screenshots of the result mid-burst. Platforms: web, Android. Needs: T43, voices merged

Later slices (from the backlog, in order): polish (score-8 items: focus outlines, profiles focus, self-check wording, "12" scoring, kids type_answer), pronunciation drills (score 8).

## Slice: habit (branch nstack/habit, from nstack/colour-audio; ships after colour)
Backlog score 9; research need 8 (a fair streak, 3 sources) and need 2 (streaks never lost). A learner opening the app sees one obvious next step, "Học tiếp", and how many days they practised this week; a missed day never wipes what they built, and the count is the same on every signed-in device.

Acceptance criteria:
1. Progress schema v2 adds `days: string[]`: the practised days, `YYYY-MM-DD` in the device's local time zone at the moment of an answer, sorted, no duplicates. Saving an answer adds today if absent. MIGRATIONS[1] builds `days` from the UTC dates of the kept answers (the same result on device and server; old days may be off by one: accepted, no build is released). `mergeProgress` takes the union, sorted, keeping the latest KEPT_DAYS = 400 (still idempotent, commutative, associative; merge.test.ts property tests cover `days`). The server keeps `days` (`onlyKnown` passes them through); a key that is not a real calendar date, or later than the server's UTC date + 1 day, makes the document invalid (400). A v1 PUT body is still accepted and upgraded by `parseProgress` (it already is). Jest: migration of a v1 document, merge laws, parse rejects bad and future keys; server test (server/progress.test.ts): PUT `days` from two devices, GET returns the union; future key 400.
2. Home shows a "Học tiếp" card above the track cards when the learner (or the child profile in use) has completed at least one lesson: it names the next lesson (unit title, track colour and picture) and opens `/lesson/<unitId>`. Next lesson = in the track of the most recent `lastCompletedAt`, the first unit in content order that is not completed and that the learner may open (free, or premium with the entitlement); none left there -> the card is not shown. No completed lesson -> no card (choosing a track is the first step). Ties on `lastCompletedAt` go to the earlier track in `tracks`; content order is `unitsOf(track)` (a0 -> a2). `isUnlocked` comes from `usePlan`: while the plan is unknown (loading, offline) a premium unit counts as locked (skipped). The card uses the unit's own `picture` and its track's colour, sits first on home (above the week panel and the track cards, also for a child profile) with heading "Học tiếp". Jest on the pure `nextLesson(progress, units, isUnlocked)`; e2e: complete everyday A0 u1, go home, "Học tiếp" opens u2.
3. Home shows this week (Monday-Sunday, local): seven day dots, filled on days with at least one answer, today marked, and a line "Tuần này: n ngày" with the streak "Chuỗi n ngày". Streak (fair rule): counts practised days walking back from today (or from yesterday when today has no answer yet); one missed day between two practised days does not break it (it is skipped, not counted); two missed days in a row end it. Walk: start at today; today without an answer is neither counted nor a gap; then each earlier day is counted when practised, a single missed day is skipped, two missed in a row stop (so alternate-day practice keeps the streak, intended). The streak counts practised days only. At 0 the streak line is hidden; the week panel shows whenever `days` is not empty. No guilt wording, no loss warnings. Jest on the pure `streak(days, today)` (today empty, gap of one, gap of two, month and year boundary); e2e (Playwright `timezoneId: 'Asia/Ho_Chi_Minh'`, `page.clock` as in e2e/review.spec.ts): answers today show today's dot filled and "Chuỗi 1 ngày". Order on home: Học tiếp card, week panel, track cards, review panel.
4. All new strings in `src/i18n/vi.ts`; the UI-string test, emoji scan, theme contrast pairs and axe e2e stay green; `drive screens` of home at 1280 and 390 px, light and dark, pass the nine critique lines.

Out of scope: notifications/reminders, streak freezes for sale, leaderboards, a user-set daily goal.

Answers for builders:
- Decision: days are counted from answers (not lessons), so review sessions and partial lessons count as practice; only practised or not is stored (no counts: nothing shows them). Reversible.
- Decision: the grace rule replaces streak freezes: nothing to buy or lose (research need 8: fair, never punishes).
- Decision: v1 documents (stored or PUT) are upgraded through MIGRATIONS[1] on both sides.
- T49 does not need `days` and can be built in parallel with T48; T50's Android proof extends the existing .maestro lesson flow with an assertion that home shows "Chuỗi 1 ngày" after the lesson.

- [ ] T48 Progress schema v2 with practised days, migration, merge and server sync. Proof: Jest (migration, merge laws, parse), `npm run test:server` (two-device PUT), e2e sync. Migration: yes. Access: owner of profile (existing route; deny proof: server/progress.test.ts "another user's profile answers 404"). Needs: none
- [ ] T49 "Học tiếp" card on home. Proof: Jest nextLesson, e2e, drive screens + critique. Needs: none
- [ ] T50 This week and fair streak on home. Proof: Jest streak, e2e, drive screens + critique, Maestro lesson flow on Android. Platforms: web, Android. Needs: T48

## Done
- foundation: T1-T4, PR #1
- learn-core: T5-T10, PR #2
- review-speak: T11-T15, PR #3
- content-a1 + content-a2: T26-T32, PR #4
- accounts-sync: T16-T19b, PR #5
- family: T20-T22b, PR #6
- plans: T23-T25b, PR #7
- hardening: T33-T37, PR #8
