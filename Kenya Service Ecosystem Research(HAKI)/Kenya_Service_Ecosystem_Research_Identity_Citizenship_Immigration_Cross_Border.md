# Kenya Service Ecosystem Research
## Continuous Autonomous Research & Delivery — Identity, Citizenship, Immigration, Documentation & Cross-Border Life

**Research status:** Working research wave  
**Date:** 2026-08-29  
**Architecture status:** FROZEN  
**Frozen baselines:** Kenya Service Ecosystem Research Schema v1.0; Taxonomy & Ontology Register v1.0  
**Change-control rule:** No baseline architecture, taxonomy or ontology is modified by this document.

---

## 1. Purpose

This research wave maps identity, citizenship, immigration, documentation and cross-border life as an interconnected service-navigation ecosystem.

It is **not** a catalogue of documents or institutions. The primary analytical structure remains:

> Life Situation → Need / Outcome → Journey → Journey Step → Service Interaction → Institution / Role → Legal Authority → Channel → Dependency → Friction → Redress → Evidence

The wave is designed for integration into the existing Kenya Service Ecosystem knowledge graph.

---

## 2. Core finding

Identity is not one service.

A person's identity/navigation state can involve several linked layers:

```text
LIFE EVENT
   ↓
CIVIL RECORD
   ↓
LEGAL STATUS
   ↓
IDENTITY REGISTRATION
   ↓
IDENTIFICATION DOCUMENT
   ↓
TRAVEL DOCUMENT
   ↓
CITIZENSHIP / IMMIGRATION STATUS
   ↓
ACCESS TO OTHER SYSTEMS
```

The legal and administrative systems therefore interact rather than operating as isolated services.

For example, a passport application can depend on birth/adoption evidence and national identity evidence, while citizenship status can affect passport entitlement. The Registration of Persons Act also provides for a National Integrated Identity Management System intended to harmonise information from multiple government databases. [Evidence: Kenya Law, Registration of Persons Act, sections 5, 9, 9A, 10.]

---

# 3. System actors and institutional roles

## 3.1 National Registration Bureau / Principal Registrar function

The Registration of Persons Act establishes the Principal Registrar and the national register of persons. The register includes identity and biometric particulars, and the Act provides for issuance, renewal and replacement of identity cards.

The Act also establishes the National Integrated Identity Management System (NIIMS) and assigns it functions including maintaining a national population register, assigning a unique national identification number, harmonising information from government databases, supporting production/distribution of government identification documents, verification/authentication and correction of registration information.

**Authority:** Registration of Persons Act, Cap. 107.

## 3.2 Directorate of Immigration Services

The Kenya Citizenship and Immigration Act provides the statutory framework for citizenship administration, passports/travel documents, immigration control and foreign-national management.

The Directorate of Immigration Services currently operates online systems for foreign-national services and publishes operational requirements for passports, permits, passes and foreigner certificates.

## 3.3 Citizenship administration

Citizenship is constitutionally governed and implemented through the Kenya Citizenship and Immigration Act and Regulations.

The Constitution establishes citizenship by birth and registration, dual citizenship, citizenship rights and revocation provisions.

## 3.4 Refugee administration

The Refugees Act 2021 creates a separate legal and administrative pathway for asylum seekers and refugees, including refugee-status determination, documentation, travel documents and family reunification.

This must not be collapsed into ordinary immigration.

## 3.5 Courts and justice actors

Courts become relevant where administrative status is disputed, where statutory judicial determinations are required, or where review/redress is sought.

Examples include:

- foundling/citizenship-presumption proceedings;
- immigration disputes;
- citizenship revocation challenges;
- family/cross-border matters;
- document or identity disputes.

---

# 4. Journey cluster A — Birth abroad / Kenyan citizenship by birth

## Life situation

A child is born outside Kenya and one or both parents are Kenyan citizens.

## Desired outcome

Establish and evidence Kenyan citizenship and obtain the documentary records required for future identity and travel journeys.

## Journey

```text
CHILD BORN ABROAD
       ↓
Determine citizenship by birth
       ↓
Kenyan parentage evidence
       ↓
Foreign birth record
       ↓
Kenyan civil/documentary registration pathway
       ↓
Evidence of Kenyan citizenship
       ↓
Identity documentation where applicable
       ↓
Kenyan passport / travel document
```

The Constitution provides that a person is a citizen by birth if, on the date of birth, either the mother or father is a Kenyan citizen, whether or not the person is born in Kenya. [Evidence: Constitution of Kenya, Article 14.]

The Citizenship and Immigration Act similarly states that a person born outside Kenya is a citizen by birth where the mother or father was/is a citizen by birth. [Evidence: Kenya Citizenship and Immigration Act.]

### Dependencies

