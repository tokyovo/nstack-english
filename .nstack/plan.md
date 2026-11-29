# Plan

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
  2. Spec change 2026-11-28 (owner): Nghe chậm plays the separately rendered slow clip (`<key>-slow.mp3`, Kokoro speed 0.8, from the voices slice), never a playback-rate change; it shows only for texts with a slow clip (phrases and sentences: an isolated word has none, so a word card shows Nghe chậm for its example only); the device-speech fallback, when a text has no file, uses rate 0.6.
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
- T45 note (from T38): add a helper such as `hasSlowAudioFile(text)` from `src/audio/files.ts` to decide whether Nghe chậm shows.
- [x] T45 Nghe chậm (slow replay) on word cards and listen exercises. Proof: Jest (slow clip chosen, no rate change, hidden without a slow clip), e2e (the slow mp3 answers 200 and plays). Needs: T43, voices merged
- [x] T46 Celebration and sounds: result bursts, count-up, answer sounds, `npm run sounds`. Proof: Jest (reduced motion skips the burst), e2e results, Maestro flows, screenshots of the result mid-burst. Platforms: web, Android. Needs: T43, voices merged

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

- [x] T48 Progress schema v2 with practised days, migration, merge and server sync. Proof: Jest (migration, merge laws, parse), `npm run test:server` (two-device PUT), e2e sync. Migration: yes. Access: owner of profile (existing route; deny proof: server/progress.test.ts "another user's profile answers 404"). Needs: none
- [x] T49 "Học tiếp" card on home. Proof: Jest nextLesson, e2e, drive screens + critique. Needs: none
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
- voices: T38-T39, PR #(pending)
