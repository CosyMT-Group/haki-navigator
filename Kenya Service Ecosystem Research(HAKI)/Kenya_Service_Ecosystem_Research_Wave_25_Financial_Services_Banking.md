# Kenya Service Ecosystem Research — Wave 25
## Financial Services, Banking, Mobile Money, Credit, Insurance, Payments, Consumer Finance & Financial Redress

**Status:** Working research package  
**Architecture:** **FROZEN** — Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution:** Continuous autonomous research  
**Wave dependency:** Follows Wave 24 — Communications, Telecoms, Internet, Digital Identity, Digital Public Services, Postal Services & Digital Redress

---

## 1. Research objective

Wave 25 maps how people, households, businesses, farmers, workers and organisations navigate Kenya's financial-services ecosystem to achieve real-life outcomes.

It covers:

- bank accounts and deposits;
- mobile money and electronic wallets;
- payment services;
- cash-in/cash-out;
- domestic transfers;
- remittances;
- merchant payments;
- credit;
- digital credit;
- microfinance;
- SACCO finance;
- savings;
- insurance;
- pensions and long-term financial products where they intersect with consumer journeys;
- foreign exchange and money remittance;
- credit information;
- financial fraud;
- financial distress;
- consumer complaints;
- financial redress.

The unit remains:

> **Life Situation → Need / Outcome → Journey → Journey Step → Service Interaction → Institution / Role → Legal Authority → Channel → Dependency → Friction → Redress → Evidence**

This wave is therefore **not a catalogue of banks, lenders, wallets or insurance products**. It maps the relationships between a person's financial need, the product or service used, the institutions controlling each step, the dependencies that determine access, the failure points and the available redress.

---

# 2. Financial-system architecture

```text
LIFE SITUATION
      ↓
FINANCIAL NEED
      ↓
IDENTITY / KYC
      ↓
ACCOUNT / WALLET / POLICY / CREDIT RELATIONSHIP
      ↓
FUNDING / PAYMENT / PREMIUM / DEPOSIT
      ↓
FINANCIAL TRANSACTION OR OUTCOME
      ↓
STATEMENT / RECORD / CREDIT INFORMATION
      ↓
FAILURE / FRAUD / DISPUTE / DEFAULT
      ↓
PROVIDER COMPLAINT
      ↓
REGULATOR / FORMAL REDRESS
      ↓
REMEDY / ENFORCEMENT / COURT
```

Parallel systems:

```text
BANKING
MOBILE MONEY
PAYMENT SERVICES
CREDIT
DIGITAL CREDIT
SACCOs
MICROFINANCE
INSURANCE
PENSIONS
REMITTANCES
FOREIGN EXCHANGE
CREDIT INFORMATION
INVESTMENT / CAPITAL MARKETS
FINANCIAL CONSUMER PROTECTION
FINANCIAL FRAUD
```

---

# 3. Institutional architecture

The financial system is institutionally fragmented. The responsible authority depends on the financial activity.

Core actors include:

- Central Bank of Kenya (CBK);
- commercial banks;
- microfinance banks;
- payment service providers;
- mobile-money providers;
- money-remittance providers;
- foreign-exchange bureaus;
- digital credit providers;
- credit reference bureaus;
- SACCO Societies Regulatory Authority (SASRA);
- regulated SACCOs;
- Insurance Regulatory Authority (IRA);
- insurers;
- insurance brokers and agents;
- Retirement Benefits Authority where relevant;
- Capital Markets Authority where relevant;
- Competition Authority where relevant;
- Office of the Data Protection Commissioner;
- Financial Reporting Centre and AML/CFT institutions;
- courts and tribunals;
- consumer-protection and other statutory bodies.

CBK maintains regulatory frameworks covering banks, payment-service providers, digital credit providers, credit-reference bureaus, money-remittance providers and related financial activities. citeturn0search4turn0search19

SASRA regulates and supervises regulated SACCOs and provides a complaints mechanism for SACCO members. citeturn0search0turn0search15

IRA regulates, supervises and develops the insurance industry and provides consumer complaints and dispute-resolution mechanisms. citeturn1search0turn1search12

---

# 4. Regulatory separation

Maintain these distinctions:

```text
BANKING
≠ PAYMENT SERVICES
≠ MOBILE MONEY
≠ CREDIT
≠ DIGITAL CREDIT
≠ SACCO FINANCE
≠ INSURANCE
≠ PENSIONS
≠ CAPITAL MARKETS
≠ MONEY REMITTANCE
≠ FOREIGN EXCHANGE
≠ CREDIT INFORMATION
≠ DATA PROTECTION
≠ FINANCIAL FRAUD
```

