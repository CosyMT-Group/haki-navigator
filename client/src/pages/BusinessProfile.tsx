import React, { useState, useMemo } from "react";
import { useRoute, Link, useLocation } from "wouter";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { getEcosystem, buildEcosystemBreadcrumbs } from "@/lib/ecosystemIntelligence";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import StructuredFeedbackModal from "@/components/StructuredFeedbackModal";
import { OrganizationAnalyticsDashboard } from "@/components/OrganizationAnalyticsDashboard";
import { AdaptiveProductsServicesCatalogue } from "@/components/AdaptiveProductsServicesCatalogue";
import { OrganizationLocationsNetwork } from "@/components/OrganizationLocationsNetwork";
import { OrganizationDocumentsRepository } from "@/components/OrganizationDocumentsRepository";
import { OrganizationWorkspacePanel } from "@/components/OrganizationWorkspacePanel";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { useNotifications } from "@/contexts/NotificationContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { 
  Store, 
  MapPin, 
  ShieldCheck, 
  ExternalLink, 
  Clock, 
  Phone, 
  Mail, 
  Info,
  CheckCircle2,
  MessageSquare,
  AlertCircle,
  Star,
  Globe,
  Truck,
  CreditCard,
  Building2,
  Award,
  HelpCircle,
  Send,
  Building,
  Users,
  Calendar,
  Share2,
  Check,
  ChevronDown,
  ChevronRight,
  Lock,
  Accessibility,
  Sparkles,
  Layers,
  FileText,
  MessageCircle,
  Bookmark,
  TrendingUp,
  BarChart3,
  Search,
  Download,
  ArrowRight,
  Shield,
  Briefcase,
  SlidersHorizontal,
  ThumbsUp,
  Copy,
  Compass,
  Bell,
  Home,
  LayoutDashboard,
  Eye,
  Navigation,
  ArrowUpRight,
  User,
  LogOut
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function BusinessProfile() {
  const [, params] = useRoute("/directory/:slug");
  const [, navigate] = useLocation();
  const slug = params?.slug || "muthokonjo-paints-cement";
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const { user, isAuthenticated, logout } = useAuth();
  const { unreadGeneralCount, totalUnreadCount } = useNotifications();

  const [selectedLocation, setSelectedLocation] = useState("Nairobi, Kenya");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const initials = user?.name
    ? user.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : "JM";

  const { data, isLoading } = trpc.businesses.getBusinessProfile.useQuery(
    { slug: slug },
    { enabled: !!slug }
  );

  const [activeTab, setActiveTab] = useState<
    "overview" | "services" | "locations" | "notices" | "documents" | "ask-haki" | "reviews" | "analytics" | "workspace"
  >("overview");
  const [adaptiveTabTitle, setAdaptiveTabTitle] = useState("Products / Services");

  const [isSaved, setIsSaved] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimDetails, setClaimDetails] = useState("");
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [trustModalOpen, setTrustModalOpen] = useState(false);

  // Ask HAKI State
  const [hakiQuery, setHakiQuery] = useState("");
  const [hakiAnswer, setHakiAnswer] = useState<{
    query: string;
    verifiedContent: string;
    externalContext?: string;
    isComplete: boolean;
  } | null>(null);
  const [isHakiLoading, setIsHakiLoading] = useState(false);

  const claimMutation = trpc.businesses.submitClaimRequest.useMutation({
    onSuccess: () => {
      toast({ title: "Claim Request Submitted", description: "Our verification team will review your credentials shortly." });
      setClaimOpen(false);
      setClaimDetails("");
    }
  });

  const profile = data?.profile;
  const offerings = data?.offerings || [];
  const reviews = data?.reviews || [];

  const searchParams = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const ecoParam = searchParams.get("ecosystem") || "";
  const subcategoryParam = searchParams.get("subcategory") || "";

  const activeEcosystem = useMemo(() => {
    return getEcosystem(ecoParam || profile?.category || profile?.industry || "government");
  }, [ecoParam, profile?.category, profile?.industry]);

  const profileBreadcrumbs = useMemo(() => {
    const nameToUse = profile?.name || (slug.includes("health") ? "Ministry of Health" : "Organization Profile");
    return buildEcosystemBreadcrumbs({
      ecosystemKey: activeEcosystem?.key,
      subcategory: subcategoryParam || profile?.subcategory,
      orgName: nameToUse
    });
  }, [activeEcosystem, subcategoryParam, profile?.subcategory, profile?.name, slug]);

  const presetQuestions = [
    "What types of cement do you manufacture?",
    "Where can I buy Muthokonjo products near me?",
    "How do I waterproof my house?",
    "Do you offer bulk discounts?"
  ];

  const handleAskHaki = (questionText: string) => {
    setHakiQuery(questionText);
    setIsHakiLoading(true);
    setActiveTab("ask-haki");

    setTimeout(() => {
      let answer = "";
      let external = "";
      let complete = true;

      if (questionText.includes("cement")) {
        answer = "Muthokonjo Paints & Cement manufactures high-grade 32.5R Pozzolana Cement and 42.5N Structural Cement suitable for residential building foundations, masonry, multi-storey structures, and heavy civil engineering works across Kenya.";
      } else if (questionText.includes("near me") || questionText.includes("buy")) {
        answer = "Muthokonjo products are available across 15+ official depots including Head Office & Factory (Mombasa Road, Nairobi), Donholm Depot, Ruiru Depot, and Mombasa Depot, as well as over 500+ authorized hardware dealers nationwide.";
      } else if (questionText.includes("waterproof")) {
        answer = "For complete roof, slab, and basement waterproofing, mix Muthokonjo Waterproofing Cement Additive directly into mortar and apply Muthokonjo Liquid Proof Shield elastomer coating on wet surface areas.";
      } else if (questionText.includes("bulk") || questionText.includes("discount")) {
        answer = "Registered contractors, hardware store owners, and real estate developers qualify for commercial tier discounts via our Commercial Sales Desk at info@muthokonjo.co.ke or 0722 123 456.";
        external = "Supplementary context from KEBS construction guidelines: Cement purchases above 500 bags qualify for direct factory transport dispatch.";
        complete = false;
      } else {
        answer = `Muthokonjo Paints & Cement (Established 1950, Reg C. 6293) provides quality building solutions across 8 product categories with official KEBS Diamond Mark quality certification.`;
      }

      setHakiAnswer({
        query: questionText,
        verifiedContent: answer,
        externalContext: external || undefined,
        isComplete: complete
      });
      setIsHakiLoading(false);
    }, 400);
  };

  const copyProfileLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({ title: "Link Copied!", description: "Organization profile URL copied to clipboard." });
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-7xl mx-auto px-4 py-8 space-y-6 animate-pulse">
          <div className="h-48 bg-slate-200/80 rounded-3xl" />
          <div className="h-96 bg-slate-200/80 rounded-3xl" />
        </div>
      </AppLayout>
    );
  }

  // Demo Fallback Data for Muthokonjo Paints & Cement Ltd if DB entry empty
  const displayName = profile?.name || "Muthokonjo Paints & Cement";
  const displayTagline = profile?.tagline || "Quality Building Solutions Since 1950";
  const displayDesc = profile?.description || "Muthokonjo Paints & Cement is a leading Kenyan manufacturer of high quality paint, cement and allied building solutions. For over 70 years, we have been building stronger communities through innovative, durable and affordable products.";
  const displayEstablished = profile?.yearEstablished || 1950;
  const displayRegNo = profile?.registrationNo || "C. 6293";
  const displayType = profile?.companyType || "Private Limited";
  const displayIndustry = profile?.industry || "Building & Construction";
  const displayHq = profile?.headquarters || "Mombasa Road, Nairobi";
  const displayWebsiteUrl = profile?.websiteUrl || "https://www.muthokonjo.co.ke";
  const displayWebsite = displayWebsiteUrl.replace(/^https?:\/\//, "");
  const displayPhone = profile?.contactPhone || "0722 123 456";
  const displayEmail = profile?.contactEmail || "info@muthokonjo.co.ke";
  const contactVerification = (profile as any)?.contactVerification || {};
  const contactChannels = contactVerification.channels || {};
  const getContactValue = (channel: string, fallback: string) => contactChannels[channel]?.value || fallback;
  const displayWhatsapp = getContactValue("whatsapp", profile?.socialLinks?.whatsapp || displayPhone);
  const whatsappNumber = displayWhatsapp.replace(/\D/g, "");
  const contactStatus = (channel: string) => contactChannels[channel]?.status === "verified" ? "Verified" : "Reference only";
  const contactStatusClass = (channel: string) => contactChannels[channel]?.status === "verified"
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : "bg-amber-50 text-amber-700 border-amber-200";

  return (
    <AppLayout hideHeader={true}>
      {/* ── SECTION 2 REFERENCE-LOCKED TOP NAVIGATION BAR ── */}
      <header className="sticky top-0 z-50 bg-[#091428] text-white border-b border-slate-800 shadow-xs">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          
          {/* Logo Component */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group cursor-pointer">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs group-hover:scale-105 transition-transform">
              <Compass className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-base tracking-tight text-white leading-none font-display">HAKI</span>
              <span className="text-[10px] font-bold text-slate-400 tracking-widest leading-none mt-0.5 uppercase">NAVIGATOR</span>
            </div>
          </Link>

          {/* Unified Global Search & Location Selector Component */}
          <div className="flex-1 max-w-2xl mx-2 hidden sm:flex items-center">
            <div className="w-full bg-white text-slate-900 rounded-full h-10 px-3.5 flex items-center gap-2 shadow-sm border border-slate-200 transition-all focus-within:ring-2 focus-within:ring-blue-500">
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchQuery.trim()) {
                    navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
                  }
                }}
                placeholder="Search services and organizations..."
                className="bg-transparent text-xs md:text-sm text-slate-900 placeholder:text-slate-400 font-medium focus:outline-none w-full min-w-0"
              />

              {/* Vertical Divider */}
              <div className="h-4 w-px bg-slate-200 shrink-0 mx-1" />

              {/* Location Selector Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0">
                    <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                    <span className="truncate max-w-[120px]">{selectedLocation}</span>
                    <ChevronDown className="h-3 w-3 text-slate-400 shrink-0" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <div className="px-3 py-1.5 text-[10px] font-black uppercase text-slate-400 tracking-wider">Select Location</div>
                  <DropdownMenuSeparator />
                  {["Nairobi, Kenya", "Mombasa, Kenya", "Kisumu, Kenya", "Nakuru, Kenya", "Eldoret, Kenya", "Kiambu, Kenya", "All Kenya"].map((loc) => (
                    <DropdownMenuItem
                      key={loc}
                      className={cn("text-xs font-medium cursor-pointer py-2", selectedLocation === loc && "font-bold text-blue-600 bg-blue-50")}
                      onClick={() => setSelectedLocation(loc)}
                    >
                      <MapPin className="h-3.5 w-3.5 mr-2 text-slate-400" />
                      {loc}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1 md:gap-3 shrink-0">
            
            {/* Ask HAKI Button */}
            <Link href="/ask-haki">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-slate-200 hover:text-white hover:bg-slate-800/80 transition-all text-xs font-bold cursor-pointer">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600/20 text-blue-400 border border-blue-500/30">
                  <MessageSquare className="h-3.5 w-3.5" />
                </div>
                <span className="hidden md:inline">Ask HAKI</span>
              </div>
            </Link>

            {/* Notifications Button */}
            <Link href="/notices">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-slate-200 hover:text-white hover:bg-slate-800/80 transition-all text-xs font-bold cursor-pointer relative">
                <div className="relative flex items-center justify-center">
                  <Bell className="h-4 w-4 text-slate-300" />
                  <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[10px] font-black rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center shadow-xs">
                    {totalUnreadCount || unreadGeneralCount || 3}
                  </span>
                </div>
                <span className="hidden lg:inline ml-1">Notifications</span>
              </div>
            </Link>

            {/* User Profile Dropdown Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 p-1.5 rounded-xl text-slate-200 hover:text-white hover:bg-slate-800/80 transition-all text-xs font-bold cursor-pointer focus:outline-none">
                  <Avatar className="h-8 w-8 border border-slate-700 shadow-xs">
                    <AvatarFallback className="bg-amber-500 text-white font-bold text-xs">{initials}</AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline font-semibold text-slate-100">{user?.name || "John Mwangi"}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:inline" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 mt-1">
                <div className="px-3 py-2 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900 truncate">{user?.name || "John Mwangi"}</p>
                  <p className="text-[11px] text-slate-500 truncate">{user?.email || "john.mwangi@example.com"}</p>
                </div>
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="cursor-pointer text-xs font-medium py-2"><User className="h-4 w-4 mr-2.5 text-slate-500" />My Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/household" className="cursor-pointer text-xs font-medium py-2"><Users className="h-4 w-4 mr-2.5 text-slate-500" />Household</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/workspace" className="cursor-pointer text-xs font-medium py-2"><Briefcase className="h-4 w-4 mr-2.5 text-slate-500" />Workspace</Link>
                </DropdownMenuItem>
                {(user as any)?.role === "admin" && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin" className="cursor-pointer text-xs font-medium py-2"><ShieldCheck className="h-4 w-4 mr-2.5 text-slate-500" />Admin Panel</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                {isAuthenticated ? (
                  <DropdownMenuItem className="text-red-600 focus:text-red-600 cursor-pointer text-xs font-semibold py-2" onClick={() => logout()}>
                    <LogOut className="h-4 w-4 mr-2.5" />Sign out
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem className="text-blue-600 focus:text-blue-600 cursor-pointer text-xs font-semibold py-2" onClick={() => (window.location.href = getLoginUrl())}>
                    <ChevronRight className="h-4 w-4 mr-2.5" />Sign in
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

          </div>
        </div>
      </header>

      <div className="bg-slate-50 min-h-screen pb-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 space-y-6">
          
          {/* 3-COLUMN GLOBAL LAYOUT FRAMEWORK */}
          <div className="flex flex-col lg:flex-row items-start gap-6">

            {/* COLUMN 1: LEFT NAVIGATION SIDEBAR */}
            <aside className="w-56 lg:w-60 xl:w-64 shrink-0 hidden lg:block space-y-6 sticky top-20">
              {/* Navigation Menu List */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white p-3 space-y-1">
                {[
                  { label: "Explore", icon: Compass, href: "/" },
                  { label: "Home", icon: Home, href: "/" },
                  { label: "Organizations", icon: Building2, href: "/directory", active: true },
                  { label: "Notices", icon: Bell, href: "/notices" },
                  { label: "Ask HAKI", icon: MessageSquare, href: "/ask-haki" },
                  { label: "News & Insights", icon: FileText, href: "/news" },
                  { label: "Saved", icon: Bookmark, href: "/saved" },
                  { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
                ].map((item, idx) => (
                  <Link key={idx} href={item.href}>
                    <div className={cn(
                      "flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                      item.active 
                        ? "bg-blue-600 text-white shadow-xs" 
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                    )}>
                      <item.icon className={cn("w-4 h-4 shrink-0", item.active ? "text-white" : "text-slate-500")} />
                      <span>{item.label}</span>
                    </div>
                  </Link>
                ))}
              </Card>

              {/* Work with this Organization Card */}
              <Card className="rounded-3xl border border-slate-200 p-5 bg-slate-50/80 space-y-3">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Work with this organization?</h4>
                <p className="text-xs text-slate-600 leading-relaxed">Claim or manage your organization profile.</p>
                <Button 
                  onClick={() => setClaimOpen(true)} 
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-9 rounded-xl shadow-2xs transition-all"
                >
                  Go to Workspace
                </Button>
              </Card>

              {/* Share Profile Card */}
              <Card className="rounded-3xl border border-slate-200 p-5 bg-white space-y-3">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Share this profile</h4>
                <div className="grid grid-cols-5 gap-1.5">
                  <a 
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    title="Share on Facebook"
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    <span className="text-[9px] font-bold mt-1">FB</span>
                  </a>
                  <a 
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    title="Share on LinkedIn"
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-blue-50 text-blue-800 hover:bg-blue-100 cursor-pointer transition-colors"
                  >
                    <Building2 className="w-4 h-4" />
                    <span className="text-[9px] font-bold mt-1">LinkedIn</span>
                  </a>
                  <a 
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(displayName + " Profile on HAKI Navigator: " + (typeof window !== "undefined" ? window.location.href : ""))}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    title="Share on X (Twitter)"
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-100 text-slate-900 hover:bg-slate-200 cursor-pointer transition-colors"
                  >
                    <Globe className="w-4 h-4" />
                    <span className="text-[9px] font-bold mt-1">X</span>
                  </a>
                  <a 
                    href={`https://wa.me/?text=${encodeURIComponent("Check out " + displayName + " on HAKI Navigator: " + (typeof window !== "undefined" ? window.location.href : ""))}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    title="Share on WhatsApp"
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-green-50 text-green-700 hover:bg-green-100 cursor-pointer transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span className="text-[9px] font-bold mt-1">WhatsApp</span>
                  </a>
                  <button 
                    onClick={copyProfileLink} 
                    title="Copy Link"
                    className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                    <span className="text-[9px] font-bold mt-1">Copy</span>
                  </button>
                </div>
              </Card>

              {/* Get App Card */}
              <Card className="rounded-3xl border border-slate-200 p-5 bg-slate-900 text-white space-y-3">
                <h4 className="text-xs font-black text-amber-400 uppercase tracking-wider">Get the app</h4>
                <p className="text-xs text-slate-300 leading-relaxed">Access offline knowledge packs and organization intelligence on mobile.</p>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => toast({ title: "Google Play Store", description: "HAKI Navigator mobile app link generated!" })}
                    className="w-full bg-slate-800 border-slate-700 text-white hover:bg-slate-700 text-[10px] font-bold h-8 rounded-xl"
                  >
                    Google Play
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => toast({ title: "Apple App Store", description: "HAKI Navigator iOS app link generated!" })}
                    className="w-full bg-slate-800 border-slate-700 text-white hover:bg-slate-700 text-[10px] font-bold h-8 rounded-xl"
                  >
                    App Store
                  </Button>
                </div>
              </Card>
            </aside>

            {/* COLUMN 2: CENTER MAIN CONTENT AREA */}
            <div className="flex-1 min-w-0 space-y-6">
              
                  {/* SECTION 4 REFERENCE-LOCKED ORGANIZATION HERO HEADER */}
              <div className="space-y-4">

                {/* Component 1: Context-Aware Breadcrumbs Navigation */}
                <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 font-medium px-1 gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {profileBreadcrumbs.map((b, idx) => (
                      <React.Fragment key={idx}>
                        {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
                        {b.href ? (
                          <Link href={b.href} className="hover:text-blue-600 font-semibold transition-colors shrink-0">
                            {b.label}
                          </Link>
                        ) : (
                          <span className="text-slate-900 font-bold truncate max-w-[220px] sm:max-w-none shrink-0">{b.label}</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                  <ContextualBackButton fallbackHref={activeEcosystem ? `/directory/search?ecosystem=${activeEcosystem.key}` : "/directory"} />
                </div>

                {/* Component 2 & 3 & 4 & 5 & 6 & 7: Hero Header Card with Cover Image */}
                <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white overflow-hidden">
                  
                  {/* Component 2: Cover Image */}
                  <div className="relative h-44 sm:h-56 md:h-64 w-full bg-slate-900 overflow-hidden">
                    <img
                      src={profile?.coverUrl || "https://images.unsplash.com/photo-1541888946425-d0fbb186c5f3?auto=format&fit=crop&w=1200&q=80"}
                      alt={`${displayName} Cover`}
                      className="w-full h-full object-cover opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <div className="absolute top-4 right-4 flex items-center gap-2">
                      <Badge className="bg-black/60 backdrop-blur-md text-white border-white/20 text-[10px] font-bold px-3 py-1 rounded-full shadow-xs">
                        Official Profile
                      </Badge>
                    </div>
                  </div>

                  {/* Identity & Content Wrapper */}
                  <CardContent className="p-6 sm:p-8 pt-0 relative">
                    
                    {/* Top Header Row with Logo, Info & Action Buttons */}
                    <div className="flex flex-col xl:flex-row items-start xl:items-end justify-between gap-6 -mt-12 sm:-mt-14 mb-6">
                      
                      {/* Component 3: Organization Logo & Identity Block */}
                      <div className="flex items-start sm:items-end gap-4 flex-1">
                        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-slate-900 border-4 border-white shadow-lg flex flex-col items-center justify-center p-3 text-center text-white shrink-0 z-10 bg-gradient-to-b from-slate-900 to-slate-950">
                          {profile?.logoUrl ? (
                            <img src={profile.logoUrl} alt={displayName} className="w-full h-full object-contain rounded-xl" />
                          ) : (
                            <>
                              <Building2 className="w-8 h-8 text-amber-500 mb-1" />
                              <span className="text-[10px] font-black uppercase tracking-tighter leading-none">Muthokonjo</span>
                              <span className="text-[8px] font-bold tracking-widest text-slate-300 mt-0.5 uppercase">Paints & Cement</span>
                            </>
                          )}
                        </div>

                        {/* Title, Badge & Tagline Next to Logo */}
                        <div className="space-y-1.5 pt-2 sm:pt-0">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
                              {displayName}
                            </h1>
                            <div className="flex items-center gap-1 bg-blue-50 border border-blue-200 text-blue-700 px-2.5 py-0.5 rounded-full text-xs font-bold shadow-2xs" title="Official Verified Organization">
                              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 fill-blue-100" />
                              <span>Verified</span>
                            </div>
                          </div>

                          <p className="text-xs sm:text-sm font-extrabold text-blue-900 tracking-tight">
                            {displayTagline}
                          </p>

                          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 flex-wrap">
                            <span className="bg-slate-100 px-2.5 py-0.5 rounded-lg text-slate-800 border border-slate-200/60">
                              {profile?.industry || "Manufacturing"}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="bg-slate-100 px-2.5 py-0.5 rounded-lg text-slate-800 border border-slate-200/60">
                              {profile?.category || "Building & Construction"}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="bg-slate-100 px-2.5 py-0.5 rounded-lg text-slate-800 border border-slate-200/60">
                              Kenyan Owned
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Component 7: Action Buttons (Call, WhatsApp, Website, Directions, Share, Save, Follow) */}
                      <div className="flex items-center gap-2 flex-wrap w-full xl:w-auto shrink-0 pt-2 xl:pt-0">
                        <a href={`tel:${displayPhone}`}>
                          <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 h-9 sm:h-10 rounded-xl px-3.5 shadow-xs transition-all">
                            <Phone className="w-3.5 h-3.5" />
                            Call
                          </Button>
                        </a>

                        <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noopener noreferrer">
                          <Button className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs gap-1.5 h-9 sm:h-10 rounded-xl px-3.5 shadow-xs transition-all">
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </Button>
                        </a>

                        <a href={displayWebsiteUrl} target="_blank" rel="noopener noreferrer">
                          <Button className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-1.5 h-9 sm:h-10 rounded-xl px-3.5 shadow-xs transition-all">
                            <ExternalLink className="w-3.5 h-3.5" />
                            Website
                          </Button>
                        </a>

                        <a href="https://maps.google.com/?q=Muthokonjo+Paints+Cement+Nairobi+Kenya" target="_blank" rel="noopener noreferrer">
                          <Button variant="outline" className="border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs gap-1.5 h-9 sm:h-10 rounded-xl px-3.5 shadow-xs transition-all">
                            <MapPin className="w-3.5 h-3.5 text-slate-500" />
                            Directions
                          </Button>
                        </a>

                        <Button 
                          variant="outline" 
                          onClick={() => {
                            if (typeof navigator !== "undefined" && navigator.share) {
                              navigator.share({ title: displayName, url: window.location.href }).catch(() => {});
                            } else {
                              copyProfileLink();
                            }
                          }}
                          className="border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs gap-1.5 h-9 sm:h-10 rounded-xl px-3.5 shadow-xs transition-all"
                        >
                          <Share2 className="w-3.5 h-3.5 text-slate-500" />
                          Share
                        </Button>

                        <Button 
                          variant="outline"
                          onClick={() => {
                            setIsSaved(!isSaved);
                            toast({
                              title: isSaved ? "Removed from Saved" : "Saved to Favorites",
                              description: isSaved ? `${displayName} removed from your saved list.` : `${displayName} saved for offline reference.`,
                            });
                          }}
                          className={cn(
                            "font-bold text-xs gap-1.5 h-9 sm:h-10 rounded-xl px-3.5 shadow-xs transition-all border-slate-200",
                            isSaved ? "bg-amber-50 text-amber-700 border-amber-300" : "text-slate-700 hover:bg-slate-50"
                          )}
                        >
                          <Bookmark className={cn("w-3.5 h-3.5", isSaved ? "fill-amber-600 text-amber-600" : "text-slate-500")} />
                          {isSaved ? "Saved" : "Save"}
                        </Button>

                        <Button 
                          onClick={() => {
                            setIsFollowing(!isFollowing);
                            toast({
                              title: isFollowing ? "Unfollowed" : "Following Organization",
                              description: isFollowing ? `You will no longer receive updates from ${displayName}.` : `You are now receiving live notices & updates from ${displayName}.`,
                            });
                          }}
                          className={cn(
                            "font-bold text-xs gap-1.5 h-9 sm:h-10 rounded-xl px-3.5 shadow-xs transition-all",
                            isFollowing ? "bg-slate-900 text-white hover:bg-slate-800" : "bg-blue-600 text-white hover:bg-blue-700"
                          )}
                        >
                          <Bell className="w-3.5 h-3.5" />
                          {isFollowing ? "Following" : "Follow"}
                        </Button>
                      </div>
                    </div>

                    {/* Location Metadata Chips & Description */}
                    <div className="space-y-3 pt-1 border-t border-slate-100">
                      
                      {/* Location Metadata Chips: Country • County • City */}
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 flex-wrap pt-1">
                        <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1 rounded-xl border border-slate-200 text-slate-700 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>Kenya</span>
                          <span className="text-slate-300">•</span>
                          <span>Nairobi County</span>
                          <span className="text-slate-300">•</span>
                          <span className="font-bold text-slate-900">Nairobi</span>
                        </div>
                      </div>

                      {/* Short Description */}
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal max-w-5xl">
                        {profile?.description || "One of Kenya's leading manufacturers and suppliers of decorative paints, industrial coatings, waterproofing systems, cement products, and construction solutions."}
                      </p>

                    </div>

                  </CardContent>
                </Card>
              </div>

          {/* SECTION 2: BRAND FEATURED BANNER */}
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 text-white p-8 border border-slate-800 shadow-md">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-7 space-y-3">
                <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/40 font-black text-[10px] tracking-wider uppercase">
                  Kenyan Innovation & Quality
                </Badge>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-tight">
                  Strong Foundations.<br />
                  <span className="text-amber-400">Beautiful Finishes.</span><br />
                  Better Homes.
                </h2>
                <p className="text-sm font-semibold text-slate-300">
                  Building Kenya For Generations
                </p>
              </div>

              {/* Product Visual Mockups */}
              <div className="md:col-span-5 grid grid-cols-3 gap-3">
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10 text-center space-y-2 hover:scale-105 transition-transform">
                  <div className="w-full aspect-3/4 rounded-xl bg-gradient-to-b from-amber-600 to-amber-800 flex items-center justify-center text-white font-black text-xs p-2 shadow-inner">
                    CEMENT 50kg
                  </div>
                  <p className="text-[10px] font-black uppercase text-amber-300">Muthokonjo Cement</p>
                  <p className="text-[8px] text-slate-300">Build for Generations</p>
                </div>

                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10 text-center space-y-2 hover:scale-105 transition-transform">
                  <div className="w-full aspect-3/4 rounded-xl bg-gradient-to-b from-blue-600 to-blue-800 flex items-center justify-center text-white font-black text-xs p-2 shadow-inner">
                    SILK VINYL
                  </div>
                  <p className="text-[10px] font-black uppercase text-blue-300">Silk Vinyl Paint</p>
                  <p className="text-[8px] text-slate-300">Premium Emulsion</p>
                </div>

                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/10 text-center space-y-2 hover:scale-105 transition-transform">
                  <div className="w-full aspect-3/4 rounded-xl bg-gradient-to-b from-emerald-600 to-emerald-800 flex items-center justify-center text-white font-black text-xs p-2 shadow-inner">
                    WEATHER GUARD
                  </div>
                  <p className="text-[10px] font-black uppercase text-emerald-300">Weather Guard</p>
                  <p className="text-[8px] text-slate-300">Exterior Protection</p>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: STICKY ORGANIZATION NAVIGATION TABS */}
          <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-xs p-1.5 flex items-center gap-1 overflow-x-auto scrollbar-none">
            {[
              { id: "overview", label: "Overview", icon: Building2 },
              { id: "services", label: adaptiveTabTitle, icon: Layers },
              { id: "locations", label: "Locations", icon: MapPin },
              { id: "notices", label: "Notices", icon: Bell },
              { id: "documents", label: "Documents", icon: FileText },
              { id: "ask-haki", label: "Ask HAKI", icon: Sparkles },
              { id: "reviews", label: "Reviews", icon: Star },
              { id: "analytics", label: "Organization Intelligence", icon: BarChart3 },
              { id: "workspace", label: "Workspace", icon: Lock },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    "flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer",
                    isActive
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  )}
                >
                  <Icon className={cn("w-3.5 h-3.5", isActive ? "text-amber-400" : "text-slate-500")} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* MAIN TAB CONTENT CONTAINER */}
          <div className="space-y-6">
            
            {/* TAB 1: OVERVIEW */}
              {activeTab === "overview" && (
                <div className="space-y-8">
                  
                  {/* About Section - Reference Image 2-Column Layout */}
                  <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white overflow-hidden">
                    <CardContent className="p-6 sm:p-8">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        
                        {/* Left Column (60%): Header + Paragraph + Read More Link */}
                        <div className="lg:col-span-7 space-y-4">
                          <h2 className="text-xl font-black text-slate-900 tracking-tight">
                            About {displayName}
                          </h2>
                          <p className="text-sm text-slate-700 leading-relaxed font-normal">
                            {displayDesc}
                          </p>
                          <button 
                            onClick={() => {
                              toast({
                                title: `About ${displayName}`,
                                description: displayDesc
                              });
                            }}
                            className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer pt-1"
                          >
                            <span>Read more</span>
                          </button>
                        </div>

                        {/* Right Column (40%): Key Information List with Left Divider Border */}
                        <div className="lg:col-span-5 lg:border-l lg:border-slate-200/80 lg:pl-8 space-y-3.5">
                          {[
                            { label: "Established", val: displayEstablished },
                            { label: "Registration No.", val: displayRegNo },
                            { label: "Type", val: displayType },
                            { label: "Industry", val: displayIndustry },
                            { label: "Headquarters", val: displayHq },
                            { label: "Website", val: displayWebsite, href: displayWebsiteUrl, isLink: true }
                          ].map((info, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0">
                              <span className="font-bold text-slate-500">{info.label}</span>
                              {info.isLink ? (
                                <a href={info.href} target="_blank" rel="noopener noreferrer" className="font-extrabold text-blue-600 hover:underline">
                                  {info.val}
                                </a>
                              ) : (
                                <span className="font-black text-slate-900">{info.val}</span>
                              )}
                            </div>
                          ))}
                        </div>

                      </div>
                    </CardContent>
                  </Card>

                  {/* What Muthokonjo Offers (4 Stat Cards) */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-black text-slate-900">What Muthokonjo Offers</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col items-center text-center space-y-2">
                        <div className="p-3 rounded-2xl bg-blue-50 text-blue-600">
                          <Layers className="w-6 h-6" />
                        </div>
                        <span className="text-2xl font-black text-slate-900">8</span>
                        <span className="text-xs font-bold text-slate-600">Product Categories</span>
                      </div>

                      <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col items-center text-center space-y-2">
                        <div className="p-3 rounded-2xl bg-amber-50 text-amber-600">
                          <Building2 className="w-6 h-6" />
                        </div>
                        <span className="text-2xl font-black text-slate-900">42+</span>
                        <span className="text-xs font-bold text-slate-600">Products</span>
                      </div>

                      <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col items-center text-center space-y-2">
                        <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600">
                          <MapPin className="w-6 h-6" />
                        </div>
                        <span className="text-2xl font-black text-slate-900">15+</span>
                        <span className="text-xs font-bold text-slate-600">Branches & Depots</span>
                      </div>

                      <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col items-center text-center space-y-2">
                        <div className="p-3 rounded-2xl bg-purple-50 text-purple-600">
                          <Store className="w-6 h-6" />
                        </div>
                        <span className="text-2xl font-black text-slate-900">500+</span>
                        <span className="text-xs font-bold text-slate-600">Dealers Nationwide</span>
                      </div>
                    </div>
                  </div>

                  {/* Top Services & Products Grid */}
                  <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                      <CardTitle className="text-lg font-black text-slate-900">Top Services & Products</CardTitle>
                      <Button variant="ghost" size="sm" onClick={() => setActiveTab("services")} className="text-xs font-bold text-blue-600 hover:text-blue-700">
                        View all
                      </Button>
                    </CardHeader>
                    <CardContent className="pt-5">
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                        {[
                          { title: "Cement", sub: "Strong. Durable. Trusted.", color: "bg-amber-600" },
                          { title: "Emulsion Paints", sub: "Premium quality interior & exterior paints", color: "bg-blue-600" },
                          { title: "Decorative Finishes", sub: "Textured & decorative wall finishes", color: "bg-teal-600" },
                          { title: "Waterproofing", sub: "Advanced waterproofing solutions", color: "bg-sky-600" },
                          { title: "Sealants & Additives", sub: "Construction chemicals & additives", color: "bg-emerald-600" }
                        ].map((item, idx) => (
                          <div key={idx} className="p-3.5 rounded-2xl border border-slate-200 hover:border-slate-300 transition-all bg-slate-50/50 space-y-2 flex flex-col justify-between">
                            <div className={cn("w-full h-20 rounded-xl flex items-center justify-center text-white font-black text-xs text-center p-2 shadow-xs", item.color)}>
                              {item.title}
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">{item.title}</p>
                              <p className="text-[10px] text-slate-500 leading-tight mt-0.5">{item.sub}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Explore Our Locations Section */}
                  <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                      <CardTitle className="text-lg font-black text-slate-900">Explore Our Locations</CardTitle>
                      <Button variant="ghost" size="sm" onClick={() => setActiveTab("locations")} className="text-xs font-bold text-blue-600 hover:text-blue-700">
                        View all 15+ locations
                      </Button>
                    </CardHeader>
                    <CardContent className="pt-5">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                        
                        {/* Interactive Visual Map Box */}
                        <div className="md:col-span-6 rounded-2xl border border-slate-200 bg-slate-100 p-4 h-64 flex flex-col justify-between relative overflow-hidden">
                          <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px]" />
                          
                          {/* Map pins representation */}
                          <div className="relative z-10 flex flex-col justify-between h-full">
                            <div className="flex items-center justify-between">
                              <Badge className="bg-slate-900 text-white font-bold text-[10px]">Interactive Map</Badge>
                              <span className="text-[10px] font-bold text-slate-600 bg-white/80 px-2 py-0.5 rounded-full border border-slate-200">Nairobi & Kenya Depots</span>
                            </div>

                            <div className="space-y-1.5 text-center my-auto">
                              <MapPin className="w-8 h-8 text-blue-600 mx-auto animate-bounce" />
                              <p className="text-xs font-black text-slate-900">Mombasa Road HQ & Regional Depots</p>
                              <p className="text-[10px] text-slate-600">Nairobi, Donholm, Ruiru, Mombasa, Nakuru</p>
                            </div>

                            <Button size="sm" asChild className="w-full bg-slate-900 text-white font-bold text-xs h-8">
                              <a href="https://maps.google.com/?q=-1.3200,36.8500" target="_blank" rel="noopener noreferrer">
                                Open in Google Maps
                              </a>
                            </Button>
                          </div>
                        </div>

                        {/* Location List */}
                        <div className="md:col-span-6 space-y-3">
                          {[
                            { name: "Head Office & Factory", addr: "Mombasa Road, Nairobi", status: "Open • Closes 5:00 PM" },
                            { name: "Donholm Depot", addr: "Donholm, Nairobi", status: "Open • Closes 5:00 PM" },
                            { name: "Ruiru Depot", addr: "Ruiru, Kiambu", status: "Open • Closes 5:00 PM" },
                            { name: "Mombasa Depot", addr: "Mombasa Road, Changamwe", status: "Open • Closes 5:00 PM" },
                          ].map((loc, idx) => (
                            <div key={idx} className="p-3 rounded-2xl border border-slate-200 bg-slate-50/50 flex items-center justify-between">
                              <div className="space-y-0.5">
                                <p className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                                  <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                  {loc.name}
                                </p>
                                <p className="text-[11px] text-slate-500 pl-5">{loc.addr}</p>
                                <p className="text-[10px] font-bold text-emerald-600 pl-5">{loc.status}</p>
                              </div>
                              <a href={`https://maps.google.com/?q=${encodeURIComponent(loc.name + " " + loc.addr)}`} target="_blank" rel="noopener noreferrer">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600 hover:text-slate-900">
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </Button>
                              </a>
                            </div>
                          ))}
                        </div>

                      </div>
                    </CardContent>
                  </Card>

                  {/* Ask HAKI Section */}
                  <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white">
                    <CardHeader className="pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-amber-500" />
                        <CardTitle className="text-lg font-black text-slate-900">Ask HAKI About {displayName}</CardTitle>
                      </div>
                      <p className="text-xs text-slate-500">Query verified HAKI knowledge for instant, accurate answers regarding products, specs, and procedures.</p>
                    </CardHeader>
                    <CardContent className="pt-5 space-y-4">
                      
                      {/* Preset Pills */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {presetQuestions.map((q, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleAskHaki(q)}
                            className="px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                          >
                            "{q}"
                          </button>
                        ))}
                      </div>

                      {/* Input Form */}
                      <div className="flex gap-2">
                        <Input
                          placeholder="Ask anything about Muthokonjo Paints & Cement..."
                          value={hakiQuery}
                          onChange={(e) => setHakiQuery(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter' && hakiQuery) handleAskHaki(hakiQuery); }}
                          className="rounded-xl h-10 text-xs"
                        />
                        <Button
                          onClick={() => hakiQuery && handleAskHaki(hakiQuery)}
                          disabled={isHakiLoading}
                          className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 rounded-xl shrink-0"
                        >
                          {isHakiLoading ? "Thinking..." : "Ask HAKI"}
                        </Button>
                      </div>

                      {/* Response Box */}
                      {hakiAnswer && (
                        <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 animate-in fade-in duration-200">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <span className="text-xs font-black text-amber-400 flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5" /> Ask HAKI Verified Answer
                            </span>
                            <Badge className={cn("text-[9px] font-extrabold", hakiAnswer.isComplete ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-300")}>
                              {hakiAnswer.isComplete ? "100% HAKI Knowledge" : "Supplementary External Info Added"}
                            </Badge>
                          </div>

                          <div className="space-y-2">
                            <p className="text-xs text-slate-300 font-medium">
                              <strong className="text-white">Query:</strong> "{hakiAnswer.query}"
                            </p>

                            <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs text-slate-100 leading-relaxed">
                              <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 uppercase tracking-wider mb-1">
                                <CheckCircle2 className="w-3 h-3" /> Verified HAKI Knowledge
                              </div>
                              {hakiAnswer.verifiedContent}
                            </div>

                            {hakiAnswer.externalContext && (
                              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/50 text-xs text-amber-200 leading-relaxed">
                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-400 uppercase tracking-wider mb-1">
                                  <Info className="w-3 h-3" /> Supplementary External Context
                                </div>
                                {hakiAnswer.externalContext}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                    </CardContent>
                  </Card>

                </div>
              )}

              {/* TAB 2: PRODUCTS / SERVICES (SECTION 8 - ADAPTIVE INTELLIGENCE) */}
              {activeTab === "services" && (
                <AdaptiveProductsServicesCatalogue
                  profile={profile}
                  offerings={offerings}
                  onTabTitleDetermined={(title) => setAdaptiveTabTitle(title)}
                  onAskHaki={(query) => handleAskHaki(query)}
                />
              )}

              {/* TAB 3: LOCATIONS & BRANCH NETWORK (SECTION 9 - REFERENCE-LOCKED LOCATION INTELLIGENCE) */}
              {activeTab === "locations" && (
                <OrganizationLocationsNetwork
                  profile={profile}
                  locations={profile?.locations || []}
                  onAskHaki={(query) => handleAskHaki(query)}
                  onSelectService={(srv) => {
                    setActiveTab("services");
                    handleAskHaki(`Tell me about ${srv}`);
                  }}
                />
              )}

              {/* TAB 5: NOTICES */}
              {activeTab === "notices" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Organization Notices & Announcements</h3>
                    <p className="text-xs text-slate-500">Official notices published by Muthokonjo Paints & Cement Ltd.</p>
                  </div>

                  <div className="space-y-4">
                    {[
                      { title: "New Generation Pozzolana Cement Launch", date: "July 2026", cat: "Product Launch", body: "We are pleased to introduce our newly enhanced 42.5N Structural Cement formulated for extreme durability and reduced setting times." },
                      { title: "Public Advisory: Authorized Dealer Verification", date: "June 2026", cat: "Public Advisory", body: "To ensure genuine quality, always confirm authorized dealer status using the official HAKI Navigator verification badge." },
                      { title: "Factory Maintenance Scheduled Notice", date: "May 2026", cat: "Advisory", body: "Mombasa Road factory unit 2 will undergo scheduled maintenance on May 15th. Depots will remain fully stocked during this window." },
                    ].map((notice, idx) => (
                      <Card key={idx} className="rounded-2xl border border-slate-200 p-5 space-y-2 bg-white">
                        <div className="flex items-center justify-between">
                          <Badge className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px]">{notice.cat}</Badge>
                          <span className="text-[10px] font-bold text-slate-400">{notice.date}</span>
                        </div>
                        <h4 className="text-sm font-black text-slate-900">{notice.title}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{notice.body}</p>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 6: DOCUMENTS & KNOWLEDGE RESOURCES (SECTION 10 - REFERENCE-LOCKED IMPLEMENTATION) */}
              {activeTab === "documents" && (
                <OrganizationDocumentsRepository
                  profile={profile}
                  documents={profile?.documents || []}
                  onAskHaki={(query) => handleAskHaki(query)}
                  onSelectService={(srv) => {
                    setActiveTab("services");
                    handleAskHaki(`Tell me about ${srv}`);
                  }}
                />
              )}

              {/* TAB 7: ASK HAKI */}
              {activeTab === "ask-haki" && (
                <div className="space-y-6">
                  <div className="p-6 rounded-3xl bg-slate-900 text-white space-y-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-6 h-6 text-amber-400" />
                      <h3 className="text-xl font-black">Ask HAKI - Muthokonjo Assistant</h3>
                    </div>
                    <p className="text-xs text-slate-300">Ask any technical, pricing, or product procedure question. Answers are retrieved first from verified HAKI knowledge.</p>
                    
                    <div className="flex gap-2 pt-2">
                      <Input
                        placeholder="Type question about cement, paints, waterproofing, mixing ratio..."
                        value={hakiQuery}
                        onChange={(e) => setHakiQuery(e.target.value)}
                        className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-400 text-xs h-10 rounded-xl"
                      />
                      <Button onClick={() => hakiQuery && handleAskHaki(hakiQuery)} className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs px-5 h-10 rounded-xl">
                        Ask HAKI
                      </Button>
                    </div>
                  </div>

                  {hakiAnswer && (
                    <Card className="rounded-2xl border border-slate-200 p-5 space-y-3 bg-white">
                      <div className="flex items-center justify-between border-b pb-2">
                        <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-amber-500" /> Response for: "{hakiAnswer.query}"
                        </span>
                        <Badge className="bg-emerald-100 text-emerald-800 text-[10px]">Verified HAKI Knowledge</Badge>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed font-medium p-3 bg-slate-50 rounded-xl">
                        {hakiAnswer.verifiedContent}
                      </p>
                    </Card>
                  )}
                </div>
              )}

              {/* TAB 8: REVIEWS */}
              {activeTab === "reviews" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-black text-slate-900">Customer Reviews & Experiences</h3>
                      <p className="text-xs text-slate-500">Structured service experience feedback from verified customers.</p>
                    </div>
                    <Button onClick={() => setFeedbackModalOpen(true)} className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-9 rounded-xl">
                      Leave Feedback
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {reviews.length > 0 ? (
                      reviews.map((rev: any, idx: number) => (
                        <Card key={idx} className="rounded-2xl border border-slate-200 p-4 space-y-2 bg-white">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-slate-900">{rev.authorName || "Verified Customer"}</span>
                            <div className="flex items-center text-amber-500 text-xs">
                              <Star className="w-3.5 h-3.5 fill-amber-500" /> {rev.rating || 5}.0
                            </div>
                          </div>
                          <p className="text-xs text-slate-600">{rev.feedbackText || rev.comment || "Great experience buying cement and paints at Muthokonjo."}</p>
                        </Card>
                      ))
                    ) : (
                      [
                        { name: "Engineer Samuel Ochieng", text: "Ordered 200 bags of cement for a commercial site in Ruiru. Excellent quality and prompt delivery.", rating: 5 },
                        { name: "Grace Wanjiku", text: "Used Silk Vinyl for my home renovation in Kilimani. The color matching service at Westlands depot was flawless.", rating: 5 },
                        { name: "David Mutua", text: "Very reliable waterproofing products. Fixed my leaking slab completely.", rating: 4.8 }
                      ].map((rev, idx) => (
                        <Card key={idx} className="rounded-2xl border border-slate-200 p-4 space-y-2 bg-white">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-slate-900">{rev.name}</span>
                            <div className="flex items-center text-amber-500 text-xs">
                              <Star className="w-3.5 h-3.5 fill-amber-500" /> {rev.rating}
                            </div>
                          </div>
                          <p className="text-xs text-slate-600">{rev.text}</p>
                        </Card>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 9: ANALYTICS */}
              {activeTab === "analytics" && (
                <div className="space-y-6">
                  <OrganizationAnalyticsDashboard />
                </div>
              )}

              {/* TAB 10: WORKSPACE (SECTION 15 - SECURE ORGANIZATION WORKSPACE IMPLEMENTATION) */}
              {activeTab === "workspace" && (
                <OrganizationWorkspacePanel
                  profile={profile}
                  onAskHaki={(query) => handleAskHaki(query)}
                  onNavigateTab={(tab) => setActiveTab(tab as any)}
                  onOpenClaimModal={() => setClaimOpen(true)}
                />
              )}

            </div>
            </div>
            {/* END COLUMN 2: CENTER MAIN CONTENT AREA */}

            {/* COLUMN 3: RIGHT INTELLIGENCE SIDEBAR (PHASE 4 REFERENCE-LOCKED) */}
            <aside className="w-80 xl:w-84 shrink-0 hidden xl:block space-y-6 sticky top-20">
              
              {/* CARD 1: TRUST INTELLIGENCE */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white overflow-hidden">
                <CardHeader className="pb-3 border-b border-slate-100 bg-emerald-50/60">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <ShieldCheck className="w-5 h-5 text-emerald-700" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-black text-slate-900">Trust Intelligence</CardTitle>
                      <p className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> High Trust • Verified Organization
                      </p>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-4 space-y-4">
                  <div className="space-y-2 text-xs font-semibold text-slate-700">
                    {[
                      { item: "Registered with CAC", detail: "BRS Reg C. 6293" },
                      { item: "KRA PIN Verified", detail: "P051123456Z" },
                      { item: "Official Contacts Verified", detail: "+254 722 123 456" },
                      { item: "Active Business", detail: "Compliant" },
                      { item: "Website Verified", detail: "muthokonjo.co.ke" },
                      { item: "Physical Locations Verified", detail: "Mombasa Rd HQ" }
                    ].map((row, idx) => (
                      <div key={idx} className="flex items-center justify-between text-slate-700 py-1 border-b border-slate-100 last:border-0">
                        <span className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{row.item}</span>
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200/60">
                          {row.detail}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-black">
                      <span className="text-slate-900">Trust Score</span>
                      <span className="text-emerald-700 font-extrabold">92 / 100</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-emerald-600 h-full rounded-full transition-all" style={{ width: "92%" }} />
                    </div>
                  </div>

                  <button
                    onClick={() => setTrustModalOpen(true)}
                    className="text-[11px] font-bold text-blue-600 hover:underline block text-center w-full pt-1"
                  >
                    What does this score mean?
                  </button>
                </CardContent>
              </Card>

              {/* CARD 2: VERIFIED CONTACT REFERENCE */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white overflow-hidden">
                <CardHeader className="pb-3 border-b border-slate-100 bg-blue-50/60">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-blue-100 text-blue-800 border border-blue-200">
                        <ShieldCheck className="w-5 h-5 text-blue-700" />
                      </div>
                      <div>
                        <CardTitle className="text-base font-black text-slate-900">Official Contact Reference</CardTitle>
                        <p className="text-[10px] font-bold text-blue-700">Use this to check impersonation claims</p>
                      </div>
                    </div>
                    <Badge className="text-[9px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                      Reference first
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-3">
                  <p className="text-[11px] leading-relaxed text-slate-600">
                    Compare callers, emails, WhatsApp numbers, and websites with the channels below. HAKI never asks for an OTP, PIN, password, or payment through an unlisted contact.
                  </p>
                  <div className="space-y-2">
                    {[
                      { channel: "phone", label: "Phone / Customer Care", value: getContactValue("phone", displayPhone), href: `tel:${getContactValue("phone", displayPhone)}`, icon: Phone },
                      { channel: "email", label: "Official Email", value: getContactValue("email", displayEmail), href: `mailto:${getContactValue("email", displayEmail)}`, icon: Mail },
                      { channel: "whatsapp", label: "WhatsApp", value: displayWhatsapp, href: `https://wa.me/${whatsappNumber}`, icon: MessageCircle },
                      { channel: "website", label: "Official Website", value: displayWebsite, href: displayWebsiteUrl, icon: Globe },
                    ].map((contact) => {
                      const ContactIcon = contact.icon;
                      return (
                        <div key={contact.channel} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 text-[11px] font-black text-slate-800">
                              <ContactIcon className="w-3.5 h-3.5 text-blue-600" />
                              {contact.label}
                            </span>
                            <span className={cn("text-[9px] font-extrabold px-1.5 py-0.5 rounded-md border", contactStatusClass(contact.channel))}>
                              {contactStatus(contact.channel)}
                            </span>
                          </div>
                          <a href={contact.href} target={contact.channel === "website" || contact.channel === "whatsapp" ? "_blank" : undefined} rel={contact.channel === "website" || contact.channel === "whatsapp" ? "noopener noreferrer" : undefined} className="block text-[11px] font-bold text-blue-700 hover:underline break-all pl-5">
                            {contact.value}
                          </a>
                        </div>
                      );
                    })}
                  </div>
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-[10px] leading-relaxed text-amber-900">
                    <div className="flex items-center gap-1.5 font-black uppercase tracking-wide mb-1">
                      <AlertCircle className="w-3.5 h-3.5" /> Anti-scam reminder
                    </div>
                    <p>{contactVerification.antiScamNote || "Only trust a channel after HAKI marks it Verified and the domain matches the official website. Report suspicious requests through HAKI."}</p>
                    <a href={contactVerification.sourceUrl || displayWebsiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 mt-2 font-bold text-amber-800 hover:underline">
                      <ExternalLink className="w-3 h-3" /> Review source record
                    </a>
                  </div>
                </CardContent>
              </Card>

              {/* CARD 3: ORGANIZATION INTELLIGENCE (30 DAYS) */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white overflow-hidden">
                <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-black text-slate-900">Organization Intelligence</CardTitle>
                    <p className="text-[10px] font-bold text-slate-500">30-Day Executive Activity</p>
                  </div>
                  <Badge variant="outline" className="text-[9px] font-bold text-blue-600 bg-blue-50 border-blue-200">Live</Badge>
                </CardHeader>

                <CardContent className="pt-4 space-y-3">
                  {[
                    { label: "Profile Views", val: "12,450", change: "+18%" },
                    { label: "Website Clicks", val: "1,105", change: "+15%" },
                    { label: "Phone Calls", val: "870", change: "+12%" },
                    { label: "WhatsApp Clicks", val: "2,231", change: "+25%" },
                    { label: "Direction Requests", val: "1,540", change: "+17%" }
                  ].map((metric, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                      <span className="font-bold text-slate-700">{metric.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-900">{metric.val}</span>
                        <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200">
                          {metric.change}
                        </span>
                      </div>
                    </div>
                  ))}

                  <Button
                    onClick={() => setActiveTab("analytics")}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-9 rounded-xl mt-2"
                  >
                    View All Analytics & Reports
                  </Button>
                </CardContent>
              </Card>

              {/* CARD 3: POPULAR SERVICES */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white">
                <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                  <CardTitle className="text-base font-black text-slate-900">Popular Services</CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => setActiveTab("services")} className="text-xs font-bold text-blue-600 hover:text-blue-700 p-0 h-auto">
                    View all
                  </Button>
                </CardHeader>

                <CardContent className="pt-4 space-y-2.5">
                  {[
                    { num: "1", name: "Cement (All Types)", reqs: "4,120 requests" },
                    { num: "2", name: "Silk Vinyl Paint", reqs: "3,210 requests" },
                    { num: "3", name: "Weather Guard Paint", reqs: "2,870 requests" },
                    { num: "4", name: "Wall Putty", reqs: "1,950 requests" },
                    { num: "5", name: "Waterproofing Solutions", reqs: "1,430 requests" }
                  ].map((srv, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-800 font-black text-[10px] flex items-center justify-center shrink-0">
                          {srv.num}
                        </span>
                        <span className="font-bold text-slate-900">{srv.name}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium">{srv.reqs}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* CARD 4: CUSTOMER EXPERIENCE (30 DAYS) */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white">
                <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-black text-slate-900">Customer Experience</CardTitle>
                    <p className="text-[10px] font-bold text-slate-500">30-Day Score & Feedback</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setActiveTab("reviews")} className="text-xs font-bold text-blue-600 hover:text-blue-700 p-0 h-auto">
                    Read reviews
                  </Button>
                </CardHeader>

                <CardContent className="pt-4 space-y-3">
                  <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200/80 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1 text-amber-600 text-sm font-black">
                        <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                        <span>4.6</span>
                        <span className="text-xs text-slate-500 font-normal">/ 5.0</span>
                      </div>
                      <p className="text-[10px] text-slate-600 font-semibold mt-0.5">Based on 820 verified reviews</p>
                    </div>
                    <Badge className="bg-amber-500 text-white font-extrabold text-[10px]">Excellent</Badge>
                  </div>

                  <div className="space-y-2 text-xs">
                    {[
                      { label: "Quality", score: "4.7", pct: 94 },
                      { label: "Customer Service", score: "4.5", pct: 90 },
                      { label: "Timeliness", score: "4.4", pct: 88 },
                      { label: "Value for Money", score: "4.6", pct: 92 },
                      { label: "Availability", score: "4.5", pct: 90 }
                    ].map((cat, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                          <span>{cat.label}</span>
                          <span className="text-slate-900">{cat.score}</span>
                        </div>
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-amber-500 h-full rounded-full" style={{ width: `${cat.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* COMPONENT 4: HAKI KNOWLEDGE COVERAGE */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white">
                <CardHeader className="pb-3 border-b border-slate-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-black text-slate-900">Knowledge Coverage</CardTitle>
                      <p className="text-[10px] font-bold text-slate-500">Indexed HAKI Knowledge Graph</p>
                    </div>
                    <Badge variant="outline" className="text-[9px] font-bold text-blue-600 bg-blue-50">92% Total</Badge>
                  </div>
                </CardHeader>

                <CardContent className="pt-4 space-y-3">
                  {[
                    { label: "Organization Profile & Executive", pct: 100 },
                    { label: "Products & Technical Catalogs", pct: 95 },
                    { label: "Services & Compliance Specs", pct: 92 },
                    { label: "Branch & Depot Network", pct: 90 },
                    { label: "Certifications & Standards", pct: 85 },
                    { label: "Public Notices & Bulletins", pct: 94 },
                  ].map((k, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-slate-700">{k.label}</span>
                        <span className="text-slate-900">{k.pct}%</span>
                      </div>
                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-blue-600 h-full rounded-full" style={{ width: `${k.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* COMPONENT 5: DATA PROVENANCE & SOURCES */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white">
                <CardHeader className="pb-3 border-b border-slate-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-black text-slate-900">Data Provenance</CardTitle>
                      <p className="text-[10px] font-bold text-slate-500">Verified Origin & Audit Trail</p>
                    </div>
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  </div>
                </CardHeader>

                <CardContent className="pt-4 space-y-2.5">
                  {[
                    { name: "Organization Direct Submission", tag: "Official Desk", status: "Verified" },
                    { name: "Business Registration Service", tag: "Govt Registry", status: "Verified" },
                    { name: "KRA Taxpayer Register", tag: "Govt Registry", status: "Verified" },
                    { name: "Official Domain DNS", tag: "Domain Validated", status: "Live Sync" },
                    { name: "HAKI Field Audit Team", tag: "Site Inspected", status: "Audited 2026" },
                    { name: "Community Feedback", tag: "820 Reviews", status: "Moderated" },
                  ].map((src, idx) => (
                    <div key={idx} className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-slate-900 block">{src.name}</span>
                        <span className="text-[10px] text-slate-500 font-medium">{src.tag}</span>
                      </div>
                      <span className="text-[9px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        {src.status}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* COMPONENT 6: QUICK ACTIONS */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white">
                <CardHeader className="pb-3 border-b border-slate-100">
                  <CardTitle className="text-base font-black text-slate-900">Quick Actions</CardTitle>
                </CardHeader>

                <CardContent className="pt-4 space-y-2.5">
                  <Button 
                    variant="outline"
                    onClick={() => setFeedbackModalOpen(true)}
                    className="w-full justify-start text-xs font-bold h-9 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-amber-500" />
                    Report Issue or Incorrect Info
                  </Button>

                  <Button 
                    variant="outline"
                    onClick={() => setFeedbackModalOpen(true)}
                    className="w-full justify-start text-xs font-bold h-9 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-blue-500" />
                    Suggest Profile Update
                  </Button>

                  <Button 
                    onClick={() => setClaimOpen(true)}
                    className="w-full justify-start text-xs font-bold h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white gap-2 shadow-2xs"
                  >
                    <Building className="w-4 h-4 text-emerald-400" />
                    Claim Organization Profile
                  </Button>

                  <Button 
                    variant="outline"
                    onClick={() => {
                      toast({
                        title: "Downloading Profile Package",
                        description: `Generating offline intelligence summary for ${displayName}...`,
                      });
                    }}
                    className="w-full justify-start text-xs font-bold h-9 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 gap-2"
                  >
                    <Download className="w-4 h-4 text-slate-500" />
                    Download Profile PDF / Package
                  </Button>

                  <Button 
                    variant="outline"
                    onClick={() => {
                      toast({
                        title: "HAKI Verification Inquiry",
                        description: "Verification team dispatched. Contacting desk at verification@haki.or.ke",
                      });
                    }}
                    className="w-full justify-start text-xs font-bold h-9 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 gap-2"
                  >
                    <Shield className="w-4 h-4 text-emerald-600" />
                    Contact Verification Desk
                  </Button>
                </CardContent>
              </Card>

              {/* COMPONENT 7: LAST VERIFIED & AUDIT TIMESTAMPS */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-slate-50/90">
                <CardContent className="p-4 space-y-2 text-[11px] font-semibold text-slate-600">
                  <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                    <span>Last Profile Update</span>
                    <strong className="text-slate-900">Today, 08:30 AM</strong>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                    <span>Last Physical Verification</span>
                    <strong className="text-emerald-700 font-bold">July 28, 2026</strong>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                    <span>Knowledge Graph Sync</span>
                    <strong className="text-blue-700 font-bold">Live Real-Time</strong>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span>Analytics Refresh</span>
                    <strong className="text-slate-900">15 minutes ago</strong>
                  </div>
                </CardContent>
              </Card>

            </aside>
            {/* END COLUMN 3: RIGHT INTELLIGENCE SIDEBAR */}

          </div>
          {/* END 3-COLUMN GLOBAL LAYOUT FRAMEWORK */}

          {/* SECTION 15: BOTTOM CONTACT & SOCIAL FOOTER BAR */}
          <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-600">
            <div className="flex items-center gap-6 flex-wrap">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-600" />
                <span>Call Us: <strong className="text-slate-900">{displayPhone}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-green-600" />
                <span>WhatsApp: <strong className="text-slate-900">{displayWhatsapp}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-600" />
                <span>Email Us: <strong className="text-slate-900">{displayEmail}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500" />
                <span>Working Hours: <strong className="text-slate-900">Mon - Sat: 8:00 AM - 5:00 PM</strong></span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-bold text-slate-700">Follow Us:</span>
              <a href="https://facebook.com" target="_blank" className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700">
                <Globe className="w-3.5 h-3.5" />
              </a>
              <a href="https://instagram.com" target="_blank" className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700">
                <Sparkles className="w-3.5 h-3.5" />
              </a>
              <a href="https://linkedin.com" target="_blank" className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700">
                <Building2 className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

        </div>
      </div>

      {/* CLAIM WORKSPACE MODAL */}
      <Dialog open={claimOpen} onOpenChange={setClaimOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900">Claim {displayName} Workspace</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Submit proof of official representation to manage products, branches, team members, and notices.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => { e.preventDefault(); claimMutation.mutate({ businessProfileId: profile?.id || 1, claimDescription: claimDetails }); }} className="space-y-4 pt-2">
            <Textarea
              placeholder="Provide your designation, work email, and business registration document reference..."
              value={claimDetails}
              onChange={(e) => setClaimDetails(e.target.value)}
              className="rounded-2xl text-xs h-28"
              required
            />
            <Button type="submit" disabled={claimMutation.isPending} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-10 rounded-xl">
              {claimMutation.isPending ? "Submitting..." : "Submit Verification Request"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* TRUST SCORE EXPLAINER MODAL */}
      <Dialog open={trustModalOpen} onOpenChange={setTrustModalOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900">Understanding HAKI Trust Score (92/100)</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Trust scores are calculated algorithmically based on official statutory cross-checks, physical site verifications, and public notice clarity.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 pt-2 text-xs text-slate-700">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <strong className="text-slate-900 block font-black">Statutory Registration (+30 pts)</strong>
              <p className="text-[11px] text-slate-600">Cross-checked against BRS (Business Registration Service) and CAC statutory registries.</p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <strong className="text-slate-900 block font-black">KRA Tax Compliance (+20 pts)</strong>
              <p className="text-[11px] text-slate-600">Active KRA PIN & KEBS Diamond Mark quality compliance verified.</p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <strong className="text-slate-900 block font-black">Physical Site & Branch Audit (+25 pts)</strong>
              <p className="text-[11px] text-slate-600">Physical factory on Mombasa Road and regional depots verified on ground.</p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <strong className="text-slate-900 block font-black">Response Performance (+17 pts)</strong>
              <p className="text-[11px] text-slate-600">High completion rate on Ask HAKI inquiries and customer experience feedback.</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* STRUCTURED FEEDBACK MODAL */}
      <StructuredFeedbackModal
        open={feedbackModalOpen}
        onOpenChange={setFeedbackModalOpen}
        businessProfileId={profile?.id || 1}
        businessName={displayName}
      />
    </AppLayout>
  );
}
