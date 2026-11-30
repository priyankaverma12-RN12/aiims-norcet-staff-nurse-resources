# AGENTS.md — instructions for AI assistants working on this repository

**Binding learner rule (30 November 2026):** Before every nursing topic, MCQ, mock or PYQ batch, search all five named channels (Nursing Wallah by PW, Utkarsh Nursing Classes, NPrep Nursing Classes, Adda247 Nursing and Vijay Education) plus relevant additional institutes. Follow `.github/MANDATORY-COACHING-CHANNEL-RESEARCH.md` for mandatory provider-by-topic search logs, individual question mapping, verified direct video links and explicit gaps. Applies to all jobs and retrospective coverage. This does not change current work allocation or release gates.


## Before ANY nursing notes, MCQ, videos, diagrams or previous-paper publication

**Read the canonical skill first:** [Nursing Study GitHub Publisher](.github/skills/norcet-staff-nurse-github-publisher/SKILL.md). It is the authoritative, detailed workflow.

Quick high-priority requirements:
- Trigger: User says **"push this to GitHub"** (or equivalent) after studying nursing content: research what they actually covered; **publish** to this repo when authorized.
- **Previously studied topics by default.** Explicit learner requests for a full syllabus advance-preparation project are an exception. Label new material honestly.
- Simple navigation: `Chapters/<Chapter>/Concepts/` and matching `MCQs/` with **two to four related topics per substantial descriptive Markdown file**; `Previous-Year-Questions/`, `Revision/`, `Assets/`, `References.md`.
- **Concepts = simple Hinglish for a fresher; medical terms English. MCQ questions AND A/B/C/D options = exact original English wording.** Keep explanations detailed Hinglish.
- **Difficulty on every question:** `Easy` / `Medium` / `Difficult`; aim for appropriate NORCET and HP Staff Nurse level. Deep reasoning and why other choices are wrong.
- Research **official exam sources + medical references + coaching websites + YouTube teaching videos + YouTube MCQ-solving videos**; verify specific links and include both video columns in topic tables.
- **Previous Year Questions** only if traceable. Clearly distinguish official/third-party scanned/memory-based; never create fake verified past questions or bulk-copy copyrighted papers.
- Add original medically accurate **diagrams**, optional animation when useful, inline in notes; check all navigation links and source provenance.
- **Actually push** and verify remote commit; don't say publishing succeeded without confirmation.
- This `AGENTS.md` and Copilot instructions are pointers; **skill is canonical**.


- On every push, check **already studied chapters** for genuine important missed points. When worthwhile, create **at most ONE cumulative extra combined file within `Chapters/<Chapter>/Concepts/`** with supplementary Hinglish concepts and **30+ truly unique English MCQs** (no exact/semantic duplicates vs existing banks/mocks/Previous Year Questions). **Each answer must be hidden in a <details> dropdown** with substantial Hinglish reasoning, difficulty tag, and diagrams when useful. If fewer than 30 distinct questions exist, do not pad; skip and report.

- Keep **study-session topic ownership stable**: a second same-day push, or revisiting Day 1 from Day 5, appends to the SAME original chapter/day Concepts and MCQs files without duplicating content; don't confuse session order with chapter or day identity.
- Cover **India-wide** nursing exams (NORCET, PGIMER, SGPGI, ESIC, RRB, JIPMER, DSSSB, KGMU, state staff nurse) with accurate source labels. Search verified concept YouTube plus MCQ-practice YouTube for each studied topic; future GK gets its own chapter if studied. New original MCQs should be mostly **Medium/Difficult**, not easy-only.

## Repository
https://github.com/priyankaverma12-RN12/aiims-norcet-staff-nurse-resources


**Full syllabus exception:** The learner has explicitly requested advance preparation of the entire NORCET nursing curriculum. The earlier studied-only rule is overridden for this requested expansion. Keep prepared material marked starter-stage or study-ready, not studied. Use sibling Concepts, MCQs, Mock-Tests and Previous-Year-Questions directories. Aim for 10–30+ original questions per actual topic and 5–6 distinct 120-question chapter-only practice tests. The official NORCET lengths remain 100 and 160 in the recent notice. List actual source-linked reported exam questions with evidence labels and references, not only archive links. Follow the complete conversational Hinglish and no-semicolon rule in new explanations. Never claim unfinished banks are complete. See the canonical skill.


