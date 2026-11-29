# Backlog

- 7 (v2 r2 c3) Review waits up to 10 s on a hanging network before using a valid premium copy; use the copy first and refresh in the background. Evidence: plans security review round 2
- 7 (v2 r2 c3) Offline notice clears only on the next navigation or foreground; listen for network changes. Evidence: T19 builder
- 7 (v2 r2 c3) UI-string checker: strings outside JSX that reach the user (Alert.alert, consts rendered later), options functions, tabBarLabel, setOptions. Evidence: review rounds
- 7 (v1 r2 c4) Validate lesson records at the server boundary (bestCorrect <= total, ISO times). Evidence: accounts-sync review round 2
- 7 (v1 r2 c4) A free learner with a finished premium unit and no copy asks the server (403) on every progress change; remember the refusal. Evidence: T25b builder
- 7 (v1 r1 c5) Passwords over 256 characters get the "at least 8 characters" message. Evidence: accounts-sync security review round 2
- 7 (v1 r1 c5) lang="en" on the type_answer English input. Evidence: learn-core fix builder
- 7 (v1 r1 c5) Server HOST setting so a physical phone on the LAN can reach a dev API. Evidence: T2 builder
- 7 (v2 r1 c4) kids-a2-u9-breakfast picture `cooking` reads as cook/fry; find a clearer breakfast picture. Evidence: native reader 2026-11-28
- 7 (v1 r3 c3) Two e2e specs time out at load average > 16 (verify.md e2e note): find which waits depend on real time and make them deterministic as in #15. Evidence: verify.md, run 5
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
- Built and removed: sliding sessions, own icon and splash, result screens replace, template deps and storage permissions, sign-up rate limit, android x86-only build, secure-store faceID/backup config (hardening #8); natural audio, slow replay (voices #9, colour #10); pictures, colourful redesign, feedback and celebration, unit pictures, pictured options, outlined neutral Tactile, track not-found (colour #10); daily habit Học tiếp and fair streak (habit #11); drive emulator per checkout (habit #11); focus outlines, profiles focus, self-check wording, "12" scoring, kids A0 typing, rise and burst, week at midnight, celebration test speed (polish #12); pronunciation drills (drills #13). Reconsider if: a regression appears.
- 5 (v1 r1 c3) Kids A0 unit files list e12 after e13 and e14; order exercises by id. Evidence: T54 builder
- 5 (v1 r2 c2) Jest preset: AccessibilityInfo.isReduceMotionEnabled is a plain jest.fn that restoreAllMocks does not reset; a reduced-motion test leaks into later tests. Reset it in a shared setup. Evidence: T52 builder
- 5 (v1 r1 c4) The focused picture option draws its outline in theme.text, not ink.base like Tactile. Evidence: T51 builder
- 5 (v1 r1 c4) Content test: a listen_choose that repeats another listen_choose of the same unit is not caught. Evidence: polish fix builder
- 6 (v2 r2 c2) TalkBack check on Android: profiles delete focus moves (sendAccessibilityEvent) and the picture picker next/previous actions were proved in Jest and web e2e only. Evidence: polish verify
- 7 (v1 r3 c3) CI warns that actions/checkout@v4 and actions/setup-node@v4 target the deprecated Node.js 20 (forced onto Node 24); move to versions built for Node 24 before GitHub drops 20. Evidence: main CI 2026-11-29
- 6 (v2 r2 c3) A pronunciation listen_choose falls back to showing its audio text when no clip can play and the device has no English voice, which gives the answer away; hide the item or say so instead. Evidence: T56 builder
- 6 (v2 r1 c3) At 1280 px a drill tile's "Luyện phát âm" label shares its row with the Premium tag and wraps to two lines, so drill tiles are taller than their neighbours; put the tag on its own line or shorten. Evidence: drills review round 2
- 6 (v2 r1 c3) The lesson intro band shows the unit's first pictured word, not `unit.picture` (u17 shows a keycap 3, u16 a hot drink); use the unit picture. Evidence: drills review round 2
