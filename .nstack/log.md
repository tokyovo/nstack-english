# Log

## 2026-11-27 research english app for vietnamese
- Read: research/SKILL.md 624728a
- [x] 1. Frame the search. Generic category: English-learning app for Vietnamese beginners; no features yet.
- [x] 2. Gather. 33 sources (subagent).
  - [x] 2.1. Communities. Reddit blocked, voz/tinhte 403, webtretho no results; worked from search snippets.
  - [x] 2.2. Hacker News. Algolia API searched.
  - [x] 2.3. Similar products. Feature and pricing pages of the leading apps.
  - [x] 2.4. Open-source alternatives. gh search repos and top issues.
  - [x] 2.5. Reviews. App Store reviews; Google Play not reached.
  - [x] 2.6. This project's own feedback. n/a: new project, no issues.
- [x] 3. Synthesize. 9 needs kept.
  - [x] 3.1. Group findings into needs. research.md ## Needs
  - [x] 3.2. Count independent sources. counts in research.md
  - [x] 3.3. Mark each need. all missing (new app)
  - [x] 3.4. Keep a need with 3+ sources or one severe. 9 kept, data-loss one severe
- [x] 4. Record. research.md, backlog.md (unscored)
- [x] Done when: research.md lists needs with sources, 5 source kinds tried, each kept need in backlog.md.
- Decision: content sources: original writing first; Tatoeba (CC BY 2.0 FR) and CEFR-J (free commercial with citation) allowed via a pinned script; Wiktionary/wordfreq (CC BY-SA) only if share-alike is acceptable for the data file; Oxford 3000/EVP not used.

## 2026-11-27 mobile setup
- Read: mobile/SKILL.md 227ddf2
- [ ] 1. Setup
  - [x] 1.1. Project. create-expo-app default template (SDK 58, Expo Router, TS), commit a846827.
  - [~] 1.2. Android emulator. AVD nstack35 exists, /dev/kvm is root:kvm 0660 and this user is not in kvm; granting access via sudo was refused. Parked in needs-human.md.
  - [ ] 1.3. Drive tool. foundation T3
  - [ ] 1.4. iOS. foundation T4 (macOS CI job)
- [ ] 2. Tests. foundation T1 (Jest), T3 (Playwright, Maestro)
- [x] 3. Platform rules. Recorded for builders through the brief pointer to mobile/SKILL.md.
- [ ] 4. Stores and money. Entitlement slice later; payments parked.
- [ ] Done when: each changed native flow passes on the Android emulator from a release build and was seen to fail, the iOS CI job passed or is parked, and the web tests pass.
- Decision: API server is a separate Node 24 TypeScript app in server/ (Hono + node:sqlite, node --test) instead of Expo API routes, because it tests without Metro and needs no extra database; web export is static and served by the same server.

## 2026-11-27 content plan
- Read: content/SKILL.md 7aa1bb5
- [x] 1. Plan the content. design.md ## Content
  - [x] 1.1. Learners and levels. A0/A1/A2, three tracks
  - [x] 1.2. Units. 15 everyday, 9 work, 10 kids
  - [x] 1.3. Item types. 7 types with fields
  - [x] 1.4. Sources. original first, open data via pinned script + SOURCES.md
- [x] 2. Sources. research.md "Content sources"
- [ ] 3. Rules
  - [ ] 3.1. Content is data. learn-core slice
  - [ ] 3.2. A content test. learn-core slice
  - [ ] 3.3. The interface in the users' language. foundation T1
  - [ ] 3.4. A native reader. per content ticket
  - [x] 3.5. Children. Decision in design.md: ages 4-10, parent-owned profiles with nickname + picture only, no ads/trackers/chat.
- [ ] Done when: the content test passes, SOURCES.md lists every outside source with a commercial-use license, every UI string comes from the messages files, and the native reader's problems are fixed.
- Decision: free plan = units 1-3 of every track; the rest premium (easy to change in one config). Price and the split are business choices: parked as a non-blocking item.

## 2026-11-27 plan foundation
- Read: plan/SKILL.md e056824
- [x] 1. Learn the ground truth. Fresh Expo template; tsc fails on template example files (removed in T1).
- [x] 2. Interrogate the goal yourself
  - [x] 2.1. Open questions listed (backend, web output, names, sync model).
  - [x] 2.2. Answered from Expo docs/conventions.
  - [x] 2.3. Decisions logged (server architecture, names in plan).
- [x] 3. Write the spec. plan.md slice foundation, 7 criteria
- [x] 4. Cut tickets. T1-T4; T1 and T2 parallel
- [x] 5. Check the plan
  - [x] 5.1. Each criterion maps: 1-3 T1, 4 T2, 5-6 T3, 7 T4.
  - [x] 5.2. Fresh reader asked 15 questions; all answered in plan.md "Answers for builders".
  - [x] 5.3. Slice in plan.md with branch nstack/foundation.
- [x] Done when: every criterion has a proof, the fresh reader's questions are answered in the plan, and the slice is in plan.md.
- Decision: app name "Học Tiếng Anh", package app.hocenglish.

