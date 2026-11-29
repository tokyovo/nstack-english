# Backlog

- 8 (v4 r2 c2) Pronunciation drills for sounds Vietnamese speakers miss (final consonants, th, s/z, clusters) with forgiving scoring. Evidence: research need 5 (4 sources)
- 8 (v2 r2 c4) Web focus outline draws black over the accent and danger input borders (TextField, type-answer); TypeAnswer reuses TextField. Evidence: T18 builder
- 8 (v2 r2 c4) Profiles: move focus into the delete confirmation; arrow keys in the picture picker. Evidence: T21 builder
- 8 (v2 r1 c5) Self-check feedback says "Đúng rồi!" for a self-mark; use wording that fits self-assessment. Evidence: T13 builder
- 8 (v2 r2 c4) Speech scoring: "12" heard for "One, two" reads as twelve. Evidence: review-speak fix builder
- 8 (v3 r2 c3) Kids: fewer type_answer items for ages 4-5 (replace with listen_choose or speak). Evidence: native reader 2026-11-28
- 8 (v2 r2 c4) The answer sheet's rise animation (useRise) can flash for one frame on reduced-motion devices; use useMotionPreference as the celebration does. Evidence: T46 builder
- 8 (v2 r1 c5) Mid-burst, a few squares of the result celebration cross the "từ mới đã học" label at 390 px; keep the burst clear of the text lines. Evidence: controller critique 2026-11-29
- 8 (v2 r2 c4) The week panel reads today at render only: home left open across midnight keeps showing yesterday as today. Re-read the day on focus or at midnight. Evidence: habit review 2026-11-29
- 8 (v1 r3 c4) celebration.test.tsx burst test takes 5.5 s alone (fake timers drive ~100 JS-animated frames); it hit the 20 s timeout once under load. Make the frames cheaper before it flakes in CI. Evidence: colour verify 2026-11-29
- 7 (v2 r2 c3) Review waits up to 10 s on a hanging network before using a valid premium copy; use the copy first and refresh in the background. Evidence: plans security review round 2
- 7 (v2 r2 c3) Offline notice clears only on the next navigation or foreground; listen for network changes. Evidence: T19 builder
- 7 (v2 r2 c3) UI-string checker: strings outside JSX that reach the user (Alert.alert, consts rendered later), options functions, tabBarLabel, setOptions. Evidence: review rounds
- 7 (v1 r2 c4) Validate lesson records at the server boundary (bestCorrect <= total, ISO times). Evidence: accounts-sync review round 2
- 7 (v1 r2 c4) A free learner with a finished premium unit and no copy asks the server (403) on every progress change; remember the refusal. Evidence: T25b builder
- 7 (v1 r1 c5) Passwords over 256 characters get the "at least 8 characters" message. Evidence: accounts-sync security review round 2
- 7 (v1 r1 c5) lang="en" on the type_answer English input. Evidence: learn-core fix builder
- 7 (v1 r1 c5) Server HOST setting so a physical phone on the LAN can reach a dev API. Evidence: T2 builder
- 7 (v2 r1 c4) kids-a2-u9-breakfast picture `cooking` reads as cook/fry; find a clearer breakfast picture. Evidence: native reader 2026-11-28
- 6 (v1 r2 c3) Triage 20 moderate npm audit advisories in production dependencies. Evidence: npm audit --omit=dev 2026-11-28
- 6 (v1 r1 c4) grant CLI: a non-SQLite --db crashes with a stack trace; a grant counts from now, not from the end of current Premium, yet prints the new end. Evidence: plans review round 2
- 6 (v1 r1 c4) Nickname check: blank-rendering letters (Hangul filler) pass as visible. Evidence: family security review round 2
- 6 (v1 r1 c4) Lesson intro "completed" badge does not refresh after a pull. Evidence: T19 builder
- 6 (v2 r2 c2) Restore progress from the `.unreadable.<time>` backup after an app downgrade. Evidence: T7 builder
- 6 (v1 r1 c4) Content test: sanity assertions per track. Evidence: T10 builder
- 6 (v1 r1 c4) Merge the lesson ActionButton with a shared button style. Evidence: T8 builder
- 6 (v1 r1 c4) npm warns about the `.npmrc` key `onnxruntime-node-install-cuda` on every command; move the CUDA skip to an env var where installs run if a future npm makes it an error. Evidence: T38
- 5 (v1 r1 c3) /profiles fetches finished premium units per profile on each load; cache per session. Evidence: plans fix builder
- 5 (v1 r1 c3) After a forced sign-out, guest answers made before a different account signs in are cleared with the previous account's copy. Evidence: accounts-sync fix builder
- 5 (v1 r1 c3) `longestPhraseIndex` (src/review/session.ts) ranks the speak word by `en` length, not by the spoken `wordAudio` text; harmless now. Evidence: voices review 2026-11-29
- 5 (v1 r1 c3) TRUST_PROXY setting so the sign-up limit counts the real client behind a reverse proxy. Evidence: T34 builder

## Rejected
- Honest self-service subscription (trial terms, manage/cancel, restore purchases): needs store and card integration, a hard stop parked in needs-human.md. Reconsider if: payments are connected.
- Progress never lost; grammar notes in Vietnamese; free plan without limits or ads; practical adult phrases; parent view of each child: built (accounts-sync, content, plans, family). Reconsider if: users report gaps.
- Reliability (crashes, login loops, hidden controls): covered by e2e, axe and screenshot checks on every screen. Reconsider if: a crash or layout report appears.
- Formatter config: only restyles working code. Reconsider if: style disagreements slow reviews.
- Built and removed: sliding sessions, own icon and splash, result screens replace, template deps and storage permissions, sign-up rate limit, android x86-only build, secure-store faceID/backup config (hardening #8); natural audio, slow replay (voices #9, colour #10); pictures, colourful redesign, feedback and celebration, unit pictures, pictured options, outlined neutral Tactile, track not-found (colour #10); daily habit Học tiếp and fair streak (habit #11); drive emulator per checkout (habit #11). Reconsider if: a regression appears.
