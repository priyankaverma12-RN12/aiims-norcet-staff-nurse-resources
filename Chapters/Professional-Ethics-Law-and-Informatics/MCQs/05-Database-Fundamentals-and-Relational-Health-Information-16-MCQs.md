# Database fundamentals and relational health information — 16 original MCQs

**Original practice | Cycle part 5 | 6 Easy, 6 Medium, 4 Difficult.** English questions and options, individual Roman Hinglish explanations. Nursing informatics applications are original learning scenarios, not official past examination items. Priority is curriculum-based, not a verified exam-frequency ranking.

[Chapter](../README.md) · [Prior cybersecurity bank](04-Health-Data-Security-and-Cybersecurity-Safeguards-16-MCQs.md) · [Topic map](../Concepts/Professional-Ethics-Law-and-Informatics-Topic-Coverage-Map.md)

### Q1. Which software category organizes hospital data and supports controlled storage, updating and retrieval of records?

**Difficulty:** Easy | **Topic:** Database management | **Priority:** High | **Provenance:** Original practice

- **A.** Presentation software
- **B.** Database management system
- **C.** Image viewer
- **D.** Web browser

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: B. Database management system**

- **A. Kyun galat?** Presentation software slides banata hai. Slides mein data dikh sakta hai lekin structured hospital database manage karna iska main kaam nahi hai.
- **B. Kyun sahi?** DBMS records ko organized tarike se store, retrieve aur update karne ke tools deta hai. Hospital information system mein multiple authorized staff structured data use kar sakte hain. DBMS khud patient care application ke saare features nahi hota.
- **C. Kyun galat?** Image viewer photos ya medical images dikhata hai. Records ke relationships aur controlled queries manage karna alag function hai.
- **D. Kyun galat?** Browser website access karata hai. Browser se database application khul sakti hai, lekin browser khud database management system nahi hai.

**Exam clue:** DBMS = database ko manage karne wala software.

