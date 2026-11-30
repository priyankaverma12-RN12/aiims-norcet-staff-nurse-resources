# Learner-approved video library, compact cards and priority labels
**Recorded:** 29 November 2026. Applies to every chapter and website view, future content production, video research, publishing, metadata and audit jobs. Preserve question identity, evidence and learner history.

## Video library and presentation
- Keep a clearly separate, collapsed-by-default video folder at the top of Theory, MCQ practice, and Previous-year questions, ahead of text or question resources.
- Use a recognizable red YouTube play icon at the folder, topic and direct-video link levels. Show a visible chevron for disclosure controls, with keyboard-accessible native details/summary.
- Use distinct compact type chips: Theory video (blue), MCQ video (purple), Reported PYQ discussion (amber), and clearly named coaching publisher (teal) where identified. Keep the question bank itself visually separate from video practice. Do not turn video views into question or completion credit.
- Remove automatic YouTube search links, suggested search terms and “Find more videos by topic” from the learner UI. Never publish search results as videos. Render a short empty state when no direct video exists. Remove generic playback disclaimers, repeated “existing topic-linked reference” text and duplicated original-topic links from video cards. Preserve underlying reference notes and evidence, with honest compact reported-PYQ labels rather than claiming official authentication.
- Only use real, specific, topic-relevant video links. Research title, channel, description/chapters/transcript/playback when available, direct watch link, clinical relevance and question mapping. Record missing evidence in research notes. Never invent timestamps or official historical provenance. External links are sufficient; no iframe embedding needed.
- Prefer suitable, exam-focused videos by Indian NORCET, HPRCA/HP Staff Nurse, PGIMER, RRB, ESIC and other nursing recruitment coaching providers. Put verified matching coaching sources above other teaching sources within each section. Prefer relevance and clinical correctness over popularity; use authoritative clinical or other teaching sources when a suitable coaching video is unavailable. A video by a coaching source is not proof of an official PYQ. Preserve all existing distinct eligible video links. Treat publisher names matched from saved titles as title-level indications, not independent channel verification.

## Initial coaching research shortlist (not a popularity ranking)
These providers advertise relevant Indian nursing competitive-exam courses. This is a starting shortlist, not a comprehensive or ranked survey.
| Provider | Source for course/channel identity |
|---|---|
| Nursing Wallah by PW | https://www.pw.live/nursing |
| Utkarsh Nursing Classes | https://www.youtube.com/channel/UCiKEBdOKmGyluNl0-w4PzYA |
| Nursing Next Live / NNL ONE | https://www.nursingnextlive.com/ |
| NPrep Nursing Classes | https://nprep.work/ |
| Mission High Nursing Classes | https://www.missionhighpublication.com/ |
| Adda247 Nursing | https://www.adda247.com/nursing/live-classes-study-kit |
| Concept RNA | https://conceptrna.com/courses/ |
| LNN Academy | Discovery lead; exact channel and relevant video must be independently verified before attribution. |
| RJ Career Point | Discovery lead: https://www.youtube.com/watch?v=J0p6JAYL0wE ; identify specific publisher and content before adding. |
Continue discovering other appropriate providers including local HP exam preparation. No forced promotional ranking or subscriber claims without evidence.

## Compact study cards
- Keep available-question counts alongside titles, align status chips on the right where feasible, reduce unnecessary vertical stacking and card padding. Retain readable titles, coverage counts and progress bars.
- Maintain accessible 44px actionable targets and responsive 320/360/390/430px layouts. Avoid horizontal overflow and preserve light/dark theme contrast.
- Mark done is reversible. Reset is distinct: it clears answered-question coverage and revision reminders in scope, not just manual completion. Keep the reset action compact, with an accessible label, tooltip and existing confirmation; retain saved results, bookmarks and daily history safeguards. Do not silently remove reset or change its semantics.

