# Log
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
- [x] 4. Open the PR. #15
- [x] 5. Wait for CI. run 46253294162: tests 4m32s pass (the fixed e2e included), iOS simulator build 20m51s pass
- [x] 6. Merge. squash 347b59c, branch deleted
- [x] 7. Confirm and clean up. main 347b59c: npm ci 0, typecheck 0, lint 0, jest 740, test:server 0, test:drive 0; CI run 46255011875: tests success, iOS simulator build success; no nstack/* branches local or remote, reviewer worktree removed
- [x] Done when: the PR is merged, CI is green on the default branch, and the fast checks pass there
## 2026-11-29 improve after flaky-burst
- Read: improve/SKILL.md c8daf07
- [x] 1. Gather evidence
  - [x] 1.1. Broken things. main CI green at 347b59c (both jobs); the only failure (3685bc3 burst e2e) fixed in #15; known: two specs time out at load average > 16 (verify.md note), added to backlog
  - [x] 1.2. Known problems. gh issues: none; needs-human retried: FREE_UNITS_PER_TRACK still 3 (awaiting a person), payments and voice listening still need a person, kvm ok (already resolved)
  - [x] 1.3. Gaps against the goal. none: every Done-when item has its check (verify.md Features, check-features 0)
  - [x] 1.4. Outside demand. research.md 2026-11-28 (1 day old); its candidates already scored in backlog
  - [x] 1.5. Risk. npm audit --omit=dev: 20 moderate, 0 high/critical (as last run)
  - [x] 1.6. n/a: no screen changed since the last improve (this run changed one e2e spec); screens were read last run
  - [x] 1.7. Code health. nothing slowing work beyond the backlog items
- [x] 2. Score. scripts/score: 22 candidates, 0 corrected
- [x] 3. Decide. nothing meets bar 8. Top three 7: review waits 10 s on a hanging network before a valid premium copy; offline notice clears late; UI-string checker misses strings outside JSX
- [x] Done when: sources checked, candidates scored, top three logged
## 2026-11-29 hand-off run 6
- audit-log .nstack/log.md 2026-11-29: only "ship flaky-burst" was open while CI ran, closed above; log trimmed to this run (was 336 lines, earlier entries in git history)
- Cleaned: reviewer worktree and branch, nstack/flaky-burst (local, remote); drive instances stopped by their runs. Left alone: python3 on 127.0.0.1:3500 (not started by nstack, as last run)
- What slowed the run: the iOS simulator job (21 min per PR, again on main) dominates the wall clock; nothing cheap to fix here. Lesson: in e2e, stop a fake clock before the action that starts a timed animation, never after it appears
## 2026-11-30 owner run: security slice, review upgrade, content growth
- #17 security (merged): TRUST_PROXY (cloudflare | x-forwarded-for), HOST, sign-in limits that a known email cannot use to lock a learner out (device tokens; per-email cap for unknown clients; IPv6 /64). Three review rounds: per-pair counting allowed IPv6 rotation, a per-address cap locked out a NAT, address trust failed on mobile data; the device-token design passed.
- #18 review (merged): phrases (word examples, from box 3) and build_sentence sentences reviewed as well as words; a miss drops one box; each review answer saves its box so the cut to 7 answers never changes it; schema stays v2. Review found near-duplicate options and lesson replays cutting a sentence's box; fixed. The Maestro review flow's end check depended on real time (12.5 min review > 10 min box 1); fixed.
- #19 content: 21 units per track (+4 everyday, +12 work, +11 kids), listen_dialogue in two Kokoro voices in every topic unit, native-reader checked per track (all findings fixed), 548 new texts rendered and Whisper-checked (3 documented exceptions). Android caught the answer sheet below the fold after a long dialogue: the sheet now scrolls into view.
- Lesson: hand content writing to one builder per track in its own worktree, have generated files (pictures, manifest, audio) regenerated after merging rather than merged by hand.