- parent's Kenyan citizenship evidence;
- child's foreign birth record;
- parent-child relationship evidence;
- identity consistency across records;
- passport requirements.

### Research gap

The exact current operational journey for registering/evidencing a foreign birth through Kenyan missions and/or civil-registration channels requires further primary-source verification.

---

# 5. Journey cluster B — Obtain a Kenyan passport

## Life situation

A Kenyan citizen needs international travel documentation.

## Outcome

Obtain or replace a Kenyan passport.

## Formal journey

```text
CITIZEN
  ↓
Passport application
  ↓
Citizenship/identity evidence
  ↓
Personal appearance unless dispensed with
  ↓
Application assessment
  ↓
Passport issuance
  ↓
Collection
```

The Kenya Citizenship and Immigration Act provides that every citizen is entitled, subject to the Act, to a passport or other travel document. It lists ordinary, diplomatic, East African, temporary and emergency travel documents among the available categories. [Evidence: Kenya Citizenship and Immigration Act, sections 24–27.]

The Act requires passport applications to be accompanied by specified evidence, including birth/adoption documentation, national identity documentation or citizenship registration/naturalisation evidence, photographs, consent for children/dependent persons with disabilities, fees and any additional documentation required to establish citizenship. [Evidence: Kenya Citizenship and Immigration Act, section 27.]

The Directorate of Immigration Services currently publishes first-time and replacement requirements, including original birth certificate/copy, national identity card for adults, parental documents for minors and prescribed fees. [Evidence: Directorate of Immigration Services, Application Requirements.]

### Critical dependency

```text
CITIZENSHIP
   ↓
BIRTH / ADOPTION / REGISTRATION EVIDENCE
   ↓
NATIONAL IDENTITY EVIDENCE
   ↓
PASSPORT
```

This means passport navigation can expose upstream identity problems.

---

# 6. Journey cluster C — Replace a lost, stolen, mutilated or damaged passport

```text
PASSPORT PROBLEM
       ↓
Loss / theft / damage / mutilation
       ↓
Report where required
       ↓
Replacement application
       ↓
Supporting evidence
       ↓
Assessment
       ↓
New passport
       ↓
Old document cancelled/invalidated
```

The Act requires loss or theft to be reported to the nearest police station and immigration office, or, outside Kenya, to the nearest Kenyan mission. [Evidence: Kenya Citizenship and Immigration Act, section 29.]

The current Immigration Directorate requirements distinguish ordinary replacement from mutilated/damaged passport processes and require the relevant supporting documents.

### Research gap

The practical sequence between police reporting, immigration reporting, online application, payment, biometrics and collection should be validated through current user-facing evidence.

---

# 7. Journey cluster D — Correct identity/document information

## Life situation

A person's name, date of birth, parentage, residence or other identifying information is incorrect or inconsistent across records.

## Outcome

Restore consistency and obtain corrected documentation.

```text
ERROR / INCONSISTENCY
       ↓
Identify authoritative source record
       ↓
Evidence
       ↓
Correction request
       ↓
Verification / authentication
       ↓
Correction
       ↓
Replacement downstream documents
```

The Registration of Persons Act gives the identity-management system functions including correction of errors in registration details and verification/authentication. [Evidence: Registration of Persons Act, section 9A.]

### System implication

Correction is not simply a document service.

It can be a **dependency-repair journey**:

```text
SOURCE RECORD
    ↓
IDENTITY REGISTER
    ↓
NATIONAL ID
    ↓
PASSPORT
    ↓
BANK / EMPLOYMENT / EDUCATION / PROPERTY / OTHER SYSTEMS
```

### Research gap

The precise current escalation path for conflicts between birth records, identity records, passport records and other institutional records remains to be mapped.

---

# 8. Journey cluster E — Register as an adult / obtain identity card

The Registration of Persons Act applies to Kenyan citizens aged 18 or above and requires unregistered persons reaching that age to register.

The Act requires registration particulars including name, sex, place/date of birth or apparent age, residence and biometric information.

The registration rules require evidence of date of birth/apparent age and proof of Kenyan citizenship. [Evidence: Registration of Persons Rules, current version located on Kenya Law.]

Following registration, the Act provides for issuance of an identity card.

## Journey

```text
ELIGIBLE CITIZEN
      ↓
Registration
      ↓
Identity / citizenship evidence
      ↓
Biometrics
      ↓
Registration record
      ↓
National identity card
```

The Act also states that authorities may require identity documentation when a person applies for licences, permits or other documents or when exercising lawful/judicial functions. [Evidence: Registration of Persons Act, section 10.]

### System implication

National identity is an **upstream gateway/dependency** for many later journeys.

---

# 9. Journey cluster F — Replace lost identity card