The same user may encounter several of these in one life journey.

Example:

```text
EMPLOYMENT
→ BANK ACCOUNT
→ MOBILE MONEY
→ SAVING
→ CREDIT
→ INSURANCE
→ REMITTANCE
```

The system should therefore model **relationships between services**, not isolated institutions.

---

# 5. Identity and KYC dependency

Financial access frequently begins with identity.

```text
PERSON
 ↓
IDENTITY DOCUMENT
 ↓
KYC
 ↓
ACCOUNT / WALLET / POLICY / LOAN
 ↓
TRANSACTION
```

Potential dependencies include:

- national identity;
- phone number;
- biometric verification;
- address/contact information;
- source-of-funds information;
- beneficial ownership for organisations;
- tax information where applicable;
- AML/CFT checks;
- credit information;
- data-protection requirements.

Connect directly to Wave 24.

---

# 6. Journey inventory

## J25-001 — Open a bank account

```text
FINANCIAL NEED
→ SELECT INSTITUTION / ACCOUNT
→ IDENTITY / KYC
→ APPLICATION
→ VERIFICATION
→ ACCOUNT OPENING
→ FUNDING
→ USE
```

Capture differences between:

- branch;
- mobile;
- online;
- agent;
- employer-supported channels;
- assisted channels.

---

## J25-002 — Access a bank account

```text
ACCOUNT
→ AUTHENTICATION
→ BRANCH / ATM / APP / USSD / AGENT
→ TRANSACTION
→ CONFIRMATION
```

---

## J25-003 — Deposit money

```text
FUNDS
→ BRANCH / AGENT / TRANSFER / CASH DEPOSIT
→ ACCOUNT
→ RECORD
→ BALANCE
```

---

## J25-004 — Withdraw money

```text
ACCOUNT
→ AUTHENTICATION
→ ATM / BRANCH / AGENT / DIGITAL CHANNEL
→ WITHDRAWAL
→ RECEIPT / RECORD
```

---

## J25-005 — Transfer money domestically

```text
SENDER
→ PAYMENT CHANNEL
→ AUTHENTICATION
→ TRANSFER
→ RECIPIENT
→ CONFIRMATION
```

Possible rails include:

- bank transfer;
- mobile money;
- payment-service provider;
- other authorised electronic-payment systems.

---

## J25-006 — Receive money

```text
SENDER
→ PAYMENT RAIL
→ RECIPIENT ACCOUNT / WALLET
→ CONFIRMATION
→ ACCESS TO FUNDS
```

---

## J25-007 — Use mobile money

```text
MOBILE NUMBER
→ WALLET REGISTRATION
→ KYC
→ FUNDING
→ SEND / RECEIVE / PAY / WITHDRAW
→ RECORD
```

Connect to Wave 24 because the mobile number and connectivity are dependencies.

---

## J25-008 — Register a mobile-money wallet

```text
IDENTITY
→ MOBILE SUBSCRIBER
→ PROVIDER
→ KYC
→ WALLET
→ ACTIVATION
```

---

## J25-009 — Deposit cash into mobile money

```text
CASH
→ AUTHORISED AGENT / CHANNEL
→ WALLET
→ CONFIRMATION
```

---

## J25-010 — Withdraw mobile money

```text
WALLET
→ AUTHENTICATION
→ AGENT / ATM / OTHER CHANNEL
→ CASH
→ RECORD
```

---

## J25-011 — Pay a merchant

```text
PURCHASE
→ MERCHANT
→ PAYMENT REQUEST
→ WALLET / ACCOUNT
→ AUTHENTICATION
→ PAYMENT
→ CONFIRMATION
```

---

## J25-012 — Pay a government service electronically

```text
GOVERNMENT SERVICE
→ FEE
→ PAYMENT CHANNEL
→ TRANSACTION
→ RECEIPT
→ APPLICATION UPDATE
```

Connect to Wave 24.

---

## J25-013 — Resolve failed payment

```text
PAYMENT ATTEMPT
→ NO / DUPLICATE / WRONG TRANSACTION
→ PAYMENT EVIDENCE
→ PROVIDER
→ RECONCILIATION
→ REFUND / CORRECTION / DECISION
```

---

## J25-014 — Resolve wrong-person transfer

```text
TRANSFER
→ WRONG RECIPIENT
→ IMMEDIATE REPORT
→ PROVIDER
→ RECOVERY PROCESS
→ OUTCOME
```

---

## J25-015 — Report unauthorised transaction

