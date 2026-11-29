# Plan

## Slice: drills (branch nstack/drills, from main after polish merges)
From improve 2026-11-29 (backlog score 8; research need 5, 4 sources: Vietnamese speakers drop final consonants, struggle with th, s/z and clusters; learners distrust unfair scoring). A learner on the everyday track gets two short pronunciation units that train exactly those sounds: hear two words that differ by one sound and pick the one said, then say each word, scored forgivingly, with a Vietnamese tip on how to make the sound.

Acceptance criteria:
1. Two new everyday units at level A1, after the existing A1 units: `everyday-a1-u16` "Âm cuối" (final consonants: t/p/k, d/t, s/z endings, e.g. cat/cap, bed/bet, back/bag, rice/rise) and `everyday-a1-u17` "Âm th, s và z, cụm phụ âm" (think/sink, three/tree, they/day, sip/zip, street/treat, clean/lean). Each has a `note_vi` that explains, in plain Vietnamese, where the tongue and lips go for its sounds and the common Vietnamese mistake, original wording; `source: original`.
2. Each unit has at least 6 minimal pairs (12 words), every word pictured or `abstract: true`, with at least 8 listen_choose items whose two options are a minimal pair (audio = one word of the pair, options = both words) and at least 4 speak items on single words or short phrases from the pairs; no type_answer. The content test passes, plus a new rule: a listen_choose in a unit whose `kind` is `pronunciation` has exactly two options that differ in their spelling, and each pair appears with each word as the answer at least once across the unit; no minimal pair appears in two pronunciation units (spec change at merge: price/prize was built into both u16 and u17).
3. Every new text has a generated clip (Kokoro, the voices settings); `npm run audio -- check` on the new keys transcribes each one as its own word (not its pair partner), with no new entry in `check-exceptions.json` for a pair word, since a clip that sounds like its partner defeats the drill; a pair Whisper cannot separate is replaced by another pair for the same sound.
4. Speak items score forgivingly with the existing judgeSpeech (threshold, any recogniser alternative); a regression Jest case proves a pair word heard as itself passes and heard as its partner fails.
5. The units show on /track/everyday in the A1 group with their pictures and Premium lock; wherever a unit number is shown (track row, its accessible label, the Học tiếp card), a pronunciation unit shows "Luyện phát âm" instead of "Bài n" (spec change after critique: Bài 16 and 17 inside A1 read as out of order) as other units after the first three; e2e plays u16 through as a Premium demo account (drive seed) and sees the result; native reader verdict logged.

Out of scope: phoneme-level scoring, recording and replaying the learner's voice, new exercise types (listen_choose and speak already serve minimal pairs).

Answers for builders:
- Decision: a unit-level `kind: "pronunciation"` field (optional, schema change in content only) marks drill units for the content rule; nothing else reads it yet.
- Decision: units are numbered 16 and 17 (numbers are unique per track and ids are stored progress; renumbering A2 is not allowed); they sort into the A1 group by level.
- Decision: the free/premium split is unchanged (FREE_UNITS_PER_TRACK = 3, still waiting on the owner in needs-human.md), so both drill units are Premium; reversible in access.ts.
- T55 and T56 are independent content tickets; the content rule in criterion 2 and the judgeSpeech test (criterion 4) go in T55; T56 rebases on it at merge.

- Fresh reader's questions, answered:
  1. Pictures: both words of a pair are pictured or both `abstract: true`, so the picture never gives the answer away (the existing all-or-none option rule already enforces this per exercise); a picture may be reused only when it fits the sense taught (bag = school bag, back = abstract pair with bag -> pick another pair if one side cannot be pictured).
  2. Rule: the two options are different strings that differ by exactly one letter run (edit distance 1-2 on the lower-cased spelling), and for each unordered pair {a, b} the unit has one listen_choose answered a and one answered b; answer equals the audio text exactly.
  3. `kind?: 'pronunciation'` goes in the Unit type and unit keys in src/content/schema.ts; the rule is a new check in src/content/check.ts (unit test in check.test.ts with a bad-pair fixture there), run over real content by content.test.ts.
  4. Add `--keys <comma list>` (or `--text`) to `audio -- check`, smallest change; also run `--sample 0.05` overall; old keys failing is not this ticket's.
  5. Either model hearing the word passes (the existing rule); slow clips exist only for phrases and must pass too; a word the check cannot separate from its partner is swapped for another pair of the same sound, up to 3 swaps per unit, then that sound is dropped and logged.
  6. Drill units have their own word ids (e.g. everyday-a1-u16-cat); re-teaching an earlier word is allowed; the "used before taught" check needs nothing extra because the unit introduces all its words.
  7. Speak items say the bare word; `vi` gives the meaning; at least 4 per unit, from different pairs.
  8. Criterion 4 is a regression test of today's behaviour (partner fails, word passes, any recogniser alternative counts, the alternatives array); its bite is shown by breaking judgeSpeech on purpose.
  9. Units sort by level then number (unitsOf); regenerate and commit whatever generated files the content pipeline uses (content manifest, src/audio/files.ts); the u16 e2e is a new test in e2e/premium.spec.ts using the drive-seeded Premium demo account.
  10. Passing = the full gate (lint, typecheck, jest, test:server, e2e, audio check exit 0, exceptions under 5%); the native reader is a fresh subagent briefed with content/SKILL.md section 3 rule 4, its verdict goes in the ticket's log entry (the controller writes it from the builder's reply).

- [x] T55 Unit "Âm cuối" (final consonants), the pronunciation content rule, judgeSpeech pair test. Proof: content test red first on a bad pair, `audio -- check` on new keys, Jest judgeSpeech, e2e u16 as Premium, native reader. Content: yes. Needs: none
- [x] T56 Unit "Âm th, s và z, cụm phụ âm". Proof: content test, `audio -- check` on new keys, native reader, drive screens of /track/everyday. Content: yes. Needs: none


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
- polish: T51-T54, PR #12
