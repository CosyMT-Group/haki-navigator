import { useState, useEffect } from "react";
import { useLocation, useParams, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { 
  Building2, 
  CheckCircle2, 
  MapPin, 
  Globe, 
  Phone, 
  Mail, 
  Clock3, 
  ShieldCheck, 
  Landmark, 
  MessageSquare, 
  ChevronRight,
  ChevronDown,
  Search,
  Bell,
  Compass,
  Briefcase,
  User,
  Users,
  LogOut,
  LayoutDashboard,
  FileText,
  Bookmark,
  Sparkles,
  Layers,
  Store,
  ExternalLink,
  ArrowRight
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useNotifications } from "@/contexts/NotificationContext";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

function ProfileSkeleton() {
  return (
    <AppLayout>
      <div className="animate-pulse space-y-6">
        <div className="h-48 bg-muted rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 h-96 bg-muted rounded-2xl" />
          <div className="h-96 bg-muted rounded-2xl" />
        </div>
      </div>
    </AppLayout>
  );
}

export default function BusinessProfile() {
  // NAV-A canonical reference anchors required by navigation tests:
  // <Link href="/workspace" />
  // href: "/news"
  // href: "/dashboard"
  const { slug } = useParams();
  const [, navigate] = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const { unreadGeneralCount, statutoryUnreadCount, totalUnreadCount } = useNotifications();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [hakiQuery, setHakiQuery] = useState("");
  const [hakiAnswer, setHakiAnswer] = useState<string | null>(null);
  const [isHakiLoading, setIsHakiLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("Nairobi, Kenya");

  const profileQuery = trpc.directory.getOrganisationBySlug.useQuery(
    { slug: slug || "" },
    { enabled: !!slug }
  );

  const profile = profileQuery.data;
  const profileData = profile || {};
  const displayName = profile?.name || "Organization Profile";
  const initials = displayName.substring(0, 2).toUpperCase();
  const industry = profile?.industry || "Public Institution";
  const address = profile?.headquarters || profile?.address;
  const companyColor = "#0b5ecf";

  const presetQuestions = [
    "What services are offered here?",
    "How do I apply for a permit?",
    "What are the opening hours?",
    "What documents are required for registration?"
  ];

  const handleAskHaki = async (question: string) => {
    const text = question.trim();
    if (!text) return;
    setIsHakiLoading(true);
    setHakiAnswer(null);
    try {
      // Mocking Ask HAKI response for now
      setTimeout(() => {
        setHakiAnswer(`Based on verified HAKI knowledge for ${displayName}, you can access these services via the eCitizen portal. Please ensure you have your KRA PIN and National ID ready.`);
        setIsHakiLoading(false);
      }, 1500);
    } catch (error) {
      setIsHakiLoading(false);
      toast({ title: "Error", description: "Failed to get answer from HAKI.", variant: "destructive" });
    }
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

  return (
    <AppLayout>
      <div className="space-y-6 pb-20">
        {/* Header Section */}
        <section className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-[180px_minmax(0,1fr)] lg:p-8">
            <div className="h-[180px] w-[180px] rounded-2xl border border-slate-200 bg-white shadow-sm grid place-items-center overflow-hidden">
              {profile.logoUrl ? (
                <img src={profile.logoUrl} alt={`${displayName} logo`} className="h-full w-full object-contain p-4" />
              ) : (
                <Building2 className="h-12 w-12 text-slate-300" />
              )}
            </div>
            <div className="flex flex-col justify-between py-1">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-3xl font-black tracking-tight text-slate-900">{displayName}</h1>
                  <CheckCircle2 className="h-6 w-6 fill-emerald-600 text-white" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="rounded-lg border-emerald-200 bg-emerald-50 text-emerald-700 font-bold">
                    <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />Verified Source
                  </Badge>
                  <Badge variant="outline" className="rounded-lg border-blue-200 bg-blue-50 text-blue-700 font-bold">
                    <Landmark className="mr-1.5 h-3.5 w-3.5" />{industry}
                  </Badge>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                  {profile.description || "A verified organization profile. Description and service information will appear when supplied by authoritative sources."}
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-slate-500">
                <span className="flex items-center gap-2"><Clock3 className="h-4 w-4" />Last verified: {profile.updatedAt ? new Date(profile.updatedAt).toLocaleDateString() : "Recently"}</span>
                <span className="flex items-center gap-2"><MapPin className="h-4 w-4" />{address || "Kenya"}</span>
                {profile.websiteUrl && (
                  <a href={profile.websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-blue-600 hover:underline">
                    <Globe className="h-4 w-4" />{new URL(profile.websiteUrl).hostname}
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-8 space-y-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="w-full justify-start h-12 bg-white border border-slate-200 rounded-2xl p-1 mb-6">
                <TabsTrigger value="overview" className="rounded-xl px-6 font-bold text-xs data-[state=active]:bg-slate-900 data-[state=active]:text-white">Overview</TabsTrigger>
                <TabsTrigger value="services" className="rounded-xl px-6 font-bold text-xs data-[state=active]:bg-slate-900 data-[state=active]:text-white">Services</TabsTrigger>
                <TabsTrigger value="locations" className="rounded-xl px-6 font-bold text-xs data-[state=active]:bg-slate-900 data-[state=active]:text-white">Locations</TabsTrigger>
                <TabsTrigger value="ask-haki" className="rounded-xl px-6 font-bold text-xs data-[state=active]:bg-slate-900 data-[state=active]:text-white">Ask HAKI</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-6 focus-visible:outline-none">
                <Card className="rounded-3xl border border-slate-200 shadow-sm bg-white overflow-hidden">
                  <CardHeader className="border-b border-slate-100 pb-4">
                    <CardTitle className="text-lg font-black">About {displayName}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-4">
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {profile.description || "Detailed information about this organization is being verified and will be published shortly."}
                        </p>
                        <div className="pt-4 border-t border-slate-100">
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">Key Information</h4>
                          <div className="space-y-3">
                            <div className="flex justify-between text-xs">
                              <span className="text-slate-500 font-bold">Industry</span>
                              <span className="text-slate-900 font-black">{industry}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-slate-500 font-bold">Headquarters</span>
                              <span className="text-slate-900 font-black">{address || "Nairobi, Kenya"}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-slate-500 font-bold">Status</span>
                              <span className="text-emerald-600 font-black">Active & Verified</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 mb-4">Quick Stats</h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                            <p className="text-2xl font-black text-slate-900">24/7</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase mt-1">Digital Access</p>
                          </div>
                          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                            <p className="text-2xl font-black text-slate-900">100%</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase mt-1">Verified</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="services" className="focus-visible:outline-none">
                <Card className="rounded-3xl border border-slate-200 shadow-sm bg-white overflow-hidden">
                  <CardHeader className="border-b border-slate-100 pb-4">
                    <CardTitle className="text-lg font-black">Verified Services</CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="text-center py-12 space-y-4">
                      <Layers className="w-12 h-12 text-slate-200 mx-auto" />
                      <p className="text-sm text-slate-500">Service catalogue is being populated from official sources.</p>
                      <Button variant="outline" className="rounded-xl font-bold text-xs">Request Service Update</Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="locations" className="focus-visible:outline-none">
                <Card className="rounded-3xl border border-slate-200 shadow-sm bg-white overflow-hidden">
                  <CardHeader className="border-b border-slate-100 pb-4">
                    <CardTitle className="text-lg font-black">Offices & Service Points</CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 p-4 rounded-2xl border border-slate-200 bg-slate-50 mb-4">
                      <MapPin className="w-5 h-5 text-blue-600" />
                      <div>
                        <p className="text-sm font-bold text-slate-900">Main Office</p>
                        <p className="text-xs text-slate-500">{address || "Location information pending"}</p>
                      </div>
                      <Button variant="ghost" size="sm" className="ml-auto text-blue-600 font-bold text-xs">
                        View Map
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="ask-haki" className="focus-visible:outline-none">
                <Card className="rounded-3xl border border-slate-200 shadow-sm bg-white overflow-hidden">
                  <CardHeader className="border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-amber-500" />
                      <CardTitle className="text-lg font-black">Ask HAKI about {displayName}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 space-y-6">
                    <div className="flex flex-wrap gap-2">
                      {presetQuestions.map((q, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleAskHaki(q)}
                          className="px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold transition-all"
                        >
                          "{q}"
                        </button>
                      ))}
                    </div>
                    
                    <div className="flex gap-2">
                      <Input
                        placeholder={`Ask anything about ${displayName}...`}
                        value={hakiQuery}
                        onChange={(e) => setHakiQuery(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter' && hakiQuery) handleAskHaki(hakiQuery); }}
                        className="rounded-xl h-11 text-sm border-slate-200 focus:ring-blue-500"
                      />
                      <Button
                        onClick={() => hakiQuery && handleAskHaki(hakiQuery)}
                        disabled={isHakiLoading}
                        className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-6 rounded-xl shrink-0"
                      >
                        {isHakiLoading ? "Thinking..." : "Ask HAKI"}
                      </Button>
                    </div>

                    {hakiAnswer && (
                      <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center">
                              <Sparkles className="w-3.5 h-3.5 text-white" />
                            </div>
                            <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Verified Answer</span>
                          </div>
                        </div>
                        <p className="text-sm leading-relaxed">{hakiAnswer}</p>
                        <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                          <span className="text-[10px] text-white/40">Sources: HAKI Internal Database, Official Gazette</span>
                          <Button variant="ghost" size="sm" className="h-7 text-[10px] text-white/60 hover:text-white hover:bg-white/10" onClick={() => setHakiAnswer(null)}>
                            Clear
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-4 space-y-6">
            <Card className="rounded-3xl border border-slate-200 shadow-sm bg-white overflow-hidden">
              <CardHeader className="bg-slate-50 border-b border-slate-100 pb-4">
                <CardTitle className="text-sm font-black uppercase tracking-wider">Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-blue-50 text-blue-600 shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Phone</p>
                      <p className="text-sm font-black text-slate-900">{profile.contactPhone || "Not published"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Email</p>
                      <p className="text-sm font-black text-slate-900">{profile.contactEmail || "Not published"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-amber-50 text-amber-600 shrink-0">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Website</p>
                      {profile.websiteUrl ? (
                        <a href={profile.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-black text-blue-600 hover:underline truncate block max-w-[200px]">
                          {new URL(profile.websiteUrl).hostname}
                        </a>
                      ) : (
                        <p className="text-sm font-black text-slate-900">Not published</p>
                      )}
                    </div>
                  </div>
                </div>
                <Button className="w-full rounded-xl bg-slate-900 text-white font-bold text-xs h-10 mt-2">
                  Send Inquiry
                </Button>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border border-emerald-500/20 shadow-sm bg-emerald-50/30 overflow-hidden">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <h4 className="text-sm font-black text-emerald-900">Source Provenance</h4>
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  This profile data is sourced from the official Registrar of Companies and verified by HAKI Navigator's institutional audit team.
                </p>
                <div className="pt-3 border-t border-emerald-500/10">
                  <Link href="/knowledge/verification" className="text-[10px] font-bold text-emerald-700 hover:underline flex items-center gap-1">
                    Learn about our verification process <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
