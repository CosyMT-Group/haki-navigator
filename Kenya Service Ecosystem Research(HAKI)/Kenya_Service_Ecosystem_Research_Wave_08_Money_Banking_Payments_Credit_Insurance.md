# Kenya Service Ecosystem Research
## Continuous Autonomous Research — Wave 08
### Money, Banking, Payments, Credit, Insurance & Consumer Finance

**Date:** 2026-08-29  
**Status:** Working research package  
**Architecture:** FROZEN — Kenya Service Ecosystem Research Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution mode:** Continuous autonomous research

---

## 1. Research objective

This wave maps how people in Kenya navigate money and financial services across ordinary life situations.

The unit of analysis remains:

> **Life Situation → Need / Outcome → Journey → Journey Step → Service Interaction → Institution / Role → Legal Authority → Channel → Dependency → Friction → Redress → Evidence**

Finance is not a list of banks, lenders or insurers. It is a cross-cutting infrastructure layer connecting income, payments, saving, borrowing, insurance, pensions, remittances and financial recovery.

Core architecture:

```text
FINANCIAL NEED
 ↓
ACCESS / ONBOARDING
 ↓
ACCOUNT / PRODUCT
 ↓
TRANSACTION
 ↓
RECORD
 ↓
PROBLEM / RISK
 ↓
COMPLAINT / CLAIM
 ↓
REDRESS
```

Cross-cutting dependencies:

```text
IDENTITY
PHONE / DIGITAL ACCESS
INCOME
EMPLOYMENT
BUSINESS
CREDIT HISTORY
COLLATERAL
FAMILY / DEPENDANTS
GEOGRAPHY
```

---

# 2. Institutional architecture

## Central Bank of Kenya

CBK is a core financial-system authority and regulator. The research must distinguish regulator, service provider and customer roles.

## Banks and deposit-taking institutions

Customer journey:

```text
ACCOUNT → DEPOSIT → PAYMENT → WITHDRAWAL → STATEMENT / RECORD
```

## Payment and mobile-money providers

```text
PHONE / ACCOUNT
 ↓
WALLET
 ↓
SEND / RECEIVE
 ↓
PAY
 ↓
CASH-IN / CASH-OUT
 ↓
TRANSACTION RECORD
```

## SACCOs and cooperative financial institutions

```text
MEMBERSHIP
 ↓
SAVINGS
 ↓
SHARES / CONTRIBUTIONS
 ↓
LOAN ELIGIBILITY
 ↓
CREDIT
```

## Insurance Regulatory Authority

Insurance navigation:

```text
RISK → POLICY → PREMIUM → INSURED EVENT → CLAIM → ASSESSMENT → SETTLEMENT / DISPUTE
```

## Pension / retirement institutions

```text
WORK → CONTRIBUTIONS → RECORD → RETIREMENT → BENEFIT
```

## Credit Reference Bureaus

```text
BORROWING → CREDIT RECORD → CREDIT REPORT → LENDER DECISION → DISPUTE / CORRECTION
```

A financial record can therefore itself become a service-navigation object.

---

# 3. Journey F01 — Open a bank account

```text
FINANCIAL NEED
 ↓
CHOOSE PROVIDER
 ↓
IDENTIFICATION / KYC
 ↓
APPLICATION
 ↓
ACCOUNT CREATION
 ↓
ACTIVATION
 ↓
DEPOSIT / USE
```

Dependencies may include identity, contact information and other customer-due-diligence information.

**Research gap:** provider-specific current onboarding requirements require separate primary-source extraction.

---

# 4. Journey F02 — Mobile-money account

```text
PHONE / SIM
 ↓
CUSTOMER REGISTRATION
 ↓
WALLET ACTIVATION
 ↓
CASH-IN
 ↓
SEND / RECEIVE
 ↓
CASH-OUT / PAYMENT
```

Cross-domain dependency:

```text
IDENTITY → MOBILE ACCOUNT → FINANCIAL ACCESS
```

