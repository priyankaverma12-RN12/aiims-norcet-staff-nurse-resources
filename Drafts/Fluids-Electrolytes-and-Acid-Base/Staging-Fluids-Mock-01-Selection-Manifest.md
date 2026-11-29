# Fluids Mock 01 — provisional selection manifest

Reservation 7263845414. Original authoring head 2e29065846e0dd58ef0ef2bb06637ae9933f3018. Non-live staging only. No full clinical, semantic, examination-depth, source/video or build clearance. All 120 original IDs remain preserved. No new IDs or scored credit.

## Exact source parts

| Staging file | Commit | Blob |
|---|---|---|
| Staging-Fluids-Mock-01-Part-01-Q001-Q040.md | 9948689943766ceb3c1357cce6c4a709aad0a3fa | 41c3e8215ce92ead8d5250ad0815ead168ec2dde |
| Staging-Fluids-Mock-01-Part-02-Q041-Q080.md | 2f17573481c3484926b2f3a24790f2f9a4e30cf2 | a8e5cd952cfbbe92a81af6e889f194afbcb331be |
| Staging-Fluids-Mock-01-Part-03-Q081-Q120.md | 6b3211ae10a07b696a11b24490b816c28591e9f2 | e54fff8248cc224692b552974f382de8bb5be4bd |

## Aggregate structural verification

- 120 authored source positions with 120 distinct IDs.
- 103 provisionally selected blocks, 103 distinct IDs and 103 normalized stems.
- Difficulty 42 Easy / 38 Medium / 23 Difficult. Remaining to reach 45/45/30: 3 Easy / 7 Medium / 7 Difficult.
- 412 English options and 412 individual option rationales across selected blocks. 0 answer alignment exceptions.
- Q027, Q055 and Q090 same-ID replacements staged once. Q093 uses its final corrected source file. All superseded originals remain in Git history.
- No Q066 proposed replacement selection due confirmed overlap. No new question authoring. All 17 exclusions below remain open until owner-approved review. Provisional selection is not certification.

## Corrective exclusion register

| ID | Reason |
|---|---|
| FEA-M01-006 | Earlier unresolved hold; existing proposed replacement not automatically approved. |
| FEA-M01-020 | Earlier unresolved renal urinary anion-gap overlap. |
| FEA-M01-046 | Earlier unresolved overlap hold. |
| FEA-M01-047 | Compare Renal Hyperkalemia Q10. |
| FEA-M01-050 | Compare Renal Hyperkalemia Q9. |
| FEA-M01-052 | Earlier unresolved overlap hold with Q036. |
| FEA-M01-063 | Retain its independent prior release review. |
| FEA-M01-066 | Original overlaps Q063; proposed phosphate formulation replacement overlaps published Fluids Q76. |
| FEA-M01-067 | Compare Renal Assessment Q8/Q9. |
| FEA-M01-074 | Compare Renal Hyperkalemia Q27. |
| FEA-M01-078 | Confirmed overlap with published Renal 12A Q5 glucose osmotic gradient. |
| FEA-M01-080 | Compare published Renal Metabolic Acidosis Q19. |
| FEA-M01-082 | Compare Renal Hyperkalemia Q26. |
| FEA-M01-083 | Compare Renal Hyperkalemia Q4. |
| FEA-M01-087 | Overlaps earlier Q027 replacement rewarming objective. |
| FEA-M01-096 | Confirmed same icodextrin glucose-meter safety objective as published Renal 12A Q7. |
| FEA-M01-112 | Overlaps earlier Q055 replacement mannitol monitoring objective. |

## Focused dialysis-bank evidence

Directly retrieved all five Renal 12A/12B/12C PD banks (72 headings) at main 46d200f8cfd926d2f5b7c1eba117de15fb2fa2ca. Exact comparator: [12A PD CAPD/APD bank](../../Chapters/Renal-and-Urinary-System/MCQs/12A-Peritoneal-Dialysis-CAPD-and-APD-20-MCQs.md), blob ee647055a6a28be5811a52846cc8a3ecb3fad2ad, Q5 and Q7. Q078 and Q096 need same-ID Easy/key D and Difficult/key D replacement respectively, not extra positions. Q096 removed from Part 03. Q080 and other review holds remain.

## Release gate

Reconcile newer source commits and owners, resolve excluded IDs, compare complete selected set against all published and concurrent banks, confirm clinical accuracy, realistic examination depth, question-specific video evidence or documented gaps, then run actual applicable required build, CI and production verification. No incomplete mock may enter the live catalog. Preserve existing learner attempts, history and five automations.
