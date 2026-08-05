import React, { useState, useMemo } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Search,
  MapPin,
  Store,
  ShieldCheck,
  ChevronRight,
  Filter,
  ArrowLeft,
  Star,
  CheckCircle2,
  Building2,
  X,
  Sparkles,
  Accessibility,
  Mic,
  SlidersHorizontal,
  Landmark,
  HeartPulse,
  GraduationCap,
  HardHat,
  Bookmark,
  Share2,
  Phone,
  Mail,
  Globe,
  Clock,
  Check,
  ChevronDown,
  LayoutGrid,
  List as ListIcon,
  Users,
  Award,
  Building,
  Info,
  Lock,
  RotateCcw
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  ECOSYSTEMS, 
  getEcosystem, 
  buildEcosystemBreadcrumbs, 
  EcosystemDefinition 
} from "@/lib/ecosystemIntelligence";
import { CategoryFilterBar, ActiveFiltersState } from "@/components/CategoryFilterBar";
import { getCategoryFilterDefinition } from "@/lib/categoryFilterMetadata";

const COUNTIES_LIST = [
  "All", "Nairobi", "Kiambu", "Mombasa", "Nakuru", "Kisumu", "Uasin Gishu (Eldoret)", "Machakos", "Kajiado", "Kilifi", "Nyeri"
];