---

# 5. Journey F03 — Receive wages

```text
EMPLOYMENT
 ↓
PAYROLL
 ↓
BANK / MOBILE ACCOUNT
 ↓
PAYMENT
 ↓
ACCESS FUNDS
```

Preserve:

```text
EMPLOYER PAYROLL ≠ FINANCIAL ACCOUNT ≠ ACTUAL ACCESS TO MONEY
```

---

# 6. Journey F04 — Make a payment

```text
PAYMENT NEED
 ↓
SELECT CHANNEL
 ↓
AUTHORISE
 ↓
TRANSACTION
 ↓
CONFIRMATION
 ↓
RECORD
```

Potential channels include bank transfer, card and mobile money.

The channel is a separate ontology object.

---

# 7. Journey F05 — Failed or incorrect payment

```text
TRANSACTION
 ↓
FAILURE / WRONG AMOUNT / WRONG RECIPIENT
 ↓
CUSTOMER REPORT
 ↓
PROVIDER INVESTIGATION
 ↓
REVERSAL / CORRECTION / EXPLANATION
 ↓
ESCALATION WHERE NECESSARY
```

Do not collapse transaction states:

```text
FAILED ≠ PENDING ≠ COMPLETED ≠ REVERSED
```

---

# 8. Journey F06 — Save money

```text
INCOME
 ↓
CHOOSE SAVINGS VEHICLE
 ↓
ACCOUNT / MEMBERSHIP
 ↓
DEPOSIT
 ↓
RECORD
 ↓
WITHDRAWAL / TRANSFER
```

Distinguish bank deposits, mobile-wallet balances, SACCO savings and other regulated savings products.

---

# 9. Journey F07 — Borrow money

```text
FINANCING NEED
 ↓
SELECT PROVIDER
 ↓
APPLICATION
 ↓
IDENTITY / KYC
 ↓
CREDIT ASSESSMENT
 ↓
APPROVAL / REJECTION
 ↓
LOAN DISBURSEMENT
 ↓
REPAYMENT
```

Dependencies may include income, credit history, identity, collateral/guarantees and membership.

---

# 10. Journey F08 — Digital credit

```text
PHONE / DIGITAL CHANNEL
 ↓
LOAN OFFER / APPLICATION
 ↓
ELIGIBILITY
 ↓
CONSENT / AUTHORISATION
 ↓
DISBURSEMENT
 ↓
REPAYMENT
 ↓
CREDIT RECORD
```

**Research gap:** digital-credit products differ by provider, terms and regulatory treatment. Do not create one universal product-specific journey without evidence.

---

# 11. Journey F09 — SACCO loan

```text
SACCO MEMBERSHIP
 ↓
SAVINGS / SHARES
 ↓
LOAN APPLICATION
 ↓
GUARANTOR / SECURITY WHERE REQUIRED
 ↓
APPROVAL
 ↓
DISBURSEMENT
 ↓
REPAYMENT
```

Membership is a prerequisite rather than merely an account.

---

# 12. Journey F10 — Credit record

```text
BORROWING
 ↓
LENDER REPORTING
 ↓
CREDIT REFERENCE RECORD
 ↓
FUTURE LENDER ACCESS
```

Consumer journey:

```text
REQUEST CREDIT REPORT
 ↓
REVIEW
 ↓
IDENTIFY ERROR
 ↓
DISPUTE / CORRECTION
```

---

# 13. Journey F11 — Correct inaccurate credit information

```text
SUSPECTED ERROR
 ↓
OBTAIN RECORD
 ↓
IDENTIFY SOURCE
 ↓
DISPUTE
 ↓
INVESTIGATION
 ↓
CORRECTION / CONFIRMATION
 ↓
UPDATED RECORD
```

Separate the data subject, lender/data source, credit-reference institution, regulator and formal escalation route.

---

# 14. Journey F12 — Insurance purchase

