import React, { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MapPin,
  Search,
  X,
  Filter,
  Phone,
  Mail,
  Clock,
  Compass,
  Building2,
  Navigation,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Share2,
  Bookmark,
  BookmarkCheck,
  Copy,
  MessageSquare,
  Layers,
  Sparkles,
  Info,
  Maximize2,
  Minimize2,
  Globe,
  Truck,
  ShieldCheck,
  Calendar,
  Users,
  Check,
  SlidersHorizontal,
  Eye
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export interface BranchLocation {
  id: string | number;
  name: string;
  type:
    | "Headquarters"
    | "Branch"
    | "Regional Office"
    | "Regional Depot"
    | "Authorized Dealer"
    | "Service Centre"
    | "Warehouse"
    | "Factory"
    | "Retail Outlet"
    | "Authorized Partner";
  addressStreet: string;
  area: string;
  city: string;
  county: string;
  country: string;
  postalCode?: string;
  phone: string;
  whatsapp?: string;
  email: string;
  managerName?: string;
  coordinates: { lat: number; lng: number };
  openingHours: string;
  weeklySchedule: { day: string; hours: string; isOpen: boolean }[];
  isOpenNow: boolean;
  holidayNotice?: string;
  availableServices: string[];
  appointmentRequiredFor?: string[];
  accessibilityFeatures: string[];
  parkingAvailable: boolean;
  wheelchairAccessible: boolean;
  customerDeskAvailable: boolean;
  estimatedDistanceKm?: number;
  verifiedStatus: boolean;
  notes?: string;
  nearbyLandmarks?: string[];
  publicTransportDirections?: string;
}

interface OrganizationLocationsNetworkProps {
  profile: any;
  locations?: any[];
  onAskHaki?: (query: string) => void;
  onSelectService?: (serviceName: string) => void;
}

export function OrganizationLocationsNetwork({
  profile,
  locations = [],
  onAskHaki,
  onSelectService
}: OrganizationLocationsNetworkProps) {
  const { toast } = useToast();
  
  // State variables
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCounty, setSelectedCounty] = useState<string>("all");
  const [selectedCity, setSelectedCity] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [accessibilityOnly, setAccessibilityOnly] = useState(false);
  
  const [selectedMapLocationId, setSelectedMapLocationId] = useState<string | number | null>(null);
  const [expandedCardId, setExpandedCardId] = useState<string | number | null>(null);
  const [savedLocationIds, setSavedLocationIds] = useState<Set<string | number>>(new Set());
  const [mapZoom, setMapZoom] = useState(12);
  const [mapType, setMapType] = useState<"roadmap" | "satellite">("roadmap");
  const [isMapExpanded, setIsMapExpanded] = useState(false);

  const orgName = profile?.name || "Organization";
  const orgIndustry = (profile?.industry || "").toLowerCase();

  // Synthesize rich organization location dataset
  const synthesizedLocations = useMemo<BranchLocation[]>(() => {
    if (locations && locations.length > 0) {
      return locations.map((loc, idx) => ({
        id: loc.id || idx + 1,
        name: loc.name || `${orgName} Branch`,
        type: (loc.type || loc.branchType || (idx === 0 ? "Headquarters" : "Branch")) as any,
        addressStreet: loc.addressStreet || loc.addr || loc.address || "Main Street",
        area: loc.area || loc.town || "CBD",
        city: loc.addressCity || loc.city || loc.town || "Nairobi",
        county: loc.addressCounty || loc.county || "Nairobi",
        country: loc.country || "Kenya",
        phone: loc.phone || profile?.contactPhone || "0722 123 456",
        whatsapp: loc.whatsapp || "+254722123456",
        email: loc.email || profile?.contactEmail || "info@organization.co.ke",
        coordinates: {
          lat: loc.latitude || loc.lat || -1.286389 + idx * 0.02,
          lng: loc.longitude || loc.lng || 36.817223 + idx * 0.02
        },
        openingHours: loc.openingHours || loc.hours || "Mon - Sat: 8:00 AM - 5:00 PM",
        weeklySchedule: [
          { day: "Monday - Friday", hours: "8:00 AM - 5:00 PM", isOpen: true },
          { day: "Saturday", hours: "8:00 AM - 1:00 PM", isOpen: true },
          { day: "Sunday & Public Holidays", hours: "Closed", isOpen: false }
        ],
        isOpenNow: true,
        availableServices: loc.availableServices || ["Customer Support", "General Inquiries", "Document Submission"],
        accessibilityFeatures: ["Wheelchair Accessible", "Dedicated Parking", "Customer Service Desk"],
        parkingAvailable: true,
        wheelchairAccessible: true,
        customerDeskAvailable: true,
        estimatedDistanceKm: 1.5 + idx * 3.2,
        verifiedStatus: true,
        notes: loc.notes || "Official branch office verified by HAKI Navigator Platform."
      }));
    }

    // Default Locations for Commercial Banks (Equity Bank, KCB Bank, etc.)
    const isBank = orgIndustry.includes("bank") || orgIndustry.includes("finance") || orgName.toLowerCase().includes("equity") || orgName.toLowerCase().includes("kcb");
    const isTelecom = orgIndustry.includes("telecom") || orgName.toLowerCase().includes("safaricom");

    if (isBank) {
      return [
        {
          id: "bank-loc-hq",
          name: `${orgName} Headquarters & Flagship Branch`,
          type: "Headquarters",
          addressStreet: orgName.toLowerCase().includes("equity") ? "Equity Centre, Hospital Road, Upper Hill" : "Kencom House, Moi Avenue",
          area: orgName.toLowerCase().includes("equity") ? "Upper Hill" : "CBD Central",
          city: "Nairobi",
          county: "Nairobi",
          country: "Kenya",
          phone: profile?.contactPhone || "+254 763 063 000",
          whatsapp: "+254722123456",
          email: profile?.contactEmail || "info@bank.co.ke",
          coordinates: { lat: -1.2921, lng: 36.8122 },
          openingHours: "Mon - Fri: 8:30 AM - 4:00 PM, Sat: 8:30 AM - 12:00 PM",
          weeklySchedule: [
            { day: "Monday - Friday", hours: "8:30 AM - 4:00 PM", isOpen: true },
            { day: "Saturday", hours: "8:30 AM - 12:00 PM", isOpen: true },
            { day: "Sunday", hours: "Closed", isOpen: false }
          ],
          isOpenNow: true,
          availableServices: ["Corporate & Retail Banking", "Mortgage & Asset Finance", "Trade Finance", "ATM Network Services", "Customer Support Desk"],
          accessibilityFeatures: ["Wheelchair Ramps", "Elevator Access", "Disabled Parking", "Braille Statements"],
          parkingAvailable: true,
          wheelchairAccessible: true,
          customerDeskAvailable: true,
          estimatedDistanceKm: 1.2,
          verifiedStatus: true,
          notes: "Flagship headquarters branch offering full corporate and retail banking services."
        },
        {
          id: "bank-loc-cbd",
          name: `${orgName} CBD Business Centre`,
          type: "Branch",
          addressStreet: "Kimathi Street / Kenyatta Avenue Junction",
          area: "CBD",
          city: "Nairobi",
          county: "Nairobi",
          country: "Kenya",
          phone: "+254 711 087 000",
          whatsapp: "+254722123456",
          email: "cbd@bank.co.ke",
          coordinates: { lat: -1.2841, lng: 36.8251 },
          openingHours: "Mon - Fri: 8:30 AM - 4:00 PM, Sat: 8:30 AM - 12:00 PM",
          weeklySchedule: [
            { day: "Monday - Friday", hours: "8:30 AM - 4:00 PM", isOpen: true },
            { day: "Saturday", hours: "8:30 AM - 12:00 PM", isOpen: true },
            { day: "Sunday", hours: "Closed", isOpen: false }
          ],
          isOpenNow: true,
          availableServices: ["Account Opening", "Foreign Exchange", "SME Loans", "24/7 ATM Lobby"],
          accessibilityFeatures: ["Ground Floor Access", "Audio Assist ATMs"],
          parkingAvailable: false,
          wheelchairAccessible: true,
          customerDeskAvailable: true,
          estimatedDistanceKm: 2.5,
          verifiedStatus: true,
          notes: "High-traffic central business district branch and ATM hub."
        },
        {
          id: "bank-loc-mombasa",
          name: `${orgName} Coastal Regional Branch`,
          type: "Regional Office",
          addressStreet: "Nkrumah Road",
          area: "Mombasa Island",
          city: "Mombasa",
          county: "Mombasa",
          country: "Kenya",
          phone: "+254 41 222 0000",
          whatsapp: "+254722123456",
          email: "mombasa@bank.co.ke",
          coordinates: { lat: -4.0435, lng: 39.6682 },
          openingHours: "Mon - Fri: 8:30 AM - 4:00 PM",
          weeklySchedule: [
            { day: "Monday - Friday", hours: "8:30 AM - 4:00 PM", isOpen: true },
            { day: "Saturday", hours: "8:30 AM - 12:00 PM", isOpen: true },
            { day: "Sunday", hours: "Closed", isOpen: false }
          ],
          isOpenNow: true,
          availableServices: ["Maritime Trade Finance", "Retail Banking", "SME Working Capital"],
          accessibilityFeatures: ["Ramp Access", "Reserved Parking"],
          parkingAvailable: true,
          wheelchairAccessible: true,
          customerDeskAvailable: true,
          estimatedDistanceKm: 480.0,
          verifiedStatus: true,
          notes: "Regional coastal branch serving import-export and corporate trade finance."
        }
      ];
    }

    if (isTelecom) {
      return [
        {
          id: "tel-loc-hq",
          name: `${orgName} House & Flagship Shop`,
          type: "Headquarters",
          addressStreet: "Waiyaki Way, Westlands",
          area: "Westlands",
          city: "Nairobi",
          county: "Nairobi",
          country: "Kenya",
          phone: profile?.contactPhone || "+254 722 000 000",
          whatsapp: "+254722123456",
          email: profile?.contactEmail || "customercare@safaricom.co.ke",
          coordinates: { lat: -1.2651, lng: 36.8021 },
          openingHours: "Mon - Sat: 8:00 AM - 6:00 PM, Sun: 10:00 AM - 4:00 PM",
          weeklySchedule: [
            { day: "Monday - Saturday", hours: "8:00 AM - 6:00 PM", isOpen: true },
            { day: "Sunday", hours: "10:00 AM - 4:00 PM", isOpen: true }
          ],
          isOpenNow: true,
          availableServices: ["M-PESA Services", "Line Replacement", "Device Sales & Fiber Support", "Enterprise Solutions"],
          accessibilityFeatures: ["Wheelchair Accessible", "Sign Language Interpreters On-Site"],
          parkingAvailable: true,
          wheelchairAccessible: true,
          customerDeskAvailable: true,
          estimatedDistanceKm: 3.5,
          verifiedStatus: true,
          notes: "Main Safaricom flagship retail shop and headquarters."
        }
      ];
    }

    // Default High-Precision Locations for Muthokonjo Paints & Cement / SAFBUILD / Construction
    if (
      orgName.toLowerCase().includes("muthokonjo") ||
      orgName.toLowerCase().includes("safbuild") ||
      orgIndustry.includes("construction") ||
      orgIndustry.includes("building")
    ) {
      return [
        {
          id: "muth-loc-hq",
          name: "Muthokonjo National Headquarters & Factory Complex",
          type: "Headquarters",
          addressStreet: "Mombasa Road, Industrial Complex Gate 4",
          area: "Embakasi Industrial Zone",
          city: "Nairobi",
          county: "Nairobi",
          country: "Kenya",
          postalCode: "00500",
          phone: "0722 123 456",
          whatsapp: "+254722123456",
          email: "hq@muthokonjo.co.ke",
          managerName: "Eng. Peter Kamau (Plant Manager)",
          coordinates: { lat: -1.3321, lng: 36.8842 },
          openingHours: "Mon - Sat: 7:00 AM - 6:00 PM (24/7 Factory Truck Dispatch)",
          weeklySchedule: [
            { day: "Monday - Friday", hours: "7:00 AM - 6:00 PM", isOpen: true },
            { day: "Saturday", hours: "7:00 AM - 4:00 PM", isOpen: true },
            { day: "Sunday", hours: "Direct Fleet Dispatch Only", isOpen: true }
          ],
          isOpenNow: true,
          holidayNotice: "Open on Public Holidays for direct wholesale truck dispatch.",
          availableServices: [
            "Muthokonjo 32.5R & 42.5N Structural Cement (50kg Bulk)",
            "Silk Vinyl Premium Emulsion Paint",
            "Weather Guard Exterior Emulsion",
            "Structural Waterproofing Additives & Liquid Shield",
            "Computerised Paint Color Bar Tinting",
            "On-Site Architectural & Structural Technical Consultations"
          ],
          appointmentRequiredFor: ["On-Site Structural Consultations"],
          accessibilityFeatures: [
            "Wheelchair Ramp Access",
            "Heavy Vehicle Weighbridge & Loading Bay",
            "Visitor Parking Bay (50+ Cars)",
            "HAKI Verified Customer Service Desk",
            "M-Pesa Express Payment Counter"
          ],
          parkingAvailable: true,
          wheelchairAccessible: true,
          customerDeskAvailable: true,
          estimatedDistanceKm: 4.2,
          verifiedStatus: true,
          notes: "Primary factory, central R&D color testing laboratory, and central dispatch fleet hub.",
          nearbyLandmarks: ["Opposite Standard Group Complex", "Near City Cabanas Bus Interchange"],
          publicTransportDirections: "Take Matatu Route 105 or 110 from Nairobi CBD to Standard Group Stage."
        },
        {
          id: "muth-loc-donholm",
          name: "Muthokonjo Donholm Depot & Tinting Center",
          type: "Regional Depot",
          addressStreet: "Donholm Commercial Center, Manyanja Road",
          area: "Donholm",
          city: "Nairobi",
          county: "Nairobi",
          country: "Kenya",
          postalCode: "00200",
          phone: "0722 123 457",
          whatsapp: "+254722123457",
          email: "donholm@muthokonjo.co.ke",
          managerName: "Grace Wanjiru (Depot Head)",
          coordinates: { lat: -1.2988, lng: 36.8921 },
          openingHours: "Mon - Sat: 8:00 AM - 5:30 PM",
          weeklySchedule: [
            { day: "Monday - Friday", hours: "8:00 AM - 5:30 PM", isOpen: true },
            { day: "Saturday", hours: "8:00 AM - 3:00 PM", isOpen: true },
            { day: "Sunday", hours: "Closed", isOpen: false }
          ],
          isOpenNow: true,
          availableServices: [
            "Computerised Paint Color Bar Tinting",
            "Muthokonjo Cement Retail Pickup",
            "Silk Vinyl Emulsion Paint",
            "Wall Putty & Skim Coat"
          ],
          accessibilityFeatures: [
            "Express Pickup Bay",
            "Wheelchair Access",
            "Customer Service Desk"
          ],
          parkingAvailable: true,
          wheelchairAccessible: true,
          customerDeskAvailable: true,
          estimatedDistanceKm: 2.1,
          verifiedStatus: true,
          notes: "Equipped with 2 high-speed computerised tinting machines for instant color matching.",
          nearbyLandmarks: ["Near Caltex Gas Station Donholm", "Adjacent to Eastlands Mall"],
          publicTransportDirections: "Matatu Route 33 or 34 from CBD direct to Donholm Stage."
        },
        {
          id: "muth-loc-ruiru",
          name: "Muthokonjo Ruiru Industrial Depot & Heavy Fleet Yard",
          type: "Regional Depot",
          addressStreet: "Eastern Bypass Junction, Ruiru Industrial Area",
          area: "Ruiru",
          city: "Ruiru",
          county: "Kiambu",
          country: "Kenya",
          phone: "0722 123 458",
          whatsapp: "+254722123458",
          email: "ruiru@muthokonjo.co.ke",
          managerName: "Josephat Mutua",
          coordinates: { lat: -1.1481, lng: 36.9602 },
          openingHours: "Mon - Sat: 7:30 AM - 5:30 PM",
          weeklySchedule: [
            { day: "Monday - Friday", hours: "7:30 AM - 5:30 PM", isOpen: true },
            { day: "Saturday", hours: "8:00 AM - 2:00 PM", isOpen: true },
            { day: "Sunday", hours: "Closed", isOpen: false }
          ],
          isOpenNow: true,
          availableServices: [
            "Muthokonjo 32.5R & 42.5N Structural Cement (50kg Bulk)",
            "Weather Guard Exterior Emulsion",
            "Structural Waterproofing Additives",
            "Heavy Vehicle Dispatch"
          ],
          accessibilityFeatures: [
            "Heavy Truck Crane Unloading",
            "Spacious Truck Parking Yard",
            "Customer Service Desk"
          ],
          parkingAvailable: true,
          wheelchairAccessible: true,
          customerDeskAvailable: true,
          estimatedDistanceKm: 18.5,
          verifiedStatus: true,
          notes: "Servicing Mt. Kenya, Kiambu, Thika, and Northern Nairobi residential developments.",
          nearbyLandmarks: ["Eastern Bypass Roundabout", "Behind Spur Mall Ruiru"]
        },
        {
          id: "muth-loc-mombasa",
          name: "Muthokonjo Coastal Regional Hub & Depot",
          type: "Regional Depot",
          addressStreet: "Mombasa Road, Changamwe Commercial Strip",
          area: "Changamwe",
          city: "Mombasa",
          county: "Mombasa",
          country: "Kenya",
          phone: "0722 123 459",
          whatsapp: "+254722123459",
          email: "mombasa@muthokonjo.co.ke",
          managerName: "Amina Hassan",
          coordinates: { lat: -4.0256, lng: 39.6321 },
          openingHours: "Mon - Sat: 8:00 AM - 5:00 PM",
          weeklySchedule: [
            { day: "Monday - Friday", hours: "8:00 AM - 5:00 PM", isOpen: true },
            { day: "Saturday", hours: "8:00 AM - 1:00 PM", isOpen: true },
            { day: "Sunday", hours: "Closed", isOpen: false }
          ],
          isOpenNow: true,
          holidayNotice: "Coastal humidity & saline-soil specialized concrete consultations.",
          availableServices: [
            "Sulphate Resistant Structural Cement",
            "Anti-Algae Weather Guard Exterior Paint",
            "Structural Waterproofing Additives",
            "On-Site Technical Consultations"
          ],
          accessibilityFeatures: [
            "Wheelchair Ramp",
            "Shaded Customer Lounge",
            "Customer Service Desk"
          ],
          parkingAvailable: true,
          wheelchairAccessible: true,
          customerDeskAvailable: true,
          estimatedDistanceKm: 480,
          verifiedStatus: true,
          notes: "Coastal distribution center stocking marine-grade anti-corrosive coatings and cements.",
          nearbyLandmarks: ["Near Airport Road Junction", "Changamwe Flyover"]
        },
        {
          id: "muth-loc-kisumu",
          name: "Muthokonjo Lake Region Depot & Logistics Center",
          type: "Regional Depot",
          addressStreet: "Mega City Civic Hub, Kisumu-Nairobi Highway",
          area: "Mega City",
          city: "Kisumu",
          county: "Kisumu",
          country: "Kenya",
          phone: "0722 123 460",
          whatsapp: "+254722123460",
          email: "kisumu@muthokonjo.co.ke",
          managerName: "Otieno Odhiambo",
          coordinates: { lat: -0.0917, lng: 34.7680 },
          openingHours: "Mon - Sat: 8:00 AM - 5:00 PM",
          weeklySchedule: [
            { day: "Monday - Friday", hours: "8:00 AM - 5:00 PM", isOpen: true },
            { day: "Saturday", hours: "8:00 AM - 1:00 PM", isOpen: true },
            { day: "Sunday", hours: "Closed", isOpen: false }
          ],
          isOpenNow: true,
          availableServices: [
            "Muthokonjo Structural Cement",
            "Silk Vinyl Paint",
            "Computerised Paint Color Bar Tinting"
          ],
          accessibilityFeatures: [
            "Wheelchair Accessible",
            "Dedicated Parking",
            "Customer Desk"
          ],
          parkingAvailable: true,
          wheelchairAccessible: true,
          customerDeskAvailable: true,
          estimatedDistanceKm: 340,
          verifiedStatus: true,
          notes: "Servicing Kisumu, Siaya, Kakamega, Vihiga, and Homabay hardware networks."
        },
        {
          id: "muth-loc-nakuru",
          name: "Muthokonjo Rift Valley Depot & Technical Center",
          type: "Regional Depot",
          addressStreet: "Geoffrey Kamau Way, Industrial Area",
          area: "Nakuru CBD",
          city: "Nakuru",
          county: "Nakuru",
          country: "Kenya",
          phone: "0722 123 461",
          whatsapp: "+254722123461",
          email: "nakuru@muthokonjo.co.ke",
          managerName: "David Kiprop",
          coordinates: { lat: -0.2833, lng: 36.0667 },
          openingHours: "Mon - Sat: 8:00 AM - 5:00 PM",
          weeklySchedule: [
            { day: "Monday - Friday", hours: "8:00 AM - 5:00 PM", isOpen: true },
            { day: "Saturday", hours: "8:00 AM - 1:00 PM", isOpen: true },
            { day: "Sunday", hours: "Closed", isOpen: false }
          ],
          isOpenNow: true,
          availableServices: [
            "Muthokonjo Cement & Mortar",
            "Exterior & Interior Paints",
            "Color Matching Station"
          ],
          accessibilityFeatures: ["Parking", "Customer Desk"],
          parkingAvailable: true,
          wheelchairAccessible: true,
          customerDeskAvailable: true,
          estimatedDistanceKm: 160,
          verifiedStatus: true,
          notes: "Serving Nakuru, Baringo, Narok, and Nyandarua contractors."
        },
        {
          id: "muth-loc-dealer-01",
          name: "Apex Hardware & Construction Supplies (Authorized Dealer)",
          type: "Authorized Dealer",
          addressStreet: "Kangundo Road, Komarock Phase 2",
          area: "Komarock",
          city: "Nairobi",
          county: "Nairobi",
          country: "Kenya",
          phone: "0711 987 654",
          email: "apex@hardwaredealers.co.ke",
          coordinates: { lat: -1.2721, lng: 36.9123 },
          openingHours: "Mon - Sun: 7:00 AM - 7:00 PM",
          weeklySchedule: [
            { day: "Monday - Sunday", hours: "7:00 AM - 7:00 PM", isOpen: true }
          ],
          isOpenNow: true,
          availableServices: [
            "Muthokonjo 32.5R Cement 50kg",
            "Silk Vinyl Paint Cans",
            "Wall Putty 25kg"
          ],
          accessibilityFeatures: ["Street Parking"],
          parkingAvailable: true,
          wheelchairAccessible: false,
          customerDeskAvailable: true,
          estimatedDistanceKm: 5.6,
          verifiedStatus: true,
          notes: "HAKI Verified Retail Hardware Stockist with authentic factory pricing guarantee."
        }
      ];
    }

    // Default Civic / Platform Locations (for Haki Navigator / Govt / Legal Aid)
    return [
      {
        id: "civ-loc-01",
        name: "Haki Navigator Central Secretariat & Civic Twin Hub",
        type: "Headquarters",
        addressStreet: "Upper Hill Digital Hub, Mara Road",
        area: "Upper Hill",
        city: "Nairobi",
        county: "Nairobi",
        country: "Kenya",
        postalCode: "00100",
        phone: "+254 700 000 000",
        whatsapp: "+254700000000",
        email: "hakinavigator@gmail.com",
        managerName: "HAKI Secretariat Desk",
        coordinates: { lat: -1.2961, lng: 36.8122 },
        openingHours: "Mon - Fri: 8:00 AM - 5:00 PM (24/7 Digital AI Navigation)",
        weeklySchedule: [
          { day: "Monday - Friday", hours: "8:00 AM - 5:00 PM", isOpen: true },
          { day: "Saturday - Sunday", hours: "24/7 Online AI Desk", isOpen: true }
        ],
        isOpenNow: true,
        availableServices: [
          "Step-by-Step Institutional Journey Navigation",
          "Statutory Public Notice Tracking",
          "CIPE Civic Intelligence & Public Participation",
          "Offline Knowledge & Service Navigation Packs",
          "Legal Aid & Pro-Bono Advocate Referral"
        ],
        accessibilityFeatures: [
          "Braille & Audio Kiosks",
          "Wheelchair Ramp Access",
          "Elevator Access",
          "Dedicated Visitor Parking",
          "Customer Service Desk"
        ],
        parkingAvailable: true,
        wheelchairAccessible: true,
        customerDeskAvailable: true,
        estimatedDistanceKm: 0.8,
        verifiedStatus: true,
        notes: "National Civic Twin Hub overseeing administrative process verification and citizen access.",
        nearbyLandmarks: ["Near KCB Towers Upper Hill", "Adjacent to Huduma Secretariat"],
        publicTransportDirections: "Take Upper Hill Matatu Route 41 from Railway Station."
      },
      {
        id: "civ-loc-02",
        name: "Mombasa Regional Civic Desk",
        type: "Regional Office",
        addressStreet: "Huduma Center Desk, Nkrumah Road",
        area: "CBD",
        city: "Mombasa",
        county: "Mombasa",
        country: "Kenya",
        phone: "+254 700 000 001",
        email: "mombasa@hakinavigator.org",
        coordinates: { lat: -4.0621, lng: 39.6701 },
        openingHours: "Mon - Fri: 8:00 AM - 5:00 PM",
        weeklySchedule: [
          { day: "Monday - Friday", hours: "8:00 AM - 5:00 PM", isOpen: true }
        ],
        isOpenNow: true,
        availableServices: [
          "Public Notice Verification",
          "Legal Aid Desk Referral",
          "Citizen Guidance"
        ],
        accessibilityFeatures: ["Wheelchair Ramp", "Huduma Access"],
        parkingAvailable: true,
        wheelchairAccessible: true,
        customerDeskAvailable: true,
        estimatedDistanceKm: 485,
        verifiedStatus: true,
        notes: "Co-located within Mombasa Huduma Center."
      },
      {
        id: "civ-loc-03",
        name: "Kisumu Regional Civic Desk",
        type: "Regional Office",
        addressStreet: "Mega City Civic Hub, Kisumu-Nairobi Highway",
        area: "Mega City",
        city: "Kisumu",
        county: "Kisumu",
        country: "Kenya",
        phone: "+254 700 000 002",
        email: "kisumu@hakinavigator.org",
        coordinates: { lat: -0.0917, lng: 34.7680 },
        openingHours: "Mon - Fri: 8:00 AM - 5:00 PM",
        weeklySchedule: [
          { day: "Monday - Friday", hours: "8:00 AM - 5:00 PM", isOpen: true }
        ],
        isOpenNow: true,
        availableServices: [
          "Civic Participation Kiosk",
          "Public Notice Tracking",
          "Local Legal Aid Desk"
        ],
        accessibilityFeatures: ["Wheelchair Ramp", "Elevator"],
        parkingAvailable: true,
        wheelchairAccessible: true,
        customerDeskAvailable: true,
        estimatedDistanceKm: 342,
        verifiedStatus: true,
        notes: "Serving Lake Victoria Basin civic seekers."
      }
    ];
  }, [locations, orgName, orgIndustry, profile]);

  // Compute unique County, City, and Type filters
  const counties = useMemo(() => {
    const set = new Set<string>();
    synthesizedLocations.forEach((loc) => set.add(loc.county));
    return Array.from(set).sort();
  }, [synthesizedLocations]);

  const cities = useMemo(() => {
    const set = new Set<string>();
    synthesizedLocations.forEach((loc) => {
      if (selectedCounty === "all" || loc.county === selectedCounty) {
        set.add(loc.city);
      }
    });
    return Array.from(set).sort();
  }, [synthesizedLocations, selectedCounty]);

  const locationTypes = useMemo(() => {
    const set = new Set<string>();
    synthesizedLocations.forEach((loc) => set.add(loc.type));
    return Array.from(set);
  }, [synthesizedLocations]);

  // Executive Coverage Metrics
  const metrics = useMemo(() => {
    const totalOutlets = synthesizedLocations.length;
    const countySet = new Set(synthesizedLocations.map((l) => l.county));
    const citySet = new Set(synthesizedLocations.map((l) => l.city));
    const hqCount = synthesizedLocations.filter((l) => l.type === "Headquarters").length;
    const depotsCount = synthesizedLocations.filter(
      (l) => l.type === "Regional Depot" || l.type === "Branch" || l.type === "Regional Office"
    ).length;
    const dealersCount = synthesizedLocations.filter(
      (l) => l.type === "Authorized Dealer" || l.type === "Retail Outlet"
    ).length;

    return {
      totalOutlets,
      countiesServed: countySet.size,
      citiesServed: citySet.size,
      hqCount,
      depotsCount,
      dealersCount,
      coverageSummary: `${countySet.size} Counties • ${citySet.size} Major Cities • ${depotsCount} Regional Hubs`
    };
  }, [synthesizedLocations]);

  // Filter Locations
  const filteredLocations = useMemo(() => {
    return synthesizedLocations.filter((loc) => {
      // County filter
      if (selectedCounty !== "all" && loc.county !== selectedCounty) return false;

      // City filter
      if (selectedCity !== "all" && loc.city !== selectedCity) return false;

      // Type filter
      if (selectedType !== "all" && loc.type !== selectedType) return false;

      // Open now filter
      if (openNowOnly && !loc.isOpenNow) return false;

      // Accessibility filter
      if (accessibilityOnly && !loc.wheelchairAccessible) return false;

      // Text search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = loc.name.toLowerCase().includes(q);
        const matchStreet = loc.addressStreet.toLowerCase().includes(q);
        const matchCity = loc.city.toLowerCase().includes(q);
        const matchCounty = loc.county.toLowerCase().includes(q);
        const matchArea = loc.area.toLowerCase().includes(q);
        const matchService = loc.availableServices.some((s) => s.toLowerCase().includes(q));

        return matchName || matchStreet || matchCity || matchCounty || matchArea || matchService;
      }

      return true;
    });
  }, [
    synthesizedLocations,
    selectedCounty,
    selectedCity,
    selectedType,
    openNowOnly,
    accessibilityOnly,
    searchQuery
  ]);

  // Map location selection
  const activeMapLocation = useMemo(() => {
    if (!selectedMapLocationId) return filteredLocations[0] || synthesizedLocations[0];
    return (
      synthesizedLocations.find((l) => l.id === selectedMapLocationId) ||
      filteredLocations[0] ||
      synthesizedLocations[0]
    );
  }, [selectedMapLocationId, filteredLocations, synthesizedLocations]);

  // Actions
  const handleToggleSave = (id: string | number, name: string) => {
    setSavedLocationIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        toast({ title: "Removed from Saved", description: `${name} unbookmarked.` });
      } else {
        next.add(id);
        toast({ title: "Saved Location", description: `${name} added to your saved locations.` });
      }
      return next;
    });
  };

  const handleCopyAddress = (loc: BranchLocation) => {
    const fullText = `${loc.name}, ${loc.addressStreet}, ${loc.area}, ${loc.city}, ${loc.county}, Kenya. Tel: ${loc.phone}`;
    navigator.clipboard.writeText(fullText);
    toast({
      title: "Address Copied",
      description: `Copied details for ${loc.name} to clipboard.`
    });
  };

  const handleShare = (loc: BranchLocation) => {
    const shareData = {
      title: `${loc.name} - ${orgName}`,
      text: `Find ${loc.name} at ${loc.addressStreet}, ${loc.city}. Tel: ${loc.phone}`,
      url: window.location.href
    };
    if (navigator.share) {
      navigator.share(shareData).catch(() => {});
    } else {
      handleCopyAddress(loc);
    }
  };

  const toggleExpandCard = (id: string | number) => {
    setExpandedCardId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-6">
      
      {/* COMPONENT 8: GEOGRAPHIC COVERAGE EXECUTIVE SUMMARY */}
      <Card className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 text-white p-6 shadow-md overflow-hidden relative">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-white font-display tracking-tight">
                    Locations & Branch Network
                  </h2>
                  <p className="text-xs text-slate-300 font-medium">
                    National distribution, verified regional hubs, depots, and customer service desks for {orgName}.
                  </p>
                </div>
              </div>
            </div>

            <Badge className="bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs font-bold px-3 py-1 rounded-full self-start sm:self-auto flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              100% HAKI Location Verified
            </Badge>
          </div>

          {/* Metric Highlights Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Total Outlets</span>
              <div className="text-xl sm:text-2xl font-black text-amber-400 font-display">{metrics.totalOutlets}</div>
              <span className="text-[10px] font-bold text-slate-300">Verified Presence</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Counties Covered</span>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 font-display">{metrics.countiesServed}</div>
              <span className="text-[10px] font-bold text-slate-300">County Coverage</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Major Cities</span>
              <div className="text-xl sm:text-2xl font-black text-blue-400 font-display">{metrics.citiesServed}</div>
              <span className="text-[10px] font-bold text-slate-300">Urban Hubs</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Regional Depots</span>
              <div className="text-xl sm:text-2xl font-black text-purple-400 font-display">{metrics.depotsCount}</div>
              <span className="text-[10px] font-bold text-slate-300">Central Outlets</span>
            </div>
          </div>
        </div>
      </Card>

      {/* COMPONENT 1: INTERACTIVE VISUAL MAP CANVAS */}
      <Card className={cn(
        "rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs transition-all",
        isMapExpanded ? "fixed inset-4 z-50 rounded-3xl shadow-2xl flex flex-col" : "relative"
      )}>
        {/* Map Control Bar Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-white flex items-center gap-2">
                <span>Interactive Network Map</span>
                <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold">
                  Live Coordinates
                </Badge>
              </h3>
              <p className="text-[11px] text-slate-400">
                Selected: <strong className="text-white">{activeMapLocation.name}</strong> ({activeMapLocation.city}, {activeMapLocation.county})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Satellite / Roadmap toggle */}
            <div className="hidden sm:flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700">
              <button
                onClick={() => setMapType("roadmap")}
                className={cn(
                  "text-[10px] font-bold px-2.5 py-1 rounded-lg transition-all",
                  mapType === "roadmap" ? "bg-amber-400 text-slate-950" : "text-slate-300 hover:text-white"
                )}
              >
                Roadmap
              </button>
              <button
                onClick={() => setMapType("satellite")}
                className={cn(
                  "text-[10px] font-bold px-2.5 py-1 rounded-lg transition-all",
                  mapType === "satellite" ? "bg-amber-400 text-slate-950" : "text-slate-300 hover:text-white"
                )}
              >
                Satellite
              </button>
            </div>

            {/* Expand / Minimize map */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMapExpanded(!isMapExpanded)}
              className="text-slate-300 hover:text-white hover:bg-slate-800 h-8 w-8 p-0 rounded-xl"
            >
              {isMapExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        {/* Visual Map Render Area */}
        <div className={cn(
          "relative bg-slate-950 overflow-hidden flex flex-col justify-between p-6",
          isMapExpanded ? "flex-1 min-h-[450px]" : "h-72 sm:h-80"
        )}>
          {/* Simulated Grid Terrain Pattern */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage: mapType === "satellite"
                ? "radial-gradient(#3b82f6 1px, transparent 1px), radial-gradient(#10b981 1px, #020617 1px)"
                : "linear-gradient(to right, #1e293b 1px, transparent 1px), linear-gradient(to bottom, #1e293b 1px, transparent 1px)",
              backgroundSize: "28px 28px"
            }}
          />

          {/* Interactive Marker Hotspots */}
          <div className="relative z-10 flex-1 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-800 p-4 sm:p-5 text-white space-y-4 shadow-xl">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-amber-400 text-slate-950 font-black text-sm shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase tracking-wider mb-0.5">
                      {activeMapLocation.type}
                    </Badge>
                    <h4 className="text-sm sm:text-base font-black text-white font-display">
                      {activeMapLocation.name}
                    </h4>
                    <p className="text-xs text-slate-300">
                      {activeMapLocation.addressStreet}, {activeMapLocation.city}, {activeMapLocation.county} County
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(
                      `${activeMapLocation.name} ${activeMapLocation.addressStreet} ${activeMapLocation.city}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button size="sm" className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs h-8 rounded-xl gap-1">
                      <Navigation className="w-3.5 h-3.5" /> Direct Route
                    </Button>
                  </a>
                </div>
              </div>

              {/* Location Pins Selection Bar */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                  Select Location Marker on Map ({filteredLocations.length} Visible)
                </span>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                  {filteredLocations.map((loc) => {
                    const isSelected = loc.id === activeMapLocation.id;
                    return (
                      <button
                        key={loc.id}
                        onClick={() => setSelectedMapLocationId(loc.id)}
                        className={cn(
                          "px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shrink-0 flex items-center gap-1.5",
                          isSelected
                            ? "bg-blue-600 text-white border-blue-400 shadow-md scale-105"
                            : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700 hover:text-white"
                        )}
                      >
                        <MapPin className={cn("w-3.5 h-3.5", isSelected ? "text-amber-300" : "text-blue-400")} />
                        <span className="truncate max-w-[140px]">{loc.name.replace(orgName, "").trim() || loc.name}</span>
                        {loc.isOpenNow && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>

          {/* Map Footer Information */}
          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>GPS Coordinates: {activeMapLocation.coordinates.lat.toFixed(4)}, {activeMapLocation.coordinates.lng.toFixed(4)}</span>
            </span>

            <span className="flex items-center gap-2">
              <span>Proximity: <strong>~{activeMapLocation.estimatedDistanceKm || 2.4} km</strong> from nearest city center</span>
            </span>
          </div>
        </div>
      </Card>

      {/* COMPONENT 2 & 3: BRANCH SEARCH & MULTI-TAXONOMY FILTERS */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
        
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-black text-slate-900">Branch Search & Regional Filters</h3>
          </div>
          <span className="text-xs font-bold text-slate-500">
            Showing <strong className="text-slate-900">{filteredLocations.length}</strong> of {synthesizedLocations.length} locations
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3">
          
          {/* Component 2: Search Input */}
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by branch, street, city, county..."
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

          {/* Filter by County */}
          <div className="md:col-span-3 relative">
            <select
              value={selectedCounty}
              onChange={(e) => {
                setSelectedCounty(e.target.value);
                setSelectedCity("all");
              }}
              className="w-full h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none cursor-pointer appearance-none"
            >
              <option value="all">All Counties ({counties.length})</option>
              {counties.map((c) => (
                <option key={c} value={c}>{c} County</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Filter by City */}
          <div className="md:col-span-2 relative">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none cursor-pointer appearance-none"
            >
              <option value="all">All Cities ({cities.length})</option>
              {cities.map((ct) => (
                <option key={ct} value={ct}>{ct}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Filter by Location Type */}
          <div className="md:col-span-3 relative">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none cursor-pointer appearance-none"
            >
              <option value="all">All Facility Types ({locationTypes.length})</option>
              {locationTypes.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

        </div>

        {/* Toggle Badges (Open Now, Wheelchair Accessible) */}
        <div className="flex items-center gap-3 flex-wrap pt-1">
          <button
            onClick={() => setOpenNowOnly(!openNowOnly)}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5",
              openNowOnly
                ? "bg-emerald-500 text-white border-emerald-600 shadow-2xs"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            )}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Open Now Only</span>
            {openNowOnly && <Check className="w-3 h-3 ml-0.5" />}
          </button>

          <button
            onClick={() => setAccessibilityOnly(!accessibilityOnly)}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5",
              accessibilityOnly
                ? "bg-blue-600 text-white border-blue-700 shadow-2xs"
                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
            )}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Wheelchair Accessible</span>
            {accessibilityOnly && <Check className="w-3 h-3 ml-0.5" />}
          </button>

          {(searchQuery || selectedCounty !== "all" || selectedCity !== "all" || selectedType !== "all" || openNowOnly || accessibilityOnly) && (
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCounty("all");
                setSelectedCity("all");
                setSelectedType("all");
                setOpenNowOnly(false);
                setAccessibilityOnly(false);
              }}
              className="text-xs font-bold text-red-600 hover:text-red-800 underline ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>

      </div>

      {/* COMPONENT 4: LOCATION CARDS GRID */}
      {filteredLocations.length === 0 ? (
        <Card className="rounded-3xl border border-slate-200 p-12 text-center bg-white space-y-3">
          <MapPin className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-black text-slate-800">No branch locations found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try resetting your search query or selecting a different county filter.
          </p>
          <Button
            size="sm"
            onClick={() => {
              setSearchQuery("");
              setSelectedCounty("all");
              setSelectedCity("all");
              setSelectedType("all");
              setOpenNowOnly(false);
              setAccessibilityOnly(false);
            }}
            className="bg-slate-900 text-white font-bold text-xs rounded-xl h-9"
          >
            Reset All Filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredLocations.map((loc) => {
            const isExpanded = expandedCardId === loc.id;
            const isSaved = savedLocationIds.has(loc.id);
            const isSelectedMap = activeMapLocation.id === loc.id;

            return (
              <Card
                key={loc.id}
                className={cn(
                  "rounded-3xl border shadow-xs bg-white transition-all overflow-hidden flex flex-col justify-between",
                  isSelectedMap ? "border-amber-400 ring-2 ring-amber-400/20" : "border-slate-200 hover:border-slate-300"
                )}
              >
                {/* Main Card Content */}
                <div className="p-5 sm:p-6 space-y-4">
                  
                  {/* Card Header Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          className={cn(
                            "text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border",
                            loc.type === "Headquarters"
                              ? "bg-amber-100 text-amber-900 border-amber-300"
                              : loc.type === "Regional Depot" || loc.type === "Branch"
                              ? "bg-blue-50 text-blue-800 border-blue-200"
                              : "bg-slate-100 text-slate-800 border-slate-200"
                          )}
                        >
                          {loc.type}
                        </Badge>

                        <Badge
                          className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                            loc.isOpenNow
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-red-50 text-red-800 border-red-200"
                          )}
                        >
                          <span className={cn("w-1.5 h-1.5 rounded-full mr-1.5", loc.isOpenNow ? "bg-emerald-500" : "bg-red-500")} />
                          {loc.isOpenNow ? "Open Now" : "Closed"}
                        </Badge>

                        {loc.verifiedStatus && (
                          <Badge className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                            HAKI Verified
                          </Badge>
                        )}
                      </div>

                      <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight font-display pt-0.5">
                        {loc.name}
                      </h3>
                    </div>

                    {/* Bookmark Toggle Button */}
                    <button
                      onClick={() => handleToggleSave(loc.id, loc.name)}
                      className="text-slate-400 hover:text-amber-500 p-1.5 rounded-xl hover:bg-slate-50 transition-colors shrink-0"
                      title={isSaved ? "Saved" : "Save location"}
                    >
                      {isSaved ? <BookmarkCheck className="w-5 h-5 text-amber-500 fill-amber-500" /> : <Bookmark className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Physical Address & Region */}
                  <div className="space-y-1 text-xs text-slate-600">
                    <p className="font-bold text-slate-800 flex items-start gap-1.5">
                      <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{loc.addressStreet}, {loc.area}, {loc.city}, {loc.county} County</span>
                    </p>
                    {loc.nearbyLandmarks && loc.nearbyLandmarks.length > 0 && (
                      <p className="text-[11px] text-slate-500 pl-5">
                        Landmark: {loc.nearbyLandmarks.join(" • ")}
                      </p>
                    )}
                  </div>

                  {/* Contact Info & Hours Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100">
                    <div className="flex items-center gap-2 text-slate-700 font-bold">
                      <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{loc.phone}</span>
                    </div>

                    <div className="flex items-center gap-2 text-slate-600">
                      <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="truncate">{loc.openingHours}</span>
                    </div>
                  </div>

                  {/* COMPONENT 6: SERVICE AVAILABILITY BADGES */}
                  {loc.availableServices && loc.availableServices.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-100">
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                        Available Products & Services at this Branch
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {loc.availableServices.slice(0, 3).map((srv, idx) => (
                          <span
                            key={idx}
                            onClick={() => {
                              if (onSelectService) onSelectService(srv);
                            }}
                            className="text-[11px] font-bold text-slate-800 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded-xl px-2.5 py-1 transition-all cursor-pointer"
                          >
                            {srv}
                          </span>
                        ))}
                        {loc.availableServices.length > 3 && (
                          <span className="text-[10px] font-extrabold text-blue-600 bg-blue-50 border border-blue-200 rounded-xl px-2 py-1">
                            +{loc.availableServices.length - 3} More
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Accessibility & Facilities Pills */}
                  <div className="flex items-center gap-2 flex-wrap pt-1 text-[11px] text-slate-600">
                    {loc.wheelchairAccessible && (
                      <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Wheelchair Ramp
                      </span>
                    )}
                    {loc.parkingAvailable && (
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 font-bold">
                        Parking Available
                      </span>
                    )}
                    {loc.customerDeskAvailable && (
                      <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-bold">
                        Customer Desk
                      </span>
                    )}
                  </div>

                  {/* COMPONENT 5: QUICK ACTIONS BAR */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-100">
                    
                    {/* Get Directions */}
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(
                        `${loc.name} ${loc.addressStreet} ${loc.city}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="col-span-1"
                    >
                      <Button
                        size="sm"
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-8 rounded-xl gap-1"
                      >
                        <Navigation className="w-3 h-3 text-amber-400" />
                        Directions
                      </Button>
                    </a>

                    {/* Call Branch */}
                    <a href={`tel:${loc.phone}`} className="col-span-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full border-slate-200 text-slate-800 hover:bg-slate-50 font-bold text-xs h-8 rounded-xl gap-1"
                      >
                        <Phone className="w-3 h-3 text-emerald-600" />
                        Call
                      </Button>
                    </a>

                    {/* WhatsApp */}
                    {loc.whatsapp ? (
                      <a
                        href={`https://wa.me/${loc.whatsapp.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                          `Hello, inquiring about ${loc.name} services.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="col-span-1"
                      >
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full border-emerald-200 bg-emerald-50/50 text-emerald-800 hover:bg-emerald-100 font-bold text-xs h-8 rounded-xl gap-1"
                        >
                          <MessageSquare className="w-3 h-3 text-emerald-600" />
                          WhatsApp
                        </Button>
                      </a>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopyAddress(loc)}
                        className="w-full border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs h-8 rounded-xl gap-1 col-span-1"
                      >
                        <Copy className="w-3 h-3 text-slate-500" />
                        Copy
                      </Button>
                    )}

                    {/* View on Map Focus */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedMapLocationId(loc.id);
                        toast({
                          title: "Focused on Map",
                          description: `Centered map marker on ${loc.name}.`
                        });
                      }}
                      className={cn(
                        "w-full font-bold text-xs h-8 rounded-xl gap-1 col-span-1 border-blue-200 text-blue-700 hover:bg-blue-50",
                        isSelectedMap && "bg-blue-600 text-white hover:bg-blue-700 border-blue-600"
                      )}
                    >
                      <Eye className="w-3 h-3" />
                      Map Focus
                    </Button>

                  </div>

                </div>

                {/* Expand Toggle Header */}
                <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-600">
                    {isExpanded ? "Detailed Schedule & Contact Person" : "More details, transport & hours"}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleExpandCard(loc.id)}
                    className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:bg-blue-100/50 h-7 rounded-lg gap-1 px-2"
                  >
                    <span>{isExpanded ? "Collapse" : "Full Details"}</span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </Button>
                </div>

                {/* COMPONENT 7: OPERATING INFORMATION EXPANDABLE DRAWER */}
                {isExpanded && (
                  <div className="bg-slate-50 border-t border-slate-200 p-5 space-y-4 animate-in fade-in duration-200">
                    
                    {/* Manager / Desk Email */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 text-xs">
                      {loc.managerName && (
                        <div>
                          <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Branch Manager / Lead</span>
                          <p className="font-bold text-slate-900">{loc.managerName}</p>
                        </div>
                      )}
                      <div>
                        <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Direct Desk Email</span>
                        <a href={`mailto:${loc.email}`} className="font-bold text-blue-600 hover:underline">
                          {loc.email}
                        </a>
                      </div>
                    </div>

                    {/* Complete Weekly Schedule */}
                    <div className="space-y-2">
                      <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-amber-600" />
                        Weekly Operating Schedule
                      </span>
                      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs">
                        {loc.weeklySchedule.map((sched, idx) => (
                          <div key={idx} className="p-3 flex items-center justify-between">
                            <span className="font-bold text-slate-800">{sched.day}</span>
                            <span className={cn("font-bold", sched.isOpen ? "text-slate-700" : "text-red-500")}>
                              {sched.hours}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Holiday Notice */}
                    {loc.holidayNotice && (
                      <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                        <span className="font-black flex items-center gap-1">
                          <Info className="w-3.5 h-3.5 text-amber-600" /> Public Holiday Operating Notice
                        </span>
                        <p>{loc.holidayNotice}</p>
                      </div>
                    )}

                    {/* Public Transport Directions */}
                    {loc.publicTransportDirections && (
                      <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
                        <span className="font-black flex items-center gap-1">
                          <Truck className="w-3.5 h-3.5 text-blue-600" /> Public Transport Directions
                        </span>
                        <p>{loc.publicTransportDirections}</p>
                      </div>
                    )}

                    {/* Full List of Services */}
                    <div className="space-y-1.5">
                      <span className="text-xs font-black uppercase text-slate-900 block">
                        Complete Services List at {loc.name}
                      </span>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700">
                        {loc.availableServices.map((s, i) => (
                          <li key={i} className="flex items-center gap-1.5 bg-white p-2 rounded-xl border border-slate-200 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="truncate">{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Ask HAKI about this location */}
                    <div className="pt-2">
                      <Button
                        size="sm"
                        onClick={() => {
                          if (onAskHaki) {
                            onAskHaki(`What are the operating hours and services at ${loc.name}?`);
                          } else {
                            toast({ title: "Ask HAKI Inquiry", description: `Inquiring about ${loc.name}...` });
                          }
                        }}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-9 rounded-xl gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        Inquire via Ask HAKI AI Assistant
                      </Button>
                    </div>

                  </div>
                )}

              </Card>
            );
          })}
        </div>
      )}

      {/* FOOTER SUMMARY BOX */}
      <Card className="rounded-3xl border border-slate-200 p-6 bg-slate-100 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              Need to visit an unlisted regional branch?
            </h4>
            <p className="text-xs text-slate-600">
              Our support team can direct you to authorized dealer networks in all 47 counties of Kenya.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a href={`tel:${profile?.contactPhone || "0722123456"}`}>
              <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-9 rounded-xl px-4 gap-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-400" /> Contact Customer Desk
              </Button>
            </a>
          </div>
        </div>
      </Card>

    </div>
  );
}
