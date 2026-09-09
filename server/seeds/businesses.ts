import { getDb } from "../db";
import { businessProfiles, businessServiceOfferings, businessFeedback, organizations } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { findLikelyExistingOrganization } from "../lib/organizationDedup";

export const SAMPLE_BUSINESSES = [
  {
    name: "Haki Navigator Platform",
    tradingName: "Haki Navigator Legal & Civic Tech",
    slug: "haki-navigator",
    logoUrl: "/haki-logo.svg",
    primaryColor: "#002B49",
    secondaryColor: "#2E8B3D",
    accentColor: "#0284C7",
    coverImageUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80",
    industry: "Civic Technology & Legal Intelligence",
    category: "Legal & Governance",
    subcategory: "Public Navigation & Civic Technology",
    area: "Nairobi CBD & Digital Infrastructure",
    county: "Nairobi",
    town: "Nairobi",
    physicalAddress: "Haki Navigator Secretariat, Upper Hill & Digital Cloud Infrastructure, Nairobi",
    googleMapsUrl: "https://maps.google.com/?q=-1.286389,36.817223",
    description: "Haki Navigator is Kenya's premier civic and legal navigation intelligence platform, turning complex institutional procedures, statutory requirements, public participation consultations, and legal aid rights into transparent, verified step-by-step guidance.",
    yearEstablished: 2024,
    ownership: "Civic Technology Secretariat",
    companySize: "50-200 Contributors",
    registrationStatus: "Verified Platform (Ministry of ICT & BRS Verified)",
    verificationStatus: "verified",
    claimStatus: "verified",
    contactEmail: "hakinavigator@gmail.com",
    contactPhone: "+254 700 000 000",
    websiteUrl: "https://hakinavigator.org",
    socialLinks: {
      twitter: "https://x.com/hakinavigator",
      linkedin: "https://linkedin.com/company/haki-navigator",
      facebook: "https://facebook.com/hakinavigator",
      whatsapp: "+254700000000",
    },
    servicesOffered: [
      "Step-by-Step Institutional Journey Navigation",
      "Statutory Public Notice & Announcement Tracking",
      "CIPE Civic Intelligence & Public Participation Engine",
      "Verified Business & Partner Directory",
      "Offline Knowledge & Service Navigation Packs"
    ],
    productsOffered: [
      "Haki Navigator Web App",
      "Ask Haki AI Assistant",
      "Public Notice Intelligence Board",
      "CIPE Civic Participation Portal"
    ],
    brandsCarried: ["Haki Navigator", "Ask Haki Guide", "CIPE Civic Engine", "CKM Knowledge Base"],
    specializations: ["Civic Guidance", "Legal Aid Navigation", "Public Consultations", "Statutory Announcements"],
    pricingInfo: "Free public service. Fully accessible to all citizens and organizations.",
    operatingHours: "Mon-Sun: 24 Hours (Digital Platform Always Online)",
    deliveryOptions: ["Web Application", "Mobile PWA", "Offline Knowledge Packs", "SMS / USSD Gateway"],
    paymentMethods: ["Free Public Platform"],
    accessibilityInfo: "Full WCAG AA compliance, screen reader optimized, Swahili & English translation, offline mode.",
    languagesSpoken: ["English", "Swahili"],
    headquarters: "Upper Hill, Nairobi, Kenya",
    branches: [
      { name: "Nairobi Digital Secretariat", address: "Upper Hill Digital Hub", town: "Nairobi", phone: "+254 700 000 000" },
      { name: "Mombasa Regional Desk", address: "Huduma Center Desk", town: "Mombasa", phone: "+254 700 000 001" },
      { name: "Kisumu Regional Desk", address: "Mega City Civic Hub", town: "Kisumu", phone: "+254 700 000 002" }
    ],
    cxMetrics: {
      issueResolutionRate: 98.5,
      avgResponseSpeed: "Instant AI & < 1 Hour Support",
      serviceClarityScore: 4.9,
      staffHelpfulnessScore: 4.9,
      easeOfAccessScore: 5.0,
      digitalAvailabilityScore: 5.0,
      avgVisitsRequired: 1.0,
      unexpectedRequirementsRate: 0.5,
      csatScore: 98,
      reliabilityScore: 99,
      accessibilityScore: 98,
      experienceScore: 98
    },
    performanceMetrics: {
      avgResponseTime: "< 1 second for AI guidance",
      avgProcessingTime: "Instant digital navigation",
      resolutionRate: "98.5%",
      reliabilityScore: 99,
      transparencyScore: 100,
      digitalMaturity: "Level 5.0 - Full Civic Digital Twin",
      serviceQualityScore: 99,
      demandTrends: "+45% MoM Active Users",
      peakUsageTimes: "Daily 8 AM - 8 PM"
    },
    relationships: [
      { targetOrgName: "Huduma Kenya Secretariat", relationshipType: "Partners With", notes: "Public service process verification" },
      { targetOrgName: "Law Society of Kenya", relationshipType: "Collaborates With", notes: "Legal aid pro-bono advocate integration" },
      { targetOrgName: "Business Registration Service", relationshipType: "Integrates With", notes: "Entity verification cross-checks" }
    ],
    industryPosition: "National Civic & Legal Navigation Platform",
    marketsServed: ["Kenyan Citizens", "SMEs & Businesses", "Legal Aid Seekers", "Public Institutions"],
    procurementEligibility: "Verified Civic Tech Platform",
    faqs: [
      { question: "What is Haki Navigator?", answer: "Haki Navigator is Kenya's comprehensive civic and legal navigation platform that guides citizens and businesses step-by-step through official administrative procedures, statutory public notices, and legal rights." },
      { question: "Is Haki Navigator free to use?", answer: "Yes! Haki Navigator is completely free for all citizens, business owners, and legal aid seekers." }
    ],
    rating: 5.0,
    reviewCount: 520
  },
  {
    name: "SafBuild Construction & Supplies",
      tradingName: "SafBuild Ltd",
      slug: "safbuild-construction",
      logoUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b7?w=200&auto=format&fit=crop&q=80",
      primaryColor: "#d97706",
      secondaryColor: "#78350f",
      accentColor: "#b45309",
      coverImageUrl: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&q=80",
      industry: "Construction & Engineering",
      category: "Construction",
      subcategory: "Building Material Suppliers",
      area: "Embakasi Industrial Zone",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Plot 42, Airport North Road, Embakasi, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.3214,36.8912",
      description: "SafBuild is a premier Kenyan supplier of structural steel, cement, roofing sheets, timber, and high-grade construction materials. Servicing both large-scale civil contractors and individual home builders nationwide with guaranteed quality certification.",
      yearEstablished: 2012,
      ownership: "Private Limited",
      companySize: "51-200 employees",
      registrationStatus: "Registered (NCBA / Registrar of Companies)",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "sales@safbuild.co.ke",
      contactPhone: "+254 722 100 200",
      websiteUrl: "https://safbuild.co.ke",
      socialLinks: {
        linkedin: "https://linkedin.com/company/safbuild-kenya",
        facebook: "https://facebook.com/safbuildkenya",
        whatsapp: "+254 722 100 200",
      },
      servicesOffered: [
        "Bulk Building Materials Delivery",
        "Structural Steel Cutting & Bending",
        "Roofing Sheet Custom Length Rolling",
        "On-Site Material Quality Testing",
        "Bill of Quantities (BOQ) Estimations"
      ],
      productsOffered: [
        "Simba & Bamburi Cement (32.5 / 42.5)",
        "TMT Deformed Steel Bars (8mm - 32mm)",
        "Pre-painted Corrugated Roofing Sheets",
        "Treated Cypress & Pine Timber",
        "Paving Blocks (Cabro) & Hollow Blocks"
      ],
      brandsCarried: ["Bamburi Cement", "Mabati Rolling Mills (MRM)", "Apex Steel", "Savannah Cement"],
      specializations: ["Commercial Building Supplies", "Civil Infrastructure Materials", "Residential Structural Supplies"],
      pricingInfo: "Wholesale & retail pricing available. Special bulk discounts for orders over 10 metric tonnes.",
      operatingHours: "Mon-Fri: 7:30 AM - 5:30 PM, Sat: 8:00 AM - 2:00 PM",
      deliveryOptions: ["Same-Day Nairobi Delivery", "County Fleet Shipping", "On-Site Offloading Crane Service"],
      paymentMethods: ["M-Pesa Paybill", "Bank Transfer (RTGS)", "Company Cheque", "Visa / Mastercard"],
      accessibilityInfo: "Wheelchair accessible loading bay, ramp access to main office, spacious customer parking.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "Embakasi Industrial Zone, Nairobi",
      branchLocations: [
        { name: "SafBuild Nairobi HQ", address: "Airport North Road, Embakasi", town: "Nairobi", phone: "+254 722 100 200" },
        { name: "SafBuild Syokimau Yard", address: "Mombasa Road near Gateway Mall", town: "Machakos", phone: "+254 733 100 201" },
        { name: "SafBuild Thika Branch", address: "Garissa Road near Ananas Mall", town: "Thika", phone: "+254 722 100 202" }
      ],
      serviceCoverageAreas: ["Nairobi", "Kiambu", "Machakos", "Kajiado", "Nakuru", "Mombasa"],
      licenses: ["NCA Registered Material Supplier #SUP-4821", "NEMA Transport Clearance"],
      certifications: ["KEBS Standardization Mark (Diamond Mark of Quality)", "ISO 9001:2015 Quality Management"],
      accreditations: ["Kenya Association of Manufacturers (KAM)", "Architects & Quantity Surveyors Guild"],
      awards: ["Top Construction Supplier Excellence Award 2024"],
      memberships: ["Kenya National Chamber of Commerce & Industry (KNCCI)"],
      faqs: [
        { question: "Do you deliver materials outside Nairobi?", answer: "Yes, we operate a dedicated fleet delivering across all 47 counties in Kenya." },
        { question: "Can I request custom roofing sheet lengths?", answer: "Absolutely. We provide custom profile length cutting on-site or pre-delivered to your project specs." }
      ],
      rating: 4.8,
      reviewCount: 38
    },
    {
      name: "Muthokonjo Paints & Cement Ltd",
      tradingName: "Muthokonjo Paints & Cement",
      slug: "muthokonjo-paints-cement",
      logoUrl: "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=200&auto=format&fit=crop&q=80",
      primaryColor: "#002B49",
      secondaryColor: "#15803D",
      accentColor: "#2563EB",
      coverImageUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b2?auto=format&fit=crop&w=1200&q=80",
      industry: "Manufacturing & Construction",
      category: "Construction",
      subcategory: "Building Materials & Paints",
      area: "Mombasa Road & Nationwide",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Mombasa Road, Industrial Complex, Nairobi, Kenya",
      googleMapsUrl: "https://maps.google.com/?q=-1.3200,36.8500",
      description: "Muthokonjo Paints & Cement is a leading Kenyan manufacturer of high quality paint, cement and allied building solutions. For over 70 years, we have been building stronger communities through innovative, durable and affordable products.",
      yearEstablished: 1950,
      registrationNo: "C. 6293",
      ownership: "Kenyan Owned",
      companySize: "500+ employees",
      registrationStatus: "Registered with CAC / BRS",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "info@muthokonjo.co.ke",
      contactPhone: "0722 123 456",
      websiteUrl: "https://www.muthokonjo.co.ke",
      socialLinks: {
        facebook: "https://facebook.com/muthokonjo",
        instagram: "https://instagram.com/muthokonjopaints",
        twitter: "https://x.com/muthokonjo",
        linkedin: "https://linkedin.com/company/muthokonjo",
        youtube: "https://youtube.com/c/muthokonjo",
        whatsapp: "254722123456"
      },
      servicesOffered: [
        "Cement (Strong. Durable. Trusted.)",
        "Emulsion Paints (Premium quality interior & exterior paints)",
        "Decorative Finishes (Textured & decorative wall finishes)",
        "Waterproofing (Advanced waterproofing solutions)",
        "Sealants & Additives (Construction chemicals & additives)",
        "Computerised Paint Color Matching & Tinting",
        "On-Site Technical Consultations",
        "Contractor Express Delivery"
      ],
      productsOffered: [
        "Muthokonjo Cement 50kg (Build for Generations)",
        "Muthokonjo Silk Vinyl Premium Emulsion Paint",
        "Muthokonjo Weather Guard Exterior Emulsion Paint",
        "Wall Putty & Plaster Finish",
        "Muthokonjo Waterproofing Sealants & Chemicals"
      ],
      brandsCarried: ["Muthokonjo Cement", "Silk Vinyl", "Weather Guard", "Muthokonjo Shield", "Muthokonjo Bond"],
      specializations: ["Portland Pozzolana Cement", "Interior & Exterior Paints", "Structural Waterproofing", "Tile Adhesives"],
      pricingInfo: "Wholesale, distributor, and contractor pricing tiers available.",
      operatingHours: "Mon - Sat: 8:00 AM - 5:00 PM, Sun: Closed",
      deliveryOptions: ["Factory Direct Truck Delivery", "Depot Express Delivery", "Store Pickup"],
      paymentMethods: ["M-Pesa Paybill / Buy Goods", "Credit Card", "EFT / Bank Cheque"],
      accessibilityInfo: "Ramp accessible showrooms and wheelchair friendly customer service desks.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "Mombasa Road, Nairobi",
      branchLocations: [
        { name: "Head Office & Factory", address: "Mombasa Road", town: "Nairobi", phone: "0722 123 456", hours: "Open • Closes 5:00 PM" },
        { name: "Donholm Depot", address: "Donholm", town: "Nairobi", phone: "0722 123 457", hours: "Open • Closes 5:00 PM" },
        { name: "Ruiru Depot", address: "Eastern Bypass Junction", town: "Kiambu", phone: "0722 123 458", hours: "Open • Closes 5:00 PM" },
        { name: "Mombasa Depot", address: "Mombasa Road, Changamwe", town: "Mombasa", phone: "0722 123 459", hours: "Open • Closes 5:00 PM" }
      ],
      serviceCoverageAreas: ["Nairobi", "Kiambu", "Machakos", "Nakuru", "Mombasa", "Kisumu", "Eldoret", "Countywide"],
      licenses: ["KEBS Quality Diamond Mark #9821", "County Manufacturing Permit #NBI/MFG/2026/0412"],
      certifications: ["ISO 9001:2015 Quality Management", "KEBS Standardized Cement & Paint Certification"],
      accreditations: ["Kenya Association of Manufacturers (KAM)", "National Construction Authority (NCA) Registered Supplier"],
      awards: ["Best Kenyan Manufacturer of Building Materials 2024", "Pivotal Quality Award 2023"],
      memberships: ["KAM", "KNCCI", "Kenya Green Building Society"],
      faqs: [
        { question: "What types of cement do you manufacture?", answer: "We manufacture 32.5R and 42.5N Portland Pozzolana Cement suitable for masonry, residential structural foundations, and mega infrastructure projects." },
        { question: "Where can I buy Muthokonjo products near me?", answer: "We have over 15 regional depots and 500+ authorized dealers nationwide across Kenya." },
        { question: "How do I waterproof my house?", answer: "Use Muthokonjo Waterproofing Additive in your cement mortar and coat roof slabs or wet areas with Muthokonjo Liquid Proof Shield." },
        { question: "Do you offer bulk discounts?", answer: "Yes, registered contractors, hardware stores, and real estate developers receive tiered wholesale discounts via our commercial desk." }
      ],
      rating: 4.6,
      reviewCount: 820,
      trustScore: 92,
      stats: {
        productCategories: 8,
        productsCount: "42+",
        branchesCount: "15+",
        dealersCount: "500+"
      },
      intelligenceMetrics: {
        profileViews: 12450,
        profileViewsTrend: "+18%",
        journeyReferrals: 3240,
        journeyReferralsTrend: "+22%",
        websiteClicks: 1105,
        websiteClicksTrend: "+15%",
        phoneCalls: 870,
        phoneCallsTrend: "+12%",
        whatsappClicks: 2231,
        whatsappClicksTrend: "+25%",
        directionRequests: 1540,
        directionRequestsTrend: "+17%"
      },
      popularServices: [
        { name: "Cement (All Types)", requests: "4,120 requests" },
        { name: "Silk Vinyl Paint", requests: "3,210 requests" },
        { name: "Weather Guard Paint", requests: "2,870 requests" },
        { name: "Wall Putty", requests: "1,950 requests" },
        { name: "Waterproofing Solutions", requests: "1,430 requests" }
      ],
      humanJourneys: [
        { title: "Build a House", desc: "Complete guidance from planning to finishing", slug: "build-house" },
        { title: "Renovate a Home", desc: "Step-by-step renovation made easy", slug: "renovate-home" },
        { title: "Start Construction Business", desc: "Start, register & grow your business", slug: "start-construction" },
        { title: "Buy Building Materials", desc: "Find quality materials near you", slug: "buy-materials" },
        { title: "Waterproof Your Property", desc: "Protect your property", slug: "waterproof-property" }
      ]
    },
    {
      name: "Safaricom PLC",
      tradingName: "Safaricom",
      slug: "safaricom-plc",
      logoUrl: "https://images.unsplash.com/photo-1563986768609-322da13575f3?w=200&auto=format&fit=crop&q=80",
      industry: "Telecommunications & Financial Tech",
      category: "Technology",
      subcategory: "ICT & Software Companies",
      area: "Westlands",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "HQ1 Safaricom House, Waiyaki Way, Westlands, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.2642,36.7865",
      description: "Safaricom PLC is the leading telecommunications provider and fintech pioneer in East Africa. Powering M-Pesa mobile money, high-speed Fibre-to-the-Business, enterprise cloud hosting, IoT solutions, and digital transformation for millions of businesses.",
      yearEstablished: 1997,
      ownership: "Public Listed (NSE: SCOM)",
      companySize: "5000+ employees",
      registrationStatus: "Licensed (CAK / CBK)",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "customercare@safaricom.co.ke",
      contactPhone: "+254 722 000 000 / 100",
      websiteUrl: "https://safaricom.co.ke",
      socialLinks: {
        twitter: "https://twitter.com/SafaricomPLC",
        linkedin: "https://linkedin.com/company/safaricom",
        facebook: "https://facebook.com/SafaricomPLC",
        whatsapp: "+254 722 000 000"
      },
      servicesOffered: [
        "M-Pesa Business Till & Paybill Services",
        "Safaricom Business Fibre Internet & LTE",
        "Enterprise Cloud & Cybersecurity Solutions",
        "Bulk SMS & USSD API Integration",
        "M-Pesa API & Daraja Fintech Platform"
      ],
      productsOffered: [
        "M-Pesa Business App & Till Numbers",
        "Safaricom 5G Business Routers",
        "Microsoft 365 Enterprise Bundles",
        "Safaricom Cloud Server Hosting"
      ],
      brandsCarried: ["M-Pesa", "Daraja API", "Safaricom Fibre", "Lipa na M-Pesa", "Fuliza for Business"],
      specializations: ["Mobile Financial Services", "Telecommunications Infrastructure", "Cloud & Cyber Security"],
      pricingInfo: "Transparent tariff plans for small businesses, SMEs, and corporate enterprises.",
      operatingHours: "Customer Care: 24/7, Retail Shops: Mon-Sat 8:00 AM - 6:00 PM",
      deliveryOptions: ["Digital Instant Activation", "On-site Technician Fiber Installation"],
      paymentMethods: ["M-Pesa", "Direct Debit", "Bank Transfer"],
      accessibilityInfo: "Fully accessible facilities, dedicated sign language support in flagship shops, braille statements available.",
      languagesSpoken: ["English", "Swahili", "Sign Language"],
      headquarters: "Safaricom House, Waiyaki Way, Westlands, Nairobi",
      branchLocations: [
        { name: "Safaricom Shop Westlands HQ", address: "Waiyaki Way", town: "Nairobi", phone: "+254 722 000 000" },
        { name: "Safaricom Shop CBD I&M", address: "I&M Bank House, Banda Street", town: "Nairobi", phone: "+254 722 000 000" },
        { name: "Safaricom Shop Nyali", address: "City Mall Nyali", town: "Mombasa", phone: "+254 722 000 000" },
        { name: "Safaricom Shop Kisumu", address: "Mega City Mall", town: "Kisumu", phone: "+254 722 000 000" }
      ],
      serviceCoverageAreas: ["Nationwide (All 47 Counties)"],
      licenses: ["Communications Authority of Kenya (CAK) Telecom License", "Central Bank of Kenya (CBK) Payment System Provider License"],
      certifications: ["ISO 27001 Information Security Management", "PCI-DSS Level 1 Fintech Compliance"],
      accreditations: ["GSMA Mobile Money Certified Provider"],
      awards: ["Best Telecommunications Operator Africa 2024", "Fintech Innovation Pioneer Award"],
      memberships: ["GSMA", "KEPSA", "Kenya Association of Manufacturers"],
      faqs: [
        { question: "How do I register a Lipa Na M-Pesa Till Number for my business?", answer: "Apply online at m-pesaforbusiness.co.ke or visit any Safaricom Care Centre with your Business Registration Certificate, KRA PIN, and Director IDs." },
        { question: "What internet speeds are available for Safaricom Business Fibre?", answer: "Packages range from 20 Mbps up to 1 Gbps dedicated high-speed fiber." }
      ],
      rating: 4.9,
      reviewCount: 312
    },
    {
      name: "KCB Bank Kenya Limited",
      tradingName: "KCB Bank",
      slug: "kcb-bank-kenya",
      logoUrl: "https://images.unsplash.com/photo-1501167786227-4cba60f6d58f?w=200&auto=format&fit=crop&q=80",
      industry: "Financial Services & Banking",
      category: "Finance",
      subcategory: "Banks",
      area: "CBD Central",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Kencom House, Moi Avenue, Nairobi CBD",
      googleMapsUrl: "https://maps.google.com/?q=-1.2856,36.8241",
      description: "KCB Bank Kenya is the largest commercial banking network in East Africa. Providing full-suite corporate and SME banking, trade finance, business asset financing, mortgages, treasury management, and digital business solutions across hundreds of branches.",
      yearEstablished: 1896,
      ownership: "Public Listed (NSE: KCB)",
      companySize: "5000+ employees",
      registrationStatus: "Licensed (Central Bank of Kenya)",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "contactus@kcbgroup.com",
      contactPhone: "+254 711 087 000 / +254 732 187 000",
      websiteUrl: "https://ke.kcbgroup.com",
      socialLinks: {
        twitter: "https://twitter.com/KCBBankKenya",
        linkedin: "https://linkedin.com/company/kcb-bank-kenya",
        facebook: "https://facebook.com/kcbgroup",
        whatsapp: "+254 711 087 000"
      },
      servicesOffered: [
        "Business Account Opening & Cash Management",
        "SME Working Capital & Asset Financing Loans",
        "Trade Finance (Letters of Credit & Bank Guarantees)",
        "Merchant Payment Processing & POS Terminals",
        "KCB Biashara Club Mentorship & Networking"
      ],
      productsOffered: [
        "KCB Business Current Account",
        "KCB VOOMA Merchant Paybill",
        "Biashara Smart Loan",
        "KCB Commercial Mortgage"
      ],
      brandsCarried: ["KCB Biashara Club", "KCB VOOMA", "KCB M-Pesa", "KCB Foundation"],
      specializations: ["Agribusiness Financing", "Infrastructure Trade Finance", "SME Capacity Development"],
      pricingInfo: "Standard CBK regulated tariffs, zero monthly maintenance fee options for growing businesses.",
      operatingHours: "Mon-Fri: 8:30 AM - 4:00 PM, Sat: 8:30 AM - 12:00 PM",
      deliveryOptions: ["Digital iBank Online Portal", "KCB Mobile App", "Branch Counter Service"],
      paymentMethods: ["RTGS / EFT", "M-Pesa", "SWIFT Wire", "Cash"],
      accessibilityInfo: "Wheelchair ramps, low-counter teller desks, priority service for seniors and persons with disabilities.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "Kencom House, Moi Avenue, Nairobi",
      branchLocations: [
        { name: "Kencom HQ Branch", address: "Moi Avenue", town: "Nairobi", phone: "+254 711 087 000" },
        { name: "KCB Industrial Area Branch", address: "Enterprise Road", town: "Nairobi", phone: "+254 711 087 010" },
        { name: "KCB Thika Branch", address: "Commercial Street", town: "Thika", phone: "+254 711 087 020" },
        { name: "KCB Treasury Square", address: "Treasury Square", town: "Mombasa", phone: "+254 711 087 030" }
      ],
      serviceCoverageAreas: ["Nationwide (200+ Branches across all 47 counties)"],
      licenses: ["Central Bank of Kenya (CBK) Banking License #002"],
      certifications: ["ISO 27001 Certified Banking Network"],
      accreditations: ["Kenya Bankers Association (KBA) Member"],
      awards: ["Best SME Bank Kenya 2024", "Green Financing Bank of the Year"],
      memberships: ["KBA", "East African Business Council"],
      faqs: [
        { question: "What documents are required to open a business account with KCB?", answer: "Certificate of Incorporation/Registration, Business KRA PIN, KRA PINs & IDs of Directors, CR12 form, and Board Resolution." }
      ],
      rating: 4.8,
      reviewCount: 180
    },
    {
      name: "Crown Paints Kenya PLC",
      tradingName: "Crown Paints",
      slug: "crown-paints-kenya",
      logoUrl: "https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=200&auto=format&fit=crop&q=80",
      industry: "Manufacturing & Chemicals",
      category: "Manufacturing",
      subcategory: "Manufacturers",
      area: "Industrial Area",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Likoni Road, Industrial Area, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.3089,36.8456",
      description: "Crown Paints Kenya PLC is the region's largest paint manufacturer. Manufacturing premium architectural finishes, industrial coatings, automotive refinishes, and waterproofing solutions for commercial developments and private homes.",
      yearEstablished: 1958,
      ownership: "Public Listed (NSE: CRWN)",
      companySize: "501-1000 employees",
      registrationStatus: "Licensed Manufacturer",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "info@crownpaints.co.ke",
      contactPhone: "+254 20 653 3604 / +254 703 060 000",
      websiteUrl: "https://crownpaints.co.ke",
      socialLinks: {
        twitter: "https://twitter.com/CrownPaintsKE",
        linkedin: "https://linkedin.com/company/crown-paints-kenya-plc",
        facebook: "https://facebook.com/CrownPaintsKenya"
      },
      servicesOffered: [
        "Color Specification & Architectural Advisory",
        "Industrial Coating Application Inspection",
        "Painter Training & Certification Academy",
        "Custom Industrial Color Formulation"
      ],
      productsOffered: [
        "Crown Permacote Ultra with Teflon",
        "Crown Silk & Matt Emulsion Paints",
        "Crown Ruff N Tuff Textured Finishes",
        "Crown Epoxy Floor & Roof Waterproofing"
      ],
      brandsCarried: ["Crown Permacote", "Crown Silk", "Crown Ruff N Tuff", "Crown Decorator"],
      specializations: ["Anti-Bacterial Healthcare Coatings", "Industrial Epoxy", "Automotive Refinishes"],
      pricingInfo: "Direct manufacturer pricing for approved distributors and commercial developers.",
      operatingHours: "Mon-Fri: 8:00 AM - 5:00 PM, Sat: 8:00 AM - 1:00 PM",
      deliveryOptions: ["Factory Direct Logistics Fleet", "Distributor Network Pickup"],
      paymentMethods: ["Bank Transfer", "M-Pesa Paybill", "Cheque"],
      accessibilityInfo: "Accessible showrooms and head office customer area.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "Likoni Road, Industrial Area, Nairobi",
      branchLocations: [
        { name: "Crown Paints Factory & Showroom", address: "Likoni Road", town: "Nairobi", phone: "+254 703 060 000" },
        { name: "Crown Decorator Centre Westlands", address: "Muthithi Road", town: "Nairobi", phone: "+254 703 060 010" },
        { name: "Crown Depot Kisumu", address: "Lower Station Road", town: "Kisumu", phone: "+254 703 060 020" }
      ],
      serviceCoverageAreas: ["Kenya", "Uganda", "Tanzania", "Rwanda"],
      licenses: ["KEBS Diamond Mark of Quality", "NEMA Chemical Manufacturing Permit"],
      certifications: ["ISO 9001:2015", "ISO 14001:2015 Environmental Standard"],
      accreditations: ["Kenya Association of Manufacturers (KAM)"],
      awards: ["East Africa Manufacturer of the Year 2023"],
      memberships: ["KAM", "Architects Association of Kenya"],
      faqs: [
        { question: "What is the coverage rate for Crown Permacote?", answer: "Crown Permacote covers approximately 12-14 square meters per liter depending on substrate porosity." }
      ],
      rating: 4.9,
      reviewCount: 95
    },
    {
      name: "AAR Hospital Kiambu Road",
      tradingName: "AAR Hospital",
      slug: "aar-hospital",
      logoUrl: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=200&auto=format&fit=crop&q=80",
      industry: "Healthcare & Medical Services",
      category: "Healthcare",
      subcategory: "Hospitals and clinics",
      area: "Kiambu Road",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Muthaiga North, Kiambu Road, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.2367,36.8421",
      description: "AAR Hospital is a ultra-modern 140-bed level 5 tertiary hospital. Equipped with 24/7 accident & emergency trauma center, critical care ICU/HDUS, modular surgical operating theatres, renal dialysis unit, and comprehensive maternal-child care.",
      yearEstablished: 2021,
      ownership: "Private Limited",
      companySize: "201-500 employees",
      registrationStatus: "Licensed (KMPDC / Ministry of Health)",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "info@aarhospital.com",
      contactPhone: "+254 793 410 800 / +254 730 655 000",
      websiteUrl: "https://aarhospital.com",
      socialLinks: {
        twitter: "https://twitter.com/AARHospital",
        linkedin: "https://linkedin.com/company/aar-hospital",
        facebook: "https://facebook.com/AARHospital"
      },
      servicesOffered: [
        "24/7 Accident & Emergency Trauma Care",
        "Outpatient & Specialist Clinics (Pediatrics, OB-GYN, Cardiology)",
        "Inpatient Wards & Executive Suites",
        "Advanced Radiology (CT Scan, MRI, Ultrasound, X-Ray)",
        "Dialysis & Oncology Day Care"
      ],
      productsOffered: ["Comprehensive Wellness Health Checks", "Maternity Delivery Packages", "Executive Health Screenings"],
      brandsCarried: ["AAR Healthcare", "AAR Insurance Partner"],
      specializations: ["Trauma Surgery", "Critical Care Medicine", "Minimal Access Laparoscopic Surgery"],
      pricingInfo: "Transparent fixed cost packages for surgeries and maternity; accepted by all major insurance providers.",
      operatingHours: "Emergency & Inpatient: 24/7 / 365 days. Outpatient Clinics: Mon-Sun 7:00 AM - 8:00 PM",
      deliveryOptions: ["24/7 Ambulance Response", "Pharmacy Home Delivery"],
      paymentMethods: ["SHA / NHIF", "All Private Health Insurance (Jubilee, APA, Britam, UAP)", "M-Pesa", "Credit Card"],
      accessibilityInfo: "Fully wheel-chair accessible, broad elevators, specialized patient transport hoist, accessible rest facilities.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "Kiambu Road, Nairobi",
      branchLocations: [
        { name: "AAR Hospital Main Campus", address: "Kiambu Road", town: "Nairobi", phone: "+254 793 410 800" },
        { name: "AAR Outpatient Clinic Williamson House", address: "Ngong Road", town: "Nairobi", phone: "+254 730 655 100" },
        { name: "AAR Clinic Sarit Centre", address: "Sarit Centre, Westlands", town: "Nairobi", phone: "+254 730 655 200" }
      ],
      serviceCoverageAreas: ["Nairobi Metro", "Kiambu", "Machakos"],
      licenses: ["Kenya Medical Practitioners and Dentists Council (KMPDC) License #HOSP-892"],
      certifications: ["SafeCare Level 5 Quality Accreditation", "Radiation Protection Board Approval"],
      accreditations: ["Kenya Hospital Association"],
      awards: ["Modern Healthcare Facility of the Year 2023"],
      memberships: ["Kenya Healthcare Federation (KHF)"],
      faqs: [
        { question: "Is the emergency department open 24 hours?", answer: "Yes, our Accident & Emergency Trauma Unit is fully staffed with emergency physicians 24 hours a day, 365 days a year." }
      ],
      rating: 4.9,
      reviewCount: 142
    },
    {
      name: "Strathmore University",
      tradingName: "Strathmore",
      slug: "strathmore-university",
      logoUrl: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=200&auto=format&fit=crop&q=80",
      industry: "Education & Research",
      category: "Education",
      subcategory: "Schools and universities",
      area: "Madaraka",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Ole Sangale Road, Madaraka Estate, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.3094,36.8126",
      description: "Strathmore University is a top-ranked chartered private university in Kenya renowned for academic excellence in Business Administration, Information Technology, Law, Mathematical Sciences, and Executive Leadership Education.",
      yearEstablished: 1961,
      ownership: "Non-Profit Private Institution",
      companySize: "501-1000 employees",
      registrationStatus: "Chartered University (CUE Kenya)",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "admissions@strathmore.edu",
      contactPhone: "+254 703 034 000 / +254 730 734 000",
      websiteUrl: "https://strathmore.edu",
      socialLinks: {
        twitter: "https://twitter.com/StrathU",
        linkedin: "https://linkedin.com/school/strathmore-university",
        facebook: "https://facebook.com/StrathmoreUniversity"
      },
      servicesOffered: [
        "Undergraduate & Postgraduate Degree Programs",
        "Strathmore Business School Executive MBA & Leadership",
        "iLabAfrica Tech Incubator & AI Research Lab",
        "Professional Accountancy Courses (CPA, ACCA, CFA)",
        "Corporate Custom Training & Advisory Services"
      ],
      productsOffered: ["Bachelor of Business Science", "Bachelor of Laws (LL.B)", "MSc in Data Science & Analytics", "Executive Education Certificates"],
      brandsCarried: ["Strathmore Business School (SBS)", "iLabAfrica", "Strathmore Law School"],
      specializations: ["Fintech & Business Analytics", "Corporate Governance & Ethics", "Commercial Law"],
      pricingInfo: "Tuition fees listed per semester; flexible installment plans and merit scholarships available.",
      operatingHours: "Mon-Fri: 8:00 AM - 6:00 PM, Sat: 8:00 AM - 1:00 PM",
      deliveryOptions: ["On-Campus Full-Time", "Executive Evening & Weekend", "e-Learning Online Portal"],
      paymentMethods: ["M-Pesa Paybill", "Bank Deposit", "Credit Card", "Helb / Student Loans"],
      accessibilityInfo: "Eco-friendly green campus with universal ramp access, automated campus lifts, and accessible lecture theaters.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "Ole Sangale Road, Madaraka, Nairobi",
      branchLocations: [
        { name: "Strathmore University Main Campus", address: "Ole Sangale Rd, Madaraka", town: "Nairobi", phone: "+254 703 034 000" }
      ],
      serviceCoverageAreas: ["Kenya", "East & Central Africa"],
      licenses: ["Commission for University Education (CUE) Charter #CUE/008"],
      certifications: ["EQUIS / AACSB Business School Candidate Accreditation"],
      accreditations: ["Law Society of Kenya (LSK) Approved Law School", "KASNEB Accredited Centre"],
      awards: ["Best Private University East Africa 2023", "Top Green Campus Energy Award"],
      memberships: ["Association of African Universities (AAU)", "Inter-University Council for East Africa"],
      faqs: [
        { question: "When are the intakes for undergraduate programs?", answer: "Strathmore admits students three times a year: January, May, and September intakes." }
      ],
      rating: 4.9,
      reviewCount: 210
    },
    {
      name: "Anjarwalla & Khanna (A&K) Advocates",
      tradingName: "ALN Kenya | A&K",
      slug: "anjarwalla-khanna-advocates",
      logoUrl: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=200&auto=format&fit=crop&q=80",
      industry: "Legal & Professional Advisory",
      category: "Legal",
      subcategory: "Law firms",
      area: "Westlands",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "ALN House, 3rd Floor, 9 Riverside Drive, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.2721,36.7981",
      description: "Anjarwalla & Khanna (A&K) is Kenya's largest full-service corporate law firm and founding member of ALN. Advising multinationals, financial institutions, private equity firms, and government bodies on complex cross-border transactions, M&A, tax, and dispute resolution.",
      yearEstablished: 1954,
      ownership: "Partnership",
      companySize: "201-500 employees",
      registrationStatus: "Registered Law Firm (LSK)",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "info@aabr.com / legal@aln.africa",
      contactPhone: "+254 703 032 000 / +254 20 364 0000",
      websiteUrl: "https://aabr.com",
      socialLinks: {
        linkedin: "https://linkedin.com/company/anjarwalla-&-khanna",
        twitter: "https://twitter.com/AKAdvocates"
      },
      servicesOffered: [
        "Corporate M&A and Joint Ventures",
        "Banking, Finance & Capital Markets",
        "Tax Advisory & Tax Dispute Representation",
        "Real Estate, Infrastructure & Energy Projects",
        "Intellectual Property & Technology Law",
        "Commercial Litigation & International Arbitration"
      ],
      productsOffered: ["Legal Audits & Compliance Reviews", "Contract Drafting & Transaction Structuring"],
      brandsCarried: ["ALN (Africa Legal Network)", "Forensic & Regulatory Advisory"],
      specializations: ["Cross-Border M&A", "Fintech Regulation", "Energy & Project Finance"],
      pricingInfo: "Fee structures based on hourly advocate rates or agreed fixed transaction retainers in accordance with LSK remuneration order.",
      operatingHours: "Mon-Fri: 8:00 AM - 5:30 PM",
      deliveryOptions: ["In-Person Client Consultations", "Secure Digital Client Portal"],
      paymentMethods: ["Bank Transfer (RTGS/EFT)", "USD Wire Transfer"],
      accessibilityInfo: "High-security building with accessible elevators, visitor parking, and private conference suites.",
      languagesSpoken: ["English", "Swahili", "French", "Gujarati"],
      headquarters: "ALN House, 9 Riverside Drive, Nairobi",
      branchLocations: [
        { name: "A&K Nairobi HQ", address: "ALN House, 9 Riverside", town: "Nairobi", phone: "+254 703 032 000" },
        { name: "A&K Mombasa Branch", address: "SBM Plaza, 1st Floor, Nkrumah Road", town: "Mombasa", phone: "+254 41 222 5096" }
      ],
      serviceCoverageAreas: ["Kenya", "Pan-African (via ALN Alliance in 15 African countries)"],
      licenses: ["Law Society of Kenya (LSK) Firm License #LF-0012"],
      certifications: ["Chambers Global Tier 1 Corporate Firm", "Legal 500 Top Tier Firm"],
      accreditations: ["International Bar Association (IBA)"],
      awards: ["African Law Firm of the Year 2024 (Legal Week Awards)"],
      memberships: ["LSK", "ALN", "IBA", "East Africa Law Society"],
      faqs: [
        { question: "Does A&K handle cross-border investments into East Africa?", answer: "Yes, we are the lead legal counsel for major foreign direct investment (FDI) into East and Central Africa." }
      ],
      rating: 5.0,
      reviewCount: 48
    },
    {
      name: "Naivas Supermarket",
      tradingName: "Naivas Ltd",
      slug: "naivas-supermarket",
      logoUrl: "https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=200&auto=format&fit=crop&q=80",
      industry: "Retail & Consumer Goods",
      category: "Retail",
      subcategory: "Retail stores",
      area: "Countywide Network",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Sameer Business Park, Mombasa Road, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.3289,36.8512",
      description: "Naivas Supermarket is Kenya's largest retail grocery chain with over 100 outlets across the nation. Offering fresh agricultural produce, meat butchery, bakery, household electronics, clothing, and daily consumer essentials at everyday affordable prices.",
      yearEstablished: 1990,
      ownership: "Private Limited",
      companySize: "5000+ employees",
      registrationStatus: "Registered Retailer",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "info@naivas.co.ke",
      contactPhone: "+254 718 693 500",
      websiteUrl: "https://naivas.online",
      socialLinks: {
        twitter: "https://twitter.com/naivas_kenya",
        facebook: "https://facebook.com/NaivasSupermarket",
        instagram: "https://instagram.com/naivas_kenya",
        whatsapp: "+254 718 693 500"
      },
      servicesOffered: [
        "In-Store Retail Shopping",
        "Naivas Online Grocery Shopping & Express Delivery",
        "Naivas Fresh Deli & Bakery Services",
        "Bulk Institutional Procurement Supply"
      ],
      productsOffered: [
        "Fresh Kenyan Produce & Butchery",
        "Electronics & Home Appliances",
        "Beauty & Household Cleaning Products",
        "Naivas Brand Value Products"
      ],
      brandsCarried: ["Unilever", "P&G", "Kapa Oil", "Bidco", "Samsung", "LG", "Naivas Select"],
      specializations: ["Fresh Food Retail", "E-Commerce Delivery", "FMCG Wholesale"],
      pricingInfo: "Everyday low prices with special weekly discounts for Naivas Kikao Loyalty card holders.",
      operatingHours: "Mon-Sun: 8:00 AM - 9:00 PM (Select 24-Hour Outlets)",
      deliveryOptions: ["Same-Day E-Commerce Delivery", "Curbside Pickup", "In-Store Pickup"],
      paymentMethods: ["M-Pesa", "Naivas Gift Card", "Visa / Mastercard", "Cash"],
      accessibilityInfo: "Wide aisles, barrier-free automatic glass entry doors, accessible check-out counters.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "Sameer Business Park, Mombasa Road, Nairobi",
      branchLocations: [
        { name: "Naivas Foodmarket Kilimani", address: "FCB Tower, Lenana Road", town: "Nairobi", phone: "+254 718 693 500" },
        { name: "Naivas Westlands Development House", address: "Muthithi Road", town: "Nairobi", phone: "+254 718 693 510" },
        { name: "Naivas City Center", address: "Kenyatta Avenue", town: "Nairobi", phone: "+254 718 693 520" },
        { name: "Naivas Nyali", address: "Links Road", town: "Mombasa", phone: "+254 718 693 530" }
      ],
      serviceCoverageAreas: ["Nationwide (100+ branches in 35 counties)"],
      licenses: ["County Health & Food Safety Licenses", "KEBS Weights & Measures Certified"],
      certifications: ["HACCP Food Safety Certification"],
      accreditations: ["Retail Trade Association of Kenya (RETRAK)"],
      awards: ["Retail Brand of the Year East Africa 2024"],
      memberships: ["RETRAK", "KNCCI"],
      faqs: [
        { question: "How do I join the Naivas Loyalty Reward Program?", answer: "Ask for a Naivas Kikao card at any checkout counter or register instantly on naivas.online." }
      ],
      rating: 4.8,
      reviewCount: 420
    },
    {
      name: "Express Kenya Logistics PLC",
      tradingName: "Express Kenya",
      slug: "express-kenya-logistics",
      logoUrl: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=200&auto=format&fit=crop&q=80",
      industry: "Transport & Supply Chain",
      category: "Transport",
      subcategory: "Transport & Logistics",
      area: "Industrial Area",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Etcoville Complex, Enterprise Road, Industrial Area, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.3145,36.8589",
      description: "Express Kenya Logistics is a veteran freight forwarding, warehousing, and transport company. Managing clearing & forwarding at Mombasa Port and JKIA airport, heavy haulage fleet transport, cold storage, and regional supply chain logistics.",
      yearEstablished: 1918,
      ownership: "Public Listed (NSE: XPRS)",
      companySize: "201-500 employees",
      registrationStatus: "Licensed Freight Forwarder (KRA Customs)",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "info@expresskenya.com",
      contactPhone: "+254 20 690 4000 / +254 722 204 190",
      websiteUrl: "https://expresskenya.com",
      socialLinks: {
        linkedin: "https://linkedin.com/company/express-kenya-limited",
        facebook: "https://facebook.com/expresskenyalogistics"
      },
      servicesOffered: [
        "Mombasa Port Customs Clearing & Forwarding",
        "Air Freight Clearing at JKIA Airport",
        "Inter-County Heavy Duty Fleet Haulage",
        "Bonded Warehousing & Inventory Storage",
        "Cross-Border Transit Freight (Uganda, Rwanda, DRC)"
      ],
      productsOffered: ["Temperature-Controlled Cold Storage Space", "Consolidated Cargo Shipping"],
      brandsCarried: ["Express Freight", "Express Secure Warehousing"],
      specializations: ["Out-of-Gauge Heavy Lift Transport", "Customs Duty Optimization", "Pharmaceutical Cold Chain"],
      pricingInfo: "Competitive per-tonne / per-TEU container freight rates; custom logistics contract quotes.",
      operatingHours: "Mon-Fri: 8:00 AM - 5:00 PM, Sat: 8:00 AM - 1:00 PM, 24/7 Port Logistics Operations",
      deliveryOptions: ["Door-to-Door Container Trucking", "Rail Cargo Transit (SGR Connection)"],
      paymentMethods: ["Direct EFT", "Letter of Credit", "Bank Wire"],
      accessibilityInfo: "Secured logistics depot with visitor reception and ramp access.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "Enterprise Road, Industrial Area, Nairobi",
      branchLocations: [
        { name: "Express Kenya Logistics HQ", address: "Enterprise Road", town: "Nairobi", phone: "+254 20 690 4000" },
        { name: "Express Mombasa Port Branch", address: "Kilindini Road near Gate 18", town: "Mombasa", phone: "+254 41 222 4410" },
        { name: "Express Malaba Border Post", address: "Customs Yard", town: "Malaba", phone: "+254 722 204 190" }
      ],
      serviceCoverageAreas: ["Kenya", "Uganda", "Rwanda", "South Sudan", "DRC"],
      licenses: ["KRA Customs Clearing Agent License", "NTSA Commercial Haulage Fleet Operator Permit"],
      certifications: ["ISO 9001:2015 Supply Chain Certification", "AEO (Authorized Economic Operator) KRA"],
      accreditations: ["Kenya Federation of Freight Forwarders (KIFWA)", "FIATA Member"],
      awards: ["Top Customs Logistics Company East Africa 2023"],
      memberships: ["KIFWA", "FIATA", "FEAFFA"],
      faqs: [
        { question: "How long does customs clearing take at Mombasa Port?", answer: "Standard clear time is 48-72 hours upon vessel discharge with complete documentation." }
      ],
      rating: 4.7,
      reviewCount: 32
    },
    {
      name: "Villa Rosa Kempinski Nairobi",
      tradingName: "Kempinski Nairobi",
      slug: "villa-rosa-kempinski",
      logoUrl: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=200&auto=format&fit=crop&q=80",
      industry: "Hospitality & Tourism",
      category: "Hospitality",
      subcategory: "Hotels & Tourism",
      area: "Westlands / Chiromo",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Chiromo Road, Westlands, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.2728,36.8089",
      description: "Villa Rosa Kempinski is a luxury 5-star European hotel in Nairobi combining traditional hospitality with state-of-the-art facilities. Featuring 200 rooms, presidential suites, international fine dining restaurants, grand ballroom conference facilities, and holistic spa.",
      yearEstablished: 2013,
      ownership: "Private Partnership",
      companySize: "201-500 employees",
      registrationStatus: "Licensed 5-Star Hotel (Tourism Regulatory Authority)",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "reservations.nairobi@kempinski.com",
      contactPhone: "+254 703 049 000 / +254 20 360 7000",
      websiteUrl: "https://kempinski.com/nairobi",
      socialLinks: {
        twitter: "https://twitter.com/KempinskiNrb",
        linkedin: "https://linkedin.com/company/villa-rosa-kempinski-nairobi",
        instagram: "https://instagram.com/villarosakempinski"
      },
      servicesOffered: [
        "5-Star Luxury Room Accommodation & Suites",
        "International Fine Dining & Specialty Restaurants (Lucca, Tambourin)",
        "State-of-the-Art Executive Conference & Event Ballrooms",
        "Kempinski Spa & Heated Outdoor Swimming Pool",
        "VIP Airport Chauffeur Limousine Services"
      ],
      productsOffered: ["Executive Conference Packages", "Wedding Banquet Experiences", "Kempinski Spa Day Passes"],
      brandsCarried: ["Kempinski Hotels", "Lucca Italian Restaurant", "Tambourin Rooftop Lounge"],
      specializations: ["State Visits & Presidential Delegations", "High-Level Corporate Summits", "Luxury Weddings"],
      pricingInfo: "Room rates starting from USD 220 per night; custom conference banquet quotes.",
      operatingHours: "Hotel Concierge & Reception: 24/7 / 365 Days",
      deliveryOptions: ["In-Room 24/7 Dining", "Chauffeur Pick-up"],
      paymentMethods: ["Credit Card (Visa, Mastercard, Amex)", "M-Pesa", "Bank Wire"],
      accessibilityInfo: "Universal wheelchair accessibility, step-free entrance, ADA compliant luxury guestrooms, Braille signage.",
      languagesSpoken: ["English", "Swahili", "French", "German", "Arabic"],
      headquarters: "Chiromo Road, Westlands, Nairobi",
      branchLocations: [
        { name: "Villa Rosa Kempinski", address: "Chiromo Road", town: "Nairobi", phone: "+254 703 049 000" },
        { name: "Olare Mara Kempinski", address: "Olare Motorogi Conservancy", town: "Maasai Mara", phone: "+254 703 049 100" }
      ],
      serviceCoverageAreas: ["Nairobi", "Maasai Mara"],
      licenses: ["Tourism Regulatory Authority (TRA) 5-Star Hotel License #TRA/HT/0042"],
      certifications: ["EarthCheck Gold Environmental Hospitality Standard"],
      accreditations: ["Leading Hotels of the World (LHW)"],
      awards: ["Best Luxury Hotel in Kenya 2024 (World Travel Awards)"],
      memberships: ["Kenya Association of Hotelkeepers and Caterers (KAHC)"],
      faqs: [
        { question: "What is the capacity of the main ballroom for conferences?", answer: "The Villa Rosa Grand Ballroom accommodates up to 500 delegates theatre style or 350 for banquet dining." }
      ],
      rating: 4.9,
      reviewCount: 310
    },
    {
      name: "HassConsult Real Estate",
      tradingName: "HassConsult",
      slug: "hassconsult-real-estate",
      logoUrl: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=200&auto=format&fit=crop&q=80",
      industry: "Real Estate & Property",
      category: "Real Estate",
      subcategory: "Real estate agencies",
      area: "Westlands",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "ABC Place, 3rd Floor, Waiyaki Way, Westlands, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.2612,36.7765",
      description: "HassConsult is Kenya's foremost real estate development consultancy and property management agency. Publisher of the authoritative quarterly Hass Property Index, specializing in luxury residential sales, commercial leasing, and property valuation.",
      yearEstablished: 1992,
      ownership: "Private Limited",
      companySize: "51-200 employees",
      registrationStatus: "Licensed Real Estate Firm (EARB)",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "info@hassconsult.co.ke",
      contactPhone: "+254 722 204 887 / +254 20 444 6914",
      websiteUrl: "https://hassconsult.co.ke",
      socialLinks: {
        twitter: "https://twitter.com/HassConsult",
        linkedin: "https://linkedin.com/company/hassconsult-limited",
        facebook: "https://facebook.com/hassconsult"
      },
      servicesOffered: [
        "Residential & Commercial Property Sales & Marketing",
        "Prime Commercial Office Leasing",
        "Property Valuation & Feasibility Studies",
        "Real Estate Development Project Consultancy",
        "Hass Property Index Market Intelligence Research"
      ],
      productsOffered: ["Quarterly Property Price & Rent Index Reports", "New Off-Plan Luxury Apartment Developments"],
      brandsCarried: ["Hass Index", "Hass Property Management"],
      specializations: ["Prime Nairobi Residential", "Off-Plan Project Marketing", "Real Estate Valuation"],
      pricingInfo: "Standard EARB commission scales for sale and rental transactions.",
      operatingHours: "Mon-Fri: 8:30 AM - 5:00 PM, Sat: 9:00 AM - 1:00 PM",
      deliveryOptions: ["In-Person Property Accompanied Viewings", "Virtual 3D Video Tours"],
      paymentMethods: ["Bank Wire / RTGS", "Escrow Account Transfer"],
      accessibilityInfo: "Wheelchair accessible office suite with visitor lift access.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "ABC Place, Waiyaki Way, Nairobi",
      branchLocations: [
        { name: "HassConsult HQ ABC Place", address: "ABC Place, Waiyaki Way", town: "Nairobi", phone: "+254 722 204 887" }
      ],
      serviceCoverageAreas: ["Nairobi Metro", "Coast Region", "Nakuru"],
      licenses: ["Estate Agents Registration Board (EARB) License #EARB-0412", "Valuers Registration Board (VRB)"],
      certifications: ["Royal Institution of Chartered Surveyors (RICS) Certified Firm"],
      accreditations: ["Institution of Surveyors of Kenya (ISK)"],
      awards: ["Best Real Estate Agency Kenya 2023"],
      memberships: ["ISK", "EARB", "KPDA (Kenya Property Developers Association)"],
      faqs: [
        { question: "How often is the Hass Property Index updated?", answer: "The Hass Property Index is published quarterly providing independent data on property price trends." }
      ],
      rating: 4.8,
      reviewCount: 76
    },
    {
      name: "GoodLife Pharmacy",
      tradingName: "GoodLife",
      slug: "goodlife-pharmacy",
      logoUrl: "https://images.unsplash.com/photo-1576602976047-174e57a47881?w=200&auto=format&fit=crop&q=80",
      industry: "Healthcare & Pharmaceuticals",
      category: "Healthcare",
      subcategory: "Pharmacies",
      area: "Nationwide Malls & High Streets",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Valley Arcade Shopping Centre, Gitanga Road, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.2934,36.7721",
      description: "GoodLife Pharmacy is the largest pharmacy and health-wellness retail chain in East Africa. Operating over 100 outlets offering prescription medications, over-the-counter wellness products, personal care, blood pressure check-ups, and telehealth consultations.",
      yearEstablished: 2014,
      ownership: "Private Partnership",
      companySize: "501-1000 employees",
      registrationStatus: "Licensed Pharmacy (PPB Kenya)",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "customercare@goodlife.co.ke",
      contactPhone: "+254 717 600 000",
      websiteUrl: "https://goodlife.co.ke",
      socialLinks: {
        twitter: "https://twitter.com/GoodlifePharmKE",
        facebook: "https://facebook.com/GoodlifePharmacyKE",
        instagram: "https://instagram.com/goodlifepharmacyke",
        whatsapp: "+254 717 600 000"
      },
      servicesOffered: [
        "Prescription Dispensing by Licensed Pharmacists",
        "Free Blood Pressure & Blood Sugar Testing",
        "Telehealth Virtual Doctor Consultations",
        "GoodLife Online Delivery Express",
        "Chronic Medication Management Refill Plans"
      ],
      productsOffered: [
        "Prescription Medicines",
        "Vitamins & Nutritional Supplements",
        "Dermocosmetics & Skincare",
        "First Aid & Diagnostic Medical Devices"
      ],
      brandsCarried: ["GlaxoSmithKline", "Novartis", "Pfizer", "La Roche-Posay", "CeraVe", "Bio-Oil"],
      specializations: ["Chronic Disease Care Management", "Derma Skincare Advisory", "Wellness Screening"],
      pricingInfo: "Competitive retail pricing; direct insurance copay fulfillment.",
      operatingHours: "Mon-Sun: 8:00 AM - 9:00 PM (Select locations 24/7)",
      deliveryOptions: ["1-Hour Motorbike Prescription Delivery", "Standard Courier Shipping"],
      paymentMethods: ["M-Pesa", "Health Insurance Direct Billing (Jubilee, APA, AAR)", "Visa / Mastercard", "Cash"],
      accessibilityInfo: "All mall-located outlets feature step-free entrance and accessible counter layout.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "Valley Arcade, Gitanga Road, Nairobi",
      branchLocations: [
        { name: "GoodLife Valley Arcade", address: "Gitanga Road", town: "Nairobi", phone: "+254 717 600 000" },
        { name: "GoodLife Junction Mall", address: "Ngong Road", town: "Nairobi", phone: "+254 717 600 010" },
        { name: "GoodLife Sarit Centre", address: "Westlands", town: "Nairobi", phone: "+254 717 600 020" },
        { name: "GoodLife Nyali Center", address: "Links Road", town: "Mombasa", phone: "+254 717 600 030" }
      ],
      serviceCoverageAreas: ["Kenya", "Uganda"],
      licenses: ["Pharmacy and Poisons Board (PPB) Premises License #PPB/PREM/2026/0891"],
      certifications: ["Good Pharmacy Practice (GPP) Certification"],
      accreditations: ["Pharmaceutical Society of Kenya (PSK)"],
      awards: ["Best Retail Healthcare Brand East Africa 2023"],
      memberships: ["PSK", "KNCCI"],
      faqs: [
        { question: "Can I upload a prescription photo for delivery?", answer: "Yes! Upload your doctor's prescription on goodlife.co.ke or WhatsApp to +254 717 600 000 for verification and doorstep delivery." }
      ],
      rating: 4.8,
      reviewCount: 165
    },
    {
      name: "Triad Architects Limited",
      tradingName: "Triad Architects",
      slug: "triad-architects",
      logoUrl: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=200&auto=format&fit=crop&q=80",
      industry: "Architecture & Urban Design",
      category: "Construction",
      subcategory: "Architects",
      area: "Kilimani",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Muthaiga Road / Rose Avenue, Kilimani, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.2889,36.7845",
      description: "Triad Architects is East Africa's longest-established architectural practice. Designing iconic commercial towers, civic headquarters, educational campuses, and sustainable urban developments across East Africa for over 60 years.",
      yearEstablished: 1963,
      ownership: "Private Partnership",
      companySize: "51-200 employees",
      registrationStatus: "Registered Architectural Practice (BORAQS)",
      verificationStatus: "verified",
      claimStatus: "verified",
      contactEmail: "info@triad.co.ke",
      contactPhone: "+254 20 387 4381 / +254 722 203 760",
      websiteUrl: "https://triad.co.ke",
      socialLinks: {
        linkedin: "https://linkedin.com/company/triad-architects",
        twitter: "https://twitter.com/TriadArchitects",
        facebook: "https://facebook.com/triadarchitects"
      },
      servicesOffered: [
        "Architectural Building Design & Master Planning",
        "Interior Design & Space Planning",
        "Green Building & LEED / EDGE Sustainable Certification Advisory",
        "Construction Contract Administration & Supervision",
        "Urban Design & Heritage Conservation"
      ],
      productsOffered: ["BIM 3D Architectural Models", "Feasibility Design Studies"],
      brandsCarried: ["Triad Sustainable Design Studio"],
      specializations: ["High-Rise Commercial Office Towers", "Hospitality Resorts", "University Campuses"],
      pricingInfo: "Professional scale of fees according to BORAQS gazetted rates.",
      operatingHours: "Mon-Fri: 8:00 AM - 5:00 PM",
      deliveryOptions: ["Digital BIM / CAD Submissions", "On-site Construction Supervision"],
      paymentMethods: ["Bank EFT / RTGS"],
      accessibilityInfo: "Accessible studio offices with dedicated client presentation suites.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "Rose Avenue, Kilimani, Nairobi",
      branchLocations: [
        { name: "Triad Architects Nairobi HQ", address: "Rose Avenue, Kilimani", town: "Nairobi", phone: "+254 20 387 4381" },
        { name: "Triad Architects Kampala Branch", address: "Kira Road", town: "Kampala", phone: "+256 414 532 100" }
      ],
      serviceCoverageAreas: ["Kenya", "Uganda", "Tanzania", "Rwanda"],
      licenses: ["Board of Registration of Architects and Quantity Surveyors (BORAQS) License #A-008"],
      certifications: ["EDGE Certified Green Building Consultants", "ISO 9001:2015 Quality Management"],
      accreditations: ["Architects Alliance of Kenya (AAK)"],
      awards: ["Architectural Firm of the Century Award 2023", "Best Green Building Project 2024"],
      memberships: ["AAK", "BORAQS", "Kenya Green Building Society (KGBS)"],
      faqs: [
        { question: "Do you design EDGE green-certified buildings?", answer: "Yes, Triad has accredited EDGE and LEED professionals on staff who design sustainable buildings that reduce energy and water usage by over 20%." }
      ],
      rating: 5.0,
      reviewCount: 42
    },
    {
      name: "Kenya Revenue Authority",
      tradingName: "KRA",
      acronym: "KRA",
      slug: "kenya-revenue-authority",
      logoUrl: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=200&auto=format&fit=crop&q=80",
      coverImageUrl: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&auto=format&fit=crop&q=80",
      industry: "Public Finance & Revenue Administration",
      category: "Government",
      subcategory: "Public Finance & Revenue",
      area: "CBD Haile Selassie",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "Times Tower, Haile Selassie Avenue, Nairobi CBD",
      googleMapsUrl: "https://maps.google.com/?q=-1.2891,36.8245",
      description: "Kenya Revenue Authority (KRA) is the semi-autonomous government agency responsible for assessing, collecting, and accounting for all revenues due to the National Government of Kenya under tax laws.",
      missionVision: "Building a trusted tax administration system for national self-reliance and sustainable socio-economic development.",
      yearEstablished: 1995,
      organizationType: "Government Agency",
      legalStatus: "Statutory State Corporation (Cap 469)",
      ownership: "State Owned",
      companySize: "5000+ employees",
      registrationStatus: "Official State Entity",
      verificationStatus: "verified",
      claimStatus: "verified",
      officialWebsiteVerification: "Official State Portal (kra.go.ke)",
      contactEmail: "callcentre@kra.go.ke",
      contactPhone: "+254 20 499 9999 / +254 711 099 999",
      websiteUrl: "https://kra.go.ke",
      socialLinks: {
        twitter: "https://twitter.com/KRACorporate",
        facebook: "https://facebook.com/KRACorporate",
        linkedin: "https://linkedin.com/company/kenya-revenue-authority"
      },
      servicesOffered: [
        "iTax Online Tax Filing & PIN Registration",
        "Tax Compliance Certificate (TCC) Issuance",
        "Customs Duty & Import Clearing (SIMBA System)",
        "Valued Added Tax (VAT) eTIMS Invoicing Compliance",
        "Tax Dispute Resolution & Voluntary Disclosure (VDP)"
      ],
      productsOffered: ["iTax Portal", "eTIMS Invoicing System", "KRA M-Service App"],
      brandsCarried: ["iTax", "eTIMS", "SIMBA Customs System"],
      specializations: ["Revenue Collection", "Customs Enforcement", "Tax Compliance"],
      pricingInfo: "Public revenue services provided according to Parliamentary Finance Acts.",
      operatingHours: "Times Tower: Mon-Fri 8:00 AM - 5:00 PM, iTax Online: 24/7",
      deliveryOptions: ["iTax Self-Service Online Portal", "Huduma Centre Tax Desks"],
      paymentMethods: ["M-Pesa Paybill 222222", "KRA Partner Banks (RTGS/EFT)", "E-Citizen"],
      accessibilityInfo: "Times Tower features step-free ramp, priority elevator bank, and dedicated sign language tax advisors.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "Times Tower, Haile Selassie Avenue, Nairobi",
      branchLocations: [
        { name: "Times Tower HQ", address: "Haile Selassie Ave", town: "Nairobi", phone: "+254 20 499 9999" },
        { name: "KRA Westlands Station", address: "Commercial Plaza", town: "Nairobi", phone: "+254 20 499 9000" },
        { name: "KRA Mombasa Customs House", address: "Mbaraki", town: "Mombasa", phone: "+254 41 222 9999" }
      ],
      serviceCoverageAreas: ["Nationwide (All 47 Counties + Overseas Missions)"],
      licenses: ["Parliamentary Act Cap 469 Statutory Authority"],
      certifications: ["ISO 9001:2015 Quality Management System"],
      accreditations: ["World Customs Organization (WCO) Member", "Commonwealth Association of Tax Administrators"],
      awards: ["African Tax Administration Innovation Award 2024"],
      memberships: ["WCO", "CATA", "ATAF (African Tax Administration Forum)"],
      trustBadges: ["Official Government Agency", "Verified State Portal", "ISO Certified", "24/7 Digital Portal"],
      cxMetrics: {
        issueResolutionRate: 92.5,
        avgResponseSpeed: "Within 24 Hours",
        serviceClarityScore: 4.6,
        staffHelpfulnessScore: 4.5,
        easeOfAccessScore: 4.8,
        digitalAvailabilityScore: 4.9,
        avgVisitsRequired: 1.0,
        unexpectedRequirementsRate: 1.8,
        csatScore: 91,
        reliabilityScore: 95,
        accessibilityScore: 92,
        experienceScore: 93
      },
      performanceMetrics: {
        avgResponseTime: "< 1 Hour Online",
        avgProcessingTime: "Instant TCC / Same Day",
        resolutionRate: "92.5%",
        reliabilityScore: 95,
        transparencyScore: 94,
        digitalMaturity: "Level 5 - Fully Digitized iTax Ecosystem",
        serviceQualityScore: 93,
        demandTrends: "+22% YoY Digital Filings via eTIMS",
        peakUsageTimes: "20th-30th of Every Month (VAT / PAYE Returns)"
      },
      relationships: [
        { targetOrgName: "Central Bank of Kenya (CBK)", relationshipType: "Collaborates With", notes: "Revenue accounting & treasury integration" },
        { targetOrgName: "National Treasury & Economic Planning", relationshipType: "Regulated By", notes: "Parent Ministry for fiscal policy" },
        { targetOrgName: "Safaricom PLC", relationshipType: "Partners With", notes: "M-Pesa payment gateway integration" },
        { targetOrgName: "KCB Bank Kenya", relationshipType: "Partners With", notes: "Authorized tax collection banking agent" }
      ],
      industryPosition: "National Revenue Administrator & Customs Authority",
      marketsServed: ["Kenya National Taxpayers", "Importer & Exporters", "Multinational Corporations"],
      procurementEligibility: "Statutory Government Institution",
      faqs: [
        { question: "How do I apply for a Tax Compliance Certificate (TCC)?", answer: "Log in to your iTax account at itax.kra.go.ke, navigate to Certificates -> Apply for TCC, verify your returns status, and submit. Eligible TCCs generate instantly." }
      ],
      rating: 4.7,
      reviewCount: 380
    },
    {
      name: "National Transport and Safety Authority",
      tradingName: "NTSA",
      acronym: "NTSA",
      slug: "ntsa-kenya",
      logoUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=200&auto=format&fit=crop&q=80",
      coverImageUrl: "https://images.unsplash.com/photo-1508873696983-2df515122519?w=1200&auto=format&fit=crop&q=80",
      industry: "Transport Regulation & Road Safety",
      category: "Government",
      subcategory: "Transport Licensing & Safety",
      area: "Upper Hill",
      county: "Nairobi",
      town: "Nairobi",
      physicalAddress: "316 Upper Hill Chambers, 2nd Ngong Avenue, Nairobi",
      googleMapsUrl: "https://maps.google.com/?q=-1.2982,36.8142",
      description: "NTSA is the statutory body regulating the road transport sector in Kenya. Responsible for motor vehicle registration, driver licensing, motor inspection, speed governor calibration, and public service vehicle (PSV) licensing.",
      missionVision: "To provide a safe, reliable, and efficient road transport system in Kenya.",
      yearEstablished: 2012,
      organizationType: "Government Authority",
      legalStatus: "State Corporation (NTSA Act No. 33 of 2012)",
      ownership: "State Owned",
      companySize: "1001-5000 employees",
      registrationStatus: "Official State Entity",
      verificationStatus: "verified",
      claimStatus: "verified",
      officialWebsiteVerification: "Official State Portal (ntsa.go.ke)",
      contactEmail: "info@ntsa.go.ke",
      contactPhone: "+254 709 932 000 / +254 20 663 2000",
      websiteUrl: "https://ntsa.go.ke",
      socialLinks: {
        twitter: "https://twitter.com/ntsakenya",
        facebook: "https://facebook.com/ntsakenya"
      },
      servicesOffered: [
        "Smart Driving License (Smart DL) Application & Renewal",
        "Motor Vehicle Registration & Transfer of Ownership",
        "Motor Vehicle Inspection Booking & Certification",
        "PSV Badge & Road Service License (RSL) Issuance",
        "Reflective Number Plate Ordering & Issuance"
      ],
      productsOffered: ["Smart Driving License", "Third Identifier Stickers", "Reflective Digital Number Plates"],
      brandsCarried: ["NTSA Smart DL", "TIMS Portal", "eCitizen Driver Services"],
      specializations: ["Vehicle Registration", "Road Safety Enforcement", "Driver Testing"],
      pricingInfo: "Statutory fees governed by the NTSA Act regulations.",
      operatingHours: "NTSA Regional Centers: Mon-Fri 8:00 AM - 5:00 PM, TIMS Portal: 24/7",
      deliveryOptions: ["eCitizen Self-Service Portal", "Postal Doorstep Smart DL Delivery"],
      paymentMethods: ["M-Pesa Paybill via eCitizen", "KCB / Equity Bank Deposit"],
      accessibilityInfo: "Step-free ramp entrance at Upper Hill HQ, dedicated accessibility desk for PWD driver licensing.",
      languagesSpoken: ["English", "Swahili"],
      headquarters: "316 Upper Hill Chambers, Nairobi",
      branchLocations: [
        { name: "NTSA HQ Upper Hill", address: "2nd Ngong Avenue", town: "Nairobi", phone: "+254 709 932 000" },
        { name: "NTSA Likoni Motor Inspection Centre", address: "Likoni Rd, Industrial Area", town: "Nairobi", phone: "+254 709 932 100" },
        { name: "NTSA Mombasa Branch", address: "Mbaraki Centre", town: "Mombasa", phone: "+254 709 932 200" }
      ],
      serviceCoverageAreas: ["Nationwide"],
      licenses: ["Parliamentary Act No. 33 of 2012 Authority"],
      certifications: ["ISO 9001:2015 Quality Management"],
      accreditations: ["International Road Safety Organisation (PRI) Member"],
      awards: ["Public Service Digital Automation Award 2023"],
      memberships: ["PRI", "East African Transport Licensing Board Alliance"],
      trustBadges: ["Official Government Authority", "Verified State Portal", "ISO Certified"],
      cxMetrics: {
        issueResolutionRate: 90.2,
        avgResponseSpeed: "Same-Day Online",
        serviceClarityScore: 4.5,
        staffHelpfulnessScore: 4.4,
        easeOfAccessScore: 4.7,
        digitalAvailabilityScore: 4.8,
        avgVisitsRequired: 1.2,
        unexpectedRequirementsRate: 2.1,
        csatScore: 89,
        reliabilityScore: 92,
        accessibilityScore: 91,
        experienceScore: 90
      },
      performanceMetrics: {
        avgResponseTime: "< 2 Hours via TIMS / eCitizen",
        avgProcessingTime: "3-5 Working Days for Smart DL",
        resolutionRate: "90.2%",
        reliabilityScore: 92,
        transparencyScore: 91,
        digitalMaturity: "Level 4.8 - eCitizen Integrated Portal",
        serviceQualityScore: 90,
        demandTrends: "+15% YoY Increase in Motor Vehicle Transfers",
        peakUsageTimes: "Mondays & End of Month Licensing Expiries"
      },
      relationships: [
        { targetOrgName: "National Police Service (Traffic Dept)", relationshipType: "Collaborates With", notes: "Joint road safety operations & enforcement" },
        { targetOrgName: "Ministry of Roads and Transport", relationshipType: "Regulated By", notes: "Parent Ministry" },
        { targetOrgName: "Kenya Revenue Authority", relationshipType: "Partners With", notes: "Customs duty verification for motor transfers" }
      ],
      industryPosition: "National Road Transport Regulator",
      marketsServed: ["Vehicle Owners", "Commercial Drivers", "Transport Operators"],
      procurementEligibility: "Statutory Government Authority",
      faqs: [
        { question: "How do I book a motor vehicle inspection?", answer: "Log in to your eCitizen account, select NTSA service, choose Motor Vehicle Inspection, select your preferred station and date, pay the fee, and print your appointment booking slip." }
      ],
      rating: 4.6,
      reviewCount: 290
    }
  ];