## 2026-11-27 build T2
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/foundation
- [x] 2. Starting state. n/a: no fast checks existed yet (template tsc errors are T1's)
- [x] 3. Dispatch. builder in worktree, parallel with T1
- [x] 4. Read the reply. done, commit 0a190d8
- [x] 5. Prove it yourself. After merge: test:server 13 pass 0 fail; typecheck:server exit 0; eslint server exit 0
- [x] 6. Record. this entry; backlog lines added
- [x] Done when: committed on nstack/foundation (merge), items ticked.
- Decision: server binds 127.0.0.1; T3 tightens CSP when serving dist/.

## 2026-11-27 build T1
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/foundation
- [x] 2. Starting state. n/a: template tsc failed; T1 is the ticket that creates the checks
- [x] 3. Dispatch. builder in worktree, parallel with T2
- [x] 4. Read the reply. done, commit 4e1426f
- [x] 5. Prove it yourself. Merged with T2 (conflicts in package.json/tsconfig resolved keeping both; typecheck now chains tsc -p server). typecheck 0, lint 0, jest 15 pass, test:server 13 pass. Planted "Planted text" in src/app/index.tsx: string test 1 failed; reverted.
- [x] 6. Record. this entry; backlog lines added
- [x] Done when: committed on nstack/foundation, items ticked.

## 2026-11-27 build T7
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/learn-core (from nstack/foundation 93d5aed, rebased onto main after foundation ships)
- [x] 2. Starting state. fast checks pass at 93d5aed
- [x] 3. Dispatch. builder in worktree (parallel with T3, T5)
- [x] 4. Read the reply. done, 00a4d79
- [x] 5. Prove it yourself. merged: typecheck 0, lint 0, jest 32 pass
- [x] 6. Record. this entry, backlog
- [x] Done when: committed on nstack/learn-core, items ticked.
- Decision: learn-core is built on top of the unshipped foundation branch to save time; it is synced with main before its PR.

## 2026-11-27 build T5
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/learn-core
- [x] 2. Starting state. fast checks pass after T7 merge
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done, d5a3820; native reader "pass with fixes", 1 fix (e09 accepted "Good-bye") plus 2 suggestions applied
- [x] 5. Prove it yourself. merged: typecheck 0, lint 0, jest 47 pass; broken fixture copied to content/everyday/a0/u2.json -> content test 1 failed, removed
- [x] 6. Record. this entry, plan note on build_sentence alternatives for T8
- [x] Done when: committed on nstack/learn-core, items ticked.

## 2026-11-27 build T9
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/learn-core
- [x] 2. Starting state. fast checks pass at 076cadf
- [x] 3. Dispatch. builder in worktree (parallel with T3, T6, T8, T10)
- [x] 4. Read the reply. done, 49c5b5e; native reader "pass with fixes", required fix (five/nine sound cue) and optional Southern variants applied
- [x] 5. Prove it yourself. merged: typecheck 0, lint 0, jest 55 pass (content test covers u2-u5)
- [x] 6. Record. this entry
- [x] Done when: committed on nstack/learn-core, items ticked.

## 2026-11-27 build T10
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/learn-core
- [x] 2. Starting state. fast checks pass at 076cadf
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done, 17969db; native reader 2 rounds: round 1 one must-fix, round 2 two must-fix (ambiguous word order, wrong colour picture), all fixed; no third pass on round-2 fixes
- [x] 5. Prove it yourself. merged (index.ts conflict, kept both sides): typecheck 0, lint 0, jest pass (count below)
- [x] 6. Record. this entry, backlog
- [x] Done when: committed on nstack/learn-core, items ticked.
- Decision: kids emoji limited to Unicode 9 for older Android; kids addressed as "con", Northern words with Southern in brackets.

## 2026-11-28 build T6
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/learn-core
- [x] 2. Starting state. fast checks pass at 076cadf
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done, bb4fa6a; Jest screen tests seen red against stubs; tracks e2e 18 passed against a served export
- [x] 5. Prove it yourself. merged: typecheck 0, lint 0, jest 78 pass. e2e runs at slice verify after sync with foundation (drive tool)
- [x] 6. Record. this entry, backlog
- [x] Done when: committed on nstack/learn-core, items ticked.

## 2026-11-28 build T8
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/learn-core
- [x] 2. Starting state. fast checks pass after T6 merge
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done, c39e1f5; completion-save removal seen failing in Jest and e2e; Maestro syntax checked, not run (no KVM)
- [x] 5. Prove it yourself. merged (conflicts in themed-text.tsx and vi.ts: kept T6's label/meta types and moved T8's small labels to meta with tabular numbers; welcome.* keys dropped): typecheck 0, lint 0, jest 128 pass
- [x] 6. Record. this entry, backlog
- [x] Done when: committed on nstack/learn-core, items ticked.
## 2026-11-27 build T3
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/foundation
- [x] 2. Starting state. fast checks pass at 93d5aed
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done, 2868f89; axe seen failing on planted low contrast, drive screens seen failing on planted 404
- [x] 5. Prove it yourself. merged: typecheck 0, lint 0, jest 15, test:server 21, test:drive 5, drive check exit 0 (4 screenshots, db deleted), e2e 3 passed; check-features exit 0
- [x] 6. Record. verify.md Drive and Features sections, backlog
- [x] Done when: committed on nstack/foundation, items ticked.
- Decision: @playwright/test pinned to 1.65.0 to match the cached browser; CI installs chromium.

## 2026-11-28 verify foundation
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. c24cb0d, git status clean
- [x] 2. Project checks. typecheck 0, lint 0 warnings, jest 15 pass, test:server 21 pass 0 skipped, test:drive 5 pass, drive check passed, e2e 3 passed
- [x] 3. Every acceptance criterion in scope has a passing check. 1-2 typecheck/lint/jest (ui-strings test); 3 e2e welcome.spec + screenshots; 4 test:server; 5 drive --help + drive check; 6 e2e a11y.spec (axe); 7 actionlint exit 0 (builder) and the PR's CI run (ship). check-features exit 0
- [x] 4. Every new check bites. UI-string test: planted literal -> 1 failed. Server: health ok:false -> 1 failed, restored. Axe (planted low contrast) and drive screens (planted 404) seen failing by T3 builder; migrator mutations by T2 builder.
- [x] 5. The real thing runs. drive check started the server with dist/, loaded /, screenshots, no console errors
- [x] 6. Every changed screen looks right. /tmp/shots-f/welcome-{390,1280}-{light,dark}.png: 1 n/a no action yet (placeholder screen replaced in learn-core); 2 spacing on 4px scale pass; 3 contrast/size pass; 4 no overflow pass; 5 n/a no states; 6 matches design.md (paper, purple ink, ô-ly grid) pass; 7 n/a no controls; 8 copy pass; 9 title stands out pass
- [x] 7. Nothing got weaker. no eslint-disable, ts-ignore, any or skip in src/server/scripts/e2e
- [x] 8. No new warnings or errors. first recorded counts
- [x] 9. Access is enforced. check-security exit 0 (no non-public features yet; headers ok, no secrets in bundle, 0 high/critical advisories)
- [x] Done when: all ticked. Not verified: iOS build (CI macOS job, runs on the PR); Android flows (no KVM, parked).

## 2026-11-28 build T11
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/review-speak (from nstack/learn-core, synced to main once foundation and learn-core ship)
- [x] 2. Starting state. fast checks pass on learn-core (jest 130)
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done, e7489a5; stub red 9/11, mutation (early answers) red
- [x] 5. Prove it yourself. merged: jest src/review 11 pass
- [x] 6. Record. this entry
- [x] Done when: committed on nstack/review-speak, items ticked.
## 2026-11-28 build learn-core design fixes
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/learn-core
- [x] 2. Starting state. fast checks pass at 33e1c64
- [x] 3. Dispatch. builder: leave-lesson link (critique: no way out of a lesson on web) and lang="en" on English content (foundation review nit)
- [x] 4. Read the reply. done f82418e; Jest red 2 failed -> green; e2e lang red 1 failed -> green
- [x] 5. Prove it yourself. merged: typecheck 0, lint 0, jest 130 pass
- [x] 6. Record. this entry; backlog: lang on the type_answer input
- [x] Done when: committed, items ticked.

## 2026-11-28 build learn-core content fixes
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/learn-core
- [x] 2. Starting state. fast checks pass
- [x] 3. Dispatch. builder with the native reader recheck findings (2 must-fix ambiguous build_sentence, 5 wording)
- [x] 4. Read the reply. done 61bbabb; fresh reader passed every changed item
- [x] 5. Prove it yourself. merged: jest 128 pass (content test)
- [x] 6. Record. this entry; minors in backlog
- [x] Done when: committed, items ticked.
## 2026-11-28 review foundation
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer at 4a5f679: fix-needed, 1 important (UI-string checker misses template literals, +, options titles), 2 nits (lang="en" on web, drive pid check on macOS)
- [x] 2. Second reviewer. n/a: no auth, payments, migrations of data, concurrency or public API (health only)
- [x] 3. Act on every finding. important + pid nit: fresh builder, merged (red 5 failed -> green 14; drive pid test red -> green); lang nit: moved to learn-core where the English content screens are (builder dispatched)
- [ ] 4. Review the fixes. fix is 101+/19- lines: new reviewer round dispatched
- [ ] Done when: the latest round has no important findings, verify passed after the last fix, and nits are fixed or in backlog.md.

## 2026-11-28 build T16
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/accounts-sync (from nstack/review-speak)
- [x] 2. Starting state. fast checks pass at fe19242
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done eea7568; deny proofs red with auth checks removed (requireUser, expiry, rate limit); migrate checks 1 and 4 run, 2 and 5 n/a, 6 revertable (tables unused)
- [x] 5. Prove it yourself. merged: test:server 46 pass 0 fail; jest 157; typecheck 0
- [x] 6. Record. this entry, backlog
- [x] Done when: committed on nstack/accounts-sync, items ticked.
- Decision: sign-in failures stored in a table (limit survives restarts); sessions 90 days; error bodies are codes the app maps to Vietnamese.

## 2026-11-28 build T17
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/accounts-sync
- [x] 2. Starting state. fast checks pass at 5d0425a
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 4c4fab0; merge tests red 7/9 vs stub; deny proofs red (owner check id-only, requireUser stubbed); migrate checks 1, 2, 4 pass, 3 and 5 n/a, 6 revert = drop table
- [x] 5. Prove it yourself. merged: test:server 60 pass 0 fail, jest 166
- [x] 6. Record. this entry, backlog
- [x] Done when: committed, items ticked.

## 2026-11-28 build T18
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/accounts-sync
- [x] 2. Starting state. fast checks pass after T17
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 2f49f51; module and screen tests red vs stubs; mutations red (401 not clearing session, field mapping, password kept, aria-describedby, focus)
- [x] 5. Prove it yourself. merged: typecheck 0, lint 0, jest 183, test:server 60
- [x] 6. Record. this entry, backlog
- [x] Done when: committed, items ticked.
- Decision: expo-secure-store config plugin not added (it adds a Face ID usage string); Android backup rules for it go to the backlog.

## 2026-11-28 build T23
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/plans (from nstack/family)
- [x] 2. Starting state. fast checks pass at 3702dcc
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done fdb8cce; 15 tests red before code; /api/plan red with requireUser removed; migration 0004 expand-only with data tests
- [x] 5. Prove it yourself. merged: test:server pass (below), typecheck 0
- [x] 6. Record. this entry
- [x] Done when: committed, items ticked.
- Decision: GET /api/plan added for any session because /api/me refuses child tokens (family); a child's plan follows its parent. Grant CLI requires an explicit --db and never creates or migrates a database.

## 2026-11-28 build T24
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/plans
- [x] 2. Starting state. fast checks pass at a3e9388
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done e1a94a9; 401/403 red with premium and plan checks removed; manifest test red on a changed title; bundle test red with a premium unit imported
- [x] 5. Prove it yourself. merged: checks below
- [x] 6. Record. this entry, backlog
- [x] Done when: committed, items ticked.
- Decision: free = first 3 units per track in teaching order (FREE_UNITS_PER_TRACK in src/content/access.ts, one rule for app, server, manifest and bundle test).
## 2026-11-28 build T20
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/family (from nstack/accounts-sync)
- [x] 2. Starting state. fast checks pass
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 8910780; deny proofs red with checks removed (ownership, auth, child scope, child 403); migration 0003 expand-only, data test on 300 users
- [x] 5. Prove it yourself. merged: test:server 85 pass, jest 192, typecheck 0
- [x] 6. Record. this entry
- [x] Done when: committed, items ticked.
- Decision: child tokens may sign themselves out; a session's scope is a union account|profile.

## 2026-11-28 build T21
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/family
- [x] 2. Starting state. fast checks pass
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 6e4710c; module 15/15 and screen 8/8 red vs stubs; summary e2e red with wordsDue mutated; critique 9/9 at 390/1280 light/dark
- [x] 5. Prove it yourself. merged: typecheck, lint, jest, test:server (below)
- [x] 6. Record. this entry, backlog
- [x] Done when: committed, items ticked.
- Decision: delete confirmation and edit inline (Alert does not work on web); child profile limits in one shared module imported by the server.

## 2026-11-28 build T22
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/family
- [x] 2. Starting state. fast checks pass at c45b9db
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 2fcc11a; e2e red with the gate removed; race test red with the stale session write; critique screenshots of child home, gate, wrong answer, profiles
- [x] 5. Prove it yourself. merged: checks below
- [x] 6. Record. this entry, plan T22b
- [x] Done when: committed, items ticked.
- Decision: each learner has its own device progress copy ("local" for the parent/guest, the profile id for a child); all session writes go through one queue.
## 2026-11-28 build T19
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/accounts-sync
- [x] 2. Starting state. fast checks pass at 9bc8447
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done dd66e89; sync Jest red vs stub; sync e2e red with PUT disabled
- [x] 5. Prove it yourself. merged: typecheck 0, lint 0, jest 192, test:server 60, e2e 25 passed
- [x] 6. Record. this entry, backlog; shared-device sign-out leak becomes ticket T19b (below)
- [x] Done when: committed, items ticked.

## 2026-11-28 build T19b
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/accounts-sync
- [x] 2. Starting state. fast checks pass at cb5b9d7
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 214af1e; 5 sync tests and 3 screen tests red vs stub
- [x] 5. Prove it yourself. merged: typecheck 0, lint 0, jest and e2e below
- [x] 6. Record. this entry, backlog
- [x] Done when: committed, items ticked.
## 2026-11-28 build T12
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/review-speak
- [x] 2. Starting state. fast checks pass at 7e4dd49
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 825a0a0; mutations red (distractors from all tracks, home counting learned words, answers not recorded); Maestro syntax only (no KVM)
- [x] 5. Prove it yourself. merged; UI-string test flagged t(cond ? 'a' : 'b') keys: checker taught that conditional branches of a t() key are keys (test red 2 failed -> green). jest 172 pass, drive check passed, e2e 21 passed
- [x] 6. Record. this entry, backlog
- [x] Done when: committed on nstack/review-speak, items ticked.
- [x] 4. Review the fixes. Round 2 (44c4291): 1 important (screenOptions, options functions, quoted keys, tabBarLabel still missed). Shared premise of both fixes (we can list where text appears) attacked: builder inverted the rule to report every lettered string in JSX outside an allowlist (cdd1a94, red 9 failed -> green 27). Round 3 (4bdbefe): 1 important (allowlisted prop names also exempted object keys, e.g. t("x", { name: "Bạn" })) + 1 nit (strings outside JSX, backlog). Fixed by the controller in 15ad710 (10+/3- lines, one finding): new test red without the fix (1 failed), green with it; small-fix exception used, no round 4.
- [x] Done when: latest round's important finding fixed under the small-fix exception, verify re-run at 15ad710 (below), nits fixed or in backlog.md.

## 2026-11-28 verify foundation (after review fixes)
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. 15ad710
- [x] 2. Project checks. typecheck 0, lint 0, jest 30 pass, test:server 21 pass, test:drive 6 pass, drive check passed, e2e 3 passed
- [x] 3. Every acceptance criterion in scope has a passing check. as before; check-features exit 0
- [x] 4. Every new check bites. checker tests red before each fix (5, 9, 1 failed), drive pid test red
- [x] 5. The real thing runs. drive check
- [x] 6. Every changed screen looks right. no screen changed since the first verify
- [x] 7. Nothing got weaker. no tests removed or loosened
- [x] 8. No new warnings or errors. lint 0 warnings
- [x] 9. Access is enforced. check-security exit 0 at c24cb0d; no route changed since
- [x] Done when: all ticked. Not verified: iOS (CI job on the PR), Android flows (no KVM, parked).

## 2026-11-28 build T13
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/review-speak
- [x] 2. Starting state. fast checks pass at 7e4dd49
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done c84da3a; expo-speech-recognition ~58.0.1 (MIT, SDK 58 line); red first for schema, scorer, recognition, speak component; Vietnamese usage strings in app config
- [x] 5. Prove it yourself. merged; UI-string test flagged reason: "declined" (state discriminant) and review e2e lacked a speak step: fixed (994a52e; checker test red 2 failed -> green). jest 224 pass, e2e 23 passed, drive check passed
- [x] 6. Record. this entry, backlog
- [x] Done when: committed on nstack/review-speak, items ticked. Native recognition not run (no KVM; iOS builds in CI).
- Decision: listening gives up after 15 s (headless browsers listen forever) and offers self-check; "nothing heard" can switch to self-check.

## 2026-11-28 build T14
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/review-speak
- [x] 2. Starting state. fast checks pass at 5f55b46
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done d6c664c; native reader "pass with fixes", 4 fixes applied (son/sun and mouth/mouse misrecognition risks, polite form, speaker voice)
- [x] 5. Prove it yourself. merged: jest pass (count below), content test covers speak items
- [x] 6. Record. this entry, backlog
- [x] Done when: committed, items ticked.

## 2026-11-28 build T15
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/review-speak
- [x] 2. Starting state. fast checks pass at 5f55b46
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 68d5a3a; session and review tests red first; shared useAnswerSaver, StepBar, e2e/learner.ts
- [x] 5. Prove it yourself. merged: typecheck 0, lint 0, jest 228, drive check passed, e2e 23 passed
- [x] 6. Record. this entry, backlog
- [x] Done when: committed, items ticked.
- Decision: no speak step in reviews without recognition (a self-mark would advance the schedule without proof).
## 2026-11-28 ship foundation
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice commits on nstack/foundation
- [x] 2. Sync. origin/main is the initial commit (65220f0), already in the branch
- [x] 3. Push. nstack/foundation
- [x] 4. Open the PR. #1 with verification table, merge danger, decisions
- [x] 5. Wait for CI. run 46088263694 at d4a607a: ubuntu checks pass, iOS simulator build pass (18m35s)
- [ ] 6. Merge
- [ ] 7. Confirm and clean up.
- [ ] Done when: the PR is merged, CI is green on the default branch, and the fast checks pass there, or the PR is parked with a reason.

## 2026-11-28 verify learn-core
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. code at f61e4f4 (later commits: sync with main touching only .nstack and removing the re-added welcome tests); head 97eedbc
- [x] 2. Project checks. typecheck 0, lint 0, jest 147 pass, test:server 21, test:drive 6, drive check passed (24 screenshots), e2e 18 passed
- [x] 3. Every acceptance criterion in scope has a passing check. 1 content test (+broken fixture red); 2 content files + reader verdicts (T5, T9, T10, recheck); 3 tracks.spec + lesson.spec reload; 4 word-card Jest (speech on/off); 5 answers Jest + lesson Jest per exercise; 6 progress-store Jest, Maestro written (not run: no KVM, parked); 7 critique below + a11y.spec axe on 6 screens light/dark. check-features exit 0
- [x] 4. Every new check bites. content test (broken fixture), progress-store (builder mutations), lesson completion save removed -> Jest and e2e red, tracks screen focus refresh removed -> red, lang test red, leave link red
- [x] 5. The real thing runs. drive check + e2e against the drive server
- [x] 6. Every changed screen looks right. /tmp/shots-lc/{home,track,track-kids,track-not-found,lesson,lesson-not-found}-{390,1280}-{light,dark}.png and /tmp/shots-lc/step-*.png: 1 primary action obvious (track rows; "Bắt đầu học"; "Tiếp tục") pass; 2 spacing on scale pass; 3 readable, Vietnamese diacritics clear pass; 4 no overflow pass; 5 not-found states have a way back, wrong-answer feedback intended pass; 6 paper/purple ink/ô-ly grid, no shadows pass; 7 keyboard focus e2e (tracks) pass; 8 copy names actions pass; 9 hierarchy pass. Removed: none needed after adding the leave link (critique fail fixed)
- [x] 7. Nothing got weaker. welcome.spec removed because the welcome screen became the track picker (spec change, logged in sync commit); axe loop moved into a11y.spec for all screens
- [x] 8. No new warnings or errors. lint 0 warnings
- [x] 9. Access is enforced. n/a: no routes, tables or auth touched (app-only, public)
- [x] Done when: all ticked. Not verified: Android Maestro lesson flow (no KVM, parked).

## 2026-11-28 verify review-speak
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. 255d7a3
- [x] 2. Project checks. typecheck 0, lint 0, jest 228, test:server 21, test:drive 6, e2e 23 passed, drive screens 28 shots exit 0
- [x] 3. Every acceptance criterion in scope has a passing check. 1 schedule.test (wrong before right); 2 review.spec (page.clock, count drops) + review Jest; 3 content test + reader verdicts (T14); 4 score.test near misses, speak-answer Jest both paths, lesson e2e fallback and real-API explain-then-fallback; 5 .maestro/review.yaml written, not run (no KVM, parked). check-features exit 0
- [x] 4. Every new check bites. schedule stub red 9/11; review mutations red (distractors, due count, answers not recorded); speak component and scorer red first; checker test red for kind/reason
- [x] 5. The real thing runs. e2e against the drive server (review after a simulated day; speak fallback)
- [x] 6. Every changed screen looks right. /tmp/shots-rs/review-*.png (empty), /tmp/t12-shots/home-{due,notdue,empty}-*, review-step{1,2,3}-*, review-feedback-*, review-result-* at 390/1280 light/dark: 1 primary action (Ôn tập ngay, Kiểm tra) pass; 2 spacing pass; 3 readable pass; 4 no overflow pass; 5 empty states with hints, disabled Kiểm tra looks intended pass; 6 matches design.md pass; 7 focus (axe + keyboard in e2e) pass; 8 copy names actions pass; 9 hierarchy pass. Speak states critiqued by T13 builder (ready, explain, listening, nothing heard, self-check, wrong)
- [x] 7. Nothing got weaker. one eslint-disable-next-line no-require-imports in src/speech/recognition.ts: lazy require of the optional native module so a missing module means no recognition instead of a crash (logged, justified)
- [x] 8. No new warnings or errors. lint 0 warnings
- [x] 9. Access is enforced. n/a: no routes, tables or auth
- [x] Done when: all ticked. Not verified: native recognition on Android/iOS devices (no KVM; iOS build only), Maestro review flow (parked).

## 2026-11-28 review review-speak
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer at 49fd51e: fix-needed. Important: review uses template words ("My name is ...") for speak and type_answer, marking correct sentences wrong. Nit: joined digits ("123") fail counting speak items.
- [x] 2. Second reviewer. n/a: no auth, payments, migrations, concurrency or public API
- [x] 3. Act on every finding. builder fixed both (89fea76): session red 9 failed, check red 1, score red 3 -> green; after merge jest 248, e2e 23 passed
- [x] 4. Review the fixes. Round 2 at ee4792f: 1 important (Maestro flows hardcode exercise counts and positions, broken by the new speak items; review flow cannot answer a speak step), 1 nit ("reviewed all" message before any review). Fixed in b7e27a2 (with learn-core synced in): flows loop over one shared answer-step subflow until the result; new Jest guard src/__tests__/maestro-flows.test.ts red 7 against old flows; home message rule whyNothingDue red 2 -> green. jest 270, e2e 24, drive check passed, check-features 0. Round 3 at 90b69ea: 1 important (double tap on Nói starts two recognisers and records the answer twice). Fixed by the controller in cd96d79 (speak-answer.tsx +19/-4, one finding): new test red (start called 2, onAnswer 2) -> green; small-fix exception used.
- [x] Done when: last important finding fixed under the small-fix exception; verify after sync with main at 3a4789a: typecheck 0, lint 0, jest 271, test:server 21, test:drive 6, drive check passed, e2e 24 passed, check-features 0, check-security 0 (after giving the content row an access level); nits in backlog.
- Lesson: Maestro flows that never run went stale twice (option positions after shuffle, exercise counts after new content). Check added: src/__tests__/maestro-flows.test.ts rejects fixed counts, fixed-length repeats and answer taps outside the shared subflow.
- [x] 6. Merge (ship foundation, continued). gh pr merge 1 --squash -> MERGED 37f40e0
- [x] 7. Confirm and clean up. main pulled; typecheck 0, lint 0, jest 30, test:server 21, test:drive 6; CI on 37f40e0: ubuntu success, iOS success; nstack/foundation deleted locally and on origin (tree identical to main)
- [x] Done when: PR #1 merged, CI green on main, fast checks pass there.

## 2026-11-28 review learn-core
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer at 1a403d7: fix-needed. Important: web shows a silent "Nghe" with no voices and hides listen text (AC4); options never shuffled (answer at index 0 in 60/114). Nit: answers keyed by exercise id vs review-speak plan premise.
- [x] 2. Second reviewer. n/a: no auth, payments, migrations, concurrency or public API in learn-core
- [x] 3. Act on every finding. Both important fixed by a builder (855bb91): speech red 4/6 -> green, e2e no-voice walkthrough red -> green, shuffle red -> green. After merge: typecheck 0, lint 0, jest 158, test:server 21, test:drive 6, drive check passed, e2e 19 passed. Nit: already handled by T11 on review-speak (the schedule reads review answers recorded under word ids, and ignores lesson answers keyed by exercise id; src/review/schedule.test.ts passes), so no change here.
- [x] 4. Review the fixes. Round 2 at a99f702: pass, no findings (mutations on shuffle and voice detection red; e2e 19 passed)
- [x] Done when: latest round has no important findings; verify passed after the fix (jest 158, e2e 19, drive check passed); nits handled.

## 2026-11-28 ship learn-core
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice commits on nstack/learn-core
- [x] 2. Sync. merged origin/main (foundation squash) with -X ours, removed the welcome tests main re-added; verify re-run (jest 158, e2e 19, drive check)
- [x] 3. Push. nstack/learn-core
- [x] 4. Open the PR. #2 with verification table, merge danger, decisions
- [x] 5. Wait for CI. run 46092263310 at 261d6dd: ubuntu pass, iOS pass
- [x] 6. Merge. squash, 67caa0f
- [x] 7. Confirm and clean up. main pulled: typecheck 0, lint 0, jest 158, test:server 21; branch and worktree deleted local and remote (tree identical). CI on main: see next entry
- [x] Done when: PR #2 merged, fast checks pass on main.

## 2026-11-28 ship review-speak
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice commits on nstack/review-speak
- [x] 2. Sync. merged origin/main (learn-core squash) -X ours; verify re-run at 3a4789a
- [x] 3. Push. nstack/review-speak
- [x] 4. Open the PR. #3
- [x] 5. Wait for CI. run 46095645949 at 789adea: ubuntu success, iOS success
- [x] 6. Merge. squash d60033a
- [x] 7. Confirm and clean up. main: typecheck 0, lint 0, jest 271, test:server 21; branch deleted local and remote
- [x] Done when: PR #3 merged, fast checks pass on main.

## 2026-11-28 verify accounts-sync
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. b69d296 code (later commits .nstack only and sync with main touching only .nstack)
- [x] 2. Project checks. typecheck 0, lint 0, jest 314, test:server 60, test:drive 6, drive check passed (32 screenshots), e2e 33 passed
- [x] 3. Every acceptance criterion in scope has a passing check. 1 accounts.test (409, 401 same body, 400 weak, 401 me, 429 rate limit); 2 progress.test + merge.test (idempotent, commutative); 3 account.spec + account Jest (errors by field, focus, input kept); 4 sync.spec (two contexts, offline notice, shared-device sign-out, offline sign-out asks); 5 migrate checks in T16/T17 logs, drive seed demo account. check-features 0
- [x] 4. Every new check bites. builders' red runs logged per ticket (T16-T19b); deny proofs seen failing with checks removed (T16, T17)
- [x] 5. The real thing runs. e2e against the drive server with real accounts and sync
- [x] 6. Every changed screen looks right. /account (sign up, sign in, errors, signed in, sign-out confirm) screenshots by T18/T19b builders at 390/1280 light/dark: 9/9; offline notice bar checked by T19 builder
- [x] 7. Nothing got weaker. no tests removed; sync.spec gained a speak case for the merged content
- [x] 8. No new warnings or errors. lint 0
- [x] 9. Access is enforced. check-security exit 0 after the offline-notice row was marked public (it is UI, not a protected resource); deny proofs listed in Features
- [x] Done when: all ticked. Not verified: Android flows (no KVM).

## 2026-11-28 build T22b (with sync of accounts-sync into family)
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/family
- [x] 2. Starting state. fast checks pass at 8305f69
- [x] 3. Dispatch. builder: merge nstack/accounts-sync, then T22b
- [x] 4. Read the reply. done b4085eb; conflicts resolved keeping both intents (review uses the active learner's progress; shared answerRight in e2e/learner.ts); T22b Jest red 4 -> green, e2e red (kids-a0-u1 left on device) -> green
- [x] 5. Prove it yourself. fast-forwarded: typecheck 0, lint 0, jest 364, test:server 85; check-features 0
- [x] 6. Record. this entry, Features rows, backlog
- [x] Done when: committed, items ticked.

## 2026-11-28 build T25 (with sync of family into plans)
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/plans
- [x] 2. Starting state. fast checks pass at 8cb2736
- [x] 3. Dispatch. builder: merge nstack/family, then T25
- [x] 4. Read the reply. done 31a4569; merge moved callers of the removed `units` export to bundledUnits; T25 drive seed test red -> green, premium Jest 9 red vs stub -> green, premium e2e red without the seed grant -> green
- [x] 5. Prove it yourself. fast-forwarded: typecheck 0, jest 379, check-features 0
- [x] 6. Record. this entry, Features rows, needs-human payments item, T25b planned
- [x] Done when: committed, items ticked.

## 2026-11-28 build T25b
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/plans
- [x] 2. Starting state. fast checks pass at c4350f8
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done c414549; fetch/copy review tests red -> green; sign-out premium copies test red -> green; also fixed premium lessons showing raw word ids (getWord searched bundled units only; ExerciseStep now takes the unit's words)
- [x] 5. Prove it yourself. fast-forwarded: jest below
- [x] 6. Record. this entry, backlog
- [x] Done when: committed, items ticked.
## 2026-11-28 review accounts-sync
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer at 2ae1aff: fix-needed. Important: parallel sign-ins bypass the rate limit (60 at once -> 59-60 x 401, 0-1 x 429); progress documents grow without limit (event loop blocked by a 17 MB merge; a real learner passes the 1 MB body cap after ~21,000 answers and sync fails silently for good)
- [x] 2. Second reviewer. focus security and failure modes, at 2ae1aff: fix-needed. Important: the same rate-limit race (right password accepted after 59 parallel wrong ones); a session the server ends (401, e.g. day 90) leaves the previous learner's device copy, which the next sign-in merges into another account
- [x] 3. Act on every finding. builder fixed all three (1250794): rate-limit concurrency test red (60 x 401) -> green; answer cut red (28 kept) -> green with a 2000-history property test against the schedule; unknown ids, failed-sync notice and expired-session leak each red -> green. Checks after: typecheck 0, lint 0, jest 322, test:server 64, test:drive 6, drive check passed, e2e 33, check-sync ok
- [x] 4. Review the fixes. round 2 at c1b383b: both reviewers (general; security and failure modes) pass, no important findings; 4 nits to backlog
- [x] Done when: round 2 has no important findings, verify passed at 1250794 (code) after the fixes, nits in backlog.md.
## 2026-11-28 build T27
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/content-a1
- [x] 2. Starting state. fast checks pass at cf389ee
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done ee04ce5; native reader "pass with fixes": 1 must-fix (missed valid word order) + 10 optional, all fixed
- [x] 5. Prove it yourself. merged: jest and typecheck below
- [x] 6. Record. this entry, backlog
- [x] Done when: committed, items ticked.

## 2026-11-28 build T28
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/content-a1
- [x] 2. Starting state. fast checks pass at cf389ee
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 19836a8; native reader "pass after fixes": 16 points, 14 fixed, 2 kept as the reader allowed (wording, friend emoji)
- [x] 5. Prove it yourself. merged: jest and typecheck below
- [x] 6. Record. this entry
- [x] Done when: committed, items ticked.

## 2026-11-28 build T26
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/content-a1
- [x] 2. Starting state. fast checks pass at cf389ee
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 50fa35b; native reader: 1 fix (missed word order), 1 nit, 2 optional, all applied
- [x] 5. Prove it yourself. merged: jest, typecheck, lint, e2e below
- [x] 6. Record. this entry
- [x] Done when: committed, items ticked.

## 2026-11-28 build T31
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/content-a2
- [x] 2. Starting state. fast checks pass at 848f1f3
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done eecc2b9; native reader "pass with fixes", 7 problems fixed
- [x] 5. Prove it yourself. merged: content tests below
- [x] 6. Record. this entry
- [x] Done when: committed, items ticked.
- Lesson: Jest component tests timed out under parallel-builder load twice (T3, T31 builders). Check: raise the Jest testTimeout for component suites (ticket below), so load does not fail a correct test.

## 2026-11-28 build T30
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/content-a2
- [x] 2. Starting state. fast checks pass at 848f1f3
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done eb04892; native reader "correct and ready", all raised items fixed (extra valid orders, accepted answers, wording)
- [x] 5. Prove it yourself. merged: content tests below
- [x] 6. Record. this entry
- [x] Done when: committed, items ticked.

## 2026-11-28 build T29
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/content-a2
- [x] 2. Starting state. fast checks pass at 848f1f3
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done fe890d5; native reader "pass with fixes": 8 must-fix (2 grammar notes, 1 missed order, 1 tile ambiguity, 4 typed variants) applied; 11 of 17 optional applied, 3 skipped (untaught words), 3 no change
- [x] 5. Prove it yourself. merged: jest and typecheck above
- [x] 6. Record. this entry; T32 planned for checks builders asked for
- [x] Done when: committed, items ticked.

## 2026-11-28 build T32
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/content-a2
- [x] 2. Starting state. fast checks pass at 42a6e09
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done bd89dd2; speak rule red 2, comma variants red 3, testTimeout 20000
- [x] 5. Prove it yourself. merged: jest below
- [x] 6. Record. this entry
- [x] Done when: committed, items ticked.

## 2026-11-28 verify content-a2 (with content-a1)
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. code at the word-order merge; head 1fa46b3 after a .nstack-only sync with main
- [x] 2. Project checks. typecheck 0, lint 0, jest 342, test:server 21, test:drive 6, drive check passed, e2e 24 passed
- [x] 3. Every acceptance criterion in scope has a passing check. content test over all 34 units (schema, word order, 2 speak, note_vi, movable-phrase orders); reader verdicts per batch (T26-T31) and a full build_sentence sweep (81 items); check-features 0
- [x] 4. Every new check bites. speak rule red 2, comma rule red 3 (T32); movable-phrase check red (flagged 9 items on existing content); broken unit file red (content-a1 verify)
- [x] 5. The real thing runs. drive check lists the new units on the track screens
- [x] 6. Every changed screen looks right. n/a: no screen code changed
- [x] 7. Nothing got weaker. Jest testTimeout raised to 20 s (T32) because component tests timed out under load twice; no assertion loosened
- [x] 8. No new warnings or errors. lint 0
- [x] 9. Access is enforced. n/a: no routes, tables or auth
- [x] Done when: all ticked. Not verified: none beyond the parked Android flows.
- Decision: content-a1 and content-a2 ship as one PR (content-a2 is stacked on content-a1; one review and one CI cycle). content-a1's review finding (missing word orders) is fixed here by the movable-phrase check.

## 2026-11-28 review content-a2 (with content-a1)
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. content-a1 reviewer at 42987b9: fix-needed (missing valid word orders in 3 items) -> fixed for all 34 units by the movable-phrase check (07c091f). content A1-A2 reviewer at c08693f: fix-needed, 1 important: the -X ours sync with main restored the branch's old speak-answer.tsx and test, undoing main's double-tap guard
- [x] 2. Second reviewer. n/a: content only
- [x] 3. Act on every finding. both files restored from origin/main (identical to main again); jest 343, e2e 24
- [x] 4. Review the fixes. small-fix exception: the fix is a restore to main's reviewed code with its test passing; no new round
- [x] Done when: no important findings open; verify passed after the fix.
- Lesson: syncing a stacked branch with a squash-merged main using `merge -X ours` silently reverts main's fixes the branch forked before. Check added: scripts/check-sync <shipped PR head>... lists files that differ from main though no own commit changed them; run it after every sync.

## 2026-11-28 ship content A1-A2
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice commits on nstack/content-a2 (content-a1 stacked under it)
- [x] 2. Sync. with main after PR #3; reverted files found and restored; scripts/check-sync ok
- [x] 3. Push. nstack/content-a2
- [x] 4. Open the PR. #4
- [x] 5. Wait for CI. run 46099287696 at 0f55923: ubuntu success, iOS success
- [x] 6. Merge. squash 94b07a6 (tree equal to the PR head)
- [x] 7. Confirm and clean up. content-a1 and content-a2 branches and worktrees deleted; main checks run with the next sync
- [x] Done when: PR #4 merged.
- Lesson (sync procedure): sync a stacked branch by merging the shipped PR's head commit (real ancestry, real conflicts), then `git merge -s ours origin/main` after checking the squash tree equals that head; then run scripts/check-sync <shipped heads>. Never `-X ours`.

## 2026-11-28 verify family
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. de144df
- [x] 2. Project checks. typecheck 0, lint 0, jest 446, test:server 89, test:drive 6, drive check passed (36 screenshots), e2e 44 passed
- [x] 3. Every acceptance criterion in scope has a passing check. 1 profiles.test create/rename/delete/limits/404/401; 2 child token tests (own progress, 404 sibling/owner, 403 account endpoints); 3 profiles.spec (summary, add/rename/delete with confirm, errors); 4 child-mode.spec (switch, child learns, gate, separate progress) + combined expired-session test; 5 child form has only nickname and picture (server stores only those: "stores only the nickname and picture, whatever else is sent"); no new third-party dependencies. check-features 0
- [x] 4. Every new check bites. T20 deny proofs red with checks removed; T21 stubs red; T22 gate removed -> e2e red; race test red; T22b red; combined device-owner test red with parent-only clearing
- [x] 5. The real thing runs. e2e against the drive server with the seeded parent and child
- [x] 6. Every changed screen looks right. /profiles (list, edit, delete confirm, errors), child home, parent gate and its wrong answer at 390/1280 light/dark (T21, T22 builders' critiques, 9/9)
- [x] 7. Nothing got weaker. one fixture id changed to a real content id (server now drops unknown ids)
- [x] 8. No new warnings or errors. lint 0
- [x] 9. Access is enforced. check-security exit 0, 8 deny proofs
- [x] Done when: all ticked. Not verified: Android (no KVM).
- Note: scripts/check-sync flags files changed inside an earlier merge commit (46b5ca6) as reverted; they equal family's own tip. Known limit of the script (it counts non-merge commits only).

## 2026-11-28 review family
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer at 043bf20: fix-needed, 1 important: a deleted child's device copy survives sign-out (sign-out clears only listed profiles and removes the owner mark, so the next account's claim does not clear it)
- [x] 2. Second reviewer. focus security and failure modes, at 043bf20: fix-needed, the same important finding; nits: owner profile accepts a name/picture by PATCH; nicknames accept invisible and control characters; T20 unticked in plan (fixed)
- [x] 3. Act on every finding. builder fixed all (da25f8e): sign-out clearAll red -> green; delete clears the child's copy red -> green; owner PATCH 400 red -> green; nickname control/bidi rule red -> green (shared readNickname). Synced with main (PR #5 head; -s ours main; check-sync ok after counting work-branch merges). jest 451, test:server 92, drive check passed, e2e 44, check-features 0
- [x] 4. Review the fixes. round 2 at 26ded27: both reviewers pass (general: no findings; security: 1 nit to backlog)
- [x] Done when: round 2 clean, verify passed after the fixes (jest 451, server 92, e2e 44), nit in backlog.

## 2026-11-28 verify plans
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. head after check-sync commit
- [x] 2. Project checks. typecheck 0, lint 0, jest 471, test:server 116, test:drive 6, drive check passed (40 screenshots), e2e 51 passed
- [x] 3. Every acceptance criterion in scope has a passing check. 1 entitlements.test (free -> premium -> free by clock; child follows parent; grant idempotent); 2 units.test (401, 403 free, 403 free child, 200 premium and child, free units public); 3 bundle.spec (no premium exercise id in dist) + manifest.test; 4 premium.spec + premium Jest (locks, /premium, premium lesson offline after first open, premium words in review); 5 /premium behind the parent gate (premium.spec) and the payments item in needs-human.md. check-features 0
- [x] 4. Every new check bites. T23 15 red before code, /api/plan red without requireUser; T24 401/403 red with checks removed, manifest red on a changed title, bundle red with a premium unit imported; T25 seed/premium tests red; T25b review and sign-out tests red
- [x] 5. The real thing runs. e2e with the seeded Premium demo account against the drive server
- [x] 6. Every changed screen looks right. /track with locks and /premium at 390 light and 1280 dark (T25 builder); premium tag drawn with Views, not emoji
- [x] 7. Nothing got weaker. getWord removed (callers pass the unit's words); no tests removed
- [x] 8. No new warnings or errors. lint 0
- [x] 9. Access is enforced. check-security exit 0, 12 deny proofs (after correcting three proof names in verify.md)
- [x] Done when: all ticked. Not verified: Android (no KVM); real store and card payments (parked).
- Lesson: check-sync missed intentional conflict resolutions made while merging a shipped PR head; it now counts files a sync merge changed against both parents, and still reports the original -X ours revert (checked at 1fa46b3).

## 2026-11-28 review plans
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer at 31f4680: fix-needed. Important: /profiles words due counts bundled units only (regression: parent sees 0 while the child's home shows 10). Nit: "next lesson" button leads to the paywall without saying Premium.
- [x] 2. Second reviewer. focus security and failure modes, at 31f4680: fix-needed. Important: review uses a kept premium copy without asking the server, so words keep coming after Premium ends. Nits: choose_meaning prompt only searched in the unit's words (latent); grant --ref "" and unmigrated db crash; callApi has no timeout (review waits on a stalled fetch).
- [x] 3. Act on every finding. builder fixed all six (2c7d6f5), each red then green (review drops an ended Premium's copy online; /profiles due count matches home; next-unit Premium wording; choose_meaning check narrowed; grant refuses empty ref and unmigrated db; 10 s callApi timeout). After merge: jest 475, test:server 117, drive check passed, e2e 52, check-sync ok
- [x] 4. Review the fixes. round 2 at 1b59129: both pass (general: 1 nit; security: 2 nits), all to backlog
- [x] Done when: round 2 clean; verify after the fixes (jest 475, server 117, e2e 52, drive check); nits in backlog.

## 2026-11-28 improve
- Read: improve/SKILL.md c8daf07
- [x] 1. Gather evidence
  - [x] 1.1. Broken things. main fast checks pass at 7aae365; CI on main green for PRs #5 and #6 (PR #7 merge run pending)
  - [x] 1.2. Known problems. gh issue list: none; needs-human: KVM retried (still blocked), payments and pricing open; backlog 59 lines
  - [x] 1.3. Gaps against the goal. all "Done when" items have passing checks except running on Android (parked: no KVM)
  - [x] 1.4. Outside demand. research.md is from 2026-11-27 (fresh); remaining needs: daily habit/streak (#8), pronunciation drills (#5); #1 needs payments (parked)
  - [x] 1.5. Risk. npm audit --omit=dev: 20 moderate, 0 high/critical; review nits on auth (sign-up limit, fixed session life)
  - [x] 1.6. User experience. drive screens on main (40 shots, /tmp/shots-main); home has no next step; Expo icon/splash still shipped
  - [x] 1.7. Code health. small duplications only (ActionButton)
- [x] 2. Score. 32 candidates in backlog.md, sorted by scripts/score; done items removed; 5 rejected with reasons
- [x] 3. Decide. bar 8: slice hardening planned (scores 12, 10, 10, 10, 9, 9, 9); habit, polish and pronunciation queued as later slices
- [x] Done when: every source checked, candidates scored or rejected, slice planned.

## 2026-11-28 ship accounts-sync
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice commits on nstack/accounts-sync
- [x] 2. Sync. merged PR #4's head (real ancestry), then `merge -s ours origin/main`; check-sync ok; verify re-run (jest 394, e2e 33, drive check)
- [x] 3. Push. nstack/accounts-sync
- [x] 4. Open the PR. #5
- [x] 5. Wait for CI. run at 3e43e0e: ubuntu success, iOS success
- [x] 6. Merge. squash 4fe57cb (tree equal to the PR head)
- [x] 7. Confirm and clean up. main: typecheck 0, lint 0, jest 394, test:server 64; branch deleted; CI on main success
- [x] Done when: PR #5 merged, CI green on main.

## 2026-11-28 ship family
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice commits on nstack/family
- [x] 2. Sync. PR #5 head merged, `-s ours` main; check-sync ok (after teaching it about work-branch merges)
- [x] 3. Push. nstack/family
- [x] 4. Open the PR. #6
- [x] 5. Wait for CI. run at f1c28fa: ubuntu success, iOS success
- [x] 6. Merge. squash beaa4ca (tree equal to the PR head)
- [x] 7. Confirm and clean up. main: typecheck 0, jest 451, test:server 92; branch deleted
- [x] Done when: PR #6 merged.

## 2026-11-28 ship plans
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice commits on nstack/plans
- [x] 2. Sync. PR #6 head merged, `-s ours` main; check-sync ok (counts resolutions that differ from both parents; still reports the old -X ours revert)
- [x] 3. Push. nstack/plans
- [x] 4. Open the PR. #7
- [x] 5. Wait for CI. run at 471f1af: ubuntu success, iOS success
- [x] 6. Merge. squash 7aae365 (tree equal to the PR head)
- [x] 7. Confirm and clean up. main: typecheck 0, lint 0, jest 475, test:server 117, test:drive 6; branch deleted
- [x] Done when: PR #7 merged, fast checks pass on main.

## 2026-11-28 build T33
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/hardening
- [x] 2. Starting state. fast checks pass at 32f107b
- [x] 3. Dispatch. builder in worktree (parallel with T34-T37)
- [x] 4. Read the reply. done f96615d; 3 sliding tests red first; mutation (renew every use) red
- [x] 5. Prove it yourself. merged: test:server pass (below)
- [x] 6. Record. this entry
- [x] Done when: committed, items ticked.

## 2026-11-28 build T37
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/hardening
- [x] 2. Starting state. fast checks pass at 32f107b
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 3f7dae9; 3 lesson nav tests and 1 review test red first; maestro guard test for the back step red; check-syntax 0
- [x] 5. Prove it yourself. merged; then the track link changed from replace to dismissTo (back from the track went to a second copy of it): test red (1 failed) -> green, lesson-player 12 pass
- [x] 6. Record. this entry
- [x] Done when: committed, items ticked.

## 2026-11-28 build T34
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/hardening
- [x] 2. Starting state. fast checks pass at 32f107b
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done d61df9f; concurrent sign-up tests red (19 x 409, 20 x 201) -> green; migration 0005 run twice on a seeded copy: no-op second time, data kept
- [x] 5. Prove it yourself. merged; per-address default raised to 30 and tests read the constant; test:server 128 pass
- [x] 6. Record. this entry, backlog
- [x] Done when: committed, items ticked.
- Decision: per-address sign-up limit 30 per 15 min (mobile CGNAT in Vietnam puts many people behind one address); per email 5. Socket peer is the address until a TRUST_PROXY setting exists.

## 2026-11-28 build T36
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/hardening
- [x] 2. Starting state. fast checks pass at 32f107b
- [x] 3. Dispatch. builder in worktree
- [x] 4. Read the reply. done 365d0f8; brand tests red 3/3 (Expo artwork present) -> green; render is byte-identical twice
- [x] 5. Prove it yourself. merged; looked at /tmp/t36-preview/icons-192.png and splash-dark.png: white "a" on the purple ô-ly grid, legible at 48 px, round/adaptive/monochrome variants correct
- [x] 6. Record. this entry
- [x] Done when: committed, items ticked.

## 2026-11-28 build T35
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/hardening
- [x] 2. Starting state. fast checks passed at 32f107b (previous session)
- [x] 3. Dispatch. builder in worktree agent-aae984b5 (previous session; it committed cd7fdaa, 7b91e7a, eec5774 before that session ended)
- [x] 4. Read the reply. no reply survived the session end; read the three commits instead: native-config test, no-backup plugin, android-build x86_64 with --all-abis and --dry-run, 5 unused deps removed
- [x] 5. Prove it yourself. merged at 1c001ac: npm ci 0, typecheck 0, lint 0, jest 486 pass (native-config included), test:server pass, test:drive pass; `drive android-build` exit 0 in 579 s (was 1371 s for 4 ABIs); APK installs and the lesson Maestro flow passes on emulator-5554
- [x] 6. Record. this entry; plan ticked
- [x] Done when: committed on nstack/hardening, items ticked.

## 2026-11-28 research design bar: leading language-learning apps
- Read: research/SKILL.md efb9ece
- [x] 1. Frame the search. English for Vietnamese beginners; focus on visual design bar and audio quality; existing features listed in research.md
- [x] 2. Gather
  - [x] 2.1. Communities. Reddit only via search summaries (fetch refused), not used as evidence
  - [x] 2.2. Hacker News. 12 algolia queries, 6 comments kept
  - [x] 2.3. Similar products. Duolingo, Busuu, Drops, Lingokids, Memrise, ELSA pages; design press and awards (ADA 2023/2025, Play Best of 2018)
  - [x] 2.4. n/a: open-source alternatives were covered in the 2026-11-27 round; this round is about look and audio, which they do not lead on
  - [x] 2.5. Reviews. App Store and Trustpilot via search results
  - [x] 2.6. n/a: the project has no public feedback
  - [x] 2.7. Walk through the leading products. Duolingo onboarding + first lesson without account; Busuu to its sign-up wall; Drops, Lingokids, Memrise, ELSA public pages only (app-store links); Babbel skipped: robots.txt blocks AI agents. Shots in .nstack/research/shots/ (gitignored)
- [x] 3. Synthesize
  - [x] 3.1. needs 11-15 (natural audio, slow replay, drawn pictures, colour per category, joyful feedback)
  - [x] 3.2. 3-6 independent sources each
  - [x] 3.3. all missing or weak
  - [x] 3.4. all kept (3+ sources)
- [x] 4. Record. research.md rewritten 2026-11-28 with ## Design bar; 5 candidates appended to backlog.md
- [x] Done when: needs with sources, 5 kinds tried, walkthroughs of 6 products (2 with flows; the rest stop at store links or sign-up), kept needs in backlog.

## 2026-11-28 plan voices and colour slices
- Read: plan/SKILL.md e056824
- [x] 1. Learn the ground truth. src/lesson/speech.ts (expo-speech only), listen-button/word-card/exercise-step call sites, src/content/manifest.ts bundles free units only, e2e/bundle.spec.ts guards premium ids; spike in /tmp/kspike: kokoro-js 1.2.1 renders 2.3-2.6 s clips at 8-18 s each on CPU (q8), needs --onnxruntime-node-install-cuda=skip
- [x] 2. Interrogate the goal yourself
  - [x] 2.1. questions: where premium audio lives, how keys avoid leaking premium text, which voices, how CI checks without the model, Python vs Node
  - [x] 2.2. answered from code: bundle test, manifest pattern, system ffmpeg; no pip on the machine -> Node
  - [x] 2.3. Decisions in plan.md (bundle all audio keyed by hash; kokoro-js; devDependencies only)
- [x] 3. Write the spec. voices slice, criteria 1-5
- [x] 4. Cut tickets. T38 (generation + checks, riskiest), T39 (playback, Needs T38)
- [x] 5. Check the plan
  - [x] 5.1. criteria 1-3,5 -> T38 proof; 4 -> T39 proof
  - [x] 5.2. fresh Plan agent asked 12 questions; all answered in plan.md
  - [x] 5.3. voices slice written; colour slice waits for the design-bar research (planned in a later plan step)
- [x] Done when: voices criteria have proofs, questions answered, slice in plan.md.
- Decision: generated audio is bundled for every unit (~12 MB), keyed by FNV-1a hash of the text, so premium units play offline and the bundle holds no premium text.

## 2026-11-28 build T38
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/voices from origin/main 7aae365
- [x] 2. Starting state. main fast checks passed after PR #7 merge (ship plans entry: typecheck 0, lint 0, jest 475, test:server 117, test:drive 6)
- [x] 3. Dispatch. builder in worktree, Parallel: 2
- [x] 4. Read the reply. done 3e1c9a4: 575 MP3s (12 MB) in 747 s with 4 workers, second run renders 0; check --sample 1: 554 match, 21 excepted, 0 mismatch; Kokoro at speed 1 + ffmpeg rubberband to 0.85 (Kokoro below 1 adds a vowel before isolated words); spoken-form tweaks stored per entry; comparison widened (digits, $, homophones, listed names): accepted. 12 exceptions misheard by whisper-small too and 3 phrase exceptions break criterion 3 -> sent back to the builder: re-render with the other voice, re-check with larger models
- [ ] 5. Prove it yourself.
- [ ] 6. Record.
- [ ] Done when: the ticket is committed on the slice's branch with items 1-6 ticked in its log entry, or is parked in `plan.md`.

## 2026-11-28 design direction: owner's taste
- Read: design/SKILL.md 766d97f
- [x] 1. Direction
  - [x] 1.1. Subject. kept; Bar added from research.md (Duolingo, Drops, Lingokids); owner's taste overrides
  - [x] 1.2. Tokens. brand ink + lotus/ocean/mango tracks with deep and tint, success/danger, neutrals, dark values; white only on -deep (contrast 5.14-10.84 checked with a script); lip depth, Fluent 3D pictures, Lucide icons, feedback, celebration, sounds
  - [x] 1.3. Generic check. 6 rejections/decisions in design.md; Decision: the 2026-11-27 paper/no-shadow direction is replaced at the owner's request
- [ ] 2. Build rules (colour slice T40-T46)
- [ ] 3. Critique (per screen, in the colour slice's verify)
  - [ ] 3.1. The main content and the primary action are obvious within three seconds.
  - [ ] 3.2. Spacing follows the scale and edges line up; nothing is crowded or floating.
  - [ ] 3.3. Text is readable: contrast, size, line length.
  - [ ] 3.4. Nothing overflows, is cut off, or overlaps.
  - [ ] 3.5. Empty, error, loading and disabled states look intended, and every destructive actio...
  - [ ] 3.6. It matches `design.md`, and nothing from the defaults list crept in.
  - [ ] 3.7. Tabbing through the screen shows a visible focus on every control, in a sensible order.
  - [ ] 3.8. Copy names actions; there is no placeholder text.
  - [ ] 3.9. Squint at it: the title, the headings and the primary action still stand out, and ev...
- [ ] Done when: `design.md` exists, every changed screen has all nine lines passing at both widths, and the axe scan passes.

## 2026-11-28 plan colour slice (continues "plan voices and colour slices")
- Read: plan/SKILL.md e056824
- [x] 1. Learn the ground truth. theme.ts tokens, 326 words / 92 with emoji pictures (kids only), avatars stored as emoji (server-checked), MaxContentWidth 480, answer sheet testIDs used by Maestro
- [x] 2. Interrogate the goal yourself
  - [x] 2.1. questions: avatars, slow replay speed, dark tints, token enforcement, abstract words, pinning
  - [x] 2.2. answered from code (child-profile.ts, server/profiles.ts, answer-step.yaml)
  - [x] 2.3. Decisions in plan.md (Lucide + Fluent 3D PNG; avatars stay emoji keys)
- [x] 3. Write the spec. colour criteria 1-8
- [x] 4. Cut tickets. T40, T41 groundwork in parallel; T42-T44 by screen; T45-T46 after voices
- [x] 5. Check the plan
  - [x] 5.1. 1-2 T40; 3 T41; 4 T42; 5 T43+T45; 6 T46; 7 T44; 8 every screen ticket + slice verify
  - [x] 5.2. fresh Plan agent: 12 questions, all answered in plan.md
  - [x] 5.3. colour slice in plan.md
- [x] Done when: criteria have proofs, questions answered, slice in plan.md.

## 2026-11-28 build T40
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/colour from origin/main 7aae365
- [x] 2. Starting state. main fast checks pass (ship plans entry)
- [x] 3. Dispatch. builder in worktree, Parallel: 3
- [x] 4. Read the reply. done 0ea57b2: tokens (brand, tracks base/deep/tint/text/fill/lip, dark), theme.test pairings, Tactile primitive with lip and states, hex scan; theme and Tactile tests red first. Decisions: white text only on fills >= 4.5:1 (track fills use -deep over a darker lip); control borders use muted for 3:1; MaxContentWidth {narrow 480, wide 640}
- [x] 5. Prove it yourself. merged into nstack/colour (worktree ../nstack-english-colour): ci 0, typecheck 0, lint 0, jest 494, test:server pass, test:drive pass; drive screens 40 shots, but 7 were blank white -> race under load (networkidle before first paint): drive screens now waits for rendered text and reports a blank screen (1b36d41); rerun 40 shots, none blank
- [x] 6. Record. this entry; backlog: picture sizes as tokens
- [x] Done when: merged on nstack/colour, items ticked.
## 2026-11-28 build T41
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/colour from origin/main 7aae365
- [x] 2. Starting state. main fast checks pass (ship plans entry)
- [x] 3. Dispatch. builder in worktree, Parallel: 3
- [x] 4. Read the reply. done 9c157f7: scripts/pictures.ts (fluentui-emoji 1ffb34c7, 155 PNGs 4.2 MB), Picture component, picture-or-abstract enforced in parseUnit, avatars mapped from emoji keys, emoji scan; red first on missing picture and bad slug; pictures run twice identical
- [x] 5. Prove it yourself. merged at 1b36d41: ci 0, typecheck 0, lint 0, jest 507, test:server pass. Native reader (fresh agent): problems in 10 words (nurse/doctor confusion, engineer, hungry, sad, friend x2, face, lunch, kitchen, summer, it's o'clock) -> fixer builder dispatched on nstack/colour
- [x] 6. Record. fixer b7abdf0 merged: 10 words fixed (nurse abstract, doctor health_worker, engineer technologist, sad frowning_face, face neutral_face, lunch cooked_rice, it's o'clock seven_oclock; hungry/kitchen/summer/friend(s) abstract: people_holding_hands is not in the pinned set); content+pictures+emoji tests 109 pass; new pictures viewed (/tmp/newpics.png) and fit. Backlog: breakfast uses `cooking` (same as old kitchen)
- [x] Done when: merged on nstack/colour, items ticked.

## 2026-11-28 verify hardening
- Read: verify/SKILL.md adc6a8a
- [x] 1. Clean tree. 0a81f05 (later commits only .nstack/)
- [x] 2. Project checks. typecheck 0, lint 0 warnings, jest 486 pass, test:server pass, test:drive pass, e2e 52 passed (1.2 m), drive check passed, android-build 579 s, Maestro lesson + review pass on emulator-5554
- [x] 3. Every acceptance criterion in scope has a passing check. 1 sliding expiry: server tests; 2 sign-up limits: server tests (concurrent); 3 artwork: brand Jest test + launcher screenshot; 4 replace on results: Jest + Maestro lesson back step; 5 native config: native-config Jest + build; check-features ok
- [x] 4. Every new check bites. T33/T34/T36/T37 seen red by their builders (build entries); T35: allowBackup flipped -> 1 failed, restored -> 4 pass, tree clean
- [x] 5. The real thing runs. APK installed and both Maestro flows completed on the emulator; drive check served the web app
- [x] 6. Every changed screen looks right. /tmp/launcher.png: own "a" ô-ly icon on purple, label "Học Tiếng A..." (1-9 pass: an icon only, no layout); favicon/splash seen in T36 previews; result-screen navigation unchanged visually
- [x] 7. Nothing got weaker. one test renamed and strengthened ("a session expires after 90 days" -> "an unused session works until 90 days and answers 401 from then on": spec change T33); no skips, ignores or disables added
- [x] 8. No new warnings or errors. lint 0, e2e no console errors (drive screens exit 0)
- [x] 9. Access is enforced. check-security exit 0 (12 deny proofs, no secrets in bundle, headers ok, 0 high/critical)
- [x] Done when: all ticked; Not verified: none.

| Claim | Command | Result |
|---|---|---|
| Android flows run | npm run drive -- android-test (lesson; review alone) | lesson Passed 9m06s; review completed, exit 0 |
| build faster | npm run drive -- android-build | 579 s (was 1371 s) |
| backup rule bites | allowBackup 'true' in plugin, jest native-config | 1 failed -> restored 4 pass |
| security | check-security . <drive url> | 4 ok, exit 0 |
| screens | /tmp/launcher.png | own icon on the launcher |

## 2026-11-28 review hardening
- Read: review/SKILL.md c151f88
- [x] 1. Dispatch. reviewer in worktree at 837c791
- [x] 2. Second reviewer. auth changes (T33, T34): second reviewer, Focus: security and failure modes, in parallel
- [x] 3. Act on every finding. reviewer 1: pass, nits: verify.md server/drive rows stale (fixed now: test:server 128), per-address 30 vs 5 (logged decision, kept). reviewer 2: important: merged release manifest has USE_BIOMETRIC/USE_FINGERPRINT (androidx.biometric via expo-secure-store) and the introspect test cannot see library manifests -> fixer builder; nit: no test proves counting before scrypt -> same fixer. Fixer aa0fff4/a59a340 merged (6e6333b): new `drive android-permissions` check run by android-build (red on the old manifest: USE_BIOMETRIC, USE_FINGERPRINT), app.json blocks both, APK permissions INTERNET, RECORD_AUDIO and the app's own receiver permission; hash-count test red with scrypt moved first; typecheck 0, lint 0, jest 486, test:server 129, test:drive pass
- [x] 4. Review the fixes. round 2 at 6e6333b: pass, no findings (mutations: count after hash, renewal off, renew always: all red); lesson flow on the fixed APK exit 0
- [x] Done when: the latest round has no important findings, `verify` passed after the last fix, and nits are fixed or in `backlog.md`.
## 2026-11-28 build T42
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/colour at 1b36d41
- [x] 2. Starting state. fast checks pass at 1b36d41 (jest 507)
- [x] 3. Dispatch. builder in worktree, Parallel: 6
- [x] 4. Read the reply. done 94e2145: lucide + react-native-svg, track cards in track fills with pictures and progress, track header band, unit tiles with first-pictured-word tile and Lucide lock; critique 9 lines pass (line 5 weak on /track/nope -> T44 not-found)
- [x] 5. Prove it yourself. merged into nstack/colour; after T43/T44 merges (package conflicts resolved to expo's pinned react-native-svg 15.16.0; IconTile, sources and track screen conflicts kept both sides): typecheck 0, lint 0, jest 535, test:drive pass, e2e 55 passed, drive screens 44 shots exit 0; looked at /tmp/colA.png (home, track, kids dark, lesson intro): colours per track, pictures, lips; food unit shows a droplet (first pictured word)
- [x] 6. Record. backlog: unit-level picture field; hover tint equals the Premium tag in dark
- [x] Done when: merged on nstack/colour, items ticked.
## 2026-11-28 build T43
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/colour at 1b36d41
- [x] 2. Starting state. fast checks pass at 1b36d41 (jest 507)
- [x] 3. Dispatch. builder in worktree, Parallel: 6
- [x] 4. Read the reply. done de0ed67: LessonHue context, word card with picture on tinted ô-ly grid, picture choices, progress bar (progressbar role), success/danger sheet with icon, bounce; RN Animated (reanimated 4 does not load under jest-expo); Jest red first, the e2e sheet test written after the code
- [x] 5. Prove it yourself. merged (see T42 line); looked at /tmp/colB.png (word, choices, right sheet, wrong sheet dark): all as design.md. Option "bố" has no picture next to pictured options (backlog). Maestro lesson flow: runs with the colour slice's android-build before verify (react-native-svg is native)
- [x] 6. Record. backlog: mixed pictured/unpictured options; faded answered options
- [x] Done when: merged on nstack/colour, items ticked.
## 2026-11-28 build T44
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/colour at 1b36d41
- [x] 2. Starting state. fast checks pass at 1b36d41 (jest 507)
- [x] 3. Dispatch. builder in worktree, Parallel: 6
- [x] 4. Read the reply. done cf32afc (branch nstack/colour-t44): empty-state, notice, not-found (+not-found route), IconHeading, illustrations from shipped pictures; account/profiles/premium/review/gate/offline restyled; critique 9 lines pass on each, keyboard focus seen
- [x] 5. Prove it yourself. merged with conflict resolution (see T42 line); e2e 55 passed incl. a11y on the new not-found
- [x] 6. Record. backlog: neutral Tactile invisible on white surfaces; track not-found shows two back links
- [x] Done when: merged on nstack/colour, items ticked.

## 2026-11-28 ship hardening
- Read: ship/SKILL.md b51cd2a
- [x] 1. Commit. slice commits on nstack/hardening
- [x] 2. Sync. origin/main has nothing new (7aae365 is the base)
- [x] 3. Push. nstack/hardening
- [x] 4. Open the PR. #8
- [x] 5. Wait for CI. run 46119389037: lint/typecheck/tests/e2e pass 3m18s, iOS simulator build pass 23m9s
- [x] 6. Merge. squash 8951498
- [x] 7. Confirm and clean up. main code: typecheck 0, lint 0, jest 486, test:server pass, test:drive pass; CI on 8951498 in progress (checked at the next ship); branches nstack/hardening (local, remote), hardening-review-fixes, colour-t44 and finished agent worktrees deleted; state commits made after the push moved to nstack/voices
- [x] Done when: the PR is merged, CI is green on the default branch, and the fast checks pass there, or the PR is parked with a reason.
## 2026-11-28 build T47
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/colour at c4b94f1
- [x] 2. Starting state. jest 535, e2e 55 at c4b94f1
- [x] 3. Dispatch. builder in worktree, Parallel: 2
- [x] 4. Read the reply. done 7168035: unit-level `picture` required (8 new slugs), options pictured all-or-none, neutral Tactile 1 px line outline, track not-found one way back; red first on each
- [x] 5. Prove it yourself. ff-merged into nstack/colour: typecheck 0, lint 0, jest 540. Unit pictures read by the controller (34 titles vs slugs): all fit (Kế hoạch = beach_with_umbrella, loosest, the unit plans a holiday)
- [x] 6. Record. Decision: a premium unit cached on a device before the picture fields fails to parse until fetched again; accepted because no build has been released (out of scope: publishing)
- [x] Done when: merged on nstack/colour, items ticked.
## 2026-11-28 build T39
- Read: build/SKILL.md a069840
- [x] 1. Branch. nstack/voices, builder based on T38 3e1c9a4
- [x] 2. Starting state. T38 builder: typecheck 0, lint 0, jest 508, test:server 117, test:drive 6 at 3e1c9a4
- [x] 3. Dispatch. builder in worktree, Parallel: 2
- [x] 4. Read the reply. (run 2, before the OOM kill) done d4e3c75/9c62953/5c2887b, merged into voices cd6e145, then 5eb5d3e (Android audio-settings permission)
- [x] 5. Prove it yourself. run 3 at 5eb5d3e: typecheck 0, lint 0, jest 539, test:server 0, test:drive 0, e2e 52 pass incl. "Nghe plays the recordings ... not the device voice", drive check pass; Android flow: see verify voices
- [x] 6. Record. Run 2 was killed by out-of-memory during parallel Android builds; nothing lost (all committed except the T38 rework, saved as WIP b7fcd7a on nstack/t38-rework)
- [x] Done when: merged on nstack/voices (cd6e145), items ticked.
- colour sync 2026-11-28: origin/main (hardening #8) merged into nstack/colour (import conflict in lesson-player.test kept both); typecheck 0, lint 0, jest 551, test:server pass, test:drive pass; android-build 8m38s with permissions INTERNET, RECORD_AUDIO, own receiver; Maestro lesson flow passes with the colour APK; native screenshots /tmp/emu-pair.png (home, kids track) match the web design. (Before the sync the flow failed at "back does not reopen the result": the branch lacked T37.)

## 2026-11-28 orient run 3
- check-env ok; voices fast checks pass (jest 539); e2e 52; drive check pass; check-features 0; check-security failed on 3 high advisories (sharp 0.34 via @huggingface/transformers, devDependency of the audio tools) -> overrides sharp ^0.35.6, `npm run audio -- check --sample 0.02` still runs, audit 0 high (commit on voices)
- Worktrees: agent-a139 (T47, on colour) and agent-a7be (T39, on voices) removed; agent-ae81 held the uncommitted T38 rework -> WIP commit b7fcd7a, branch nstack/t38-rework
## 2026-11-28 build T38-rework
- Read: build/SKILL.md 5dda6a0
- [x] 1. Branch. nstack/t38-rework (worktree agent-ae81) from T38 3e1c9a4 + WIP b7fcd7a; merges into nstack/voices
- [x] 2. Starting state. voices fast checks pass (orient run 3)
- [x] 3. Dispatch. builder in the existing worktree; Android build of voices runs alongside (one Android build at a time)
- [x] 4. n/a: abandoned by owner decision 2026-11-28 (run 5): rubberband approach dropped
- [x] 5. n/a: abandoned (run 5)
- [x] 6. n/a: abandoned (run 5); WIP b7fcd7a deleted with its branch
- [x] Done when (n/a, abandoned): the ticket is committed on the slice's branch with items 1-6 ticked in its log entry, or is parked in `plan.md`.
- Interrupted 2026-11-28: the VM restarted (run 3 killed mid Android build); resumed below in run 4.

## 2026-11-28 orient run 4
- Machine now 16 CPUs, 62 GB (Android build limit 3). Branches: nstack/voices 45c0cc2 (here), nstack/colour 030eada (worktree nstack-english-colour), nstack/t38-rework b7fcd7a + uncommitted scripts/t38-pick.mts (temporary picker, nstack's). No open PRs.
- Decision: T45/T46 start now on nstack/colour-audio (colour + voices merged, conflicts resolved once) instead of waiting for voices to reach main; the same merge is needed at the colour sync anyway. Reversible: drop the branch.
## 2026-11-28 build T38-rework (run 4)
- Read: build/SKILL.md db7dbe0
- [x] 1. Branch. nstack/t38-rework (worktree .claude/worktrees/agent-ae81dba73be527add) at b7fcd7a; merges into nstack/voices
- [x] 2. Starting state. voices fast checks passed in run 3 orient at 45c0cc2's code (only .nstack changed since)
- [x] 3. Dispatch. builder in the existing worktree (resume from the WIP), Parallel: 3 (with the colour-audio merge builder; voices Android build alongside)
- [x] 4. n/a: abandoned by owner decision 2026-11-28 (run 5): rubberband approach dropped
- [x] 5. n/a: abandoned (run 5)
- [x] 6. n/a: abandoned (run 5); WIP b7fcd7a deleted with its branch
- [x] Done when (n/a, abandoned): the ticket is committed on the slice's branch with items 1-6 ticked in its log entry, or is parked in `plan.md`.
- colour-audio 2026-11-28: builder merges nstack/voices into nstack/colour-audio (worktree ~/workspace/nstack-english-colour-audio), resolves conflicts, runs fast checks + e2e + drive check.
## 2026-11-28 plan habit
- Read: plan/SKILL.md e056824
- [x] 1. Learn the ground truth. src/progress/schema.ts (v1: lessons, answers capped at KEPT_ANSWERS=7 per item, so day history must be stored), merge.ts (union laws), server/progress.ts (parseProgress, onlyKnown), src/app/index.tsx on colour (home cards). Backlog check: sliding sessions and most template deps are already done (backlog stale: improve cleans it)
- [x] 2. Interrogate the goal yourself
  - [x] 2.1. questions: what counts as practice, time zone of a day, fair streak rule, which track "next" uses, locked units, child profiles, old documents
  - [x] 2.2. answered from code: child profiles have their own progress documents; server parses through parseProgress with MIGRATIONS
  - [x] 2.3. Decision lines in the slice: answers count as practice; grace day instead of freezes; no released v1 clients
- [x] 3. Write the spec. 4 criteria, out of scope listed
- [x] 4. Cut tickets. T48 (schema, Migration: yes), T49 (Học tiếp, independent), T50 (week + streak, needs T48)
- [ ] 5. Check the plan
  - [x] 5.1. criteria 1->T48, 2->T49, 3->T50, 4->T49/T50 proofs
  - [x] 5.2. fresh reader: 12 questions (server time zone for migration, v1 PUT, undercounted days, count semantics, future/unbounded keys, streak walk at today/yesterday, 0 wording, tie-break, unknown plan, card picture/order, proof setup, T49 independence) -> all answered in the slice; days became a sorted set (no counts), UTC migration, KEPT_DAYS 400, future keys 400
  - [x] 5.3. slice in plan.md (habit, T48-T50)
- [x] Done when: every criterion has a proof, the fresh reader's questions are answered in the plan, and the slice is in `plan.md`.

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
## 2026-11-29 review voices round 1 findings
- Reviewer (7f90ef6): 1 important: review speak step uses `word.en` (src/review/session.ts:52) while the catalogue renders `word.audio ?? word.en`; 3 work words have no clip for `en` -> fix builder dispatched on voices. Noted, not findings: render workers 6 vs the plan's 4 (machine is now 16 CPUs; plan updated); "fish" clip in needs-human for a listener
- Round 1 fix: cc790fb merged a9d1e90 (`wordAudio(word)` helper used by catalogue, word card, review listen and speak; content test runs reviewSession over every word): typecheck 0, lint 0, jest 553, test:server 0, test:drive 0; bite: speak text back to word.en -> content.test 1 failed, restored 76 pass. 55 changed lines -> round 2 reviewer. Backlog: longestPhraseIndex ranks by `en` length, not the spoken text (harmless now)
- Android at e51ead7 (before the fix): build 195 s; Maestro lesson.yaml exit 0, review.yaml exit 0 on emulator-5554
## 2026-11-29 review voices round 2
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
- [x] 4. Open the PR. see the Done line
- [ ] 5. Wait for CI
- [ ] 6. Merge
- [ ] 7. Confirm and clean up.
- [ ] Done when: the PR is merged, CI is green on the default branch, and the fast checks pass there, or the PR is parked with a reason.
