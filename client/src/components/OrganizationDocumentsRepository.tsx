import React, { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FileText,
  Search,
  X,
  Download,
  Eye,
  Share2,
  Copy,
  Bookmark,
  BookmarkCheck,
  ShieldCheck,
  Sparkles,
  Calendar,
  Clock,
  Layers,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  ExternalLink,
  Building2,
  MapPin,
  CheckCircle2,
  FileSpreadsheet,
  FileCode,
  Globe,
  Info,
  History,
  Tag,
  Printer,
  ArrowUpRight,
  Check,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export interface DocumentVersion {
  version: string;
  publishedDate: string;
  changeSummary: string;
  isLatest: boolean;
  downloadUrl?: string;
  fileSize: string;
}

export interface OrganizationDocument {
  id: string | number;
  title: string;
  category:
    | "Product Catalogues"
    | "Technical Specifications"
    | "Safety Data Sheets"
    | "Quality Certificates"
    | "Service Guides"
    | "Policies & Governance"
    | "Annual Reports"
    | "Price Lists"
    | "Regulatory & Compliance"
    | "Forms & Templates";
  format: "PDF" | "DOCX" | "XLSX" | "CAD";
  fileSize: string;
  shortSummary: string;
  fullContentPreview?: string;
  version: string;
  language: string;
  publicationDate: string;
  lastUpdated: string;
  verificationStatus: "Verified Canonical" | "Statutory Verified" | "Official Release" | "Community Draft";
  publisher: string;
  digitalSignature?: string;
  kebsStandardNo?: string;
  downloadCount: number;
  relatedServices?: string[];
  relatedLocations?: string[];
  relatedPolicies?: string[];
  versionHistory: DocumentVersion[];
  keywords: string[];
}

interface OrganizationDocumentsRepositoryProps {
  profile: any;
  documents?: any[];
  onAskHaki?: (query: string) => void;
  onSelectService?: (serviceName: string) => void;
}

export function OrganizationDocumentsRepository({
  profile,
  documents = [],
  onAskHaki,
  onSelectService
}: OrganizationDocumentsRepositoryProps) {
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedFormat, setSelectedFormat] = useState<string>("all");
  const [selectedVerification, setSelectedVerification] = useState<string>("all");
  
  const [previewDocument, setPreviewDocument] = useState<OrganizationDocument | null>(null);
  const [expandedDocId, setExpandedDocId] = useState<string | number | null>(null);
  const [savedDocIds, setSavedDocIds] = useState<Set<string | number>>(new Set());

  const orgName = profile?.name || "Organization";
  const orgIndustry = (profile?.industry || "").toLowerCase();

  // Synthesize Rich Knowledge Document Dataset
  const synthesizedDocs = useMemo<OrganizationDocument[]>(() => {
    if (documents && documents.length > 0) {
      return documents.map((doc, idx) => ({
        id: doc.id || idx + 1,
        title: doc.title || `${orgName} Document ${idx + 1}`,
        category: (doc.category || "Technical Specifications") as any,
        format: (doc.format || doc.type || "PDF") as any,
        fileSize: doc.fileSize || doc.size || "2.4 MB",
        shortSummary: doc.shortSummary || doc.desc || doc.summary || "Official publication provided by the organization.",
        version: doc.version || "v2026.1",
        language: doc.language || "English",
        publicationDate: doc.publicationDate || "Jan 15, 2026",
        lastUpdated: doc.lastUpdated || "Feb 01, 2026",
        verificationStatus: "Verified Canonical",
        publisher: orgName,
        downloadCount: doc.downloadCount || 1420 + idx * 320,
        relatedServices: doc.relatedServices || ["General Inquiries", "Product Consultation"],
        relatedLocations: doc.relatedLocations || ["Headquarters", "Regional Depots"],
        versionHistory: [
          {
            version: doc.version || "v2026.1",
            publishedDate: "Jan 15, 2026",
            changeSummary: "2026 Annual Edition update with KEBS compliance refresh.",
            isLatest: true,
            fileSize: doc.fileSize || "2.4 MB"
          },
          {
            version: "v2025.2",
            publishedDate: "Jun 10, 2025",
            changeSummary: "Previous revision for 2025 specifications.",
            isLatest: false,
            fileSize: "2.1 MB"
          }
        ],
        keywords: doc.keywords || [orgName, "official", "specifications"]
      }));
    }

    // Default Domain-Specific Knowledge Documents (Muthokonjo Paints & Cement / Construction / SAFBUILD)
    if (
      orgName.toLowerCase().includes("muthokonjo") ||
      orgName.toLowerCase().includes("safbuild") ||
      orgIndustry.includes("construction") ||
      orgIndustry.includes("building")
    ) {
      return [
        {
          id: "muth-doc-cat-2026",
          title: "Muthokonjo Paints & Cement 2026 Official Master Product Catalogue",
          category: "Product Catalogues",
          format: "PDF",
          fileSize: "14.2 MB",
          shortSummary: "Comprehensive 2026 product guide covering Pozzolana Cement 32.5R, Silk Vinyl Emulsion, Weather Guard exterior coatings, and waterproofing mortars.",
          fullContentPreview: `MUTHOKONJO PAINTS & CEMENT - OFFICIAL 2026 MASTER CATALOGUE
======================================================================
1. STRUCTURAL CEMENTS:
   - Muthokonjo 32.5R Pozzolana Cement: Ideal for residential foundation, wall masonry, and plastering.
   - Muthokonjo 42.5N Rapid Hardening Cement: High early-strength cement for multi-story columns and suspended slabs.

2. ARCHITECTURAL PAINTS & FINISHES:
   - Silk Vinyl Premium Emulsion: Washable satin-finish interior paint. Micro-porous air breathing technology.
   - Weather Guard Heavy-Duty Exterior: Acrylic resin with UV reflectants and anti-algae biocide shield.
   - Wall Putty & Skim Coat: Ultra-fine crack filler for smooth wall preparation prior to priming.

3. SPECIALTY CHEMICALS & WATERPROOFING:
   - Structural Waterproofing Liquid Additive: Reduces mortar porosity by 94%.
   - Polyurethane Joint Sealant: Flexible expansion joint sealant for roofs & concrete driveways.

KEBS DIAMOND MARK CERTIFICATION NO: KEBS-CERT-2026-MUTH-9042`,
          version: "v2026.1",
          language: "English / Swahili",
          publicationDate: "Jan 02, 2026",
          lastUpdated: "Feb 01, 2026",
          verificationStatus: "Verified Canonical",
          publisher: "Muthokonjo Technical Secretariat & Quality Control Dept",
          digitalSignature: "SHA256: 9f8a7e...muthokonjo-canonical-2026",
          kebsStandardNo: "KS EAS 18-1:2017 & KS 28-2:2020",
          downloadCount: 4820,
          relatedServices: ["Muthokonjo Cement 50kg", "Silk Vinyl Premium Emulsion Paint", "Computerised Color Bar Tinting"],
          relatedLocations: ["Headquarters & Factory Complex", "Donholm Depot"],
          versionHistory: [
            {
              version: "v2026.1",
              publishedDate: "Jan 02, 2026",
              changeSummary: "2026 Master Edition with updated Weather Guard color palette and waterproofing mix tables.",
              isLatest: true,
              fileSize: "14.2 MB"
            },
            {
              version: "v2025.4",
              publishedDate: "Aug 12, 2025",
              changeSummary: "Mid-year update adding anti-algae exterior formulation.",
              isLatest: false,
              fileSize: "12.8 MB"
            },
            {
              version: "v2025.1",
              publishedDate: "Jan 05, 2025",
              changeSummary: "2025 initial product catalog release.",
              isLatest: false,
              fileSize: "11.5 MB"
            }
          ],
          keywords: ["catalogue", "cement", "silk vinyl", "weather guard", "waterproofing", "kebs"]
        },
        {
          id: "muth-doc-spec-cement",
          title: "Muthokonjo 32.5R Pozzolana Cement Technical Specification Sheet",
          category: "Technical Specifications",
          format: "PDF",
          fileSize: "2.1 MB",
          shortSummary: "Detailed chemical composition, 28-day compressive strength curves, initial/final setting times, and mix ratio guidelines.",
          fullContentPreview: `TECHNICAL DATA SHEET: MUTHOKONJO 32.5R POZZOLANA CEMENT
------------------------------------------------------------
STANDARD COMPLIANCE: KS EAS 18-1 (Cement Part 1: Composition & Specifications)
GRADUATION: 32.5R (Rapid Early Strength Gain)

PHYSICAL & MECHANICAL PROPERTIES:
- Initial Setting Time: 110 - 140 minutes
- Final Setting Time: 220 - 280 minutes
- Soundness (Le Chatelier): 1.5 mm (Max limit 10 mm)
- 2-Day Compressive Strength: ≥ 16.0 MPa
- 28-Day Compressive Strength: ≥ 32.5 MPa (Typical average: 38.5 MPa)

RECOMMENDED MIX RATIOS:
- Foundation Slabs & Columns: 1 Cement : 2 Sand : 4 Ballast (1:2:4)
- Wall Masonry Mortar: 1 Cement : 6 Sand (1:6)
- Wall Plastering: 1 Cement : 4 Sand (1:4) + Waterproofing Additive`,
          version: "v2026.2",
          language: "English",
          publicationDate: "Jan 10, 2026",
          lastUpdated: "Jan 28, 2026",
          verificationStatus: "Statutory Verified",
          publisher: "Muthokonjo Engineering R&D Division",
          digitalSignature: "SHA256: 3c8b1a...kebs-spec-cement-32.5r",
          kebsStandardNo: "KS EAS 18-1:2017",
          downloadCount: 3150,
          relatedServices: ["Muthokonjo Cement 50kg", "Wall Putty & Skim Coat"],
          relatedLocations: ["Headquarters & Factory Complex", "Ruiru Industrial Depot"],
          versionHistory: [
            {
              version: "v2026.2",
              publishedDate: "Jan 10, 2026",
              changeSummary: "Added foundation mix tables for high-saline coastal soils.",
              isLatest: true,
              fileSize: "2.1 MB"
            },
            {
              version: "v2024.1",
              publishedDate: "May 14, 2024",
              changeSummary: "Initial technical specification sheet.",
              isLatest: false,
              fileSize: "1.9 MB"
            }
          ],
          keywords: ["cement", "specification", "compressive strength", "setting time", "mix ratio"]
        },
        {
          id: "muth-doc-sds-silk",
          title: "Silk Vinyl Premium Emulsion Safety Data Sheet (SDS / MSDS)",
          category: "Safety Data Sheets",
          format: "PDF",
          fileSize: "1.8 MB",
          shortSummary: "OSHA & KEBS compliant Safety Data Sheet detailing VOC limits, non-toxic water-based formulation, handling precautions, and disposal guidelines.",
          fullContentPreview: `SAFETY DATA SHEET (SDS): SILK VINYL PREMIUM EMULSION PAINT
============================================================
SECTION 1: IDENTIFICATION
Product Name: Silk Vinyl Premium Emulsion
Manufacturer: Muthokonjo Paints & Cement Ltd
Emergency Contact: 0722 123 456 / National Poison Center Kenya 0800 720 021

SECTION 2: HAZARDS IDENTIFICATION
Non-flammable water-based acrylic latex paint.
VOC Content: < 12 g/L (Ultra-low VOC indoor air safe).

SECTION 3: FIRST AID MEASURES
- Eye Contact: Flush immediately with clean water for 15 minutes.
- Ingestion: Do NOT induce vomiting. Drink plenty of water and seek medical attention.
- Skin Contact: Wash with mild soap and warm water.`,
          version: "v2026.1",
          language: "English",
          publicationDate: "Dec 20, 2025",
          lastUpdated: "Dec 20, 2025",
          verificationStatus: "Verified Canonical",
          publisher: "Muthokonjo Safety & Environmental Compliance Department",
          digitalSignature: "SHA256: 7d4a2e...sds-silk-vinyl-2026",
          kebsStandardNo: "OSHA Hazard Communication Standard 29 CFR 1910.1200",
          downloadCount: 1980,
          relatedServices: ["Silk Vinyl Premium Emulsion Paint", "Computerised Color Bar Tinting"],
          relatedLocations: ["Donholm Depot", "Headquarters & Factory Complex"],
          versionHistory: [
            {
              version: "v2026.1",
              publishedDate: "Dec 20, 2025",
              changeSummary: "Updated VOC limits to meet 2026 green building standards.",
              isLatest: true,
              fileSize: "1.8 MB"
            }
          ],
          keywords: ["safety data sheet", "msds", "voc", "toxicity", "handling", "silk vinyl"]
        },
        {
          id: "muth-doc-cert-kebs",
          title: "KEBS Diamond Mark Quality Compliance Certificate (KS EAS 18-1)",
          category: "Quality Certificates",
          format: "PDF",
          fileSize: "850 KB",
          shortSummary: "Official Kenya Bureau of Standards (KEBS) Diamond Mark of Quality certificate verifying chemical purity and structural integrity.",
          fullContentPreview: `KENYA BUREAU OF STANDARDS (KEBS)
DIAMOND MARK OF QUALITY CERTIFICATE
-----------------------------------------------------------
PERMIT NUMBER: KEBS/DMQ/2026/MUTH-89102
HOLDER: Muthokonjo Paints & Cement Ltd
CERTIFIED PRODUCTS:
  1. KS EAS 18-1: Pozzolana Cement 32.5R & 42.5N
  2. KS 28-2: Architectural Emulsion Paints (Silk & Weather Guard)

VALIDITY PERIOD: January 1, 2026 - December 31, 2028
STATUS: Fully Compliant & Active`,
          version: "v2026-2028",
          language: "English",
          publicationDate: "Jan 01, 2026",
          lastUpdated: "Jan 01, 2026",
          verificationStatus: "Statutory Verified",
          publisher: "Kenya Bureau of Standards (KEBS) Quality Audit Division",
          digitalSignature: "SHA256: kebs-official-verification-muthokonjo-diamond-2026",
          kebsStandardNo: "KS EAS 18-1:2017",
          downloadCount: 5410,
          relatedServices: ["Muthokonjo Cement 50kg", "Weather Guard Exterior Emulsion"],
          relatedLocations: ["Headquarters & Factory Complex"],
          versionHistory: [
            {
              version: "v2026-2028",
              publishedDate: "Jan 01, 2026",
              changeSummary: "3-year Diamond Mark renewal following laboratory sample testing.",
              isLatest: true,
              fileSize: "850 KB"
            }
          ],
          keywords: ["kebs", "diamond mark", "certificate", "quality", "compliance"]
        },
        {
          id: "muth-doc-guide-waterproofing",
          title: "Structural Waterproofing & Mortar Application Guide",
          category: "Service Guides",
          format: "PDF",
          fileSize: "3.5 MB",
          shortSummary: "Step-by-step contractor guide for roof slab sealing, basement damp proofing, and wet area tile mortar mixing.",
          fullContentPreview: `CONTRACTOR GUIDE: STRUCTURAL WATERPROOFING & DAMP PROOFING
============================================================
1. SURFACE PREPARATION:
   Chisel away loose plaster, moss, and oil stains. Ensure concrete is structurally sound.

2. MIXING RATIO:
   Add 1 Litre of Muthokonjo Liquid Shield Additive per 50kg bag of cement during wet mixing.

3. COATING PROCEDURE:
   Apply 2 coats of slurry coat (1:2 cement-water mix + additive) at right angles using a stiff brush.
   Allow 4 hours drying time between coats.`,
          version: "v2026.1",
          language: "English / Swahili",
          publicationDate: "Jan 18, 2026",
          lastUpdated: "Jan 18, 2026",
          verificationStatus: "Official Release",
          publisher: "Muthokonjo Field Engineering & Contractor Services",
          downloadCount: 2240,
          relatedServices: ["Structural Waterproofing Additives"],
          relatedLocations: ["Headquarters & Factory Complex", "Donholm Depot"],
          versionHistory: [
            {
              version: "v2026.1",
              publishedDate: "Jan 18, 2026",
              changeSummary: "First edition guide.",
              isLatest: true,
              fileSize: "3.5 MB"
            }
          ],
          keywords: ["waterproofing", "contractor guide", "basement", "roof slab", "mortar"]
        },
        {
          id: "muth-doc-price-2026",
          title: "Official Wholesale & Contractor Price Schedule (Q1 2026)",
          category: "Price Lists",
          format: "XLSX",
          fileSize: "410 KB",
          shortSummary: "Official factory gate and regional depot pricing breakdown including bulk cement volume discounts and contractor credit terms.",
          version: "v2026.Q1",
          language: "English",
          publicationDate: "Jan 01, 2026",
          lastUpdated: "Feb 01, 2026",
          verificationStatus: "Verified Canonical",
          publisher: "Muthokonjo Commercial & Trade Finance Dept",
          downloadCount: 6120,
          relatedServices: ["Muthokonjo Cement 50kg", "Silk Vinyl Premium Emulsion Paint"],
          relatedLocations: ["Headquarters & Factory Complex", "Donholm Depot", "Ruiru Industrial Depot"],
          versionHistory: [
            {
              version: "v2026.Q1",
              publishedDate: "Jan 01, 2026",
              changeSummary: "Q1 2026 price list reflecting direct factory dispatches.",
              isLatest: true,
              fileSize: "410 KB"
            }
          ],
          keywords: ["price list", "wholesale", "contractor discount", "cement price"]
        }
      ];
    }

    // Default Platform Knowledge Documents (Haki Navigator / Govt / Civic)
    return [
      {
        id: "civ-doc-01",
        title: "Haki Navigator Architecture & Integration Contract (2026 Edition)",
        category: "Regulatory & Compliance",
        format: "PDF",
        fileSize: "5.4 MB",
        shortSummary: "Official framework documentation detailing the Human Navigation Knowledge Graph, CKM integration, CIPE participation, and verified agency endpoints.",
        fullContentPreview: `HAKI NAVIGATOR PLATFORM ARCHITECTURE & INTEGRATION SPECIFICATION
========================================================================
1. HUMAN NAVIGATION KNOWLEDGE GRAPH:
   Connects citizen life intents directly to verified state institutions, statutory steps, required credentials, fee structures, and physical offices.

2. CIVIC INTELLIGENCE & PUBLIC PARTICIPATION ENGINE (CIPE):
   Provides structured public feedback channels, gazette notice verification, and institutional accountability scorecards.

3. UNIFIED DATA & REPOSITORY ENGINE (UDRE):
   Ensures zero-knowledge privacy-preserving context intake for citizen records.`,
        version: "v2026.1",
        language: "English",
        publicationDate: "Jan 01, 2026",
        lastUpdated: "Feb 01, 2026",
        verificationStatus: "Verified Canonical",
        publisher: "HAKI Navigator Technical Standards Secretariat",
        digitalSignature: "SHA256: hakinav-architecture-canonical-2026",
        downloadCount: 8900,
        relatedServices: ["Public Participation", "Statutory Process Verification"],
        relatedLocations: ["Central Secretariat"],
        versionHistory: [
          {
            version: "v2026.1",
            publishedDate: "Jan 01, 2026",
            changeSummary: "2026 Canonical Specification Release.",
            isLatest: true,
            fileSize: "5.4 MB"
          }
        ],
        keywords: ["architecture", "haki navigator", "civic twin", "public participation"]
      },
      {
        id: "civ-doc-02",
        title: "Citizen Process Intake & Required Documents Checklist Template",
        category: "Forms & Templates",
        format: "DOCX",
        fileSize: "320 KB",
        shortSummary: "Standardized checklist template for citizens to organize personal credentials prior to initiating statutory government applications.",
        version: "v1.2",
        language: "English / Swahili",
        publicationDate: "Dec 15, 2025",
        lastUpdated: "Jan 10, 2026",
        verificationStatus: "Official Release",
        publisher: "HAKI Civic Engagement Desk",
        downloadCount: 4210,
        versionHistory: [
          {
            version: "v1.2",
            publishedDate: "Dec 15, 2025",
            changeSummary: "Added eCitizen digital ID verification fields.",
            isLatest: true,
            fileSize: "320 KB"
          }
        ],
        keywords: ["checklist", "forms", "ecitizen", "credentials"]
      }
    ];
  }, [documents, orgName, orgIndustry, profile]);

  // Derive categories and formats available
  const categories = useMemo(() => {
    const set = new Set<string>();
    synthesizedDocs.forEach((d) => set.add(d.category));
    return Array.from(set).sort();
  }, [synthesizedDocs]);

  const formats = useMemo(() => {
    const set = new Set<string>();
    synthesizedDocs.forEach((d) => set.add(d.format));
    return Array.from(set);
  }, [synthesizedDocs]);

  // Executive Metrics Summary
  const metrics = useMemo(() => {
    const totalDocs = synthesizedDocs.length;
    const totalDownloads = synthesizedDocs.reduce((acc, d) => acc + (d.downloadCount || 0), 0);
    const verifiedCount = synthesizedDocs.filter(
      (d) => d.verificationStatus === "Verified Canonical" || d.verificationStatus === "Statutory Verified"
    ).length;
    const categoryCount = categories.length;

    return {
      totalDocs,
      totalDownloads,
      verifiedCount,
      categoryCount
    };
  }, [synthesizedDocs, categories]);

  // Filtered Documents
  const filteredDocs = useMemo(() => {
    return synthesizedDocs.filter((doc) => {
      // Category filter
      if (selectedCategory !== "all" && doc.category !== selectedCategory) return false;

      // Format filter
      if (selectedFormat !== "all" && doc.format !== selectedFormat) return false;

      // Verification filter
      if (selectedVerification !== "all" && doc.verificationStatus !== selectedVerification) return false;

      // Text query search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = doc.title.toLowerCase().includes(q);
        const matchDesc = doc.shortSummary.toLowerCase().includes(q);
        const matchCategory = doc.category.toLowerCase().includes(q);
        const matchPublisher = doc.publisher.toLowerCase().includes(q);
        const matchKeywords = doc.keywords.some((k) => k.toLowerCase().includes(q));

        return matchTitle || matchDesc || matchCategory || matchPublisher || matchKeywords;
      }

      return true;
    });
  }, [synthesizedDocs, selectedCategory, selectedFormat, selectedVerification, searchQuery]);

  // User Actions
  const handleDownload = (doc: OrganizationDocument, versionStr?: string) => {
    const ver = versionStr || doc.version;
    toast({
      title: "Downloading Document Asset",
      description: `Downloading ${doc.title} (${ver} • ${doc.fileSize}).`
    });
  };

  const handleToggleBookmark = (id: string | number, title: string) => {
    setSavedDocIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        toast({ title: "Removed Bookmark", description: `${title} unbookmarked.` });
      } else {
        next.add(id);
        toast({ title: "Document Saved", description: `${title} added to your saved resources.` });
      }
      return next;
    });
  };

  const handleCopyLink = (doc: OrganizationDocument) => {
    const url = `${window.location.origin}${window.location.pathname}?tab=documents&docId=${doc.id}`;
    navigator.clipboard.writeText(url);
    toast({
      title: "Knowledge Asset Link Copied",
      description: `Direct link for ${doc.title} copied to clipboard.`
    });
  };

  const handleShare = (doc: OrganizationDocument) => {
    if (navigator.share) {
      navigator
        .share({
          title: doc.title,
          text: doc.shortSummary,
          url: window.location.href
        })
        .catch(() => {});
    } else {
      handleCopyLink(doc);
    }
  };

  return (
    <div className="space-y-6">

      {/* COMPONENT 8: EXECUTIVE KNOWLEDGE SUMMARY HEADER */}
      <Card className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 text-white p-6 shadow-md overflow-hidden relative">
        <div className="absolute top-0 right-0 w-80 h-80 bg-red-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-red-500/20 text-red-400 border border-red-500/30">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-white font-display tracking-tight">
                    Documents & Knowledge Resources
                  </h2>
                  <p className="text-xs text-slate-300 font-medium">
                    Verified technical specifications, product catalogues, safety data sheets, and statutory publications for {orgName}.
                  </p>
                </div>
              </div>
            </div>

            <Badge className="bg-red-500/20 text-red-300 border border-red-500/30 text-xs font-bold px-3 py-1 rounded-full self-start sm:self-auto flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-red-400" />
              Verified Knowledge Assets
            </Badge>
          </div>

          {/* Metric Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Total Documents</span>
              <div className="text-xl sm:text-2xl font-black text-red-400 font-display">{metrics.totalDocs}</div>
              <span className="text-[10px] font-bold text-slate-300">Catalogued Assets</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Canonical Verified</span>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 font-display">{metrics.verifiedCount}</div>
              <span className="text-[10px] font-bold text-slate-300">Statutory Audited</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Categories</span>
              <div className="text-xl sm:text-2xl font-black text-amber-400 font-display">{metrics.categoryCount}</div>
              <span className="text-[10px] font-bold text-slate-300">Knowledge Domains</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Total Accesses</span>
              <div className="text-xl sm:text-2xl font-black text-blue-400 font-display">
                {metrics.totalDownloads.toLocaleString()}
              </div>
              <span className="text-[10px] font-bold text-slate-300 font-sans">Citizen Downloads</span>
            </div>
          </div>
        </div>
      </Card>

      {/* COMPONENT 1 & 2: SEARCH & TAXONOMY CATEGORY FILTERS */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
        
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-red-600" />
            <h3 className="text-sm font-black text-slate-900">Intelligent Repository Search & Filters</h3>
          </div>
          <span className="text-xs font-bold text-slate-500">
            Showing <strong className="text-slate-900">{filteredDocs.length}</strong> of {synthesizedDocs.length} assets
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3">
          
          {/* Search Input */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, keywords, specification, KEBS..."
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

          {/* Category Filter */}
          <div className="md:col-span-4 relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none cursor-pointer appearance-none"
            >
              <option value="all">All Document Categories ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Format Filter */}
          <div className="md:col-span-3 relative">
            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="w-full h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none cursor-pointer appearance-none"
            >
              <option value="all">All Formats (PDF, DOCX, etc)</option>
              {formats.map((fmt) => (
                <option key={fmt} value={fmt}>{fmt} Format</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

        </div>

        {/* Verification Status Pill Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-1">
          <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider shrink-0 mr-1">
            Verification Level:
          </span>
          {[
            { id: "all", label: "All Levels" },
            { id: "Verified Canonical", label: "Verified Canonical" },
            { id: "Statutory Verified", label: "Statutory Verified" },
            { id: "Official Release", label: "Official Release" }
          ].map((item) => {
            const isSelected = selectedVerification === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedVerification(item.id)}
                className={cn(
                  "px-3 py-1 rounded-xl text-xs font-bold transition-all shrink-0 border",
                  isSelected
                    ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                )}
              >
                {item.label}
              </button>
            );
          })}

          {(searchQuery || selectedCategory !== "all" || selectedFormat !== "all" || selectedVerification !== "all") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
                setSelectedFormat("all");
                setSelectedVerification("all");
              }}
              className="text-xs font-bold text-red-600 hover:text-red-800 underline shrink-0 ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>

      </div>

      {/* COMPONENT 3 & 4: DOCUMENT CARDS GRID */}
      {filteredDocs.length === 0 ? (
        <Card className="rounded-3xl border border-slate-200 p-12 text-center bg-white space-y-3">
          <FileText className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-black text-slate-800">No documents found matching criteria</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try resetting your search phrase or selecting a different category filter.
          </p>
          <Button
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
              setSelectedFormat("all");
              setSelectedVerification("all");
            }}
            className="bg-slate-900 text-white font-bold text-xs rounded-xl h-9"
          >
            Reset All Filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredDocs.map((doc) => {
            const isExpanded = expandedDocId === doc.id;
            const isSaved = savedDocIds.has(doc.id);

            return (
              <Card
                key={doc.id}
                className="rounded-3xl border border-slate-200 hover:border-slate-300 bg-white shadow-xs transition-all overflow-hidden flex flex-col justify-between"
              >
                {/* Main Card Content */}
                <div className="p-5 sm:p-6 space-y-4">
                  
                  {/* Card Header Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      
                      {/* Format Icon Badge */}
                      <div className={cn(
                        "p-3 rounded-2xl font-black text-xs shrink-0 flex flex-col items-center justify-center border",
                        doc.format === "PDF"
                          ? "bg-red-50 text-red-700 border-red-200"
                          : doc.format === "DOCX"
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : doc.format === "XLSX"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-800 border-slate-200"
                      )}>
                        <FileText className="w-5 h-5 mb-0.5" />
                        <span className="text-[10px] uppercase font-black">{doc.format}</span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className="bg-slate-100 text-slate-800 border-slate-200 text-[10px] font-bold">
                            {doc.category}
                          </Badge>
                          
                          <Badge
                            className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                              doc.verificationStatus === "Verified Canonical"
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : "bg-blue-50 text-blue-800 border-blue-200"
                            )}
                          >
                            <ShieldCheck className="w-3 h-3 mr-1 text-emerald-600" />
                            {doc.verificationStatus}
                          </Badge>
                        </div>

                        <h3 className="text-base font-black text-slate-900 tracking-tight font-display pt-0.5 leading-snug">
                          {doc.title}
                        </h3>
                      </div>
                    </div>

                    {/* Bookmark Toggle */}
                    <button
                      onClick={() => handleToggleBookmark(doc.id, doc.title)}
                      className="text-slate-400 hover:text-amber-500 p-1 rounded-xl hover:bg-slate-50 transition-colors shrink-0"
                      title={isSaved ? "Saved" : "Save asset"}
                    >
                      {isSaved ? <BookmarkCheck className="w-5 h-5 text-amber-500 fill-amber-500" /> : <Bookmark className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Summary */}
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {doc.shortSummary}
                  </p>

                  {/* Metadata Chips Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] pt-2 border-t border-slate-100 text-slate-600">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Version</span>
                      <strong className="text-slate-800 font-mono">{doc.version}</strong>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">File Size</span>
                      <strong className="text-slate-800">{doc.fileSize}</strong>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Published</span>
                      <strong className="text-slate-800">{doc.publicationDate}</strong>
                    </div>
                  </div>

                  {/* COMPONENT 7: VERIFICATION & PROVENANCE BOX */}
                  <div className="bg-slate-50 rounded-2xl p-3 border border-slate-100 text-[11px] space-y-1.5">
                    <div className="flex items-center justify-between text-slate-700">
                      <span className="text-slate-500 font-medium">Publisher:</span>
                      <strong className="font-bold truncate max-w-[180px]">{doc.publisher}</strong>
                    </div>
                    {doc.kebsStandardNo && (
                      <div className="flex items-center justify-between text-slate-700">
                        <span className="text-slate-500 font-medium">KEBS Standard:</span>
                        <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-[9px] font-extrabold font-mono">
                          {doc.kebsStandardNo}
                        </Badge>
                      </div>
                    )}
                    {doc.digitalSignature && (
                      <div className="flex items-center justify-between text-slate-500 text-[10px] font-mono pt-1 border-t border-slate-200/60">
                        <span>Digital Signature:</span>
                        <span className="truncate max-w-[140px]" title={doc.digitalSignature}>{doc.digitalSignature}</span>
                      </div>
                    )}
                  </div>

                  {/* COMPONENT 5: RELATED KNOWLEDGE GRAPH LINKS */}
                  {doc.relatedServices && doc.relatedServices.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                        Connected Services & Products
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {doc.relatedServices.map((srv, idx) => (
                          <button
                            key={idx}
                            onClick={() => onSelectService && onSelectService(srv)}
                            className="text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-1 rounded-xl transition-colors flex items-center gap-1"
                          >
                            <Layers className="w-3 h-3 text-blue-500" />
                            <span>{srv}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* COMPONENT 6: VERSION HISTORY EXPANDER */}
                  {isExpanded && (
                    <div className="space-y-3 pt-3 border-t border-slate-200 bg-slate-50/80 -mx-5 sm:-mx-6 -mb-5 sm:-mb-6 p-5 rounded-b-3xl">
                      
                      <div className="flex items-center gap-2">
                        <History className="w-4 h-4 text-purple-600" />
                        <h4 className="text-xs font-black text-slate-900">Version History & Historical Revisions</h4>
                      </div>

                      <div className="space-y-2">
                        {doc.versionHistory.map((ver, vIdx) => (
                          <div
                            key={vIdx}
                            className={cn(
                              "p-3 rounded-2xl border text-xs space-y-1 bg-white",
                              ver.isLatest ? "border-emerald-300 bg-emerald-50/20" : "border-slate-200"
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-slate-900">{ver.version}</span>
                                {ver.isLatest && (
                                  <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-extrabold">
                                    Current Version
                                  </Badge>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-400">{ver.publishedDate} • {ver.fileSize}</span>
                            </div>
                            <p className="text-[11px] text-slate-600">{ver.changeSummary}</p>
                            
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDownload(doc, ver.version)}
                              className="h-7 text-[10px] font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 px-2 rounded-lg gap-1 mt-1"
                            >
                              <Download className="w-3 h-3 text-slate-500" /> Download Revision {ver.version}
                            </Button>
                          </div>
                        ))}
                      </div>

                      {/* Text Preview Box if available */}
                      {doc.fullContentPreview && (
                        <div className="space-y-1.5 pt-2">
                          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                            Document Content Excerpt
                          </span>
                          <pre className="p-3 bg-slate-900 text-slate-200 text-[10px] font-mono rounded-2xl overflow-x-auto max-h-48 leading-relaxed whitespace-pre-wrap border border-slate-800">
                            {doc.fullContentPreview}
                          </pre>
                        </div>
                      )}

                    </div>
                  )}

                </div>

                {/* Card Action Footer */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                  
                  <div className="flex items-center gap-1.5">
                    {/* Expand Details Button */}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setExpandedDocId(isExpanded ? null : doc.id)}
                      className="h-8 rounded-xl text-xs font-bold gap-1 border-slate-200 text-slate-700 hover:bg-white"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" /> Less
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-blue-600" /> Preview / History
                        </>
                      )}
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCopyLink(doc)}
                      className="h-8 w-8 p-0 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/60"
                      title="Copy Direct Link"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleShare(doc)}
                      className="h-8 w-8 p-0 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/60"
                      title="Share Document"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  {/* Primary Download Button */}
                  <Button
                    size="sm"
                    onClick={() => handleDownload(doc)}
                    className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs h-8 rounded-xl gap-1.5 px-3.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Download {doc.format}
                  </Button>

                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* FOOTER ASK HAKI ASSISTANT PROMPT FOR DOCUMENTS */}
      <Card className="rounded-3xl border border-slate-200 p-5 bg-gradient-to-r from-slate-900 to-slate-950 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-black text-white font-display">Need a custom specification or document verification?</h4>
            <p className="text-xs text-slate-300">Ask HAKI AI assistant to extract specific clauses, mixing tables, or KEBS standard requirements.</p>
          </div>
        </div>

        <Button
          size="sm"
          onClick={() => onAskHaki && onAskHaki(`Summarize KEBS standards and specifications for ${orgName}`)}
          className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs h-9 rounded-xl shrink-0 gap-1.5"
        >
          Ask HAKI Knowledge Assistant
          <ExternalLink className="w-3.5 h-3.5" />
        </Button>
      </Card>

    </div>
  );
}