```text
RISK
 ↓
SELECT POLICY
 ↓
DISCLOSURE / APPLICATION
 ↓
UNDERWRITING
 ↓
PREMIUM
 ↓
POLICY
 ↓
COVERAGE
```

Preserve:

```text
POLICY ≠ CLAIM ≠ SETTLEMENT
```

---

# 15. Journey F13 — Insurance claim

```text
INSURED EVENT
 ↓
NOTIFICATION
 ↓
DOCUMENTATION
 ↓
ASSESSMENT
 ↓
COVERAGE DECISION
 ↓
SETTLEMENT / REPUDIATION
 ↓
REVIEW / COMPLAINT
```

Claims must ultimately be mapped by product type.

---

# 16. Journey F14 — Insurance dispute

```text
CLAIM DECISION
 ↓
CUSTOMER REVIEW
 ↓
INSURER COMPLAINT
 ↓
INSURANCE REGULATORY / FORMAL CHANNEL
 ↓
FURTHER LEGAL REMEDY WHERE APPLICABLE
```

The exact route depends on policy and dispute.

---

# 17. Journey F15 — Pension / retirement savings

```text
EMPLOYMENT
 ↓
PENSION / SOCIAL SECURITY CONTRIBUTION
 ↓
ACCOUNT / RECORD
 ↓
EMPLOYMENT CHANGE
 ↓
RETIREMENT
 ↓
BENEFIT CLAIM
```

Distinguish statutory social security, occupational schemes and individual retirement products.

---

# 18. Journey F16 — Remittance

```text
SENDER
 ↓
TRANSFER PROVIDER
 ↓
TRANSFER
 ↓
RECIPIENT
 ↓
ACCESS / CASH-OUT
```

Cross-domain relationship:

```text
MIGRATION + EMPLOYMENT + FINANCE + FAMILY
```

Domestic and international remittances should be separately mapped.

---

# 19. Journey F17 — Financial fraud / unauthorised transaction

```text
UNAUTHORISED EVENT
 ↓
CUSTOMER IDENTIFICATION
 ↓
ACCOUNT / CHANNEL PROTECTION
 ↓
PROVIDER REPORT
 ↓
INVESTIGATION
 ↓
RECOVERY / NON-RECOVERY
 ↓
FURTHER REDRESS
```

Immediate account/channel protection may precede the full complaint process; exact steps depend on the product.

---

# 20. Journey F18 — Account access problem

```text
ACCOUNT
 ↓
LOCKOUT / LOST PHONE / LOST CARD / CREDENTIAL ISSUE
 ↓
IDENTITY VERIFICATION
 ↓
ACCOUNT RECOVERY
 ↓
RESTORED ACCESS
```

Dependency:

```text
IDENTITY + DEVICE + AUTHENTICATION → FINANCIAL ACCESS
```

---

# 21. Journey F19 — Debt difficulty

```text
DEBT
 ↓
REPAYMENT DIFFICULTY
 ↓
CONTACT LENDER
 ↓
RESTRUCTURE / PAYMENT ARRANGEMENT WHERE AVAILABLE
 ↓
DEFAULT RISK
 ↓
COLLECTION / LEGAL PROCESS
```

**Research gap:** restructuring and hardship options differ by lender and product.

---

# 22. Journey F20 — Financial hardship

```text
INCOME SHOCK
 ↓
BILLS / DEBT
 ↓
HOUSING / HEALTH / FOOD PRESSURE
 ↓
BORROWING / SUPPORT
 ↓
RECOVERY OR DEEPENING HARDSHIP
```

This is a cross-domain life situation rather than a financial product.

---

# 23. Journey F21 — Consumer finance complaint

```text
PROBLEM
 ↓
IDENTIFY PROVIDER
 ↓
PROVIDER COMPLAINT
 ↓
INTERNAL REVIEW
 ↓
REGULATORY / STATUTORY CHANNEL WHERE APPLICABLE
 ↓
FORMAL REMEDY
```

