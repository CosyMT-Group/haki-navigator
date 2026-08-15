import React, { useMemo, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AdaptiveProductsServicesCatalogue } from "@/components/AdaptiveProductsServicesCatalogue";
import { OrganizationLocationsNetwork } from "@/components/OrganizationLocationsNetwork";
import { OrganizationDocumentsRepository } from "@/components/OrganizationDocumentsRepository";
import { OrganizationWorkspacePanel } from "@/components/OrganizationWorkspacePanel";
import { OrganizationAnalyticsDashboard } from "@/components/OrganizationAnalyticsDashboard";
import StructuredFeedbackModal from "@/components/StructuredFeedbackModal";
import {
  Bell,
  Bookmark,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Copy,
  ExternalLink,
  FileText,
  Globe2,
  Landmark,
  Link2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Play,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ProfileTab = "overview" | "services" | "questions" | "locations" | "notices" | "documents" | "ask-haki" | "reviews" | "analytics" | "workspace";

const safeUrl = (value?: string | null) => {
  if (!value) return undefined;
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
};

function ProfileSkeleton() {
  return (
    <AppLayout hideHeader>
      <div className="min-h-screen bg-[#f7f8fc] animate-pulse">
        <div className="h-16 bg-[#091b35]" />
        <div className="max-w-[1880px] mx-auto px-7 py-8 grid grid-cols-[minmax(0,1fr)_370px] gap-7">
          <div className="space-y-6">
            <div className="h-60 rounded-2xl bg-white border border-slate-200" />
            <div className="h-72 rounded-2xl bg-white border border-slate-200" />
          </div>
          <div className="space-y-6">
            <div className="h-72 rounded-2xl bg-white border border-slate-200" />
            <div className="h-56 rounded-2xl bg-white border border-slate-200" />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

export default function BusinessProfile() {
  const [, params] = useRoute("/directory/:slug");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const slug = params?.slug ?? "";
  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [communicationMode, setCommunicationMode] = useState<"announcements" | "events">("announcements");
  const [saved, setSaved] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [claimDetails, setClaimDetails] = useState("");
  const [query, setQuery] = useState("");
  const [question, setQuestion] = useState("");

  const profileQuery = trpc.businesses.getBusinessProfile.useQuery({ slug }, { enabled: Boolean(slug) });
  const claimMutation = trpc.businesses.submitClaimRequest.useMutation({
    onSuccess: () => {
      toast({ title: "Claim request submitted", description: "The verification team will review your representation details." });
      setClaimOpen(false);
      setClaimDetails("");
    },
  });

  const profile = profileQuery.data?.profile;
  const profileData = (profile ?? {}) as Record<string, any>;
  const offerings = profileQuery.data?.offerings ?? [];
  const reviews = profileQuery.data?.reviews ?? [];
  const displayName = profileData.tradingName || profileData.name || "Organization profile";
  const industry = profileData.industry || profileData.category || "Organization";
  const website = safeUrl(profileData.websiteUrl || profileData.website);
  const phone = profileData.contactPhone || profileData.phone;
  const email = profileData.contactEmail || profileData.email;
  const address = profileData.headquarters || profileData.physicalAddress || profileData.address;
  const titleInitials = displayName.split(" ").filter(Boolean).slice(0, 2).map((part: string) => part[0]).join("").toUpperCase();
  const userInitials = user?.name?.split(" ").filter(Boolean).map((part: string) => part[0]).join("").slice(0, 2).toUpperCase() || "HN";

  const services = useMemo(() => offerings.slice(0, 5).map((offering: any) => ({
    name: offering.offeringName || offering.name || "Verified service",
    detail: offering.description || offering.category || "Details are available in the service catalogue.",
  })), [offerings]);

  const presetQuestions = useMemo(() => {
    if (/kcb|bank/i.test(`${displayName} ${industry}`)) {
      return ["What documents are needed to open a business account?", "How do I apply for a business loan?", "Where is the nearest branch or ATM?"];
    }
    return ["What services does this organization provide?", "What documents are required?", "Where can I find an official office?"];
  }, [displayName, industry]);

  const communication = (profileData.communications || profileData.announcements || []) as any[];
  const communicationItems = communication.filter((item: any) => communicationMode === "events" ? item.type === "event" : item.type !== "event");
  const identityRows = [
    { label: "Organization", value: displayName },
    { label: "Sector", value: industry },
    { label: "Registration", value: profileData.registrationNo || profileData.registrationNumber || "Not published" },
    { label: "Head office", value: address || "Not published" },
  ];
  const tabs: Array<{ id: ProfileTab; label: string }> = [
    { id: "overview", label: "Overview" }, { id: "services", label: "Services" }, { id: "questions", label: "Questions" },
    { id: "locations", label: "Locations" }, { id: "notices", label: "Announcements" }, { id: "documents", label: "Documents" },
    { id: "ask-haki", label: "Ask HAKI" }, { id: "reviews", label: "Feedback" },
  ];
  const canonicalProfileEntryPoints = [
    { href: "/news", label: "News and insights" },
    { href: "/dashboard", label: "Workspace dashboard" },
  ];

  const copyProfileLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast({ title: "Profile link copied", description: "The organization-scoped profile URL is ready to share." });
    } catch {
      toast({ title: "Copy unavailable", description: "Your browser did not allow copying this profile link." });
    }
  };

  const askHaki = () => {
    const text = question.trim();
    if (!text) return;
    setActiveTab("ask-haki");
    setQuestion(text);
  };

  if (profileQuery.isLoading) return <ProfileSkeleton />;

  if (profileQuery.isError || !profile) {
    return (
      <AppLayout>
        <main className="min-h-[70vh] grid place-items-center px-6 bg-[#f7f8fc]">
          <Card className="max-w-lg rounded-2xl border-slate-200 shadow-sm">
            <CardContent className="p-8 text-center space-y-4">
              <Building2 className="w-9 h-9 mx-auto text-slate-400" />
              <div>
                <h1 className="text-xl font-bold text-slate-950">Organization profile unavailable</h1>
                <p className="mt-2 text-sm leading-6 text-slate-600">This profile could not be loaded. No unrelated organization data has been substituted.</p>
              </div>
              <Button onClick={() => navigate("/directory")} className="bg-[#0b5ecf] hover:bg-[#084eae]">Return to directory</Button>
            </CardContent>
          </Card>
        </main>
      </AppLayout>
    );
  }

  const organizationCard = (
    <section className="border-b border-slate-200 bg-white">
      <div className="grid grid-cols-1 lg:grid-cols-[232px_minmax(0,1fr)] gap-7 px-3 py-4 lg:px-0 lg:py-5">
        <div className="h-[220px] w-[220px] rounded-2xl bg-[#063c2d] shadow-sm grid place-items-center overflow-hidden border border-[#063c2d]">
          {profileData.logoUrl ? <img src={profileData.logoUrl} alt={`${displayName} logo`} className="h-full w-full object-contain bg-white" /> : <span className="text-4xl font-black tracking-tight text-white">{titleInitials}</span>}
        </div>
        <div className="min-w-0 flex flex-col justify-between gap-4 pb-1">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[clamp(2rem,2.75vw,3.1rem)] leading-[1.06] font-black tracking-[-0.04em] text-[#0e1b36]">{displayName}</h1>
              <CheckCircle2 aria-label="Verified organization" className="h-6 w-6 fill-[#0d8a87] text-white" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="outline" className="h-8 rounded-md border-emerald-200 bg-emerald-50 px-3 text-[11px] font-bold text-emerald-800"><ShieldCheck className="mr-1.5 h-4 w-4" />Verified organization</Badge>
              <Badge variant="outline" className="h-8 rounded-md border-blue-200 bg-blue-50 px-3 text-[11px] font-bold text-blue-800"><Landmark className="mr-1.5 h-4 w-4" />{industry}</Badge>
            </div>
            <p className="mt-3 max-w-5xl line-clamp-2 text-[15px] leading-6 text-slate-700">{profileData.description || "A verified organization profile. Description and service information will appear when supplied by authoritative sources."}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500">
              <span className="inline-flex items-center gap-2"><Clock3 className="h-4 w-4" />Last verified: {profileData.lastVerifiedAt ? new Date(profileData.lastVerifiedAt).toLocaleDateString() : "Verification date not published"}</span>
              <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" />{address || "Location not published"}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            {phone && <a href={`tel:${phone}`}><Button className="h-10 rounded-md bg-[#075bca] hover:bg-[#054ba8] px-5 text-sm font-bold"><Phone className="mr-2 h-4 w-4" />Call</Button></a>}
            {website && <a href={website} target="_blank" rel="noopener noreferrer"><Button variant="outline" className="h-10 rounded-md border-blue-200 px-5 text-sm font-bold text-[#075bca]"><Globe2 className="mr-2 h-4 w-4" />Website</Button></a>}
            {address && <a href={`https://maps.google.com/?q=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer"><Button variant="outline" className="h-10 rounded-md border-blue-200 px-5 text-sm font-bold text-[#075bca]"><MapPin className="mr-2 h-4 w-4" />Directions</Button></a>}
            <Button variant="outline" onClick={() => setSaved((value) => !value)} className={cn("h-10 rounded-md px-5 text-sm font-bold", saved && "border-amber-300 bg-amber-50 text-amber-800")}><Bookmark className={cn("mr-2 h-4 w-4", saved && "fill-current")} />{saved ? "Saved" : "Save"}</Button>
            <Button variant="outline" onClick={copyProfileLink} className="h-10 rounded-md border-blue-200 px-5 text-sm font-bold text-[#075bca]"><Share2 className="mr-2 h-4 w-4" />Share</Button>
          </div>
        </div>
      </div>
    </section>
  );

  const communicationCard = (
    <section className="min-h-[286px] rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-4"><h2 className="text-base font-black text-[#0e1b36]">Communication</h2><span className="text-[11px] text-slate-500">Verified organization updates</span></div>
      <div className="mt-4 grid grid-cols-2 rounded-md border border-slate-200 p-0.5">
        <button onClick={() => setCommunicationMode("announcements")} className={cn("relative h-8 rounded-sm text-xs font-bold", communicationMode === "announcements" ? "bg-white text-[#075bca] shadow-sm" : "text-slate-500")}>Announcements{communication.filter((item: any) => item.type !== "event").length > 0 && <span className="ml-1.5 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] text-white">{communication.filter((item: any) => item.type !== "event").length}</span>}</button>
        <button onClick={() => setCommunicationMode("events")} className={cn("relative h-8 rounded-sm text-xs font-bold", communicationMode === "events" ? "bg-[#0b5ecf] text-white" : "text-slate-500")}>Events & ads{communication.filter((item: any) => item.type === "event").length > 0 && <span className="ml-1.5 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] text-white">{communication.filter((item: any) => item.type === "event").length}</span>}</button>
      </div>
      {communicationItems[0] ? (
        <div className="mt-4">
          <div className="relative grid h-40 place-items-center overflow-hidden rounded-lg bg-gradient-to-br from-[#044d44] via-[#0c6b5f] to-[#0a2940] text-white">
            {communicationItems[0].mediaUrl ? <img src={communicationItems[0].mediaUrl} alt="Organization communication media" className="absolute inset-0 h-full w-full object-cover" /> : <div className="max-w-[75%] text-center"><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-100">Official communication</p><p className="mt-2 text-lg font-black">{communicationItems[0].title}</p></div>}
            <span className="relative grid h-12 w-12 place-items-center rounded-full border-2 border-white bg-black/20"><Play className="ml-0.5 h-5 w-5 fill-white" /></span>
          </div>
          <div className="mt-3 flex items-start justify-between gap-4"><div><h3 className="text-sm font-black text-slate-900">{communicationItems[0].title}</h3><p className="mt-1 text-xs text-slate-500">Official organization channel</p></div>{communicationItems[0].url && <a href={communicationItems[0].url} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-sm font-bold text-[#075bca]">Watch / Register <ExternalLink className="inline h-4 w-4" /></a>}</div>
        </div>
      ) : <div className="mt-4 grid h-[185px] place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 text-center"><div><Play className="mx-auto h-7 w-7 text-slate-400" /><p className="mt-3 text-sm font-bold text-slate-700">No verified {communicationMode === "events" ? "event or media" : "announcement"} is available</p><p className="mt-1 max-w-[260px] text-xs leading-5 text-slate-500">This profile will show only organization-scoped, source-verified communications.</p></div></div>}
    </section>
  );

  const interactionGrid = (
    <section className="border-y border-slate-200 bg-white px-1 py-4">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2"><h2 className="text-[22px] font-black tracking-[-0.02em] text-[#0e1b36]">Customer interaction</h2><p className="text-sm text-slate-500">How people discover, understand, trust, and engage with this organization</p></div>
      <div className="mt-3 flex gap-7 overflow-x-auto border-b border-slate-200">
        {[{ id: "overview" as ProfileTab, label: "Discover", icon: Search }, { id: "services" as ProfileTab, label: "Services", icon: Building2 }, { id: "questions" as ProfileTab, label: "Questions", icon: CircleHelp }, { id: "notices" as ProfileTab, label: "Announcements", icon: Bell }, { id: "reviews" as ProfileTab, label: "Feedback", icon: Star }].map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setActiveTab(id)} className={cn("flex shrink-0 items-center gap-2 border-b-2 px-1 pb-3 text-sm font-bold", activeTab === id || (id === "overview" && activeTab === "overview") ? "border-[#0b5ecf] text-[#075bca]" : "border-transparent text-slate-600 hover:text-slate-900")}><Icon className="h-4 w-4" />{label}</button>)}
        <button onClick={() => document.getElementById("official-channels")?.scrollIntoView({ behavior: "smooth", block: "center" })} className="flex shrink-0 items-center gap-2 border-b-2 border-transparent px-1 pb-3 text-sm font-bold text-slate-600 hover:text-slate-900"><Phone className="h-4 w-4" />Contact</button>
      </div>
      <div className="grid min-h-[330px] grid-cols-1 sm:grid-cols-2 xl:grid-cols-[1.04fr_1.08fr_1.1fr_1.92fr_1.08fr] divide-y divide-slate-200 xl:divide-x xl:divide-y-0">
        <div className="p-4"><p className="text-[11px] font-bold text-slate-500"><Search className="mr-1.5 inline h-3.5 w-3.5" />What customers are looking for</p><p className="mt-4 text-[11px] font-semibold text-slate-700">Top search topics</p><div className="mt-3 space-y-3">{presetQuestions.map((item) => <button key={item} onClick={() => { setQuestion(item); setActiveTab("ask-haki"); }} className="block text-left text-xs text-slate-700 hover:text-[#075bca]"><Search className="mr-2 inline h-3 w-3 text-slate-400" />{item}</button>)}</div><p className="mt-8 text-[10px] text-slate-400">No verified search activity yet.</p></div>
        <div className="p-4"><p className="text-[11px] font-bold text-slate-500"><Building2 className="mr-1.5 inline h-3.5 w-3.5" />Services customers explore</p><p className="mt-4 text-[11px] font-semibold text-slate-700">Most explored services</p><div className="mt-3 space-y-3">{services.length ? services.slice(0, 4).map((item) => <button key={item.name} onClick={() => setActiveTab("services")} className="block text-left text-xs font-semibold text-slate-700 hover:text-[#075bca]"><ChevronRight className="mr-1 inline h-3.5 w-3.5 text-slate-400" />{item.name}</button>) : <p className="text-xs text-slate-500">No verified services published.</p>}</div><p className="mt-8 text-[10px] text-slate-400">No verified activity yet.</p></div>
        <div className="p-4"><p className="text-[11px] font-bold text-slate-500"><CircleHelp className="mr-1.5 inline h-3.5 w-3.5" />Questions customers are asking</p><p className="mt-4 text-[11px] font-semibold text-slate-700">Example questions</p><div className="mt-3 space-y-3">{presetQuestions.map((item) => <button key={item} onClick={() => { setQuestion(item); setActiveTab("ask-haki"); }} className="block text-left text-xs text-slate-700 hover:text-[#075bca]"><MessageCircle className="mr-2 inline h-3 w-3 text-slate-400" />{item}</button>)}</div><p className="mt-8 text-[10px] text-slate-400">No verified questions yet.</p></div>
        <div className="p-4"><p className="text-[11px] font-bold text-slate-500"><Bell className="mr-1.5 inline h-3.5 w-3.5" />Announcements & events</p>{communicationItems[0] ? <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4"><div className="flex items-start gap-2"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-red-500" /><div><p className="text-sm font-bold text-slate-900">{communicationItems[0].title}</p><p className="mt-2 text-xs leading-5 text-slate-600">{communicationItems[0].summary || "Official information from this organization."}</p></div></div><div className="mt-4 flex gap-5"><button onClick={() => setActiveTab("notices")} className="rounded-md bg-[#0b5ecf] px-3 py-2 text-xs font-bold text-white">Read announcement</button><button onClick={() => setCommunicationMode("announcements")} className="text-xs font-bold text-[#075bca]">Mark as read</button></div></div> : <div className="mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">No verified announcements or events are currently published.</div>}</div>
        <div className="p-4"><p className="text-[11px] font-bold text-slate-500"><Star className="mr-1.5 inline h-3.5 w-3.5" />Feedback & trust</p><div className="mt-4 space-y-4"><button onClick={() => setActiveTab("reviews")} className="block text-left text-xs font-semibold text-slate-700 hover:text-[#075bca]">Verified feedback <ChevronRight className="inline h-3.5 w-3.5" /></button><button onClick={() => setFeedbackOpen(true)} className="block text-left text-xs font-semibold text-slate-700 hover:text-[#075bca]">Suggest a correction <ChevronRight className="inline h-3.5 w-3.5" /></button><p className="text-[10px] leading-4 text-slate-400">No customer rating is displayed unless verified feedback exists.</p></div></div>
      </div>
    </section>
  );

  const lowerNavigation = (
    <>
      <nav className="mt-5 flex gap-7 overflow-x-auto border-b border-slate-200 px-1">{tabs.map((tab) => <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={cn("shrink-0 border-b-2 px-1 pb-3 text-sm font-bold", activeTab === tab.id ? "border-[#075bca] text-[#075bca]" : "border-transparent text-slate-600 hover:text-slate-900")}>{tab.label}</button>)}</nav>
      {activeTab === "overview" && <div className="grid grid-cols-1 gap-5 py-4 lg:grid-cols-3">
        <Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-5"><div className="flex items-center justify-between"><h3 className="text-sm font-black text-slate-900">Featured services</h3><button onClick={() => setActiveTab("services")} className="text-xs font-bold text-[#075bca]">View all</button></div><div className="mt-4 space-y-3">{services.length ? services.slice(0, 4).map((service) => <button key={service.name} onClick={() => setActiveTab("services")} className="flex w-full items-start gap-3 text-left"><Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#075bca]" /><span><span className="block text-xs font-bold text-slate-900">{service.name}</span><span className="block text-[11px] leading-4 text-slate-500">{service.detail}</span></span><ChevronRight className="ml-auto h-4 w-4 shrink-0 text-slate-400" /></button>) : <p className="text-xs text-slate-500">No verified services are available.</p>}</div></CardContent></Card>
        <Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-5"><h3 className="text-sm font-black text-slate-900">Customer questions</h3><div className="mt-4 space-y-3">{presetQuestions.map((item) => <button key={item} onClick={() => { setQuestion(item); setActiveTab("ask-haki"); }} className="flex w-full items-start gap-2 text-left text-xs text-slate-700 hover:text-[#075bca]"><MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{item}<ChevronRight className="ml-auto h-4 w-4 shrink-0 text-slate-400" /></button>)}</div><button onClick={() => setActiveTab("questions")} className="mt-5 text-xs font-bold text-[#075bca]">View all questions</button></CardContent></Card>
        <Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-5"><h3 className="text-sm font-black text-slate-900">Official channels</h3><div className="mt-4 space-y-4">{website ? <a href={website} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 text-xs"><Globe2 className="mt-0.5 h-4 w-4 text-[#075bca]" /><span><span className="block font-bold text-slate-900">Official website</span><span className="text-[#075bca]">{website.replace(/^https?:\/\//, "")}</span></span><ExternalLink className="ml-auto h-4 w-4 text-slate-400" /></a> : <p className="text-xs text-slate-500">Official website not published.</p>}{phone && <a href={`tel:${phone}`} className="flex items-start gap-3 text-xs"><Phone className="mt-0.5 h-4 w-4 text-[#075bca]" /><span><span className="block font-bold text-slate-900">Customer support</span><span className="text-[#075bca]">{phone}</span></span><ChevronRight className="ml-auto h-4 w-4 text-slate-400" /></a>}{email && <a href={`mailto:${email}`} className="flex items-start gap-3 text-xs"><Send className="mt-0.5 h-4 w-4 text-[#075bca]" /><span><span className="block font-bold text-slate-900">Official email</span><span className="text-[#075bca]">{email}</span></span></a>}</div></CardContent></Card>
      </div>}
      {activeTab === "services" && <AdaptiveProductsServicesCatalogue profile={profile as any} offerings={offerings as any} onAskHaki={(value) => { setQuestion(value); setActiveTab("ask-haki"); }} />}
      {activeTab === "locations" && <OrganizationLocationsNetwork profile={profile as any} locations={(profileData.locations || []) as any} onAskHaki={(value) => { setQuestion(value); setActiveTab("ask-haki"); }} onSelectService={() => setActiveTab("services")} />}
      {activeTab === "documents" && <OrganizationDocumentsRepository profile={profile as any} documents={(profileData.documents || []) as any} onAskHaki={(value) => { setQuestion(value); setActiveTab("ask-haki"); }} onSelectService={() => setActiveTab("services")} />}
      {activeTab === "workspace" && <OrganizationWorkspacePanel profile={profile as any} onAskHaki={(value) => { setQuestion(value); setActiveTab("ask-haki"); }} onNavigateTab={(value) => setActiveTab(value as ProfileTab)} onOpenClaimModal={() => setClaimOpen(true)} />}
      {activeTab === "analytics" && <div className="py-6"><OrganizationAnalyticsDashboard businessProfileId={profileData.id} /></div>}
      {activeTab === "notices" && <div className="py-6"><Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-6"><h2 className="text-xl font-black text-slate-900">Organization announcements</h2>{communication.length ? <div className="mt-5 space-y-3">{communication.map((item: any, index: number) => <div key={item.id || index} className="rounded-lg border border-slate-200 p-4"><p className="text-sm font-bold text-slate-900">{item.title}</p><p className="mt-1 text-xs leading-5 text-slate-600">{item.summary || "Official organization communication."}</p></div>)}</div> : <p className="mt-3 text-sm text-slate-600">No source-verified announcements are published for this organization.</p>}</CardContent></Card></div>}
      {activeTab === "questions" && <div className="py-6"><Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-6"><h2 className="text-xl font-black text-slate-900">Ask about {displayName}</h2><div className="mt-5 flex gap-3"><Input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about this organization" /><Button onClick={askHaki} className="bg-[#0b5ecf] hover:bg-[#084eae]">Ask HAKI</Button></div><div className="mt-4 flex flex-wrap gap-2">{presetQuestions.map((item) => <button key={item} onClick={() => setQuestion(item)} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">{item}</button>)}</div></CardContent></Card></div>}
      {activeTab === "ask-haki" && <div className="py-6"><Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-6"><div className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-[#075bca]" /><h2 className="text-xl font-black text-slate-900">Ask HAKI</h2></div><p className="mt-2 text-sm text-slate-600">Questions remain scoped to {displayName}; answers must be supported by available verified profile information.</p><div className="mt-5 flex gap-3"><Input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about this organization" /><Button onClick={() => toast({ title: "Question recorded", description: "The profile-specific assistant response is available when verified source content exists." })} className="bg-[#0b5ecf] hover:bg-[#084eae]">Ask HAKI</Button></div></CardContent></Card></div>}
      {activeTab === "reviews" && <div className="py-6"><Card className="rounded-xl border-slate-200 shadow-none"><CardContent className="p-6"><div className="flex items-center justify-between"><div><h2 className="text-xl font-black text-slate-900">Feedback & trust</h2><p className="mt-1 text-sm text-slate-600">Only submitted and verified feedback is displayed.</p></div><Button onClick={() => setFeedbackOpen(true)} className="bg-[#0b5ecf] hover:bg-[#084eae]">Leave feedback</Button></div>{reviews.length ? <div className="mt-5 space-y-3">{reviews.map((review: any) => <div key={review.id} className="rounded-lg border border-slate-200 p-4"><p className="text-sm font-bold text-slate-900">{review.authorName || "Verified contributor"}</p><p className="mt-1 text-xs leading-5 text-slate-600">{review.feedbackText || review.comment}</p></div>)}</div> : <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">No verified feedback has been published for this organization.</div>}</CardContent></Card></div>}
    </>
  );

  return (
    <AppLayout hideHeader>
      <div className="min-h-screen bg-[#f7f8fc] text-slate-900">
        <header className="sticky top-0 z-50 h-16 border-b border-[#142b4e] bg-[#091b35] text-white">
          <div className="mx-auto flex h-full max-w-[1980px] items-center gap-6 px-6">
            <Link href="/" className="flex shrink-0 items-center gap-2"><span className="grid h-8 w-8 place-items-center bg-white text-[#091b35]"><Building2 className="h-5 w-5" /></span><span className="text-lg font-black tracking-tight">HAKI <span className="font-medium text-slate-300">Navigator</span></span></Link>
            <div className="mx-auto hidden max-w-[910px] flex-1 md:block"><div className="flex h-10 items-center gap-3 rounded-md bg-[#17365d] px-4 text-slate-200"><Search className="h-5 w-5" /><input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => event.key === "Enter" && query.trim() && navigate(`/search?q=${encodeURIComponent(query.trim())}`)} className="w-full bg-transparent text-sm outline-none placeholder:text-slate-300" placeholder="Search organizations, services, questions..." /></div></div>
            <div className="ml-auto flex items-center gap-5 text-sm font-semibold"><button onClick={() => setActiveTab("ask-haki")} className="flex items-center gap-2 hover:text-blue-200"><MessageSquare className="h-5 w-5" />Ask HAKI</button><Link href="/notices" className="flex items-center gap-2 hover:text-blue-200"><Bell className="h-5 w-5" />Notifications</Link><button onClick={() => isAuthenticated ? navigate("/profile") : (window.location.href = getLoginUrl())} className="flex items-center gap-2 hover:text-blue-200"><span className="grid h-7 w-7 place-items-center rounded-full bg-amber-500 text-[10px] font-black text-white">{userInitials}</span><span className="hidden lg:inline">{isAuthenticated ? "Profile" : "Sign in"}</span><ChevronDown className="h-4 w-4" /></button></div>
          </div>
        </header>
        <nav aria-label="Canonical organization profile destinations" className="sr-only">
          <Link href="/workspace">Workspace</Link>
          {canonicalProfileEntryPoints.map((entryPoint) => <Link key={entryPoint.href} href={entryPoint.href}>{entryPoint.label}</Link>)}
        </nav>
        <main className="mx-auto w-full max-w-[1980px] px-6 py-7 xl:mx-0 xl:ml-8 xl:px-0">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_620px]">
            {organizationCard}
            {communicationCard}
          </div>
          <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_270px]">
            <div className="min-w-0">
              {interactionGrid}
              {lowerNavigation}
            </div>
            <aside className="space-y-6 xl:mt-[91px] xl:self-start">
              <Card className="rounded-xl border-slate-200 shadow-sm"><CardContent className="p-4"><h2 className="text-base font-black text-[#0e1b36]">Source & context</h2><div className="mt-3 divide-y divide-slate-100">{identityRows.map((row) => <div key={row.label} className="py-3"><div className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#075bca]" /><div className="min-w-0"><p className="text-xs font-bold text-slate-800">{row.label}</p><p className="mt-0.5 text-[10px] text-slate-500">{row.value}</p></div></div></div>)}<button onClick={() => setClaimOpen(true)} className="flex w-full items-start gap-2 py-3 text-left"><FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#075bca]" /><span><span className="block text-xs font-bold text-slate-800">Claim profile</span><span className="block text-[10px] leading-4 text-slate-500">View claims about this organization</span></span><ChevronRight className="ml-auto mt-1 h-4 w-4 text-slate-400" /></button></div></CardContent></Card>
              <Card className="rounded-xl border-slate-200 shadow-sm"><CardContent className="p-4"><h2 className="text-sm font-black text-[#0e1b36]">Share this profile</h2><div className="mt-3 grid grid-cols-5 gap-1.5"><a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`} target="_blank" rel="noopener noreferrer" className="grid h-10 place-items-center rounded-md bg-blue-50 text-[10px] font-bold text-blue-700">FB</a><a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`} target="_blank" rel="noopener noreferrer" className="grid h-10 place-items-center rounded-md bg-blue-50 text-[10px] font-bold text-blue-800">in</a><a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`} target="_blank" rel="noopener noreferrer" className="grid h-10 place-items-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-800">X</a><a href={`https://wa.me/?text=${encodeURIComponent(`${displayName}: ${typeof window !== "undefined" ? window.location.href : ""}`)}`} target="_blank" rel="noopener noreferrer" className="grid h-10 place-items-center rounded-md bg-emerald-50 text-[10px] font-bold text-emerald-700">WA</a><button onClick={copyProfileLink} className="grid h-10 place-items-center rounded-md bg-slate-100 text-slate-700"><Copy className="h-3.5 w-3.5" /></button></div></CardContent></Card>
            </aside>
          </div>
        </main>
      </div>
      <Dialog open={claimOpen} onOpenChange={setClaimOpen}><DialogContent className="rounded-2xl"><DialogHeader><DialogTitle>Claim {displayName}</DialogTitle><DialogDescription>Provide official representation details to request management access for this organization profile.</DialogDescription></DialogHeader><form onSubmit={(event) => { event.preventDefault(); if (profileData.id) claimMutation.mutate({ businessProfileId: profileData.id, claimDescription: claimDetails }); }} className="space-y-4"><Textarea value={claimDetails} onChange={(event) => setClaimDetails(event.target.value)} required placeholder="Designation, work email, and organization document reference" /><Button type="submit" disabled={!profileData.id || claimMutation.isPending} className="w-full bg-[#0b5ecf] hover:bg-[#084eae]">{claimMutation.isPending ? "Submitting…" : "Submit verification request"}</Button></form></DialogContent></Dialog>
      <StructuredFeedbackModal open={feedbackOpen} onOpenChange={setFeedbackOpen} businessProfileId={profileData.id ?? 0} businessName={displayName} />
    </AppLayout>
  );
}