The Registration of Persons Act provides that a person who loses an identity card should report the loss without undue delay. Subject to prescribed conditions and fees, a new identity card is to be issued within the statutory period stated in the Act.

For damaged, worn or otherwise unserviceable cards, the Act provides for renewal/re-registration and surrender of the old card. [Evidence: Registration of Persons Act, section 9.]

## Journey

```text
ID CARD LOST / DAMAGED
       ↓
Report / application
       ↓
Identity verification
       ↓
Payment where applicable
       ↓
Replacement
       ↓
Updated identity document
```

### Research gap

Current practical requirements, fees, appointment/biometric steps and geographic channel variation require further empirical validation.

---

# 10. Journey cluster G — Citizenship by registration

The Constitution provides several routes to citizenship by registration, including:

- marriage to a Kenyan citizen for at least seven years;
- lawful residence in Kenya for at least seven years subject to statutory conditions;
- adoption of a non-citizen child by a Kenyan citizen.

[Evidence: Constitution of Kenya, Article 15.]

The Citizenship and Immigration Act provides the detailed statutory pathways.

## Journey

```text
ELIGIBILITY
   ↓
Identify citizenship route
   ↓
Evidence
   ↓
Application
   ↓
Citizenship assessment
   ↓
Oath / affirmation where required
   ↓
Certificate of registration
   ↓
Identity/document consequences
```

The Regulations provide for an oath/affirmation of allegiance and issuance of a certificate of registration after qualification. [Evidence: Kenya Citizenship and Immigration Regulations.]

---

# 11. Citizenship route G1 — Marriage

A foreign national married to a Kenyan citizen may qualify for registration after at least seven years, subject to statutory conditions.

The marriage may have been solemnised under a system of law recognised in Kenya, including outside Kenya. Additional statutory conditions apply. [Evidence: Kenya Citizenship and Immigration Act.]

### Dependency graph

```text
MARRIAGE
  ↓
VALIDITY / RECOGNITION
  ↓
DURATION
  ↓
IMMIGRATION / CONDUCT CONDITIONS
  ↓
CITIZENSHIP APPLICATION
```

This connects directly to the **Family / Marriage** research wave.

---

# 12. Citizenship route G2 — Lawful residence

The Act provides a route for adults who have been lawfully resident in Kenya for a continuous period of at least seven years, subject to detailed conditions including residence, knowledge of Kenya and citizenship duties, language, conduct, intention to reside, and other statutory requirements. [Evidence: Kenya Citizenship and Immigration Act.]

### Dependency graph

```text
IMMIGRATION STATUS
      ↓
LAWFUL RESIDENCE
      ↓
CONTINUITY / RESIDENCE HISTORY
      ↓
CITIZENSHIP APPLICATION
```

This demonstrates that immigration records can become evidence in a later citizenship journey.

---

# 13. Citizenship route G3 — Adopted child

A non-citizen child adopted by a Kenyan citizen may be registered as a citizen subject to the statutory requirements, including proof of the adopting parent's Kenyan citizenship, a valid recognised adoption certificate and proof of lawful residence. [Evidence: Kenya Citizenship and Immigration Act.]

This links:

```text
ADOPTION
  ↓
FAMILY STATUS
  ↓
CITIZENSHIP
  ↓
IDENTITY
  ↓
PASSPORT
```

This is a direct dependency on the Family/Children ecosystem.

---

# 14. Citizenship route G4 — Stateless persons

The Citizenship and Immigration Act contains a statutory pathway concerning persons who have no enforceable claim to the citizenship of a recognised state and who have been living in Kenya continuously since 12 December 1963, subject to the Act's conditions. [Evidence: Kenya Citizenship and Immigration Act.]

### Research status

The existence and statutory conditions are established.

The practical current accessibility and operational pathway require separate research, including historical communities, documentary evidence and institutional processing.

This should remain a **specialised research branch**, not be merged into ordinary naturalisation.

---

# 15. Journey cluster H — Regain Kenyan citizenship

The Constitution provides that a Kenyan citizen by birth who ceased to be a Kenyan citizen because they acquired another country's citizenship is entitled on application to regain Kenyan citizenship. [Evidence: Constitution of Kenya, Article 14(5).]

The Citizenship and Immigration Act provides an application pathway requiring evidence of previous Kenyan citizenship and citizenship of the other country. [Evidence: Kenya Citizenship and Immigration Act.]

## Journey

```text
FORMER KENYAN CITIZEN
       ↓
Evidence of previous citizenship
       ↓
Evidence of current foreign citizenship
       ↓
Application
       ↓
Registration / certificate
       ↓
Identity and passport consequences
```

This is particularly important for diaspora journeys.

---

# 16. Journey cluster I — Dual citizenship

