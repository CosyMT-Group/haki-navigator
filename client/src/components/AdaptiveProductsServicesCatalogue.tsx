import React, { useState, useMemo, useEffect } from "react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  X,
  Filter,
  Compass,
  FileText,
  Building2,
  Clock,
  DollarSign,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  MapPin,
  Truck,
  Phone,
  MessageSquare,
  Sparkles,
  Layers,
  Award,
  BookOpen,
  ArrowRight,
  Info,
  Tag,
  Share2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export interface IntelligentOffering {
  id: string | number;
  type: "product" | "service";
  name: string;
  category: string;
  subcategory?: string;
  description: string;
  fullDescription?: string;
  availability: "Online" | "In Person" | "In Stock" | "Appointment Required" | "Both";
  estimatedCost: string;
  completionTime: string;
  requirements: string[];
  requiredDocuments: string[];
  deliveryChannels: string[];
  availableLocations: string;
  contactPoint: string;
  verifiedStatus: boolean;
  lastUpdated: string;
  // Human Journey Links
  humanJourneys: {
    title: string;
    description: string;
    slug: string;
    flow: string[];
  }[];
  // Knowledge Graph Links
  relatedKnowledge: {
    relatedProductsOrServices?: string[];
    relatedDocuments?: string[];
    relatedNotices?: string[];
    relatedOrganizations?: string[];
    relatedLawsAndStandards?: string[];
  };
  eligibility?: string;
  feesAndPayment?: string;
  faqs?: { question: string; answer: string }[];
}

interface AdaptiveProductsServicesCatalogueProps {
  profile: any;
  offerings?: any[];
  onTabTitleDetermined?: (title: string) => void;
  onAskHaki?: (query: string) => void;
}