```text
TRANSACTION
→ NOT AUTHORISED
→ SECURE ACCOUNT / WALLET
→ PROVIDER
→ INVESTIGATION
→ REVERSAL / LOSS DETERMINATION
→ EXTERNAL REDRESS WHERE NECESSARY
```

---

## J25-016 — Report financial fraud

```text
SUSPECTED FRAUD
→ SECURE ACCOUNT
→ PRESERVE EVIDENCE
→ FINANCIAL INSTITUTION
→ APPROPRIATE AUTHORITY / LAW ENFORCEMENT
→ INVESTIGATION
→ RECOVERY / ENFORCEMENT
```

CBK provides public fraud-safety guidance warning consumers about investment fraud, impersonation and other schemes. citeturn1search4

---

## J25-017 — Open a savings relationship

```text
FINANCIAL GOAL
→ SAVINGS PRODUCT
→ KYC
→ FUNDING
→ DEPOSIT
→ INTEREST / RETURN
→ WITHDRAWAL / MATURITY
```

---

## J25-018 — Access fixed or restricted savings

```text
SAVINGS
→ MATURITY / WITHDRAWAL CONDITION
→ REQUEST
→ VERIFICATION
→ PAYMENT
```

Capture liquidity constraints separately from account access.

---

## J25-019 — Apply for a bank loan

```text
CREDIT NEED
→ PRODUCT SELECTION
→ APPLICATION
→ KYC
→ CREDIT ASSESSMENT
→ SECURITY / GUARANTEE WHERE REQUIRED
→ APPROVAL / REJECTION
→ DISBURSEMENT
→ REPAYMENT
```

---

## J25-020 — Apply for digital credit

```text
CREDIT NEED
→ DIGITAL LENDER
→ IDENTITY / ELIGIBILITY
→ APPLICATION
→ CREDIT ASSESSMENT
→ DECISION
→ DISBURSEMENT
→ REPAYMENT
```

CBK regulates and supervises digital credit providers under the Central Bank of Kenya Act and the 2022 Digital Credit Providers Regulations. citeturn0search1turn0search8

---

## J25-021 — Obtain SACCO credit

```text
MEMBERSHIP
→ CONTRIBUTION / SAVINGS
→ LOAN APPLICATION
→ SACCO ASSESSMENT
→ GUARANTEE / SECURITY
→ APPROVAL
→ DISBURSEMENT
→ REPAYMENT
```

SASRA maintains lists of regulated SACCOs and warns the public to verify authorization before transacting with SACCOs undertaking regulated business. citeturn0search13turn0search15

---

## J25-022 — Obtain microfinance credit

```text
CREDIT NEED
→ MICROFINANCE PROVIDER
→ KYC
→ ASSESSMENT
→ APPROVAL
→ DISBURSEMENT
→ REPAYMENT
```

---

## J25-023 — Understand loan cost

```text
LOAN OFFER
→ PRINCIPAL
→ INTEREST
→ FEES / CHARGES
→ INSURANCE / OTHER COSTS
→ TOTAL COST
→ DECISION
```

This is an important consumer-navigation step rather than merely a product attribute.

---

## J25-024 — Challenge credit decision

```text
APPLICATION
→ REJECTION / LIMITATION
→ REQUEST INFORMATION
→ PROVIDER REVIEW
→ CREDIT INFORMATION REVIEW
→ CORRECTION / FINAL DECISION
→ REDRESS WHERE AVAILABLE
```

---

## J25-025 — Access credit information

```text
CREDIT RELATIONSHIP
→ CREDIT REFERENCE BUREAU
→ CREDIT REPORT
→ REVIEW
→ DISPUTED INFORMATION
→ CORRECTION REQUEST
```

CBK's banking-supervision framework identifies complaint mechanisms relating to credit-information providers and customer disputes. citeturn1search5

---

## J25-026 — Correct inaccurate credit information

```text
CREDIT REPORT
→ ERROR IDENTIFIED
→ CREDIT INFORMATION PROVIDER / SOURCE
→ DISPUTE
→ INVESTIGATION
→ CORRECTION / CONFIRMATION
→ ESCALATION
```

---

## J25-027 — Repay a loan

```text
LOAN
→ REPAYMENT SCHEDULE
→ PAYMENT
→ ACCOUNTING
→ BALANCE
→ COMPLETION
```

---

## J25-028 — Respond to loan default

```text
MISSED PAYMENT
→ CONTACT / NOTICE
→ NEGOTIATION / CURE
→ COLLECTION
→ CREDIT-REPORTING CONSEQUENCE
→ SECURITY / GUARANTOR CONSEQUENCE WHERE APPLICABLE
→ FORMAL RECOVERY
```

---

## J25-029 — Resolve abusive digital debt collection

