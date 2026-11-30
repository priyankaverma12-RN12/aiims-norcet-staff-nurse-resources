# Renal Mock 01 Q075/Q076/Q078 — incremental cross-category release review

Non-live evidence only, reservation 7277174863. Existing proposal commit 084b7addd5929e1a3b7196c28cc7be7c698ebd2a and blob b09ac6760b25428ac91c1d6f43d5694a17afd9b6 directly read and preserved. Original owner 7271825633 retains selection. No new scored question or alteration of the selection manifest.

## Clinical verification

- Q075 Easy/B: MSKCC neobladder patient education https://www.mskcc.org/cancer-care/patient-education/about-your-bladder-surgery-neobladder direct HTML lines 537–548 confirms withholding Kegel contractions while Foley remains in place. The question correctly limits this instruction to the postoperative plan; preoperative exercise teaching is separate.
- Q076 Easy/C: KDIGO living donor guideline recommendation 19.2 https://kdigo.org/wp-content/uploads/2026/04/KDIGO-2017-Living-Kidney-Donors-Guideline.pdf direct extracted text lines 864–870 and 3645–3651 includes annual albuminuria alongside BP, BMI, creatinine-derived eGFR, lifestyle and psychosocial review. Attempted screenshot index 12 failed because PDF exceeds service size limit; no visual PDF verification claimed. Corroborating indexed PMC7274294 application article. Annual minimum, individualized follow-up where clinically indicated.
- Q078 Difficult/D: indexed case report https://pmc.ncbi.nlm.nih.gov/articles/PMC11780709/ and case-control study https://pmc.ncbi.nlm.nih.gov/articles/PMC7585512/ support a possible neobladder-vaginal fistula after reconstruction with continuous urine leakage. Direct PubMed39885846 returned CAPTCHA, so evidence is indexed rather than direct full text. Clinical suspicion supported, not definitive diagnosis. However semantic HOLD below overrides clinical support.

## New comparison scope

Nine published banks directly retrieved at production source 0c0d68d555a35f49481b2bca4a7c90c5c9150f3c. Counts from actual numbered headings.

| Bank | Headings | Blob |
|---|---:|---|
| Gynecological 11 pelvic floor | 30 | 6b41fdc76ebfddcc79b42bf81a4f99c7b6c4593a |
| Gynecological 11B prolapse expansion | 10 | 5e934e5b0f650e9222c0670b71d540a2d93a2643 |
| Gynecological 17 pelvic fistulas | 20 | 39aad156e0eea5975a622b5f4acf76a7f73a511a |
| Foundations 09A continence | 26 | 66a3a7334135ecadcde84053351f5572d9240ea0 |
| Foundations 09B catheter care | 24 | 0b5b0c94dd0726e487eaf7c3b7e8de8966c5ec26 |
| Renal 09B incontinence | 20 | 335e5df780a8294d4fa20a9b8665aeb20672dae8 |
| Renal 16E community risk | 20 | 1bfc63c62000da31b3e2c3126260cb62a0a6b7dc |
| Renal 15A transplant preparation | 20 | 0c9d44e196270dd65cbdace2ca755cee286bba7a |
| Renal 15E transplant follow-up | 20 | 4823df0d56ca2395a965a969500802530e1f6801 |
| Total | 190 | |

Q075: related Gynecological 11 Q14–17, 11B Q32–33, Foundations 09A Q8 and Renal 09B Q7 address exercise technique, duration, supervision or continence. None of these headings tests postoperative Foley-dependent timing. Easy supported, distractors C/D obvious but compatible with beginner level. Recommend owner adjudicate existing B proposal, pending global screen.

Q076: Renal 15E Q10 actual full block concerns new albuminuria in a transplant recipient and possible graft injury, not routine annual surveillance in a healthy living donor. 15A donor questions concern preparation, compatibility, consent and donation options. Prior draft Q085/Q086 distinction retained. Easy/C supported, no identical objective in this bounded screen. Recommend owner adjudicate.

Q078: HOLD despite clinical validity. Renal 09B Q5 (actual full stem/options/key) already asks for suspected urinary tract fistula in a woman with continuous vaginal leakage after pelvic surgery who still voids normally, contrasting stress incontinence and nocturnal enuresis. Gynecological 17 Q17 actual full block tests continuous leakage at rest versus cough-associated stress leakage. Q4 tests bladder-vagina communication. Adding neobladder reconstruction and a low residual does not create a sufficiently distinct decision when the answer remains fistula recognition from the same characteristic pattern. Proposed Difficult calibration is also weak: all competing choices are contradicted by explicit cues. Request original owner approve a genuinely different nursing objective, not a paraphrase; preserve same stable ID, Difficult quota and key D if possible. No new candidate authored here.

Prior 120 original draft headings and 40 published 14D/E screen reused, not repeated. Prior video searches and three item video gaps preserved, no fresh video claim. Global semantic and clinical clearance, owner selections, full assembly/build/CI/publication remain pending. No main, PR, workflow, learner-history or automation changes.
