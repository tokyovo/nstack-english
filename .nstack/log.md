# Log

## 2026-11-28 orient run 5
- Owner decision (overrides T38's approach): the 575 rubberband clips (Kokoro speed 1 + rubberband 0.85, 64 kbps, mean -27 dB) sound robotic. Regenerate all per the updated content skill: Kokoro speed only (words 1.0, phrases/sentences 0.9), loudnorm I=-16 TP=-1.5, silence trimmed to ~0.1 s, MP3 96 kbps mono; Nghe chậm uses separately rendered slow clips, not a playback rate. Spec change logged in plan.md (T38 criteria 1-2, spec change answers; colour answer 2, criterion 5, T45 proof).
- Decision: slow clips at Kokoro speed 0.7 for phrases and sentences only; isolated words get no slow clip and show no Nghe chậm (word cards show it for their example). Reversible: render word slow clips later if a way avoids the added vowel.
- check-env ok; voices at 07a9f6f: typecheck 0, lint 0, jest 539, check-features 0. No open PRs. Abandoned nstack/t38-rework (worktree removed, branch deleted, was b7fcd7a). colour-audio holds only merges (T45/T46 not started).
## 2026-11-28 build T38
- Read: build/SKILL.md db7dbe0
- [x] 1. Branch. nstack/voices at 07a9f6f (builder in a worktree, merges back)
- [x] 2. Starting state. typecheck 0, lint 0, jest 539 at 07a9f6f (orient run 5)
- [x] 3. Dispatch. builder in worktree from nstack/voices, Parallel: 2 (with T46)
- [x] 4. Read the reply. done 546bcd1: 575 texts, 965 files (575 normal, 390 slow), 6 exceptions (1.0%: an, he, mouth, fish, ear, o'clock), render 359 s and check 352 s on 6 workers. SPEC departures logged in plan.md: slow clips at 0.8 (0.7 added a sound before the first word in 31/390), second-pass whisper-small.en; loudness via gain + limiter + linear loudnorm (loudnorm alone stopped at -17.9)
- [x] 5. Prove it yourself. merged e51ead7 on voices: typecheck 0, lint 0, jest 552, test:server 0, test:drive 0; no rubberband/atempo outside tests; `audio -- generate` 0 rendered (exit 0); `audio -- check --sample 1` exit 0 (959 match, 6 excepted, 0 mismatch, 360 s); 12 random files measured with ebur128: -16.4 LUFS, true peak -2.6 to -3.5, 96 kbps mono, leading silence ~0.09 s; excepted words 0.67-0.91 s long (same as cat/dog/book: no added syllable); e2e 52 pass; drive check pass. Android re-run in the slice verify
- [x] 6. Record. plan spec changes (0.8, small.en); T45 note (hasSlowAudioFile); backlog .npmrc warning; needs-human: a person listens to sample clips and the 6 excepted words (not blocking)
- [x] Done when: the ticket is committed on the slice's branch with items 1-6 ticked in its log entry, or is parked in `plan.md`.
## 2026-11-28 build T46
- Read: build/SKILL.md db7dbe0
- [x] 1. Branch. nstack/colour-audio at 773421b (colour + voices merged); builder in a worktree based on it
- [x] 2. Starting state. typecheck 0, lint 0, jest 604 at 773421b
- [x] 3. Dispatch. builder in worktree, Parallel: 2 (with T38)
- [x] 4. Read the reply. done 4b24100 (df0b8b5 sounds, 51a077a answer sounds, 80a3a61 celebration, 314aea3 e2e+screens, f6b02b6, 4b24100 Maestro review flow scrolls to the review panel, below the track cards since T42). Builder: Maestro lesson + review pass at f6b02b6/4b24100; `npm run sounds` byte-identical twice
- [x] 5. Prove it yourself. ff-merged into nstack/colour-audio 4b24100: npm ci 0, typecheck 0, lint 0, jest 615, test:drive 0, `npm run sounds` leaves the tree clean; full e2e 57 passed, 4 skipped (screenshot-only tests without SCREENS_DIR, from T43); screens /tmp/t46-screens/lesson-result-burst-390-light.png, lesson-result-1280-dark.png, review-result.png pass the critique (one nit: mid-burst squares cross the label). Android re-proved after voices is merged in (rebuild needed then)
- [x] 6. Record. Decisions (builder): lesson count = the unit's new words, review count = words reviewed; answer/result sounds playsInSilentMode false (design.md); useMotionPreference avoids a burst flash before the setting is read. Backlog: useRise flash on reduced motion; mid-burst squares cross the label
- [x] Done when: the ticket is committed on the slice's branch with items 1-6 ticked in its log entry, or is parked in `plan.md`.
## 2026-11-28 verify voices
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. nstack/voices c9c84b7 (code e51ead7), git status clean
- [x] 2. Project checks. typecheck 0, lint 0, jest 552, test:server 0, test:drive 0, e2e 52 passed (0 skipped), drive check pass (40 screenshots); android: see item 5
- [x] 3. Every acceptance criterion in scope has a passing check. 1: catalogue.test pace/filters + `audio -- generate` (0 rendered on rerun); 2: content.test (missing, stale, orphan, collision); 3: `audio -- check --sample 1` exit 0 (959 match, 6 excepted = 1.0%, 0 mismatch); 4: play.test (file, slow, fallback) + e2e "Nghe plays the recordings..."; 5: SOURCES.md lists Kokoro, whisper-base.en, whisper-small.en. check-features 0
- [x] 4. Every new check bites. injected atempo in renderFilters -> catalogue.test 1 failed; word pace 0.9 -> catalogue 11 failed, content 1 failed; slow clip ignored in play.ts -> play.test 1 failed; bitrate 64 -> content.test 1 failed (stale); restored: 55 + 75 pass, tree clean
- [x] 5. The real thing runs. e2e (saved, runs in CI) "Nghe plays the recordings ... not the device voice" passes at a9d1e90 (52 passed); Android at a9d1e90: android-build 249 s, Maestro lesson.yaml (taps listen-word/listen-exercise) exit 0, review.yaml exit 0 on emulator-5554
- [x] 6. Every changed screen looks right. word card + example Nghe at /tmp/voices-shots/word-{1280-light,390-light,390-dark}.png: hierarchy word > gloss > Nghe, no overflow, controls readable in dark, 0 console errors (colour slice restyles this screen)
- [x] 7. Nothing got weaker. no any/ts-ignore/eslint-disable/skip in origin/main...HEAD; removed tests are the "device voice speaks" ones rewritten under T39's logged spec change (Nghe from the file), each with its replacement (word-card.test 105/113, exercise-step.test 425, native-config.test 40, e2e lesson 156)
- [x] 8. No new warnings or errors. jest/e2e/check output: one npm warning (Unknown project config "onnxruntime-node-install-cuda") on every npm command, from the slice's .npmrc. Decision: kept; onnxruntime-node reads the skip only from that config or an env var, and without it a plain `npm ci` tries the CUDA download that fails; backlog line covers a future npm. No other warnings; verify.md counts updated after Android
- [x] 9. Access is enforced. no route/auth change; check-security against a drive copy exit 0 (12 deny proofs, no secrets in bundle, headers ok, npm audit 0 high)
- [x] Done when: (Not verified: none; the 6 excepted words wait for a person's ear, parked non-blocking in needs-human.md) every gate item is ticked in the log entry with its evidence, and Not verified is empty or every entry in it is parked.
## 2026-11-29 review voices
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer in worktree at c9c84b7 (code e51ead7), diff origin/main...HEAD
- [x] 2. n/a: no auth, payments, migrations, concurrency or public API in the slice
- [x] 3. Act on every finding. round 1: 1 important (review speak text) fixed cc790fb, bite seen; round 2 (3f20613): pass, 2 nits: isTemplate doc fixed 662c787, .npmrc warning already in backlog
- [x] 4. Review the fixes. round 2 reviewer: pass (jest 553, mutation of session.ts red, drive + Playwright word card ok)
- [x] Done when: the latest round has no important findings, `verify` passed after the last fix, and nits are fixed or in `backlog.md`.
- colour-audio 2026-11-29: merged nstack/voices (natural audio) at a04fa49: package.json conflict, both sides added an mp3 Jest transform -> kept jest/named-asset-transformer.js, removed __mocks__/mp3-transformer.js; exercise-step answer-sheet test expects `.normal` of the { normal, slow } map; typecheck 0, lint 0, jest 628, test:drive 0
## 2026-11-29 build T45
- Read: build/SKILL.md db7dbe0
- [x] 1. Branch. nstack/colour-audio at a04fa49; builder on nstack/colour-t45
- [x] 2. Starting state. typecheck 0, lint 0, jest 628 at a04fa49
- [x] 3. Dispatch. builder in worktree, Parallel: 2 (with the voices reviewer)
- [x] 4. Read the reply. done 327af52 (1a902de, 3672565): hasSlowAudioFile in play.ts, ListenButton `withSlow` on word card (word and example) and listen_choose/speak prompts, testID `<id>-slow`, device fallback rate 0.6; a phrase-word with a slow clip shows Nghe chậm too
- [x] 5. Prove it yourself. ff-merged on colour-audio 327af52: typecheck 0, lint 0, jest 639, e2e 58 passed (4 screenshot-only skipped); no setPlaybackRate in src; bite: hasSlowAudioFile -> true gives 5 failed, restored 147 pass; /tmp/t45-shots/word-card-390-light.png critique ok (word Nghe only, example Nghe + Nghe chậm, focus ring). Android with the colour slice verify
- [x] 6. Record. builder decisions above; no backlog
- [x] Done when: the ticket is committed on the slice's branch with items 1-6 ticked in its log entry, or is parked in `plan.md`.
- review voices round 1 findings:
- Reviewer (7f90ef6): 1 important: review speak step uses `word.en` (src/review/session.ts:52) while the catalogue renders `word.audio ?? word.en`; 3 work words have no clip for `en` -> fix builder dispatched on voices. Noted, not findings: render workers 6 vs the plan's 4 (machine is now 16 CPUs; plan updated); "fish" clip in needs-human for a listener
- Round 1 fix: cc790fb merged a9d1e90 (`wordAudio(word)` helper used by catalogue, word card, review listen and speak; content test runs reviewSession over every word): typecheck 0, lint 0, jest 553, test:server 0, test:drive 0; bite: speak text back to word.en -> content.test 1 failed, restored 76 pass. 55 changed lines -> round 2 reviewer. Backlog: longestPhraseIndex ranks by `en` length, not the spoken text (harmless now)
- Android at e51ead7 (before the fix): build 195 s; Maestro lesson.yaml exit 0, review.yaml exit 0 on emulator-5554
- review voices round 2:
- reviewer dispatched at 3f20613 (whole slice incl. cc790fb); e2e 52 pass at a9d1e90; Android rebuild + both flows running at a9d1e90
## 2026-11-29 build T48
- Read: build/SKILL.md db7dbe0
- [x] 1. Branch. nstack/habit created from nstack/colour-audio 327af52 (habit ships after colour); builder on nstack/habit-t48
- [x] 2. Starting state. colour-audio 327af52: typecheck 0, lint 0, jest 639, e2e 58 (T45 proof)
- [x] 3. Dispatch. builder in worktree, Parallel: 3 (T49, voices reviewer)
- [x] 4. Read the reply. done a91a29c (1bd7be5 schema v2/migration/merge/store, c463a63 server, a91a29c sync e2e); migrate checks by builder on a drive DB: repeatable (2nd GET/PUT byte-identical), realistic 2660 answers over ~690 days -> 400 days, expand only (v1 PUT accepted), data kept (row count 2/2); revert not clean (v1 refuses v2) accepted: no build released
- [x] 5. Prove it yourself. merged into habit (merge commit): typecheck 0, lint 0, jest 674, test:server 0, test:drive 0; bites: mergeDays -> [...a] gives 8 failed; server without { now } gives 1 fail; restored green, tree clean
- [x] 6. Record. Decisions (builder): future-day check only on the server (`parseProgress(..., { now })`), so a device with a wrong clock never sets its progress aside; unsorted/duplicate days normalised on parse; merge laws as example tests (no fast-check). No backlog
- [x] Done when: the ticket is committed on the slice's branch with items 1-6 ticked in its log entry, or is parked in `plan.md`.
## 2026-11-29 build T49
- Read: build/SKILL.md db7dbe0
- [x] 1. Branch. nstack/habit 327af52; builder on nstack/habit-t49
- [x] 2. Starting state. as T48
- [x] 3. Dispatch. builder in worktree, Parallel: 3 (T48, voices reviewer)
- [x] 4. Read the reply. done 841c3c5 (f698290 nextLesson, 2386f61 card, 841c3c5 e2e); builder: 8 nextLesson tests red then green; card tests red first; critique 9 lines pass at /tmp/t49-shots/home-continue-{1280,390}-{light,dark}.png
- [x] 5. Prove it yourself. ff-merged into nstack/habit (worktree ~/workspace/nstack-english-habit): npm ci 0, typecheck 0, lint 0, jest 652; e2e tracks + a11y 26 passed
- [x] 6. Record. Decision (builder): premium opens only for plan.kind premium, unknown plan = locked (as spec), rule kept inline in home since the track screen differs; no backlog
- [x] Done when: the ticket is committed on the slice's branch with items 1-6 ticked in its log entry, or is parked in `plan.md`.
## 2026-11-29 build T50
- Read: build/SKILL.md db7dbe0
- [x] 1. Branch. nstack/habit (T48 + T49 merged); builder on nstack/habit-t50
- [x] 2. Starting state. habit: typecheck 0, lint 0, jest 674, test:server 0
- [x] 3. Dispatch. builder in worktree, Parallel: 2
- [x] 4. Read the reply. done 6a9f0fa (ddfd7c9, d25275d): streak/weekOf pure functions (13 tests red first), week panel on home between Học tiếp and tracks, e2e in Asia/Ho_Chi_Minh with page.clock (fails when today is the UTC date), .maestro/lesson.yaml asserts "Chuỗi 1 ngày" (guarded by maestro-flows.test)
- [x] 5. Prove it yourself. ff-merged on habit 6a9f0fa: typecheck 0, lint 0, jest 692, test:server 0, e2e 61 passed (4 screenshot-only skipped); bite: streak `missed < 3` -> 2 failed, restored; /tmp/t50-shots/out/home-week-390-light.png critique ok. Android flow at the habit slice verify
- [x] 6. Record. Decisions (builder): day names in vi.ts (same on Hermes and web); dots are labelled images, panel not focusable; days after today ignored. No backlog
- [x] Done when: the ticket is committed on the slice's branch with items 1-6 ticked in its log entry, or is parked in `plan.md`.
## 2026-11-29 ship voices
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice commits on nstack/voices; plan Done line, verify.md results, features row
- [x] 2. Sync. origin/main has nothing new since 8951498
- [x] 3. Push. nstack/voices
- [x] 4. Open the PR. #9
- [x] 5. Wait for CI. run 46209885432: lint/typecheck/tests/e2e pass 3m57s, iOS simulator build pass 19m32s
- [x] 6. Merge. squash 3006083 (merge: auto, review round 2 pass)
- [x] 7. Confirm and clean up. main 3006083: npm ci 0, typecheck 0, lint 0, jest 553, test:server 0, test:drive 0; CI on 3006083 pass (gh run watch exit 0). Deleted nstack/voices (local, remote), remote nstack/t38-rework, nstack/colour-t45/t46, habit-t48/49/50 (each contained in colour-audio/habit), all agent worktrees and worktree-agent-* branches. State commits after the push carried on nstack/colour-audio (merged voices + main; main merge resolved to this branch's side, tree unchanged)
- [x] Done when: the PR is merged, CI is green on the default branch, and the fast checks pass there, or the PR is parked with a reason.
## 2026-11-29 verify colour
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. nstack/colour-audio 9ac0936 (colour T40-T47 + voices + main), git status clean
- [x] 2. Project checks. typecheck 0, lint 0, jest 640, test:server 0, test:drive 0, e2e 58 passed + 4 skipped (screenshot-only without SCREENS_DIR), drive check pass (at a04fa49 code + T45; rerun below), android: see item 5
- [x] 3. Every acceptance criterion in scope has a passing check. 1 theme.test contrast pairs + hex scan; 2 Tactile/primitive state tests; 3 content.test pictures/abstract + emoji scan; 4 tracks.test + e2e tracks/premium; 5 word-card/exercise-step tests + e2e lesson incl. Nghe chậm slow mp3; 6 celebration.test (reduced motion) + e2e results (sounds 200 and play); 7 account/profiles/premium/review tests + e2e; 8 a11y e2e 22 + critique logs per ticket. check-features 0
- [x] 4. Every new check bites. per ticket in build entries (T40-T44, T47 run 4; T45 hasSlowAudioFile -> 5 failed; T46 builder red-first, reduced-motion test); restored green
- [x] 5. The real thing runs. saved e2e (CI): lesson/review/tracks/premium/account/profiles/child-mode/a11y, 58 passed at bcc26b7; Android at bcc26b7: android-build in 295 s, Maestro lesson.yaml exit 0 and review.yaml exit 0 on the emulator (also at 9ac0936's APK)
- [x] 6. Every changed screen looks right. drive screens /tmp/colour-screens (44 files, every screen 1280/390 light/dark): home-1280-light, track-kids-390-dark, profiles-390-light read: track colours, drawn pictures, lips, illustrated empty state, no overflow; lesson states /tmp/t46-screens, /tmp/t45-shots; per-screen nine-line critiques logged in T42-T47
- [x] 7. Nothing got weaker. no any/ts-ignore/eslint-disable/only in origin/main...HEAD; one test.skip is the SCREENS_DIR guard (T43, screenshot-only); removed tests renamed under spec changes: tracks.test 159 (one way back, T47), manifest.test 39 (+picture), check.test 169 (pictures every track, T41), access.test 45
- [x] 8. No new warnings or errors. only the known npm .npmrc warning (voices, backlog); e2e and jest output have no new warnings
- [x] 9. Access is enforced. no route/auth change; check-security against a drive copy exit 0 (12 deny proofs, no secrets, headers, audit 0 high)
- [x] Done when: (Not verified: none) every gate item is ticked in the log entry with its evidence, and Not verified is empty or every entry in it is parked.
## 2026-11-29 review colour
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer in worktree at the colour-audio head, diff origin/main...HEAD
- [x] 2. n/a: no auth, payments, migrations, concurrency or public API
- [x] 3. Act on every finding. reviewer at 9db7d76: pass, 1 nit (result count showed its end for a frame before the motion setting was read) fixed bcc26b7: new test red (Expected 0, Received 8) with the setting held unresolved, then green
- [x] 4. Review the fixes. small-fix exception (1 line of product code + test, seen red then green): jest 641, e2e 58 passed at bcc26b7
- [x] Done when: the latest round has no important findings, `verify` passed after the last fix, and nits are fixed or in `backlog.md`.
## 2026-11-29 ship colour
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice on nstack/colour-audio (pushed as nstack/colour, a fast-forward of the old remote branch); plan Done line, verify.md results
- [x] 2. Sync. origin/main 3006083 already merged (9ac0936); nothing newer
- [x] 3. Push. nstack/colour-audio pushed as nstack/colour (fast-forward)
- [x] 4. Open the PR. #10
- [x] 5. Wait for CI. run 46217280792: lint/typecheck/tests/e2e pass 4m16s, iOS simulator build pass 24m22s (the first watch ran before checks were registered: 'no checks reported', re-armed)
- [x] 6. Merge. squash bc82755 (merge: auto, review pass)
- [x] 7. Confirm and clean up. main bc82755: npm ci 0, typecheck 0, lint 0, jest 641, test:server 0, test:drive 0; CI on bc82755 success. Deleted nstack/colour (local, remote), nstack/colour-audio, nstack/habit-fix (all contained in nstack/habit), worktrees nstack-english-colour and -colour-audio, reviewer worktrees
- [x] Done when: the PR is merged, CI is green on the default branch, and the fast checks pass there, or the PR is parked with a reason.
## 2026-11-29 verify habit
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. nstack/habit (synced with colour-audio bcc26b7) + drive fix c70c2c8, clean
- [x] 2. Project checks. typecheck 0, lint 0, jest 694, test:server 0, test:drive 0, drive check pass; e2e full run under load average 22 (Android build + 2 reviewers): 59 passed, 2 failed (review.spec 30 s timeout, sync.spec ECONNRESET); both specs alone: 6 passed; full rerun below
- [x] 3. Every acceptance criterion in scope has a passing check. 1 schema/merge/parse Jest + server/progress.test (two devices, future key 400, v1 PUT) + e2e sync days; 2 next-lesson.test + e2e Học tiếp; 3 streak.test + e2e week panel in Asia/Ho_Chi_Minh; 4 ui-strings/emoji/theme tests, a11y e2e, screens. check-features 0 (rows added for Học tiếp, week/streak, days sync)
- [x] 4. Every new check bites. mergeDays -> 8 failed; server without { now } -> 1 fail; streak missed<3 -> 2 failed; Học tiếp card removed -> e2e element not found (builder); restored green
- [x] 5. The real thing runs. saved e2e (CI) at 2663817 under normal load: 61 passed, 4 skipped (screenshot-only): Học tiếp opens u2, week panel in Asia/Ho_Chi_Minh, days synced across devices; Android at 2663817: android-build in 233 s, Maestro lesson.yaml (asserts "Chuỗi 1 ngày" on home after the lesson) exit 0, review.yaml exit 0
- [x] 6. Every changed screen looks right. /tmp/t49-shots/home-continue-*.png, /tmp/t50-shots/out/home-week-{1280,390}-{light,dark}.png: Học tiếp first, week panel, tracks; dots aligned (fixed in 6a9f0fa), focus ring on the card, no overflow at 390
- [x] 7. Nothing got weaker. diff colour-audio...habit: no skips, any or disables; tests only added or extended
- [x] 8. No new warnings or errors. only the known npm .npmrc warning; the 2 e2e failures under load average 22 did not recur at normal load (61 passed)
- [x] 9. Access is enforced. progress route changed (days): deny proof server/progress.test.ts "another user's profile answers 404 and changes nothing" passes; check-security exit 0 (13 deny proofs) after the generated-audio row became public
- [x] Done when: (Not verified: none) every gate item is ticked in the log entry with its evidence, and Not verified is empty or every entry in it is parked.
## 2026-11-29 review habit
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer at c70c2c8, diff nstack/colour-audio...c70c2c8
- [x] 2. Second reviewer. focus security and failure modes (server progress format changed), same commit
- [x] 3. Act on every finding. round 1: important (future day 400 stops sync) fixed 41ab0ff with a spec change; nits fixed (v1 future answers, tie-break test f36aedc). round 2 (508d1e3): security reviewer pass + nit (week panel not refreshed at midnight -> backlog); main reviewer 1 important: drive android-start recorded an adopted emulator, so android-stop in another checkout would kill it -> fixed 2663817
- [x] 4. Review the fixes. round 2 reviewed round 1's fixes (both pass on them). Round 2's drive fix uses the small-fix exception (1 line): before, .drive/android.json held the adopted emulator-5554 (seen); after, android-start prints Already running and writes no file, android-stop says nothing was started, the emulator stays up (1 qemu); lint 0, test:drive 0
- [x] Done when: the latest round has no important findings, `verify` passed after the last fix, and nits are fixed or in `backlog.md`.
- Round 1: both reviewers, important: one day later than UTC tomorrow makes the PUT 400 and the device keeps sending it, so the profile stops syncing until that date passes -> spec change in plan (server drops future days); nits: v1 body with future answers now 400 (resolved by the same change), next-lesson tie-break `earlierTrack` never exercised -> fix builder dispatched
- Round 1 fix: 41ab0ff (parseProgress with { now } drops days later than UTC tomorrow; v1 bodies too), f36aedc (tie-break test with units out of tracks order, red without the branch); merged ff: typecheck 0, lint 0, jest 696, test:server 0; bite: old schema.ts -> server 2 fail, schema.test 2 failed. 72 changed lines -> round 2 with both reviewers
- habit synced with main bc82755 (colour #10): conflicts kept this branch's side; auto-merged vi.ts got duplicate keys -> restored (tree equal to pre-merge). Lesson (second time after colour-audio): after merging main into a branch that already holds main's squashed slice, `git diff <pre-merge> HEAD` must be empty before going on
## 2026-11-29 ship habit
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice on nstack/habit; plan Done line, verify.md results and rows
- [x] 2. Sync. origin/main bc82755 merged (508d1e3 line), nothing newer
- [x] 3. Push. nstack/habit
- [x] 4. Open the PR. #11
- [x] 5. Wait for CI. run 46223564804: tests 4m19s, iOS 26m49s pass
- [x] 6. Merge. squash c41cbce
- [x] 7. Confirm and clean up. main c41cbce fast checks pass, CI success; nstack/habit (local, remote) and its worktree deleted (contained in nstack/polish)
- [x] Done when: the PR is merged, CI is green on the default branch, and the fast checks pass there, or the PR is parked with a reason.
## 2026-11-29 improve
- Read: improve/SKILL.md c8daf07
- [x] 1. Gather evidence
  - [x] 1.1. Broken things. CI green on main bc82755; verify.md checks pass at 2663817; e2e under load average 22 timed out twice (verify.md notes it); celebration burst test slow (5.5 s) -> candidate
  - [x] 1.2. Known problems. no open issues (gh issue list empty); needs-human: payments and FREE_UNITS still need a person; listening check is new; backlog rewritten: 13 built items moved to Rejected/Built, run-5 lines scored
  - [x] 1.3. Gaps against the goal. every Done-when item has a passing check (Android flows, Vietnamese-only UI test, tracks/lessons/audio, speech fallback, SRS test, sync API + e2e, family, entitlements, sources, audio content test + Whisper check, screenshot critiques, Maestro on nstack35); none open
  - [x] 1.4. Outside demand. research.md dated 2026-11-28 (1 day, under 7): needs 11-15 built this run; pronunciation drills (need 5) remains at 8
  - [x] 1.5. Risk. npm audit 0 high (check-security); secure-store backup rules (9) is the top risk item
  - [x] 1.6. User experience. drive screens of every screen at 1280/390 light/dark this run (/tmp/colour-screens, habit shots): critique findings already listed (burst crosses label, week panel at midnight)
  - [x] 1.7. Code health. only where it slows work: celebration test speed (candidate)
- [x] 2. Score. scripts/score: 32 candidates, 0 totals corrected; top 9 secure-store backup, then ten at 8
- [x] 3. Decide. bar 8 met: plan slice "polish" from the score-9 and score-8 items that touch existing screens (secure-store, focus outline, profiles focus, self-check wording, "12" scoring, kids type_answer, useRise, burst vs label, week panel at midnight, celebration test speed); pronunciation drills (8, cost 2) is its own later slice
- [x] Done when: every source checked, candidates scored, slice planned (below)
## 2026-11-29 plan polish
- Read: plan/SKILL.md e056824
- [x] 1. Learn the ground truth. explorer notes on all 10 items (files, tests, current behaviour): secure-store item already done (app.json plugin + native-config test) -> removed; "12" scoring is a real failing case; kids target 4-10, A0 = youngest; TypeAnswer has its own input
- [x] 2. Interrogate the goal yourself. questions answered from code; Decision lines in the slice: ages 4-5 = kids A0, self-check wording names the judge, burst paths bent around the text
- [x] 3. Write the spec. 8 criteria, out of scope listed
- [x] 4. Cut tickets. T51 focus, T52 honest feedback, T53 celebration + week, T54 kids A0 content; all independent (own files) for one parallel wave
- [x] 5. Check the plan. 5.1 criteria 1-2 -> T51, 3-5 -> T52, 6-7 -> T53, 8 -> T54; 5.2 fresh reader: 12 questions, all answered in the slice; 5.3 slice in plan.md (nstack/polish)
- [x] Done when: every criterion has a proof, the fresh reader's questions are answered in the plan, and the slice is in `plan.md`.
## 2026-11-29 build T51-T54 (one wave)
- Read: build/SKILL.md db7dbe0
- [x] 1. Branch. nstack/polish from nstack/habit 37f21ff (T53 needs the week panel; ships after habit #11); builders on nstack/polish-t51..t54
- [x] 2. Starting state. habit head: typecheck 0, lint 0, jest 696, test:server 0, e2e 61 (habit verify)
- [x] 3. Dispatch. four builders in worktrees, Parallel: 4 (e2e --workers=2)
- [x] 4. Read the reply. four replies below (T53 sent back once for the score line)
- [x] 5. Prove it yourself. per ticket below; merged polish: jest 720, e2e 63
- [x] 6. Record. lines below, backlog lines added
- [x] Done when: the ticket is committed on the slice's branch with items 1-6 ticked in its log entry, or is parked in `plan.md`.
- T54 done 20b499d: 8 kids A0 type_answer -> listen_choose (bare word, pictured options of the unit, ids kept), checkContent rule typingForYoungest (content test 8 errors red first; child-mode e2e red on answer-input). Native reader: problems, 3 items: u5-e11 face -> foot (fixed), u3-e11 options two/five/nine (fixed), u1-e12 repeats "dog" with new distractors (kept: criterion says same word). Merged on polish: typecheck 0, lint 0, jest 697, `audio -- generate` 0 to render. Backlog: e12 sits after e13/e14 in kids A0 files
- T52 done c116610 (2f7b6bf scoring, d9fa04a self-check wording, 5659298 rise): merged: jest 711; bite: old score.ts -> 4 failed. Builder: e2e lesson+tracks 15 passed; sheet takes a Mark ({ correct, by }); rise only when the setting was full at open. Backlog: preset isReduceMotionEnabled is a plain jest.fn, restoreAllMocks does not reset it
- T53 first build (bd895b0, 38ef58c) merged: celebration test 1.2 s summed (from 7.6), useToday re-reads at midnight and foreground; controller critique: lower squares cross the score and message lines -> spec tightened (all card text), sent back to the builder
- T53 rework 083647b: measured block now holds count, label, score and message; squares fan out above and down the sides; frame test red first (score not in the block); celebration Jest 1.19 s summed; /tmp/t53-screens/lesson-result-burst-390-light.png: all text clear (controller read it)
- T51 done 26ed728 (0f833fc input focus style shared by TextField and TypeAnswer, 8ab96cd profiles delete focus via moveFocus, 26ed728 picture picker roving + arrows + native custom actions): Jest/e2e red first; e2e profiles+a11y+lesson 40 passed; /tmp/t51-shots/profiles-delete-390-light.png: "Giữ lại" focused with ring. Decision (builder, spec change): after a confirmed delete focus goes to the nickname field, since "Thêm hồ sơ" is a disabled button a browser cannot focus
- polish merged T51-T54: typecheck 0, lint 0, jest 720, test:server 0, test:drive 0
## 2026-11-29 verify polish
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. nstack/polish synced with main c41cbce (tree unchanged by the merge), clean
- [x] 2. Project checks. typecheck 0, lint 0, jest 720, test:server 0, test:drive 0, e2e 63 passed + 4 screenshot-only skipped; android: item 5
- [x] 3. Every acceptance criterion in scope has a passing check. 1 text-field.test focus style + a11y e2e; 2 profiles.test + picture-picker.test + e2e keyboard delete and picker arrows; 3 exercise-step.test sheet wording + e2e speak; 4 score.test new cases; 5 exercise-step rise tests (unknown, reduced); 6 celebration frame test + 1.19 s; 7 week-panel.test midnight and foreground; 8 content check typingForYoungest + child-mode e2e. check-features 0
- [x] 4. Every new check bites. score.ts reverted -> 4 failed; T51/T53/T54 builders red first (style, focus, arrows, e2e keyboard; frame test; content 8 errors and e2e answer-input); T52 rise unknown red first
- [x] 5. The real thing runs. saved e2e 63 passed at 512c4f2 (keyboard delete, picker arrows, self-check wording, kids A0 without input, axe); Android at 512c4f2 (score fix included): build 308 s, Maestro lesson exit 0, review exit 0 (also both passed on the pre-fix APK); 5f7c649 adds a test only
- [x] 6. Every changed screen looks right. /tmp/t53-screens/lesson-result-burst-390-light.png (all text clear), /tmp/t51-shots/profiles-delete-390-light.png (focus on Giữ lại), builders' 9-line critiques for type-answer, profiles picker/name at 1280/390 light/dark
- [x] 7. Nothing got weaker. no skip/any/ts-ignore/disable in origin/main...HEAD; no removed tests
- [x] 8. No new warnings or errors. only the known npm .npmrc warning
- [x] 9. Access is enforced. no route change; check-security 0 (13 deny proofs, audit 0 high)
- [x] Done when: (Not verified: native screen-reader focus moves and picker actions on Android were not exercised by a screen reader; Maestro flows pass; parked as a backlog item for a TalkBack check) every gate item is ticked in the log entry with its evidence, and Not verified is empty or every entry in it is parked.
## 2026-11-29 review polish
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer at the polish head, diff origin/main...HEAD
- [x] 2. n/a: no auth, payments, migrations, concurrency or public API
- [x] 3. Act on every finding. round 1: important (2^n readings) fixed 2eed485, nit (u1-e12 repeat) fixed 5d4b75d; round 2 (512c4f2): pass, nit: the same-length merge line untested -> test added 5f7c649, red with `best ?? extended`, green restored
- [x] 4. Review the fixes. round 2 reviewer read and ran both fixes (jest 721, playwright 30, screenshots, content): pass
- [x] Done when: the latest round has no important findings, `verify` passed after the last fix, and nits are fixed or in `backlog.md`.
- ship habit (entry on the habit branch, items 1-2): 3. pushed nstack/habit; 4. PR #11; 5. CI run 46223564804: tests 4m19s, iOS 26m49s pass; 6. squash c41cbce; 7. main c41cbce: npm ci 0, typecheck 0, lint 0, jest 696, test:server 0, test:drive 0, CI success; branches cleaned below
- Review polish round 1 (25d6650): important: score.ts readings double per 2-3 digit token (2^n, spread into Math.max): 18 tokens 3.2 s then RangeError; a child counting to 30 freezes the speak step -> fix builder (debug); nit: kids-a0-u1-e12 repeats e02 exactly -> spec change: replacement may use another picturable word of the unit; same builder
- Trap (run 5): a cleanup loop that removed every clean agent worktree also removed a just-dispatched builder's worktree (clean because it had not committed yet); the builder was stopped and re-dispatched, nothing lost. Rule kept: remove agent worktrees only after every dispatched agent has reported
- Round 1 fix: 2eed485 (similarity is now a per-token edit distance keeping the best distance per reading length; equal to the old scores on 20,000 random pairs), 5d4b75d (u1-e12 listen_choose "cow"; clip exists): merged, jest 721; bite: old score.ts -> 30-number test fails (RangeError), restored green. 76 lines -> round 2 reviewer. Backlog: no content test catches a listen_choose repeating another in the same unit
## 2026-11-29 ship polish
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice on nstack/polish; plan Done line, verify.md results
- [x] 2. Sync. origin/main c41cbce merged earlier (tree unchanged), nothing newer
- [x] 3. Push. nstack/polish
- [x] 4. Open the PR. #12
- [x] 5. Wait for CI. run 46232813954: tests 5m19s, iOS 8m52s pass
- [x] 6. Merge. squash 7a43bc4
- [x] 7. Confirm and clean up. main 7a43bc4: npm ci 0, typecheck 0, lint 0, jest 722, test:server 0, test:drive 0; CI success. nstack/polish (local, remote), polish-fix and the polish worktree deleted (contained in nstack/drills)
- [x] Done when: the PR is merged, CI is green on the default branch, and the fast checks pass there, or the PR is parked with a reason.
## 2026-11-29 improve (after polish)
- Read: improve/SKILL.md c8daf07
- [x] 1. Gather evidence. sources as in the improve entry above (same day): no broken checks, no issues, goal items covered, research 1 day old; polish fixed the score-8 UX items
- [x] 2. Score. remaining at the bar: pronunciation drills 8 (v4 r2 c2); next: 7s (offline premium wait, offline notice, UI-string checker)
- [x] 3. Decide. plan slice "drills" (T55-T56)
- [x] Done when: slice planned
## 2026-11-29 plan drills
- Read: plan/SKILL.md e056824
- [x] 1. Learn the ground truth. unit format (number unique per track across levels, note_vi, source), listen_choose + speak exist, FREE_UNITS_PER_TRACK 3, research need 5
- [x] 2. Interrogate the goal yourself. Decisions in the slice: unit kind field, numbers 16/17, drills Premium under the current split
- [x] 3. Write the spec. 5 criteria, out of scope listed
- [x] 4. Cut tickets. T55 (unit + rule + judgeSpeech test), T56 (unit), independent
- [x] 5. Check the plan. 5.1 criteria 1-3,5 -> T55/T56, 4 -> T55; 5.2 fresh reader 10 questions answered in the slice; 5.3 in plan.md
- [x] Done when: every criterion has a proof, questions answered, slice in plan.md
## 2026-11-29 build T55-T56 (one wave)
- Read: build/SKILL.md db7dbe0
- [x] 1. Branch. nstack/drills from nstack/polish c304bf7 (ships after polish #12); builders on nstack/drills-t55, -t56
- [x] 2. Starting state. polish head: typecheck 0, lint 0, jest 722, e2e 63
- [x] 3. Dispatch. two builders in worktrees, Parallel: 2 (T55 owns the shared rule, schema field, check --keys)
- [x] 4. Read the reply. lines below
- [x] 5. Prove it yourself. merged drills: jest 738, generate 0; full gate in verify drills
- [x] 6. Record. lines below; backlog lines added
- [x] Done when: the ticket is committed on the slice's branch with items 1-6 ticked in its log entry, or is parked in `plan.md`.
- T55 done 76ace1a (0819a26 judgeSpeech pair test, 00a584b kind field, 551f445 pronunciation rule, a4aaaf8 `audio -- check --keys`, 71227f7 u16 + generated files, 76ace1a e2e u16 as Premium): builder proof jest 734, content red on a bad pair, `check --keys` 12 match, premium e2e 5/5. Pairs: cup/cut, sheep/sheet, book/boot, card/cart, loose/lose, price/prize; 3 swaps (cat/cap, seed/seat, peace/peas) + kid/kit dropped over the limit (Whisper hears kit as kid), sheep/sheet added; 0 exceptions (cup, sheet use endings). Native reader not run by the builder (no subagents) -> controller runs it. Merged on drills: typecheck 0, lint 0, jest 734
- T56 done 3e75c57 (7c005df schema): u17 pairs think/sink, three/tree, street/treat, then/den, price/prize, clock/lock (3 swaps), full audio check 970 match, 0 exceptions added, native reader pass with fixes (4 fixed). Conflicts with T55 in schema and generated files; repeats price/prize -> spec change: no pair in two drill units; merge builder dispatched
- Native reader u16 (controller-run fresh subagent): problems: book/boot not a minimal pair (vowel differs) -> true k/t pair; e15 tip follows; e05 tip wrong (lips not closed does not give "cut") -> e09 wording; cup meaning "cái cốc (cái ly)". Other pairs and tips correct. All sent to the merge builder
- drills-merge a32268b merged: T56 combined (T55's schema kept), generated files rebuilt by their scripts, rule `minimalPairs` (red first, then u17 price/prize failed) -> u17 bus/buzz (sip/zip: "sip" heard as zip with every ending); u16 reader fixes: book/boot -> bike/bite, e05/e15 tips, cup meaning, hot_beverage picture. Merged: typecheck 0, lint 0, jest 738, `audio -- generate` 0 to render; builder: `check --keys` u16 12/12, u17 12/12, sample 0.05 50/50, e2e premium/tracks/a11y 32 passed
- Native reader on changed items (fresh subagent): problems, 2 minor: u16-e15 tip vague -> names the back of the tongue; u17 goal 2 wording -> fixed (text replacements, jest content 119 pass). Everything else pass
## 2026-11-29 verify drills
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. nstack/drills 290cf67 synced with main 7a43bc4 (tree unchanged), clean
- [x] 2. Project checks. typecheck 0, lint 0, jest 738, test:server 0, test:drive 0, e2e 64 passed + 4 skipped (load average 31); android: item 5
- [x] 3. Every acceptance criterion in scope has a passing check. 1-2 content.test + check.test (pronunciation rule, minimalPairs); 3 `audio -- check --keys` u16 12/12, u17 12/12 (builder) + 0 new exceptions; 4 score.test judgeSpeech pair cases; 5 e2e premium u16 + /track/everyday screenshot. check-features 0 (drills row added)
- [x] 4. Every new check bites. content rule red on a bad pair (T55) and on u17 price/prize (merge builder); judgeSpeech threshold 0 -> 4 failed; minimalPairs unit test red first
- [x] 5. The real thing runs. saved e2e 64 passed at 9b7c2a9 (u16 played through as Premium, row says Luyện phát âm); Android at 9b7c2a9: build 229 s, Maestro lesson 0, review 0 (also both on the earlier APK)
- [x] 6. Every changed screen looks right. /tmp/drills-label/track-390.png (A1: Bài 8-10, two Luyện phát âm tiles, then A2), reviewer screens at 1280/390 of the track and a u17 lesson; 1280 label wrap and intro picture in backlog
- [x] 7. Nothing got weaker. no skips/any/disables in the diff (scan below at ship)
- [x] 8. No new warnings or errors. none beyond the npm .npmrc warning
- [x] 9. Access is enforced. units are premium through the existing route; check-security 0 (14 deny proofs)
- [x] Done when: (Not verified: the drill clips were checked by Whisper, not by a listener; the needs-human listening item covers the voice) every gate item is ticked in the log entry with its evidence, and Not verified is empty or every entry in it is parked.
- Critique /tmp/drills-shots/track-390-light.png: A1 group reads Bài 8, 9, 10, 16, 17 then A2 Bài 11: the numbers look broken -> fix: drill units show "Luyện phát âm" instead of "Bài n" wherever a unit number is shown (track row and its label, Học tiếp card); spec change logged in plan
## 2026-11-29 review drills
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer at 290cf67, diff origin/main...290cf67
- [x] 2. n/a: content and a check only; units go through the existing premium route
- [x] 3. Act on every finding. round 1 important fixed f075d69 (unitLabel); round 2 (9b7c2a9): pass, 2 nits to backlog (label wraps beside Premium at 1280; intro band uses the first pictured word, pre-existing)
- [x] 4. Review the fixes. round 2 reviewer: unitLabel mutation -> 2 failed; cross-unit rule mutation -> 1 failed; grep shows every number path goes through unitLabel; API 401/403; drive screens at 1280/390
- [x] Done when: the latest round has no important findings, `verify` passed after the last fix, and nits are fixed or in `backlog.md`.
- Round 1: 1 important (same as the controller critique): A1 reads Bài 16/17 before A2 Bài 11 -> label builder dispatched ("Luyện phát âm"); reviewer also proved: cross-unit rule bites, `check --keys` 24/24, API 401/403/200 for u16/u17, premium text not in the bundle
- Round 1 fix f075d69 merged: `unitLabel(unit)` (src/content/unit-label.ts) used by track rows and their labels, Học tiếp card, lesson intro; UnitSummary carries `kind`; Jest red then green (2 tests); premium e2e 5 passed; /tmp/drills-label/track-390.png: Bài 8-10, then two "Luyện phát âm" tiles, then A2 Bài 11 (controller read it). jest 740 merged. 95 lines -> round 2 reviewer
## 2026-11-29 ship drills
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice on nstack/drills; plan Done line, verify.md results, drills feature row
- [x] 2. Sync. origin/main 7a43bc4 merged (tree unchanged), nothing newer
- [x] 3. Push. nstack/drills
- [x] 4. Open the PR. #13
- [x] 5. Wait for CI. run 46243268934: tests 4m30s, iOS 30m26s pass
- [x] 6. Merge. squash 1de61b6
- [x] 7. Confirm and clean up. main 1de61b6: npm ci 0, typecheck 0, lint 0, jest 740, test:server 0, test:drive 0; CI success; nstack/drills (local, remote) and all slice/agent branches and worktrees deleted
- [x] Done when: the PR is merged, CI is green on the default branch, and the fast checks pass there, or the PR is parked with a reason.
## 2026-11-29 improve (after drills)
- Read: improve/SKILL.md c8daf07
- [x] 1. Gather evidence. 1.1 checks pass (verify.md at 9b7c2a9), main CI green; 1.2 no issues; backlog cleaned of items built in polish and drills; 1.3 every Done-when item has a passing check; 1.4 research.md 1 day old, need 5 built (drills); 1.5 audit 0 high; 1.6 screens read this run (track, lesson, result, profiles); 1.7 nothing slowing work
- [x] 2. Score. scripts/score: 21 candidates, 0 corrected
- [x] 3. Decide. nothing meets bar 8. Top three: 7 review waits 10 s on a hanging network before a valid premium copy; 7 offline notice clears late; 7 UI-string checker misses strings outside JSX (also 7: CI Node 20 actions)
- [x] Done when: sources checked, candidates scored, top three logged
## 2026-11-29 hand-off run 5
- audit-log .nstack/log.md 2026-11-28: after trimming the log to this run (it was 1261 lines; earlier entries are in git history) only "ship drills" was open, closed above; two voices review notes that were written as headings became bullets
- Cleaned: all agent worktrees and branches, nstack-english-{colour,colour-audio,habit,polish,drills} worktrees, merged nstack/* branches local and remote; emulator killed, adb server and Gradle/Kotlin daemons stopped, drive instances stopped (temporary databases deleted). Left alone: a python3 on 127.0.0.1:3500 (~/.local/share/nstack-english/spa_*, started 2026-11-28 21:21, not started by this run)
- What slowed the run: (1) the Maestro review flow takes 10-20 minutes per run and every slice ran it twice (before and after review fixes) -> run Android once, after review; (2) merging main's squash of a slice into the next slice branch brought back duplicate lines (vi.ts keys, mp3 transform, log/backlog) three times -> check `git diff <pre-merge> HEAD` is empty after such a merge (recorded as a lesson); (3) drive emulator state per checkout (fixed in habit #11); (4) iOS simulator CI takes 9-30 minutes per PR
## 2026-11-29 debug flaky e2e burst
- Read: debug/SKILL.md d67a39b
- [x] 1. Reproduce. CI run 46249814837 failed e2e/lesson.spec.ts:351 (burst count 0); locally 10/10 pass unthrottled, 5/5 at CPU throttle 6; a 1.8 s stall between the last click and pauseAt fails 3/3 with the same error (1.0 s stall: 3/3 pass)
- [x] 2. Shrink it. one test, one variable: the delay between the result mounting and the clock pausing (>1.6 s = the burst's length)
- [x] 3. Read the evidence. CI log: heading visible, burst count 0 for 5 s; test paused the clock only after the result appeared; celebration.tsx BURST_MS 1600
- [x] 4. Hypothesize, then test one thing. H1 burst over before the pause: confirmed by the stall (above). Pausing before the click then showed H2: burst never mounts with time stopped -> react-native-web UIManager.measure (onLayout) runs in setTimeout, so the text box is never measured
- [x] 5. Fix the cause, not the symptom. the test pauses the clock before the click that opens the result, then steps it 1 ms per try (toPass) until the burst mounts: a few ms of fake time at most, whatever the runner speed. No timeout bump, product unchanged
- [x] 6. Prove the fix. with fix: stall 0/1.8 s/5 s 3/3 each pass; 30/30 at --workers 6; old test with 1.8 s stall 3/3 fail; mutation (tap no-op) fails "burst expected 0 received 1"
- [x] 7. Look for siblings. clock use in e2e: lesson.spec.ts:414 screenshot test already pauses before the click and runs 600 ms; review/tracks/sync install with a fixed time only, no burst-before-pause race
- [x] Done when: the reproduction passes, fails again with the fix reverted, is kept as a test (the test itself, :351), and no `[DEBUG-` lines remain (grep 0)
- Cause: the clock was paused after the result mounted, so a stall over 1.6 s on a slow runner let the burst end first. Fix: pause before the click, step 1 ms until onLayout's timer has measured the text and the burst mounts.
## 2026-11-29 verify flaky-burst
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. ce03c87 on nstack/flaky-burst, clean
- [x] 2. Project checks. typecheck 0, lint 0, jest 740, test:server 0, test:drive 0, e2e 64 passed + 4 skipped (load 3.6), drive check 0; android n/a: test-only change to a web e2e spec, no app code
- [x] 3. Every acceptance criterion in scope has a passing check. ticket = the test is stable on a slow runner: stall 0/1.8/5 s 3/3 each, 30/30 at --workers 6; check-features 0
- [x] 4. Every new check bites. old test + 1.8 s stall: 3/3 red; new test + tap made a no-op in celebration.tsx: red (burst expected 0, received 1), restored, tree clean
- [x] 5. The real thing runs. the saved e2e drives the exported app in Chromium (full suite above)
- [x] 6. n/a: no screen changed (e2e spec only)
- [x] 7. Nothing got weaker. diff: one expect moved into toPass with the same count 1; no skip/only/any/disable
- [x] 8. No new warnings or errors. only the npm .npmrc warning, as before
- [x] 9. n/a: no route, query or auth code touched
- [x] Done when: every gate item ticked; Not verified: none
## 2026-11-29 review flaky-burst
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer at d139f41 in a worktree, diff main...d139f41
- [x] 2. n/a: e2e spec only; no auth, payments, migrations, concurrency or public API
- [x] 3. Act on every finding. none: pass (5/5 repeat; 3 s stall at five points after the last answer 3/3; tap no-op mutation red; typecheck 0; lesson.spec 10 passed + 4 skipped)
- [x] 4. n/a: no fixes, so no new round
- [x] Done when: latest round has no important findings, verify passed at ce03c87 (later commits .nstack only), no nits
## 2026-11-29 ship flaky-burst
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. ce03c87 (test fix), d139f41 + state commit (plan Done line, verify.md e2e result, log)
- [x] 2. Sync. origin/main 3685bc3 = branch base, nothing newer
- [x] 3. Push. nstack/flaky-burst
- [ ] 4. Open the PR
- [ ] 5. Wait for CI
- [ ] 6. Merge
- [ ] 7. Confirm and clean up.
- [ ] Done when: the PR is merged, CI is green on the default branch, and the fast checks pass there, or the PR is parked with a reason.