```text
DEBT
→ COLLECTION CONTACT
→ SUSPECTED HARASSMENT / ABUSE
→ PROVIDER COMPLAINT
→ REGULATORY / DATA-PROTECTION / OTHER REDRESS
```

The Digital Credit Providers Regulations prohibit specified abusive collection practices, including threats, shaming, unauthorised contact of phone-book entries and publication of personal or sensitive information. citeturn0search34turn0search35

---

## J25-030 — Complain to a digital credit provider

```text
CUSTOMER
→ PROVIDER COMPLAINT
→ DEDICATED COMPLAINT CHANNEL
→ INVESTIGATION
→ RESOLUTION
→ ESCALATION
```

The 2022 DCP Regulations require providers to establish a complaints redress mechanism and provide for prompt resolution, with unresolved complaints to be addressed within 30 days. citeturn0search34

---

## J25-031 — Obtain an insurance policy

```text
RISK
→ INSURANCE NEED
→ INSURER / BROKER / AGENT
→ PRODUCT
→ UNDERWRITING
→ PREMIUM
→ POLICY
→ COVER
```

---

## J25-032 — Understand insurance cover

```text
POLICY
→ COVER
→ EXCLUSIONS
→ CONDITIONS
→ PREMIUM
→ CLAIM REQUIREMENTS
→ DECISION TO PURCHASE
```

---

## J25-033 — Make an insurance claim

```text
INSURED EVENT
→ NOTIFICATION
→ DOCUMENTS / EVIDENCE
→ ASSESSMENT
→ LIABILITY / COVER DECISION
→ SETTLEMENT / DENIAL
```

---

## J25-034 — Resolve delayed insurance claim

```text
CLAIM
→ DELAY
→ INSURER / BROKER FOLLOW-UP
→ FORMAL COMPLAINT
→ IRA WHERE APPROPRIATE
→ DETERMINATION / REMEDY
```

IRA identifies delay in settlement as a category of insurance complaint. citeturn1search0turn1search2

---

## J25-035 — Challenge insurance claim denial

```text
CLAIM
→ DENIAL
→ REASONS
→ INSURER REVIEW
→ FORMAL COMPLAINT
→ IRA
→ APPEAL / TRIBUNAL / COURT WHERE APPLICABLE
```

The Insurance Act provides for the Commissioner to determine insurance disputes, with a dissatisfied party able to appeal the determination to the Tribunal within 30 days. citeturn1search49

---

## J25-036 — Challenge insurance settlement amount

```text
CLAIM
→ SETTLEMENT OFFER
→ DISAGREEMENT
→ INSURER REVIEW
→ IRA
→ DETERMINATION
→ APPEAL WHERE AVAILABLE
```

IRA expressly identifies disputes concerning the amount offered for settlement as matters that may be brought for intervention. citeturn1search0turn1search1

---

## J25-037 — Resolve insurance premium dispute

```text
POLICY
→ PREMIUM PROBLEM
→ INSURER / AGENT
→ COMPLAINT
→ IRA WHERE APPROPRIATE
```

IRA's complaint system includes premium problems among complaint categories. citeturn1search2

---

## J25-038 — Buy compulsory insurance

```text
LEGAL / PRACTICAL REQUIREMENT
→ INSURANCE PRODUCT
→ PROVIDER
→ PREMIUM
→ POLICY
→ PROOF OF COVER
```

Connect to transport, business and other relevant waves.

---

## J25-039 — Renew insurance

```text
POLICY EXPIRY
→ RENEWAL NOTICE
→ PREMIUM
→ UPDATED POLICY
→ CONTINUED COVER
```

---

## J25-040 — Report insurance intermediary misconduct

```text
AGENT / BROKER
→ SUSPECTED MISCONDUCT
→ INSURER / INTERMEDIARY
→ COMPLAINT
→ IRA
```

---

## J25-041 — Join a SACCO

```text
MEMBERSHIP ELIGIBILITY
→ APPLICATION
→ SHARES / CONTRIBUTIONS
→ MEMBERSHIP
→ FINANCIAL SERVICES
```

---

## J25-042 — Resolve SACCO member complaint

```text
MEMBER
→ SACCO
→ INTERNAL COMPLAINT
→ DECISION
→ SASRA WHERE WITHIN REGULATORY JURISDICTION
→ FURTHER REDRESS WHERE AVAILABLE
```

SASRA expressly receives and considers complaints from SACCO members and provides a complaints portal. citeturn0search0

---

## J25-043 — Verify SACCO authorization