## Four editorial importance levels
- Red: Most important.
- Orange: Very important.
- Blue: Important.
- Neutral slate: Basic.
Use these labels across chapter, topic, and question views wherever justified. Keep importance separate from difficulty (Easy/Medium/Difficult), resource type, exam provenance and progress. Render existing priority labels in place, not a duplicate row. Preserve original meaning and evidence. Label a chapter-level clinical/curriculum judgment as editorial, not measured exam frequency. Assign topic priority only from explicit topic metadata or documented rationale. Do not inherit chapter priority to all questions or invent priority for unassessed material. Every chapter must have exactly one of the four simple labels. The explicit 36-chapter mapping in website/progress.js is a suggested study order, not official exam weightage. Check chapter-directory coverage in regression; assign new chapters a justified label before publication. Avoid jargon such as High yield and Foundation in learner-facing badges; accept older source metadata and normalize it on display. Basic means foundational knowledge, not optional material. Add explicit document-level **Priority:** metadata when a topic-level judgment has been documented.
- Authenticate actual exam-frequency claims with deduplicated official paper/question evidence and denominator; never make up frequency or marks weight.
- Preserve question wording, options, answers, rationales, anchors, saved attempts, bookmarks and history. All five automations stay unchanged.
- Execute actual required build/regression checks and verify published UI after deployment. Keep candidate status distinct from live. No test bypass or duplicate PR.


## Learner update — mock-first, PYQ-second, topic MCQ-third coaching coverage (30 November 2026)
- Primary goal: cover every existing subject and meaningful syllabus topic with relevant public coaching-led MCQ practice, previous-year-question discussion, and essential theory videos. The priority is exam-question practice, not accumulating theory-only links.
- Allocate research effort 40% mock-test solving, 40% previous-year-question discussion, 20% topic-wise MCQ practice, in that priority order. Theory is supplementary only and has no separate allocation. Clinical safety, provenance and genuine coverage take precedence; never pad with weak or duplicated material.
- Work first on the most/very important chapters and topics, then all remaining important and basic chapters. Within each priority tier prioritize missing mock-solving resources, then authentic or clearly labeled reported PYQ discussions, then missing topic-wise MCQ practice. Address genuine zero-coverage gaps in Neurological System and Communicable and Tropical Diseases early. Preserve all earlier evidence and held leads. Use actual official syllabus and source-traced exam evidence, not invented marks or frequency.
- Research public channels, playlists and archived lessons of established Indian nursing coaching institutes, including HP/HPRCA and regional staff-nurse preparation. Use the provider register and gap baseline in [COACHING-VIDEO-COVERAGE-PLAN.md](COACHING-VIDEO-COVERAGE-PLAN.md). Expand it as new sources are verified. Provider identity alone does not verify a video or its questions. Never claim an exhaustive list of all providers.
- For each meaningful topic seek relevant mock-solving resources, reported/verified PYQ discussions where available, and distinct topic MCQ videos. Add theory only when needed for clinical understanding or question explanations. Expand to all additional useful distinct eligible lessons across providers; not a maximum. Use one direct video ID per relevant topic/category, with topic-specific publisher markers when supported. A relevant segment may be mapped in a different chapter only when a genuine coverage gap is filled and global ID remains counted once. No arbitrary copying of long general marathons to every topic. Preserve timestamp evidence in source notes.
- Report separately: verified distinct video IDs, reference placements, chapter coverage by type, topic coverage by type, and held/unavailable material. Do not mark topic complete just because its chapter has a link. Coaching discussion about prior exams is reported unless the exact official question, exam/year and answer evidence are authenticated. Keep all three types separate, no automatic search links, no paid/private-content circumvention, no promotional/filler/duplicate videos. Use independent clinical references and record review limitations.
- Keep existing priority labels, learner history, saved answers, bookmarks and five schedules intact. Do not change permanent UI or existing question files during isolated video additions. Coordinate concurrent owners, require actual candidate CI and published verification. Do not create parallel duplicate PRs or repeat completed audits.


## Mandatory learner priority override — 30 November 2026

For all content expansion, exam research and supporting video discovery, allocate effort **40% mock tests (first), 40% previous-year questions (second), 20% topic-wise MCQ practice (third)**. Complete existing eligible mock banks and prioritize chapters with zero published mocks. Research, authenticate and prepare usable previous-year questions next, preserving exact source and evidence classifications. Then expand genuinely deficient topic-wise original MCQ practice. Theory and clinical references are supporting resources only, with no separate percentage allocation. Apply the same priority to coaching-video research: mock-solving sessions, PYQ discussions, then topic-wise MCQ practice. Preserve useful existing theory resources. These are work-effort priorities, not forced publication quotas or official exam weights. Never pad with duplicates or fabricate PYQ provenance. This latest rule supersedes earlier 60/25/15, 40/30/20/5/5 and conflicting topic-first work-order instructions. Existing difficulty distributions, clinical and semantic review, complete mock-only originality, owner coordination, required CI and verified production remain mandatory. Preserve learner history, existing content, UI and all five automations. Do not modify automation schedules or configurations under this rule.