The redress path depends on institution and product.

---

# 24. Journey F22 — Close financial account/product

```text
CUSTOMER DECISION
 ↓
CLEAR BALANCE / OBLIGATIONS
 ↓
REQUEST CLOSURE
 ↓
PROVIDER VERIFICATION
 ↓
ACCOUNT CLOSED
 ↓
RECORD
```

For credit:

```text
LOAN → FINAL PAYMENT → ACCOUNT CLOSURE → CREDIT RECORD UPDATE
```

---

# 25. Journey F23 — Recover dormant/unclaimed funds

```text
ACCOUNT / ASSET
 ↓
INACTIVITY / UNCLAIMED STATUS
 ↓
IDENTIFICATION
 ↓
CLAIM
 ↓
VERIFICATION
 ↓
RELEASE / TRANSFER
```

**Research gap:** exact current statutory and institutional procedures require primary-source mapping.

---

# 26. Journey F24 — Financial service after death

```text
DEATH
 ↓
IDENTIFY FINANCIAL ASSETS
 ↓
ESTATE REPRESENTATIVE
 ↓
CLAIM / ACCOUNT PROCESS
 ↓
SUCCESSION
 ↓
TRANSFER / DISTRIBUTION
```

Major cross-domain chain:

```text
DEATH
→ FAMILY
→ SUCCESSION
→ PROPERTY
→ BANKING
→ INSURANCE
→ PENSION
```

---

# 27. Friction hypotheses

These remain hypotheses pending evidence.

- **FR-008-01 Identity dependency:** financial access may depend on accurate identity/customer records.
- **FR-008-02 Channel dependency:** phone, SIM, card or authentication failure can block access.
- **FR-008-03 Product fragmentation:** complaint routes differ by institution and product.
- **FR-008-04 Credit-record lock-in:** inaccurate credit information may affect future access.
- **FR-008-05 Debt cascade:** debt difficulty can spread into housing, health, family and employment.
- **FR-008-06 Claim documentation burden:** insurance claims may require multiple documents and third parties.
- **FR-008-07 Financial-service opacity:** customers may not understand fees, product terms or contractual structures.
- **FR-008-08 Death/estate fragmentation:** assets can be distributed across multiple institutions and products.

---

# 28. Redress architecture

## Banking / payments

```text
CUSTOMER → PROVIDER → INTERNAL COMPLAINT → RELEVANT REGULATORY / FORMAL CHANNEL
```

## Insurance

```text
CUSTOMER → INSURER → INTERNAL COMPLAINT → INSURANCE REGULATORY / FORMAL CHANNEL
```

## Credit data

```text
CONSUMER → DATA SOURCE / CREDIT REFERENCE INSTITUTION → DISPUTE / CORRECTION → RELEVANT REGULATORY / LEGAL REMEDY
```

## SACCO / cooperative finance

```text
MEMBER → SACCO → INTERNAL PROCESS → RELEVANT COOPERATIVE / REGULATORY / FORMAL CHANNEL
```

Jurisdiction must always be established from the product and institution.

---

# 29. Geography

Financial access can vary by:

```text
PERSON LOCATION
 ↓
BRANCH / AGENT NETWORK
 ↓
NETWORK CONNECTIVITY
 ↓
DIGITAL ACCESS
 ↓
TRANSACTION CAPABILITY
```

Future geographic layers should map bank branches, mobile-money agents, SACCO access points, insurance access points, financial-service offices and digital-only services.

---

# 30. Evidence hierarchy

## Primary authority

- Central Bank of Kenya.
- Banking and payment legislation.
- Insurance Regulatory Authority.
- Cooperative/SACCO regulatory sources.
- Retirement/pension authorities.
- Credit-reference regulatory framework.
- Consumer-protection and data-protection law.
- Courts and statutory dispute mechanisms.

## Institutional practice evidence