## Current publishing workflow

Follow the latest learner rule in both SKILL.md files. Complete each topic and chapter in sequence, maximize validated output per run, use 30–40 unique questions per topic and ten unique 120-question mocks per chapter, and verify the published checkpoint before moving on. Research source-linked PYQs and separate YouTube MCQ-practice resources. Never fabricate evidence or duplicate questions.


## Mandatory quality audit and question-level source extraction — 27 November 2026

Applies equally to forward Job 2 and reverse Job 1, including existing published content. Re-read both skills each run. All MCQs, mocks and PYQ practice must have English stems and four English options, difficulty and editorial priority, hidden answer in Markdown details, detailed natural beginner-friendly Roman Hinglish reasoning explaining the correct answer and every incorrect option, no semicolons in newly authored study prose. Audit clinical accuracy, answer mapping, normalized and semantic duplicates, counts and chapter fit. Keep 30–40 unique originals per individual topic and ten distinct 120-question chapter mocks. For every MCQ, mock and PYQ file include relevant verified specific YouTube question-solving links with title/channel, coverage and question or topic mapping; use question-level timestamps where verifiable. Shared links can cover multiple questions when explicitly mapped. Do not invent links or timestamps. Record missing video evidence as pending, not complete.

Previous-Year-Questions must contain actual usable question-level study material, not merely paper or video links. Inspect accessible official papers, third-party scans, sample papers, coaching discussions and YouTube transcripts or visible questions. Identify chapter-relevant items and provide English stem, four options, hidden answer, full Hinglish rationale for each option, exam/year/shift only when evidenced, question/page or timestamp when available, direct source URL and evidence classification. Reproduce exact wording only when verified and lawful, otherwise independently adapt and label honestly. Distinguish official PYQ, reported recall, source-based adaptation and sample-paper practice. Never fabricate historical provenance or claim inaccessible transcripts were inspected. Keep separately named files by topic or exam/evidence type, a source index and evidence-gap ledger. Link-only leads do not count as questions. Audit existing files and repair deficiencies without double counting. Auditor is read-only on claimed chapter scopes, reports exact file/question defects and verified commit, and leaves repairs to owning lane unless separately authorized and safely coordinated. Both publishing lanes must read audit findings and fix confirmed issues before marking completion. Preserve claims and checkpoints. This quality rule supersedes weaker link-only or abbreviated-rationale practices.


Follow the latest Job 3 deep corrective audit and feedback loop in both SKILL.md files. All jobs must read .github/NORCET-AUDIT-LEARNINGS.md on every run and respect audit scope claims, question-level syllabus validation, source-traced complete PYQs, and correction requirements.


## Mandatory visible exam tags, UI polish and YouTube practice
Follow the latest visible exam heading tags and repository-wide visual design section in both SKILL.md files. Exam identity and evidence color must be visible at heading or existing metadata row, not buried in answers; preserve exact study text, historical source, unique labels and backward-compatible heading anchors. Apply to all packages and jobs. Use dedicated MCQ practice video links per question with verified coverage and gap tracking. Use GitHub-safe Markdown and the reusable Assets/study-ui.css only in compatible renderers; native GitHub cannot apply custom CSS. Do not silently change deployment settings. Read shared claims and checkpoints before edits.


## Mandatory original-only mock questions — learner correction (27 November 2026)

All new mock tests in every chapter and all publishing jobs must contain newly authored mock-exclusive questions. Never copy, select, assemble, translate, or superficially paraphrase questions from existing MCQ banks, concept practice, previous-year questions, revision sets, or any other mock. The same syllabus concepts may be assessed through genuinely different clinical situations, decisions, or reasoning. Changing names, numbers, wording, or option order alone does not make a question new. Before publication compare normalized stems and substantive learning tasks against all existing question banks and mocks, including newly drafted questions. Each of the ten chapter mocks must have 120 distinct mock-exclusive questions, for 1,200 unique mock questions per chapter. Maintain a separate mock-exclusive inventory, without double-counting topic-bank originals or historical adaptations. Retain four English options, accurate verified answers, hidden detailed Roman Hinglish rationales for each option, difficulty and priority labels, clinical references and dedicated YouTube MCQ practice evidence or explicit gaps. Preserve existing legacy mocks and learner attempt history, label historical reuse honestly, and audit or replace reused questions only under separately authorized safe coordination. Never count reused questions toward the original-only mock target. This correction supersedes earlier permissions to reuse topic-bank questions in mocks. Existing topic-first rules remain except the explicitly authorized parallel Eye and ENT mock-only scope, which must not interfere with ongoing topic authorship.


