# Plan

## Slice: habit (branch nstack/habit, from nstack/colour-audio; ships after colour)
Backlog score 9; research need 8 (a fair streak, 3 sources) and need 2 (streaks never lost). A learner opening the app sees one obvious next step, "Học tiếp", and how many days they practised this week; a missed day never wipes what they built, and the count is the same on every signed-in device.

Acceptance criteria:
1. Progress schema v2 adds `days: string[]`: the practised days, `YYYY-MM-DD` in the device's local time zone at the moment of an answer, sorted, no duplicates. Saving an answer adds today if absent. MIGRATIONS[1] builds `days` from the UTC dates of the kept answers (the same result on device and server; old days may be off by one: accepted, no build is released). `mergeProgress` takes the union, sorted, keeping the latest KEPT_DAYS = 400 (still idempotent, commutative, associative; merge.test.ts property tests cover `days`). The server keeps `days` (`onlyKnown` passes them through); a key that is not a real calendar date makes the document invalid (400); a day later than the server's UTC date + 1 day is dropped by the server before merging (spec change 2026-11-29, from review: refusing the whole document stopped a profile syncing for as long as a wrong-clock day stayed in the future), the rest of the document is saved. A v1 PUT body is still accepted and upgraded by `parseProgress` (it already is). Jest: migration of a v1 document, merge laws, parse rejects bad and future keys; server test (server/progress.test.ts): PUT `days` from two devices, GET returns the union; a future day is dropped while the rest saves.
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
- [x] T50 This week and fair streak on home. Proof: Jest streak, e2e, drive screens + critique, Maestro lesson flow on Android. Platforms: web, Android. Needs: T48

Later slices (from the backlog, in order): polish (score-8 items: focus outlines, profiles focus, self-check wording, "12" scoring, kids type_answer), pronunciation drills (score 8).

## Done
- foundation: T1-T4, PR #1
- learn-core: T5-T10, PR #2
- review-speak: T11-T15, PR #3
- content-a1 + content-a2: T26-T32, PR #4
- accounts-sync: T16-T19b, PR #5
- family: T20-T22b, PR #6
- plans: T23-T25b, PR #7
- hardening: T33-T37, PR #8
- voices: T38-T39, PR #9
- colour: T40-T47, PR #(pending)