export async function seedBusinesses(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) return;

  console.log("[SeedBusinesses] Seeding rich Business Directory profiles...");

  for (const b of SAMPLE_BUSINESSES) {
    try {
      const [existing] = await db
        .select()
        .from(businessProfiles)
        .where(eq(businessProfiles.slug, b.slug))
        .limit(1);

      if (!existing) {
        // migration 0071 made business_profiles.organizationId NOT NULL --
        // this loop previously never set it at all, so every insert here
        // failed with a not-null violation and the catch below (see its own
        // updated comment) silently ate the error, leaving this whole
        // curated dataset absent from any freshly-seeded database (the
        // PGlite test fixture, or a real disaster-recovery reseed) even
        // though the loop logged "seeding complete." Resolve-or-create the
        // canonical organizations row first, same helper/pattern
        // registerOrganization uses, so a business that already has a
        // canonical identity (e.g. via CKM) is reused rather than
        // duplicated.
        const match = await findLikelyExistingOrganization(db, { name: b.name, websiteUrl: (b as any).websiteUrl });
        let organizationId = match?.organizationId;
        if (!organizationId) {
          const [newOrg] = await db.insert(organizations).values({
            canonicalName: b.name, orgType: "business", verificationStatus: (b as any).verificationStatus ?? "unverified",
          }).returning({ id: organizations.id });
          organizationId = newOrg!.id;
        }

        const [inserted] = await db.insert(businessProfiles).values({ ...b, organizationId } as any).returning();
        if (inserted) {
          // Seed sample feedback/reviews for the business
          await db.insert(businessFeedback).values([
            {
              businessProfileId: inserted.id,
              authorName: "David Ochieng",
              rating: 5,
              experienceType: "positive",
              feedbackText: `Excellent service from ${b.name}! Prompt response, clear communication, and high professional standards. Highly recommended.`,
              isPrivateToBusinessOnly: false,
              moderationStatus: "approved",
              submittedAt: new Date(Date.now() - 7 * 86400000)
            },
            {
              businessProfileId: inserted.id,
              authorName: "Wambui Njeri",
              rating: 5,
              experienceType: "positive",
              feedbackText: `Very satisfied with their services in ${b.county}. Efficient staff and clear details on their offerings.`,
              isPrivateToBusinessOnly: false,
              moderationStatus: "approved",
              submittedAt: new Date(Date.now() - 2 * 86400000)
            }
          ]);
        }
      } else {
        // Update existing to ensure rich data
        await db.update(businessProfiles).set(b as any).where(eq(businessProfiles.id, existing.id));
      }
    } catch (err: any) {
      // Previously a silent `break` on ANY error (including the real
      // not-null-violation bug fixed above) -- one bad record used to
      // silently abandon every remaining business in the array with no
      // trace in the logs. Now logs and moves on to the next record, so a
      // genuine per-record problem doesn't masquerade as a fully-seeded
      // dataset.
      console.warn(`[SeedBusinesses] Failed to seed "${b.slug}":`, err?.message ?? err);
    }
  }

  console.log("[SeedBusinesses] Business Directory seeding complete.");
}
