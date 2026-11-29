# Plan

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
- drills: T55-T56, PR #13

## Slice flaky-burst (open)
- T57: e2e/lesson.spec.ts "a tap on the result cuts the burst and the count-up" failed on CI main 3685bc3 (run 46249814837: burst count 0) and passed at 1de61b6 on the same code. Acceptance: the test passes however slow the runner is (a forced stall of several seconds anywhere after the last answer), still fails when the tap does not cut the burst, and no product code changes unless the product is at fault.