```text
PROPOSED TRANSACTION
→ SACCO NAME
→ SASRA REGISTER
→ AUTHORIZATION STATUS
→ DECISION TO TRANSACT
```

This is a preventive consumer-protection journey.

---

## J25-044 — Send an international remittance

```text
SENDER
→ MONEY-REMITTANCE PROVIDER
→ KYC
→ FUNDING
→ TRANSFER
→ RECIPIENT
→ CONFIRMATION
```

---

## J25-045 — Receive an international remittance

```text
RECIPIENT
→ IDENTIFICATION
→ REMITTANCE CHANNEL
→ PAYMENT
→ CONFIRMATION
```

Connect to migration, diaspora and family-support journeys.

---

## J25-046 — Resolve remittance failure

```text
TRANSFER
→ DELAY / NON-RECEIPT
→ PROVIDER
→ TRACE
→ INVESTIGATION
→ REFUND / COMPLETION / DECISION
```

---

## J25-047 — Exchange foreign currency

```text
FOREIGN CURRENCY NEED
→ AUTHORISED FOREX CHANNEL
→ RATE / FEES
→ IDENTITY / TRANSACTION
→ EXCHANGE
→ RECEIPT
```

---

## J25-048 — Resolve foreign-exchange complaint

```text
TRANSACTION
→ RATE / SERVICE / AUTHORIZATION ISSUE
→ PROVIDER
→ APPROPRIATE REGULATORY CHANNEL
→ REDRESS
```

---

## J25-049 — Access investment service

```text
INVESTMENT NEED
→ PROVIDER / INTERMEDIARY
→ KYC
→ PRODUCT
→ FUNDING
→ INVESTMENT
→ STATEMENT / RETURN
```

Capital-markets journeys should connect to the relevant CMA architecture rather than being duplicated here.

---

## J25-050 — Report unregulated financial scheme

```text
INVESTMENT / FINANCIAL OFFER
→ VERIFY REGULATORY STATUS
→ SUSPECTED UNAUTHORISED ACTIVITY
→ RELEVANT REGULATOR
→ INVESTIGATION / ENFORCEMENT
```

CBK specifically advises consumers to verify whether investment schemes are regulated or registered and warns against schemes promising unusually high or guaranteed returns. citeturn1search4

---

# 7. Financial distress meta-journey

Financial distress should be represented as a life-situation journey rather than as a loan product.

```text
INCOME SHOCK / EXPENSE SHOCK
        ↓
LIQUIDITY SHORTAGE
        ↓
USE OF SAVINGS
        ↓
BORROWING
        ↓
MULTIPLE CREDIT RELATIONSHIPS
        ↓
MISSED PAYMENT
        ↓
COLLECTION
        ↓
CREDIT-REPORTING CONSEQUENCE
        ↓
ASSET / GUARANTOR / BUSINESS IMPACT
        ↓
NEGOTIATION / RESTRUCTURING / REDRESS
```

Possible cross-links:

- employment/income;
- housing;
- health;
- education;
- agriculture;
- business;
- transport;
- family support;
- insurance.

---

# 8. Financial fraud architecture

Keep separate:

```text
UNAUTHORISED TRANSACTION
≠ IDENTITY FRAUD
≠ SIM FRAUD
≠ INVESTMENT FRAUD
≠ DIGITAL LENDING ABUSE
≠ PHISHING
≠ ACCOUNT TAKEOVER
≠ MONEY-MULE ACTIVITY
≠ UNAUTHORISED FINANCIAL PROVIDER
```

Each can have a different first responder and redress route.

---

# 9. Payment architecture

```text
USER
 ↓
PAYMENT INSTRUCTION
 ↓
PAYMENT SERVICE PROVIDER / BANK / WALLET
 ↓
PAYMENT SYSTEM
 ↓
RECIPIENT
 ↓
SETTLEMENT
 ↓
RECORD
```

Failure points:

```text
WRONG RECIPIENT
DUPLICATE PAYMENT
FAILED PAYMENT
DELAYED PAYMENT
UNAUTHORISED PAYMENT
REVERSED PAYMENT
UNRECONCILED PAYMENT
FRAUDULENT PAYMENT
```

Payment-service regulations require customer-care and complaint mechanisms, including processes concerning fraudulent loss of funds. citeturn1search50turn1search51

---

# 10. Credit architecture

```text
CREDIT NEED
 ↓
ELIGIBILITY
 ↓
APPLICATION
 ↓
KYC
 ↓
CREDIT ASSESSMENT
 ↓
CREDIT INFORMATION
 ↓
SECURITY / GUARANTEE
 ↓
DECISION
 ↓
DISBURSEMENT
 ↓
REPAYMENT
 ↓
CREDIT REPORTING
```

