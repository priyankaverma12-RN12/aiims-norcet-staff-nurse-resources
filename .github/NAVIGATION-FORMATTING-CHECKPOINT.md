# Repository navigation formatting checkpoint

## Scope and status

Formatting-only review branch: `ux/navigation-formatting-20261127`. Baseline main commit: `e986946703a2161358670686050ed94f3a123ee2`. Latest verified formatting batch before this checkpoint: `854ae5c876a0a84d29d83889c98c2faa25649596`.

Branch isolation only. No main-branch cooperative content claim acquired or modified, and no merge is authorized by this checkpoint. All five standard job claim headers were read and FREE in the visible remote snapshot. Eight Gynecology scope claim headers were FREE. The OBG manual claim was still recorded CLAIMED for physiological changes and local README (lease expiry 2026-11-27T13:28:22Z). Other manual session activity cannot be certified current from this snapshot. Preserve existing jobs and avoid merging into overlapping active scopes. Both skills were fetched and applicable coordination/UI excerpts reviewed, but a complete fresh line-by-line reread and full historical audit-log review were not completed.

## Verified changes

- Root README shortened and reorganized into eight curriculum areas with all 35 chapter links and one separate preserved Nervous System package. All 42 local destinations checked against non-truncated branch tree; none missing. Original README archived byte-for-byte with original blob SHA d815799eaf51fa9d36860ae4c82cd91182344336.
- Baseline tree: 1,233 entries, 36 chapter overview READMEs, 123 candidate README/index/overview/reference/plan/map documents including website README and root README. Four chapter-root References.md files exist. Other chapters can contain sources in topic files, not necessarily a root References.md.
- 28 chapter overview README files reformatted. Original Markdown link multiset and heading sequence checked during each transformation. Remote branch comparison confirmed changes limited to root documentation, chapter overview READMEs, website frontend/test/audit files and the new non-deploying PR workflow. No MCQ, concept, mock, revision, PYQ, answer data or existing workflow/claim modifications.
- Website: navigation-only resource lists, mobile layout, native heading preservation, repository home link mapping to library, catalog-confirmed folder and References.md paths, preserved Nervous System package included without redefining the 35 curriculum chapters. Browser test fixture and local-checkout source option added. Existing quiz and media engines unchanged.
- New read-only audit utility covers root and chapter Markdown, local paths and candidate fragments, HTML link/image attributes, and external URL inventory. Local synthetic tests passed. Full checkout scan and rendered browser gate pending PR CI. External URL availability and evidence verification are not certified by a static scan.

## Baseline live deployment evidence

Existing production run 46026823818, job 140600258960, concluded success. Logs reported 830 Markdown documents, 143 staged image assets, 174 image references, 23,493 link references, 100 Mermaid blocks, 2 missing references, zero invalid SVG, zero Mermaid parse failures, zero image decode failures. All 35 then-listed chapter pages loaded. Previous desktop and five touch-viewport tests passed. These are baseline V5 results, not certification of this branch or a new live deployment.

## Exact known defects and remaining work

1. Two baseline broken links still lack their target in current visible remote tree:
   - Chapters/Renal-and-Urinary-System/Concepts/Rapidly-Progressive-Glomerulonephritis.md
   - Chapters/Renal-and-Urinary-System/MCQs/Rapidly-Progressive-Glomerulonephritis-30-MCQs.md
   Both reference ../Previous-Year-Questions/RPGN-Reported-Evidence.md. No matching target or alternative named evidence file exists in baseline tree. Defer to renal owner; do not fabricate evidence or overwrite active work.
2. Eight chapter source READMEs deferred: Nursing Foundations, Infection Control and Microbiology, Respiratory, Eye and ENT, Renal and Urinary, Obstetric and Midwifery, Gynecological and Reproductive, General Knowledge and Aptitude. Their current content is unchanged. Shared website navigation styling will apply only when branch is safely deployed.
3. Nested indexes, overview plans and references remain to be individually reviewed. Curriculum index contains historical counters and conflicting numerical targets; do not change its parser-dependent workstream rows or shared progress trackers until coordination is verified.
4. Full legacy root deep-link/heading-fragment compatibility, complete GitHub and website anchor crawl, external link HTTP checks and content relevance, actual rendered GitHub desktop/mobile inspection, branch CI and live deployment remain pending.
5. Recheck all current main claims and recent commits, then compare branch against latest main. Do not merge stale chapter READMEs. Run PR navigation and browser checks on actual checkout, review audit artifact, fix confirmed missing links and fragments in safe scopes, and verify final merged deployment separately. Existing production workflow and learner storage keys preserved.

No completion claim. Do not start a new scheduled content job.


## Release-first reconciliation — 29 November 2026

This narrowed documentation candidate is rebuilt on main `b1b059319e7fba863f4440c7cf17bbe2de049449`, with original PR7 head `669b1444ae54c9d326888354ff1a06eab3c547a6` retained as first parent. Only the standard resource tables in 24 current chapter README files are reformatted; older starter-only status lines are corrected where production 46200797734 verifies a larger count. Existing link destinations and their order are unchanged (only verified deployment links may be added). Cardiovascular, Endocrine, Mental Health and Nervous System have no matching safe table conversion and remain exact current-main files. Root README, all website code, production workflows, question banks, learner IDs and existing automation files remain exact pinned-main versions. Older root redesign, shared website changes, audit script and proposed PR-only workflow are **deferred**, not represented as published or completed; their full original versions remain recoverable at the original PR7 head above. Historical README archive retained exactly. PR8 and PR76 remain separate. No new questions, no clinical certification. New integration CI required before merging this narrowed candidate; do not overwrite subsequent production updates.