## Mandatory repository-wide conversational Roman Hinglish and complete-sentence retrofit — learner instruction, 28 November 2026

This is a binding language and teaching-quality gate for ALL existing and new chapters, all publishing, audit, explanation, metadata and website jobs, and all manual sessions. Use the Respiratory System concept notes as the learner-approved style benchmark, particularly `Chapters/Respiratory-System/Concepts/Day-01-Complete-Respiratory-Anatomy-Physiology.md`. Do not copy its medical content into unrelated chapters.

- Teach as if a friendly nursing teacher is explaining to a fresher in a real one-to-one conversation. Use simple everyday Roman Hindi mixed naturally with familiar English words, not Devanagari, stiff textbook English, literal translations or unexplained jargon. Retain necessary English medical terms and explain their meaning in ordinary words when first introduced. Explain the actual concept, not merely its definition.
- Use full, natural, grammatically complete sentences in every explanatory paragraph, bullet, numbered step and explanatory table cell. Include the subject, action and necessary reasoning. Prefer short connected paragraphs, one clear thought at a time. Use natural transitions such as "jab", "toh", "kyunki", "isliye" and "iska matlab hai". No disconnected pointers, sentence fragments, lists of keywords, arrow-only explanations or telegraphic notes as a substitute for teaching. Headings, navigation link labels, formulas, diagram labels, source titles, data values and brief memory aids may remain compact when supported by a full explanation elsewhere.
- For concepts, explain what it means, how normal physiology works, what changes and why, what the patient may experience, how assessment findings relate to the mechanism, what the nurse should do and why, and relevant precautions or escalation. Use practical examples and simple analogies where useful without distorting clinical facts. Do not remove medical depth, clinical distinctions, safety context or exam-level reasoning simply to make language easier.
- Apply this throughout Concepts, chapter README and every learner-facing index, topic introductions, revision, clinical examples, nursing management, embedded question explanations, MCQs, mock tests, PYQs, imported practice and website-rendered study explanations. Navigation prose and learner instructions must also be natural complete Hinglish sentences. Keep standard English medical headings, source titles and functional link labels where useful. Do not translate or rewrite English MCQ stems or any A/B/C/D options, exact historical question wording, answer keys, identifiers or evidence metadata merely for style.
- Every MCQ answer must remain hidden in its existing Markdown details block, with the correct option and a detailed natural Roman Hinglish explanation of why it is correct, plus a separate detailed explanation for EACH of the three incorrect options. Explain the relevant mechanism or decision and why the distractor does not fit the question. Where helpful, explain when the distractor would be appropriate and how to distinguish it in an exam. One-word verdicts, "wrong because incorrect", restating an option, shorthand and fragments do not pass. Add a useful exam clue in a complete sentence where appropriate. Keep difficulty, priority, provenance, verified clinical references and dedicated MCQ video evidence or explicit gaps.
- Example of unacceptable prose: "Alveolar inflammation. Fluid accumulation. Impaired gas exchange. Hypoxia." Required style: "Hamare lungs ke andar chhoti-chhoti hawa ki thailiyan hoti hain, jinhe alveoli kehte hain. Jab pneumonia ki wajah se inmein inflammation hota hai, toh fluid jama ho sakta hai. Is wajah se oxygen ko blood tak pahunchne mein dikkat ho sakti hai. Isliye nurse patient ki breathing aur oxygen saturation check karti hai." The example illustrates style, not a complete disease lesson.
- Retrospective correction is mandatory, not only a rule for new files. Work chapter by chapter in the existing curriculum order, resume from a verified file-level checkpoint and coordinate with the responsible owner before editing claimed scopes. Each owner should apply the standard to its existing and new content within its authorized scope. Audit all learner-facing Markdown files and record separately which concept/index/revision files and which numbered question explanations have been actually reviewed and repaired. Read explanations as if teaching aloud. A sample check, language detector, introductory paragraph or rule-file update alone does not certify a file or chapter. Retain existing audit requirements and record outstanding gaps honestly.
- Style-only corrections must preserve English stems/options, correct answers, question numbers, anchors, attempt history, counts, links, images, diagrams, hidden blocks, source evidence and other jobs' changes. If a clinical defect is found, verify it independently and use the existing corrective audit procedure. Never bulk-translate questions, inflate inventories, regenerate entire banks, force-push, or overwrite another owner's work. Follow all claim, checkpoint and safe publication rules, verify exact remote readback, and continue from the first incomplete file. Never mark the whole repository complete until every chapter's applicable material has actually passed the audit. Do not use semicolon punctuation in newly authored learner-facing prose, while preserving original questions, URLs and technical syntax.


