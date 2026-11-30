# Mental Health Mock 01 — Q043 R2 incremental release evidence

Non-live evidence only, reservation 7276462824. Exact existing proposal blob b7bdeca9d917e35fc72630483d874499c5fb06f2 retrieved and unchanged. Preserve R1, Q044 R2 and all other proposals. No new question or owner selection.

## Incremental comparison

Seven previously unscreened published banks fetched at main 9491546a547c5f9f5d282ff89fbb6b5ebf65cdc3. Actual numbered headings:

| Bank | Headings | Blob |
|---|---:|---|
| MH 01 Mental Status Examination | 30 | 607754c118c9354e000946125ea57170230e9813 |
| MH 02A Psychiatric History Taking | 30 | 863967c89a8d2c76064b4ab048ae6d875851c292 |
| MH 02B Psychosocial Assessment | 30 | ac73a7c9d4d2208c4f86b583864198b2f7f3bed8 |
| Psychology 04 Learning and Conditioning | 20 | 9a98048770388245e4cb3e598155871af458314b |
| Psychology 05 Motivation and Emotion | 16 | 10af6cb500ca82fc57a5b2f5cbd7b99a7d486ced |
| Psychology 09 Social Change | 24 | a56766c5cc7031a55da2f9b6a63e9f880c241c11 |
| Psychology 11 Stress and Adaptation | 24 | 4a5d8cf2e6a85f8e93e5faa8010ea5c57a70b4ee |

174 numbered headings plus full-text targeted terms gambling, aripiprazole, compulsive/impulsive, financial, mania and medication change. No specific aripiprazole/gambling objective found. Five closest blocks reviewed: MH01 Q4 thought form, Q19 neutral documentation of incongruent affect, MH02A Q9 corticosteroid-associated insomnia chronology, Q27 practical social-history barriers, Psychology11 Q2 acute vs chronic stressor. Q9 is the closest general medication chronology objective. Q043 R2 additionally requires recognizing drug-specific harmful urges, differentiating illness-related behavior and timely coordinated harm and prescriber review. The generic chronology overlap must still be adjudicated globally. Reuse prior 120 Cycle02/140 Pharma-GI heading screen b02345d482dae655a46878187bdb16854b885953. No exhaustive semantic clearance.

## Clinical and difficulty disposition

Direct US DailyMed section 5.7 lines 641–644 retrieved on 30 November 2026:
https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=0cf6655e-d59a-4ebd-9698-195cad2adbd5&type=display

The label supports new harmful compulsive urges, possible underlying illness contribution and prescriber-led treatment review. Recent separate product-label indexed corroboration:
https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=a280fe6a-18c7-48d1-bbfb-b6d7c7b58cf3&type=display

A is clinically supported. B contains useful harm assessment but defers relevant review, C considers mood but prematurely attributes behavior to an episode, D documents timing but overstates causation. The revised competing plans support Medium calibration more credibly than R1. Original-owner selection and final calibration remain mandatory. No new video search or timestamp claimed for the unchanged item; prior explicit gap retained.

## Separate published key defect discovered during comparison

MH 02A Q27 at the exact blob above (also fetched again from current default branch) incorrectly marks C as correct, while the explanation supports B. A is blame, B asks about access to medicines, food and follow-up, C asks why the patient failed to save money, D omits financial history. Correct key should be B. The incorrect-option rationale for B also refers to blaming a relative rather than its actual option. Proposed minimum correction: change key to B with exact option text, replace the B incorrect rationale with a C incorrect rationale explaining that blame does not clarify practical barriers. Preserve stem, all options, position/identity, existing history and other question blocks. Merck professional psychiatric assessment social-history table explicitly includes financial stability and healthcare access:
https://www.merckmanuals.com/professional/multimedia/table/initial-psychiatric-assessment
This is a separate live-bank correction requiring coordination and actual build/CI/deployment, not a new question or a modification by this evidence lane. Do not silently alter learner attempts.

## Release status

Actual PR149 run 46405072411/job141801209185 directly returned completed success for all eight steps, including candidate build and desktop/mobile browser integration. Q095 owner hold remains, and subsequent concurrent PR157 merge advanced main to 0c0d68d555a35f49481b2bca4a7c90c5c9150f3c per checkpoint7276470085. Recheck exact current base before merge. No new full mock release or new production count by this lane. Existing production 46401286084 and root README confirm 23752 active slots, 6248 remaining. Preserve all five automations, learner history, PR149/150/155/157 owners and Kerala source research.