export function AdaptiveProductsServicesCatalogue({
  profile,
  offerings = [],
  onTabTitleDetermined,
  onAskHaki
}: AdaptiveProductsServicesCatalogueProps) {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<"all" | "product" | "service">("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedChannel, setSelectedChannel] = useState<string>("all");
  const [expandedOfferingId, setExpandedOfferingId] = useState<string | number | null>(null);

  // 1. DYNAMICALLY DETECT ORGANIZATION OFFERING ADAPTIVE TYPE
  const orgName = profile?.name || "Organization";
  const orgIndustry = (profile?.industry || "").toLowerCase();
  const orgCategory = (profile?.category || "").toLowerCase();

  // Combine DB offerings with seed or fallback profile arrays
  const synthesizedOfferings = useMemo<IntelligentOffering[]>(() => {
    // If we have database offerings, map them
    if (offerings && offerings.length > 0) {
      return offerings.map((off, idx) => {
        const isProduct = off.offeringType === "product" || off.offeringName?.toLowerCase().includes("cement") || off.offeringName?.toLowerCase().includes("paint");
        return {
          id: off.id || idx + 1,
          type: isProduct ? "product" : "service",
          name: off.offeringName || off.name || "Official Offering",
          category: off.category || (isProduct ? "Building Materials" : "Customer Services"),
          description: off.description || `Official offering provided by ${orgName}.`,
          fullDescription: off.fullDescription || off.description || `Detailed specification for ${off.offeringName} by ${orgName}.`,
          availability: off.availability || "Both",
          estimatedCost: off.estimatedCost || "Contact for Quote",
          completionTime: off.completionTime || "Same Day / Instant",
          requirements: off.requirements ? (Array.isArray(off.requirements) ? off.requirements : [off.requirements]) : ["Standard Registration / Request"],
          requiredDocuments: off.requiredDocuments || ["National ID / Business PIN"],
          deliveryChannels: off.deliveryChannels || ["Online Portal", "Official Depots / Branches"],
          availableLocations: off.availableLocations || "Nationwide Depots & Branches",
          contactPoint: off.contactPoint || profile?.contactPhone || "Customer Desk",
          verifiedStatus: true,
          lastUpdated: "2026-08-01",
          humanJourneys: [
            {
              title: "Build a House",
              description: "Complete structural guidance from foundation to paint finishing",
              slug: "build-house",
              flow: ["Planning", "Material Selection", "Construction", "Inspection"]
            },
            {
              title: "Renovate a Home",
              description: "Refresh interior walls and fix structural dampness",
              slug: "renovate-home",
              flow: ["Surface Prep", "Primer Coat", "Finish Coating"]
            }
          ],
          relatedKnowledge: {
            relatedDocuments: ["Technical Specifications PDF", "KEBS Quality Certificate"],
            relatedOrganizations: ["KEBS (Kenya Bureau of Standards)", "NCA (National Construction Authority)"],
            relatedLawsAndStandards: ["KS 02-1262 Cement Standard", "KS 06-218 Paint Standard"]
          }
        };
      });
    }

    // Default Bank / Financial Services Catalogue for Commercial Banks (Equity, KCB, etc.)
    const isBank = orgIndustry.includes("bank") || orgIndustry.includes("finance") || orgName.toLowerCase().includes("equity") || orgName.toLowerCase().includes("kcb");
    const isTelecom = orgIndustry.includes("telecom") || orgName.toLowerCase().includes("safaricom");

    if (isBank) {
      return [
        {
          id: "bank-serv-01",
          type: "service",
          name: "Business Current Account & Cash Management",
          category: "Retail & Corporate Banking",
          subcategory: "Business Accounts",
          description: "Full-feature business transactional accounts with multi-currency support, online banking, and automated reconciliation.",
          fullDescription: "Designed for SMEs, corporates, and institutions. Includes dedicated relationship management, zero monthly ledger fee options, and real-time transaction alerts.",
          availability: "Both",
          estimatedCost: "KES 0 minimum operating balance options",
          completionTime: "Same-Day Account Opening",
          requirements: ["Certificate of Incorporation / Registration", "Business KRA PIN", "Director IDs and KRA PINs"],
          requiredDocuments: ["CR12 Form", "Board Resolution"],
          deliveryChannels: ["iBank Portal", "Mobile App", "Branch Counter"],
          availableLocations: "All Branch Networks Nationwide",
          contactPoint: profile?.contactPhone || "+254 763 063 000",
          verifiedStatus: true,
          lastUpdated: "2026-08-01",
          humanJourneys: [
            {
              title: "Open Business Bank Account",
              description: "Corporate onboarding and account activation",
              slug: "open-bank-account",
              flow: ["Document Submission", "Compliance Verification", "Account Activation", "Token Issuance"]
            }
          ],
          relatedKnowledge: {
            relatedDocuments: ["Central Bank of Kenya Account Guidelines", "KBA Tariff Guide"],
            relatedOrganizations: ["Central Bank of Kenya (CBK)", "Kenya Bankers Association (KBA)"]
          }
        },
        {
          id: "bank-serv-02",
          type: "service",
          name: "SME Working Capital & Asset Financing Loans",
          category: "Credit & Financing",
          subcategory: "Business Loans",
          description: "Flexible working capital financing, asset loans, and LPO financing to scale your enterprise operations.",
          fullDescription: "Competitive interest rates tied to CBK benchmark rates with repayment tenure up to 60 months for asset acquisition and inventory expansion.",
          availability: "In Person",
          estimatedCost: "Competitive commercial interest rates",
          completionTime: "Approval within 48 Hours",
          requirements: ["6 months bank statements", "Audited financial accounts or business records"],
          requiredDocuments: ["Business Plan", "Collateral Documentation"],
          deliveryChannels: ["Branch Credit Desk", "Digital Loan Portal"],
          availableLocations: "All Regional Branches",
          contactPoint: profile?.contactPhone || "+254 763 063 000",
          verifiedStatus: true,
          lastUpdated: "2026-08-01",
          humanJourneys: [
            {
              title: "Secure Business Loan",
              description: "Working capital application and appraisal",
              slug: "secure-business-loan",
              flow: ["Loan Application", "Credit Appraisal", "Collateral Valuation", "Disbursement"]
            }
          ],
          relatedKnowledge: {
            relatedDocuments: ["Credit Reference Bureau Guidelines", "SME Financing Booklet"],
            relatedOrganizations: ["Central Bank of Kenya", "Credit Reference Bureaus"]
          }
        },
        {
          id: "bank-serv-03",
          type: "service",
          name: "Trade Finance (Letters of Credit & Guarantees)",
          category: "Corporate Trade",
          subcategory: "Trade Services",
          description: "Mitigate cross-border and local trade risk with documentary collections, letters of credit, and performance guarantees.",
          fullDescription: "Facilitate secure trade transactions with global counterparties and local government procurement agencies backed by bank guarantees.",
          availability: "In Person",
          estimatedCost: "Standard commission tariffs",
          completionTime: "24-48 Hours Issuance",
          requirements: ["Trade contract / LPO", "Counterparty verification"],
          requiredDocuments: ["Proforma Invoice", "Shipping Documentation"],
          deliveryChannels: ["Trade Finance Hub, Nairobi HQ"],
          availableLocations: "HQ & Regional Trade Centres",
          contactPoint: profile?.contactPhone || "+254 763 063 000",
          verifiedStatus: true,
          lastUpdated: "2026-08-01",
          humanJourneys: [
            {
              title: "Issue Letter of Credit",
              description: "Secure trade finance guarantee",
              slug: "trade-finance",
              flow: ["Contract Review", "Credit Line Check", "LC Issuance", "Settlement"]
            }
          ],
          relatedKnowledge: {
            relatedDocuments: ["Uniform Customs and Practice for Documentary Credits (UCP 600)"],
            relatedOrganizations: ["International Chamber of Commerce", "Kenya National Chamber of Commerce"]
          }
        }
      ];
    }

    if (isTelecom) {
      return [
        {
          id: "tel-serv-01",
          type: "service",
          name: "M-PESA Business Till & Paybill Integration",
          category: "Mobile Payments & Fintech",
          subcategory: "Merchant Services",
          description: "Accept instant customer mobile payments with automated reconciliation and instant bank settlement.",
          fullDescription: "Empower your business with Lipa Na M-Pesa Buy Goods and Paybill services. Features API integration for automated website and POS checkouts.",
          availability: "Online",
          estimatedCost: "Standard Safaricom tariff rates",
          completionTime: "Same-Day Activation",
          requirements: ["Business Registration Certificate", "Director KRA PIN"],
          requiredDocuments: ["Merchant Application Form"],
          deliveryChannels: ["Online Merchant Portal", "Safaricom Shops"],
          availableLocations: "Nationwide",
          contactPoint: "100 / +254 722 000 000",
          verifiedStatus: true,
          lastUpdated: "2026-08-01",
          humanJourneys: [
            {
              title: "Set Up M-Pesa Merchant",
              description: "Integrate mobile payments into business",
              slug: "mpesa-merchant",
              flow: ["Application", "KYC Verification", "Till Provisioning", "Go-Live"]
            }
          ],
          relatedKnowledge: {
            relatedDocuments: ["M-PESA API Documentation", "Central Bank PSP Rules"],
            relatedOrganizations: ["Central Bank of Kenya", "Communications Authority"]
          }
        }
      ];
    }

    if (orgName.toLowerCase().includes("muthokonjo") || orgName.toLowerCase().includes("safbuild") || orgIndustry.includes("construction") || orgIndustry.includes("building")) {
      return [
        {
          id: "muth-01",
          type: "product",
          name: "Muthokonjo 32.5R Pozzolana & 42.5N Structural Cement (50kg)",
          category: "Cement & Masonry",
          subcategory: "Portland Pozzolana Cement",
          description: "High-grade 32.5R and 42.5N Pozzolana Cement engineered for residential building foundations, masonry mortar, multi-storey structures, and heavy civil engineering works.",
          fullDescription: "Muthokonjo Cement is manufactured to KS EAS 18-1:2001 European & East African standards. Features rapid early strength development, reduced heat of hydration preventing slab shrinkage cracks, and superior sulphate resistance for coastal and saline soil environments.",
          availability: "In Stock",
          estimatedCost: "KSh 680 / 50kg bag (Tiered wholesale discounts for >100 bags)",
          completionTime: "Instant Pickup / Same-Day Fleet Transport",
          requirements: ["No special permit required for retail", "KRA PIN for corporate invoice"],
          requiredDocuments: ["KEBS Certificate of Conformance", "Material Safety Data Sheet (MSDS)"],
          deliveryChannels: ["Factory Direct Dispatch", "Depot Pickup", "Authorized Hardware Dealers"],
          availableLocations: "15+ Official Depots & 500+ Authorized Dealers Nationwide",
          contactPoint: "0722 123 456 / sales@muthokonjo.co.ke",
          verifiedStatus: true,
          lastUpdated: "2026-08-01",
          humanJourneys: [
            {
              title: "Build a House",
              description: "Foundation concrete mixing, slab laying, masonry walling",
              slug: "build-house",
              flow: ["Foundation Excavation", "Concrete Base Pour", "Block Masonry", "Slab Concreting"]
            },
            {
              title: "Buy Building Materials",
              description: "Bulk cement purchasing and factory truck dispatch",
              slug: "buy-materials",
              flow: ["BOQ Estimate", "Depot Selection", "Payment", "Site Delivery"]
            }
          ],
          relatedKnowledge: {
            relatedProductsOrServices: ["Muthokonjo Structural Waterproofing Additive", "Wall Putty & Skim Coat"],
            relatedDocuments: ["Muthokonjo Cement Technical Spec Sheet PDF", "KEBS Diamond Mark Certificate"],
            relatedOrganizations: ["KEBS (Kenya Bureau of Standards)", "NCA (National Construction Authority)", "KAM"],
            relatedLawsAndStandards: ["KS EAS 18-1:2001 Cement Standard", "National Building Code of Kenya 2024"]
          },
          eligibility: "Open to individual home builders, registered contractors, hardware stores, and civil engineering firms.",
          feesAndPayment: "Accepts M-Pesa Paybill 522522, Bank RTGS, Visa/Mastercard, Company Cheques.",
          faqs: [
            { question: "What is the difference between 32.5R and 42.5N cement?", answer: "32.5R is ideal for general masonry, plastering, bricklaying, and floor screeding. 42.5N is high-strength structural cement designed for columns, beams, suspended slabs, and heavy load-bearing structures." },
            { question: "Can I request direct factory site transport?", answer: "Yes, orders exceeding 200 bags qualify for free direct factory truck dispatch within a 50km radius of Nairobi, Mombasa, and Kisumu depots." }
          ]
        },
        {
          id: "muth-02",
          type: "product",
          name: "Muthokonjo Silk Vinyl Premium Emulsion Paint",
          category: "Paints & Finishes",
          subcategory: "Interior Paints",
          description: "Washable interior silk emulsion with smooth satin sheen finish, high opacity, and anti-fungal protection.",
          fullDescription: "Formulated with pure acrylic binders, Muthokonjo Silk Vinyl delivers a luxurious, soft-sheen finish that can withstand over 5,000 scrub cycles without color fading. Odorless, non-toxic, low-VOC formula safe for residential homes, hospitals, and schools.",
          availability: "In Stock",
          estimatedCost: "KSh 3,200 / 20L Bucket • KSh 950 / 4L Can",
          completionTime: "Computerised Tinting in 5 - 10 minutes",
          requirements: ["Select color code from Muthokonjo Color Palette"],
          requiredDocuments: ["Muthokonjo Color Swatch Guide", "Paint Application Guide"],
          deliveryChannels: ["Depot Pickup", "Express Delivery", "Hardware Dealers"],
          availableLocations: "All 15 Regional Depots & Partner Showrooms",
          contactPoint: "0722 123 456 / paint@muthokonjo.co.ke",
          verifiedStatus: true,
          lastUpdated: "2026-08-01",
          humanJourneys: [
            {
              title: "Renovate a Home",
              description: "Interior wall prep, priming, and silk emulsion finishing",
              slug: "renovate-home",
              flow: ["Surface Sanding", "Undercoat Application", "First Silk Coat", "Final Finish"]
            },
            {
              title: "Build a House",
              description: "Interior decor and aesthetic wall finishing stage",
              slug: "build-house",
              flow: ["Wall Skimming", "Primer", "Color Application"]
            }
          ],
          relatedKnowledge: {
            relatedProductsOrServices: ["Muthokonjo Wall Putty & Skim Coat", "Acrylic Wall Primer"],
            relatedDocuments: ["Silk Vinyl Safety Data Sheet (SDS)", "Color Spectrum Booklet 2026"],
            relatedOrganizations: ["KEBS", "Kenya Green Building Society"],
            relatedLawsAndStandards: ["KS 06-218 Paint Standard", "ISO 14001 Environmental Standard"]
          },
          eligibility: "Available to all homeowners, interior designers, painters, and facility managers.",
          feesAndPayment: "M-Pesa, Credit Card, Bank Transfer.",
          faqs: [
            { question: "How many square meters does a 20L bucket cover?", answer: "One 20L bucket covers approximately 140 to 160 sq. meters for a single coat depending on surface porosity." }
          ]
        },
        {
          id: "muth-03",
          type: "product",
          name: "Muthokonjo Weather Guard Exterior Emulsion Paint",
          category: "Paints & Finishes",
          subcategory: "Exterior Coatings",
          description: "Heavy-duty acrylic exterior paint with extreme UV resistance, anti-algae protection, and 10-year durability guarantee.",
          fullDescription: "Muthokonjo Weather Guard is speziell formulated for tropical climate extremes. Contains cross-linking elastomeric polymers that bridge hairline masonry cracks while providing complete rain shielding and resistance to harsh equatorial sunlight.",
          availability: "In Stock",
          estimatedCost: "KSh 4,500 / 20L Bucket • KSh 1,350 / 4L Can",
          completionTime: "Tinted & Dispatched in 10 - 15 minutes",
          requirements: ["Exterior color selection"],
          requiredDocuments: ["Weather Guard Spec Sheet", "Warranty Certificate"],
          deliveryChannels: ["Depot Pickup", "Direct Truck Dispatch"],
          availableLocations: "Nationwide Depots & Stores",
          contactPoint: "0722 123 456",
          verifiedStatus: true,
          lastUpdated: "2026-08-01",
          humanJourneys: [
            {
              title: "Build a House",
              description: "Exterior facade painting and weatherproofing",
              slug: "build-house",
              flow: ["Plaster Curing", "Exterior Sealer", "Weather Guard Application"]
            }
          ],
          relatedKnowledge: {
            relatedProductsOrServices: ["Muthokonjo Liquid Proof Shield", "Textured Wall Finishes"],
            relatedDocuments: ["Weather Guard Technical Datasheet PDF"],
            relatedOrganizations: ["KEBS", "NCA"],
            relatedLawsAndStandards: ["KS 06-218 Standard"]
          }
        },
        {
          id: "muth-04",
          type: "product",
          name: "Muthokonjo Structural Waterproofing Additives & Liquid Shield",
          category: "Waterproofing & Chemicals",
          subcategory: "Construction Chemicals",
          description: "Advanced chemical waterproofing agent for concrete slabs, basements, swimming pools, water tanks, and wet walls.",
          fullDescription: "Muthokonjo Waterproofing Liquid Bond is mixed directly into concrete or mortar during batching. Hydrophobic active crystals fill capillaries within the concrete matrix, permanently blocking water passage under hydrostatic pressure up to 12 bar.",
          availability: "In Stock",
          estimatedCost: "KSh 2,800 / 5L Container • KSh 9,500 / 20L Drum",
          completionTime: "Immediate Store Pickup / Same Day Delivery",
          requirements: ["Dosage guide: 1L per 50kg bag of cement"],
          requiredDocuments: ["Waterproofing Mix Ratio Guide PDF"],
          deliveryChannels: ["In Branch", "Delivery Fleet"],
          availableLocations: "All Depots",
          contactPoint: "0722 123 456",
          verifiedStatus: true,
          lastUpdated: "2026-08-01",
          humanJourneys: [
            {
              title: "Waterproof Your Property",
              description: "Dampness prevention and structural water sealing",
              slug: "waterproof-property",
              flow: ["Inspection", "Mortar Batch Mixing", "Slurry Coat Application", "Curing"]
            }
          ],
          relatedKnowledge: {
            relatedProductsOrServices: ["Muthokonjo Cement 50kg", "Tile Adhesive & Grout"],
            relatedDocuments: ["Waterproofing Technical Guide"],
            relatedOrganizations: ["KEBS", "Water Resources Authority"]
          }
        },
        {
          id: "muth-05",
          type: "service",
          name: "Computerised Paint Color Bar Tinting & Custom Matching",
          category: "Technical Services",
          subcategory: "Color Technology",
          description: "Precision computerised color tinting from over 2,500 Pantone, RAL, and custom physical sample swatches.",
          fullDescription: "Bring any physical paint sample, fabric swatch, or tile fragment to any Muthokonjo Tinting Station. Our optical spectrophotometers analyze the light spectrum and generate exact digital tinting formulations in under 5 minutes.",
          availability: "In Person",
          estimatedCost: "FREE Service with purchase of base paint",
          completionTime: "5 - 15 minutes per bucket",
          requirements: ["Bring sample swatch or specify RGB / Pantone code"],
          requiredDocuments: ["Color Recipe Card (issued post-matching)"],
          deliveryChannels: ["On-Site Tinting Bar at all 15 Depots"],
          availableLocations: "All 15 Official Depots Nationwide",
          contactPoint: "0722 123 456",
          verifiedStatus: true,
          lastUpdated: "2026-08-01",
          humanJourneys: [
            {
              title: "Renovate a Home",
              description: "Selecting and matching custom interior colors",
              slug: "renovate-home",
              flow: ["Bring Swatch", "Spectrophotometer Scan", "Base Tinting", "Sample Test"]
            }
          ],
          relatedKnowledge: {
            relatedProductsOrServices: ["Muthokonjo Silk Vinyl Paint", "Weather Guard Exterior"],
            relatedDocuments: ["Muthokonjo Color Guarantee Terms"],
            relatedOrganizations: ["Muthokonjo R&D Color Lab"]
          }
        },
        {
          id: "muth-06",
          type: "service",
          name: "On-Site Architectural & Structural Technical Consultations",
          category: "Technical Services",
          subcategory: "Advisory & Engineering",
          description: "Free site visits by qualified chemical engineers and paint specialists to diagnose dampness, wall cracks, and coating failures.",
          fullDescription: "Muthokonjo technical advisors conduct moisture meter testing, plaster bond strength testing, and surface analysis for residential housing estates, commercial skyscrapers, and industrial factories.",
          availability: "Appointment Required",
          estimatedCost: "Complimentary for projects > KSh 100,000",
          completionTime: "Site Visit within 24 Hours of Booking",
          requirements: ["Book appointment via Ask HAKI or Phone"],
          requiredDocuments: ["Site Inspection Audit Report"],
          deliveryChannels: ["Physical Field Visit"],
          availableLocations: "Nairobi, Kiambu, Machakos, Nakuru, Mombasa, Kisumu",
          contactPoint: "0722 123 456 / technical@muthokonjo.co.ke",
          verifiedStatus: true,
          lastUpdated: "2026-08-01",
          humanJourneys: [
            {
              title: "Build a House",
              description: "Engineering audit of building materials and surface readiness",
              slug: "build-house",
              flow: ["Request Visit", "On-Site Inspection", "Moisture Test", "Specification Report"]
            },
            {
              title: "Waterproof Your Property",
              description: "Expert leak diagnosis for concrete roofs and basements",
              slug: "waterproof-property",
              flow: ["Leak Survey", "Product Specs", "Contractor Training"]
            }
          ],
          relatedKnowledge: {
            relatedProductsOrServices: ["Muthokonjo Waterproofing Liquid", "Structural Cement"],
            relatedDocuments: ["Field Audit Inspection Template PDF"],
            relatedOrganizations: ["Engineers Board of Kenya (EBK)", "NCA"]
          }
        }
      ];
    }

    // Default Civic / Platform Service Catalogue (for Haki Navigator / Govt / NGO)
    return [
      {
        id: "civ-01",
        type: "service",
        name: "Step-by-Step Institutional Journey Navigation",
        category: "Civic & Legal Services",
        description: "Interactive digital guidance through complex government, legal, business registration, and land tribunal procedures.",
        fullDescription: "Haki Navigator turns multi-agency statutory processes into step-by-step verified action guides. Complete with required documents, office locations, statutory fee breakdown, and online submission triggers.",
        availability: "Online",
        estimatedCost: "Free Public Service",
        completionTime: "Instant Digital Access",
        requirements: ["Internet connection or Offline Knowledge Pack"],
        requiredDocuments: ["None required to view navigation"],
        deliveryChannels: ["Web App", "Mobile PWA", "USSD Gateway"],
        availableLocations: "Nationwide Across All 47 Counties",
        contactPoint: "hakinavigator@gmail.com",
        verifiedStatus: true,
        lastUpdated: "2026-08-01",
        humanJourneys: [
          {
            title: "Access Legal Aid",
            description: "Connect with pro-bono advocates and legal aid centers",
            slug: "access-legal-aid",
            flow: ["Incident Assessment", "Rights Verification", "Legal Aid Center Selection", "Advocate Matching"]
          }
        ],
        relatedKnowledge: {
          relatedDocuments: ["Constitution of Kenya 2010", "Legal Aid Act 2016"],
          relatedOrganizations: ["National Legal Aid Service (NLAS)", "Law Society of Kenya (LSK)"],
          relatedLawsAndStandards: ["Article 48 - Access to Justice", "Fair Administrative Action Act"]
        }
      }
    ];
  }, [offerings, orgName, orgIndustry, profile]);

  // 2. COMPUTE ADAPTIVE TITLE & TAB LABEL
  const hasProducts = useMemo(() => synthesizedOfferings.some((item) => item.type === "product"), [synthesizedOfferings]);
  const hasServices = useMemo(() => synthesizedOfferings.some((item) => item.type === "service"), [synthesizedOfferings]);

  const adaptiveSectionTitle = useMemo(() => {
    if (orgIndustry.includes("university") || orgIndustry.includes("higher education")) {
      return "Services & Programmes";
    }
    if (hasProducts && hasServices) return "Products / Services";
    if (hasProducts && !hasServices) return "Products";
    if (!hasProducts && hasServices) return "Services";
    return "Products / Services";
  }, [hasProducts, hasServices, orgIndustry]);

  // Inform parent component (BusinessProfile.tsx) of the computed title so tab header updates!
  useEffect(() => {
    if (onTabTitleDetermined) {
      onTabTitleDetermined(adaptiveSectionTitle);
    }
  }, [adaptiveSectionTitle, onTabTitleDetermined]);

  // 3. CATEGORIES FOR FILTERING
  const categories = useMemo(() => {
    const set = new Set<string>();
    synthesizedOfferings.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [synthesizedOfferings]);

  // 4. FILTERING & SEARCH LOGIC
  const filteredOfferings = useMemo(() => {
    return synthesizedOfferings.filter((item) => {
      // Type filter
      if (selectedType !== "all" && item.type !== selectedType) return false;

      // Category filter
      if (selectedCategory !== "all" && item.category !== selectedCategory) return false;

      // Channel filter
      if (selectedChannel !== "all") {
        if (selectedChannel === "online" && !item.deliveryChannels.some(c => c.toLowerCase().includes("online") || c.toLowerCase().includes("web"))) return false;
        if (selectedChannel === "in_person" && !item.deliveryChannels.some(c => c.toLowerCase().includes("depot") || c.toLowerCase().includes("branch") || c.toLowerCase().includes("person") || c.toLowerCase().includes("hardware"))) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = item.name.toLowerCase().includes(q);
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchCat = item.category.toLowerCase().includes(q);
        const matchReq = item.requirements.some((r) => r.toLowerCase().includes(q));
        const matchJourney = item.humanJourneys.some((j) => j.title.toLowerCase().includes(q));

        return matchName || matchDesc || matchCat || matchReq || matchJourney;
      }

      return true;
    });
  }, [synthesizedOfferings, selectedType, selectedCategory, selectedChannel, searchQuery]);

  const toggleExpand = (id: string | number) => {
    setExpandedOfferingId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-6">
      
      {/* COMPONENT 1: ADAPTIVE SECTION HEADER */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-2xl bg-slate-900 text-amber-400">
                <Layers className="w-5 h-5" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-display tracking-tight">
                {adaptiveSectionTitle}
              </h2>
              <Badge className="bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                {filteredOfferings.length} {filteredOfferings.length === 1 ? "Item" : "Items"} Listed
              </Badge>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Intelligent HAKI knowledge objects — every offering is linked to human life journeys, required documents, and statutory standards.
            </p>
          </div>

          {/* Adaptive Offering Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            {hasProducts && (
              <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-amber-600" /> Products Available
              </span>
            )}
            {hasServices && (
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Official Services
              </span>
            )}
          </div>
        </div>

        {/* COMPONENT 2 & 3: INSTANT SEARCH & FILTERS BAR */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          
          {/* Search Box */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${adaptiveSectionTitle.toLowerCase()}...`}
              className="pl-9 pr-8 h-10 rounded-2xl text-xs bg-slate-50 border-slate-200 focus:bg-white"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Type Filter Pill Toggle (All / Products / Services) */}
          {hasProducts && hasServices && (
            <div className="md:col-span-3 flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200">
              <button
                onClick={() => setSelectedType("all")}
                className={cn(
                  "flex-1 text-[11px] font-bold py-1.5 px-2 rounded-xl transition-all",
                  selectedType === "all" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                )}
              >
                All
              </button>
              <button
                onClick={() => setSelectedType("product")}
                className={cn(
                  "flex-1 text-[11px] font-bold py-1.5 px-2 rounded-xl transition-all",
                  selectedType === "product" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                )}
              >
                Products
              </button>
              <button
                onClick={() => setSelectedType("service")}
                className={cn(
                  "flex-1 text-[11px] font-bold py-1.5 px-2 rounded-xl transition-all",
                  selectedType === "service" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                )}
              >
                Services
              </button>
            </div>
          )}

          {/* Category Dropdown */}
          <div className={cn("relative", hasProducts && hasServices ? "md:col-span-2" : "md:col-span-4")}>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none cursor-pointer appearance-none"
            >
              <option value="all">All Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Delivery Channel Filter */}
          <div className="md:col-span-2 relative">
            <select
              value={selectedChannel}
              onChange={(e) => setSelectedChannel(e.target.value)}
              className="w-full h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none cursor-pointer appearance-none"
            >
              <option value="all">All Channels</option>
              <option value="online">Online Available</option>
              <option value="in_person">In Person / Depot</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

        </div>
      </div>

      {/* COMPONENT 4: OFFERING CARDS GRID */}
      {filteredOfferings.length === 0 ? (
        <Card className="rounded-3xl border border-slate-200 p-12 text-center bg-white space-y-3">
          <Layers className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-black text-slate-800">No offerings match your filter</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">Try clearing your search query or changing category filter options.</p>
          <Button
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setSelectedType("all");
              setSelectedCategory("all");
              setSelectedChannel("all");
            }}
            className="bg-slate-900 text-white font-bold text-xs rounded-xl h-9"
          >
            Reset All Filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {filteredOfferings.map((item) => {
            const isExpanded = expandedOfferingId === item.id;
            return (
              <Card
                key={item.id}
                className={cn(
                  "rounded-3xl border shadow-xs bg-white transition-all overflow-hidden",
                  isExpanded ? "border-blue-300 ring-2 ring-blue-500/10" : "border-slate-200 hover:border-slate-300"
                )}
              >
                {/* Main Card Header Area */}
                <div className="p-5 sm:p-6 space-y-4">
                  
                  {/* Top Header Row */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    
                    {/* Left: Title & Metadata */}
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          className={cn(
                            "text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border",
                            item.type === "product"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-emerald-50 text-emerald-800 border-emerald-200"
                          )}
                        >
                          {item.type === "product" ? "Product Offering" : "Service Offering"}
                        </Badge>

                        <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                          {item.category}
                        </span>

                        <Badge className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-blue-600" />
                          HAKI Verified Knowledge
                        </Badge>
                      </div>

                      <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight font-display">
                        {item.name}
                      </h3>
                    </div>

                    {/* Right: Price & Availability */}
                    <div className="sm:text-right space-y-1 shrink-0">
                      <div className="text-sm sm:text-base font-black text-slate-900 font-display">
                        {item.estimatedCost}
                      </div>
                      <div className="flex items-center sm:justify-end gap-1.5 text-xs text-emerald-600 font-bold">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.completionTime}</span>
                      </div>
                    </div>

                  </div>

                  {/* Short Description */}
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>

                  {/* Key Attribute Pills */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 text-xs">
                    
                    {/* Requirements */}
                    <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Requirements</span>
                      <p className="text-slate-800 font-bold truncate">
                        {item.requirements.join(", ")}
                      </p>
                    </div>

                    {/* Delivery Channels */}
                    <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Channels</span>
                      <p className="text-slate-800 font-bold truncate">
                        {item.deliveryChannels.join(" • ")}
                      </p>
                    </div>

                    {/* Branch Locations */}
                    <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Availability</span>
                      <p className="text-slate-800 font-bold truncate">
                        {item.availableLocations}
                      </p>
                    </div>

                  </div>

                  {/* COMPONENT 5: HUMAN JOURNEY INTEGRATION BADGES */}
                  {item.humanJourneys && item.humanJourneys.length > 0 && (
                    <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-blue-600" />
                          Connected Human Life Journeys
                        </span>
                        <span className="text-[10px] font-bold text-blue-700">HAKI Journey Engine Integration</span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {item.humanJourneys.map((hj, idx) => (
                          <Link key={idx} href={`/journeys?id=${hj.slug}`}>
                            <div className="px-3 py-1.5 rounded-xl bg-white text-blue-900 border border-blue-200 hover:border-blue-400 hover:shadow-2xs transition-all text-xs font-bold flex items-center gap-2 cursor-pointer group">
                              <span className="w-2 h-2 rounded-full bg-blue-600" />
                              <span className="group-hover:text-blue-600 transition-colors">{hj.title}</span>
                              <ArrowRight className="w-3 h-3 text-blue-500 group-hover:translate-x-0.5 transition-transform" />
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Bar & Expand Toggle */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                    
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <Button
                        size="sm"
                        onClick={() => {
                          if (onAskHaki) {
                            onAskHaki(`Tell me more about ${item.name} requirements, specs and delivery.`);
                          } else {
                            toast({
                              title: "Ask HAKI Inquiry",
                              description: `Inquiring about ${item.name}...`
                            });
                          }
                        }}
                        className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-9 rounded-xl px-4 gap-1.5 flex-1 sm:flex-initial"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        Inquire / Ask HAKI
                      </Button>

                      <a href={`tel:${profile?.contactPhone || "0722123456"}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs h-9 rounded-xl px-3 gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5 text-emerald-600" />
                          Call Desk
                        </Button>
                      </a>
                    </div>

                    {/* Expand Details Button */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleExpand(item.id)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:bg-blue-50 h-9 rounded-xl gap-1.5 w-full sm:w-auto"
                    >
                      <span>{isExpanded ? "Collapse Details" : "Expand Full Details & Knowledge Graph"}</span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </Button>

                  </div>

                </div>

                {/* COMPONENT 8: EXPANDABLE DETAILS PANEL */}
                {isExpanded && (
                  <div className="bg-slate-50 border-t border-slate-200 p-5 sm:p-6 space-y-6 animate-in fade-in duration-200">
                    
                    {/* Full Description & Specs */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-blue-600" />
                        Full Specifications & Detailed Description
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium bg-white p-4 rounded-2xl border border-slate-200/80">
                        {item.fullDescription || item.description}
                      </p>
                    </div>

                    {/* Eligibility & Fee Structure */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {item.eligibility && (
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-1">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Eligibility Criteria</span>
                          <p className="text-xs text-slate-700 font-medium">{item.eligibility}</p>
                        </div>
                      )}

                      {item.feesAndPayment && (
                        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-1">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Fees & Payment Tiers</span>
                          <p className="text-xs text-slate-700 font-medium">{item.feesAndPayment}</p>
                        </div>
                      )}
                    </div>

                    {/* Required Documents List */}
                    {item.requiredDocuments && item.requiredDocuments.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-amber-600" />
                          Required Documents & Certification
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {item.requiredDocuments.map((doc, idx) => (
                            <div key={idx} className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between text-xs font-bold text-slate-800">
                              <span className="flex items-center gap-2">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>{doc}</span>
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toast({ title: "Document Reference", description: `Accessing ${doc} spec...` })}
                                className="h-7 text-[10px] font-bold text-blue-600 hover:bg-blue-50 px-2 rounded-lg"
                              >
                                View Spec
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* COMPONENT 6: KNOWLEDGE GRAPH LINKS */}
                    {item.relatedKnowledge && (
                      <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                          <span className="text-xs font-black text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                            <BookOpen className="w-4 h-4" />
                            Connected Knowledge Graph Nodes
                          </span>
                          <Badge className="bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[9px] font-bold">
                            Live HAKI Knowledge
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          
                          {/* Related Documents */}
                          {item.relatedKnowledge.relatedDocuments && (
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">Related Documents</span>
                              <ul className="space-y-1 text-slate-300">
                                {item.relatedKnowledge.relatedDocuments.map((d, i) => (
                                  <li key={i} className="flex items-center gap-1.5 text-[11px]">
                                    <FileText className="w-3 h-3 text-red-400 shrink-0" />
                                    <span className="truncate">{d}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Related Organizations */}
                          {item.relatedKnowledge.relatedOrganizations && (
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">Overseeing Agencies</span>
                              <ul className="space-y-1 text-slate-300">
                                {item.relatedKnowledge.relatedOrganizations.map((o, i) => (
                                  <li key={i} className="flex items-center gap-1.5 text-[11px]">
                                    <Building2 className="w-3 h-3 text-blue-400 shrink-0" />
                                    <span className="truncate">{o}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Statutory Standards & Laws */}
                          {item.relatedKnowledge.relatedLawsAndStandards && (
                            <div className="space-y-1">
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">Statutory Standards</span>
                              <ul className="space-y-1 text-slate-300">
                                {item.relatedKnowledge.relatedLawsAndStandards.map((l, i) => (
                                  <li key={i} className="flex items-center gap-1.5 text-[11px]">
                                    <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                                    <span className="truncate">{l}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                        </div>
                      </div>
                    )}

                    {/* FAQs Accordion */}
                    {item.faqs && item.faqs.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                          <Info className="w-4 h-4 text-blue-600" />
                          Frequently Asked Questions
                        </h4>
                        <div className="space-y-2">
                          {item.faqs.map((faq, i) => (
                            <div key={i} className="p-3 bg-white rounded-xl border border-slate-200 space-y-1">
                              <p className="text-xs font-bold text-slate-900">Q: {faq.question}</p>
                              <p className="text-xs text-slate-600 leading-relaxed">A: {faq.answer}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  </div>
                )}

              </Card>
            );
          })}
        </div>
      )}

      {/* COMPONENT 7: DELIVERY INFORMATION FOOTER SUMMARY */}
      <Card className="rounded-3xl border border-slate-200 p-6 bg-gradient-to-r from-slate-900 to-slate-950 text-white space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-white">Delivery & Channel Fulfillment Information</h3>
            <p className="text-xs text-slate-300">Official pickup points, factory transport dispatch, and online request channels</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
          <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
            <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider block">Factory Transport Dispatch</span>
            <p className="text-slate-200">Heavy transport truck dispatch from Mombasa Road HQ across all 47 counties in Kenya.</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
            <span className="text-[10px] font-black uppercase text-blue-400 tracking-wider block">Regional Depots & Outlets</span>
            <p className="text-slate-200">15+ official regional depots with computerized color bar tinting and express counter pickup.</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
            <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider block">Ask HAKI Digital Inquiries</span>
            <p className="text-slate-200">Instant AI specs matching, quotation requests, and site visit appointments via Ask HAKI.</p>
          </div>
        </div>
      </Card>

    </div>
  );
}