The Constitution permits a citizen by birth to retain Kenyan citizenship after acquiring another citizenship.

The Citizenship and Immigration Act requires disclosure of dual citizenship in the prescribed manner. [Evidence: Constitution Article 16; Kenya Citizenship and Immigration Act.]

### Journey

```text
KENYAN CITIZEN
      ↓
Acquires foreign citizenship
      ↓
Dual-citizenship status
      ↓
Disclosure / documentation
      ↓
Continued Kenyan citizenship rights
```

### Research gap

Current operational disclosure channels and the interaction between dual citizenship, passports, public office and other legal contexts require additional research.

---

# 17. Journey cluster J — Renounce Kenyan citizenship

The Act provides for voluntary renunciation subject to statutory safeguards.

The Cabinet Secretary must be satisfied about identity and residence and must inform the person of the implications. Renunciation cannot be registered where the statutory conditions preventing registration apply, including where it would render the applicant stateless. [Evidence: Kenya Citizenship and Immigration Act, section 19.]

## Journey

```text
CITIZEN
 ↓
Decision to renounce
 ↓
Identity/residence verification
 ↓
Statutory assessment
 ↓
Declaration
 ↓
Registration of renunciation
 ↓
Surrender of citizenship documents
 ↓
Change in legal status
```

This is a high-consequence status-changing journey.

---

# 18. Journey cluster K — Permanent residence

The Citizenship and Immigration Act identifies categories eligible to apply for permanent residence, including certain former citizens, long-term work-permit holders, specified children/dependants, spouses of Kenyan citizens and widows/widowers of Kenyan citizens. [Evidence: Kenya Citizenship and Immigration Act, section 37.]

### Journey

```text
FOREIGN NATIONAL / FORMER CITIZEN
       ↓
Identify eligibility class
       ↓
Evidence of qualifying status/history
       ↓
Application
       ↓
Assessment
       ↓
Permanent residence status
       ↓
Downstream identity/immigration documentation
```

### Important distinction

Permanent residence is **not citizenship**.

The knowledge graph must model:

```text
CITIZENSHIP STATUS
        ≠
RESIDENCE STATUS
        ≠
TRAVEL DOCUMENT
        ≠
FOREIGN-NATIONAL REGISTRATION
```

---

# 19. Journey cluster L — Foreign-national registration

The Directorate of Immigration Services currently states that foreigners residing in Kenya for more than 90 days must be registered and issued a foreign-national certificate (commonly referred to as an alien card).

The published process includes online application, supporting documents, appointment, document verification, biometric capture, a waiting slip and later collection. [Evidence: Directorate of Immigration Services, Issuance of Foreigner Certificate.]

## Journey

```text
FOREIGN NATIONAL
       ↓
Residence > statutory threshold
       ↓
Online application
       ↓
Supporting evidence
       ↓
Appointment
       ↓
Verification
       ↓
Biometrics
       ↓
Waiting document
       ↓
Foreigner certificate
```

### Dependency

A foreign-national certificate depends on an underlying lawful immigration status such as a permit, permanent residence or pass.

---

# 20. Journey cluster M — Work permits and passes

The Directorate of Immigration Services currently states that permit and pass applications are submitted online through the eFNS portal.

Published categories include:

- Special Pass
- Student's Pass
- Internship/Research Pass
- Dependant's Pass
- Class A
- Class B
- Class C
- Class D
- Class F
- Class G
- Class I
- Class K
- Class M

[Evidence: Directorate of Immigration Services, Work Permits and Passes.]

The underlying statutory framework is in sections 36, 40, 41 and 42 of the Kenya Citizenship and Immigration Act and attendant Regulations.

### Journey

```text
PURPOSE OF STAY
      ↓
Eligibility class
      ↓
Supporting documents
      ↓
Online eFNS application
      ↓
Assessment
      ↓
Decision
      ↓
Permit/pass issued
      ↓
Endorsement / use
      ↓
Renewal / change / expiry
```

---

# 21. Journey cluster N — Student / dependant / special passes

These should be modelled as separate **journey variants**, not simply as one "permit service".

Example:

```text
FOREIGN STUDENT
   ↓
Admission
   ↓
Student pass
   ↓
Residence
   ↓
Foreign-national registration
   ↓
Study
   ↓
Renewal / change / exit
```

Example:

```text
DEPENDANT
   ↓
Relationship to qualifying person
   ↓
Dependant's pass
   ↓
Residence
   ↓
Foreign-national registration
```

This creates a direct connection to the Family ecosystem.

---

# 22. Journey cluster O — Entry into Kenya

The Citizenship and Immigration Act distinguishes entry from mere physical arrival: entry is admission into Kenya at a designated port of entry on the basis of valid authority.

