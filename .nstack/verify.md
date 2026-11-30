# Verify
| Check | Speed | Command | Last result |
|---|---|---|---|
| typecheck | fast | npm run typecheck | pass (2026-11-30, 1b4e5ab) |
| lint | fast | npm run lint | pass (2026-11-30, 1b4e5ab) |
| unit | fast | npm test | pass, 875 tests (2026-11-30, 1b4e5ab) |
| server | fast | npm run test:server | pass, 167 tests (2026-11-30, 1b4e5ab) |
| drive | fast | npm run test:drive | pass, 14 tests (2026-11-30, 1b4e5ab) |
| e2e | full | npm run e2e | pass, 64 tests + 4 screenshot-only skipped (2026-11-30, 1b4e5ab); under load average > 16 two specs time out, run with the machine otherwise idle |
| drive check | full | npm run drive -- check | pass (2026-11-30, 1b4e5ab) |
| android | full | npm run drive -- android-build && npm run drive -- android-start && npm run drive -- android-test | build 229 s (x86_64); Maestro lesson (with a dialogue) + review (with sentences) pass (2026-11-30, 1b4e5ab); review waits 10+ real minutes and the review itself takes about 12, run it alone with a long timeout; start the emulator from the same checkout that runs the flows |

## Drive
How an agent runs and uses the app on its own, without touching anyone's data.
- **Tool:** `npm run drive -- <command>`; `npm run drive -- --help` lists start, seed, screens, check, stop, android-build, android-start, android-test, android-stop
- **Start:** `drive start --json` re-exports dist/ when src/, assets/, app.json or package files changed, starts server/main.ts (API + dist/) on a free 127.0.0.1 port with a temporary database under /tmp, prints `{"url","db","pid"}`; reuses a healthy running instance (state in .drive/)
- **Seed:** `drive seed` creates demo@hocenglish.test (Premium for 365 days through server/grant.ts) with child "Bé Na"; prints `{"seeded":["account demo@hocenglish.test","child profile Bé Na","premium demo@hocenglish.test"]}`; a second run seeds nothing new
- **Sign in:** demo@hocenglish.test / hoc-english-demo on /account (temporary drive database only); API: POST /api/auth/signin, then `Authorization: Bearer <token>`
- **Screens:** /, /track/everyday, /track/kids, /track/nope, /lesson/everyday-a0-u1, /lesson/nope, /account, /profiles, /review, /premium (list in e2e/screens.ts, shared with the axe e2e)
- **Evidence:** `drive screens <dir>` (every screen at 1280 and 390 px, light and dark; exits 1 on console errors, page errors or failed same-origin requests)
- **Health:** `drive check` starts its own instance, seeds, screenshots every screen, stops, deletes the database; exit 0 means this section is true
- **Clean up:** `drive stop [--dry-run]` stops the recorded pid (checked to be server/main.ts) and deletes the temporary database
- **Android:** `drive android-build` (expo prebuild + gradlew assembleRelease, x86_64 only, 579 s; `--all-abis` for every ABI), `android-start` (exits 2 without KVM), `android-test [flow]` (adb install -r + Maestro), `android-stop`