Potential friction occurs before, during and after the loan.

---

# 11. Insurance architecture

```text
RISK
 ↓
PRODUCT DISCOVERY
 ↓
ADVICE / INTERMEDIARY
 ↓
UNDERWRITING
 ↓
PREMIUM
 ↓
POLICY
 ↓
INSURED EVENT
 ↓
CLAIM
 ↓
ASSESSMENT
 ↓
SETTLEMENT / DENIAL
 ↓
COMPLAINT / IRA
 ↓
TRIBUNAL / COURT WHERE APPLICABLE
```

Insurance must not be reduced to “buy policy → make claim”. The policy-understanding, intermediary, premium, documentation, assessment and dispute stages are separate interactions.

---

# 12. Consumer-redress architecture

## Banking

```text
CUSTOMER
 ↓
BANK
 ↓
FORMAL COMPLAINT
 ↓
BANK RESPONSE
 ↓
CBK
 ↓
LEGAL REDRESS WHERE APPROPRIATE
```

CBK states that bank customers should first submit a formal complaint to the institution. Its published mechanism says the bank should acknowledge promptly and seek resolution, with escalation to CBK where the customer remains dissatisfied. citeturn1search48

## Payment services

```text
CUSTOMER
 ↓
PAYMENT SERVICE PROVIDER
 ↓
COMPLAINT
 ↓
PROVIDER DECISION
 ↓
FURTHER RECOURSE
```

The National Payment System Regulations provide for complaint handling, assistance for complainants, accessibility for persons with disabilities and a 30-day resolution period. citeturn1search51

## Digital credit

```text
CUSTOMER
 ↓
DIGITAL CREDIT PROVIDER
 ↓
COMPLAINT
 ↓
RESOLUTION
 ↓
REGULATORY / OTHER REDRESS
```

DCP regulations require a complaints mechanism and recordkeeping and provide a 30-day outer resolution period where immediate resolution is not possible. citeturn0search34

## SACCO

```text
MEMBER
 ↓
SACCO
 ↓
INTERNAL COMPLAINT
 ↓
SASRA
 ↓
OTHER REDRESS WHERE APPLICABLE
```

SASRA receives member complaints within its regulatory framework. citeturn0search0

## Insurance

```text
POLICYHOLDER
 ↓
INSURER / BROKER
 ↓
COMPLAINT
 ↓
IRA
 ↓
COMMISSIONER DETERMINATION
 ↓
TRIBUNAL / COURT WHERE APPLICABLE
```

IRA's published framework covers disputes involving liability, settlement amounts and delayed claims, while the Insurance Act provides for appeal to the Tribunal within 30 days after a Commissioner determination. citeturn1search0turn1search49

---

# 13. Data-protection dependency

Financial institutions process significant personal and financial data.

```text
FINANCIAL SERVICE
 ↓
KYC / TRANSACTION DATA
 ↓
DATA PROCESSING
 ↓
CREDIT / FRAUD / RISK DECISIONS
 ↓
CUSTOMER
```

Connect to Wave 24.

Potential data-related issues:

- inaccurate customer data;
- unauthorised disclosure;
- misuse of contacts;
- credit-information disputes;
- profiling;
- automated decisions;
- fraud investigations;
- data retention;
- breach.

ODPC determinations already include disputes involving banks, insurers and credit providers, demonstrating that financial-service journeys can intersect directly with data-protection redress. citeturn1search6turn1search8turn1search10

---

# 14. Financial inclusion architecture

Financial inclusion should be modelled as a journey:

```text
PERSON
 ↓
FINANCIAL NEED
 ↓
ELIGIBILITY
 ↓
ACCESS CHANNEL
 ↓
IDENTITY / KYC
 ↓
PRODUCT
 ↓
AFFORDABILITY
 ↓
ACTUAL USE
 ↓
CONTINUED ACCESS
```

Do not define inclusion merely as account ownership.

Capture:

- geographic access;
- agent availability;
- digital connectivity;
- device access;
- transaction cost;
- documentation;
- minimum balances;
- affordability;
- literacy;
- disability;
- trust;
- language;
- product suitability;
- redress.

---

# 15. Geography model

Capture:

- county;
- urban/peri-urban/rural;
- distance to branch;
- ATM availability;
- agent density;
- mobile-money access;
- connectivity;
- SACCO availability;
- insurance distribution;
- credit access;
- remittance channels;
- cash dependence;
- agricultural income patterns;
- informal-business environment;
- assisted financial-service access.

Geography should be treated as a determinant of actual access rather than a simple location field.

---

# 16. Friction hypotheses