## Priority-thirteen dedicated chapter lane — 28 November 2026

Follow the new lane-specific throughput correction in both SKILL.md files: 20 originals per meaningful topic, target five topics and 100 originals per run, then ten original-only 120-item chapter mocks at two per run, then source-traced PYQs. Finish one unclaimed chapter before advancing. Preserve other owners, established higher targets in other lanes, learner identities and existing automations. The canonical skill governs quality and coordination.

## Batch-policy reconciliation (PR36)

The priority-thirteen lane's 20-original minimum per meaningful topic and five-topic/100-original target are execution targets, not limits or permission to weaken validation. Keep expressly assigned higher targets in other lanes. Record partial validated batches and the next unfinished topic rather than padding. Check open and draft PRs as well as current claims before reserving scope. In the historical-question phase include relevant publicly evidenced Military Nursing Service and military staff nurse examinations within the existing India-wide research scope. Preserve all earlier quality, evidence, ownership, learner-history and automation requirements.

## Latest learner correction — content-first creation, 28 November 2026

For forward content-creation sessions, prioritize actual new question authorship and commits rather than repeated retrospective audits. Select the lowest actual MCQ, mock and PYQ coverage among unclaimed priority chapters after checking current claims, chapter files, recent activity and open/draft PRs, including planned workstreams. Never interrupt another owner or regenerate a staged bank. Finish one selected chapter before advancing. Preserve all five hourly automations and the separate audit jobs. This correction changes sequencing, not clinical accuracy, evidence integrity or safe publication requirements.

- Author 20 genuinely distinct original questions per meaningful topic, targeting five topics and 100 originals per run. A finished 20-question bank should not wait merely for an earlier 30–40 target. Preserve higher established totals. Prioritize HP staff nurse/HPRCA/HPSSC and NORCET/AIIMS/PGIMER exam-standard questions, with a useful mix of explicit Easy, Medium and Difficult labels and realistic clinical application. Keep four plausible English options, hidden answers, four individual detailed conversational Roman Hinglish rationales, exam clues, priority and honest source metadata. Research authoritative clinical sources while writing.
- Complete topic-wise MCQ banks first, then ten chapter-only original-exclusive mocks of 120 questions each, targeting two complete tests per run, then source-traced previous-year practice mapped to its actual topic. Include AIIMS NORCET, PGIMER, HPRCA/HPSSC, military and other state/central staff nurse exams. Keep verified historical evidence separate from original practice and label adaptations and recalls honestly.
- Perform concise incremental checks of the NEW content for clinical correctness, distinct objectives, four-option/key alignment, format and sources while authoring. Do not repeat unchanged historical audits, run audit-only content sessions or block creation on retrospective review. Dedicated audit jobs retain their responsibilities. If an independent review or shared navigation release gate is outstanding, record it once and continue isolated new content commits where ownership allows. Do not bypass mandatory integration checks or count drafts as live.
- Put content in descriptive chapter-local MCQs, Mock-Tests and Previous-Year-Questions files, preserving existing IDs, learner history, claims and current chapter structure. Commit finished batches safely, verify exact remote readbacks, report new committed and live counts separately and record the next unfinished topic. Release only your own claim. Continue the same chapter next run. No force pushes, invented sources, duplicate questions or unsupported completion claims.