The Act also provides circumstances in which a non-citizen may be refused entry, including inadmissibility and prohibited-immigrant grounds. [Evidence: Kenya Citizenship and Immigration Act.]

## Journey

```text
TRAVELLER
  ↓
Travel document
  ↓
Entry authority where required
  ↓
Designated port of entry
  ↓
Immigration examination
  ↓
Admission / refusal / other decision
  ↓
Entry
```

### Key distinction

```text
TRAVEL DOCUMENT
      ≠
ENTRY AUTHORITY
      ≠
RIGHT TO RESIDE
```

This is central to immigration navigation.

---

# 23. Journey cluster P — Exit from Kenya

Exit is separately defined under the Citizenship and Immigration Act as departure from Kenya through a designated port of entry in compliance with the Act.

The practical journey requires further research into:

- document checks;
- immigration controls;
- status/permit conditions;
- minors;
- overstays;
- deportation/removal;
- cross-border travel documents.

These should remain distinct research branches.

---

# 24. Journey cluster Q — Refugee / asylum pathway

The Refugees Act 2021 establishes a distinct refugee-status determination system.

An asylum seeker may make an application directly to the Commissioner or through an authorised officer. An authorised officer receiving an asylum seeker is required to refer them to the relevant authority. The Commissioner may require oral or documentary evidence and must notify the applicant in writing of the decision; a refusal must include reasons. [Evidence: Refugees Act 2021.]

## Journey

```text
PERSON SEEKS PROTECTION
       ↓
Asylum presentation
       ↓
Referral / registration
       ↓
Refugee-status application
       ↓
Interview / evidence
       ↓
Status determination
       ↓
Recognition OR refusal
       ↓
Documentation / appeal / other pathway
```

### Critical architecture rule

Refugee navigation must not be treated as an ordinary visa/permit pathway.

It is a **protection/status-determination journey** with a distinct legal basis.

---

# 25. Journey cluster R — Refugee documentation and travel

The Refugees Act provides for regulations concerning identification and travel documents for refugees and family members, documents for persons awaiting determination, validity and related rights. [Evidence: Refugees Act 2021.]

### Dependency graph

```text
ASYLUM / REFUGEE STATUS
        ↓
REFUGEE DOCUMENTATION
        ↓
IDENTITY
        ↓
SERVICES / MOVEMENT / TRAVEL
```

Family reunification is also expressly contemplated in the regulatory framework. [Evidence: Refugees Act 2021.]

---

# 26. Journey cluster S — Cross-border family

Cross-border families can activate several systems simultaneously:

```text
KENYAN CITIZEN
      +
FOREIGN SPOUSE
      +
CHILDREN
      +
FOREIGN BIRTH / MARRIAGE RECORDS
      ↓
CITIZENSHIP
      ↓
IMMIGRATION STATUS
      ↓
IDENTITY
      ↓
PASSPORTS
      ↓
RESIDENCE
      ↓
FAMILY REUNIFICATION
      ↓
EDUCATION / HEALTH / PROPERTY / SUCCESSION
```

This should become a flagship cross-domain journey.

### Research gaps

Further research is required for:

- foreign marriage recognition/documentation;
- foreign birth registration;
- children with mixed nationality;
- residence status of spouses;
- citizenship by marriage;
- dual nationality;
- death of a Kenyan citizen abroad;
- inheritance involving foreign beneficiaries;
- children travelling with one parent;
- guardianship across borders.

---

# 27. Journey cluster T — Death abroad

This is a major bridge to the previous Family / Death / Succession wave.

```text
KENYAN CITIZEN DIES ABROAD
       ↓
Foreign death registration
       ↓
Kenyan mission / relevant Kenyan authority
       ↓
Kenyan documentary consequences
       ↓
Family
       ↓
Estate
       ↓
Succession
       ↓
Property / bank / pension / insurance
```

### Research gap

The exact current operational pathway for registering or recording deaths occurring abroad and integrating them with Kenyan civil records requires dedicated primary-source research.

---

# 28. Journey cluster U — Birth abroad

```text
CHILD BORN ABROAD
       ↓
Foreign birth certificate
       ↓
Kenyan parent citizenship evidence
       ↓
Kenyan registration/documentation
       ↓
Citizenship evidence
       ↓
Passport
       ↓
Identity ecosystem
```

This should be linked directly to:

- Birth registration;
- Citizenship by birth;
- Passport;
- Family;
- Education;
- succession/estate where the child is a beneficiary.

---

# 29. Journey cluster V — Marriage abroad

A marriage outside Kenya can become relevant to:

- citizenship by marriage;
- immigration status;
- family status;
- succession;
- matrimonial property;
- child status;
- dependant status.