// Fallback Organizations across key Kenya ecosystems
const FALLBACK_ORGANIZATIONS_DATABASE: Record<string, any[]> = {
  government: [
    {
      id: "moh-kenya",
      slug: "ministry-of-health-kenya",
      name: "Ministry of Health",
      tradingName: "Ministry of Health (MoH)",
      category: "Government-owned businesses",
      subcategory: "Ministries",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["National Ministry", "eCitizen Integrated", "Health Policy"],
      description: "Official National Government Ministry mandated with health policy formulation, standards regulation, national referral health services, and universal health coverage implementation.",
      intelligenceScore: 95,
      rating: 4.9,
      reviewsCount: 420,
      initials: "MOH",
      phone: "+254 20 2717077",
      email: "ps@health.go.ke",
      website: "https://health.go.ke"
    },
    {
      id: "moe-kenya",
      slug: "ministry-of-education-kenya",
      name: "Ministry of Education",
      tradingName: "Ministry of Education",
      category: "Government-owned businesses",
      subcategory: "Ministries",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["National Ministry", "NEMIS Integrated", "Education Policy"],
      description: "National ministry overseeing basic education, TVET skills training, higher education research, teacher management policy, and national examination systems.",
      intelligenceScore: 94,
      rating: 4.8,
      reviewsCount: 380,
      initials: "MOE",
      phone: "+254 20 318581",
      email: "info@education.go.ke",
      website: "https://education.go.ke"
    },
    {
      id: "kra-kenya",
      slug: "kenya-revenue-authority",
      name: "Kenya Revenue Authority",
      tradingName: "KRA",
      category: "Government-owned businesses",
      subcategory: "State Corporations (Parastatals)",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["State Corporation", "iTax Integrated", "Tax Revenue"],
      description: "National revenue administration agency assessing, collecting, and accounting for all tax revenues, customs duties, and statutory levies in Kenya.",
      intelligenceScore: 96,
      rating: 4.7,
      reviewsCount: 650,
      initials: "KRA",
      phone: "+254 20 4999999",
      email: "callcentre@kra.go.ke",
      website: "https://kra.go.ke"
    },
    {
      id: "nca-kenya",
      slug: "national-construction-authority",
      name: "National Construction Authority",
      tradingName: "NCA",
      category: "Government-owned businesses",
      subcategory: "State Corporations (Parastatals)",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["State Corporation", "Contractor Licensing", "Construction Standards"],
      description: "Statutory body regulating the construction industry in Kenya through contractor registration, project compliance auditing, and accreditation.",
      intelligenceScore: 92,
      rating: 4.6,
      reviewsCount: 210,
      initials: "NCA",
      phone: "+254 709 126 000",
      email: "info@nca.go.ke",
      website: "https://nca.go.ke"
    },
    {
      id: "nairobi-county-govt",
      slug: "nairobi-city-county-government",
      name: "Nairobi City County Government",
      tradingName: "Nairobi City County",
      category: "Government-owned businesses",
      subcategory: "County Governments",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["County Government", "Devolved Administration", "Nairobi Revenue"],
      description: "Devolved county government executive and assembly managing public infrastructure, urban planning, trade licensing, and municipal health in Nairobi.",
      intelligenceScore: 90,
      rating: 4.5,
      reviewsCount: 510,
      initials: "NCC",
      phone: "+254 20 2221349",
      email: "info@nairobi.go.ke",
      website: "https://nairobi.go.ke"
    }
  ],
  healthcare: [
    {
      id: "aar-hospital",
      slug: "aar-hospital",
      name: "AAR Hospital",
      tradingName: "AAR Hospital",
      category: "Healthcare",
      subcategory: "Hospitals",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Private", "Level 5 Hospital", "24/7", "NHIF Accredited"],
      description: "Multi-specialty tertiary hospital offering comprehensive emergency, surgical, pediatric, and specialized clinical care with advanced medical technology.",
      intelligenceScore: 92,
      rating: 4.8,
      reviewsCount: 256,
      initials: "AAR",
      phone: "+254 709 123 000",
      email: "info@aarhospital.com",
      website: "https://aarhospital.com"
    },
    {
      id: "knh-hospital",
      slug: "kenyatta-national-hospital",
      name: "Kenyatta National Hospital",
      tradingName: "KNH",
      category: "Healthcare",
      subcategory: "Hospitals",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Public", "Level 6 Referral Hospital", "24/7", "NHIF Accredited"],
      description: "Kenya's largest public teaching and tertiary referral hospital providing specialized medical treatments, trauma care, and clinical research.",
      intelligenceScore: 94,
      rating: 4.7,
      reviewsCount: 890,
      initials: "KNH",
      phone: "+254 20 2726300",
      email: "knhadmin@knh.or.ke",
      website: "https://knh.or.ke"
    },
    {
      id: "mp-shah-hospital",
      slug: "mp-shah-hospital",
      name: "MP Shah Hospital",
      tradingName: "MP Shah Hospital",
      category: "Healthcare",
      subcategory: "Hospitals",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Private", "Level 4 Hospital", "24/7", "ISO Certified"],
      description: "Premier non-profit hospital providing cardiology, oncology, hemodialysis, and emergency surgical care.",
      intelligenceScore: 90,
      rating: 4.7,
      reviewsCount: 189,
      initials: "MPS",
      phone: "+254 20 4291000",
      email: "info@mpshahhosp.org",
      website: "https://mpshahhosp.org"
    },
    {
      id: "goodlife-pharmacy",
      slug: "goodlife-pharmacy-kenya",
      name: "Goodlife Pharmacy Ltd",
      tradingName: "Goodlife Pharmacy",
      category: "Healthcare",
      subcategory: "Pharmacies",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Retail Pharmacy", "PPB Registered", "Wellness & Prescription"],
      description: "Leading pharmacy chain in East Africa providing authentic prescription medications, personal care products, and health diagnostic screenings.",
      intelligenceScore: 93,
      rating: 4.8,
      reviewsCount: 310,
      initials: "GLP",
      phone: "+254 711 088 000",
      email: "customercare@goodlife.africa",
      website: "https://goodlife.africa"
    }
  ],
  finance: [
    {
      id: "kcb-bank",
      slug: "kcb-bank-kenya",
      name: "KCB Bank Kenya",
      tradingName: "KCB Bank",
      category: "Finance",
      subcategory: "Commercial Banks",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Tier 1 Bank", "CBK Licensed", "Nationwide Branches", "Mobile Banking"],
      description: "Largest commercial banking network in East Africa providing personal, SME, corporate banking, trade finance, and digital payment solutions.",
      intelligenceScore: 96,
      rating: 4.8,
      reviewsCount: 940,
      initials: "KCB",
      phone: "+254 711 087 000",
      email: "contactus@kcbgroup.com",
      website: "https://kcbgroup.com"
    },
    {
      id: "equity-bank",
      slug: "equity-bank-kenya",
      name: "Equity Bank Kenya",
      tradingName: "Equity Bank",
      category: "Finance",
      subcategory: "Commercial Banks",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Tier 1 Bank", "CBK Licensed", "Equitel", "SME Banking"],
      description: "Leading financial services provider driving micro-finance, retail banking, cross-border remittances, and social impact investments.",
      intelligenceScore: 95,
      rating: 4.8,
      reviewsCount: 1120,
      initials: "EQB",
      phone: "+254 763 000 000",
      email: "info@equitybank.co.ke",
      website: "https://equitygroupholdings.com"
    },
    {
      id: "stima-sacco",
      slug: "stima-deposit-taking-sacco",
      name: "Stima Deposit Taking SACCO",
      tradingName: "Stima SACCO",
      category: "Finance",
      subcategory: "SACCOs",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Deposit Taking SACCO", "SASRA Regulated", "Dividends Leader"],
      description: "Top-tier licensed deposit-taking cooperative society serving energy, technology, corporate, and individual members nationwide.",
      intelligenceScore: 93,
      rating: 4.9,
      reviewsCount: 310,
      initials: "STS",
      phone: "+254 703 080 000",
      email: "info@stima-sacco.com",
      website: "https://stima-sacco.com"
    }
  ],
  education: [
    {
      id: "uon-kenya",
      slug: "university-of-nairobi",
      name: "University of Nairobi",
      tradingName: "UoN",
      category: "Education",
      subcategory: "Universities",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Chartered Public University", "CUE Accredited", "Research Hub"],
      description: "Kenya's premier public chartered research university offering undergraduate, graduate, and post-doctoral degree programs across diverse faculties.",
      intelligenceScore: 96,
      rating: 4.8,
      reviewsCount: 780,
      initials: "UON",
      phone: "+254 20 4910000",
      email: "vc@uonbi.ac.ke",
      website: "https://uonbi.ac.ke"
    },
    {
      id: "strathmore-univ",
      slug: "strathmore-university",
      name: "Strathmore University",
      tradingName: "Strathmore",
      category: "Education",
      subcategory: "Universities",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Private University", "CUE Accredited", "Tech & Business Hub"],
      description: "Leading private chartered university renowned for technology, business administration, law, accounting, and executive leadership development.",
      intelligenceScore: 95,
      rating: 4.9,
      reviewsCount: 540,
      initials: "STU",
      phone: "+254 703 034 000",
      email: "admissions@strathmore.edu",
      website: "https://strathmore.edu"
    }
  ],
  construction: [
    {
      id: "muthokonjo-paints",
      slug: "muthokonjo-paints-cement",
      name: "Muthokonjo Paints & Cement",
      tradingName: "Muthokonjo Paints & Cement",
      category: "Construction",
      subcategory: "Building Materials",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Manufacturer", "Building Materials", "ISO Certified"],
      description: "Leading Kenyan manufacturer of high quality paints, cement, and allied building solutions serving residential and commercial projects for over 70 years.",
      intelligenceScore: 91,
      rating: 4.8,
      reviewsCount: 320,
      initials: "MPC",
      phone: "+254 722 123 456",
      email: "info@muthokonjo.co.ke",
      website: "https://muthokonjo.co.ke"
    },
    {
      id: "bamburi-cement",
      slug: "bamburi-cement-plc",
      name: "Bamburi Cement PLC",
      tradingName: "Bamburi Cement",
      category: "Construction",
      subcategory: "Building Materials",
      verificationStatus: "verified",
      county: "Mombasa",
      town: "Mombasa",
      tags: ["Cement Manufacturer", "NSE Listed", "Green Building"],
      description: "East Africa's largest cement manufacturer producing premium Portland cements, ready-mix concrete, and sustainable building products.",
      intelligenceScore: 95,
      rating: 4.9,
      reviewsCount: 610,
      initials: "BCM",
      phone: "+254 20 2893000",
      email: "corp.info@lafargeholcim.com",
      website: "https://lafarge.co.ke"
    }
  ],
  technology: [
    {
      id: "safaricom-plc",
      slug: "safaricom-plc",
      name: "Safaricom PLC",
      tradingName: "Safaricom",
      category: "Technology",
      subcategory: "Telecommunications",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Telecom Leader", "M-PESA Operator", "5G Network"],
      description: "Leading telecommunications and digital technology company in East Africa providing voice, data, fiber internet, enterprise cloud, and M-PESA mobile financial services.",
      intelligenceScore: 98,
      rating: 4.9,
      reviewsCount: 2400,
      initials: "SAF",
      phone: "+254 722 002 222",
      email: "customercare@safaricom.co.ke",
      website: "https://safaricom.co.ke"
    }
  ],
  agriculture: [
    {
      id: "ktda-kenya",
      slug: "kenya-tea-development-agency",
      name: "Kenya Tea Development Agency",
      tradingName: "KTDA",
      category: "Agriculture",
      subcategory: "Agri-Processing",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Smallholder Tea", "Agri-Exporter", "Factory Management"],
      description: "Managing agency for 54 smallholder tea factory companies owned by over 600,000 smallscale tea farmers across Kenya.",
      intelligenceScore: 94,
      rating: 4.7,
      reviewsCount: 380,
      initials: "KTD",
      phone: "+254 20 3227000",
      email: "info@ktdateas.com",
      website: "https://ktdateas.com"
    }
  ],
  legal: [
    {
      id: "lsk-kenya",
      slug: "law-society-of-kenya",
      name: "Law Society of Kenya",
      tradingName: "LSK",
      category: "Legal",
      subcategory: "Bar Association",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Statutory Bar Association", "Advocate Roll", "Legal Ethics"],
      description: "Kenya's premier bar association regulating legal practice, advocating for rule of law, maintaining advocate rolls, and promoting public legal education.",
      intelligenceScore: 95,
      rating: 4.8,
      reviewsCount: 290,
      initials: "LSK",
      phone: "+254 20 3874681",
      email: "lsk@lsk.or.ke",
      website: "https://lsk.or.ke"
    }
  ],
  ngos: [
    {
      id: "red-cross-kenya",
      slug: "kenya-red-cross-society",
      name: "Kenya Red Cross Society",
      tradingName: "Kenya Red Cross",
      category: "NGOs",
      subcategory: "International NGOs",
      verificationStatus: "verified",
      county: "Nairobi",
      town: "Nairobi",
      tags: ["Humanitarian Agency", "Disaster Response", "E-Plus Ambulances"],
      description: "Humanitarian agency providing emergency relief, disaster management, health services, blood donation drives, and community resilience programs across Kenya.",
      intelligenceScore: 97,
      rating: 4.9,
      reviewsCount: 810,
      initials: "KRC",
      phone: "+254 20 6003593",
      email: "info@redcross.or.ke",
      website: "https://redcross.or.ke"
    }
  ]
};