## Latest learner rule — repository-wide Easy/Medium balancing (28 November 2026)

This rule applies to all chapters, manual sessions and publishing lanes and supersedes earlier preferences for predominantly Medium/Difficult or harder new practice. Existing clinical, ownership, provenance, original-only mock, learner-history and safe-release rules remain binding. Preserve all five hourly automations and separate audit responsibilities.

- Target approximately one-third each Easy, Medium and Difficult among completed topic-bank originals. Easy means foundational recall or routine nursing knowledge, Medium means straightforward nursing application, common clinical scenarios or calculations, and Difficult means syllabus-relevant multi-step clinical reasoning. Never use obscurity or specialist-level material merely to raise difficulty. The distribution is a learner-selected practice target, not an official examination quota. Research against INC curriculum and AIIMS NORCET, HPRCA/HPSSC HP staff nurse and other Indian state/central staff nurse exam scope.
- For the dedicated balancing lane, begin at the first chapter in the existing curriculum index (Nursing Foundations), work topic by topic in order, temporarily defer claimed or overlapping scopes and revisit them before declaring completion. Count existing labels per meaningful topic as a brief incremental check, not a retrospective audit. Add only genuinely new Easy and Medium questions during the balancing phase, ordinarily 5–6 per deficient topic per pass and up to 100 per run. Allocate by actual deficits, not a fixed 50/50 split. Aim for 15–20 distinct originals per topic where appropriate (15 = 5/5/5, 18 = 6/6/6, 20 = 7/7/6). Seven of each is 21. Preserve larger existing banks and higher established targets, and add beyond the initial target where needed to correct imbalance. Do not delete, relabel without evidence, or duplicate existing questions to force ratios. Record outstanding deficits honestly, including topics needing Difficult items later.
- All new complete 120-question chapter mocks must contain exactly 40 Easy, 40 Medium and 40 Difficult independently authored mock-exclusive questions. During Easy/Medium balancing, author only the deficient Easy/Medium portions and keep incomplete mocks staged, unless sufficient distinct Difficult mock-exclusive questions are already available for that same test. Never reuse topic-bank questions or other mocks. Preserve published mock identities, scoring, attempts and history. Balance legacy mocks through safe separately coordinated additions or successor tests rather than silently changing completed attempts.
- Keep English stems and four English options, visible difficulty and priority, honest original-practice provenance, hidden correct answer, four individual full-sentence conversational Roman Hinglish rationales, exam clue and specific verified authoritative references. Retain dedicated MCQ-practice video evidence or explicitly record gaps. Compare new stems and substantive learning objectives against existing banks, concepts, mocks, PYQs and overlapping staged PRs. Check current claims and reserve exclusive scope before writing. Do not repeat historical audits in the content lane. Commit actual validated content in chapter-local packages, verify exact remote readbacks, distinguish staged from live, record counts by difficulty and next unfinished topic, and release only your own claim. Independent review and mandatory publication gates still apply.

## Latest learner instruction — release-first publication (29 November 2026)

This instruction supersedes earlier publication sequencing and optional independent-approval waiting rules in all repository guides, checkpoints and manual publishing lanes. The learner explicitly authorizes merging existing publication-ready PRs without waiting for a separate human approval that is not required by branch protection. Select the safest ready PR first and continue with other eligible PRs, prioritizing actual publication and visible MCQ inventory growth. Do not restart completed audits, repeat unchanged source or content reviews, or run broad retrospective audits as a prerequisite for a ready release. Record unresolved optional evidence/reviewer gaps honestly once; lack of optional independent review is not, by itself, a release blocker. Learner publication authorization is not independent clinical certification.

Retain a concise release preflight: respect active ownership and scope; reconcile overlapping changes without deleting content or history; resolve known material clinical/key defects, unsafe guidance, duplicates that would inflate counts, broken links and incomplete scored mocks; require passing applicable CI and respect actual branch protection. Use targeted corrections only for concrete problems. A draft label alone is not a reason to wait if the actual content is ready. Preserve incomplete material outside scored inventory and distinguish practice, historical adaptations and original questions. Never invent approvals, clinical validation, counts or sources. Do not force merge failing or conflicting changes or disable tests. Superseded or redundant PRs must be reconciled or closed only after verifying their intended changes are already retained. Preserve current learner identities, personal performance, navigation, concurrent sessions and all five hourly automations. After each eligible content merge confirm successful production and automatically derived exact Home/Library total and five category counts plus README inventory. Report staged and live counts separately. Do not redo a completed production verification absent a new relevant deployment.