The Citizenship and Immigration Act expressly recognises, for citizenship-by-marriage purposes, marriages solemnised under a system of law recognised in Kenya whether solemnised in Kenya or outside Kenya. [Evidence: Kenya Citizenship and Immigration Act.]

The exact documentary-recognition pathway remains a research gap and must not be inferred from the citizenship provision alone.

---

# 30. Master dependency graph

```text
BIRTH
  ↓
BIRTH RECORD
  ↓
CITIZENSHIP
  ↓
NATIONAL IDENTITY
  ↓
PASSPORT
  ↓
INTERNATIONAL MOVEMENT
  ↓
ENTRY / RESIDENCE
  ↓
IMMIGRATION STATUS
  ↓
FOREIGN-NATIONAL REGISTRATION
  ↓
WORK / STUDY / FAMILY / BUSINESS
```

Parallel branch:

```text
MARRIAGE
  ↓
FAMILY STATUS
  ↓
CITIZENSHIP BY MARRIAGE
  ↓
IMMIGRATION / RESIDENCE
```

Parallel branch:

```text
ADOPTION
  ↓
PARENT-CHILD RELATIONSHIP
  ↓
CITIZENSHIP
  ↓
IDENTITY
  ↓
PASSPORT
```

Parallel branch:

```text
DEATH ABROAD
  ↓
CIVIL RECORD
  ↓
FAMILY
  ↓
SUCCESSION
  ↓
CROSS-BORDER ASSETS
```

---

# 31. High-value system dependencies

| ID | Dependency | Status |
|---|---|---|
| DEP-I001 | Birth record → identity | Established |
| DEP-I002 | Birth record → passport | Established |
| DEP-I003 | Citizenship → passport entitlement | Established |
| DEP-I004 | National ID → passport application for adults | Established in current requirements |
| DEP-I005 | Citizenship → identity registration | Established |
| DEP-I006 | Immigration status → foreign-national registration | Established |
| DEP-I007 | Permit/pass → lawful residence | Established |
| DEP-I008 | Lawful residence history → citizenship by registration | Established |
| DEP-I009 | Marriage → citizenship by marriage | Established |
| DEP-I010 | Adoption → citizenship registration | Established |
| DEP-I011 | Dual citizenship → disclosure | Established |
| DEP-I012 | Former citizenship + foreign citizenship → regain citizenship | Established |
| DEP-I013 | Death abroad → family/succession documentation | Research gap |
| DEP-I014 | Foreign marriage → Kenyan family/immigration recognition | Research gap |
| DEP-I015 | Foreign birth → Kenyan civil-record integration | Research gap |
| DEP-I016 | Refugee status → refugee identity/travel documents | Established |
| DEP-I017 | Immigration status → work/study/family access | Partly established; operational mapping needed |
| DEP-I018 | Identity correction → downstream document correction | Strong system inference; operational evidence needed |

---

# 32. Friction and failure hypotheses

These are **hypotheses, not established user-experience findings**.

### FR-I001 — Upstream documentation failure

A passport or identity application can expose an inconsistency originating in a birth, adoption or citizenship record.

### FR-I002 — Cross-system inconsistency

Different government systems may contain inconsistent versions of a person's name, date of birth, parentage or nationality.

This is a research hypothesis requiring empirical validation.

### FR-I003 — Status/document conflation

Users may treat citizenship, identity documentation, passport possession and immigration status as interchangeable when legally they are distinct.

### FR-I004 — Foreign-record dependency

Cross-border journeys can depend on foreign documents whose format, authentication and recognition may vary.

### FR-I005 — Channel fragmentation

Online submission may coexist with physical appearance, biometrics, document verification or collection.

The Directorate's current foreign-national and permit processes already demonstrate this hybrid pattern.

### FR-I006 — Status-transition complexity

A person may move through:

```text
FOREIGN NATIONAL
 → PERMIT HOLDER
 → PERMANENT RESIDENT
 → CITIZEN
```

Each status can have different documentary and legal consequences.

### FR-I007 — Family dependency

A dependant's immigration status can depend on another person's status.

### FR-I008 — Death/disability interruption

Loss of the principal document holder can create downstream family and immigration problems.

### FR-I009 — Refugee/ordinary immigration distinction

Treating protection-seeking persons as ordinary immigration applicants could produce a fundamentally incorrect journey model.

---

# 33. Redress architecture

Redress should be mapped separately from primary application channels.

Potential redress layers include:

```text
FIRST-LINE ADMINISTRATIVE REVIEW
          ↓
SUPERVISORY / INSTITUTIONAL ESCALATION
          ↓
FORMAL ADMINISTRATIVE / STATUTORY REVIEW
          ↓
COURT / JUDICIAL REVIEW WHERE AVAILABLE
          ↓
OTHER CONSTITUTIONAL / RIGHTS-BASED REMEDIES
```

