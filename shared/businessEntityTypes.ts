/**
 * HAKI Navigator — Business Formation Reference Journey
 * Stable conceptual knowledge about Kenyan business entity types (what each structure is,
 * who it suits, liability/governance implications). This is authored reference content, not
 * volatile procedural data — the actual step-by-step registration procedure (fees, forms,
 * offices) lives in journeyTemplates/journeyNodes, only for the entity types that have real,
 * sourced content today (journeyTemplateSlug !== null below).
 *
 * HAKI is a navigator, not a legal advisor: comparison content is framed as general
 * information ("this pathway may be suitable"), never as a legal recommendation.
 */

export type BusinessEntityTypeKey =
  | "sole-trader"
  | "business-name-partnership"
  | "private-limited-company"
  | "public-limited-company"
  | "company-limited-by-guarantee"
  | "unlimited-company"
  | "llp"
  | "limited-partnership"
  | "foreign-company-branch"
  | "trust";

export interface BusinessEntityType {
  key: BusinessEntityTypeKey;
  label: string;
  summary: string;
  whoItSuits: string[];
  whoItMayNotSuit: string[];
  legalPersonality: string;
  liability: string;
  ownership: string;
  governance: string;
  minimumMembers: string;
  registrationRoute: string;
  majorDocuments: string[];
  ongoingCompliance: string[];
  sourceUrl: string;
  sourceName: string;
  // Only set for entity types with a real, sourced, working journeyTemplate today.
  // Everything else MUST render as "not yet available" with no Start Journey CTA — see plan.
  journeyTemplateSlug: string | null;
}