**Academic reference:** [OpenStax: Data Management Systems](https://openstax.org/books/introduction-computer-science/pages/8-2-data-management-systems).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q2. A ward inventory table has one row for each equipment item and a separate column for its maintenance date. What does one complete row represent?

**Difficulty:** Easy | **Topic:** Record and field | **Priority:** High | **Provenance:** Original practice

- **A.** A relationship constraint
- **B.** A field name
- **C.** A database query
- **D.** A record

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: D. A record**

- **A. Kyun galat?** Relationship constraint data ke links par rules lagata hai. Ek item ki stored row khud constraint nahi hoti.
- **B. Kyun galat?** Field name kisi column ka label hai, jaise maintenance date. Poora equipment record ek field name nahi hai.
- **C. Kyun galat?** Query database se specified information maangne ka instruction hai. Stored row query se alag hai.
- **D. Kyun sahi?** Ek row mein ek equipment item ke related values saath hote hain. Is complete group ko record ya tuple bolte hain. Nurse ek item ki maintenance details uski row mein dekh sakti hai.

**Exam clue:** Row = one record, column = one attribute.

**Academic reference:** [OpenStax: Relational Database Management Systems](https://openstax.org/books/introduction-computer-science/pages/8-3-relational-database-management-systems).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q3. Which database key is selected to uniquely identify each row of a table?

**Difficulty:** Easy | **Topic:** Primary key | **Priority:** High | **Provenance:** Original practice

- **A.** Primary key
- **B.** Foreign key only
- **C.** Display label
- **D.** Sort order

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: A. Primary key**

- **A. Kyun sahi?** Primary key har row ki unique pehchan deta hai aur null nahi hona chahiye. Hospital table mein unique internal identifier se record accurately refer karna easier hota hai.
- **B. Kyun galat?** Foreign key kisi referenced row se relation banata hai. Foreign key values repeat bhi ho sakti hain, isliye ye har row ko zaroor unique nahi banati.
- **C. Kyun galat?** Display label user ko readable naam dikhata hai. Same label do different patients ya items ke liye ho sakta hai.
- **D. Kyun galat?** Sort order records ko display sequence mein arrange karta hai. Sequence badalne par bhi row ki identity same rehni chahiye.

**Exam clue:** Primary = pehchan. Foreign = reference.

**Academic reference:** [IBM: Primary and foreign keys](https://www.ibm.com/docs/en/ida/9.2.x?topic=entities-primary-foreign-keys).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q4. Which database operation retrieves records meeting specified conditions without necessarily changing stored values?

**Difficulty:** Easy | **Topic:** Query | **Priority:** High | **Provenance:** Original practice

- **A.** A backup restoration
- **B.** A record deletion
- **C.** A read query
- **D.** A schema modification

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: C. A read query**

- **A. Kyun galat?** Restoration backup se data recover karne ka operation hai. Normal search ke liye database restore karna zaroori nahi.
- **B. Kyun galat?** Deletion stored records remove karti hai. Sirf required information dekhne ke liye records delete nahi karne chahiye.
- **C. Kyun sahi?** Read query condition ke according required rows nikal sakti hai. Jaise authorized nurse overdue equipment checks dekh sakti hai bina original records badle.
- **D. Kyun galat?** Schema modification table structure ya rules badalta hai. Condition ke according information retrieve karna structure change nahi hai.

**Exam clue:** Retrieve karne aur modify karne mein farq hai.

**Academic reference:** [OpenStax: Querying a Database](https://openstax.org/books/workplace-software-skills/pages/13-3-querying-a-database).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q5. Which resource defines the meaning, permitted format and other attributes of database fields?

**Difficulty:** Easy | **Topic:** Data dictionary | **Priority:** High | **Provenance:** Original practice

- **A.** Data dictionary
- **B.** Patient appointment reminder
- **C.** Screen brightness menu
- **D.** Ward duty roster

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: A. Data dictionary**

- **A. Kyun sahi?** Data dictionary field ki definition, format aur permitted values explain karta hai. Isse different users ek field ko same meaning mein samajh sakte hain, jaise date ka standard format.
- **B. Kyun galat?** Appointment reminder patient ko visit ki information deta hai. Ye database ke fields ka technical reference nahi hai.
- **C. Kyun galat?** Brightness menu display adjust karta hai. Data field ka meaning display ki brightness se define nahi hota.
- **D. Kyun galat?** Duty roster staff assignment batata hai. Field definitions aur permitted values ka organized reference data dictionary hota hai.

**Exam clue:** Dictionary words ka meaning batati hai; data dictionary fields ka.

**Academic reference:** [OpenStax: Database key terms](https://openstax.org/books/introduction-computer-science/pages/8-key-terms).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q6. Which structure is characteristic of a relational database?

**Difficulty:** Easy | **Topic:** Relational structure | **Priority:** High | **Provenance:** Original practice

- **A.** An unordered collection of audio recordings only
- **B.** Only one continuous image
- **C.** Tables organized into rows and columns with defined relationships
- **D.** A set of slide animations

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: C. Tables organized into rows and columns with defined relationships**

- **A. Kyun galat?** Audio recordings useful documents ho sakti hain. Unka unordered collection relational tables ka defining structure nahi hai.
- **B. Kyun galat?** Image mein information dikh sakti hai, par relational structure rows, columns aur relationships par based hota hai.
- **C. Kyun sahi?** Relational database tables mein data organize karta hai aur keys se tables link ho sakti hain. Is design se patient, encounter aur observation ko suitable related tables mein rakhna possible hai.
- **D. Kyun galat?** Slide animations presentation feature hain. Ye relational data management ka structure nahi hai.

**Exam clue:** Relational database = related tables.

**Academic reference:** [OpenStax: Relational Database Management Systems](https://openstax.org/books/introduction-computer-science/pages/8-3-relational-database-management-systems).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q7. A patient may have several admissions, but each admission record refers to one patient. Which relationship describes patients to admissions?

**Difficulty:** Medium | **Topic:** One-to-many relationship | **Priority:** High | **Provenance:** Original practice

- **A.** One-to-one
- **B.** One-to-many
- **C.** Many-to-many in this stated model
- **D.** No relationship

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: B. One-to-many**

- **A. Kyun galat?** One-to-one mein ek patient ke saath maximum ek admission linked hota. Stem mein multiple admissions allowed hain.
- **B. Kyun sahi?** Ek patient identifier multiple admission rows se linked ho sakta hai. Har admission ek patient ka hai. Ye one-to-many design longitudinal admission history organize karne mein help karta hai.
- **C. Kyun galat?** Many-to-many mein ek admission bhi multiple patients se linked ho sakta. Stated model mein har admission sirf ek patient ka hai.
- **D. Kyun galat?** No relationship kehna galat hai, kyunki admission record explicitly patient ko refer karta hai.

**Exam clue:** One patient → many admissions; each admission → one patient.

**Academic reference:** [IBM: Primary and foreign keys](https://www.ibm.com/docs/en/ida/9.2.x?topic=entities-primary-foreign-keys).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q8. In an admission table, AdmissionID identifies each admission uniquely. PatientID refers to the patient table's identifier. What is PatientID in the admission table?

**Difficulty:** Medium | **Topic:** Foreign key reference | **Priority:** High | **Provenance:** Original practice

- **A.** An encryption key
- **B.** The admission table's stated primary key
- **C.** A calculated length of stay
- **D.** A foreign key

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: D. A foreign key**

- **A. Kyun galat?** Encryption key data security technique ka part hai. Database relationship key ka purpose row reference hai.
- **B. Kyun galat?** Stem mein AdmissionID admission table ka primary key hai. PatientID repeat ho sakta hai, isliye stated unique admission identifier nahi hai.
- **C. Kyun galat?** Length of stay dates se calculate hota hai. PatientID identifier hai, duration measurement nahi.
- **D. Kyun sahi?** PatientID admission row ko existing patient record se link karta hai. Is table mein ye foreign key hai. Repeat PatientID valid ho sakta hai jab patient ki several admissions hain.

**Exam clue:** Foreign key doosri table ki identity ko refer karta hai.

**Academic reference:** [IBM: Primary and foreign keys](https://www.ibm.com/docs/en/ida/9.2.x?topic=entities-primary-foreign-keys).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q9. An equipment inspection table records the number of completed checks. Which field type is most appropriate when only whole non-negative counts are allowed?

**Difficulty:** Medium | **Topic:** Consistent field type | **Priority:** High | **Provenance:** Original practice

- **A.** Image attachment only
- **B.** Free-text paragraph without restrictions
- **C.** Integer with an appropriate range constraint
- **D.** Date-time field

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: C. Integer with an appropriate range constraint**

- **A. Kyun galat?** Image check count dikhati ho sakti hai lekin structured count retrieve aur calculate karna cumbersome hai.
- **B. Kyun galat?** Unrestricted text mein spelling ya nonnumeric entries aa sakti hain. Counts sum karna difficult ho sakta hai.
- **C. Kyun sahi?** Integer whole numbers store karta hai. Non-negative range constraint se negative entries reject ho sakti hain. Count ka suitable type reporting mein consistent calculation support karta hai.
- **D. Kyun galat?** Date-time field inspection ka time record kar sakta hai. Completed checks ki sankhya date-time nahi hai.

**Exam clue:** Count ke liye numeric type plus valid range.

**Academic reference:** [OpenStax: Data Management Systems](https://openstax.org/books/introduction-computer-science/pages/8-2-data-management-systems).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q10. A registration database rejects a new equipment row because its unique EquipmentID already exists. Which conclusion is most appropriate?

**Difficulty:** Medium | **Topic:** Duplicate primary key | **Priority:** High | **Provenance:** Original practice

- **A.** The uniqueness constraint is working; verify the intended item and identifier
- **B.** The rejected row proves that all records are lost
- **C.** The correct response is to disable uniqueness permanently
- **D.** The system must accept all identical identifiers

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: A. The uniqueness constraint is working; verify the intended item and identifier**

- **A. Kyun sahi?** Uniqueness constraint duplicate primary key ko block karti hai. Authorized staff verify karein ki existing item update hona tha ya naya unique identifier chahiye. Original record ko bina evidence overwrite na karein.
- **B. Kyun galat?** Ek duplicate key rejection database ke saare records lose hone ka evidence nahi hai. Error message specific constraint se related hai.
- **C. Kyun galat?** Constraint permanently disable karne se distinct items same identity share kar sakte hain. Pehle actual registration problem resolve karna chahiye.
- **D. Kyun galat?** Identical primary identifiers accept karne se unique row identification break hoti hai. Repeated other attributes valid ho sakte hain, primary key nahi.

**Exam clue:** Duplicate key error par intended record check karo, safeguard mat hatao.

**Academic reference:** [IBM: Primary and foreign keys](https://www.ibm.com/docs/en/ida/9.2.x?topic=entities-primary-foreign-keys).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q11. The name of a ward is stored in hundreds of separate equipment rows, making ward-name changes inconsistent. Which design improvement directly reduces this repeated descriptive data?

**Difficulty:** Medium | **Topic:** Normalization | **Priority:** High | **Provenance:** Original practice

- **A.** Delete all ward associations
- **B.** Create more copies of the ward name in each row
- **C.** Replace ward names with unlabelled images
- **D.** Keep ward details in one ward table and reference its identifier from equipment rows

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: D. Keep ward details in one ward table and reference its identifier from equipment rows**

- **A. Kyun galat?** Ward association delete karne se equipment location information lose hogi. Relation preserve karte hue repeated description reduce karna better hai.
- **B. Kyun galat?** Extra copies redundancy aur inconsistent updates ka risk badhati hain. Ye problem reduce karne ke bajay increase karega.
- **C. Kyun galat?** Image readable text aur structured ward relationship ko unnecessarily difficult bana sakti hai. Normalization ka aim meaningful table structure hai.
- **D. Kyun sahi?** Ward details ek related table mein store karne se repeated description kam hoti hai. Equipment rows WardID refer kar sakti hain. Name change authorized source row par manage ho sakta hai.

**Exam clue:** Ek fact ka authoritative place rakho; key se link karo.

**Academic reference:** [IBM: Database normalization](https://www.ibm.com/think/topics/database-normalization).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q12. An authorized equipment audit needs only EquipmentID and InspectionDate from a table that also contains several other fields. Which query design is appropriate?

**Difficulty:** Medium | **Topic:** Projection | **Priority:** High | **Provenance:** Original practice

- **A.** Delete the unused columns from the database
- **B.** Select the required columns while leaving other stored columns intact
- **C.** Copy every field into the report regardless of need
- **D.** Change every inspection date to the same date

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: B. Select the required columns while leaving other stored columns intact**

- **A. Kyun galat?** Columns delete karne se source information permanently affect ho sakti hai. Report mein kam columns chahiye toh source structure change zaroori nahi.
- **B. Kyun sahi?** Query required columns return kar sakti hai. Report simple rehti hai aur original table intact rehta hai. Access policy ke hisaab se necessary data select karna appropriate hai.
- **C. Kyun galat?** Every field copy karna unnecessary data exposure aur clutter badha sakta hai. Specified report ko required columns tak limit karna better hai.
- **D. Kyun galat?** Dates equal karne se historical accuracy destroy hogi. Query ka purpose existing information ko retrieve karna hai, falsify karna nahi.

**Exam clue:** Required columns select karo; source columns delete mat karo.

**Academic reference:** [OpenStax: Querying a Database](https://openstax.org/books/workplace-software-skills/pages/13-3-querying-a-database).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q13. A proposed maintenance record contains an EquipmentID that is absent from the master equipment table. Which database safeguard directly prevents this orphan record when enforced?

**Difficulty:** Difficult | **Topic:** Referential constraint | **Priority:** High | **Provenance:** Original practice

- **A.** A foreign-key referential constraint
- **B.** A font-size setting
- **C.** A descending date sort
- **D.** A duplicate display-name allowance

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: A. A foreign-key referential constraint**

- **A. Kyun sahi?** Referential constraint ensure kar sakti hai ki non-null foreign key valid parent key ko refer kare. Unknown EquipmentID par insert reject ho sakta hai. Nurse ko master item identity verify karni chahiye, fake ID create nahi karni.
- **B. Kyun galat?** Font size display readability improve kar sakta hai, lekin parent record exist karta hai ya nahi check nahi karta.
- **C. Kyun galat?** Descending sort record sequence badalta hai. Invalid equipment reference phir bhi stored ho sakta hai.
- **D. Kyun galat?** Display name repeat allowed hone ka relation referential integrity se nahi hai. Parent identifier valid hona alag rule hai.

**Exam clue:** Orphan child record = missing parent link. Foreign-key constraint checks that link.

**Academic reference:** [IBM: Primary and foreign keys](https://www.ibm.com/docs/en/ida/9.2.x?topic=entities-primary-foreign-keys).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q14. An authorized report needs a ward's current name and each equipment item's last inspection date. Names are stored in Ward, dates in Equipment, and both tables contain matching WardID values. Which operation produces the combined rows?

**Difficulty:** Difficult | **Topic:** Combining related tables | **Priority:** High | **Provenance:** Original practice

- **A.** Add the numeric identifiers together
- **B.** Sort each table independently by row number and pair matching positions
- **C.** Replace every WardID with the date
- **D.** Join the tables on WardID

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: D. Join the tables on WardID**

- **A. Kyun galat?** Identifiers ko add karne se relation establish nahi hota. Matching key use karna correct approach hai.
- **B. Kyun galat?** Row positions sort aur insert se badal sakti hain. Position matching reliable relational linkage nahi hai.
- **C. Kyun galat?** WardID ko date se replace karne se relationship identity lose hogi. Date aur identifier different meanings rakhte hain.
- **D. Kyun sahi?** Join common key ke through related data combine karta hai. WardID match karne se current ward name correct equipment row ke saath aa sakta hai. Report validation mein unexpected unmatched rows bhi check karne chahiye.

**Exam clue:** Join matching identifiers se hota hai, row positions se nahi.

**Academic reference:** [OpenStax: Querying a Database](https://openstax.org/books/workplace-software-skills/pages/13-3-querying-a-database).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q15. A database redesign proposes changing a numeric field to unrestricted text. An existing report calculates totals from that field. What should the implementation team do before adopting the change?

**Difficulty:** Difficult | **Topic:** Schema change safety | **Priority:** High | **Provenance:** Original practice

- **A.** Assume totals will always remain identical
- **B.** Assess dependent reports and test conversion and calculations with representative non-patient data
- **C.** Delete every report that uses the field
- **D.** Change the field directly during clinical operation without a test

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: B. Assess dependent reports and test conversion and calculations with representative non-patient data**

- **A. Kyun galat?** Text values numeric aggregation mein differently behave kar sakti hain. Same totals ka assumption validation ka substitute nahi hai.
- **B. Kyun sahi?** Field type change se existing formulas aur queries affect ho sakti hain. Safe test data mein numeric conversion aur expected totals verify karna chahiye. Dependent workflows review karne se report errors avoid ho sakte hain.
- **C. Kyun galat?** All reports delete karne se useful monitoring lost ho sakti hai. Pehle dependencies samajhkar compatible design choose karo.
- **D. Kyun galat?** Live untested schema change se clinical systems disrupt ho sakte hain. Authorized staged testing safer hai.

**Exam clue:** Field type change se dependent calculations bhi change ho sakti hain.

**Academic reference:** [OpenStax: Data Management Systems](https://openstax.org/books/introduction-computer-science/pages/8-2-data-management-systems).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

### Q16. A duplicated supplier phone number is corrected in some equipment rows but remains outdated in others. Which database design problem is illustrated?

**Difficulty:** Difficult | **Topic:** Normalization and update anomaly | **Priority:** High | **Provenance:** Original practice

- **A.** A password authentication failure
- **B.** A failure of alphabetical sorting
- **C.** An update anomaly caused by redundant data
- **D.** A shortage of screen resolution

<details><summary>Answer aur easy explanation dekho</summary>

**Correct: C. An update anomaly caused by redundant data**

- **A. Kyun galat?** Authentication identity verify karti hai. Stale duplicated values update anomaly ka evidence hain, password failure ka nahi.
- **B. Kyun galat?** Alphabetical sort display sequence change karta hai. Multiple inconsistent phone copies ka underlying cause sort nahi hai.
- **C. Kyun sahi?** Same supplier fact multiple rows mein repeat hone se update anomaly hoti hai. Kuch copies update aur kuch old reh sakti hain. Supplier details separate table aur supplier identifier relationship se consistency improve ho sakti hai.
- **D. Kyun galat?** Screen resolution display clarity affect karti hai. Inconsistent stored values hardware resolution se explain nahi hoti.

**Exam clue:** Repeated fact ko multiple places update karna pade toh update anomaly ka risk.

**Academic reference:** [IBM: Database normalization](https://www.ibm.com/think/topics/database-normalization).

**Related videos:** [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated.

**Exam evidence:** No verified matching paper, answer key, shift or question number. Exact-question video evidence unavailable.

</details>

## Notes & References

| Resource | Source | Evidence |
|---|---|---|
| Textbook or technical reference | [OpenStax: Data Management Systems](https://openstax.org/books/introduction-computer-science/pages/8-2-data-management-systems) | Search-indexed relevant reference, not historical exam evidence. |
| Textbook or technical reference | [OpenStax: Relational Database Management Systems](https://openstax.org/books/introduction-computer-science/pages/8-3-relational-database-management-systems) | Search-indexed relevant reference, not historical exam evidence. |
| Textbook or technical reference | [IBM: Primary and foreign keys](https://www.ibm.com/docs/en/ida/9.2.x?topic=entities-primary-foreign-keys) | Search-indexed relevant reference, not historical exam evidence. |
| Textbook or technical reference | [OpenStax: Querying a Database](https://openstax.org/books/workplace-software-skills/pages/13-3-querying-a-database) | Search-indexed relevant reference, not historical exam evidence. |
| Textbook or technical reference | [IBM: Database normalization](https://www.ibm.com/think/topics/database-normalization) | Search-indexed relevant reference, not historical exam evidence. |
| Textbook or technical reference | [OpenStax: Database key terms](https://openstax.org/books/introduction-computer-science/pages/8-key-terms) | Search-indexed relevant reference, not historical exam evidence. |
| Concept and MCQ practice | [Relational Data Model | Candidate Key, Primary Key, Alternate Key, Foreign Key | EMRS Mains Tier-2](https://www.youtube.com/watch?v=Qm9UPMEnxew) (related computer-exam concept lead, not a nursing PYQ). [Computer & Nursing Informatics MCQs || Nursing Exam || Hospital Naukri](https://www.youtube.com/watch?v=4N0E1Xfn9A0) (search-indexed broad practice lead). Channel/playback and exact timestamps not authenticated. | Related leads only. |
| Official question paper and key | [Past-paper register](../Previous-Year-Questions/Professional-Ethics-Law-and-Informatics-Past-Paper-Research-Register.md) | Not authenticated for these original questions. |
| Revision | [Topic map](../Concepts/Professional-Ethics-Law-and-Informatics-Topic-Coverage-Map.md) | Chapter incomplete. |
| Mocks | [Mock plan](../Mock-Tests/Professional-Ethics-Law-and-Informatics-Mock-Test-Plan.md) | No mock-exclusive items added here. |