The exact route must be mapped separately for:

- identity registration;
- citizenship;
- passport;
- immigration status;
- refugee status;
- foreign-national registration.

No generic "complaints process" should be substituted for actual evidence.

---

# 34. Channel architecture

The current evidence indicates a hybrid channel ecosystem.

## Digital

- eFNS for permits/passes and foreign-national services.
- Online passport application processes.
- Government digital systems for identity/citizenship-related transactions.

## Physical

- registration offices;
- immigration offices;
- appointment/biometric locations;
- passport collection points;
- ports of entry;
- police stations for certain loss reports;
- Kenyan missions abroad;
- courts.

## Cross-border

- Kenyan embassies/high commissions/missions;
- foreign civil authorities;
- foreign immigration authorities;
- international travel infrastructure.

### Key research question

For every journey, the project should distinguish:

> **submission channel ≠ verification channel ≠ biometric channel ≠ decision channel ≠ collection channel ≠ redress channel.**

---

# 35. Evidence classification

## Authoritative legal evidence

- Constitution of Kenya.
- Kenya Citizenship and Immigration Act.
- Kenya Citizenship and Immigration Regulations.
- Registration of Persons Act.
- Registration of Persons Rules.
- Refugees Act 2021.

## Institutional procedural evidence

- Directorate of Immigration Services published passport requirements.
- Directorate of Immigration Services foreign-national registration process.
- Directorate of Immigration Services work-permit/pass process.

## Not yet established

- actual user completion times;
- failure rates;
- geographic variation;
- informal practices;
- undocumented discretionary requirements;
- user-reported friction;
- practical cross-border document-recognition problems.

These must not be converted into facts without evidence.

---

# 36. Important legal/system distinctions

The research confirms the need to preserve the following distinctions in the knowledge graph:

```text
CITIZENSHIP
   ≠
NATIONALITY DOCUMENT
   ≠
IDENTITY CARD
   ≠
PASSPORT
   ≠
RESIDENCE STATUS
   ≠
WORK PERMIT
   ≠
FOREIGNER CERTIFICATE
   ≠
REFUGEE DOCUMENT
```

Similarly:

```text
BIRTH RECORD
   ≠
CITIZENSHIP CERTIFICATE
   ≠
IDENTITY CARD
   ≠
PASSPORT
```

One document may provide evidence of a status, but the document and the legal status should remain separate entities.

---

# 37. Cross-domain relationships

## Family

Marriage and adoption can create citizenship/immigration consequences.

## Children

A child's nationality, parentage, adoption and guardianship can affect identity and travel.

## Employment

Foreign workers require immigration status appropriate to the employment pathway.

## Education

Foreign students require appropriate immigration documentation.

## Property

Citizenship/residence status can intersect with property and land rights, requiring separate legal research.

## Finance

Identity verification can become a prerequisite for banking and financial services.

## Social protection

Identity and citizenship documentation can become eligibility/access dependencies.

## Courts

Identity/status disputes may require judicial determination or review.

## Succession

Citizenship, family relationship and identity evidence can become relevant to inheritance and estate administration.

---

# 38. Major research gaps preserved

1. Exact current birth-abroad registration workflow.
2. Exact current death-abroad registration workflow.
3. Foreign marriage recognition/documentation workflow.
4. Current Kenyan-mission workflows for citizenship and civil documents.
5. Current passport workflow for applicants abroad.
6. Exact practical correction pathway across civil registry, identity and passport records.
7. Identity-vetting practices and geographic variation.
8. Practical consequences of mismatched identity records.
9. Current citizenship application processing workflow.
10. Current citizenship registration timelines.
11. Citizenship application refusal/review/redress journey.
12. Dual-citizenship disclosure workflow in practice.
13. Regaining-citizenship workflow in practice.
14. Renunciation workflow in practice.
15. Permanent-residence operational journey.
16. Current entry/exit experience and refusal pathways.
17. Current eTA/visa relationship to entry authority and other immigration statuses.
18. Permit/pass renewal and status-transition journeys.
19. Family-member/dependant status transitions.
20. Refugee-status appeal pathway in practice.
21. Refugee documentation and movement restrictions in practice.
22. Statelessness registration pathway.
23. Cross-border children and mixed-nationality families.
24. Death of a Kenyan citizen abroad and estate administration.
25. Cross-border succession involving Kenyan property.
26. Cross-border document authentication/recognition.
27. Geographic variation in access to registration/immigration services.
28. Digital exclusion and assisted-digital channels.
29. Actual user-reported friction and failure rates.
30. Institutional-to-institutional data exchange in practice.

---

# 39. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed at this stage.**

The wave does, however, reinforce several modelling requirements already implied by the frozen architecture:

1. **Status must be separate from document.**
2. **Document must be separate from evidence.**
3. **A single life event can activate several legal statuses.**
4. **One journey can depend on another institution's record.**
5. **Cross-border journeys require foreign-side dependencies.**
6. **A channel may perform only one step of a larger journey.**
7. **Redress must be modelled as a journey, not as a field containing a phone number.**
8. **Identity is an ecosystem dependency, not merely a service category.**

These are treated as working architectural interpretations, not amendments to the frozen baseline.

---

# 40. Master journey inventory for integration

| ID | Life situation / need | Primary journey |
|---|---|---|
| J-I001 | Need Kenyan identity | Adult identity registration |
| J-I002 | Lost ID | ID replacement |
| J-I003 | Damaged ID | ID renewal/replacement |
| J-I004 | Incorrect identity information | Identity correction |
| J-I005 | Need international travel | Passport |
| J-I006 | Lost passport | Passport replacement |
| J-I007 | Passport damaged | Passport replacement |
| J-I008 | Child born abroad | Citizenship/documentation |
| J-I009 | Kenyan parent abroad | Child citizenship evidence |
| J-I010 | Foreign spouse of Kenyan | Citizenship by marriage |
| J-I011 | Long-term foreign resident | Citizenship by lawful residence |
| J-I012 | Adopted non-citizen child | Citizenship registration |
| J-I013 | Former Kenyan citizen | Regain citizenship |
| J-I014 | Dual-national Kenyan | Dual citizenship |
| J-I015 | Give up Kenyan citizenship | Renunciation |
| J-I016 | Former/foreign person seeking permanent status | Permanent residence |
| J-I017 | Foreign national living in Kenya | Foreigner registration |
| J-I018 | Foreign worker | Work permit |
| J-I019 | Foreign student | Student pass |
| J-I020 | Foreign dependant | Dependant pass |
| J-I021 | Short-term immigration need | Special pass |
| J-I022 | Enter Kenya | Entry/immigration control |
| J-I023 | Leave Kenya | Exit |
| J-I024 | Seek international protection | Asylum/refugee status |
| J-I025 | Refugee needs identity/travel evidence | Refugee documentation |
| J-I026 | Stateless person | Statelessness/citizenship pathway |
| J-I027 | Marriage abroad | Recognition/documentation/citizenship consequences |
| J-I028 | Death abroad | Kenyan civil/family/estate consequences |
| J-I029 | Cross-border family | Combined citizenship/immigration/family journey |
| J-I030 | Cross-border inheritance | Identity/status/succession/property journey |

---

# 41. Next Task

The continuous master queue should **not stop here**.

The next dependent research package is:

## **Cross-Border and Diaspora Deepening**

Priority order:

1. Kenyan citizens abroad;
2. Kenyan missions and consular channels;
3. birth abroad;
4. marriage abroad;
5. death abroad;
6. passports abroad;
7. citizenship applications from abroad;
8. dual citizenship and regained citizenship;
9. children of diaspora citizens;
10. cross-border family and guardianship;
11. cross-border property;
12. cross-border succession;
13. authentication/legalisation of foreign documents;
14. emergency assistance and repatriation;
15. actual user journeys and friction evidence.

This should then feed into the wider **Identity → Citizenship → Immigration → Family → Property → Succession → Cross-Border** dependency graph.

---

## 42. Primary sources used

- Constitution of Kenya — Kenya Law: https://new.kenyalaw.org/akn/ke/act/2010/constitution
- Kenya Citizenship and Immigration Act — Kenya Law: https://new.kenyalaw.org/akn/ke/act/2011/12/eng%402022-12-31
- Kenya Citizenship and Immigration Regulations — Kenya Law: https://new.kenyalaw.org/akn/ke/act/ln/2012/64/eng%402025-05-30
- Registration of Persons Act — Kenya Law: https://new.kenyalaw.org/akn/ke/act/1947/33/eng%402022-12-31
- Registration of Persons Rules — Kenya Law: https://new.kenyalaw.org/akn/ke/act/gn/1949/894/eng%402025-10-31
- Refugees Act 2021 — Kenya Law: https://new.kenyalaw.org/akn/ke/act/2021/10/eng%402022-12-31
- Directorate of Immigration Services — Application Requirements: https://immigration.go.ke/application-requirements/
- Directorate of Immigration Services — Work Permits and Passes: https://immigration.go.ke/work-permits-and-passes/
- Directorate of Immigration Services — Foreigner Certificate: https://immigration.go.ke/issuance-of-foreign-nationals-certificate-alien-card/

---

**Status:** Research wave completed as a working evidence package; master research programme remains active.  
**Frozen architecture:** preserved.  
**Next task:** Cross-Border and Diaspora Deepening.