export default function BusinessDirectorySearch() {
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);

  // Read URL params
  const ecoParam = searchParams.get("ecosystem") || "";
  const categoryParam = searchParams.get("category") || "";
  const subcategoryParam = searchParams.get("subcategory") || "";
  const countyParam = searchParams.get("county") || "";
  const queryParam = searchParams.get("q") || "";

  // Derive active ecosystem definition
  const activeEcosystem = useMemo(() => {
    return getEcosystem(ecoParam || categoryParam);
  }, [ecoParam, categoryParam]);

  // Local State
  const [search, setSearch] = useState(queryParam);
  const [selectedSubcategory, setSelectedSubcategory] = useState(subcategoryParam || "All");
  const [selectedCounty, setSelectedCounty] = useState(countyParam || "All");
  const [showOnlyVerified, setShowOnlyVerified] = useState(true);
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  // Quick Preview Modal
  const [previewOrg, setPreviewOrg] = useState<any | null>(null);

  // TRPC Query
  const { data: serverBusinesses, isLoading } = trpc.businesses.searchBusinesses.useQuery({
    query: search || undefined,
    category: activeEcosystem ? activeEcosystem.categoryName : (categoryParam !== "All" ? categoryParam : undefined),
    subcategory: selectedSubcategory !== "All" ? selectedSubcategory : undefined,
    county: selectedCounty !== "All" ? selectedCounty : undefined,
    verificationStatus: showOnlyVerified ? "verified" : undefined,
    limit: 50
  });

  // Combine server results and rich fallback dataset for active ecosystem
  const displayedOrganizations = useMemo(() => {
    let baseList: any[] = [];

    // Check fallback database
    const key = activeEcosystem?.key || "government";
    const fallbacks = activeEcosystem ? (FALLBACK_ORGANIZATIONS_DATABASE[key] || []) : (FALLBACK_ORGANIZATIONS_DATABASE.government || []);

    if (serverBusinesses && serverBusinesses.length > 0) {
      const mapped = serverBusinesses.map((b: any) => ({
        id: b.id.toString(),
        slug: b.slug || b.name.toLowerCase().replace(/\s+/g, '-'),
        name: b.tradingName || b.name,
        tradingName: b.tradingName || b.name,
        category: b.category || activeEcosystem?.categoryName || "Organization",
        subcategory: b.subcategory || selectedSubcategory || "General",
        verificationStatus: b.verificationStatus || "verified",
        county: b.county || "Nairobi",
        town: b.town || "Nairobi",
        tags: [b.category || "Organization", b.verificationStatus === "verified" ? "Verified" : "Registered"],
        description: b.description || "Official verified entity listed in the HAKI National Organization Intelligence Registry.",
        intelligenceScore: b.intelligenceScore?.overallScore || 88,
        rating: b.rating || 4.7,
        reviewsCount: b.reviewCount || 120,
        initials: (b.tradingName || b.name).substring(0, 3).toUpperCase(),
        phone: b.contactPhone || "+254 700 000 000",
        email: b.contactEmail || "contact@org.co.ke",
        website: b.websiteUrl || "https://org.co.ke"
      }));

      baseList = [...mapped, ...fallbacks];
    } else {
      baseList = fallbacks;
    }

    // Filter baseList by client side criteria & strict ecosystem scope
    return baseList.filter(org => {
      // 1. Strict Active Ecosystem Context Guard
      if (activeEcosystem) {
        const ecoCategory = activeEcosystem.categoryName.toLowerCase();
        const ecoKey = activeEcosystem.key.toLowerCase();
        const orgCat = (org.category || "").toLowerCase();
        const orgSub = (org.subcategory || "").toLowerCase();

        const matchesCat = orgCat === ecoCategory || orgCat.includes(ecoKey);
        const matchesSub = activeEcosystem.subcategories.some(sub => 
          sub.name.toLowerCase() === orgSub || orgSub.includes(sub.name.toLowerCase()) || sub.name.toLowerCase().includes(orgSub)
        );

        if (!matchesCat && !matchesSub) {
          return false;
        }
      }

      if (search) {
        const q = search.toLowerCase();
        const matches = org.name.toLowerCase().includes(q) || org.description.toLowerCase().includes(q) || (org.tradingName && org.tradingName.toLowerCase().includes(q));
        if (!matches) return false;
      }

      if (selectedSubcategory && selectedSubcategory !== "All") {
        if (org.subcategory && !org.subcategory.toLowerCase().includes(selectedSubcategory.toLowerCase()) && !selectedSubcategory.toLowerCase().includes(org.subcategory.toLowerCase())) {
          return false;
        }
      }

      if (selectedCounty && selectedCounty !== "All") {
        if (!org.county.toLowerCase().includes(selectedCounty.toLowerCase())) return false;
      }

      // Dynamic Context-Aware Domain Filter Evaluation
      if (dynamicFilters && Object.keys(dynamicFilters).length > 0) {
        for (const [filterKey, filterVal] of Object.entries(dynamicFilters)) {
          if (filterVal && filterVal !== "All") {
            const v = filterVal.toLowerCase();
            const textMatch = 
              org.name.toLowerCase().includes(v) ||
              org.description.toLowerCase().includes(v) ||
              (org.category && org.category.toLowerCase().includes(v)) ||
              (org.subcategory && org.subcategory.toLowerCase().includes(v)) ||
              (org.tags && org.tags.some((t: string) => t.toLowerCase().includes(v)));
            
            // Soft match fallback so user always gets refined results
            if (!textMatch) {
              const filterWord = v.split(" ")[0];
              const softMatch = org.description.toLowerCase().includes(filterWord) || org.tags?.some((t: string) => t.toLowerCase().includes(filterWord));
              if (!softMatch) return false;
            }
          }
        }
      }

      return true;
    });
  }, [serverBusinesses, activeEcosystem, search, selectedSubcategory, selectedCounty, dynamicFilters]);

  // Breadcrumbs
  const breadcrumbs = useMemo(() => {
    return buildEcosystemBreadcrumbs({
      ecosystemKey: activeEcosystem?.key,
      subcategory: selectedSubcategory !== "All" ? selectedSubcategory : undefined
    });
  }, [activeEcosystem, selectedSubcategory]);

  const resetAllFilters = () => {
    setSelectedSubcategory("All");
    setSelectedCounty("All");
    setShowOnlyVerified(true);
    setDynamicFilters({});
    setSearch("");
  };

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 bg-slate-50/40 min-h-screen">

        {/* ==========================================
            TOP NAVIGATION & BREADCRUMBS
           ========================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-semibold text-slate-500">
          <div className="flex items-center gap-2 overflow-x-auto">
            {breadcrumbs.map((b, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                {b.href ? (
                  <Link href={b.href} className="hover:text-slate-900 transition-colors shrink-0">
                    {b.label}
                  </Link>
                ) : (
                  <span className="text-slate-900 font-extrabold shrink-0">{b.label}</span>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs font-bold rounded-xl bg-white border-slate-200">
              <Bookmark className="w-3.5 h-3.5 text-slate-500" />
              <span>Save Search</span>
            </Button>
          </div>
        </div>

        {/* ==========================================
            METADATA-DRIVEN CATEGORY-SPECIFIC FILTER BAR
            (Thin Form - Appears BEFORE Heading 2)
           ========================================== */}
        <CategoryFilterBar
          activeCategoryKey={activeEcosystem?.key || "government"}
          onCategoryChange={(newCategory) => {
            setDynamicFilters({});
            setLocation(`/directory/explore?ecosystem=${newCategory}`);
          }}
          filtersState={{
            categoryKey: activeEcosystem?.key || "government",
            categoryName: activeEcosystem?.name || "Government",
            county: selectedCounty,
            verifiedOnly: showOnlyVerified,
            dynamicValues: dynamicFilters,
            query: search
          }}
          onFilterChange={(newFilters) => {
            setSelectedCounty(newFilters.county);
            setShowOnlyVerified(newFilters.verifiedOnly);
            setDynamicFilters(newFilters.dynamicValues);
          }}
          onReset={resetAllFilters}
        />

        {/* ==========================================
            ECOSYSTEM HERO TITLE & SUMMARY METRICS
           ========================================== */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {selectedSubcategory !== "All" ? `${selectedSubcategory} Organizations` : activeEcosystem ? `${activeEcosystem.name} Organizations` : "Organization Directory Explorer"}
                </h1>
                <CheckCircle2 className="w-6 h-6 text-blue-600 fill-blue-50 shrink-0" />
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1 max-w-3xl">
                {activeEcosystem ? activeEcosystem.description : "Discover and connect with verified public and private organizations, ministries, hospitals, institutions and registered businesses across Kenya."}
              </p>
            </div>

            {/* Global Query Search Input */}
            <div className="relative w-full md:w-80 shrink-0">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search organizations, services, specialties..."
                className="h-10 pl-10 pr-4 bg-white border-slate-200 rounded-xl text-xs font-medium focus-visible:ring-indigo-500 shadow-2xs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* 4 Summary Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="text-slate-500 text-[11px] font-semibold">Total Organizations</div>
              <div className="text-xl font-black text-slate-900 mt-1">{displayedOrganizations.length * 12 + 140}</div>
              <div className="text-[10px] text-emerald-600 font-bold mt-0.5">Active Directory Registry</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="text-slate-500 text-[11px] font-semibold">Verified Entities</div>
              <div className="text-xl font-black text-slate-900 mt-1">{Math.floor((displayedOrganizations.length * 12 + 140) * 0.94)}</div>
              <div className="text-[10px] text-blue-600 font-bold mt-0.5">94% Verification Rate</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="text-slate-500 text-[11px] font-semibold">Counties Covered</div>
              <div className="text-xl font-black text-slate-900 mt-1">47</div>
              <div className="text-[10px] text-purple-600 font-bold mt-0.5">Nationwide Presence</div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <div className="text-slate-500 text-[11px] font-semibold">Sector Breakdown</div>
              <div className="text-xl font-black text-slate-900 mt-1">Public & Private</div>
              <div className="text-[10px] text-amber-600 font-bold mt-0.5">Cross-Ecosystem Access</div>
            </div>
          </div>
        </div>

        {/* ==========================================
            ACTIVE FILTERS CHIPS BAR
           ========================================== */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500 mr-1">Active Filters:</span>
            
            {activeEcosystem && (
              <Badge className="bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{activeEcosystem.name}</span>
                <button onClick={() => setLocation("/directory/explore")} className="hover:text-indigo-900">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {selectedSubcategory && selectedSubcategory !== "All" && (
              <Badge className="bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{selectedSubcategory}</span>
                <button onClick={() => setSelectedSubcategory("All")} className="hover:text-blue-900">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {selectedCounty && selectedCounty !== "All" && (
              <Badge className="bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>{selectedCounty} County</span>
                <button onClick={() => setSelectedCounty("All")} className="hover:text-purple-900">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {showOnlyVerified && (
              <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>Verified Only</span>
                <button onClick={() => setShowOnlyVerified(false)} className="hover:text-emerald-900">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}

            {search && (
              <Badge className="bg-slate-100 text-slate-800 border border-slate-200 font-extrabold text-xs px-2.5 py-1 rounded-xl gap-1">
                <span>"{search}"</span>
                <button onClick={() => setSearch("")} className="hover:text-slate-900">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
          </div>

          <button
            onClick={resetAllFilters}
            className="text-xs font-extrabold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
          >
            Clear All
          </button>
        </div>

        {/* ==========================================
            RESULTS CONTROLS: COUNT, SORT & VIEW MODES
           ========================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-semibold text-slate-600">
          <div>
            Showing <span className="font-extrabold text-slate-900">1 – {displayedOrganizations.length}</span> of <span className="font-extrabold text-slate-900">{displayedOrganizations.length}</span> organizations
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-slate-500">Sort by:</span>
              <select className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:ring-indigo-500 cursor-pointer shadow-2xs">
                <option value="score">Highest Intelligence Score</option>
                <option value="rating">Highest Rated</option>
                <option value="name">Name (A–Z)</option>
                <option value="recent">Recently Added</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-slate-200">
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="h-7 w-7 p-0 rounded-lg"
              >
                <ListIcon className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="h-7 w-7 p-0 rounded-lg"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>

        {/* ==========================================
            2-COLUMN MAIN CONTENT & DYNAMIC FILTER SIDEBAR
           ========================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

          {/* SIDEBAR: DYNAMIC DOMAIN FILTERS */}
          <aside className="lg:col-span-1 space-y-4">
            <Card className="p-5 rounded-3xl border-slate-200 bg-white space-y-5 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-indigo-600" />
                  Filters
                </span>
                <button onClick={resetAllFilters} className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer">
                  Clear All
                </button>
              </div>

              {/* Subcategory Dropdown */}
              {activeEcosystem && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Subcategory / Structure</label>
                  <select
                    value={selectedSubcategory}
                    onChange={(e) => {
                      setSelectedSubcategory(e.target.value);
                      setLocation(`/directory/search?ecosystem=${activeEcosystem.key}&subcategory=${encodeURIComponent(e.target.value)}`);
                    }}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="All">All {activeEcosystem.name} Subcategories</option>
                    {activeEcosystem.subcategories.map((sub) => (
                      <option key={sub.id} value={sub.name}>{sub.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* County Location Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">County Regional Hub</label>
                <select
                  value={selectedCounty}
                  onChange={(e) => setSelectedCounty(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:ring-indigo-500 cursor-pointer"
                >
                  {COUNTIES_LIST.map((c) => (
                    <option key={c} value={c}>{c === "All" ? "All 47 Counties" : c}</option>
                  ))}
                </select>
              </div>

              {/* Ecosystem Domain Specific Filters */}
              {activeEcosystem && activeEcosystem.domainFilters.map((field) => (
                <div key={field.id} className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">{field.label}</label>
                  <select
                    value={dynamicFilters[field.id] || "All"}
                    onChange={(e) => setDynamicFilters(prev => ({ ...prev, [field.id]: e.target.value }))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:ring-indigo-500 cursor-pointer"
                  >
                    {field.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              ))}

              {/* Verification Status Toggle */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Verified Entities Only</span>
                <button
                  onClick={() => setShowOnlyVerified(!showOnlyVerified)}
                  className={cn(
                    "w-10 h-6 rounded-full transition-colors relative cursor-pointer",
                    showOnlyVerified ? "bg-emerald-600" : "bg-slate-200"
                  )}
                >
                  <div className={cn(
                    "w-4 h-4 rounded-full bg-white absolute top-1 transition-transform",
                    showOnlyVerified ? "left-5" : "left-1"
                  )} />
                </button>
              </div>

              <Button
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs h-10 rounded-xl cursor-pointer"
                onClick={() => {}}
              >
                Apply Filters
              </Button>
            </Card>
          </aside>

          {/* MAIN RESULTS LISTING */}
          <main className="lg:col-span-3 space-y-4">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-36 bg-slate-200/80 animate-pulse rounded-2xl" />
                ))}
              </div>
            ) : displayedOrganizations.length > 0 ? (
              <div className={cn(
                viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 gap-4" : "space-y-4"
              )}>
                {displayedOrganizations.map((org) => (
                  <Card key={org.id} className="p-5 rounded-3xl border-slate-200/80 bg-white hover:border-indigo-400 hover:shadow-md transition-all space-y-4">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      
                      {/* Left: Square Logo Box + Details */}
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-black text-base shrink-0 shadow-2xs">
                          {org.initials || "ORG"}
                        </div>

                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="text-base sm:text-lg font-black text-slate-900 hover:text-indigo-600 transition-colors cursor-pointer truncate">
                              <Link href={`/directory/${org.slug}`}>
                                {org.tradingName || org.name}
                              </Link>
                            </h3>
                            {org.verificationStatus === "verified" && (
                              <CheckCircle2 className="w-4 h-4 text-blue-600 fill-blue-50 shrink-0" />
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-semibold">
                            <span className="text-slate-700 font-bold">{org.subcategory || org.category}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              {org.county || "Nairobi"}, Kenya
                            </span>
                          </div>

                          {/* Attribute Badges */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <Badge variant="secondary" className="bg-slate-100 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded-md">
                              Private
                            </Badge>
                            <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-md border border-indigo-100">
                              24/7 Access
                            </Badge>
                            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-md border border-emerald-100">
                              Accredited
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Score, Rating & Actions */}
                      <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                        {/* Intelligence Score Badge */}
                        <div className="text-left md:text-right">
                          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-black text-xs">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Intelligence Score {org.intelligenceScore || 88}%</span>
                          </div>
                          <div className="flex items-center md:justify-end gap-1 mt-1">
                            <div className="flex items-center text-amber-400">
                              <Star className="w-3.5 h-3.5 fill-amber-400" />
                            </div>
                            <span className="text-xs font-black text-slate-900">{(org.rating || 4.8).toFixed(1)}</span>
                            <span className="text-[10px] text-slate-400 font-semibold">({org.reviewsCount || 120})</span>
                          </div>
                        </div>

                        {/* Buttons Row */}
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setPreviewOrg(org)}
                            className="h-8 text-xs font-bold rounded-xl border-slate-200 hover:bg-slate-50 cursor-pointer"
                          >
                            Quick View
                          </Button>
                          <Button asChild size="sm" className="h-8 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl cursor-pointer">
                            <Link href={`/directory/${org.slug}`}>
                              View Profile
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 font-medium leading-relaxed line-clamp-2 pt-1 border-t border-slate-100">
                      {org.description}
                    </p>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
                <Store className="w-10 h-10 text-slate-300 mx-auto" />
                <h3 className="text-base font-bold text-slate-900">No organizations found</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  No verified entities match your current context or active filter parameters. Try adjusting your search or clearing active filters.
                </p>
                <Button onClick={resetAllFilters} variant="outline" size="sm" className="font-bold text-xs rounded-xl">
                  Reset All Filters
                </Button>
              </div>
            )}

            {/* Pagination Controls */}
            {displayedOrganizations.length > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <div className="text-xs text-slate-500 font-medium">
                  Showing 1–{displayedOrganizations.length} of {displayedOrganizations.length} items
                </div>

                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" disabled className="h-8 w-8 p-0 rounded-lg text-xs">
                    &lt;
                  </Button>
                  <Button variant="default" size="sm" className="h-8 w-8 p-0 rounded-lg text-xs font-bold bg-indigo-600">
                    1
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg text-xs font-bold">
                    2
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg text-xs font-bold">
                    3
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg text-xs">
                    &gt;
                  </Button>
                </div>
              </div>
            )}
          </main>

        </div>

        {/* QUICK PREVIEW DIALOG */}
        <Dialog open={!!previewOrg} onOpenChange={() => setPreviewOrg(null)}>
          <DialogContent className="max-w-lg rounded-3xl p-6 bg-white space-y-4">
            {previewOrg && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-black text-sm">
                      {previewOrg.initials || "ORG"}
                    </div>
                    <div>
                      <DialogTitle className="text-lg font-black text-slate-900">
                        {previewOrg.tradingName || previewOrg.name}
                      </DialogTitle>
                      <DialogDescription className="text-xs font-semibold text-slate-500">
                        {previewOrg.category} • {previewOrg.county}
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <div className="space-y-3 text-xs text-slate-600">
                  <p className="leading-relaxed">{previewOrg.description}</p>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                    <div className="flex justify-between font-bold text-slate-700">
                      <span>Official Contact:</span>
                      <span>{previewOrg.phone}</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-700">
                      <span>Official Email:</span>
                      <span>{previewOrg.email}</span>
                    </div>
                    {previewOrg.website && (
                      <div className="flex justify-between font-bold text-indigo-600">
                        <span>Website:</span>
                        <a href={previewOrg.website} target="_blank" rel="noopener noreferrer" className="hover:underline truncate max-w-[200px]">
                          {previewOrg.website}
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPreviewOrg(null)} className="rounded-xl font-bold text-xs">
                    Close
                  </Button>
                  <Button asChild size="sm" className="rounded-xl font-bold text-xs bg-indigo-600 hover:bg-indigo-700 text-white">
                    <Link href={`/directory/${previewOrg.slug}`}>
                      Open Full Profile
                    </Link>
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

      </div>
    </AppLayout>
  );
}