## Latest learner instruction — continuous 120-question production (29 November 2026)

This is the current learner-authorized forward production instruction. It supersedes conflicting earlier 100-question/one-third difficulty targets, content-lane sequencing, and optional approval waiting rules. Retain mandatory CI, branch protection, clinical correctness, provenance, active scope ownership, learner history, existing content and all five automations. Do not modify automation schedules or other owners' claims.

> Continue actual HP Staff Nurse, HPRCA, AIIMS NORCET and All India Staff Nurse content production from the latest verified GitHub checkpoint.
>
> Select chapters with the least MCQs, Mock Tests and Previous-Year Questions.
>
> Research nursing books, MCQ websites, official examination papers, PDFs, answer keys and YouTube across all Indian states and Union Territories.
>
> Generate 120 genuinely distinct original MCQs per standard cycle: 45 Easy, 45 Medium and 30 Difficult. Difficult questions must not exceed NORCET Mains level.
>
> All questions and answer options must be in English only.
>
> All explanations must be in detailed, beginner-friendly Roman Hinglish using simple layman language. Explain all four options individually, the underlying concept, clinical importance, common examination confusion and memory tricks.
>
> Add actual examination name, year, shift and question number wherever verified. Distinguish officially verified PYQs, reported PYQs, adapted questions and original practice questions.
>
> For authentic PYQs, add the actual original examination paper or PDF link and official answer key directly inside the question explanation.
>
> If the official paper is unavailable, add the actual website, book, PDF or video source from which the question was obtained. Clearly label its provenance.
>
> Search YouTube for exact-question explanations, examination paper discussions, MCQ practice and related concept videos. Add verified video titles, channels, direct links and timestamps inside the individual question explanation.
>
> Continuously expand MCQs, distinct mock-exclusive questions and authentic available PYQs.
>
> Prevent exact, semantic and cross-category duplicates across the entire repository and active PRs.
>
> Populate the existing Notes & References section with properly formatted responsive tables containing academic references, original examination papers, answer keys, alternative question sources, YouTube explanations, practice videos, MCQ websites, revision notes, related mocks and PYQs.
>
> Follow the mandatory strategy:
>
> RESEARCH → GENERATE → DEDUPLICATE → VALIDATE ONCE → COMMIT → PUSH → PR → MERGE → DEPLOY → UPDATE COUNTS → REPEAT.
>
> Do not repeat completed audits, regenerate existing content, wait unnecessarily for optional approvals or accumulate unpublished drafts.
>
> I explicitly authorize eligible PR merges.
>
> Preserve clinical accuracy, required CI, existing content, learner history, concurrent sessions and all five automations.
>
> Verify actual Home, Library, MCQ, Mock Test, PYQ, chapter and GitHub README counts after every successful deployment.
>
> Continue selecting the least-covered chapters until all documented coverage goals are achieved.
>
> Perform actual work and provide the latest verified continuation checkpoint.

Implementation: prioritize actual deployed chapter deficits while excluding active or staged overlapping scopes. Continue from prior validated partial batches, never pad a batch or fabricate citations, exact-question matches, historical evidence, video timestamps or deployment results. Use original wording for new practice and lawful source attribution for historical questions. Keep the original-only mock-exclusive pool separate from topic practice and PYQs. Distinguish a slot count from a unique-question count. The difficulty distribution is a learner-defined standard cycle, not an official exam quota. Preserve existing coverage goals and question identities. Where a reliable original paper, answer key or exact-question video is unavailable, explicitly record the missing evidence and supply verified relevant alternatives without claiming equivalence. Validate new or changed material once, with targeted fixes and mandatory CI, not repetitive historical audits. Report partial cycles and actual remaining counts honestly. No automatic claim of independent clinical certification.

## Evidence-weighted coverage — reconciled PR69/70 (29 November 2026)

