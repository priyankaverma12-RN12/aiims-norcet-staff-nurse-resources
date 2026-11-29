# Cycle 02 Bank 10 — Clinical Information Systems and Data Integrity (24 candidates)

**DRAFT — excluded from scored inventory.** 24 original English practice questions (9 Easy, 9 Medium, 6 Difficult), 96 individual Roman Hinglish option rationales. India nursing recruitment-oriented editorial practice, not actual PYQs. HL7 R4 resource terminology is specified where relevant; general SAFER principles are technical guidance, not Indian statutory duties. Sources: [HL7 R4 resource types](https://hl7.org/fhir/R4/codesystem-resource-types.html), [ABDM ServiceRequest profile](https://www.snomedctnrc.in/ndhm/fhir/r4/StructureDefinition-ServiceRequest.html), [2025 SAFER guides](https://healthit.gov/clinical-quality-and-safety/safer-guides/), [WHO data quality toolkit](https://www.who.int/data/data-collection-tools/health-service-data/data-quality-assurance-dqa). Related [Using Information in Healthcare Management — BSc Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok) and [Hospital Management System — Nursing Informatics](https://www.youtube.com/watch?v=Hda45EbK_z4) indexed publisher descriptions; exact item/timestamp and playback unverified. [Kerala PSC Staff Nurse Grade II 2025 official exam listing](https://keralapsc.gov.in/staff-nurse-grade-iinurse-grade-ii), [official final key listing](https://www.keralapsc.gov.in/staff-nurse-grade-iinurse-grade-ii-0), and HPRCA archive are research leads only: no authenticated item match established.

### Q17. Which information-system component is specifically intended to link records associated with the same individual across participating clinical applications?

**Question ID:** INF-C02-017 | **Difficulty:** Easy | **Priority:** High | **Topic:** Master patient index | **Provenance:** Original practice

- **A.** Printer queue
- **B.** Master patient index
- **C.** Medication stock ledger
- **D.** Display driver

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: B. Master patient index**

**A. Incorrect:** Printer queue pending print jobs ko arrange karti hai. Yeh different clinical systems mein patient identity ko link nahi karti.

**B. Correct:** Master patient index, ya MPI, patient identity information ke basis par records ko link karne mein help karta hai. Isse alag applications mein same individual ki information identify ki ja sakti hai. Matching rules aur verification phir bhi zaroori hain.

**C. Incorrect:** Stock ledger medicines ki receipt aur issue track karta hai. Yeh person-level health record linkage ka primary component nahi hai.

**D. Incorrect:** Display driver operating system aur screen hardware ke communication mein help karta hai. Iska patient matching se sambandh nahi hai.

**Exam clue:** MPI patient-level record linkage support karta hai.

**Academic reference:** [Topic reference](https://healthit.gov/standards-and-technology/patient-identity-and-patient-record-matching/).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q18. A registration review establishes that one individual has accidentally been assigned two separate medical record numbers within the same hospital. What is this type of record problem called?

**Question ID:** INF-C02-018 | **Difficulty:** Easy | **Priority:** High | **Topic:** Duplicate clinical record terminology | **Provenance:** Original practice

- **A.** Data compression
- **B.** Clinical overlay
- **C.** Duplicate patient record
- **D.** Network routing

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: C. Duplicate patient record**

**A. Incorrect:** Compression file ya data ka size reduce kar sakti hai. Do medical record numbers ban jana compression ka result nahi kehlata.

**B. Incorrect:** Overlay mein ek patient ki information doosre patient ke record mein aa jaati hai. Yahan ek hi person ke do separate numbers bane hain, isliye problem alag hai.

**C. Correct:** Duplicate patient record ka matlab ek individual ke liye redundant records ban jana hai. Isse history multiple charts mein split ho sakti hai. Authorized record-management team ko correct linkage verify karna hota hai.

**D. Incorrect:** Routing networks ke beech packets forward karne ki process hai. Yeh clinical record identity error ka naam nahi hai.

**Exam clue:** Duplicate: ek person ke multiple records; overlay: different persons ka data mix.

**Academic reference:** [Topic reference](https://healthit.gov/resources/2025-safer-guide-patient-identification/).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q19. In HL7 FHIR R4, which resource represents an interaction during which healthcare is provided to a patient?

**Question ID:** INF-C02-019 | **Difficulty:** Easy | **Priority:** High | **Topic:** FHIR encounter resource | **Provenance:** Original practice

- **A.** Encounter
- **B.** Device
- **C.** Organization
- **D.** Location

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: A. Encounter**

**A. Correct:** Encounter patient ke healthcare interaction ko represent karta hai, jaise OPD visit ya inpatient admission. Is resource se particular care episode ke context mein observations aur services link ho sakti hain.

**B. Incorrect:** Device resource equipment ya medical device ko describe karta hai. Yeh patient ke healthcare interaction ka general record nahi hai.

**C. Incorrect:** Organization hospital, clinic ya doosri formally organized entity ko represent kar sakta hai. Patient ki specific visit us entity se alag concept hai.

**D. Incorrect:** Location physical place ya service location ki details represent karti hai. Us jagah par hui actual care interaction ko Encounter describe karta hai.

**Exam clue:** Encounter care interaction hai, Location uski jagah ho sakti hai.

**Academic reference:** [Topic reference](https://hl7.org/fhir/R4/codesystem-resource-types.html).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q20. Which HL7 FHIR resource is commonly used to represent an individual measured respiratory rate?

**Question ID:** INF-C02-020 | **Difficulty:** Easy | **Priority:** High | **Topic:** FHIR observation resource | **Provenance:** Original practice

- **A.** Organization
- **B.** Appointment
- **C.** Practitioner
- **D.** Observation

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: D. Observation**

**A. Incorrect:** Organization hospital ya service provider entity ki details rakhta hai. Individual breathing rate uska organizational attribute nahi hai.

**B. Incorrect:** Appointment planned booking ko represent karta hai. Appointment se actual measured respiratory rate establish nahi hoti.

**C. Incorrect:** Practitioner healthcare professional ko represent karta hai. Nurse ne measurement ki ho sakti hai, lekin measurement ka data Observation mein represent kiya ja sakta hai.

**D. Correct:** Observation measurable clinical finding, jaise respiratory rate, temperature ya oxygen saturation, ko represent kar sakta hai. Value, unit aur status ke saath measurement ka clinical meaning samajhne mein help milti hai.

**Exam clue:** FHIR Observation measured finding ko represent kar sakta hai.

**Academic reference:** [Topic reference](https://fhir.hl7.org/fhir/observation.html).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q21. Which HL7 FHIR R4 resource primarily describes a collected biological sample submitted for testing?

**Question ID:** INF-C02-021 | **Difficulty:** Easy | **Priority:** High | **Topic:** FHIR specimen resource | **Provenance:** Original practice

- **A.** Specimen
- **B.** Goal
- **C.** CareTeam
- **D.** Coverage

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: A. Specimen**

**A. Correct:** Specimen resource collected sample ki information represent karta hai, jaise sample type aur collection details. Lab result ko relevant sample se associate karne mein yeh useful ho sakta hai.

**B. Incorrect:** Goal desired care outcome ko describe karta hai. Collected blood ya urine sample goal nahi hai.

**C. Incorrect:** CareTeam care mein involved people ya organizations ko represent karta hai. Biological sample ki identity usse alag hoti hai.

**D. Incorrect:** Coverage payment ya insurance coverage se related ho sakta hai. Lab sample ko describe karna iska primary kaam nahi hai.

**Exam clue:** Specimen sample hai; Observation measured finding hai.

**Academic reference:** [Topic reference](https://hl7.org/fhir/R4/codesystem-resource-types.html).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q22. Which FHIR resource is designed to present a diagnostic report that may contain several individual results and an interpretation?

**Question ID:** INF-C02-022 | **Difficulty:** Easy | **Priority:** High | **Topic:** FHIR diagnostic report | **Provenance:** Original practice

- **A.** Location
- **B.** DiagnosticReport
- **C.** Schedule
- **D.** Patient

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: B. DiagnosticReport**

**A. Incorrect:** Location service ki jagah identify kar sakti hai. Multiple results aur diagnostic interpretation ko group karna iska primary purpose nahi hai.

**B. Correct:** DiagnosticReport ek diagnostic investigation ki organized report represent kar sakta hai. Ismein individual Observation results ke references aur interpretation ya conclusion ho sakte hain. Report aur single measurement ka role alag hai.

**C. Incorrect:** Schedule appointments ya service availability ke time slots se related hai. Diagnostic test findings schedule se establish nahi hoti.

**D. Incorrect:** Patient resource person ki administrative aur demographic identity describe karta hai. Diagnostic report ka content separate clinical resource mein represent kiya ja sakta hai.

**Exam clue:** DiagnosticReport multiple findings aur interpretation ko organize kar sakta hai.

**Academic reference:** [Topic reference](https://hl7.org/fhir/R4/diagnosticreport.html).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q23. Which FHIR R4 resource is appropriate for representing an authorized request for a non-medication diagnostic procedure?

**Question ID:** INF-C02-023 | **Difficulty:** Easy | **Priority:** High | **Topic:** FHIR service request | **Provenance:** Original practice

- **A.** Observation
- **B.** Specimen
- **C.** ServiceRequest
- **D.** Location

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: C. ServiceRequest**

**A. Incorrect:** Observation actual measured ya observed finding ko represent karta hai. Procedure karne ka request aur completed measurement alag events hain.

**B. Incorrect:** Specimen investigation ke liye collected sample ki details rakhta hai. Sirf sample resource se authorized test request establish nahi hota.

**C. Correct:** ServiceRequest diagnostic test, procedure ya referral jaise service ke request ko represent kar sakta hai. Request ka hona yeh prove nahi karta ki procedure complete ho gaya hai.

**D. Incorrect:** Location care setting ya place describe karta hai. Yeh diagnostic procedure authorize karne wala request resource nahi hai.

**Exam clue:** ServiceRequest requested service ko describe karta hai, actual outcome ko nahi.

**Academic reference:** [Topic reference](https://www.hl7.org/fhir/R4/servicerequest.html).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q24. Which FHIR R4 resource is designed to track the progress of work that needs to be performed?

**Question ID:** INF-C02-024 | **Difficulty:** Easy | **Priority:** High | **Topic:** FHIR task | **Provenance:** Original practice

- **A.** Patient
- **B.** Device
- **C.** Observation
- **D.** Task

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: D. Task**

**A. Incorrect:** Patient person ki identity aur related details represent karta hai. Work item ki progress ko specifically track karna iska role nahi hai.

**B. Incorrect:** Device equipment ko represent karta hai. Work status equipment identity se automatically establish nahi hota.

**C. Incorrect:** Observation measured ya observed finding represent karta hai. Kisi work item ka assignment aur execution status alag information hai.

**D. Correct:** Task work ke execution ko track kar sakta hai, jaise assigned work in progress hai ya complete. Iska use request aur fulfillment ke beech workflow samajhne mein help karta hai.

**Exam clue:** Task work progression ko track karta hai.

**Academic reference:** [Topic reference](https://hl7.org/fhir/R4/codesystem-resource-types.html).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q25. An electronic laboratory report is marked preliminary. Which meaning is most appropriate?

**Question ID:** INF-C02-025 | **Difficulty:** Easy | **Priority:** High | **Topic:** Clinical report preliminary status | **Provenance:** Original practice

- **A.** The report is permanently deleted
- **B.** The result is not yet a final report
- **C.** Every test is confirmed negative
- **D.** No specimen was collected

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: B. The result is not yet a final report**

**A. Incorrect:** Preliminary status report ko permanently delete nahi karta. Report ka verification aur release abhi complete nahi ho sakta hai.

**B. Correct:** Preliminary ka matlab report abhi final stage tak nahi pahunchi hai. Nurse ko status note karna chahiye, current clinical need assess karni chahiye aur final report ya urgent clinician communication ke liye approved process follow karna chahiye.

**C. Incorrect:** Preliminary status test ke positive ya negative hone ka conclusion nahi batata. Status aur result value ko separately interpret karo.

**D. Incorrect:** Preliminary report ka hona sample collection na hone ka proof nahi hai. Specimen information separately verify hoti hai.

**Exam clue:** Preliminary aur final report status alag hote hain.

**Academic reference:** [Topic reference](https://hl7.org/fhir/R4/diagnosticreport.html).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q26. A record-integrity specialist confirms that one person's radiology result has been entered under a different person's medical record number. Which classification best describes the error?

**Question ID:** INF-C02-026 | **Difficulty:** Medium | **Priority:** High | **Topic:** Clinical record overlay recognition | **Provenance:** Original practice

- **A.** Patient-record overlay
- **B.** Expected repeat encounter
- **C.** Read-only access
- **D.** Routine data aggregation

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: A. Patient-record overlay**

**A. Correct:** Overlay mein different individuals ki information ek record mein galat tarah combine ho jaati hai. Yeh patient safety issue hai, kyunki wrong person ki findings se treatment decision affect ho sakta hai. Authorized team se urgent correction coordinate hoti hai.

**B. Incorrect:** Repeat encounter same patient ke liye doosri genuine care interaction ho sakti hai. Do alag people ka data mix hona valid repeat encounter nahi hai.

**C. Incorrect:** Read-only access user ko record edit karne se restrict kar sakti hai. Wrong record association ko access mode ka naam nahi diya jaata.

**D. Incorrect:** Aggregation group-level data combine karti hai. Yahan individual identifiable record mein error hua hai, planned aggregation nahi.

**Exam clue:** Overlay different patients ke clinical data ka wrong combination hai.

**Academic reference:** [Topic reference](https://healthit.gov/resources/2025-safer-guide-patient-identification/).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q27. A patient has a completed outpatient encounter from last week and a current inpatient encounter. An authorized export must include the current encounter only. Which information should the data team use to separate the episodes?

**Question ID:** INF-C02-027 | **Difficulty:** Medium | **Priority:** High | **Topic:** Encounter-specific context | **Provenance:** Original practice

- **A.** The patient's surname only
- **B.** The computer's screen resolution
- **C.** The encounter reference associated with each clinical entry
- **D.** The hospital logo displayed on each record

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: C. The encounter reference associated with each clinical entry**

**A. Incorrect:** Surname se person identify karne mein limited help mil sakti hai, lekin same person ke different encounters separate nahi hote. Episode-specific linkage chahiye.

**B. Incorrect:** Screen resolution interface ke display se related hai. Clinical entry kis encounter se associated hai, yeh screen resolution se decide nahi hota.

**C. Correct:** Encounter reference entry ko relevant care interaction se link kar sakta hai. Export criteria mein verified current encounter ko use karke previous episode ko separate rakhna chahiye. Ambiguous records ko blindly assign nahi karna chahiye.

**D. Incorrect:** Hospital logo institution identify karne mein help kar sakta hai, lekin ek hi institution mein multiple encounters ho sakte hain. Logo episode identifier nahi hai.

**Exam clue:** Same patient ki multiple visits ke liye encounter linkage check karo.

**Academic reference:** [Topic reference](https://fhir.hl7.org/fhir/observation.html).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q28. A previously finalized result is subsequently corrected by the laboratory. Which action best supports safe electronic result management?

**Question ID:** INF-C02-028 | **Difficulty:** Medium | **Priority:** High | **Topic:** Corrected laboratory report | **Provenance:** Original practice

- **A.** Continue relying on the original result because it was once final
- **B.** Ask technical support to hide all historical versions
- **C.** Assume the corrected report applies to every patient tested that day
- **D.** Review the corrected value, communicate its impact to the responsible team and retain traceable report history

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: D. Review the corrected value, communicate its impact to the responsible team and retain traceable report history**

**A. Incorrect:** Final status ka matlab us waqt report released thi. Later correction aaye toh purane result par bina review rely karna unsafe ho sakta hai.

**B. Incorrect:** History hide karne se kis information par pehle decision hua tha, yeh trace karna mushkil hoga. Corrected result aur audit trail approved process se preserve hone chahiye.

**C. Incorrect:** Correction specific report ya investigation se linked hoti hai. Har patient ke result ko automatically corrected maan lena wrong association create karega.

**D. Correct:** Nurse corrected report ka patient aur investigation match verify karti hai, responsible clinician ko relevant change communicate karti hai aur applicable monitoring ya follow-up plan review karwati hai. Previous report history authorized record process mein traceable rehni chahiye.

**Exam clue:** Corrected report par action aur historical traceability dono important hain.

**Academic reference:** [Topic reference](https://healthit.gov/resources/2025-safer-guide-test-results-reporting-and-follow-up/).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q29. An electronic result queue shows a requested laboratory investigation with status cancelled and no numerical result. Which interpretation is appropriate?

**Question ID:** INF-C02-029 | **Difficulty:** Medium | **Priority:** High | **Topic:** Cancelled laboratory test status | **Provenance:** Original practice

- **A.** The result must be zero
- **B.** A cancelled investigation has not supplied a valid negative result; clarify further testing needs
- **C.** The patient must have recovered
- **D.** The absent result can be filled with the previous month's value

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: B. A cancelled investigation has not supplied a valid negative result; clarify further testing needs**

**A. Incorrect:** Zero ek actual numerical measurement ho sakta hai. Cancelled status se measured zero establish nahi hota.

**B. Correct:** Cancelled test se valid negative result nahi milta. Nurse cancellation reason aur patient ki current condition review karti hai aur treating team se confirm karti hai ki repeat order ya alternative test chahiye ya nahi.

**C. Incorrect:** Test cancellation patient ke clinical recovery ka proof nahi hai. Recovery clinical assessment aur relevant findings se evaluate hoti hai.

**D. Incorrect:** Purana value current investigation ka substitute nahi hai. Aisa copy karne se result falsely documented ho sakta hai.

**Exam clue:** Cancelled test ka meaning negative result nahi hai.

**Academic reference:** [Topic reference](https://hl7.org/fhir/R4/diagnosticreport.html).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q30. A referral system marks a specialist referral accepted, but no visit has been scheduled. What should the referring care team conclude?

**Question ID:** INF-C02-030 | **Difficulty:** Medium | **Priority:** High | **Topic:** Referral status | **Provenance:** Original practice

- **A.** The referral is still awaiting an important step, so scheduling and follow-up need tracking
- **B.** The specialist has already completed the assessment
- **C.** The patient must have declined all care
- **D.** The referral report can be entered as normal without assessment

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: A. The referral is still awaiting an important step, so scheduling and follow-up need tracking**

**A. Correct:** Accepted ka matlab receiving service ne referral ko accept kiya ho sakta hai. Appointment aur consultation abhi complete nahi hue, isliye approved tracking process se pending step follow karna chahiye.

**B. Incorrect:** Acceptance aur completed specialist assessment separate workflow events hain. Actual consultation ka record ya report verify karna hoga.

**C. Incorrect:** Appointment na hona patient refusal prove nahi karta. Delay scheduling, availability ya communication issues ki wajah se bhi ho sakta hai.

**D. Incorrect:** Assessment ke bina normal report enter karna inaccurate documentation hai. Actual specialist findings aane tak status honestly record karna chahiye.

**Exam clue:** Referral acceptance se clinical consultation completion prove nahi hoti.

**Academic reference:** [Topic reference](https://www.ihi.org/library/publications/closing-loop-guide-safer-ambulatory-referrals-ehr-era).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q31. A clinician responsible for outpatient test follow-up will be absent for a planned week. Which EHR arrangement directly reduces the risk of unreviewed incoming results?

**Question ID:** INF-C02-031 | **Difficulty:** Medium | **Priority:** High | **Topic:** Results inbox coverage | **Provenance:** Original practice

- **A.** Disable result messages for the week
- **B.** Send every result to an unmonitored archive
- **C.** Assign authorized covering clinician access and responsibility for the relevant inbox
- **D.** Ask patients to guess which results need attention

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: C. Assign authorized covering clinician access and responsibility for the relevant inbox**

**A. Incorrect:** Messages disable karne se pending abnormal results miss ho sakte hain. Absence ke dauran safe follow-up arrangement chahiye.

**B. Incorrect:** Archive storage ke liye useful ho sakta hai, lekin unmonitored archive timely review ensure nahi karta.

**C. Correct:** Authorized covering clinician ko relevant inbox access aur clear responsibility assign karne se incoming results review ho sakte hain. Handover mein pending tests aur escalation rules bhi clarify hone chahiye.

**D. Incorrect:** Patient ko clinical urgency guess karne ke liye kehna safe professional follow-up ka replacement nahi hai.

**Exam clue:** Absence se pehle results inbox coverage aur accountability assign karo.

**Academic reference:** [Topic reference](https://healthit.gov/resources/2025-safer-guide-test-results-reporting-and-follow-up/).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q32. A referral interface returns a technical acknowledgement that a message was received by the destination system. Which conclusion is justified?

**Question ID:** INF-C02-032 | **Difficulty:** Medium | **Priority:** High | **Topic:** Technical message receipt | **Provenance:** Original practice

- **A.** The specialist has examined the patient
- **B.** The referral is clinically unnecessary
- **C.** The patient has received all advice
- **D.** Technical receipt is confirmed, but clinical review and action must be tracked separately

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: D. Technical receipt is confirmed, but clinical review and action must be tracked separately**

**A. Incorrect:** Technical acknowledgement system-level receipt batata hai. Specialist ne patient examine kiya ya nahi, iski information separate workflow record se milegi.

**B. Incorrect:** Message successfully receive hone se referral ki clinical necessity decide nahi hoti. Need treating clinician ke assessment par depend karti hai.

**C. Incorrect:** Destination software ka message receive karna patient ko advice milne ka evidence nahi hai. Patient communication alag verify karna hoga.

**D. Correct:** Technical acknowledgement useful interface evidence hai, lekin clinical review ka substitute nahi hai. Team referral acceptance, appointment, assessment aur follow-up report ke relevant status track karti hai.

**Exam clue:** Technical receipt aur clinical action ko alag track karo.

**Academic reference:** [Topic reference](https://oncprojectracking.healthit.gov/wiki/spaces/TechLab360X/pages/18776122/360X%2BImplementation%2BGuide).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q33. Two hospitals issue the same numeric medical record identifier, 8204, from separate identifier systems. In HL7 FHIR R4, which additional element distinguishes the namespaces in which these values were issued?

**Question ID:** INF-C02-033 | **Difficulty:** Medium | **Priority:** High | **Topic:** Identifier namespace | **Provenance:** Original practice

- **A.** Identifier.system
- **B.** The display colour of the identifier
- **C.** The number of characters in the identifier
- **D.** The date on which the receiving nurse logs in

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: A. Identifier.system**

**A. Correct:** FHIR Identifier mein system identifier value ka namespace identify karta hai. Dono hospitals mein numeric value same ho sakti hai, lekin issuing namespace alag ho sakti hai. System aur value ko saath preserve karne se identifier interpretation clear rehti hai. Actual patient matching ke liye authorized verification phir bhi zaroori hai.

**B. Incorrect:** Display colour interface ki presentation property ho sakti hai. Isse identifier kis issuing namespace ka hai, yeh reliably establish nahi hota.

**C. Incorrect:** Dono identifiers same length ke ho sakte hain aur phir bhi alag namespaces se aaye ho sakte hain. Character count identifier system ka substitute nahi hai.

**D. Incorrect:** Nurse ka login date access activity se related hai. Identifier kis namespace mein issue hua hai, woh login date se decide nahi hota.

**Exam clue:** FHIR Identifier.system namespace batata hai; Identifier.value us namespace ka identifier hai.

**Academic reference:** [HL7 FHIR R4 datatypes — Identifier](https://hl7.org/fhir/R4/datatypes.html#Identifier).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q34. A facility audit team wants to estimate documentation discrepancies across routine shifts. It proposes checking only the most recent records from a high-performing morning team. Which change best addresses the sampling concern?

**Question ID:** INF-C02-034 | **Difficulty:** Medium | **Priority:** High | **Topic:** Data verification sample representativeness | **Provenance:** Original practice

- **A.** Increase the number of records from the same morning team only
- **B.** Exclude all night-shift records because they may be incomplete
- **C.** Select records using a documented plan covering relevant shifts and record types
- **D.** Replace sampled source records with the unit's summary dashboard

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: C. Select records using a documented plan covering relevant shifts and record types**

**A. Incorrect:** Same selected group ke records badhane se sample size badh sakta hai, lekin other shifts ka systematic exclusion solve nahi hota. Sampling coverage bhi zaroori hai.

**B. Incorrect:** Incomplete records quality review ke liye important ho sakte hain. Unhe systematically exclude karne se discrepancy estimate artificially low ho sakta hai.

**C. Correct:** Documented sampling plan relevant shifts aur record types cover kare toh audit routine practice ko zyada fairly reflect kar sakta hai. Scope, inclusion criteria aur limitations clearly report karo.

**D. Incorrect:** Dashboard aggregate information deta hai. Source records ke bina actual documentation discrepancy verify nahi hogi.

**Exam clue:** Sampling plan mein relevant shifts aur record types represent karo.

**Academic reference:** [Topic reference](https://www.who.int/data/data-collection-tools/health-service-data/data-quality-assurance-dqa/module-3-data-verification-and-system-assessment).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q35. Two records have the same name and birth date but different verified demographic histories. A matching algorithm suggests merging them. Which safeguard is most appropriate before any irreversible linkage?

**Question ID:** INF-C02-035 | **Difficulty:** Difficult | **Priority:** High | **Topic:** Unsafe automatic patient merge | **Provenance:** Original practice

- **A.** Automatically merge because two matching attributes prove identity
- **B.** Retain both records pending authorized identity reconciliation using additional verified information
- **C.** Delete the record created more recently
- **D.** Assign both records to the same bed number and treat them as one person

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: B. Retain both records pending authorized identity reconciliation using additional verified information**

**A. Incorrect:** Name aur birth date same hona important clue ho sakta hai, lekin identity proof nahi hai. Different individuals, jaise similar demographic details wale people, galat merge ho sakte hain.

**B. Correct:** Additional approved identifiers aur demographic history se authorized reconciliation karni chahiye. Jab tak identity resolve nahi hoti, records ko prematurely merge na karo. Clinical care team ko uncertainty communicate karke correct patient selection maintain karo.

**C. Incorrect:** Naya record automatically wrong nahi hota. Delete karne se genuine care history lose ho sakti hai. Record correction authorized evidence ke basis par hoti hai.

**D. Incorrect:** Bed number temporary location hai aur patients move ho sakte hain. Isko identity proof maan kar records combine karna unsafe hai.

**Exam clue:** Algorithm match suggestion hai, verified identity decision nahi.

**Academic reference:** [Topic reference](https://healthit.gov/resources/2025-safer-guide-patient-identification/).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q36. An electronic blood-pressure Observation contains both systolic and diastolic component values. A reporting extract retains only the systolic component and labels it as the complete blood-pressure reading. Which action is most appropriate?

**Question ID:** INF-C02-036 | **Difficulty:** Difficult | **Priority:** High | **Topic:** Multiple result components | **Provenance:** Original practice

- **A.** Treat the missing diastolic value as equal to the systolic value
- **B.** Assume the systolic value proves the entire reading is normal
- **C.** Remove all blood-pressure measurements from the patient's chart
- **D.** Correct the extraction mapping so both labelled components and relevant units remain associated with the original reading

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: D. Correct the extraction mapping so both labelled components and relevant units remain associated with the original reading**

**A. Incorrect:** Systolic aur diastolic alag measured values hain. Missing component ko available value ke equal assume karne se fabricated clinical data ban sakta hai.

**B. Incorrect:** Systolic value alone complete blood-pressure pair represent nahi karti. Patient assessment mein diastolic result aur clinical context bhi relevant ho sakte hain.

**C. Incorrect:** Extraction error source measurement ko erase karne ka reason nahi hai. Original data preserve karke reporting mapping correct karni chahiye.

**D. Correct:** FHIR Observation component structure related values ko ek reading mein associate kar sakta hai. Reporting system ko systolic aur diastolic labels, values aur units correctly retain karne chahiye. Corrected extract ko source reading se verify karna important hai.

**Exam clue:** Multi-component reading mein sab relevant components preserve karo.

**Academic reference:** [Topic reference](https://fhir.hl7.org/fhir/observation.html).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q37. Two blood tests of the same type are requested for one patient at different clinical time points. A result interface maps both reports to the earlier request because it matches only patient ID and test code. Which additional safeguard directly addresses this failure?

**Question ID:** INF-C02-037 | **Difficulty:** Difficult | **Priority:** High | **Topic:** Parallel orders and result correlation | **Provenance:** Original practice

- **A.** Use a validated request/result correlation identifier and verify each report against its intended request
- **B.** Combine the two results and report their average as the latest test
- **C.** Assign every result to the most recent hospital admission regardless of request
- **D.** Change both test names to different unofficial abbreviations

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: A. Use a validated request/result correlation identifier and verify each report against its intended request**

**A. Correct:** Same patient aur test code ke multiple legitimate requests ho sakte hain. Validated order correlation identifier se result ko intended request ke saath link karna chahiye, aur mismatch ko approved workflow se reconcile karna chahiye. Isse wrong time-point interpretation ka risk kam hota hai.

**B. Incorrect:** Average nikalne se original clinical time points lose ho jaate hain. Separate tests ko bina clinical justification combine karna meaningful result nahi banata.

**C. Incorrect:** Latest admission bhi individual request ki identity guarantee nahi karta. Same encounter mein repeat tests ho sakte hain.

**D. Incorrect:** Unofficial abbreviations terminology consistency aur reporting accuracy ko harm kar sakti hain. Correct solution unique request correlation aur validation hai.

**Exam clue:** Same patient aur test code repeat ho sakte hain; order/result linkage verify karo.

**Academic reference:** [Topic reference](https://hl7.org/fhir/R4/diagnosticreport.html).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q38. A patient is discharged before a clinically important culture result is finalized. The inpatient episode closes and the result becomes available the next day. Which electronic workflow design best addresses the transition risk?

**Question ID:** INF-C02-038 | **Difficulty:** Difficult | **Priority:** High | **Topic:** Post-discharge pending results | **Provenance:** Original practice

- **A.** Suppress all results that arrive after encounter closure
- **B.** Create a tracked follow-up responsibility for pending results that remains active after discharge until review and appropriate communication
- **C.** Reopen the admission automatically and document new treatment without clinician review
- **D.** Rely solely on the patient to repeatedly search the portal

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: B. Create a tracked follow-up responsibility for pending results that remains active after discharge until review and appropriate communication**

**A. Incorrect:** Encounter closure se pending investigations ki clinical importance disappear nahi hoti. Result suppress karne se actionable finding miss ho sakti hai.

**B. Correct:** Discharge ke waqt pending tests aur responsible follow-up clinician ya team identify karni chahiye. Electronic tracking result aane ke baad review, action aur patient communication ka status support kar sakti hai. Responsibility transfer ho toh woh bhi explicit honi chahiye.

**C. Incorrect:** Administrative admission reopen karna treatment authorize nahi karta. New clinical decision responsible clinician ke assessment aur approved process se hona chahiye.

**D. Incorrect:** Patient portal helpful ho sakta hai, lekin patient ke repeated checking par poora follow-up depend karna safe workflow nahi hai.

**Exam clue:** Pending test responsibility discharge ke baad bhi continue honi chahiye.

**Academic reference:** [Topic reference](https://healthit.gov/resources/2025-safer-guide-test-results-reporting-and-follow-up/).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q39. A hospital is evaluating a change to an electronic referral interface. The test team wants to exercise accepted, rejected and delayed transactions without placing real patients at risk. Which testing arrangement best addresses this objective?

**Question ID:** INF-C02-039 | **Difficulty:** Difficult | **Priority:** High | **Topic:** Test environment for interface validation | **Provenance:** Original practice

- **A.** Send fictional referrals through the live clinical queue without warning
- **B.** Test only a successful transaction with a real patient's record
- **C.** Use an authorized nonproduction environment with synthetic test identities and defined expected outcomes for each transaction state
- **D.** Skip testing because the interface uses an established standard

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: C. Use an authorized nonproduction environment with synthetic test identities and defined expected outcomes for each transaction state**

**A. Incorrect:** Live queue mein fictional referrals bina authorization bhejne se actual care work confuse ho sakta hai. Test aur production separation zaroori hai.

**B. Incorrect:** Sirf happy-path test rejection aur delay handling verify nahi karega. Real patient data use karne ke privacy aur safety risks bhi consider karne chahiye.

**C. Correct:** Authorized nonproduction setup mein synthetic identities se accepted, rejected aur delayed states safely exercise ki ja sakti hain. Expected status aur error handling ko observed outcome se compare karo. Release se pehle approved deployment validation aur monitoring bhi chahiye.

**D. Incorrect:** Established standard interoperability support karta hai, lekin specific implementation automatically correct nahi ho jaati. Local configuration aur failure handling test karna zaroori hai.

**Exam clue:** Synthetic test cases se normal aur failure workflows validate karo.

**Academic reference:** [Topic reference](https://healthit.gov/resources/2025-safer-guide-system-management/).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>

### Q40. A nursing analytics report is intended to count only completed patient encounters. After a software update, the extract begins including scheduled but cancelled appointments. Which intervention best restores the original meaning of the indicator?

**Question ID:** INF-C02-040 | **Difficulty:** Difficult | **Priority:** High | **Topic:** Data extraction scope drift | **Provenance:** Original practice

- **A.** Increase the chart's vertical axis range so the trend appears stable
- **B.** Assume the additional appointments represent increased completed care
- **C.** Remove all historical months from the dashboard
- **D.** Revalidate the extraction against the defined completed-encounter criteria, correct the query and document the change before comparing periods

<details><summary>Answer aur detailed explanation dekho</summary>

**Correct answer: D. Revalidate the extraction against the defined completed-encounter criteria, correct the query and document the change before comparing periods**

**A. Incorrect:** Graph scale change actual count definition ko correct nahi karta. Wrong records include ho rahe hain toh underlying extraction fix karni chahiye.

**B. Incorrect:** Scheduled cancelled appointment completed clinical encounter nahi hota. Inhe include karne se indicator ka meaning badal jaata hai.

**C. Incorrect:** Historical months delete karne se trend comparison aur audit evidence lose ho sakta hai. Prior definitions aur change dates preserve karni chahiye.

**D. Correct:** Defined indicator ke eligibility criteria ko extraction logic se match karo. Source records aur known examples se corrected query verify karo, affected periods ko identify karo aur transparent change documentation rakho. Tabhi comparable trend interpret karna useful hoga.

**Exam clue:** Software update ke baad indicator inclusion criteria revalidate karo.

**Academic reference:** [Topic reference](https://www.who.int/data/data-collection-tools/health-service-data/data-quality-assurance-dqa/module-3-data-verification-and-system-assessment).

**Related video:** [Using Information in Healthcare Management — Nursing Informatics](https://www.youtube.com/watch?v=mPkYdgsUOok), subject-level learning resource only; exact question coverage unverified.

</details>
