# 📚 Dose units, concentration and reconstitution

**Study-ready, not studied.** [20 new original MCQs](../MCQs/07A-Dose-Units-Concentration-and-Reconstitution-20-MCQs.md) plus Group 07 Q1–4, Q14–17, Q19 and reserved Group 06 Q17 give 30 allocated. These numerical exercises are not patient-specific prescribing instructions.

[Chapter](../README.md) · [MCQs](../MCQs/07A-Dose-Units-Concentration-and-Reconstitution-20-MCQs.md) · [Previous Year Questions](../Previous-Year-Questions/07A-Dose-Calculation-Reported-Evidence.md)

<a name="units-and-dose"></a>

## 🔴 Units and dose

🔴 **MOST IMPORTANT.** A dose is the prescribed amount of medicine. Concentration describes how much medicine is present in a given volume. For example, 50 mg/mL means every 1 mL contains 50 mg of the drug. If the question asks for the amount of medicine, the answer may be in mg. If it asks how much liquid to draw into a syringe, the answer is in mL. Do not mix these units.

| Conversion | Value |
|---|---|
| 1 g | 1000 mg |
| 1 mg | 1000 micrograms |
| 1 L | 1000 mL |

Desired over have formula: **Required quantity = (ordered amount ÷ available amount) × supplied quantity.** First, make sure both amounts use the same units. If the supplied medicine contains 80 mg in 5 mL, relate 80 mg to 5 mL rather than assuming it contains 80 mg/mL.

Example: The order is 225 micrograms and the stock is 0.15 mg/mL. Divide 225 micrograms by 1000 to get 0.225 mg. Then 0.225 mg ÷ 0.15 mg/mL = 1.5 mL. Reverse check: 1.5 mL × 0.15 mg/mL = 0.225 mg, which matches the order. This check helps detect decimal errors.

If 2.4 mL of a 75 mg/mL solution was administered, the documented dose is 75 × 2.4 = 180 mg. Multiply to calculate mass from volume. Divide by concentration to calculate volume from mass.