export const BUSINESS_ENTITY_TYPES: BusinessEntityType[] = [
  {
    key: "sole-trader",
    label: "Business Name (Sole Proprietorship)",
    summary:
      "A single individual trading under a registered business name. The simplest and fastest way to formalize a business in Kenya.",
    whoItSuits: [
      "One person operating alone",
      "Small, low-risk trading or service businesses",
      "Those who want the fastest, cheapest registration route",
    ],
    whoItMayNotSuit: [
      "Anyone wanting to separate personal assets from business risk",
      "Businesses planning to raise outside investment",
      "Multiple co-owners",
    ],
    legalPersonality: "None — the business has no legal identity separate from the owner.",
    liability: "Unlimited — the owner's personal assets are at risk for business debts.",
    ownership: "One individual.",
    governance: "None required; the owner has full and sole control.",
    minimumMembers: "1",
    registrationRoute: "Registration of Business Names Act, via the Business Registration Service (BRS) on eCitizen.",
    majorDocuments: ["National ID", "KRA PIN", "Form BN2 (Business Name Registration Statement)"],
    ongoingCompliance: ["Annual KRA tax filing", "Renew any sector-specific licences"],
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service",
    journeyTemplateSlug: "business-registration-sole-trader",
  },
  {
    key: "business-name-partnership",
    label: "Business Name (Partnership)",
    summary:
      "Two or more people trading together under a registered business name, without forming a company.",
    whoItSuits: [
      "A small group of co-owners who know and trust each other",
      "Businesses that don't need a separate legal identity",
    ],
    whoItMayNotSuit: [
      "Partners who want limited liability protection",
      "Businesses planning to bring in outside investors",
    ],
    legalPersonality: "None — the business has no legal identity separate from the partners.",
    liability: "Unlimited and joint — each partner is personally liable for the business's debts, including those incurred by other partners.",
    ownership: "2 or more individuals, governed by a partnership agreement.",
    governance: "By agreement among the partners; no statutory board structure.",
    minimumMembers: "2",
    registrationRoute: "Registration of Business Names Act, via the Business Registration Service (BRS) on eCitizen.",
    majorDocuments: ["National IDs of all partners", "KRA PINs", "Form BN2", "Partnership agreement (recommended, not mandatory)"],
    ongoingCompliance: ["Annual KRA tax filing for the partnership and each partner", "Renew any sector-specific licences"],
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service",
    journeyTemplateSlug: null,
  },
  {
    key: "private-limited-company",
    label: "Private Limited Company",
    summary:
      "A company with its own legal identity, owned by one or more shareholders, with liability limited to what each shareholder invested.",
    whoItSuits: [
      "Founders who want to separate personal assets from business risk",
      "Businesses planning to grow, hire, or raise investment",
      "Single founders or small groups of co-founders",
    ],
    whoItMayNotSuit: [
      "Very small, low-risk businesses where the compliance overhead outweighs the benefit",
    ],
    legalPersonality: "Separate legal entity — the company can own property, sue, and be sued in its own name.",
    liability: "Limited — shareholders are only liable up to the amount unpaid on their shares.",
    ownership: "1 to 50 shareholders.",
    governance: "At least one director; company secretary required once share capital exceeds statutory threshold.",
    minimumMembers: "1",
    registrationRoute: "Companies Act 2015, via the Business Registration Service (BRS) on eCitizen.",
    majorDocuments: [
      "Director(s) National ID / Passport",
      "KRA PIN(s)",
      "Form CR1 (Application for Incorporation)",
      "Form CR2 (Notice of Registered Office Address)",
      "Form CR8 (Notice of Directors' Residential Address)",
      "Memorandum and Articles of Association",
    ],
    ongoingCompliance: ["Annual returns to the Registrar of Companies", "Annual KRA tax filing", "Statutory books and registers"],
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service / Registrar of Companies",
    journeyTemplateSlug: "business-registration-ke",
  },
  {
    key: "public-limited-company",
    label: "Public Limited Company",
    summary:
      "A company that can offer its shares to the general public, typically used by larger businesses seeking public investment or a stock exchange listing.",
    whoItSuits: [
      "Larger businesses seeking capital from the public",
      "Companies planning to list on the Nairobi Securities Exchange",
    ],
    whoItMayNotSuit: [
      "Small or early-stage businesses — the compliance and disclosure burden is substantial",
    ],
    legalPersonality: "Separate legal entity.",
    liability: "Limited — shareholders are only liable up to the amount unpaid on their shares.",
    ownership: "Minimum 7 shareholders under the Companies Act 2015, no maximum.",
    governance: "Board of directors, a qualified company secretary, and enhanced statutory disclosure obligations.",
    minimumMembers: "7",
    registrationRoute: "Companies Act 2015, via the Business Registration Service (BRS) on eCitizen.",
    majorDocuments: ["Directors' and shareholders' identification", "Memorandum and Articles of Association", "Prospectus (if offering shares publicly)"],
    ongoingCompliance: ["Annual returns", "Audited financial statements", "Capital Markets Authority obligations if listed"],
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service / Registrar of Companies",
    journeyTemplateSlug: null,
  },
  {
    key: "company-limited-by-guarantee",
    label: "Company Limited by Guarantee",
    summary:
      "A company with no share capital, typically used for non-profit, charitable, or membership organizations. Members guarantee a nominal amount rather than holding shares.",
    whoItSuits: [
      "Non-profits, NGOs, foundations, and membership associations",
      "Organizations that will not distribute profit to members",
    ],
    whoItMayNotSuit: [
      "Businesses intending to trade for profit and distribute returns to owners",
    ],
    legalPersonality: "Separate legal entity.",
    liability: "Limited — each member's liability is capped at the guaranteed amount stated in the constitution.",
    ownership: "Members (not shareholders) — no share capital.",
    governance: "Board of directors/trustees per the company's constitution.",
    minimumMembers: "1",
    registrationRoute: "Companies Act 2015, via the Business Registration Service (BRS) on eCitizen.",
    majorDocuments: ["Members' identification", "Memorandum and Articles of Association (guarantee form)", "Constitution/objects clause"],
    ongoingCompliance: ["Annual returns to the Registrar of Companies", "NGO Coordination Board registration if operating as an NGO"],
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service / Registrar of Companies",
    journeyTemplateSlug: null,
  },
  {
    key: "unlimited-company",
    label: "Unlimited Company",
    summary:
      "A registered company with a separate legal identity, but where members' liability is not capped — a rarely used structure in Kenya.",
    whoItSuits: [
      "Specific, uncommon situations where members deliberately accept unlimited liability, e.g. for regulatory or historical reasons",
    ],
    whoItMayNotSuit: [
      "Almost all ordinary businesses — the liability protection of a private limited company is available at similar cost",
    ],
    legalPersonality: "Separate legal entity.",
    liability: "Unlimited — members remain personally liable for the company's debts.",
    ownership: "1 or more members.",
    governance: "Similar to a limited company, per the Companies Act 2015.",
    minimumMembers: "1",
    registrationRoute: "Companies Act 2015, via the Business Registration Service (BRS) on eCitizen.",
    majorDocuments: ["Memorandum and Articles of Association (unlimited form)", "Directors' identification"],
    ongoingCompliance: ["Annual returns to the Registrar of Companies"],
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service / Registrar of Companies",
    journeyTemplateSlug: null,
  },
  {
    key: "llp",
    label: "Limited Liability Partnership (LLP)",
    summary:
      "A partnership with its own legal identity, combining partnership flexibility with limited liability for its partners.",
    whoItSuits: [
      "Professional practices (e.g. law, audit, consulting firms) with multiple partners",
      "Groups who want partnership flexibility without unlimited personal liability",
    ],
    whoItMayNotSuit: [
      "Solo founders (an LLP needs at least 2 partners)",
    ],
    legalPersonality: "Separate legal entity, distinct from its partners.",
    liability: "Limited — a partner is not personally liable for another partner's misconduct or the LLP's debts beyond their agreed contribution.",
    ownership: "2 or more partners.",
    governance: "By an LLP agreement among the partners; at least one designated partner responsible for statutory compliance.",
    minimumMembers: "2",
    registrationRoute: "Limited Liability Partnerships Act, 2011, via the Business Registration Service (BRS) on eCitizen.",
    majorDocuments: ["Partners' National ID / Passport", "KRA PINs", "LLP Statement of Particulars", "LLP Agreement"],
    ongoingCompliance: ["Annual statement to the Registrar", "Annual KRA tax filing"],
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service",
    journeyTemplateSlug: null,
  },
  {
    key: "limited-partnership",
    label: "Limited Partnership",
    summary:
      "A partnership with at least one general partner (unlimited liability, manages the business) and at least one limited partner (liability capped at their contribution, no management role).",
    whoItSuits: [
      "Situations with active managing partners and passive investing partners",
    ],
    whoItMayNotSuit: [
      "Limited partners who want an active management role — doing so can forfeit their limited-liability status",
    ],
    legalPersonality: "Registered but not a fully separate legal entity in the same way as a company.",
    liability: "Mixed — general partner(s) unlimited, limited partner(s) capped at their contribution.",
    ownership: "At least one general partner and at least one limited partner.",
    governance: "General partner(s) manage the business; limited partners are passive investors.",
    minimumMembers: "2",
    registrationRoute: "Partnership Act, via the Business Registration Service (BRS) on eCitizen.",
    majorDocuments: ["Partners' identification", "Certificate of registration application", "Partnership deed"],
    ongoingCompliance: ["Annual KRA tax filing for the partnership and each partner"],
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service",
    journeyTemplateSlug: null,
  },
  {
    key: "foreign-company-branch",
    label: "Foreign Company (Branch Registration)",
    summary:
      "A branch or place of business in Kenya established by a company incorporated outside Kenya, rather than a new, separate Kenyan company.",
    whoItSuits: [
      "Foreign companies wanting to establish a physical presence or place of business in Kenya",
    ],
    whoItMayNotSuit: [
      "Foreign investors who prefer to incorporate a new, independent Kenyan subsidiary instead",
    ],
    legalPersonality: "The branch is not a separate legal entity — it is an extension of the foreign parent company.",
    liability: "The foreign parent company bears liability for the branch's obligations.",
    ownership: "Wholly owned by the foreign parent company.",
    governance: "Local authorised representative required for service of documents in Kenya.",
    minimumMembers: "N/A (extension of an existing foreign company)",
    registrationRoute: "Companies Act 2015 (foreign company provisions), via the Business Registration Service (BRS) on eCitizen.",
    majorDocuments: [
      "Certified copy of the foreign company's certificate of incorporation",
      "Certified copy of its charter/statute/Memorandum & Articles",
      "Particulars of directors and local authorised representative",
    ],
    ongoingCompliance: ["Annual returns", "Filing of the parent company's financial statements"],
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service / Registrar of Companies",
    journeyTemplateSlug: null,
  },
  {
    key: "trust",
    label: "Trust",
    summary:
      "A legal arrangement where trustees hold and manage property or assets for the benefit of beneficiaries, or for a charitable/other purpose — commonly used for foundations, land holding, or estate planning rather than day-to-day trading.",
    whoItSuits: [
      "Charitable, religious, or estate-planning purposes",
      "Holding land or assets for beneficiaries over the long term",
    ],
    whoItMayNotSuit: [
      "Ordinary commercial trading businesses",
    ],
    legalPersonality: "A registered trust can obtain a body corporate status (perpetual succession) under the Trustees Act.",
    liability: "Trustees generally act within the trust's assets, subject to the trust deed and the law.",
    ownership: "No shareholders — governed by a trust deed for the benefit of named beneficiaries or a stated purpose.",
    governance: "Trustee(s) appointed under the trust deed.",
    minimumMembers: "At least 1 trustee (commonly more)",
    registrationRoute: "Trustees (Perpetual Succession) Act, via the Registrar of Documents / Business Registration Service.",
    majorDocuments: ["Trust deed", "Trustees' identification", "Application for incorporation of trustees"],
    ongoingCompliance: ["Compliance with the trust deed's reporting obligations", "Public Benefit Organizations Act registration if operating as a charity"],
    sourceUrl: "https://brs.go.ke",
    sourceName: "Business Registration Service",
    journeyTemplateSlug: null,
  },
];

export function getBusinessEntityType(key: BusinessEntityTypeKey): BusinessEntityType | undefined {
  return BUSINESS_ENTITY_TYPES.find((e) => e.key === key);
}