- account-opening procedures;
- KYC requirements;
- transaction complaint procedures;
- loan terms;
- insurance claim procedures;
- credit-report correction processes;
- account closure procedures;
- dormant/unclaimed-asset procedures.

## Experience evidence still required

- low-income consumers;
- rural users;
- digital-finance users;
- bank customers;
- SACCO members;
- borrowers;
- insurance customers;
- pension contributors;
- people experiencing fraud;
- people in financial hardship;
- families handling finances after death.

---

# 31. Cross-domain dependency map

### Employment
```text
WORK → INCOME → BANK / MOBILE ACCOUNT → FINANCIAL ACCESS
```

### Housing
```text
INCOME → RENT / MORTGAGE → HOUSING
```

### Health
```text
HEALTH EVENT → INSURANCE / PAYMENT → CARE
```

### Education
```text
EDUCATION COST → SAVINGS / CREDIT → ACCESS
```

### Family
```text
HOUSEHOLD → INCOME → DEPENDANTS → FINANCIAL NEED
```

### Migration
```text
OVERSEAS WORK → REMITTANCE → FAMILY / HOUSEHOLD
```

---

# 32. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

This wave confirms:

1. Finance is a cross-cutting infrastructure layer rather than an isolated service sector.
2. Identity is a major financial-access dependency.
3. Digital channels are service-interaction objects.
4. Transaction states must not be collapsed.
5. Credit history is both a record and an access dependency.
6. Insurance is policy → event → claim → decision → redress.
7. Debt can create cascading life-situation effects.
8. Death creates a multi-institution financial-navigation journey.
9. Financial redress depends on provider and product.
10. Geographic access remains important even in a digital financial system.

---

# 33. Master journey inventory

| ID | Life situation / outcome | Journey |
|---|---|---|
| J-F001 | Person needs formal account | Bank account |
| J-F002 | Person needs digital wallet | Mobile money |
| J-F003 | Worker receives income | Wage access |
| J-F004 | Person needs to pay | Payment |
| J-F005 | Payment goes wrong | Payment failure/dispute |
| J-F006 | Person wants to save | Savings |
| J-F007 | Person needs credit | Borrowing |
| J-F008 | Person uses digital credit | Digital credit |
| J-F009 | SACCO member needs credit | SACCO loan |
| J-F010 | Person needs credit history | Credit record |
| J-F011 | Person disputes credit information | Credit correction |
| J-F012 | Person wants risk protection | Insurance purchase |
| J-F013 | Insured event occurs | Insurance claim |
| J-F014 | Insurance decision is disputed | Insurance redress |
| J-F015 | Person builds retirement security | Pension |
| J-F016 | Person sends/receives money across borders | Remittance |
| J-F017 | Person experiences financial fraud | Fraud/unauthorised transaction |
| J-F018 | Person loses account access | Account recovery |
| J-F019 | Person struggles with debt | Debt management |
| J-F020 | Household experiences financial hardship | Financial hardship |
| J-F021 | Person disputes financial service | Consumer finance complaint |
| J-F022 | Person exits financial product | Account/product closure |
| J-F023 | Person claims inaccessible funds | Dormant/unclaimed funds |
| J-F024 | Family handles finances after death | Estate financial access |

---

# 34. Next Task

## Wave 09 — Social Protection, Poverty, Vulnerability & Assistance

Next:

```text
POVERTY / VULNERABILITY
→ REGISTRATION / TARGETING
→ SOCIAL ASSISTANCE
→ CASH TRANSFER
→ OLDER PERSON SUPPORT
→ DISABILITY SUPPORT
→ CHILD / HOUSEHOLD SUPPORT
→ SHOCK RESPONSE
→ FOOD / BASIC-NEEDS SUPPORT
→ REFUGEE / HOST SUPPORT
→ GRIEVANCE / EXCLUSION
→ PAYMENT
→ APPEAL / REDRESS
```

It will connect social protection to identity, health, disability, family, children, employment, finance, disaster response and geography.

**Programme status: CONTINUING — no user input required.**