[Practice Q1–6](../MCQs/07A-Dose-Units-Concentration-and-Reconstitution-20-MCQs.md#q1-an-authorized-prescription-requires-375-mg-suitable-whole-tablets-of-250-mg-and-125-mg-are-available-which-combination-delivers-the-dose).

<a name="reconstitution-and-labels"></a>

## 🔴 Reconstitution and labels

🔴 **MOST IMPORTANT.**

Reconstitution means mixing a powder with a product-approved diluent according to the specified instructions. The final volume and added diluent volume are not always equal because the powder itself may occupy space. Use the final concentration stated on the actual label.

Worked example: A fictional powder vial contains 2 g. The label states that adding 7 mL diluent gives a final volume of 8 mL. 2 g = 2000 mg. Final concentration = 2000/8 = 250 mg/mL. For a 625 mg order, the calculated volume is 625/250 = 2.5 mL. Using 7 mL would give the wrong concentration. For clinical preparation, independently verify compatible diluent, final concentration, storage, route, stability and sterile procedure.

If 1250 mg is required and each vial provides 500 mg in 2 mL, the concentration is 250 mg/mL and the needed volume is 5 mL. Two vials provide only 4 mL, so three vials are required. Dispose of unused contents from single-dose containers according to facility policy; do not assume they can routinely be reused.

Units and mEq cannot be directly converted to mg without a drug-specific definition. For a hypothetical stock of 400 units in 2 mL, 150 units = 150/400 × 2 = 0.75 mL. High-alert products require the correct device, concentration and authorized independent checks as indicated.

[Practice Q7–11](../MCQs/07A-Dose-Units-Concentration-and-Reconstitution-20-MCQs.md#q7-a-fictional-powder-vial-contains-2-g-its-manufacturer-states-that-adding-7-ml-diluent-produces-a-final-volume-of-8-ml-what-volume-contains-625-mg).

<a name="concentration-and-dilution"></a>

## 🟠 Concentration and dilution

🟠 **HIGH YIELD.**

w/v means weight per final volume. 1% w/v = 1 g per 100 mL = 10 mg/mL. This shortcut applies only to w/v, not to w/w or v/v.

| Given concentration | Conversion |
|---|---|
| 2.5% w/v | 2500 mg/100 mL = 25 mg/mL |
| 18 mg/100 mL | 180 micrograms/mL |
| Explicit 1 g/2000 mL | 0.5 mg/mL |

In a nonclinical exercise, make 20 mL at 8 mg/mL from a 40 mg/mL stock. The final mass must be 8 × 20 = 160 mg. A stock volume of 160/40 = 4 mL contains that mass. If volumes are additive and there is no loss, 16 mL diluent is needed. For real medicines, mathematical dilution alone does not establish safe preparation. Follow product instructions and pharmacy-approved procedures.

```mermaid
flowchart LR
 A[Stock: 40 mg/mL] --> B[4 mL stock = 160 mg]
 B --> C[Add 16 mL in hypothetical exercise]
 C --> D[20 mL final = 8 mg/mL]
 D --> E[Check: 20 x 8 = 160 mg]
```

Dilution conserves solute mass when there is no loss. The formula is C1 × V1 = C2 × V2. Keep C1 and C2 in the same units. V2 is the final volume, not the volume of added diluent. Avoid ambiguous ratio shorthand in medication orders. Verify the explicit concentration.

[Practice Q12–17](../MCQs/07A-Dose-Units-Concentration-and-Reconstitution-20-MCQs.md#q12-a-training-solution-contains-18-mg-in-100-ml-what-concentration-is-this-in-micrograms-per-milliliter).

<a name="rounding-and-safety"></a>

## 🔴 Rounding and safety

🔴 **MOST IMPORTANT.**

Rounding intermediate calculations too early can change the final dose. Example: 17/6 = 2.8333... mL. If the exercise asks for the nearest tenth, the answer is 2.8 mL. In practice, syringe markings, patient-specific dose tolerance and rounding policy determine how to proceed. A correct calculator result does not automatically mean a safe dose.

Combination medicines may contain the same active ingredient more than once. For example, 2 doses of 325 mg and 3 doses of 500 mg total 2150 mg. If the fictional daily limit is 2000 mg, this exceeds it by 150 mg. Arrange urgent clinical review if an actual excessive dose is suspected.

```mermaid
flowchart TD
 A[Read current order and actual label] --> B[Convert to matching units]
 B --> C[Calculate with units]
 C --> D[Check by reverse calculation]
 D --> E{Safe dose and measurable volume?}
 E -->|No or uncertain| F[Pause and clarify promptly]
 E -->|Yes| G[Required clinical and independent checks]
```

[Practice Q18–20](../MCQs/07A-Dose-Units-Concentration-and-Reconstitution-20-MCQs.md#q18-a-simulated-order-requires-17-mg-from-a-6-mgml-solution-the-exercise-explicitly-requires-rounding-only-the-final-volume-to-the-nearest-tenth-of-a-milliliter-what-is-the-rounded-result).

## ▶️ Sources and videos

| Section | Teaching | MCQ practice |
|---|---|---|
| Units and desired over have | [RegisteredNurseRN formula method](https://www.youtube.com/watch?v=hQY4otRR4TA), indexed description | [Ritika Mam drug dose calculation MCQ session](https://www.youtube.com/watch?v=b6CtL33WFQQ), general numerical session, indexed description only |
| Reconstitution and concentration | [Open RN chapter 5](https://www.ncbi.nlm.nih.gov/books/NBK593207/), written worked examples | Same general session lead, exact concept coverage pending |
| Dilution and rounding | [OpenStax Dosing](https://openstax.org/books/clinical-nursing-skills/pages/11-2-dosing), written reference directly retrieved | Specific MCQ video pending |

[OpenStax Pharmacology for Nurses](https://openstax.org/books/pharmacology/pages/2-4-dosage-calculations) indexed. [Open RN newer Math Calculations](https://www.ncbi.nlm.nih.gov/books/NBK596732/?report=classic) indexed, direct retrieval failed. Video descriptions indexed but direct question-session open failed. Actual channel, exact concept-specific coverage and playback pending. No invented timestamps. [Reported exam adaptations](../Previous-Year-Questions/07A-Dose-Calculation-Reported-Evidence.md).


## ▶️ Question-level practice and historical evidence recheck — 27 November 2026

- Units and dose: **[🟣 AIIMS NORCET 11 September 2022 — related calculation concept only](https://testbook.com/question-answer/the-drug-prescription-is-20mcg-available-dose-for--6320757f33461993ecaf6e27)** and **[🟣 AIIMS Bhatinda Nursing Officer 29 September 2019 — related calculation concept only](https://testbook.com/question-answer/lactulose-20-gm-is-to-be-administered-to-a-patient--61765238277fdc0fd9b895d2)**. The latter has an intermediate arithmetic typo. Its displayed answer is consistent with the stated inputs. Neither report authenticates the original practice scenarios or an official key.
- [RegisteredNurseRN dosage calculations](https://www.youtube.com/watch?v=hnzZKY8SGbE), existing description-qualified mapping in the question bank for Q1,2,4,5,7,9,12,20. Q3,6,8,10,11,13–19 retain specific gaps. Earlier general practice links are supplementary only. Exact question playback and timestamps remain pending.
- [Mission High — Tarun Sir drug dose calculation MCQ session](https://www.youtube.com/watch?v=cxa4BaV2m8A), indexed general MCQ-practice description, direct opening failed. No additional specific question coverage credited.