These remain hypotheses pending targeted evidence:

- **FR-025-01 KYC burden:** documentation requirements can delay financial access.
- **FR-025-02 Identity dependency:** errors in identity records can propagate across financial services.
- **FR-025-03 Channel dependency:** loss of a phone, SIM or device can block financial access.
- **FR-025-04 Agent dependency:** agent availability can determine practical access to cash and mobile money.
- **FR-025-05 Payment finality/reversal:** users may struggle to recover wrong or failed transactions.
- **FR-025-06 Fraud-response timing:** rapid reporting may materially affect recovery prospects.
- **FR-025-07 Financial-service fragmentation:** one life situation may involve bank, mobile-money, SACCO, credit and insurance providers simultaneously.
- **FR-025-08 Credit-information opacity:** users may not understand why credit decisions are affected by their records.
- **FR-025-09 Digital-credit collection:** users may experience abusive or inappropriate collection practices.
- **FR-025-10 Debt cascade:** one financial shock may generate multiple borrowing relationships.
- **FR-025-11 Insurance complexity:** consumers may misunderstand exclusions, conditions and claim requirements.
- **FR-025-12 Insurance documentation burden:** claimants may struggle to produce required evidence.
- **FR-025-13 Redress fragmentation:** different financial products are regulated by different institutions.
- **FR-025-14 Regulatory-status uncertainty:** consumers may not know whether a provider is authorised.
- **FR-025-15 Rural exclusion:** physical distance can reduce access to formal financial institutions.
- **FR-025-16 Digital exclusion:** digital financial services can disadvantage people without reliable connectivity or devices.
- **FR-025-17 Data-protection overlap:** financial disputes can simultaneously become privacy/data disputes.
- **FR-025-18 Language and literacy:** complex financial terms can impair informed decisions.
- **FR-025-19 Cost opacity:** fees, interest, penalties and insurance costs can make products difficult to compare.
- **FR-025-20 Redress evidence burden:** consumers may need transaction records, correspondence or complaint references to escalate disputes.

---

# 17. Evidence hierarchy

## Tier 1 — Legal authority

Prioritise:

- Constitution;
- Banking Act;
- Central Bank of Kenya Act;
- National Payment System Act;
- National Payment System Regulations;
- Microfinance Act and regulations;
- SACCO Societies Act and regulations;
- Insurance Act;
- Retirement Benefits Act where relevant;
- Capital Markets Act where relevant;
- Consumer Protection Act;
- Data Protection Act;
- AML/CFT legislation;
- applicable credit-reference and digital-credit regulations.

## Tier 2 — Official procedures

Prioritise:

- CBK;
- banks;
- payment service providers;
- mobile-money providers;
- licensed digital credit providers;
- credit reference bureaus;
- SASRA;
- SACCOs;
- IRA;
- insurers;
- brokers and agents;
- relevant courts/tribunals;
- ODPC.

## Tier 3 — Regulatory evidence

Use:

- CBK supervision reports;
- consumer complaints mechanisms and reports;
- CBK regulatory notices;
- payment-system evidence;
- digital-credit enforcement;
- SASRA complaints evidence;
- IRA complaints and claims-settlement evidence;
- ODPC determinations;
- court and tribunal decisions;
- financial inclusion evidence.

## Tier 4 — User experience

Research:

- low-income households;
- rural users;
- urban users;
- workers;
- farmers;
- informal businesses;
- formal businesses;
- young adults;
- older people;
- persons with disabilities;
- migrants/diaspora-linked households;
- SACCO members;
- borrowers;
- insurance claimants;
- fraud victims.

---

# 18. Source-of-truth discipline

**Authoritative baseline:** Constitution, statutes, regulations and frozen project architecture.

**Working knowledge:** financial-service journeys and institutional relationships.

**Evidence:** regulatory documents, official procedures, provider documentation, determinations, court decisions and user research.

**Hypothesis:** suspected friction not sufficiently established.

Maintain explicit distinctions:

```text
WHAT LAW REQUIRES
vs
WHAT THE REGULATOR REQUIRES
vs
WHAT THE PROVIDER REQUIRES
vs
WHAT THE CONTRACT SAYS
vs
WHAT THE USER EXPERIENCES
vs
WHAT REDRESS ACTUALLY DELIVERS
```

---

# 19. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

Wave 25 reinforces:

1. Financial services must be modelled by **life need and journey**, not institution.
2. Banking, payments, credit, insurance, SACCOs and remittances require distinct service interactions.
3. Identity/KYC is a cross-cutting dependency.
4. Mobile connectivity is a financial-service dependency.
5. Payment failure and financial fraud must remain distinct.
6. Credit access and credit repayment are separate journeys.
7. Credit information is both a dependency and a redress domain.
8. Insurance requires separate purchase, policy-understanding, claim and dispute journeys.
9. Regulatory jurisdiction varies by product and provider type.
10. Financial redress is therefore inherently multi-institutional.
11. Financial distress should be modelled as a life situation that creates multiple service interactions.
12. Financial inclusion must be measured through practical access and successful use, not merely account ownership.
13. Data protection cuts across financial services without replacing sector-specific redress.
14. Regulatory-authorisation verification is itself a consumer-protection journey.
15. The same user can simultaneously be a bank customer, mobile-money customer, borrower, SACCO member, insurance policyholder and remittance recipient.
16. These relationships should be linked rather than represented as disconnected records.

---

# 20. Research gaps

1. Current bank-account opening journeys by channel.
2. Bank complaint escalation and actual outcomes.
3. Mobile-money registration and account recovery.
4. Wrong-recipient transaction recovery.
5. Failed and reversed payment journeys.
6. Fraud reporting and recovery.
7. Agent liquidity and access.
8. Digital-credit application and rejection.
9. Digital-credit debt collection in practice.
10. Credit-report access and correction.
11. SACCO membership and loan journeys.
12. SACCO complaint outcomes.
13. SACCO authorization verification.
14. Insurance purchase and policy-understanding.
15. Insurance claims documentation.
16. Insurance claim delays and denials.
17. IRA complaint outcomes.
18. Remittance access and failure.
19. Foreign-exchange consumer journeys.
20. Financial-service access for rural users.
21. Financial-service access for persons with disabilities.
22. Financial-service language and literacy barriers.
23. Digital-finance dependency on telecom services.
24. Data-protection disputes involving financial institutions.
25. Financial fraud response pathways.
26. Unregulated-provider identification.
27. Financial distress and debt cascades.
28. Financial redress effectiveness.
29. Provider-level complaint statistics.
30. Geographic variation in financial access and redress.

---

# 21. Cross-wave relationship register

| Wave 25 domain | Connected waves | Relationship |
|---|---|---|
| Identity/KYC | 24 | Digital identity and authentication |
| Mobile money | 24 | Telecom/mobile-number dependency |
| Government payments | 24, all public-service waves | Digital government transactions |
| Housing finance | 13 | Property and housing |
| Education finance | 15 | Fees, loans, insurance |
| Health finance | 18 | Medical payments and insurance |
| Agriculture finance | 19 | Credit, insurance, seasonal income |
| Business finance | 20 | Accounts, payments, credit, insurance |
| Environment/energy finance | 21, 23 | Energy/renewable investment |
| Transport finance | 22 | Vehicle finance and insurance |
| Justice/redress | 12 | Courts, disputes, fraud |
| Data protection | 24 | Financial data and credit information |
| Employment/income | earlier employment waves | Salary, savings, credit capacity |
| Migration/remittance | relevant migration waves | Cross-border transfers |

---

# 22. Master dependency graph contribution

Wave 25 adds the following high-value cross-cutting dependency structure:

```text
IDENTITY
   ↓
KYC
   ↓
FINANCIAL ACCOUNT / WALLET / POLICY
   ↓
PAYMENT / SAVING / CREDIT / INSURANCE
   ↓
TRANSACTION RECORD
   ↓
CREDIT / RISK / CLAIM / SERVICE DECISION
   ↓
LIFE OUTCOME
```

And:

```text
DIGITAL CONNECTIVITY
       ↓
MOBILE NUMBER
       ↓
AUTHENTICATION
       ↓
FINANCIAL SERVICE
```

And:

```text
FINANCIAL SHOCK
       ↓
CREDIT
       ↓
DEFAULT
       ↓
CREDIT INFORMATION
       ↓
FUTURE ACCESS
       ↓
FINANCIAL DISTRESS
```

These should be represented in the project-wide relationship graph.

---

# 23. Next dependency

## Wave 26 — Employment, Labour, Wages, Workplace Rights, Social Security, Pensions & Worker Redress

Core journey:

```text
WORK NEED
→ JOB SEARCH
→ RECRUITMENT
→ CONTRACT
→ ONBOARDING
→ PAY
→ WORKPLACE RIGHTS
→ SOCIAL SECURITY / PENSION
→ DISPUTE / INJURY / TERMINATION
→ LABOUR REDRESS
```

Key cross-wave dependencies:

- identity;
- education and skills;
- business;
- financial services;
- health;
- housing;
- social protection;
- justice;
- digital services.

**Programme status: CONTINUING — no user input required.**
