# Plan

## Slice: polish (branch nstack/polish, from main after habit merges)
From improve 2026-11-29 (score-8 backlog items on existing screens). Learners meet fewer rough edges: keyboard and screen-reader users keep their place, feedback tells the truth, the result and week panels behave, and the youngest children are not asked to type.

Acceptance criteria:
1. On the web, a focused TextField or TypeAnswer input shows one clear focus indication: the browser's default outline is off and the 2 px border in Tactile's focus colour (`ink.base`; danger when a TextField is in error) is the indication; Jest checks the focused style has `outlineWidth: 0` and that border, and the a11y e2e stays green.
2. Profiles: pressing "Xóa" moves focus to the confirmation's "Giữ lại", "Giữ lại" returns focus to that row's "Xóa" button, and after a confirmed delete focus goes to the add form's nickname field (spec change: "Thêm hồ sơ" is disabled while empty and cannot take focus); the picture picker is one Tab stop (the selected option, or the first) and Left/Right/Up/Down move and select within it (radiogroup pattern). Jest on both; an e2e drives delete-confirm with the keyboard only.
3. A self-marked speak step shows self-assessment wording on the answer sheet ("Bạn tự chấm: nói được" / "Bạn tự chấm: chưa được", new vi.ts keys), never "Đúng rồi!"/"Chưa đúng"; machine-checked answers keep their wording. Jest on the sheet for both paths.
4. Speech scoring: a number a recogniser wrote as digits that also matches the expected words read one by one passes: "One, two" heard as "12" passes, "One, two, three" heard as "123" still passes, "twelve" expected and "12" heard still passes. score.test cases for each.
5. The answer sheet's rise animation does not move until the motion setting is known and never moves when it is reduced (uses `useMotionPreference`); Jest with the setting held unresolved and with reduced.
6. Result celebration: no burst square overlaps the card's text (count, label, score and message lines) at any frame (positions come from a pure function of index and progress, Jest checks every square at sampled frames against the text block); the celebration Jest file runs in under 3 s alone (squares' interpolations built once, not per render).
7. The week panel's today follows the clock: it re-reads the local day when the app returns to the foreground and at the next local midnight while open; Jest with fake timers crossing midnight shows the new day ringed.
8. Kids A0 units (u1-u5) have no type_answer exercise: each is replaced by a listen_choose or speak exercise on the same word (unit counts unchanged); the content test fails on a type_answer in a kids A0 unit; the native reader checks the new items.

Out of scope: pronunciation drills (its own slice), new screens.

Answers for builders:
- Decision: ages 4-5 map to kids A0 (the first units); A1/A2 keep their one type_answer each (older children can type). Reversible.
- Decision: the self-check wording names who judged ("Bạn tự chấm"), no praise, no sound difference.
- Decision: the burst keeps 16 squares; their paths are bent to stay outside the text rectangle (a band above the count and below the label) rather than hidden behind it.

- Fresh reader's questions, answered:
  1. Burst: the text block is measured with onLayout (all text in the card: count, label, score and message; spec change after the first build crossed the score line); squares may start inside it only at progress 0 and must be outside its rectangle (a square's centre plus half its scaled size, rotation ignored) at every progress step of 0.05 from 0.05 to 1.
  2. Focus: the indication is a 2 px border in the same colour Tactile's outline uses (`ink.base`; danger text colour for a TextField in error), outline width 0 on web; TypeAnswer gets no error state.
  3. Self-check sheet: only the heading changes ("Bạn tự chấm: nói được" / "Bạn tự chấm: chưa được"); tint, icon, right answer, hint and listen button stay as today; sounds stay as today (correct/wrong sound by the mark).
  4. `onCheck` gains a source: `onCheck(correct, { by: 'self' })` (machine is the default); a self-marked fail still counts as a mistake in progress and review (unchanged).
  5. "12": try both readings (the number word and its digits read one by one) against the expected words and keep the better score; only for 2-3 digit tokens under 1000; "21" and "10" follow the same rule; it applies inside longer sentences too.
  6. Rise: while the setting is unknown the sheet sits at 0 (no offset, no motion); it never animates after the setting resolves (only a sheet opened once the setting is known as full rises). Jest holds the setting with `jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValueOnce(new Promise(() => {}))` (as celebration.test does).
  7. T54: each type_answer becomes listen_choose when its word is picturable (spec change after review: another picturable word of the unit when the same word is already asked by a listen_choose; audio = the bare word, options = that word and two other words of the same unit, all pictured or none), else speak with the word's text; ids are kept so stored progress stays valid.
  8. T54 audio: generate the new texts' clips in the ticket (`npm run audio -- generate`, then `npm run audio -- check` on them); the catalogue/content tests stay green. e2e: the existing kids lesson path (child profile or guest on /track/kids -> kids A0 u1) asserts no `answer-input` in any step. Native reader: a fresh subagent briefed with content/SKILL.md section 3 rule 4; verdict logged in the T54 log entry.
  9. Picker: Left/Up = previous option, Right/Down = next, wrapping; web keydown and native accessibilityActions both; roving tabIndex by hand.
  10. Delete focus goes to "Giữ lại" (the safe action), not the destructive one; "Giữ lại" returns focus to the row's delete button; after a confirmed delete focus goes to the "Thêm hồ sơ" control. Keep vi.ts spelling ("Xóa").
  11. Midnight: the whole panel (week, dots, streak) recomputes from the new day; other home values are out of scope. Foreground = AppState "active" (react-native-web maps it to visibilitychange).
  12. "Under 3 s": the summed test durations from `npx jest src/components/celebration.test.tsx --json` (warm cache), checked by hand in the proof, not a test. Mid-burst screenshot: the existing SCREENS_DIR e2e with page.clock (600 ms into the burst).

- [x] T51 Focus: input outlines, profiles delete focus, picture picker arrows. Proof: Jest (styles, focus moves, arrows), e2e keyboard delete, a11y e2e, drive screens of profiles and a type_answer step. Needs: none
- [x] T52 Honest feedback: self-check wording, "12" scoring, rise waits for the motion setting. Proof: Jest (sheet wording both paths, score cases, rise unresolved/reduced). Needs: none
- [x] T53 Celebration clear of text and fast; week panel follows the clock. Proof: Jest (no overlap at sampled frames, file under 3 s, midnight and foreground), screenshot mid-burst at 390 px. Needs: none
- [x] T54 Kids A0 without typing. Proof: content test red first, native reader verdict, e2e kids lesson. Content: yes. Needs: none


Later slices (from the backlog): pronunciation drills (score 8).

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
- colour: T40-T47, PR #10
- habit: T48-T50, PR #11