## Features
| Feature | Reach | Access | Proof | Deny proof |
|---|---|---|---|---|
| Choose a track | / | public | `e2e/tracks.spec.ts` "a learner picks a track and sees its units by level" | - |
| Units of a track with completion | /track/<track> | public | `e2e/tracks.spec.ts` "a completed lesson shows as completed after a reload" | - |
| Take a lesson (words, listening, exercises, result) | /lesson/<unitId> | public | `e2e/lesson.spec.ts` "a learner completes everyday A0 u1, reloads, and sees it completed" | - |
| Leave a lesson keeping answers | /lesson/<unitId>, Rời bài học | public | `e2e/lesson.spec.ts` "a learner leaves mid-lesson for the track list and keeps the answers given" | - |
| Progress saved on the device | (all lesson screens) | public | `src/progress/progress-store.test.ts` "keeps a completed lesson after the app is closed and opened again" | - |
| Lesson content checked | content/ | public | `src/content/content.test.ts` "passes the cross-unit checks with the sources listed in SOURCES.md" | - |
| Review due words, phrases and sentences (spaced repetition, a miss drops one box) | /, Ôn tập ngay; /review | public | `e2e/review.spec.ts` "a learner reviews the words of a lesson a day later and sees the due count drop"; `src/review/schedule.test.ts` "moves a word answered wrongly down one box, not back to box 1", "a word's example phrase comes into review once the word reaches box 3"; `src/review/session.test.ts` "asks a due sentence as its build_sentence exercise again"; `src/progress/schema.test.ts` "reads progress saved before boxes existed exactly as it was" | - |
| Speaking practice with fallback | /lesson/<unitId>, speak step | public | `e2e/lesson.spec.ts` "a speak exercise falls back to self-check where the browser has no recogniser"; `src/speech/score.test.ts` | - |
| Sign up | /account; POST /api/auth/signup | public | `e2e/account.spec.ts` "a learner creates an account, stays signed in after a reload, and signs out" | - |
| Sign in (rate limited per email and address) | /account; POST /api/auth/signin | public | `server/accounts.test.ts` "after 10 failures for an email, even the right password answers 429" | `server/accounts.test.ts` "a device the learner signed in on stays open wherever it connects from, while others guess the email"; "without TRUST_PROXY, a forged X-Forwarded-For does not escape the sign-in limit" |
| Account (me) | GET /api/me | signed-in | `server/accounts.test.ts` "the token signs the new user in for GET /api/me" | `server/accounts.test.ts` "a malformed Authorization header answers 401" |
| Sign out (saves, then clears the device) | /account, Đăng xuất | signed-in | `e2e/sync.spec.ts` "after A signs out on a shared device, B signs in and has none of A lessons" | `server/accounts.test.ts` "signed out answers 401" |
| Sync progress across devices | (automatic when signed in); GET/PUT /api/profiles/:id/progress | owner of profile | `e2e/sync.spec.ts` "a lesson completed on one device shows as completed after signing in on another" | `server/progress.test.ts` "another user's profile answers 404 and changes nothing" |
| Offline notice | (root layout, signed in) | public | `e2e/sync.spec.ts` "a signed-in learner offline is told progress will sync later" | - |
| Family profiles: add, rename, delete a child | /profiles; POST/PATCH/DELETE /api/profiles | owner | `e2e/profiles.spec.ts` "a parent adds, renames and deletes a child profile" | `server/profiles.test.ts` "another user's child answers 404 and changes nothing" |
| Parent view of each child's progress | /profiles | owner | `e2e/profiles.spec.ts` "a parent sees each learner with lessons finished and words due" | `e2e/profiles.spec.ts` "a signed-out visitor is asked to sign in" |
| Child mode with its own progress | /profiles, Cho bé học -> / | child | `e2e/child-mode.spec.ts` "a parent hands the device to a child, the child learns, and the gate returns it to the parent" | `server/profiles.test.ts` "a child's token gets 404 for the owner's and a sibling's progress, and changes neither" |
| Parent gate on account and profiles | /account, /profiles while a child is active | owner | `e2e/child-mode.spec.ts` "/profiles is behind the parent gate while a child is learning" | `server/profiles.test.ts` "a child's token is refused with 403 by the account and profile endpoints, which change nothing" |
| Sign out on a family device | /account, Đăng xuất | owner | `e2e/child-mode.spec.ts` "a parent with a child learning signs out; the next sign-in on the device finds neither" | `server/profiles.test.ts` "signed out answers 401" |
| Premium units locked for free learners | /track/<track>, Bài 4+ -> /premium | public | `e2e/premium.spec.ts` "a free learner sees units 4 and 5 locked as Premium, and opening one shows what Premium is" | - |
| Premium lessons, offline after first open | /lesson/<premium id>; GET /api/units/:id | premium | `e2e/premium.spec.ts` "the Premium demo account finishes a premium lesson, then opens it again offline" | `server/units.test.ts` "a free user answers 403 without the unit" |
| /premium behind the parent gate | /premium while a child is active | owner | `e2e/premium.spec.ts` "while a child of the Premium account learns, premium units open but /premium is behind the parent gate" | `src/__tests__/premium.test.tsx` "is behind the parent gate while a child is learning, and shows after the right answer" |
| Plan for any session (child follows parent) | GET /api/plan | signed-in | `server/entitlements.test.ts` "a child's token reads its parent's plan: free, then premium" | `server/entitlements.test.ts` "signed out answers 401" |
| Grant Premium (operator CLI, no HTTP route) | npm run grant -- --db <path> <email> <days> | operator | `server/entitlements.test.ts` "grants Premium to an account by email, and a rerun changes nothing" | `server/entitlements.test.ts` "refuses to run without an explicit --db, and touches no default database" |
| API health | GET /api/health | public | `server/server.test.ts` "GET /api/health answers" | - |
| Generated audio for every text (normal + slow), checked | content/audio, played by Nghe and Nghe chậm in lessons and review | public | `src/content/content.test.ts` "has a file for every text a review can play, so Nghe never falls back to the device voice"; `npm run audio -- check --sample 1` | - |
| Học tiếp: the next lesson on home | /, Học tiếp | public | `e2e/tracks.spec.ts` "on home opens u2"; `src/progress/next-lesson.test.ts` | - |
| This week and fair streak | /, week panel | public | `e2e/tracks.spec.ts` "an answer today fills today on the week panel and starts a streak of one day, in local time"; `src/progress/streak.test.ts` | - |
| Practised days synced across devices | GET/PUT /api/profiles/:id/progress (days) | owner of profile | `e2e/sync.spec.ts` "the day a learner practised, in their own time zone, reaches the account and their other device" | `server/progress.test.ts` "another user's profile answers 404 and changes nothing" |
| Pronunciation drills (minimal pairs, everyday A1 u16-u17) | /lesson/everyday-a1-u16, /lesson/everyday-a1-u17; GET /api/units/:id | premium | `e2e/premium.spec.ts` "the Premium demo account plays it through on minimal pairs"; `src/content/content.test.ts` "passes the cross-unit checks" | `server/units.test.ts` "a free user answers 403 without the unit" |
| Dialogue listening (two voices, question in Vietnamese) | /lesson/<unitId>, listen_dialogue steps | public | `src/components/lesson/exercise-step.test.tsx` "plays the dialogue on \"Nghe\", shows the question in Vietnamese, and hides what is said until the answer"; `src/content/content.test.ts` "has a dialogue to listen to in every topic unit"; `npm run audio -- check` (two-voice clips) | - |