The latest learner instruction in merged PR93 takes precedence: normal new-topic cycles are 120 distinct originals (45 Easy, 45 Medium, 30 Difficult), selecting the least-covered eligible chapters. The older 100-question and one-third normal-batch targets in PR69/70 are superseded. Retain the dedicated deficit-led balancing lane and existing original-only mock requirements insofar as consistent with the latest learner instruction; preserve learner identities, content and all five automations.

- Twenty distinct originals per meaningful topic is a baseline for the priority-chapter initiative, not a cap. Preserve higher established targets. Allocate extra depth to genuine curriculum objectives and demonstrably high-yield topics without padding or duplicating questions.
- For historical exam-frequency claims record exam, year/shift if verified, paper authority, direct source, item/page locator or verified timestamp, topic and count of unique observed items. Deduplicate mirrors and recalls, state the denominator of accessible papers or questions and the limits of the inspected sample. If frequency is not established, label priority as curriculum/clinical editorial judgment, not verified historical frequency.
- Distinguish official verified PYQs, reported recall, source-based adaptations and original practice. Use verified question-level video mappings or explicit evidence gaps, retain authoritative clinical sources, and never invent metadata. Retain the latest release-first preflight and required CI without restarting completed audits or waiting for optional approval.

## Latest learner instruction — validated direct-main publication and next-batch action (29 November 2026)

For routine nursing educational content production, the learner explicitly authorizes direct, non-force publication to `main` where actual repository permissions and enforceable rules allow. This supersedes only conflicting earlier optional feature-branch, PR, review, approval and merge sequencing for new routine content. Existing eligible PRs may still be published safely. Preserve mandatory clinical checks, applicable CI/build and deployment gates, existing learner history, all five automation schedules and other owners' claims. This is not a waiver of security protections or authorization to bypass failing checks.

RESEARCH → GENERATE → DEDUPLICATE → VALIDATE ONCE → RUN ACTUAL REQUIRED BUILD → DIRECT COMMIT TO MAIN → DEPLOY → VERIFY COUNTS → NEXT BATCH.

Use the existing 120-original standard cycle: 45 Easy, 45 Medium and 30 Difficult, with the maximum difficulty at NORCET Mains level. Select the least-covered eligible chapter based on actual MCQ, distinct mock and PYQ coverage, and preserve existing chapter targets. Retain English stems and options, detailed beginner-friendly Roman Hinglish option rationales, exam clues, honest exam labels, original question-paper and answer-key links or actual alternative source, verified question-specific YouTube links/timestamps where available, related concept/practice videos and structured Notes & References tables. Keep mock-exclusive originals distinct, prevent exact/semantic/cross-category duplication and never invent historical evidence. Classify genuine PYQs by their actual difficulty.

Before any content ref update, pin the current main SHA, reserve disjoint scope, run the repository's applicable actual build/validation commands on the complete candidate tree, and reconcile any newer main changes. Use atomic fast-forward updates with an expected-head guard. If the build environment is unavailable or required checks fail, preserve the candidate outside live scored inventory and report the exact blocker. Do not claim a build passed when it did not execute. Do not force-push, change workflow protections or overwrite concurrent content. Once publication succeeds, verify production and synchronize exact Home, Library, category, chapter and README counts. Distinguish committed, deployed, unique and slot counts. Avoid repeated unchanged audits and optional approvals.

At the end of a fully verified 120-question cycle, provide a functional action labelled **Start Next Batch — 120 MCQs** that submits the latest verified checkpoint and selects the next eligible chapter. For incomplete generation, build, commit, deployment or count synchronization, provide a functional action for the exact pending step instead, with a copyable continuation instruction if buttons are unavailable. Continue until documented coverage goals are met within actual execution limits. Do not claim background execution or modify existing automations without separate explicit authorization.


## Mandatory learner video UI and study priority rule — 29 November 2026

Read `.github/VIDEO-UI-AND-EXAM-PRIORITY-RULES.md` before video research, UI, publication or priority metadata work. Keep icon-led direct-video folders first and separate from theory/MCQ/PYQ study items, no YouTube search suggestions or generic card subtitles, prioritize relevant verified Indian exam-coaching videos, compact cards with counts beside titles and preserve progress/reset safety. Use four evidence-aware editorial importance levels distinct from difficulty and historical exam provenance. Preserve learner history and all five automations.
