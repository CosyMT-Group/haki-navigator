import React, { useState } from "react";
import { useRoute, Link, useLocation } from "wouter";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import StructuredFeedbackModal from "@/components/StructuredFeedbackModal";
import { OrganizationAnalyticsDashboard } from "@/components/OrganizationAnalyticsDashboard";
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
  ChevronRight,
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
    "overview" | "services" | "journeys" | "locations" | "notices" | "documents" | "ask-haki" | "reviews" | "analytics" | "workspace"
  >("overview");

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

  // Section 8 Products / Services State
  const [serviceSearchQuery, setServiceSearchQuery] = useState("");
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState("all");
  const [expandedOfferingId, setExpandedOfferingId] = useState<string | null>(null);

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

  const presetQuestions = [
    "What types of cement do you manufacture?",
    "Where can I buy Muthokonjo products near me?",
    "How do I waterproof my house?",
    "Do you offer bulk discounts?"
  ];

  const handleAskHaki = (questionText: string) => {
    setHakiQuery(questionText);
    setIsHakiLoading(true);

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
  const displayWebsite = profile?.websiteUrl || "www.muthokonjo.co.ke";
  const displayPhone = profile?.contactPhone || "0722 123 456";
  const displayEmail = profile?.contactEmail || "info@muthokonjo.co.ke";
  const displayWhatsapp = "0722 123 456";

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
                placeholder="Search services, organizations, journeys..."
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
                  { label: "Human Journeys", icon: Users, href: "/journeys" },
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

                {/* Component 1: Breadcrumbs Navigation */}
                <div className="flex items-center justify-between text-xs text-slate-500 font-medium px-1">
                  <div className="flex items-center gap-2">
                    <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
                    <span className="text-slate-300">/</span>
                    <Link href="/directory" className="hover:text-blue-600 transition-colors">Organizations</Link>
                    <span className="text-slate-300">/</span>
                    <span className="text-slate-900 font-bold truncate max-w-[200px] sm:max-w-none">{displayName}</span>
                  </div>
                  <ContextualBackButton fallbackHref="/directory" />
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
                    
                    {/* Top Header Row with Logo and Action Buttons */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 mb-6">
                      
                      {/* Component 3: Organization Logo */}
                      <div className="flex items-end gap-4">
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
                      </div>

                      {/* Component 7: Action Buttons (Call, WhatsApp, Website, Directions, Share, Save, Follow) */}
                      <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto shrink-0 pt-2 sm:pt-0">
                        <a href={`tel:${displayPhone}`}>
                          <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 h-9 sm:h-10 rounded-xl px-3.5 shadow-xs transition-all">
                            <Phone className="w-3.5 h-3.5" />
                            Call
                          </Button>
                        </a>

                        <a href={`https://wa.me/254722123456`} target="_blank" rel="noopener noreferrer">
                          <Button className="bg-green-600 hover:bg-green-700 text-white font-bold text-xs gap-1.5 h-9 sm:h-10 rounded-xl px-3.5 shadow-xs transition-all">
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </Button>
                        </a>

                        <a href={`https://${displayWebsite}`} target="_blank" rel="noopener noreferrer">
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

                    {/* Component 4 & 5 & 6: Organization Details & Metadata Chips */}
                    <div className="space-y-3">
                      
                      {/* Name and Verified Badge */}
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
                          {displayName}
                        </h1>
                        <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 text-blue-700 px-2.5 py-1 rounded-full text-xs font-bold shadow-2xs" title="Official Verified Organization">
                          <CheckCircle2 className="w-4 h-4 text-blue-600 fill-blue-100" />
                          <span>Verified</span>
                        </div>
                      </div>

                      {/* Industry • Category Metadata Line */}
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-600 flex-wrap">
                        <span className="bg-slate-100 px-2.5 py-1 rounded-lg text-slate-800 border border-slate-200/60">
                          {profile?.industry || "Building Materials"}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="bg-slate-100 px-2.5 py-1 rounded-lg text-slate-800 border border-slate-200/60">
                          {profile?.category || "Paints & Construction Materials"}
                        </span>
                      </div>

                      {/* Location Metadata Chips: Country • County • City */}
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 flex-wrap pt-0.5">
                        <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>Kenya</span>
                          <span className="text-slate-300">•</span>
                          <span>Nairobi County</span>
                          <span className="text-slate-300">•</span>
                          <span className="font-bold text-slate-900">Nairobi</span>
                        </div>
                      </div>

                      {/* Short Description */}
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal pt-1 max-w-4xl">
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
              { id: "services", label: "Products / Services", icon: Layers },
              { id: "journeys", label: "Human Journeys", icon: Compass },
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
                  
                  {/* About Section */}
                  <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white">
                    <CardHeader className="pb-3 border-b border-slate-100">
                      <CardTitle className="text-lg font-black text-slate-900">
                        About {displayName}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-5 space-y-6">
                      <p className="text-sm text-slate-700 leading-relaxed font-normal">
                        {displayDesc}
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                          <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Established</span>
                          <span className="text-sm font-black text-slate-900">{displayEstablished}</span>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                          <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Registration No.</span>
                          <span className="text-sm font-black text-slate-900">{displayRegNo}</span>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                          <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Type</span>
                          <span className="text-sm font-black text-slate-900">{displayType}</span>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                          <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Industry</span>
                          <span className="text-sm font-black text-slate-900">{displayIndustry}</span>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                          <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Headquarters</span>
                          <span className="text-sm font-black text-slate-900">{displayHq}</span>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                          <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Website</span>
                          <a href={`https://${displayWebsite}`} target="_blank" rel="noopener noreferrer" className="text-sm font-black text-blue-600 hover:underline">
                            {displayWebsite}
                          </a>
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

                  {/* Human Journeys We Support */}
                  <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white">
                    <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-lg font-black text-slate-900">Human Journeys We Support</CardTitle>
                        <p className="text-xs text-slate-500">Step-by-step guidance linking directly into the HAKI Human Journey Engine</p>
                      </div>
                      <Link href="/journeys">
                        <Button variant="ghost" size="sm" className="text-xs font-bold text-blue-600 hover:text-blue-700">
                          View all journeys
                        </Button>
                      </Link>
                    </CardHeader>
                    <CardContent className="pt-5">
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                        {[
                          { title: "Build a House", desc: "Complete guidance from planning to finishing", icon: "🏡" },
                          { title: "Renovate a Home", desc: "Step-by-step renovation made easy", icon: "🖌️" },
                          { title: "Start Construction Business", desc: "Start, register & grow your business", icon: "👷" },
                          { title: "Buy Building Materials", desc: "Find quality materials near you", icon: "🧱" },
                          { title: "Waterproof Your Property", desc: "Protect your property from dampness", icon: "☂️" }
                        ].map((journey, idx) => (
                          <Link key={idx} href="/journeys">
                            <div className="p-3.5 rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-xs transition-all bg-slate-50/50 h-full flex flex-col justify-between space-y-3 cursor-pointer group">
                              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-xl shadow-2xs group-hover:scale-105 transition-transform">
                                {journey.icon}
                              </div>
                              <div>
                                <p className="text-xs font-black text-slate-900 group-hover:text-blue-600 transition-colors">{journey.title}</p>
                                <p className="text-[10px] text-slate-500 leading-tight mt-1">{journey.desc}</p>
                              </div>
                            </div>
                          </Link>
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

              {/* SECTION 8 — PRODUCTS / SERVICES (ADAPTIVE INTELLIGENCE IMPLEMENTATION) */}
              {activeTab === "services" && (() => {
                const defaultOfferingsList = [
                  {
                    id: "offering-1",
                    type: "product" as const,
                    name: "Muthokonjo Cement 50kg (Build for Generations)",
                    category: "Cement & Construction",
                    badge: "KEBS Diamond Mark",
                    imageIcon: "🧱",
                    description: "High-grade 32.5R & 42.5N Pozzolana Cement engineered for structural foundations, high-rise masonry, plastering, and heavy civil engineering works.",
                    fullSpecs: "Formulated with ultra-fine volcanic pozzolana for reduced heat of hydration and superior resistance to chemical sulphate attack. Fully compliant with East African standard KS EAS 18-1.",
                    availability: "Online & Physical Depots",
                    cost: "KSh 680 / 50kg bag",
                    timeframe: "Same-Day Site Delivery",
                    requirements: "Site delivery address & authorized contact person",
                    documentsRequired: ["Delivery Note", "KRA Tax Invoice", "Quality Test Certificate"],
                    deliveryChannels: ["Depot Pickup", "Direct Site Trucking", "Mobile App Dispatch"],
                    branches: ["Nairobi HQ", "Donholm", "Ruiru", "Mombasa", "Nakuru", "10+ Regional Depots"],
                    humanJourneys: [
                      { id: "j-build", title: "Build a House", step: "Step 2: Foundation & Wall Masonry" },
                      { id: "j-renovate", title: "Renovate a Home", step: "Step 3: Plastering & Structural Repairs" },
                      { id: "j-biz", title: "Start Construction Business", step: "Supply Chain Procurement" }
                    ],
                    relatedDocs: ["Muthokonjo Cement Technical Data Sheet.pdf", "KS EAS 18-1 KEBS Certificate.pdf"],
                    relatedLaws: ["National Building Code 2024", "NCA Construction Regulations"]
                  },
                  {
                    id: "offering-2",
                    type: "product" as const,
                    name: "Silk Vinyl Premium Emulsion Paint",
                    category: "Paints & Finishes",
                    badge: "Washable Satin Sheen",
                    imageIcon: "🖌️",
                    description: "Ultra-washable interior silk emulsion offering a luxurious satin sheen finish, high opacity coverage, and anti-fungal wall protection.",
                    fullSpecs: "High scrub resistance (>10,000 wet scrub cycles), zero VOC emission formula, fast-drying within 30 minutes, ideal for high-traffic living spaces, offices, and hospitals.",
                    availability: "Online & Physical Depots",
                    cost: "KSh 3,200 / 20L bucket",
                    timeframe: "Color tinting in 10 mins",
                    requirements: "Selected color code or physical color swatch sample",
                    documentsRequired: ["Color Shade Tinting Receipt", "Surface Prep Guide"],
                    deliveryChannels: ["In-Store Pickup", "Express Courier", "Nationwide Freight"],
                    branches: ["Nairobi HQ", "Donholm Depot", "Ruiru Depot", "Mombasa Depot", "Nakuru Depot"],
                    humanJourneys: [
                      { id: "j-renovate", title: "Renovate a Home", step: "Step 4: Interior Decor & Painting" },
                      { id: "j-paint", title: "Paint a House", step: "Step 2: Base Coat & Silk Finishing" }
                    ],
                    relatedDocs: ["Silk Vinyl Color Shade Guide 2026.pdf", "VOC Environmental Clearance.pdf"],
                    relatedLaws: ["NEMA Eco-Labeling Guidelines"]
                  },
                  {
                    id: "offering-3",
                    type: "product" as const,
                    name: "Weather Guard Heavy-Duty Exterior Emulsion",
                    category: "Paints & Finishes",
                    badge: "10-Year Weather Warranty",
                    imageIcon: "🎨",
                    description: "Extreme climate exterior masonry paint engineered with silicone-enhanced UV resistance, anti-algae inhibitors, and 10-year weather protection.",
                    fullSpecs: "Micro-porous acrylic polymer matrix that allows internal moisture vapor to escape while completely blocking wind-driven torrential rain and harsh equatorial sunlight.",
                    availability: "Online & Physical Depots",
                    cost: "KSh 4,500 / 20L bucket",
                    timeframe: "Color tinting in 10 mins",
                    requirements: "Surface primer application guidance included",
                    documentsRequired: ["10-Year Warranty Certificate Request", "Color Match Card"],
                    deliveryChannels: ["Depot Pickup", "Direct Site Transport"],
                    branches: ["All 15 Depots Nationwide"],
                    humanJourneys: [
                      { id: "j-paint", title: "Paint a House", step: "Step 3: Exterior Weather Shielding" },
                      { id: "j-waterproof", title: "Waterproof Your Property", step: "Exterior Wall Sealing" }
                    ],
                    relatedDocs: ["Weather Guard 10-Year Warranty Terms.pdf"],
                    relatedLaws: ["KEBS Paint Quality Standards"]
                  },
                  {
                    id: "offering-4",
                    type: "product" as const,
                    name: "Structural Crystalline Waterproofing Systems",
                    category: "Waterproofing & Chemicals",
                    badge: "Hydrostatic Barrier",
                    imageIcon: "☂️",
                    description: "Advanced liquid integral waterproofing chemical admixture for concrete roof slabs, basements, water tanks, and retaining damp walls.",
                    fullSpecs: "Forms insoluble crystalline micro-fibers inside concrete capillary pores when reacting with free lime and moisture, sealing micro-cracks up to 0.4mm automatically.",
                    availability: "Online & Physical Depots",
                    cost: "KSh 2,800 / 5L Jerrycan",
                    timeframe: "In Stock / Immediate Dispatch",
                    requirements: "Concrete batching ratio consultation (1L per 50kg bag cement)",
                    documentsRequired: ["Technical Mixing & Application Manual"],
                    deliveryChannels: ["Depot Pickup", "Express Site Dispatch"],
                    branches: ["Nairobi HQ", "Mombasa Depot", "Nakuru Depot"],
                    humanJourneys: [
                      { id: "j-waterproof", title: "Waterproof Your Property", step: "Step 1: Slab & Foundation Sealing" },
                      { id: "j-build", title: "Build a House", step: "Step 1: Sub-structure Waterproofing" }
                    ],
                    relatedDocs: ["Crystalline Waterproofing Manual.pdf"],
                    relatedLaws: ["National Construction Authority Damp-Proofing Directives"]
                  },
                  {
                    id: "offering-5",
                    type: "service" as const,
                    name: "Computerised Color Bar Custom Tinting",
                    category: "Tinting & Consultation",
                    badge: "Free In-Store Service",
                    imageIcon: "💻",
                    description: "Precision spectrophotometer color matching service from any physical fabric swatch, paint flake, or digital RGB color shade code.",
                    fullSpecs: "Automated high-speed 16-dispenser tinting bar loaded with light-fast universal colorants. Produces exact reproducible color matches in under 5 minutes per bucket.",
                    availability: "Physical In-Store",
                    cost: "Free Service (Included with Paint)",
                    timeframe: "5 - 15 minutes",
                    requirements: "Bring physical sample swatch or valid color code",
                    documentsRequired: ["Color Match Order Ticket"],
                    deliveryChannels: ["In-Store Tinting Counter"],
                    branches: ["Nairobi HQ", "Donholm", "Ruiru", "Mombasa", "Nakuru"],
                    humanJourneys: [
                      { id: "j-renovate", title: "Renovate a Home", step: "Color Matching Consultation" },
                      { id: "j-paint", title: "Paint a House", step: "Custom Color Selection" }
                    ],
                    relatedDocs: ["Digital Color Swatch Index.pdf"],
                    relatedLaws: ["Consumer Rights Act 2012"]
                  },
                  {
                    id: "offering-6",
                    type: "service" as const,
                    name: "On-Site Technical Building & Coating Advisory",
                    category: "Technical Support",
                    badge: "Free Site Advisory",
                    imageIcon: "👷",
                    description: "Free site audit, surface moisture measurement, substrate inspection, and material quantity calculation by certified HAKI-registered engineers.",
                    fullSpecs: "Field technical officers visit residential or commercial construction sites with digital moisture meters to evaluate wall dampness, recommend coating systems, and provide exact Bill of Quantities (BQ).",
                    availability: "In Person / Site Dispatch",
                    cost: "Free Field Service",
                    timeframe: "24 Hours Booking Lead Time",
                    requirements: "Site address, contact phone number, and project scope summary",
                    documentsRequired: ["Site Inspection Booking Form", "Property Access Permission"],
                    deliveryChannels: ["Field Advisory Dispatch Team"],
                    branches: ["Nairobi County", "Kiambu", "Machakos", "Kajiado", "Mombasa"],
                    humanJourneys: [
                      { id: "j-build", title: "Build a House", step: "Step 1: Technical Material Audit" },
                      { id: "j-renovate", title: "Renovate a Home", step: "Step 1: Dampness & Substrate Audit" },
                      { id: "j-biz", title: "Start Construction Business", step: "Contractor Quality Support" }
                    ],
                    relatedDocs: ["Moisture Audit Procedure Checklist.pdf"],
                    relatedLaws: ["Engineers Act of Kenya 2011"]
                  }
                ];

                const hasProductsList = defaultOfferingsList.some(o => o.type === "product");
                const hasServicesList = defaultOfferingsList.some(o => o.type === "service");

                const adaptiveSectionTitle = hasProductsList && hasServicesList
                  ? "Products / Services"
                  : hasProductsList
                  ? "Products"
                  : "Services";

                const filteredOfferings = defaultOfferingsList.filter((item) => {
                  if (serviceCategoryFilter === "product" && item.type !== "product") return false;
                  if (serviceCategoryFilter === "service" && item.type !== "service") return false;
                  if (
                    serviceCategoryFilter !== "all" &&
                    serviceCategoryFilter !== "product" &&
                    serviceCategoryFilter !== "service" &&
                    item.category !== serviceCategoryFilter
                  ) return false;

                  if (serviceSearchQuery.trim()) {
                    const q = serviceSearchQuery.toLowerCase();
                    const matchName = item.name.toLowerCase().includes(q);
                    const matchDesc = item.description.toLowerCase().includes(q);
                    const matchCat = item.category.toLowerCase().includes(q);
                    return matchName || matchDesc || matchCat;
                  }
                  return true;
                });

                return (
                  <div className="space-y-6">
                    
                    {/* Component 1: Adaptive Section Header */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-slate-900 text-white shadow-sm border border-slate-800">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                            Adaptive Intelligence Catalogue
                          </Badge>
                          <span className="text-xs text-slate-400 font-mono">• {defaultOfferingsList.length} Verified Items</span>
                        </div>
                        <h3 className="text-2xl font-black text-white tracking-tight">{adaptiveSectionTitle}</h3>
                        <p className="text-xs text-slate-300">
                          Every product and service includes complete technical specifications, requirements, pricing, and direct HAKI Human Journey links.
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold px-3 py-1.5 rounded-xl">
                          100% Verified Specs
                        </Badge>
                      </div>
                    </div>

                    {/* Component 2 & 3: Search & Category Filters */}
                    <div className="p-4 rounded-3xl border border-slate-200 bg-white space-y-4 shadow-xs">
                      
                      {/* Search Bar */}
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <Input
                          placeholder={`Search within ${displayName} ${adaptiveSectionTitle.toLowerCase()}...`}
                          value={serviceSearchQuery}
                          onChange={(e) => setServiceSearchQuery(e.target.value)}
                          className="pl-10 pr-10 h-10 text-xs rounded-2xl border-slate-200 focus-visible:ring-blue-500"
                        />
                        {serviceSearchQuery && (
                          <button
                            onClick={() => setServiceSearchQuery("")}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      {/* Category & Type Filter Chips */}
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider mr-1 flex items-center gap-1">
                          <SlidersHorizontal className="w-3 h-3" /> Filter:
                        </span>
                        {[
                          { id: "all", label: "All Offerings" },
                          { id: "product", label: "Products Only" },
                          { id: "service", label: "Services Only" },
                          { id: "Paints & Finishes", label: "Paints & Finishes" },
                          { id: "Cement & Construction", label: "Cement & Construction" },
                          { id: "Waterproofing & Chemicals", label: "Waterproofing" },
                          { id: "Tinting & Consultation", label: "Tinting Services" },
                          { id: "Technical Support", label: "Technical Advisory" },
                        ].map((f) => (
                          <button
                            key={f.id}
                            onClick={() => setServiceCategoryFilter(f.id)}
                            className={cn(
                              "px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border",
                              serviceCategoryFilter === f.id
                                ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                            )}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Component 4 & 5 & 6 & 7 & 8: Cards Grid */}
                    {filteredOfferings.length === 0 ? (
                      <div className="p-12 text-center rounded-3xl border border-dashed border-slate-200 bg-slate-50 space-y-3">
                        <Info className="w-8 h-8 text-slate-400 mx-auto" />
                        <p className="text-sm font-bold text-slate-700">No matching offerings found</p>
                        <p className="text-xs text-slate-500">Try adjusting your search terms or filter selection.</p>
                        <Button onClick={() => { setServiceSearchQuery(""); setServiceCategoryFilter("all"); }} variant="outline" size="sm" className="rounded-xl font-bold text-xs">
                          Reset Filters
                        </Button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {filteredOfferings.map((item) => {
                          const isExpanded = expandedOfferingId === item.id;
                          return (
                            <Card key={item.id} className="rounded-3xl border border-slate-200 shadow-xs bg-white overflow-hidden flex flex-col justify-between hover:border-blue-300 transition-all">
                              <CardContent className="p-5 space-y-4">
                                
                                {/* Header Row: Icon, Title, Badges */}
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-2xl shrink-0 shadow-2xs">
                                      {item.imageIcon}
                                    </div>
                                    <div>
                                      <h4 className="text-base font-black text-slate-900 leading-snug">{item.name}</h4>
                                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                                        <Badge variant="outline" className="text-[10px] font-bold text-slate-600 bg-slate-50">
                                          {item.category}
                                        </Badge>
                                        <Badge className={cn(
                                          "text-[9px] font-black uppercase tracking-wider",
                                          item.type === "product" ? "bg-blue-50 text-blue-700 border border-blue-200" : "bg-purple-50 text-purple-700 border border-purple-200"
                                        )}>
                                          {item.type}
                                        </Badge>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Short Description */}
                                <p className="text-xs text-slate-600 leading-relaxed font-normal">
                                  {item.description}
                                </p>

                                {/* Quick Info Grid: Availability, Cost, Timeframe */}
                                <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-[11px] font-semibold">
                                  <div>
                                    <span className="text-[9px] font-black uppercase text-slate-400 block">Availability</span>
                                    <span className="text-slate-900 font-bold truncate block">{item.availability}</span>
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-black uppercase text-slate-400 block">Estimated Cost</span>
                                    <span className="text-emerald-700 font-bold truncate block">{item.cost}</span>
                                  </div>
                                  <div>
                                    <span className="text-[9px] font-black uppercase text-slate-400 block">Fulfillment</span>
                                    <span className="text-blue-700 font-bold truncate block">{item.timeframe}</span>
                                  </div>
                                </div>

                                {/* Component 5: Human Journey Integration Links */}
                                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                                    <Compass className="w-3 h-3 text-amber-500" /> Linked HAKI Human Journeys:
                                  </span>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {item.humanJourneys.map((j, jIdx) => (
                                      <Link key={jIdx} href="/journeys">
                                        <Badge className="bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 text-[10px] font-bold cursor-pointer transition-colors gap-1">
                                          <span>{j.title}</span>
                                          <ChevronRight className="w-2.5 h-2.5 text-amber-600" />
                                        </Badge>
                                      </Link>
                                    ))}
                                  </div>
                                </div>

                                {/* Component 8: Expandable Detail Area */}
                                {isExpanded && (
                                  <div className="pt-4 border-t border-slate-200 space-y-4 text-xs animate-in fade-in duration-200">
                                    
                                    {/* Full Specs */}
                                    <div className="p-3.5 rounded-2xl bg-slate-900 text-white space-y-1.5">
                                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1">
                                        <Sparkles className="w-3 h-3" /> Technical Specification
                                      </span>
                                      <p className="text-xs text-slate-200 leading-relaxed">{item.fullSpecs}</p>
                                    </div>

                                    {/* Requirements & Docs */}
                                    <div className="space-y-2">
                                      <p className="text-slate-700 font-bold">
                                        <strong className="text-slate-900">Requirements:</strong> {item.requirements}
                                      </p>

                                      <div className="space-y-1">
                                        <span className="text-[10px] font-black uppercase text-slate-400">Required Documents:</span>
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          {item.documentsRequired.map((doc, dIdx) => (
                                            <span key={dIdx} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 text-[10px] font-bold flex items-center gap-1">
                                              <FileText className="w-3 h-3 text-blue-600" /> {doc}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Delivery Channels & Depot Availability */}
                                    <div className="space-y-1.5 pt-2 border-t border-slate-100">
                                      <span className="text-[10px] font-black uppercase text-slate-400">Delivery Channels:</span>
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        {item.deliveryChannels.map((ch, cIdx) => (
                                          <span key={cIdx} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold flex items-center gap-1">
                                            <Truck className="w-3 h-3 text-emerald-600" /> {ch}
                                          </span>
                                        ))}
                                      </div>
                                    </div>

                                    {/* Component 6: Related Knowledge */}
                                    <div className="space-y-1.5 pt-2 border-t border-slate-100">
                                      <span className="text-[10px] font-black uppercase text-slate-400">Related Technical Documents & Standards:</span>
                                      <div className="space-y-1">
                                        {item.relatedDocs.map((rd, rIdx) => (
                                          <div key={rIdx} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
                                            <span className="font-bold text-slate-800 flex items-center gap-1.5">
                                              <Download className="w-3.5 h-3.5 text-blue-600" /> {rd}
                                            </span>
                                            <Button variant="ghost" size="sm" onClick={() => toast({ title: "Downloading Technical Document", description: `Downloading ${rd}...` })} className="h-6 text-[10px] font-bold text-blue-600 hover:bg-blue-50">
                                              Download
                                            </Button>
                                          </div>
                                        ))}
                                      </div>
                                    </div>

                                  </div>
                                )}

                              </CardContent>

                              {/* Card Footer Actions */}
                              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setExpandedOfferingId(isExpanded ? null : item.id)}
                                  className="text-xs font-bold text-slate-700 hover:text-slate-900 gap-1"
                                >
                                  {isExpanded ? "Hide Details" : "View Full Specs & Journeys"}
                                  <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", isExpanded && "rotate-180")} />
                                </Button>

                                <div className="flex items-center gap-2">
                                  <a href={`tel:${displayPhone}`}>
                                    <Button variant="outline" size="sm" className="h-8 rounded-xl text-xs font-bold border-slate-200">
                                      <Phone className="w-3 h-3 mr-1" /> Call
                                    </Button>
                                  </a>
                                  <Button
                                    size="sm"
                                    onClick={() => handleAskHaki(`Tell me more about ${item.name}`)}
                                    className="h-8 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-2xs"
                                  >
                                    Inquire / Ask HAKI
                                  </Button>
                                </div>
                              </div>

                            </Card>
                          );
                        })}
                      </div>
                    )}

                  </div>
                );
              })()}

              {/* TAB 3: HUMAN JOURNEYS */}
              {activeTab === "journeys" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Supported Human Journeys</h3>
                    <p className="text-xs text-slate-500">How Muthokonjo Paints & Cement helps citizens and businesses achieve concrete life goals.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { title: "Build a House", desc: "From foundation cement specs, structural beams, masonry mortar to interior silk painting.", steps: ["Foundation Cement Selection", "Wall Masonry Mortar", "Plastering & Wall Putty", "Silk & Weather Guard Coating"] },
                      { title: "Renovate a Home", desc: "Step-by-step guidance to refresh interior rooms, fix wall cracks, and apply decorative wall finishes.", steps: ["Surface Cleaning", "Crack Filling & Putty", "Primer Application", "Silk Vinyl Finish"] },
                      { title: "Waterproof Your Property", desc: "Protect roof slabs, balconies, water tanks, and wet areas against dampness and seepage.", steps: ["Surface Inspection", "Waterproof Sealant Coat", "Mortar Mixing Additive", "Top Seal Layer"] },
                      { title: "Start Construction Business", desc: "Wholesale contractor accounts, credit terms, and direct factory transport dispatch.", steps: ["BRS Company Verification", "Contractor Account Opening", "Sample Swatch Book Request", "Direct Factory Dispatch"] },
                    ].map((journey, idx) => (
                      <Card key={idx} className="rounded-2xl border border-slate-200 p-5 space-y-4 bg-white">
                        <div className="flex items-center gap-2">
                          <Compass className="w-5 h-5 text-blue-600" />
                          <h4 className="text-sm font-black text-slate-900">{journey.title}</h4>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{journey.desc}</p>
                        
                        <div className="space-y-2 pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Engine Steps</span>
                          <div className="grid grid-cols-2 gap-2">
                            {journey.steps.map((s, i) => (
                              <div key={i} className="text-[11px] font-bold text-slate-700 bg-slate-50 p-2 rounded-xl border border-slate-100 flex items-center gap-1.5">
                                <span className="w-4 h-4 rounded-full bg-slate-900 text-white text-[9px] flex items-center justify-center shrink-0">{i+1}</span>
                                <span className="truncate">{s}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <Link href="/journeys">
                          <Button size="sm" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-9 rounded-xl mt-2 gap-1.5">
                            Launch Human Journey Engine
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: LOCATIONS */}
              {activeTab === "locations" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Branches, Depots & Outlets</h3>
                    <p className="text-xs text-slate-500">Visit our regional depots and factory outlets across Kenya.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { name: "Head Office & Factory", addr: "Mombasa Road, Industrial Complex, Nairobi", phone: "0722 123 456", hours: "Mon - Sat: 8:00 AM - 5:00 PM", notes: "Wheelchair Accessible • Factory Direct Sales" },
                      { name: "Donholm Depot", addr: "Donholm Commercial Zone, Nairobi", phone: "0722 123 457", hours: "Mon - Sat: 8:00 AM - 5:00 PM", notes: "Color Tinting Bar • Express Pickup" },
                      { name: "Ruiru Depot", addr: "Eastern Bypass Junction, Ruiru, Kiambu", phone: "0722 123 458", hours: "Mon - Sat: 8:00 AM - 5:00 PM", notes: "Heavy Truck Loading Bay" },
                      { name: "Mombasa Depot", addr: "Mombasa Road, Changamwe, Mombasa", phone: "0722 123 459", hours: "Mon - Sat: 8:00 AM - 5:00 PM", notes: "Coastal Region Distribution Hub" },
                    ].map((branch, idx) => (
                      <Card key={idx} className="rounded-2xl border border-slate-200 p-5 space-y-3 bg-white">
                        <div className="flex items-start justify-between">
                          <h4 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-blue-600" />
                            {branch.name}
                          </h4>
                          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px]">Open</Badge>
                        </div>
                        <p className="text-xs text-slate-600">{branch.addr}</p>
                        <p className="text-xs text-slate-500"><strong className="text-slate-700">Phone:</strong> {branch.phone}</p>
                        <p className="text-xs text-slate-500"><strong className="text-slate-700">Hours:</strong> {branch.hours}</p>
                        <p className="text-[10px] font-bold text-slate-500 bg-slate-50 p-2 rounded-xl">{branch.notes}</p>

                        <a href={`https://maps.google.com/?q=${encodeURIComponent(branch.name + " " + branch.addr)}`} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="outline" className="w-full font-bold text-xs h-8 rounded-xl gap-1.5 mt-2">
                            <MapPin className="w-3.5 h-3.5 text-blue-600" /> Get Directions
                          </Button>
                        </a>
                      </Card>
                    ))}
                  </div>
                </div>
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

              {/* TAB 6: DOCUMENTS */}
              {activeTab === "documents" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-slate-900">Official Documents & Catalogues</h3>
                    <p className="text-xs text-slate-500">Download technical specifications, safety data sheets, and brochures.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { title: "Product Catalogue 2026", size: "14.2 MB", type: "PDF" },
                      { title: "Cement Technical Specification Sheet", size: "2.1 MB", type: "PDF" },
                      { title: "Silk Vinyl Safety Data Sheet (SDS)", size: "1.8 MB", type: "PDF" },
                      { title: "KEBS Diamond Mark Quality Certificate", size: "850 KB", type: "PDF" },
                    ].map((doc, idx) => (
                      <Card key={idx} className="rounded-2xl border border-slate-200 p-4 flex items-center justify-between bg-white">
                        <div className="flex items-center gap-3">
                          <div className="p-3 rounded-xl bg-red-50 text-red-600 font-black text-xs">
                            PDF
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-900">{doc.title}</p>
                            <p className="text-[10px] text-slate-400">{doc.size}</p>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => toast({ title: "Downloading...", description: `Downloading ${doc.title}` })} className="h-8 rounded-xl text-xs font-bold gap-1">
                          <Download className="w-3.5 h-3.5" /> Download
                        </Button>
                      </Card>
                    ))}
                  </div>
                </div>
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

              {/* TAB 10: WORKSPACE */}
              {activeTab === "workspace" && (
                <div className="p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-4">
                  <Lock className="w-12 h-12 text-slate-400 mx-auto" />
                  <h3 className="text-xl font-black text-slate-900">Organization Workspace Access</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">Manage branches, update services, respond to inquiries, and publish official notices for {displayName}.</p>
                  <Button onClick={() => setClaimOpen(true)} className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-10 px-6 rounded-xl">
                    Claim or Verify Management Access
                  </Button>
                </div>
              )}

            </div>
            </div>
            {/* END COLUMN 2: CENTER MAIN CONTENT AREA */}

            {/* COLUMN 3: RIGHT INTELLIGENCE SIDEBAR (SECTION 7 REFERENCE-LOCKED IMPLEMENTATION) */}
            <aside className="w-80 xl:w-84 shrink-0 hidden xl:block space-y-6 sticky top-20">
              
              {/* COMPONENT 1: ORGANIZATION INTELLIGENCE SCORE CARD */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white overflow-hidden">
                <CardHeader className="pb-3 border-b border-slate-100 bg-gradient-to-r from-slate-900 to-slate-950 text-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-blue-600/30 text-blue-400 border border-blue-500/30">
                        <BarChart3 className="w-5 h-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base font-black text-white">Organization Intelligence</CardTitle>
                        <p className="text-[10px] font-bold text-slate-300">Live Executive Profile Analytics</p>
                      </div>
                    </div>
                    <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[9px] font-black uppercase tracking-wider">
                      Verified
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="pt-5 space-y-4">
                  {/* Overall Composite Score Display */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Overall Intelligence Score</span>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-3xl font-black text-slate-900 font-display">94</span>
                        <span className="text-xs font-bold text-slate-400">/ 100</span>
                      </div>
                      <span className="text-[10px] font-extrabold text-emerald-600 flex items-center gap-1 mt-1">
                        <TrendingUp className="w-3 h-3" /> Top 5% Tier 1 Business
                      </span>
                    </div>

                    <div className="h-16 w-16 rounded-full bg-blue-600 text-white flex flex-col items-center justify-center p-2 shadow-sm shrink-0 border-2 border-white">
                      <ShieldCheck className="w-6 h-6" />
                      <span className="text-[8px] font-black tracking-widest uppercase mt-0.5">Tier 1</span>
                    </div>
                  </div>

                  {/* Core Dimensions Pill Grid */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
                    <div className="p-2.5 rounded-xl bg-slate-100/70 border border-slate-200/60 flex justify-between items-center">
                      <span className="text-slate-600">Trust</span>
                      <span className="text-emerald-700 font-extrabold">92/100</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-100/70 border border-slate-200/60 flex justify-between items-center">
                      <span className="text-slate-600">Completeness</span>
                      <span className="text-blue-700 font-extrabold">95%</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-100/70 border border-slate-200/60 flex justify-between items-center">
                      <span className="text-slate-600">Freshness</span>
                      <span className="text-emerald-700 font-extrabold">98%</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-100/70 border border-slate-200/60 flex justify-between items-center">
                      <span className="text-slate-600">Digital</span>
                      <span className="text-purple-700 font-extrabold">88%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* COMPONENT 2: DETAILED INTELLIGENCE METRICS */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white">
                <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-black text-slate-900">Intelligence Metrics</CardTitle>
                    <p className="text-[10px] font-bold text-slate-500">Multidimensional Org Diagnostics</p>
                  </div>
                  <Badge variant="outline" className="text-[9px] font-bold text-slate-600">Updated Daily</Badge>
                </CardHeader>

                <CardContent className="pt-4 space-y-3">
                  {[
                    { label: "Trust Score", val: "92/100", sub: "+3% this month", color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
                    { label: "Information Completeness", val: "95%", sub: "Comprehensive", color: "text-blue-600", bg: "bg-blue-50 border-blue-200" },
                    { label: "Knowledge Freshness", val: "98%", sub: "Live Real-Time", color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
                    { label: "Digital Readiness", val: "88%", sub: "Advanced Tier", color: "text-purple-600", bg: "bg-purple-50 border-purple-200" },
                    { label: "Journey Coverage", val: "90%", sub: "Step-by-Step", color: "text-amber-600", bg: "bg-amber-50 border-amber-200" },
                    { label: "Service Coverage", val: "96%", sub: "8 Categories", color: "text-blue-600", bg: "bg-blue-50 border-blue-200" },
                    { label: "Branch Coverage", val: "85%", sub: "15 Official Depots", color: "text-slate-700", bg: "bg-slate-100 border-slate-200" },
                    { label: "Response Performance", val: "94%", sub: "< 2 hrs avg", color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
                  ].map((m, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50/80 border border-slate-100 hover:bg-slate-100/80 transition-colors">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-slate-800 block">{m.label}</span>
                        <span className="text-[10px] text-slate-500 font-medium">{m.sub}</span>
                      </div>
                      <span className={cn("text-xs font-black px-2.5 py-1 rounded-xl border", m.color, m.bg)}>
                        {m.val}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* COMPONENT 3: TRUST INTELLIGENCE & VERIFICATION STATUS */}
              <Card className="rounded-3xl border border-slate-200 shadow-xs bg-white overflow-hidden">
                <CardHeader className="pb-3 border-b border-slate-100 bg-emerald-50/50">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-black text-slate-900">Trust Verification</CardTitle>
                      <p className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> High Trust • Verified Organization
                      </p>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-4 space-y-4">
                  <div className="space-y-2 text-xs font-semibold text-slate-700">
                    {[
                      { item: "Company Registration", detail: "BRS Reg C. 6293" },
                      { item: "KRA Tax PIN Register", detail: "P051123456Z" },
                      { item: "Official Contacts", detail: "+254 722 123 456" },
                      { item: "Official Website", detail: "muthokonjo.co.ke" },
                      { item: "Physical Offices", detail: "Mombasa Rd, Nairobi" },
                      { item: "Business Status", detail: "Active & Compliant" },
                      { item: "HAKI Verification", detail: "Tier 1 Official" }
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
                      <span className="text-slate-900">Verified Trust Score</span>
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
                    { label: "Human Journeys & Onboarding", pct: 88 },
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
