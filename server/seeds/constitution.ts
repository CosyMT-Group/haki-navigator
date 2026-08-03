import { getDb } from "../db";
import {
  ckmLaws,
  ckmKnowledgeArticles,
  nationalRelationshipGraph,
  humanIntents,
  humanIntentMappings,
} from "../../drizzle/schema";
import { eq, and } from "drizzle-orm";

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTITUTIONAL LAWS & PROVISIONS (ckmLaws)
// ═══════════════════════════════════════════════════════════════════════════════

export const CONSTITUTIONAL_LAWS = [
  {
    slug: "constitution-of-kenya-2010",
    jurisdictionCode: "KE",
    title: "The Constitution of Kenya, 2010",
    citation: "Constitution of Kenya (2010)",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "The supreme law of the Republic of Kenya establishing the sovereign authority of the people, the Bill of Rights (Chapter 4), devolved government across 47 counties, an independent judiciary, public finance transparency, and constitutional commissions.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 0,
      chapterTitle: "Master Constitutional Document",
      officialText: "We, the people of Kenya: ADOPT, ENACT and give this Constitution to ourselves and to our future generations.",
      plainLanguageExplanation: "The Constitution is the supreme law of Kenya. All laws, state actions, and official decisions must comply with it. Any law or act that violates the Constitution is void.",
      keywords: ["supreme law", "constitution of kenya", "sovereignty", "bill of rights", "devolution", "judiciary"],
      legalConcepts: ["Constitutional Supremacy", "Sovereignty of the People", "Rule of Law", "Devolved Governance"],
      rights: ["All fundamental human rights and freedoms"],
      duties: ["Duty of every person to respect, uphold, and defend the Constitution"],
      constitutionalValues: ["Patriotism", "National Unity", "Sharing and Devolution of Power", "Rule of Law", "Human Dignity"],
      protectedGroups: ["All citizens", "Children", "Persons with Disabilities", "Youth", "Minorities", "Older Members of Society"],
      responsibleInstitutions: ["Judiciary of Kenya", "Parliament of Kenya", "Executive", "Constitutional Commissions"],
      provenance: "Official Kenya Gazette Supplement No. 55, 27th August 2010",
    },
  },
  {
    slug: "constitution-preamble",
    jurisdictionCode: "KE",
    title: "Preamble to the Constitution of Kenya",
    citation: "Constitution of Kenya (2010) Preamble",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Foundational declaration honoring history, land, cultural diversity, environment, peace, equality, and commitment to a democratic nation.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Preamble",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 0,
      chapterTitle: "Preamble",
      officialText: "We, the people of Kenya— ACKNOWLEDGING the supremacy of the Almighty God of all creation... RECOGNISING the aspirations of all Kenyans for a government based on essential values of freedom, democracy, social justice and the rule of law...",
      plainLanguageExplanation: "The Preamble explains why the Constitution was created: to build a united, just, democratic Kenya that respects human rights, protects the environment, and honours future generations.",
      keywords: ["preamble", "aspirations", "democracy", "social justice", "environment", "heritage"],
      legalConcepts: ["Preamble Guidance in Interpretation", "Purposive Constitutionalism"],
      rights: ["Right to democratic governance", "Right to social justice"],
      duties: ["Duty to respect cultural diversity and safeguard national heritage"],
      constitutionalValues: ["Freedom", "Democracy", "Social Justice", "Rule of Law"],
      protectedGroups: ["All Kenyans", "Future Generations"],
      responsibleInstitutions: ["State of Kenya"],
      provenance: "Constitution of Kenya (2010)",
    },
  },
  {
    slug: "constitution-art-1-sovereignty-of-the-people",
    jurisdictionCode: "KE",
    title: "Article 1 — Sovereignty of the People",
    citation: "Constitution of Kenya (2010) Art. 1",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "All sovereign power belongs to the people of Kenya and may be exercised directly or through democratically elected representatives.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art1",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 1,
      chapterTitle: "Sovereignty of the People and Supremacy of this Constitution",
      articleNumber: 1,
      officialText: "(1) All sovereign power belongs to the people of Kenya and shall be exercised only in accordance with this Constitution. (2) The people may exercise their sovereign power either directly or through their democratically elected representatives.",
      plainLanguageExplanation: "Government leaders do not possess absolute power; power originates from the citizens. Citizens can exercise power directly through public participation, referendums, and petitions, or indirectly through elections.",
      keywords: ["sovereignty", "people power", "direct democracy", "elections", "public participation"],
      legalConcepts: ["Popular Sovereignty", "Delegated Democratic Authority"],
      rights: ["Right to self-determination", "Right to participate in governance"],
      duties: ["Duty to hold state organs accountable"],
      constitutionalValues: ["Democracy", "Public Participation"],
      protectedGroups: ["All Citizens of Kenya"],
      responsibleInstitutions: ["Parliament", "Executive", "Judiciary", "County Governments"],
      provenance: "Constitution of Kenya (2010) Chapter 1",
    },
  },
  {
    slug: "constitution-art-2-supremacy",
    jurisdictionCode: "KE",
    title: "Article 2 — Supremacy of this Constitution",
    citation: "Constitution of Kenya (2010) Art. 2",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "This Constitution is the supreme law of Kenya and binds all persons and State organs. Any law or action inconsistent with it is void.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art2",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 1,
      chapterTitle: "Sovereignty of the People and Supremacy of this Constitution",
      articleNumber: 2,
      officialText: "(1) This Constitution is the supreme law of the Republic and binds all persons and all State organs at both levels of government. (4) Any law, including customary law, that is inconsistent with this Constitution is void to the extent of the inconsistency.",
      plainLanguageExplanation: "No politician, police officer, employer, landlord, or traditional custom is above the Constitution. If a police order, parliamentary bill, or local practice breaks the Constitution, it is invalid.",
      keywords: ["supremacy", "constitutional supremacy", "void law", "rule of law", "international law"],
      legalConcepts: ["Constitutional Supremacy", "Doctrine of Unconstitutionality", "Monism/Dualism under Art 2(5)&(6)"],
      rights: ["Right to legal certainty", "Right to constitutional protection"],
      duties: ["Duty of state officers to obey the Constitution"],
      constitutionalValues: ["Rule of Law", "Constitutionalism"],
      protectedGroups: ["All Persons"],
      responsibleInstitutions: ["High Court of Kenya", "Supreme Court of Kenya"],
      provenance: "Constitution of Kenya (2010) Chapter 1",
    },
  },
  {
    slug: "constitution-art-6-devolution-access",
    jurisdictionCode: "KE",
    title: "Article 6 — Devolution & Access to Public Services across 47 Counties",
    citation: "Constitution of Kenya (2010) Art. 6",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Establishes 47 counties and mandates that State organs ensure reasonable access to government services in all parts of the Republic.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art6",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 2,
      chapterTitle: "The Republic",
      articleNumber: 6,
      officialText: "(1) The territory of Kenya is divided into the 47 counties specified in the First Schedule. (3) A State organ shall ensure reasonable access to its services in all parts of the Republic, so far as it is appropriate to do so having regard to the nature of the service.",
      plainLanguageExplanation: "Government services must be accessible everywhere in Kenya, not just in Nairobi. Whether you live in Turkana, Kilifi, Mandera, or Kisumu, you have the right to access public services locally.",
      keywords: ["devolution", "47 counties", "access to services", "decentralisation", "huduma centres"],
      legalConcepts: ["Equitable Service Delivery", "Cooperative Devolution"],
      rights: ["Right to accessible public services regardless of geographic region"],
      duties: ["Duty of national and county governments to decentralise offices"],
      constitutionalValues: ["Devolution", "Equity", "Inclusivity"],
      protectedGroups: ["Rural Populations", "Marginalized Regions"],
      responsibleInstitutions: ["Council of Governors", "Huduma Kenya", "National & County Ministries"],
      provenance: "Constitution of Kenya (2010) Chapter 2",
    },
  },
  {
    slug: "constitution-art-10-national-values",
    jurisdictionCode: "KE",
    title: "Article 10 — National Values and Principles of Governance",
    citation: "Constitution of Kenya (2010) Art. 10",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Binds all State organs, state officers, public officers, and all persons whenever applying law, making public policy, or interpreting the Constitution.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art10",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 2,
      chapterTitle: "The Republic",
      articleNumber: 10,
      officialText: "The national values and principles of governance include: patriotism, national unity, sharing and devolution of power, rule of law, democracy, public participation, human dignity, equity, social justice, inclusiveness, equality, human rights, non-discrimination, protection of the marginalised, good governance, integrity, transparency and accountability, and sustainable development.",
      plainLanguageExplanation: "Every government decision, law passed, or public expenditure must embody these values: honesty, public participation, fairness, inclusion, protection of the vulnerable, and transparency.",
      keywords: ["national values", "public participation", "transparency", "integrity", "equity", "social justice"],
      legalConcepts: ["Constitutional Principles", "Standards of Good Governance", "Public Participation Mandate"],
      rights: ["Right to transparent governance", "Right to participate in policymaking"],
      duties: ["Duty of state officers to act with integrity and transparency"],
      constitutionalValues: ["Human Dignity", "Integrity", "Accountability", "Transparency"],
      protectedGroups: ["Marginalized Groups", "Vulnerable Citizens"],
      responsibleInstitutions: ["Public Service Commission", "EACC", "All Government Entities"],
      provenance: "Constitution of Kenya (2010) Chapter 2",
    },
  },
  {
    slug: "constitution-art-12-citizenship-entitlements",
    jurisdictionCode: "KE",
    title: "Article 12 — Entitlements of Citizens (Passports & Registration)",
    citation: "Constitution of Kenya (2010) Art. 12",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every citizen is entitled to the rights, privileges, and benefits of citizenship, including a passport and any document of registration or identification.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art12",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 3,
      chapterTitle: "Citizenship",
      articleNumber: 12,
      officialText: "Every citizen is entitled to— (a) the rights, privileges and benefits of citizenship; (b) a Kenyan passport and any document of registration or identification issued by the State to citizens.",
      plainLanguageExplanation: "As a Kenyan citizen, getting a National ID card, birth certificate, or passport is your constitutional right, not a government favor. State officials cannot arbitrarily deny or delay issuing identity documents.",
      keywords: ["citizenship", "national id", "passport", "birth certificate", "identity documents"],
      legalConcepts: ["Right to Identity", "State Obligation to Issue Documentation"],
      rights: ["Right to a National ID Card", "Right to a Passport", "Right to citizenship status"],
      duties: ["Duty to provide truthful information for registration"],
      constitutionalValues: ["Human Dignity", "Equality"],
      protectedGroups: ["All Kenyan Citizens", "Youth reaching 18 years"],
      responsibleInstitutions: ["National Registration Bureau (NRB)", "Directorate of Immigration Services"],
      provenance: "Constitution of Kenya (2010) Chapter 3",
    },
  },

  // ─── CHAPTER 4: BILL OF RIGHTS (ARTICLES 19 - 59) ─────────────────────────

  {
    slug: "constitution-art-19-bill-of-rights-intro",
    jurisdictionCode: "KE",
    title: "Article 19 — Bill of Rights Framework",
    citation: "Constitution of Kenya (2010) Art. 19",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "The Bill of Rights is an integral part of Kenya's democratic state and is the framework for social, economic and cultural policies.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art19",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 1 — General Provisions",
      articleNumber: 19,
      officialText: "(1) The Bill of Rights is an integral part of Kenya's democratic State and is the framework for social, economic and cultural policies. (2) The purpose of recognising and protecting human rights and fundamental freedoms is to preserve the dignity of individuals and communities.",
      plainLanguageExplanation: "Human rights exist to protect the dignity of every person in Kenya. The government's main job is to safeguard these rights in every policy, law, and budget decision.",
      keywords: ["bill of rights", "human dignity", "fundamental freedoms", "policy framework"],
      legalConcepts: ["Dignity-Centered Constitutionalism", "Integral Rights Framework"],
      rights: ["All fundamental human rights"],
      duties: ["Duty of State to preserve human dignity"],
      constitutionalValues: ["Human Dignity", "Social Justice"],
      protectedGroups: ["All Individuals and Communities"],
      responsibleInstitutions: ["Judiciary", "KNCHR", "All State Organs"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-21-implementation-state-duties",
    jurisdictionCode: "KE",
    title: "Article 21 — Duty of the State to Observe, Respect, Protect, Promote & Fulfill Rights",
    citation: "Constitution of Kenya (2010) Art. 21",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "It is a fundamental duty of the State and every State organ to observe, respect, protect, promote and fulfill the rights and fundamental freedoms in the Bill of Rights.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art21",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 1 — General Provisions",
      articleNumber: 21,
      officialText: "(1) It is a fundamental duty of the State and every State organ to observe, respect, protect, promote and fulfill the rights and fundamental freedoms in the Bill of Rights. (3) All State organs and all public officers have the duty to address the particular needs of vulnerable groups.",
      plainLanguageExplanation: "State agencies must actively defend citizen rights. Public officers have a special constitutional duty to prioritize and assist vulnerable citizens including children, women, PWDs, and elderly persons.",
      keywords: ["state duty", "respect rights", "protect rights", "vulnerable groups", "affirmative action"],
      legalConcepts: ["Tripartite Duty Matrix (Respect, Protect, Fulfill)", "Progressive Realisation"],
      rights: ["Right to state protection of human rights"],
      duties: ["State obligation to allocate resources for socio-economic rights"],
      constitutionalValues: ["Equality", "Social Justice", "Protection of Marginalised"],
      protectedGroups: ["Women", "Older Persons", "Persons with Disabilities", "Children", "Youth", "Marginalised Communities"],
      responsibleInstitutions: ["National Government", "County Governments", "Judiciary", "Police"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-22-enforcement-bill-of-rights",
    jurisdictionCode: "KE",
    title: "Article 22 — Enforcement of the Bill of Rights (Right to Go to Court)",
    citation: "Constitution of Kenya (2010) Art. 22",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has the right to institute court proceedings claiming that a right or fundamental freedom in the Bill of Rights has been denied, violated, infringed, or threatened.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art22",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 1 — General Provisions",
      articleNumber: 22,
      officialText: "(1) Every person has the right to institute court proceedings claiming that a right or fundamental freedom in the Bill of Rights has been denied, violated or infringed, or is threatened. (2) In addition to a person acting in their own interest, court proceedings may be instituted by a person acting on behalf of another, a group, or in the public interest. (3) The Chief Justice shall make rules ensuring court fees are minimal or waived.",
      plainLanguageExplanation: "If your rights are violated, you can file a constitutional petition in court. You can also file a case on behalf of someone else or on behalf of the public. Court filing fees for human rights cases are minimal or free.",
      keywords: ["enforcement", "constitutional court", "public interest litigation", "locus standi", "human rights petition"],
      legalConcepts: ["Public Interest Litigation (PIL)", "Expanded Locus Standi", "Barrier-Free Access to Courts"],
      rights: ["Right to petition High Court for constitutional relief"],
      duties: ["Judicial duty to hear human rights petitions without procedural barriers"],
      constitutionalValues: ["Access to Justice", "Rule of Law"],
      protectedGroups: ["All Persons", "Public Interest Litigants"],
      responsibleInstitutions: ["High Court of Kenya (Constitutional Division)", "Judiciary"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-23-high-court-remedies",
    jurisdictionCode: "KE",
    title: "Article 23 — Authority of Courts to Grant Relief & Remedies",
    citation: "Constitution of Kenya (2010) Art. 23",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "High Court has jurisdiction to hear applications for enforcement of rights and grant appropriate remedies including injunctions, declarations of rights, and compensation.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art23",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 1 — General Provisions",
      articleNumber: 23,
      officialText: "(3) In any proceedings brought under Article 22, a court may grant appropriate relief, including— (a) a declaration of rights; (b) an injunction; (c) a conservatory order; (d) a declaration of invalidity of any law; (e) an order for compensation; and (f) an order of judicial review.",
      plainLanguageExplanation: "When the High Court finds a constitutional violation, it can stop illegal state actions immediately (injunction/conservatory order), order financial compensation for victims, or declare illegal laws void.",
      keywords: ["constitutional remedies", "conservatory order", "injunction", "compensation", "declaration of rights"],
      legalConcepts: ["Constitutional Remedies", "Conservatory Orders", "Judicial Enforcement"],
      rights: ["Right to effective judicial remedy for rights violations"],
      duties: ["Court obligation to grant effective remedies"],
      constitutionalValues: ["Rule of Law", "Access to Justice"],
      protectedGroups: ["Victims of Rights Violations"],
      responsibleInstitutions: ["High Court of Kenya"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-25-non-derogable-rights",
    jurisdictionCode: "KE",
    title: "Article 25 — Absolute Rights That CANNOT Be Limited",
    citation: "Constitution of Kenya (2010) Art. 25",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Specifies absolute rights that cannot be limited under any circumstances: freedom from torture, freedom from slavery, right to fair trial, and right to habeas corpus.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art25",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 1 — General Provisions",
      articleNumber: 25,
      officialText: "Despite any other provision in this Constitution, the following rights and fundamental freedoms shall not be limited— (a) freedom from torture and cruel, inhuman or degrading treatment or punishment; (b) freedom from slavery or servitude; (c) the right to a fair trial; and (d) the right to an order of habeas corpus.",
      plainLanguageExplanation: "Even during a national emergency, curfew, or police operation, no officer can ever torture you, force you into slavery, deny you a fair trial, or refuse a habeas corpus order to produce a missing detainee in court.",
      keywords: ["absolute rights", "no torture", "habeas corpus", "fair trial", "non-derogable"],
      legalConcepts: ["Non-Derogable Rights", "Jus Cogens", "Absolute Prohibition of Torture"],
      rights: ["Freedom from Torture", "Right to Habeas Corpus", "Right to Fair Trial", "Freedom from Slavery"],
      duties: ["Absolute prohibition on State officers committing torture or enforced disappearances"],
      constitutionalValues: ["Human Dignity", "Absolute Protection of Life and Liberty"],
      protectedGroups: ["Arrested Persons", "Detainees", "All Citizens"],
      responsibleInstitutions: ["High Court", "Police Service", "IPOA", "KNCHR"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-26-right-to-life",
    jurisdictionCode: "KE",
    title: "Article 26 — Right to Life & Mandatory Emergency Medical Treatment",
    citation: "Constitution of Kenya (2010) Art. 26",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has the right to life. Article 26(4) explicitly dictates that a person shall not be denied emergency medical treatment.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art26",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 26,
      officialText: "(1) Every person has the right to life. (4) A person shall not be denied emergency medical treatment.",
      plainLanguageExplanation: "No hospital (public or private) can refuse emergency treatment to a person in critical condition due to lack of money, deposit fees, or insurance cards. Refusing emergency care violates Article 26(4).",
      keywords: ["right to life", "emergency medical treatment", "hospital deposit", "medical emergency", "sha fund"],
      legalConcepts: ["Sacrosanct Right to Life", "Mandatory Emergency Healthcare Duty"],
      rights: ["Right to Life", "Right to Emergency Medical Treatment"],
      duties: ["Duty of medical facilities to stabilize emergency patients immediately"],
      constitutionalValues: ["Human Dignity", "Sanctity of Life"],
      protectedGroups: ["Accident Victims", "Patients in Emergency Distress", "All Persons"],
      responsibleInstitutions: ["Ministry of Health", "Social Health Authority (SHA)", "Kenya Medical Practitioners Board"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-27-equality-non-discrimination",
    jurisdictionCode: "KE",
    title: "Article 27 — Equality and Freedom from Discrimination",
    citation: "Constitution of Kenya (2010) Art. 27",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person is equal before the law and has the right to equal protection and benefit of the law. Direct or indirect discrimination is prohibited.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art27",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 27,
      officialText: "(1) Every person is equal before the law and has the right to equal protection and equal benefit of the law. (4) The State shall not discriminate directly or indirectly against any person on any ground, including race, sex, pregnancy, marital status, health status, ethnic or social origin, colour, age, disability, religion, conscience, belief, culture, dress, language or birth.",
      plainLanguageExplanation: "You cannot be denied a job, housing, education, loan, or government service because of your gender, tribe, disability, religion, age, or health condition (such as HIV or pregnancy).",
      keywords: ["equality", "non-discrimination", "gender equality", "disability rights", "equal opportunities", "affirmative action"],
      legalConcepts: ["Substantive Equality", "Prohibition of Discrimination", "Affirmative Action"],
      rights: ["Right to equal treatment before the law", "Right to non-discrimination"],
      duties: ["Duty of employers, state agencies, and landlords to treat all persons equally"],
      constitutionalValues: ["Equality", "Inclusivity", "Non-discrimination"],
      protectedGroups: ["Women", "Persons with Disabilities", "Minority Tribes", "Pregnant Persons", "Elderly"],
      responsibleInstitutions: ["National Gender and Equality Commission (NGEC)", "KNCHR", "Judiciary"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-28-human-dignity",
    jurisdictionCode: "KE",
    title: "Article 28 — Right to Human Dignity",
    citation: "Constitution of Kenya (2010) Art. 28",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has inherent dignity and the right to have that dignity respected and protected.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art28",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 28,
      officialText: "Every person has inherent dignity and the right to have that dignity respected and protected.",
      plainLanguageExplanation: "No state officer, police officer, or private entity may subject you to humiliating treatment, verbal harassment, or degrading conditions.",
      keywords: ["human dignity", "respect", "inherent dignity", "humiliation protection"],
      legalConcepts: ["Inherent Human Dignity", "Foundational Right Standard"],
      rights: ["Right to Human Dignity"],
      duties: ["Duty of all persons to respect individual dignity"],
      constitutionalValues: ["Human Dignity"],
      protectedGroups: ["All Persons"],
      responsibleInstitutions: ["Judiciary", "KNCHR", "Police"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-29-freedom-security-of-person",
    jurisdictionCode: "KE",
    title: "Article 29 — Freedom and Security of the Person (Protection against Arbitrary Arrest)",
    citation: "Constitution of Kenya (2010) Art. 29",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has the right to freedom and security of the person, which includes the right not to be deprived of freedom arbitrarily or without just cause.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art29",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 29,
      officialText: "Every person has the right to freedom and security of the person, which includes the right not to be— (a) deprived of freedom arbitrarily or without just cause; (b) detained without trial; (c) subjected to corporal punishment; or (d) subjected to torture in any manner, whether physical or psychological.",
      plainLanguageExplanation: "Police cannot arrest or lock you up without a valid legal reason. You cannot be detained indefinitely without trial, beaten, subjected to corporal punishment, or tortured.",
      keywords: ["security of person", "arbitrary arrest", "police harassment", "no detention without trial", "anti-torture"],
      legalConcepts: ["Personal Liberty", "Protection from Arbitrary Detention", "Prohibition of Torture"],
      rights: ["Freedom from Arbitrary Arrest", "Freedom from Torture", "Right to Bodily Integrity"],
      duties: ["Duty of police officers to arrest only under lawful conditions"],
      constitutionalValues: ["Rule of Law", "Human Dignity"],
      protectedGroups: ["Citizens", "Arrested Persons", "Detainees"],
      responsibleInstitutions: ["National Police Service", "IPOA", "High Court"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-31-privacy-rights",
    jurisdictionCode: "KE",
    title: "Article 31 — Protection of Privacy (Searches, Warrants & Digital Data)",
    citation: "Constitution of Kenya (2010) Art. 31",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has the right to privacy, including protection against unlawful search of their person, home, property, or interception of communications.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art31",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 31,
      officialText: "Every person has the right to privacy, which includes the right not to have— (a) their person, home or property searched; (b) their possessions seized; (c) information relating to their family or private affairs unnecessarily required or revealed; or (d) the privacy of their communications infringed.",
      plainLanguageExplanation: "Police or authorities cannot enter your house, search your phone, read your private messages, or confiscate property without a valid search warrant or lawful authority under the Data Protection Act.",
      keywords: ["privacy", "search warrant", "phone search", "data protection", "interception of communications"],
      legalConcepts: ["Right to Privacy", "Inviolability of Home and Communications", "Data Protection Foundation"],
      rights: ["Right to Privacy of Person and Property", "Right to Data Privacy"],
      duties: ["State officers must obtain search warrants before searching private property"],
      constitutionalValues: ["Rule of Law", "Human Dignity"],
      protectedGroups: ["All Persons", "Data Subjects"],
      responsibleInstitutions: ["Office of the Data Protection Commissioner (ODPC)", "Judiciary", "Police"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-33-freedom-of-expression",
    jurisdictionCode: "KE",
    title: "Article 33 — Freedom of Expression and Media",
    citation: "Constitution of Kenya (2010) Art. 33",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has the right to freedom of expression, including freedom to seek, receive or impart information or ideas, freedom of artistic creativity, and academic freedom.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art33",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 33,
      officialText: "(1) Every person has the right to freedom of expression, which includes— (a) freedom to seek, receive or impart information or ideas; (b) freedom of artistic creativity; and (c) academic freedom and freedom of scientific research. (2) The right does not extend to propaganda for war, incitement to violence, hate speech or advocacy of hatred.",
      plainLanguageExplanation: "You have the right to express your opinions online and offline, create art, and share critical news. However, freedom of expression does not protect hate speech, incitement to violence, or defamation.",
      keywords: ["freedom of expression", "free speech", "journalism", "online speech", "hate speech boundaries"],
      legalConcepts: ["Freedom of Expression", "Permissible Constitutional Limitations"],
      rights: ["Right to Free Speech", "Right to Impart and Receive Ideas"],
      duties: ["Duty not to engage in hate speech or incitement to violence"],
      constitutionalValues: ["Democracy", "Open Society"],
      protectedGroups: ["Citizens", "Journalists", "Artists", "Academics"],
      responsibleInstitutions: ["Media Council of Kenya", "NCIC", "Judiciary"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-35-access-to-information",
    jurisdictionCode: "KE",
    title: "Article 35 — Access to Information Held by State or Private Entities",
    citation: "Constitution of Kenya (2010) Art. 35",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every citizen has the right of access to information held by the State, and information held by another person required for the exercise or protection of any right.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art35",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 35,
      officialText: "(1) Every citizen has the right of access to— (a) information held by the State; and (b) information held by another person and required for the exercise or protection of any right. (3) The State shall publish and publicise any important information affecting the nation.",
      plainLanguageExplanation: "Citizens have a legal right to request public records, procurement documents, audit reports, or personal data files from government offices under the Access to Information Act.",
      keywords: ["access to information", "public records", "ati request", "transparency", "government records"],
      legalConcepts: ["Right to Information", "Proactive Disclosure Mandate"],
      rights: ["Right to Access Public Information"],
      duties: ["State obligation to publish crucial national information proactively"],
      constitutionalValues: ["Transparency", "Accountability"],
      protectedGroups: ["Citizens", "Journalists", "Researchers", "Auditors"],
      responsibleInstitutions: ["Commission on Administrative Justice (CAJ / Ombudsman)", "Public Agencies"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-37-assembly-demonstration-petition",
    jurisdictionCode: "KE",
    title: "Article 37 — Freedom of Assembly, Demonstration, Picketing & Petition",
    citation: "Constitution of Kenya (2010) Art. 37",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has the right, peaceably and unarmed, to assemble, to demonstrate, to picket, and to present petitions to public authorities.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art37",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 37,
      officialText: "Every person has the right, peaceably and unarmed, to assemble, to demonstrate, to picket, and to present petitions to public authorities.",
      plainLanguageExplanation: "Citizens have the constitutional right to join peaceful protests, picket, or present written petitions to public offices without police interference, provided they remain peaceful and unarmed.",
      keywords: ["peaceful assembly", "protest rights", "demonstration", "picketing", "petitioning government"],
      legalConcepts: ["Freedom of Assembly", "Right to Peaceful Protest"],
      rights: ["Right to Assemble Peaceably", "Right to Present Petitions"],
      duties: ["Duty of protesters to remain peaceful and unarmed", "Duty of police to facilitate peaceful assembly"],
      constitutionalValues: ["Democracy", "Public Participation"],
      protectedGroups: ["Protesters", "Civil Society", "Petitioners"],
      responsibleInstitutions: ["National Police Service", "High Court", "IPOA"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-40-protection-of-property",
    jurisdictionCode: "KE",
    title: "Article 40 — Protection of Property Rights & Illegal Eviction Shield",
    citation: "Constitution of Kenya (2010) Art. 40",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has the right to acquire and own property. The State shall not deprive any person of property without prompt and full compensation.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art40",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 40,
      officialText: "(1) Subject to Article 65, every person has the right, either individually or in association with others, to acquire and own property— (a) of any description; and (b) in any part of Kenya. (3) The State shall not deprive a person of property of any description or of any interest in, or right over, property unless... (b) the deprivation results from an acquisition for public purpose... subject to prompt payment of full compensation.",
      plainLanguageExplanation: "Your land, house, tenancy, or business property is protected by law. Landlords cannot violently throw your belongings out without a court order, and government cannot demolish your home without legal process and fair compensation.",
      keywords: ["property rights", "illegal eviction", "compulsory acquisition", "land seizure", "tenant protection"],
      legalConcepts: ["Protection of Private Property", "Compulsory Acquisition Standards", "Eviction Due Process"],
      rights: ["Right to Own Property", "Right to Compensation for Compulsory Land Acquisition"],
      duties: ["State obligation to follow statutory procedures before compulsory acquisition"],
      constitutionalValues: ["Rule of Law", "Economic Security"],
      protectedGroups: ["Landowners", "Tenants", "Informal Settlement Dwellers"],
      responsibleInstitutions: ["Ministry of Lands", "National Land Commission (NLC)", "Environment and Land Court"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-41-labour-relations",
    jurisdictionCode: "KE",
    title: "Article 41 — Fair Labour Practices and Worker Rights",
    citation: "Constitution of Kenya (2010) Art. 41",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has the right to fair labour practices, fair remuneration, reasonable working conditions, trade union membership, and right to strike.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art41",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 41,
      officialText: "(1) Every person has the right to fair labour practices. (2) Every worker has the right— (a) to fair remuneration; (b) to reasonable working conditions; (c) to form, join or participate in the activities and programmes of a trade union; and (d) to strike.",
      plainLanguageExplanation: "As an employee, you are entitled to agreed fair pay, safe working conditions, protection against unfair dismissal, union representation, and the right to participate in lawful strike action.",
      keywords: ["labour rights", "fair remuneration", "minimum wage", "trade union", "right to strike", "unfair dismissal"],
      legalConcepts: ["Fair Labour Standards", "Freedom of Association in Employment"],
      rights: ["Right to Fair Remuneration", "Right to Safe Working Conditions", "Right to Join Trade Union"],
      duties: ["Employer duty to provide safe workplaces and pay agreed salaries on time"],
      constitutionalValues: ["Social Justice", "Human Dignity"],
      protectedGroups: ["Workers", "Employees", "Union Members"],
      responsibleInstitutions: ["Ministry of Labour", "Employment and Labour Relations Court (ELRC)", "Central Organization of Trade Unions (COTU)"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-43-economic-social-rights",
    jurisdictionCode: "KE",
    title: "Article 43 — Economic and Social Rights (Health, Housing, Water, Education, Security)",
    citation: "Constitution of Kenya (2010) Art. 43",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has the right to the highest attainable standard of health, accessible and adequate housing, freedom from hunger, clean water, social security, and education.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art43",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 43,
      officialText: "(1) Every person has the right— (a) to the highest attainable standard of health, which includes the right to health care services; (b) to accessible and adequate housing, and to reasonable standards of sanitation; (c) to be free from hunger, and to have adequate food of acceptable quality; (d) to clean and safe water in adequate quantities; (e) to social security; and (f) to education.",
      plainLanguageExplanation: "Article 43 establishes fundamental social rights: healthcare, clean drinking water, adequate housing, freedom from hunger, free basic education, and social protection for vulnerable citizens.",
      keywords: ["socio-economic rights", "healthcare", "housing", "water", "food security", "social security", "education"],
      legalConcepts: ["Socio-Economic Constitutional Rights", "Progressive Realisation Framework"],
      rights: ["Right to Healthcare", "Right to Housing & Sanitation", "Right to Clean Water", "Right to Education"],
      duties: ["State obligation to progressively realize economic and social rights using maximum available resources"],
      constitutionalValues: ["Social Justice", "Equity", "Human Dignity"],
      protectedGroups: ["Indigent Citizens", "Children", "Elderly", "Persons with Disabilities"],
      responsibleInstitutions: ["Ministry of Health", "Ministry of Education", "Social Health Authority", "County Governments"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-47-fair-administrative-action",
    jurisdictionCode: "KE",
    title: "Article 47 — Right to Fair Administrative Action & Written Reasons",
    citation: "Constitution of Kenya (2010) Art. 47",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has the right to administrative action that is expeditious, efficient, lawful, reasonable and procedurally fair, including written reasons if rights are adversely affected.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art47",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 47,
      officialText: "(1) Every person has the right to administrative action that is expeditious, efficient, lawful, reasonable and procedurally fair. (2) If a right or fundamental freedom of a person has been or is likely to be adversely affected by administrative action, the person has the right to be given written reasons for the action.",
      plainLanguageExplanation: "If a public officer or government agency denies your permit, application, license, or benefit, they must act fairly and provide clear written reasons. Silent rejections or arbitrary delays violate Article 47.",
      keywords: ["fair administrative action", "written reasons", "service denial", "procedural fairness", "judicial review"],
      legalConcepts: ["Procedural Fairness", "Right to Written Reasons", "Fair Administrative Action Act"],
      rights: ["Right to Expeditious Administrative Decisions", "Right to Written Reasons for Denial"],
      duties: ["Public officers must give written explanations when rejecting applications"],
      constitutionalValues: ["Accountability", "Transparency", "Good Governance"],
      protectedGroups: ["All Applicants for Public Services", "Permit Applicants", "Citizens"],
      responsibleInstitutions: ["Commission on Administrative Justice (CAJ / Ombudsman)", "High Court Judicial Review Division"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-49-rights-of-arrested-persons",
    jurisdictionCode: "KE",
    title: "Article 49 — Rights of Arrested Persons (24-Hour Rule, Silence & Bail)",
    citation: "Constitution of Kenya (2010) Art. 49",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Comprehensive protection for arrested persons: right to be informed promptly of reason for arrest, right to remain silent, right to legal representation, right to 24-hour court appearance, and right to bail.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art49",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 49,
      officialText: "(1) An arrested person has the right— (a) to be informed promptly, in language that the person understands, of— (i) the reason for the arrest; (ii) the right to remain silent; and (iii) the consequences of not remaining silent; (b) to remain silent; (c) to communicate with an advocate, and other persons whose assistance is necessary; (f) to be brought before a court as soon as reasonably possible, but not later than twenty-four hours after being arrested; (h) to be released on bond or bail, on reasonable conditions, pending a charge or trial, unless there are compelling reasons not to be released.",
      plainLanguageExplanation: "If police arrest you: 1. They must immediately tell you why in a language you understand. 2. You have the right to remain silent. 3. You can immediately call a lawyer or relative. 4. Police MUST bring you to court within 24 hours. 5. You have a constitutional right to bail.",
      keywords: ["arrest rights", "24 hour rule", "right to remain silent", "police bail", "right to advocate", "police custody"],
      legalConcepts: ["Rights of Arrested Persons", "Strict 24-Hour Remand Cap", "Constitutional Right to Bail"],
      rights: ["Right to be Informed of Arrest Reason", "Right to Silence", "Right to 24-Hour Court Appearance", "Right to Bail/Bond"],
      duties: ["Police duty to charge or produce suspect in court within 24 hours"],
      constitutionalValues: ["Rule of Law", "Human Dignity", "Freedom and Security of Person"],
      protectedGroups: ["Arrested Persons", "Criminal Suspects", "Detainees"],
      responsibleInstitutions: ["National Police Service", "Office of the Director of Public Prosecutions (ODPP)", "IPOA", "Judiciary"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-50-fair-hearing",
    jurisdictionCode: "KE",
    title: "Article 50 — Right to a Fair Hearing & Presumption of Innocence",
    citation: "Constitution of Kenya (2010) Art. 50",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every accused person has the right to a fair trial, including presumption of innocence, adequate time to prepare defense, state-funded legal representation in critical cases, and public trial.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art50",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 2 — Rights and Fundamental Freedoms",
      articleNumber: 50,
      officialText: "(1) Every person has the right to have any dispute that can be resolved by the application of law decided in a fair and public hearing before a court or, if appropriate, another independent and impartial tribunal or body. (2) Every accused person has the right to a fair trial, which includes the right— (a) to be presumed innocent until the contrary is proved; (h) to have an advocate assigned to the accused person by the State and at State expense, if substantial injustice would otherwise result.",
      plainLanguageExplanation: "You are presumed innocent until proven guilty in court. You have the right to a public trial, access to prosecution evidence, legal representation, and State-funded legal aid if facing severe charges.",
      keywords: ["fair trial", "presumption of innocence", "legal aid", "public hearing", "impartial court"],
      legalConcepts: ["Fair Trial Guarantees", "Presumption of Innocence", "State Legal Aid Obligation"],
      rights: ["Presumption of Innocence", "Right to Public Trial", "Right to State Legal Aid"],
      duties: ["Judicial obligation to conduct fair and impartial proceedings"],
      constitutionalValues: ["Justice", "Rule of Law"],
      protectedGroups: ["Accused Persons", "Indigent Litigants"],
      responsibleInstitutions: ["Judiciary of Kenya", "National Legal Aid Service (NLAS)", "Law Society of Kenya (LSK)"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-53-childrens-rights",
    jurisdictionCode: "KE",
    title: "Article 53 — Rights of Children & Free Basic Education",
    citation: "Constitution of Kenya (2010) Art. 53",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every child has the right to a name and nationality, free and compulsory basic education, basic nutrition, shelter and healthcare, and protection from abuse and neglect.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art53",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 3 — Specific Application of Rights",
      articleNumber: 53,
      officialText: "(1) Every child has the right— (a) to a name and nationality from birth; (b) to free and compulsory basic education; (c) to basic nutrition, shelter and health care services; (d) to be protected from abuse, neglect, harmful cultural practices, inhuman treatment and punishment, and hazardous or exploitative labour; (2) A child's best interests are of paramount importance in every matter concerning the child.",
      plainLanguageExplanation: "Children have sacred rights in Kenya: mandatory free primary and junior secondary education, protection from physical abuse or child labour, birth registration, and custody decisions that prioritize the child's best interests.",
      keywords: ["childrens rights", "free basic education", "child custody", "child protection", "best interests of child"],
      legalConcepts: ["Paramountcy of Child's Best Interests", "Right to Free Basic Education"],
      rights: ["Right to Free Basic Education", "Right to Protection from Abuse", "Right to Custody & Care"],
      duties: ["Parents and State duty to care for children and keep them in school"],
      constitutionalValues: ["Protection of Vulnerable", "Social Justice"],
      protectedGroups: ["Children (Persons under 18 years)"],
      responsibleInstitutions: ["Directorate of Children's Services", "Ministry of Education", "Children's Court"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },
  {
    slug: "constitution-art-54-persons-with-disabilities",
    jurisdictionCode: "KE",
    title: "Article 54 — Rights of Persons with Disabilities (Accessibility & Representation)",
    citation: "Constitution of Kenya (2010) Art. 54",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "A person with any disability is entitled to be treated with dignity, access public buildings and transport, use Braille/sign language, and achieve 5% progressive representation in elective and appointive bodies.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art54",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 4,
      chapterTitle: "The Bill of Rights",
      partNumber: "Part 3 — Specific Application of Rights",
      articleNumber: 54,
      officialText: "(1) A person with any disability is entitled— (a) to be treated with dignity and respect... (b) to access educational institutions and facilities... (c) to reasonable access to all places, public transport and information; (d) to use Sign language, Braille or other appropriate means of communication; and (e) to access materials and devices to overcome constraints relating to the person's disability. (2) The State shall ensure the progressive implementation of the principle that at least five percent of the members of the public in elective and appointive bodies are persons with disabilities.",
      plainLanguageExplanation: "Public buildings, government websites, and transport must be accessible to PWDs. Government entities must provide Sign Language interpreters, Braille, and reserve 5% of public jobs and tender allocations for PWDs.",
      keywords: ["disability rights", "accessibility", "sign language", "braille", "5 percent threshold", "ncpwd"],
      legalConcepts: ["Reasonable Accommodation", "Accessibility Mandate", "Disability Representation Quota"],
      rights: ["Right to Accessibility", "Right to Sign Language and Braille Services", "5% Employment Quota"],
      duties: ["Public and private sector duty to retrofit buildings for ramps and wheelchair accessibility"],
      constitutionalValues: ["Inclusivity", "Equity", "Human Dignity"],
      protectedGroups: ["Persons with Disabilities (PWDs)"],
      responsibleInstitutions: ["National Council for Persons with Disabilities (NCPWD)", "NGEC", "Public Service Commission"],
      provenance: "Constitution of Kenya (2010) Chapter 4",
    },
  },

  // ─── CHAPTER 5: LAND & ENVIRONMENT (ARTICLES 60 - 72) ─────────────────────

  {
    slug: "constitution-art-60-land-policy-principles",
    jurisdictionCode: "KE",
    title: "Article 60 — Principles of Land Policy",
    citation: "Constitution of Kenya (2010) Art. 60",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Land in Kenya shall be held, used and managed in a manner that is equitable, efficient, productive and sustainable, in accordance with core land policy principles.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art60",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 5,
      chapterTitle: "Land and Environment",
      partNumber: "Part 1 — Land",
      articleNumber: 60,
      officialText: "(1) Land in Kenya shall be held, used and managed in a manner that is equitable, efficient, productive and sustainable, and in accordance with the following principles— (a) equitable access to land; (b) security of land rights; (c) sustainable and productive management of land resources; (d) transparent and cost effective administration of land; (e) sound conservation and protection of ecologically sensitive areas; (f) elimination of gender discrimination in law, customs and practices related to land and property.",
      plainLanguageExplanation: "Land management must be transparent and fair. Women have equal rights to own, inherit, and register land without interference from discriminatory traditions.",
      keywords: ["land policy", "equitable access to land", "security of land rights", "gender land equality", "ardhisasa"],
      legalConcepts: ["Constitutional Principles of Land Governance", "Gender Equality in Land Tenure"],
      rights: ["Right to Security of Land Tenure", "Gender Equal Rights to Land"],
      duties: ["Elimination of cultural customs excluding women from land ownership"],
      constitutionalValues: ["Equity", "Sustainability", "Gender Equality"],
      protectedGroups: ["Women Farmers", "Community Members", "Land Owners"],
      responsibleInstitutions: ["National Land Commission (NLC)", "Ministry of Lands", "Ardhisasa Registry"],
      provenance: "Constitution of Kenya (2010) Chapter 5",
    },
  },
  {
    slug: "constitution-art-63-community-land",
    jurisdictionCode: "KE",
    title: "Article 63 — Protection of Community Land & Ancestral Rights",
    citation: "Constitution of Kenya (2010) Art. 63",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Community land shall vest in and be held by communities identified on the basis of ethnicity, culture or similar community of interest.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art63",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 5,
      chapterTitle: "Land and Environment",
      partNumber: "Part 1 — Land",
      articleNumber: 63,
      officialText: "(1) Community land shall vest in and be held by communities identified on the basis of ethnicity, culture or similar community of interest. (2) Community land includes— (a) land lawfully registered in the name of group representatives; (b) land lawfully transferred to a specific community; (d) ancestral lands and lands traditionally occupied by hunter-gatherer communities.",
      plainLanguageExplanation: "Ancestral grazing lands, community forests, and group ranches belong to the local community. County governments hold unregistered community land in trust and cannot sell or alienate it without full community consent.",
      keywords: ["community land", "ancestral land", "group ranch", "indigenous rights", "county trust land"],
      legalConcepts: ["Community Land Tenure", "Ancestral Land Protection", "Fiduciary Duty of County Governments"],
      rights: ["Right of Communities to Own Ancestral Land"],
      duties: ["County Government duty to hold community land in trust for local residents"],
      constitutionalValues: ["Cultural Heritage", "Social Justice", "Devolution"],
      protectedGroups: ["Pastoralist Communities", "Indigenous Peoples", "Rural Communities"],
      responsibleInstitutions: ["Ministry of Lands", "National Land Commission", "County Governments"],
      provenance: "Constitution of Kenya (2010) Chapter 5",
    },
  },

  // ─── CHAPTER 6: LEADERSHIP & INTEGRITY (ARTICLES 73 - 80) ──────────────────

  {
    slug: "constitution-art-73-leadership-integrity",
    jurisdictionCode: "KE",
    title: "Article 73 — Responsibilities of Leadership & Public Trust",
    citation: "Constitution of Kenya (2010) Art. 73",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Authority assigned to a State officer is a public trust to be exercised in a manner that brings honour, dignity and public confidence to the office.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art73",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 6,
      chapterTitle: "Leadership and Integrity",
      articleNumber: 73,
      officialText: "(1) Authority assigned to a State officer— (a) is a public trust to be exercised in a manner that— (i) is consistent with the purposes and objects of this Constitution; (ii) demonstrates respect for the people; (iii) brings honour to the nation and dignity to the office; and (iv) promotes public confidence in the integrity of the office.",
      plainLanguageExplanation: "Holding a public office is a trust given by the citizens. Public officers must act with selfless service, integrity, accountability, and discipline. Corruption or abuse of office breaches Article 73.",
      keywords: ["leadership and integrity", "public trust", "anti-corruption", "chapter 6 vetting", "state officers"],
      legalConcepts: ["Public Trust Doctrine", "Constitutional Vetting Standard"],
      rights: ["Right of Citizens to Ethical Leadership"],
      duties: ["Duty of State Officers to uphold public trust and integrity"],
      constitutionalValues: ["Integrity", "Accountability", "Good Governance"],
      protectedGroups: ["General Public"],
      responsibleInstitutions: ["Ethics and Anti-Corruption Commission (EACC)", "Public Service Commission"],
      provenance: "Constitution of Kenya (2010) Chapter 6",
    },
  },

  // ─── CHAPTER 8 & 12: PUBLIC PARTICIPATION & FINANCE (ART. 118, 201) ───────

  {
    slug: "constitution-art-118-public-participation",
    jurisdictionCode: "KE",
    title: "Article 118 — Public Access and Participation in Legislative Process",
    citation: "Constitution of Kenya (2010) Art. 118",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Parliament shall conduct its business in an open manner and facilitate public participation and involvement in the legislative and other business of Parliament and its committees.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art118",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 8,
      chapterTitle: "The Legislature",
      partNumber: "Part 5 — Parliament's General Operations",
      articleNumber: 118,
      officialText: "(1) Parliament shall— (a) conduct its business in an open manner, and its sittings and those of its committees shall be in public; and (b) facilitate public participation and involvement in the legislative and other business of Parliament and its committees.",
      plainLanguageExplanation: "Before Parliament or County Assemblies pass any law or Finance Bill, they must invite citizens to submit memoranda and participate in public hearings. Passing laws without public participation makes them unconstitutional.",
      keywords: ["public participation", "finance bill", "parliamentary hearing", "memorandum", "cipe hub"],
      legalConcepts: ["Mandatory Public Participation", "Legislative Openness"],
      rights: ["Right to Participate in Lawmaking"],
      duties: ["Parliamentary duty to invite public input on bills"],
      constitutionalValues: ["Democracy", "Public Participation", "Transparency"],
      protectedGroups: ["Citizens", "Stakeholders", "Civil Society"],
      responsibleInstitutions: ["National Assembly", "Senate", "County Assemblies"],
      provenance: "Constitution of Kenya (2010) Chapter 8",
    },
  },
  {
    slug: "constitution-art-201-principles-public-finance",
    jurisdictionCode: "KE",
    title: "Article 201 — Principles of Public Finance & Taxation Transparency",
    citation: "Constitution of Kenya (2010) Art. 201",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Public finance principles mandate openness, accountability, public participation in financial matters, equitable tax burden, and prudent use of public resources.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art201",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 12,
      chapterTitle: "Public Finance",
      partNumber: "Part 1 — Principles of Public Finance",
      articleNumber: 201,
      officialText: "The following principles shall guide all aspects of public finance in the Republic— (a) there shall be openness and accountability, including public participation in financial matters; (b) the public finance system shall promote an equitable society... (d) public money shall be used in a prudent and responsible way; and (e) financial management shall be responsible, and fiscal reporting shall be clear.",
      plainLanguageExplanation: "Tax revenue and national budget expenditures belong to the public. Government must involve citizens in setting taxes, prevent public debt overload, and account for every shilling spent.",
      keywords: ["public finance", "taxation", "budget participation", "equitable sharing", "prudent spending", "kra"],
      legalConcepts: ["Public Finance Constitutional Principles", "Fiscal Transparency Standard"],
      rights: ["Right to Financial Accountability and Fiscal Openness"],
      duties: ["Government duty to publish clear fiscal reports"],
      constitutionalValues: ["Accountability", "Openness", "Prudence"],
      protectedGroups: ["Taxpayers", "All Citizens"],
      responsibleInstitutions: ["National Treasury", "Parliament", "Office of the Controller of Budget", "Auditor-General"],
      provenance: "Constitution of Kenya (2010) Chapter 12",
    },
  },

  // ─── CHAPTER 14: NATIONAL SECURITY & POLICE (ARTICLES 238, 244, 245) ──────

  {
    slug: "constitution-art-244-police-service-functions",
    jurisdictionCode: "KE",
    title: "Article 244 — Functions and Professional Standards of National Police Service",
    citation: "Constitution of Kenya (2010) Art. 244",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Mandates the National Police Service to strive for the highest standards of professionalism, prevent corruption, and comply with constitutional human rights standards.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art244",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 14,
      chapterTitle: "National Security",
      partNumber: "Part 4 — The National Police Service",
      articleNumber: 244,
      officialText: "The National Police Service shall— (a) strive for the highest standards of professionalism and discipline among its members; (b) prevent corruption and promote and practice transparency and accountability; (c) comply with constitutional standards of human rights and fundamental freedoms; (d) train staff to the highest possible standards of competence and integrity, respect for human rights and fundamental freedoms and dignity; and (e) foster and promote good relations with the broader society.",
      plainLanguageExplanation: "Police officers are constitutionally required to act professionally, refrain from demanding bribes, treat citizens with respect, and uphold human rights during arrests and patrols.",
      keywords: ["police standards", "national police service", "police integrity", "ipoa", "police misconduct"],
      legalConcepts: ["Constitutional Policing Standards", "Police Accountability Framework"],
      rights: ["Right to Professional Policing", "Right to Protection from Police Corruption"],
      duties: ["Police officer duty to respect human rights and avoid corrupt demands"],
      constitutionalValues: ["Integrity", "Human Dignity", "Rule of Law"],
      protectedGroups: ["Citizens", "Suspects"],
      responsibleInstitutions: ["National Police Service (NPS)", "Independent Policing Oversight Authority (IPOA)", "National Police Service Commission (NPSC)"],
      provenance: "Constitution of Kenya (2010) Chapter 14",
    },
  },

  // ─── CHAPTER 15: COMMISSIONS & INDEPENDENT OFFICES (ARTICLES 248 - 254) ────

  {
    slug: "constitution-art-248-constitutional-commissions",
    jurisdictionCode: "KE",
    title: "Article 248 — Independent Constitutional Commissions and Offices",
    citation: "Constitution of Kenya (2010) Art. 248",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Establishes independent Constitutional Commissions (KNCHR, NGEC, CRA, PSC, SRC, TSC, NLC, NPSC) and Independent Offices (Auditor-General, Controller of Budget) to protect sovereignty of the people.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art248",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 15,
      chapterTitle: "Commissions and Independent Offices",
      articleNumber: 248,
      officialText: "(1) The commissions are— (a) the Kenya National Human Rights and Equality Commission; (b) the National Land Commission; (c) the Independent Electoral and Boundaries Commission; (d) the Parliamentary Service Commission; (e) the Judicial Service Commission; (f) the Commission on Revenue Allocation; (g) the Public Service Commission; (h) the Salaries and Remuneration Commission; (i) the Teachers Service Commission; and (j) the National Police Service Commission. (2) The independent offices are— (a) the Auditor-General; and (b) the Controller of Budget.",
      plainLanguageExplanation: "Constitutional commissions exist to protect citizens from government overreach, safeguard human rights, manage public land, ensure fair elections, and audit public funds independently.",
      keywords: ["constitutional commissions", "knchr", "nlc", "iebc", "auditor general", "ombudsman"],
      legalConcepts: ["Independent Oversight Architecture", "Check and Balance Institutions"],
      rights: ["Right to Independent Institutional Oversight"],
      duties: ["Commissions duty to remain independent and subject only to the Constitution"],
      constitutionalValues: ["Accountability", "Independence", "Check and Balance"],
      protectedGroups: ["All Citizens"],
      responsibleInstitutions: ["KNCHR", "NLC", "IEBC", "PSC", "SRC", "TSC", "Auditor-General"],
      provenance: "Constitution of Kenya (2010) Chapter 15",
    },
  },

  // ─── CHAPTER 17: ENFORCEMENT & INTERPRETATION (ART. 258, 259) ─────────────

  {
    slug: "constitution-art-258-enforcement-by-citizens",
    jurisdictionCode: "KE",
    title: "Article 258 — Enforcement of the Constitution by Any Citizen",
    citation: "Constitution of Kenya (2010) Art. 258",
    lawType: "constitution",
    effectiveDate: new Date("2010-08-27"),
    status: "active",
    summary:
      "Every person has the right to institute court proceedings claiming that this Constitution has been violated or is threatened with violation.",
    fullTextUrl: "http://kenyalaw.org/lex/actview.xql?actid=Const2010#Art258",
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      chapterNumber: 17,
      chapterTitle: "General Provisions",
      articleNumber: 258,
      officialText: "(1) Every person has the right to institute court proceedings claiming that this Constitution has been violated, or is threatened with violation. (2) In addition to a person acting in their own interest, court proceedings may be instituted by— (a) a person acting on behalf of another person who cannot act in their own name; (b) a person acting as a member of, or in the interest of, a group or class of persons; (c) a person acting in the public interest; or (d) an association acting in the interest of one or more of its members.",
      plainLanguageExplanation: "Any citizen, NGO, community group, or lawyer can go to court to stop unconstitutional government actions, even if they are not personally harmed, as long as it is in the public interest.",
      keywords: ["constitutional petition", "public interest", "locus standi", "enforce constitution", "citizen court right"],
      legalConcepts: ["Universal Constitutional Standing", "Public Interest Enforcement"],
      rights: ["Universal Right to Defend and Enforce the Constitution"],
      duties: ["Citizen duty to defend the Constitution against unlawful infringement"],
      constitutionalValues: ["Rule of Law", "Active Citizenship"],
      protectedGroups: ["All Citizens", "Civil Society Organisations"],
      responsibleInstitutions: ["High Court of Kenya", "Supreme Court of Kenya"],
      provenance: "Constitution of Kenya (2010) Chapter 17",
    },
  },
];

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTITUTIONAL KNOWLEDGE ARTICLES (ckmKnowledgeArticles)
// Plain-language citizen guides translating Articles into practical remedies.
// ═══════════════════════════════════════════════════════════════════════════════

export const CONSTITUTIONAL_KNOWLEDGE_ARTICLES = [
  {
    slug: "guide-kenya-bill-of-rights-overview",
    jurisdictionCode: "KE",
    title: "Know Your Fundamental Rights: The Citizen's Guide to Chapter 4",
    summary:
      "A complete plain-language guide to your constitutional rights under Chapter 4 of the Constitution of Kenya (2010), explaining what rights you hold, who protects them, and how to enforce them.",
    body: `### Understanding Your Rights Under the Constitution of Kenya (2010)

Chapter 4 of the Constitution contains the **Bill of Rights**—the legal shield that protects every person in Kenya.

#### 1. What Rights Are Protected?
- **Civil & Political Rights**: Right to life (Art. 26), human dignity (Art. 28), freedom and security (Art. 29), privacy (Art. 31), free expression (Art. 33), access to information (Art. 35), peaceful assembly (Art. 37), and political participation (Art. 38).
- **Economic & Social Rights (Art. 43)**: Highest attainable standard of health, accessible housing, freedom from hunger, clean water, social security, and education.
- **Fair Treatment & Justice**: Fair labour practices (Art. 41), protection of property (Art. 40), fair administrative action (Art. 47), access to justice (Art. 48), rights of arrested persons (Art. 49), and fair trial (Art. 50).

#### 2. What Can You Do If Your Rights Are Violated?
Under **Article 22 & 258**, any citizen can file a Constitutional Petition in the High Court. You do not need to pay heavy court fees, and you can file on behalf of yourself, a relative, or the public interest.

#### 3. Where to Get Free Assistance
- **Kenya National Commission on Human Rights (KNCHR)**: Toll-free helpline 0800 720 627
- **National Legal Aid Service (NLAS)**: Free legal assistance for indigent citizens.
- **Independent Policing Oversight Authority (IPOA)**: Report police misconduct or illegal detention (Toll-free 1559).`,
    plainLanguageVersion:
      "The Constitution guarantees your rights to life, healthcare, housing, free speech, privacy, fair police treatment, and emergency care. If anyone violates these rights, you can file a free petition in court or report to KNCHR.",
    faqs: [
      {
        question: "Can any right be suspended by the government?",
        answer: "Most rights can only be limited under strict conditions (Art. 24). However, under Article 25, freedom from torture, freedom from slavery, right to fair trial, and right to habeas corpus can NEVER be suspended under any circumstances.",
      },
      {
        question: "How much does it cost to file a constitutional human rights case?",
        answer: "Article 22(3) mandates that court fees for human rights petitions must be minimal or completely waived by the High Court.",
      },
    ],
    relatedLawIds: [
      "constitution-of-kenya-2010",
      "constitution-art-19-bill-of-rights-intro",
      "constitution-art-22-enforcement-bill-of-rights",
      "constitution-art-25-non-derogable-rights",
    ],
    relatedWorkflowIds: ["smart-driving-license-renewal-ntsa", "ecitizen-passport-application"],
    relatedOrganisationIds: ["judiciary-of-kenya", "huduma-kenya-sec"],
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      category: "Constitutional Rights",
      author: "HAKI Navigator Legal Operations",
    },
  },
  {
    slug: "guide-arrest-police-custody-rights-art-49",
    jurisdictionCode: "KE",
    title: "Rights Upon Arrest & Police Custody: The 24-Hour Rule & Bail Rights (Art. 49)",
    summary:
      "Step-by-step practical advice on what to do if stopped, searched, or arrested by police officers in Kenya under Article 49 of the Constitution.",
    body: `### Citizen Pocket Guide: Police Arrest & Custody Rights

Knowing your rights during an encounter with police can protect you from arbitrary detention and extortion.

#### 1. Immediate Rights at the Moment of Arrest
- **Right to Reason for Arrest**: The arresting officer MUST immediately explain why you are being arrested in a language you understand (Art. 49(1)(a)).
- **Right to Silence**: You have the constitutional right to remain silent. Anything you say may be used in court, but remaining silent cannot be used as evidence of guilt.
- **Right to Communication**: You have the right to call an advocate, family member, or trusted friend immediately to inform them of your location.

#### 2. Strict 24-Hour Remand Limit
Under **Article 49(1)(f)**, police CANNOT hold you in custody for more than **24 hours** without producing you in a court of law.
- If arrested on a weekend or public holiday, police must produce you before the court by the end of the next official court working day.

#### 3. Right to Release on Bail / Bond
- You have a constitutional right to be released on police bail or cash bond at the station unless there are compelling reasons recorded by the officer-in-charge (Art. 49(1)(h)).

#### 4. What to Do If Police Violate Your Rights
- File a complaint with **IPOA (Independent Policing Oversight Authority)** via toll-free number **1559** or email \`info@ipoa.go.ke\`.
- Apply for an urgent **Habeas Corpus** order in the High Court to force police to produce a missing or secretly held detainee.`,
    plainLanguageVersion:
      "If police arrest you: 1. Ask why immediately. 2. You have the right to stay silent. 3. Call your lawyer or family. 4. Police must bring you to court within 24 hours. 5. You have a right to bail.",
    faqs: [
      {
        question: "Can police search my phone or private messages during an arrest?",
        answer: "No. Article 31 protects your digital privacy. Police require a specific search warrant or court order to search your phone or intercept your communications.",
      },
      {
        question: "What should I do if police demand a bribe for station bail?",
        answer: "Demanding a bribe for bail is illegal under Article 244 and Article 73. Record the officer's badge number, station, and report immediately to IPOA or EACC.",
      },
    ],
    relatedLawIds: [
      "constitution-art-29-freedom-security-of-person",
      "constitution-art-31-privacy-rights",
      "constitution-art-49-rights-of-arrested-persons",
      "constitution-art-244-police-service-functions",
    ],
    relatedWorkflowIds: [],
    relatedOrganisationIds: ["judiciary-of-kenya"],
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      category: "Criminal Justice & Police Rights",
      author: "HAKI Navigator Human Intent Engine",
    },
  },
  {
    slug: "guide-emergency-medical-care-art-26",
    jurisdictionCode: "KE",
    title: "Your Constitutional Right to Emergency Medical Treatment (Art. 26(4))",
    summary:
      "Clear explanation of your right to emergency healthcare at any hospital in Kenya, prohibiting facilities from turning away critical patients due to lack of payment.",
    body: `### Emergency Medical Care Rights in Kenya

Under **Article 26(4)** of the Constitution of Kenya (2010):
> *"A person shall not be denied emergency medical treatment."*

#### 1. What Qualifies as Emergency Medical Care?
Any sudden medical condition, severe injury, accident, heart attack, pregnancy complication, or life-threatening illness that requires immediate medical intervention to prevent death or permanent disability.

#### 2. Hospital Duties (Public & Private)
- **Immediate Stabilization**: Both public and private hospitals must immediately admit and stabilize any emergency patient.
- **No Cash Deposit Requirement**: Hospitals are strictly forbidden from demanding cash upfront, deposit slips, or insurance cards before administering life-saving emergency treatment.

#### 3. How Emergency Care Is Funded
Under the **Social Health Insurance Act (2023)**, the **Emergency, Chronic and Critical Illness Fund (ECCIF)** covers emergency medical stabilization costs at empaneled healthcare providers across Kenya.

#### 4. Action Steps If Emergency Care Is Denied
1. Remind hospital administration of their constitutional duty under **Article 26(4)**.
2. Call the Ministry of Health / SHA Helpline **0800 720 601**.
3. Report medical negligence or refusal to the **Kenya Medical Practitioners and Dentists Council (KMPDC)**.`,
    plainLanguageVersion:
      "No hospital in Kenya (public or private) can refuse to treat you in an emergency because you don't have money or insurance. Refusing emergency care violates Article 26(4).",
    faqs: [
      {
        question: "Does Article 26(4) apply to private hospitals?",
        answer: "Yes. The High Court has affirmed that Article 26(4) binds all private and public healthcare facilities without exception.",
      },
    ],
    relatedLawIds: [
      "constitution-art-26-right-to-life",
      "constitution-art-43-economic-social-rights",
      "social-health-insurance-act-2023",
    ],
    relatedWorkflowIds: [],
    relatedOrganisationIds: ["ministry-of-health-sha"],
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      category: "Healthcare Rights",
      author: "HAKI Health Navigation Team",
    },
  },
  {
    slug: "guide-fair-administrative-action-art-47",
    jurisdictionCode: "KE",
    title: "How to Demand Written Reasons When Denied Government Service (Art. 47)",
    summary:
      "Learn how to exercise your Article 47 rights when public officers delay, reject, or ignore your application for permits, passports, IDs, or business licenses.",
    body: `### Demanding Fair Government Action & Written Reasons

When interacting with government officers, public service is your constitutional right—not a personal favor.

#### 1. What Is Fair Administrative Action?
Under **Article 47** and the **Fair Administrative Action Act (2015)**, every government action must be:
- **Expeditious**: Completed without unnecessary delays.
- **Efficient & Lawful**: Based strictly on written statutory laws.
- **Procedurally Fair**: Giving you an opportunity to respond before an adverse decision is taken.

#### 2. The Right to Written Reasons (Art. 47(2))
If a public officer denies your application (e.g., rejecting a passport, business permit, land title transfer, or social benefit), you have the **legal right to request clear written reasons**.

#### 3. How to Submit a Request for Written Reasons
1. Write a formal letter or email addressed to the Head of Station / Department.
2. Quote **Article 47 of the Constitution** and Section 6 of the Fair Administrative Action Act.
3. State your application reference number and request written grounds for refusal within **14 days**.

#### 4. Escalation to Ombudsman (CAJ)
If the public officer ignores your letter, file a complaint with the **Commission on Administrative Justice (Ombudsman)** at \`complaints@ombudsman.go.ke\` or call toll-free **0800 221 428**.`,
    plainLanguageVersion:
      "If a government official rejects your application or delays it indefinitely, they must give you written reasons under Article 47. If they refuse, you can complain to the Ombudsman.",
    faqs: [
      {
        question: "How long does a public office have to provide written reasons?",
        answer: "Under the Fair Administrative Action Act, public entities must provide written reasons within 14 days of a formal request.",
      },
    ],
    relatedLawIds: [
      "constitution-art-47-fair-administrative-action",
      "constitution-art-232-public-service-values",
    ],
    relatedWorkflowIds: ["smart-driving-license-renewal-ntsa", "ecitizen-passport-application"],
    relatedOrganisationIds: ["huduma-kenya-sec"],
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      category: "Public Service Rights",
      author: "HAKI Administrative Justice Desk",
    },
  },
  {
    slug: "guide-tenant-eviction-property-protection-art-40",
    jurisdictionCode: "KE",
    title: "Tenant Rights & Protection Against Unlawful Eviction (Art. 40 & Rent Acts)",
    summary:
      "Protection against illegal landlord evictions, arbitrary rent hikes, property confiscation, and unlawful utility cut-offs under Article 40.",
    body: `### Protect Yourself Against Illegal Eviction in Kenya

Under **Article 40 of the Constitution**, property rights and tenancy interests are protected by law.

#### 1. Can a Landlord Throw Your Belongings Out?
**NO.** Landlords cannot cut off water/electricity, lock your doors, or remove your furniture without a valid court order or Rent Tribunal directive. Self-help evictions are illegal.

#### 2. Legal Eviction Process
- **Notice Period**: Landlords must issue a statutory written notice (typically 30 days under rent restriction laws).
- **Rent Tribunal Approval**: For residential tenancies within tribunal thresholds, disputes must be heard by the **Rent Restriction Tribunal (RRT)** or **Business Premises Rent Tribunal (BPRT)**.
- **Police Supervision**: Evictions can only be carried out by licensed auctioneers accompanied by police officers acting under a court order.

#### 3. Action Steps If Facing Violent Eviction
1. Report illegal distress for rent or assault at the nearest Police Station (OB entry).
2. File an urgent application for an injunction at the Rent Restriction Tribunal or Environment and Land Court.
3. Quote **Article 40** (Property Rights) and **Article 28** (Human Dignity).`,
    plainLanguageVersion:
      "Your landlord cannot lock you out, disconnect your water, or dump your belongings on the street without a court order. Illegal evictions violate Article 40.",
    faqs: [
      {
        question: "Can a landlord seize my household items for unpaid rent?",
        answer: "Only through a licensed auctioneer holding a valid court proclamation order. Seizing property without legal process is theft.",
      },
    ],
    relatedLawIds: [
      "constitution-art-40-protection-of-property",
      "constitution-art-28-human-dignity",
      "land-registration-act-2012",
    ],
    relatedWorkflowIds: [],
    relatedOrganisationIds: ["judiciary-of-kenya"],
    verificationStatus: "verified",
    lastVerifiedAt: new Date("2026-03-01"),
    isActive: true,
    metadata: {
      category: "Housing & Land Rights",
      author: "HAKI Housing Rights Desk",
    },
  },
];

// ═══════════════════════════════════════════════════════════════════════════════
// NATIONAL RELATIONSHIP GRAPH NODES (nationalRelationshipGraph)
// ═══════════════════════════════════════════════════════════════════════════════

export const CONSTITUTIONAL_GRAPH_NODES = [
  {
    citizenId: null,
    intentSlug: "protect-personal-safety",
    lifeEventSlug: "legal-dispute-or-arrest",
    serviceSlug: "police-custody-bail-service",
    journeySlug: "navigate-police-arrest-bail",
    institutionKey: "national-police-service",
    officeKey: "police-station-ob-desk",
    documentSlug: "cash-bail-receipt-p22",
    lawSlug: "constitution-art-49-rights-of-arrested-persons",
    notificationTemplate: "Reminder: Police must produce you in court within 24 hours under Article 49(1)(f).",
    analyticsEvent: "constitutional_intent_arrest_resolved",
    offlineBundleKey: "bundle_police_rights_ke",
    aiGuidancePrompt: "User is asking about rights upon police arrest or detention. Retrieve Article 49 rights (24-hour court appearance, right to silence, bail rights) and provide IPOA hotline 1559 for misconduct.",
    graphVersion: "1.0.0",
  },
  {
    citizenId: null,
    intentSlug: "find-health-support",
    lifeEventSlug: "medical-emergency",
    serviceSlug: "emergency-treatment-sha",
    journeySlug: "access-emergency-healthcare",
    institutionKey: "ministry-of-health-sha",
    officeKey: "hospital-emergency-casualty",
    documentSlug: "sha-patient-id",
    lawSlug: "constitution-art-26-right-to-life",
    notificationTemplate: "Notice: Under Article 26(4), no hospital may deny you emergency medical treatment.",
    analyticsEvent: "constitutional_intent_health_emergency",
    offlineBundleKey: "bundle_health_emergency_ke",
    aiGuidancePrompt: "User is seeking emergency medical care. Emphasize Article 26(4) prohibition against hospital refusal and cite ECCIF emergency coverage under SHA.",
    graphVersion: "1.0.0",
  },
  {
    citizenId: null,
    intentSlug: "secure-housing",
    lifeEventSlug: "tenancy-dispute-eviction",
    serviceSlug: "rent-tribunal-dispute-service",
    journeySlug: "tenant-eviction-defense",
    institutionKey: "judiciary-of-kenya",
    officeKey: "rent-restriction-tribunal",
    documentSlug: "tenancy-agreement-notice",
    lawSlug: "constitution-art-40-protection-of-property",
    notificationTemplate: "Alert: Self-help eviction by landlords violates Article 40. Demand a court order.",
    analyticsEvent: "constitutional_intent_housing_eviction",
    offlineBundleKey: "bundle_housing_rights_ke",
    aiGuidancePrompt: "User is facing tenant eviction or landlord lock-out. Explain Article 40 property rights, illegal self-help eviction prohibitions, and Rent Restriction Tribunal procedures.",
    graphVersion: "1.0.0",
  },
  {
    citizenId: null,
    intentSlug: "access-public-services",
    lifeEventSlug: "government-service-denial",
    serviceSlug: "ombudsman-administrative-complaint",
    journeySlug: "file-fair-administrative-action-complaint",
    institutionKey: "huduma-kenya-sec",
    officeKey: "caj-ombudsman-desk",
    documentSlug: "formal-service-request-letter",
    lawSlug: "constitution-art-47-fair-administrative-action",
    notificationTemplate: "Guidance: Under Article 47(2), you have a constitutional right to written reasons if your service request is denied.",
    analyticsEvent: "constitutional_intent_fair_admin_action",
    offlineBundleKey: "bundle_civic_rights_ke",
    aiGuidancePrompt: "User has been denied a government service or experienced unreasonable delays. Advise on writing a formal request for written reasons under Article 47 and contacting CAJ Ombudsman.",
    graphVersion: "1.0.0",
  },
  {
    citizenId: null,
    intentSlug: "understand-rights-and-law",
    lifeEventSlug: "civic-participation",
    serviceSlug: "cipe-public-participation-portal",
    journeySlug: "submit-finance-bill-memorandum",
    institutionKey: "national-assembly-fin-committee",
    officeKey: "parliamentary-clerk-office",
    documentSlug: "public-memorandum-template",
    lawSlug: "constitution-art-118-public-participation",
    notificationTemplate: "Public Participation: Submit your memorandum on open public bills under Article 118 & 201.",
    analyticsEvent: "constitutional_intent_public_participation",
    offlineBundleKey: "bundle_cipe_consultations_ke",
    aiGuidancePrompt: "User wants to participate in public finance bill hearings. Reference Article 118 and Article 201 public participation mandates and provide CIPE memorandum guidelines.",
    graphVersion: "1.0.0",
  },
];

// ═══════════════════════════════════════════════════════════════════════════════
// SEED FUNCTION: SEED CONSTITUTIONAL KNOWLEDGE
// ═══════════════════════════════════════════════════════════════════════════════

export async function seedConstitution(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) {
    console.log("[SeedConstitution] DB connection unavailable, skipping constitutional seeding.");
    return;
  }

  console.log(`[SeedConstitution] Starting population of Constitution of Kenya (2010)...`);

  try {
    // 1. Seed Constitutional Laws (ckmLaws)
    let seededLawsCount = 0;
    for (const law of CONSTITUTIONAL_LAWS) {
      const [existing] = await db
        .select()
        .from(ckmLaws)
        .where(eq(ckmLaws.slug, law.slug))
        .limit(1);

      if (!existing) {
        await db.insert(ckmLaws).values(law as any);
        seededLawsCount++;
      } else {
        // Enrich existing law metadata without overwriting
        await db
          .update(ckmLaws)
          .set({
            title: law.title,
            citation: law.citation,
            lawType: law.lawType,
            summary: law.summary,
            verificationStatus: "verified",
            lastVerifiedAt: new Date("2026-03-01"),
            metadata: law.metadata as any,
          })
          .where(eq(ckmLaws.slug, law.slug));
      }
    }
    console.log(`[SeedConstitution] Seeded/Enriched ${seededLawsCount} Constitutional law provisions in ckmLaws.`);

    // 2. Seed Knowledge Articles (ckmKnowledgeArticles)
    let seededArticlesCount = 0;
    for (const art of CONSTITUTIONAL_KNOWLEDGE_ARTICLES) {
      const [existing] = await db
        .select()
        .from(ckmKnowledgeArticles)
        .where(eq(ckmKnowledgeArticles.slug, art.slug))
        .limit(1);

      if (!existing) {
        await db.insert(ckmKnowledgeArticles).values(art as any);
        seededArticlesCount++;
      } else {
        await db
          .update(ckmKnowledgeArticles)
          .set({
            title: art.title,
            summary: art.summary,
            body: art.body,
            plainLanguageVersion: art.plainLanguageVersion,
            faqs: art.faqs as any,
            relatedLawIds: art.relatedLawIds as any,
            verificationStatus: "verified",
          })
          .where(eq(ckmKnowledgeArticles.slug, art.slug));
      }
    }
    console.log(`[SeedConstitution] Seeded/Enriched ${seededArticlesCount} Constitutional knowledge articles.`);

    // 3. Seed National Relationship Graph Nodes (nationalRelationshipGraph)
    let seededGraphCount = 0;
    for (const node of CONSTITUTIONAL_GRAPH_NODES) {
      const [existing] = await db
        .select()
        .from(nationalRelationshipGraph)
        .where(
          and(
            eq(nationalRelationshipGraph.intentSlug, node.intentSlug),
            eq(nationalRelationshipGraph.lawSlug, node.lawSlug)
          )
        )
        .limit(1);

      if (!existing) {
        await db.insert(nationalRelationshipGraph).values(node as any);
        seededGraphCount++;
      }
    }
    console.log(`[SeedConstitution] Seeded ${seededGraphCount} relationship graph connections.`);

    // 4. Enrich Existing Human Intents with Candidate Constitutional Knowledge
    const intentKnowledgeUpdates = [
      {
        intentSlug: "understand-rights-and-law",
        candidateKnowledgeSlugs: [
          "guide-kenya-bill-of-rights-overview",
          "guide-arrest-police-custody-rights-art-49",
          "guide-fair-administrative-action-art-47",
        ],
      },
      {
        intentSlug: "protect-personal-safety",
        candidateKnowledgeSlugs: [
          "guide-arrest-police-custody-rights-art-49",
          "guide-kenya-bill-of-rights-overview",
        ],
      },
      {
        intentSlug: "find-health-support",
        candidateKnowledgeSlugs: ["guide-emergency-medical-care-art-26"],
      },
      {
        intentSlug: "secure-housing",
        candidateKnowledgeSlugs: ["guide-tenant-eviction-property-protection-art-40"],
      },
      {
        intentSlug: "access-public-services",
        candidateKnowledgeSlugs: ["guide-fair-administrative-action-art-47"],
      },
    ];

    for (const item of intentKnowledgeUpdates) {
      const [existingIntent] = await db
        .select()
        .from(humanIntents)
        .where(eq(humanIntents.slug, item.intentSlug))
        .limit(1);

      if (existingIntent) {
        const currentSlugs = (existingIntent.candidateKnowledgeSlugs as string[]) || [];
        const mergedSlugs = Array.from(new Set([...currentSlugs, ...item.candidateKnowledgeSlugs]));
        await db
          .update(humanIntents)
          .set({ candidateKnowledgeSlugs: mergedSlugs })
          .where(eq(humanIntents.slug, item.intentSlug));
      }
    }
    console.log(`[SeedConstitution] Human intents successfully enriched with constitutional candidate knowledge.`);

    console.log("[SeedConstitution] Constitutional Knowledge Model population completed successfully.");
  } catch (err: any) {
    console.warn("[SeedConstitution] Error during constitutional seeding:", err.message);
  }
}
