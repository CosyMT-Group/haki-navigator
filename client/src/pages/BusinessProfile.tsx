import React, { useMemo, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { GlobalSearchTrigger } from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/_core/hooks/useAuth";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { getLoginUrl } from "@/const";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdaptiveProductsServicesCatalogue } from "@/components/AdaptiveProductsServicesCatalogue";
import { OrganizationLocationsNetwork } from "@/components/OrganizationLocationsNetwork";
import { LeafletLocationsMap } from "@/components/LeafletLocationsMap";
import { HlsVideo } from "@/components/HlsVideo";
import { OrganizationDocumentsRepository } from "@/components/OrganizationDocumentsRepository";
import { OrganisationTrustProfile } from "@/components/OrganisationTrustProfile";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import EmergencyModal from "@/components/EmergencyModal";
import StructuredFeedbackModal from "@/components/StructuredFeedbackModal";
import SendEnquiryModal from "@/components/SendEnquiryModal";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { normalizeEcosystemKey, getEcosystem, buildEcosystemBreadcrumbs } from "@/lib/ecosystemIntelligence";
import { resolveIndustryModule } from "@/lib/organizationIndustryModules";
import {
  Bell,
  Bookmark,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Copy,
  Eye,
  ExternalLink,
  Facebook,
  FileText,
  Globe2,
  Instagram,
  Landmark,
  LineChart,
  Link2,
  Linkedin,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Phone,
  Play,
  Send,
  Share2,
  ShieldCheck,
  Music2,
  Sparkles,
  Star,
  UserCheck,
  UserPlus,
  UserRound,
  X,
  Youtube,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type ProfileTab = "overview" | "services" | "questions" | "locations" | "documents" | "ask-haki" | "reviews" | "trust";

const safeUrl = (value?: string | null) => {
  if (!value) return undefined;
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
};

const safeMediaUrl = (value?: string | null) => {
  if (!value) return undefined;
  return value.startsWith("/") || /^https?:\/\//i.test(value) ? value : `https://${value}`;
};

const readableProfileValue = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    const item = value as Record<string, unknown>;
    for (const key of ["name", "label", "title", "address", "url", "channel", "value"]) {
      if (typeof item[key] === "string" && item[key]) return item[key] as string;
    }
  }
  return "";
};

function ProfileSkeleton() {
  return (

      <div className="min-h-screen bg-background animate-pulse">
        <div className="h-20 bg-[#091b35]" />
        <div className="max-w-[1880px] mx-auto px-7 py-8 grid grid-cols-1 gap-7 xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="space-y-6">
            <div className="h-60 rounded-2xl bg-card border border-border" />
            <div className="h-72 rounded-2xl bg-card border border-border" />
          </div>
          <div className="space-y-6">
            <div className="h-72 rounded-2xl bg-card border border-border" />
            <div className="h-56 rounded-2xl bg-card border border-border" />
          </div>
        </div>
      </div>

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
  const { toggleSaveItem, isItemSaved } = useUserPlatform();
  const [claimOpen, setClaimOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  // This page's route auto-hides AppLayout's standard header (see
  // isHideHeaderRoute in AppLayout.tsx) to show per-organization branding --
  // a deliberate feature, not an oversight. But that means it also opts out
  // of AppLayout's persistent emergency control, which every other desktop
  // page has. Reusing the same EmergencyModal component here (not a new
  // emergency architecture, just making the existing one reachable) closes
  // that gap.
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [claimDetails, setClaimDetails] = useState("");
  const [question, setQuestion] = useState("");
  const [announceOpen, setAnnounceOpen] = useState(false);
  const [announceTitle, setAnnounceTitle] = useState("");
  const [announceSummary, setAnnounceSummary] = useState("");
  const [announceContent, setAnnounceContent] = useState("");
  const [announcePriority, setAnnouncePriority] = useState<"low" | "normal" | "high" | "urgent">("normal");
  const [announceExpiresAt, setAnnounceExpiresAt] = useState("");
  const [announceImageUrl, setAnnounceImageUrl] = useState("");
  const [announceVideoUrl, setAnnounceVideoUrl] = useState("");
  // Shared by both logo renders (header strip + organization card) -- the
  // same URL, so a broken/unreachable image degrades to the same icon
  // placeholder already used for "no logo on file", instead of a browser's
  // default broken-image icon.
  const [logoFailed, setLogoFailed] = useState(false);

  const utils = trpc.useContext();
  // Organization identity/branding is stable data -- the app-wide 10s
  // default staleTime just meant an extra refetch on every remount/refocus
  // (e.g. tabbing away and back) for no real benefit on a profile that
  // rarely changes.
  const profileQuery = trpc.businesses.getBusinessProfile.useQuery({ slug }, { enabled: Boolean(slug), staleTime: 5 * 60 * 1000 });
  // Silent, best-effort activity signal for the Organization Intelligence
  // Center (real per-org engagement, not blocking/toasted -- a failed log
  // must never interrupt someone actually calling/visiting a site).
  const trackEventMutation = trpc.analytics.trackEvent.useMutation();
  const trackContactClick = (method: "phone" | "website" | "directions" | "email" | "whatsapp" | "twitter" | "linkedin" | "youtube" | "facebook" | "instagram" | "tiktok") => {
    if (!profileData.id) return;
    trackEventMutation.mutate({
      eventType: "contact_clicked",
      entityType: "business_profile",
      entityId: profileData.id,
      metadata: { method },
    });
  };
  const claimMutation = trpc.businesses.submitClaimRequest.useMutation({
    onSuccess: () => {
      toast({ title: "Claim request submitted", description: "The verification team will review your representation details." });
      setClaimOpen(false);
      setClaimDetails("");
    },
    onError: (err) => toast({ title: "Could not submit claim request", description: err.message, variant: "destructive" }),
  });
  const announceMutation = trpc.businesses.publishAnnouncement.useMutation({
    onSuccess: (data) => {
      toast({ title: "Announcement published", description: `Delivered to ${data.deliveryCount} people directly; everyone else can find it on the public announcement board.` });
      setAnnounceOpen(false);
      setAnnounceTitle("");
      setAnnounceSummary("");
      setAnnounceContent("");
      setAnnouncePriority("normal");
      setAnnounceExpiresAt("");
      setAnnounceImageUrl("");
      setAnnounceVideoUrl("");
      utils.businesses.getBusinessProfile.invalidate({ slug });
    },
    onError: (err) => toast({ title: "Could not publish announcement", description: err.message, variant: "destructive" }),
  });

  const profile = profileQuery.data?.profile;
  const profileData = (profile ?? {}) as Record<string, any>;
  const offerings = profileQuery.data?.offerings ?? [];
  const locations = profileQuery.data?.locations ?? [];
  const documents = profileQuery.data?.documents ?? [];
  const media = profileQuery.data?.media ?? [];
  const announcements = profileQuery.data?.announcements ?? [];
  const reviews = profileQuery.data?.reviews ?? [];
  const provenanceQuery = trpc.businesses.getContentProvenance.useQuery(
    { businessProfileId: profileData.id },
    { enabled: Boolean(profileData.id) }
  );
  const provenance = provenanceQuery.data ?? [];
  const displayName = profileData.tradingName || profileData.name || "Organization profile";
  const industry = profileData.industry || profileData.category || "Organization";
  const website = safeUrl(profileData.websiteUrl || profileData.website);
  const phone = profileData.contactPhone || profileData.phone;
  const socialLinks = (profileData.socialLinks ?? {}) as { twitter?: string; youtube?: string; linkedin?: string; whatsapp?: string; facebook?: string; instagram?: string; tiktok?: string };
  const socialTwitter = safeUrl(socialLinks.twitter);
  const socialYoutube = safeUrl(socialLinks.youtube);
  const socialLinkedin = safeUrl(socialLinks.linkedin);
  const socialWhatsapp = socialLinks.whatsapp ? socialLinks.whatsapp.replace(/[^\d+]/g, "") : null;
  const socialFacebook = safeUrl(socialLinks.facebook);
  const socialInstagram = safeUrl(socialLinks.instagram);
  const socialTiktok = safeUrl(socialLinks.tiktok);
  const address = profileData.headquarters || profileData.physicalAddress || profileData.address;
  const userInitials = user?.name?.split(" ").filter(Boolean).map((part: string) => part[0]).join("").slice(0, 2).toUpperCase() || "HN";
  // An organization's own primaryColor is a real, deliberate branding
  // feature (business_profiles.primaryColor) -- kept as-is when set. The
  // fallback used to be an arbitrary hardcoded blue (#075bca), unrelated to
  // HAKI's own forest-green identity, making every unbranded business
  // profile look like a different app. Falling back to the real CSS custom
  // property means an unbranded profile now renders in HAKI's actual
  // primary color, including correctly switching with light/dark theme.
  const companyColor = profileData.primaryColor || "var(--color-primary)";

  // Universal Organization Profile — industry classification is derived
  // from the organization's own canonical data (category/subcategory/
  // industry fields), never from its name. This replaces the previous
  // `/kcb|bank/i` and `isFinancialInstitution` name-based checks. Reuses
  // the exact taxonomy matching already used by the directory search page
  // (normalizeEcosystemKey/getEcosystem) rather than inventing a second
  // classification system.
  const resolvedEcosystemKey = useMemo(
    () => normalizeEcosystemKey(profileData.category) || normalizeEcosystemKey(profileData.subcategory) || normalizeEcosystemKey(profileData.industry),
    [profileData.category, profileData.subcategory, profileData.industry]
  );
  const resolvedEcosystem = useMemo(() => getEcosystem(resolvedEcosystemKey ?? undefined), [resolvedEcosystemKey]);
  const industryModule = useMemo(() => resolveIndustryModule(resolvedEcosystemKey), [resolvedEcosystemKey]);
  // Gate 12 — a multi-industry organization's secondary industries, each
  // resolved through the exact same ecosystem lookup the primary
  // classification above uses, so they are real, linkable ecosystems, not
  // decorative tags.
  const secondaryEcosystems = useMemo(
    () => (Array.isArray(profileData.secondaryIndustries) ? profileData.secondaryIndustries : [])
      .map((key: string) => getEcosystem(key))
      .filter((eco: ReturnType<typeof getEcosystem>): eco is NonNullable<typeof eco> => Boolean(eco)),
    [profileData.secondaryIndustries]
  );
  const resolvedSubcategoryLabel = useMemo(() => {
    if (!resolvedEcosystem || !profileData.subcategory) return profileData.subcategory || undefined;
    const rawSub = String(profileData.subcategory).toLowerCase();
    const matched = resolvedEcosystem.subcategories.find(
      (sub) => sub.name.toLowerCase() === rawSub || rawSub.includes(sub.name.toLowerCase()) || sub.name.toLowerCase().includes(rawSub)
    );
    return matched ? matched.name : profileData.subcategory;
  }, [resolvedEcosystem, profileData.subcategory]);
  const breadcrumbs = useMemo(
    () => buildEcosystemBreadcrumbs({
      ecosystemKey: resolvedEcosystem?.key,
      subcategory: resolvedSubcategoryLabel,
      orgName: displayName,
    }),
    [resolvedEcosystem, resolvedSubcategoryLabel, displayName]
  );

  const services = useMemo(() => offerings.slice(0, 5).map((offering: any) => ({
    name: offering.offeringName || offering.name || "Verified service",
    detail: offering.description || offering.category || "Details are available in the service catalogue.",
  })), [offerings]);

  // Overview rebuild: a small, curated showcase (3, not the full catalogue)
  // of real business_service_offerings rows, images included -- unlike
  // `services` above (which throws imageUrl away for the old text-list
  // teaser), this keeps every field AdaptiveProductsServicesCatalogue's own
  // cards use, so Overview's cards look identical to the real ones on the
  // Services tab instead of a lesser duplicate.
  const topOfferings = useMemo(() => offerings.slice(0, 3).map((offering: any) => ({
    id: offering.id,
    name: offering.offeringName || offering.name || "Verified offering",
    type: offering.offeringType || offering.type || "service",
    category: offering.category as string | undefined,
    description: offering.description as string | undefined,
    imageUrl: typeof offering.imageUrl === "string" && offering.imageUrl.trim() ? offering.imageUrl : null,
  })), [offerings]);

  // Same real-location shape OrganizationLocationsNetwork.tsx's own
  // `mapLocations` builds (id/name/query) -- a small teaser map, not a
  // second map implementation.
  const teaserMapLocations = useMemo(() => locations
    .filter((location: any) => location.address || location.town || location.county)
    .slice(0, 5)
    .map((location: any) => ({
      id: location.id,
      name: location.locationName || "Location",
      query: [location.address, location.town, location.county, location.country].filter(Boolean).join(", "),
    })), [locations]);

  const presetQuestions = industryModule.askHakiPresets;

  // Authorized Organization Intelligence Center (OIC) access — reuses
  // the dedicated, server-verified OIC authorization boundary
  // (businesses.getMyOicAuthorization, re-derives ownership from
  // ctx.user.id server-side, never trusts a client-supplied ID). This is
  // a link into the real OIC (/business/intelligence), not a second
  // embedded intelligence surface — the public profile never renders
  // private analytics inline. OIC is distinct from the Organization
  // Workspace (/business/dashboard, day-to-day management) — the public
  // profile bridges directly to OIC, per the OIC directive's Section 11.
  const oicAuthQuery = trpc.businesses.getMyOicAuthorization.useQuery(undefined, { enabled: isAuthenticated });
  const ownsThisProfile = Boolean(
    !oicAuthQuery.error && oicAuthQuery.data?.authorized && oicAuthQuery.data.organizationSlug === profileData.slug
  );

  // Follow is the one real, scalable "reach the public" channel for an
  // organization's updates: push notifications only ever go to members +
  // explicit followers, never to every citizen (see publishAnnouncement's
  // reach design) -- everyone else finds announcements by browsing the
  // public board instead. isFollowing/followerCount come straight off
  // getBusinessProfile so this costs no extra request.
  const isFollowing = Boolean(profileData.isFollowing);
  const followerCount = Number(profileData.followerCount) || 0;
  const followMutation = trpc.businesses.followBusiness.useMutation({
    onSuccess: () => utils.businesses.getBusinessProfile.invalidate({ slug }),
  });
  const unfollowMutation = trpc.businesses.unfollowBusiness.useMutation({
    onSuccess: () => utils.businesses.getBusinessProfile.invalidate({ slug }),
  });
  const toggleFollow = () => {
    if (!isAuthenticated) { window.location.href = getLoginUrl(); return; }
    if (!profileData.id) return;
    if (isFollowing) unfollowMutation.mutate({ businessProfileId: profileData.id });
    else followMutation.mutate({ businessProfileId: profileData.id });
  };

  const communication = [
    ...announcements.map((item: any) => ({ ...item, type: "announcement" })),
    ...media.map((item: any) => ({ ...item, type: "event", summary: item.caption, videoUrl: item.mediaUrl, url: item.actionUrl })),
  ] as any[];
  // Header ad-clip slot: the organization's most recent real video (an
  // announcement's videoUrl, or an uploaded video-type media item) shown
  // as a small looping clip in the header, "stadium perimeter board"
  // style, in place of the text ticker -- never fabricated, and the
  // ticker stays as a fallback for the common case of no clip yet.
  const headerAdClipUrl = safeMediaUrl(communication.find((item: any) => item.videoUrl)?.videoUrl);
  const communicationItems = communication.filter((item: any) => communicationMode === "events" ? item.type === "event" : item.type !== "event");
  const featuredCommunication = communicationItems[0];
  const suppliedMediaUrl = safeMediaUrl(featuredCommunication?.videoUrl || featuredCommunication?.mediaUrl || profileData.featuredVideoUrl || profileData.communicationVideoUrl);
  const communicationMediaUrl = suppliedMediaUrl;
  const hasFeaturedMedia = Boolean(communicationMediaUrl);
  const productItems = useMemo(() => {
    const products = Array.isArray(profileData.productsOffered) ? profileData.productsOffered : [];
    return [...products, ...services.map((service) => service.name)].filter(Boolean).filter((value, index, all) => all.indexOf(value) === index).slice(0, 4);
  }, [profileData.productsOffered, services]);
  const branchItems = useMemo(() => {
    const branches = Array.isArray(profileData.branchLocations) ? profileData.branchLocations : [];
    const digital = Array.isArray(profileData.digitalChannels) ? profileData.digitalChannels : [];
    const response = Array.isArray(profileData.responseChannels) ? profileData.responseChannels : [];
    return [...branches, ...digital, ...response]
      .map(readableProfileValue)
      .filter(Boolean)
      .filter((value, index, values) => values.indexOf(value) === index)
      .slice(0, 4);
  }, [profileData.branchLocations, profileData.digitalChannels, profileData.responseChannels]);
  const requirementItems = useMemo(() => {
    const items = Array.isArray(profileData.requirements) ? profileData.requirements : [];
    if (profileData.appointmentRequirements) items.unshift(profileData.appointmentRequirements);
    return items.filter(Boolean).slice(0, 3);
  }, [profileData.requirements, profileData.appointmentRequirements]);
  const identityRows = [
    { label: "Organization", value: displayName },
    { label: "Sector", value: industry },
    { label: "Registration", value: profileData.registrationNo || profileData.registrationNumber || "Not published" },
    { label: "Head office", value: address || "Not published" },
  ];
  // Top-strip business communication strip -- reuses the same real
  // announcement/media data already fetched above (`communication`), never
  // fabricated content. Falls back to the organization's own real
  // service/offering list when it has no announcements yet, and only shows
  // a plain empty note if the organization genuinely has neither.
  const stripItems = useMemo(() => {
    const fromCommunication = communication.slice(0, 4).map((item: any, i: number) => ({
      key: item.id ? `comm-${item.id}` : `comm-${i}`,
      title: item.title || (item.type === "event" ? "Organization update" : "Announcement"),
      subtitle: item.type === "event" ? "Event & media" : "Announcement",
      onClick: () => setActiveTab("overview"),
    }));
    if (fromCommunication.length >= 4) return fromCommunication;
    const fromServices = services.slice(0, 4 - fromCommunication.length).map((service, i: number) => ({
      key: `svc-${i}`,
      title: service.name,
      subtitle: industryModule.offeringsLabel,
      onClick: () => setActiveTab("services"),
    }));
    return [...fromCommunication, ...fromServices];
  }, [communication, services, industryModule.offeringsLabel]);
  // View Analytics -- always visible, links to the org currently being
  // viewed. Authorization (sign-in required / restricted / admin dev
  // access) is handled entirely by OicShell itself when the link is
  // followed, exactly as it already is for every other entry point into
  // the 7-screen Intelligence Center -- this link never decides access.
  const viewAnalyticsHref = `/business/intelligence/executive-command-center?org=${encodeURIComponent(profileData.slug ?? "")}`;
  // "Announcements" is deliberately not a tab here -- the right-side
  // Communication panel (communicationCard) already has its own
  // Announcements/Events toggle with the same data, and a redundant tab
  // was one of two things forcing the tab bar into horizontal scroll.
  const tabs: Array<{ id: ProfileTab; label: string }> = [
    { id: "overview", label: "Company overview" }, { id: "services", label: industryModule.offeringsLabel },
    { id: "locations", label: industryModule.locationsLabel },
    { id: "documents", label: "Requirements & documents" }, { id: "reviews", label: "Support & feedback" },
    { id: "trust", label: "Trust" },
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

        <main className="min-h-[70vh] grid place-items-center px-6">
          <div className="w-full max-w-lg">
            <EmptyStateCard
              icon={Building2}
              title="Organization profile unavailable"
              description="This profile could not be loaded. No unrelated organization data has been substituted."
              action={{ label: "Return to directory", onClick: () => navigate("/directory") }}
            />
          </div>
        </main>

    );
  }

  const organizationCard = (
    <section className="border-b border-border bg-card">
      <div className="grid grid-cols-1 gap-5 px-3 py-4 sm:grid-cols-[176px_minmax(0,1fr)] lg:px-0 lg:py-5">
        <div className="flex h-full flex-col items-start gap-3">
          <div className="h-[168px] w-[168px] rounded-2xl border border-border bg-card shadow-sm grid place-items-center overflow-hidden sm:h-[176px] sm:w-[176px]">
            {profileData.logoUrl && !logoFailed ? <img src={profileData.logoUrl} alt={`${displayName} logo`} className="h-full w-full object-contain p-2" onError={() => setLogoFailed(true)} /> : <Building2 aria-label="Organization logo unavailable" className="h-9 w-9" style={{ color: companyColor }} />}
          </div>
          {/* De-cluttered out of the main action row below (which was
              mixing primary contact actions with "follow us" social links) --
              a compact, clearly separate cluster right under the logo.
              mt-2 gives it real breathing room from the logo; each icon
              fills with that platform's own real brand color instead of
              generic gray, so the row reads as "which platforms" at a
              glance. Twitter/X uses the real current X branding (a plain
              black mark, not the old blue bird) -- X is a real lucide
              export distinct from the Twitter bird icon. Sized down a step
              (h-7, was h-8) per real feedback: too big next to everything
              else in this column. */}
          {(socialTwitter || socialLinkedin || socialYoutube || socialFacebook || socialInstagram || socialTiktok) && (
            <div className="mt-2 flex flex-wrap gap-1.5" aria-label={`Follow ${displayName}`}>
              {socialTwitter && <a href={socialTwitter} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick("twitter")}><Button size="icon" className="h-7 w-7 rounded-full text-white hover:opacity-90" style={{ backgroundColor: "#000000" }} aria-label="X / Twitter"><X className="h-3 w-3" /></Button></a>}
              {socialLinkedin && <a href={socialLinkedin} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick("linkedin")}><Button size="icon" className="h-7 w-7 rounded-full text-white hover:opacity-90" style={{ backgroundColor: "#0A66C2" }} aria-label="LinkedIn"><Linkedin className="h-3 w-3" /></Button></a>}
              {socialFacebook && <a href={socialFacebook} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick("facebook")}><Button size="icon" className="h-7 w-7 rounded-full text-white hover:opacity-90" style={{ backgroundColor: "#1877F2" }} aria-label="Facebook"><Facebook className="h-3 w-3" /></Button></a>}
              {socialInstagram && <a href={socialInstagram} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick("instagram")}><Button size="icon" className="h-7 w-7 rounded-full text-white hover:opacity-90" style={{ background: "linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)" }} aria-label="Instagram"><Instagram className="h-3 w-3" /></Button></a>}
              {socialYoutube && <a href={socialYoutube} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick("youtube")}><Button size="icon" className="h-7 w-7 rounded-full text-white hover:opacity-90" style={{ backgroundColor: "#FF0000" }} aria-label="YouTube"><Youtube className="h-3 w-3" /></Button></a>}
              {socialTiktok && <a href={socialTiktok} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick("tiktok")}><Button size="icon" className="h-7 w-7 rounded-full text-white hover:opacity-90" style={{ backgroundColor: "#000000" }} aria-label="TikTok"><Music2 className="h-3 w-3" /></Button></a>}
            </div>
          )}
          {/* Save/Share/Leave feedback moved here from the primary action
              row (right column) -- these are secondary, "about your own
              relationship to this profile" actions, not primary contact
              actions, so they sit with the other secondary cluster
              (social/follow) instead of competing with Call/Enquiry for
              top billing. mt-auto (the parent is now h-full) pushes this
              group all the way to the base of the column, so it lines up
              with the bottom of the Communication card beside it instead
              of floating right under the social icons. Centered (w-full
              justify-center, the parent is items-start/left-aligned by
              default) and sized down a step per real feedback. */}
          <div className="mt-auto flex w-full flex-wrap justify-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => toggleSaveItem({ id: `business-${slug}`, title: displayName, url: `/directory/${slug}`, type: "organisation" })} className={cn("h-7 rounded-md px-2.5 text-[11px] font-bold", isItemSaved(`business-${slug}`) && "border-amber-300 bg-amber-50 text-amber-800")}><Bookmark className={cn("mr-1 h-3 w-3", isItemSaved(`business-${slug}`) && "fill-current")} />{isItemSaved(`business-${slug}`) ? "Saved" : "Save"}</Button>
            <Button variant="outline" size="sm" onClick={copyProfileLink} className="h-7 rounded-md border-primary/30 px-2.5 text-[11px] font-bold text-primary"><Share2 className="mr-1 h-3 w-3" />Share</Button>
            <Button variant="outline" size="sm" onClick={() => setFeedbackOpen(true)} className="h-7 rounded-md border-primary/30 px-2.5 text-[11px] font-bold text-primary"><MessageSquare className="mr-1 h-3 w-3" />Leave feedback</Button>
          </div>
        </div>
        <div className="min-w-0 flex flex-col justify-between gap-4 pb-1">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[clamp(2rem,2.75vw,3.1rem)] leading-[1.06] font-black tracking-[-0.04em] text-foreground">{displayName}</h1>
              {/* Same verified-badge green already used just below (border-emerald-200/bg-emerald-50/text-emerald-800) -- was a one-off teal (#0d8a87) unrelated to that convention. */}
              <CheckCircle2 aria-label="Verified organization" className="h-6 w-6 fill-emerald-600 text-white" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="outline" className="h-8 rounded-md border-emerald-200 bg-emerald-50 px-3 text-[11px] font-bold text-emerald-800"><ShieldCheck className="mr-1.5 h-4 w-4" />Verified organization</Badge>
              <Badge variant="outline" className="h-8 rounded-md border-primary/20 bg-primary/10 px-3 text-[11px] font-bold text-primary"><Landmark className="mr-1.5 h-4 w-4" />{industry}</Badge>
              {profileData.governmentRecord && (
                <Badge variant="outline" className="h-8 rounded-md border-primary/20 bg-primary/10 px-3 text-[11px] font-bold text-primary">
                  <Landmark className="mr-1.5 h-4 w-4" />
                  Also verified in HAKI's government &amp; regulatory registry
                  {profileData.governmentRecord.verificationStatus === "verified" && " — verified"}
                </Badge>
              )}
              {profileData.registrationNumber && (
                <Badge variant="outline" className="h-8 rounded-md border-border bg-muted px-3 text-[11px] font-bold text-muted-foreground">
                  Reg. No. {profileData.registrationNumber}
                </Badge>
              )}
            </div>
            {/* Real feedback, live: the real description was always
                truncated at 2 lines with no way to read the rest --
                a real click-to-expand/collapse toggle instead of
                permanently cutting it off, same design otherwise. Only
                shown once there's enough real text that truncation could
                actually be hiding something. */}
            <p className={cn("mt-3 max-w-5xl text-[15px] leading-6 text-foreground", !descExpanded && "line-clamp-2")}>{profileData.description || "A verified organization profile. Description and service information will appear when supplied by authoritative sources."}</p>
            {typeof profileData.description === "string" && profileData.description.length > 140 && (
              <button onClick={() => setDescExpanded((v) => !v)} className="mt-1 inline-flex items-center gap-1 text-xs font-bold" style={{ color: companyColor }}>
                {descExpanded ? "Show less" : "Read more"}
                <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", descExpanded && "rotate-180")} />
              </button>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2"><Clock3 className="h-4 w-4" />Last verified: {profileData.lastVerifiedAt ? new Date(profileData.lastVerifiedAt).toLocaleDateString() : "Verification date not published"}</span>
              <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" />
                {address || "Location not published"}
                {profileData.country && !String(address || "").toLowerCase().includes(String(profileData.country).toLowerCase()) ? `, ${profileData.country}` : ""}
              </span>
            </div>
            {/* Section 7.3 — home/legal jurisdiction vs. operating jurisdictions,
                shown separately only when they genuinely differ, so this never
                implies an organization is headquartered wherever it merely has
                a location. */}
            {Array.isArray(profileData.operatingJurisdictions) && profileData.operatingJurisdictions.some((j: string) => j !== profileData.country) && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                Headquartered in {profileData.country || "an unpublished jurisdiction"} &middot; Operating in {profileData.operatingJurisdictions.join(", ")}
              </p>
            )}
          </div>
          {/* Real feedback, live: redesigned to a flat, border-free pill
              row -- a mix of solid-filled and bordered buttons read as
              inconsistent/unfinished. Each action now has its own solid
              tint instead (WhatsApp in its own real brand green, with a
              real "WhatsApp" label -- it was icon-only before, the one
              button in this row with no name on it). "Directions" (a
              single Maps pin to one address) is now "Our Offices," and
              genuinely means that: it opens the real Locations tab (every
              real office this organization has on file), not just one
              pin -- more honest for a multi-location organization than a
              single Google Maps link ever was. */}
          <div className="flex flex-wrap gap-2 pt-1">
            {phone && <a href={`tel:${phone}`} onClick={() => trackContactClick("phone")}><Button className="h-10 rounded-full px-5 text-sm font-bold"><Phone className="mr-2 h-4 w-4" />Call</Button></a>}
            <Button onClick={() => setEnquiryOpen(true)} className="h-10 rounded-full bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-700"><MessageCircle className="mr-2 h-4 w-4" />Send Enquiry</Button>
            {website && <a href={website} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick("website")}><Button className="h-10 rounded-full bg-primary/10 px-5 text-sm font-bold text-primary hover:bg-primary/15"><Globe2 className="mr-2 h-4 w-4" />Website</Button></a>}
            {socialWhatsapp && <a href={`https://wa.me/${socialWhatsapp.replace(/^\+/, "")}`} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick("whatsapp")}><Button className="h-10 rounded-full px-5 text-sm font-bold text-white hover:opacity-90" style={{ backgroundColor: "#25D366" }}><MessageCircle className="mr-2 h-4 w-4" />WhatsApp</Button></a>}
            {locations.length > 0 ? (
              <Button onClick={() => setActiveTab("locations")} className="h-10 rounded-full bg-muted px-5 text-sm font-bold text-foreground hover:bg-muted/70"><MapPin className="mr-2 h-4 w-4" />Our Offices</Button>
            ) : address && (
              <a href={`https://maps.google.com/?q=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick("directions")}><Button className="h-10 rounded-full bg-muted px-5 text-sm font-bold text-foreground hover:bg-muted/70"><MapPin className="mr-2 h-4 w-4" />Our Offices</Button></a>
            )}
          </div>
          {/* Anti-impersonation trust signal: the organization's own
              already-verified phone/email, shown plainly so a visitor can
              cross-check a caller/emailer claiming to represent this
              organization against what's actually on record here.
              Real feedback, live: "Official verified contact" + a per-item
              "Official" badge said the same word three times for two
              phone numbers -- one plain-language label ("Official
              Contacts:") now carries that meaning once. Amber is this
              product's warning/alert color elsewhere (see OIC_SEMANTIC) --
              reused here it wrongly implied something needs attention, so
              swapped for the same neutral card style the rest of this
              page's real contact info already uses. */}
          {(phone || profileData.contactEmail) && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-lg border border-border bg-muted px-4 py-2.5 text-xs text-foreground">
              <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wide text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5" style={{ color: companyColor }} />Official contacts:
              </span>
              {phone && (
                <a href={`tel:${phone}`} onClick={() => trackContactClick("phone")} className="inline-flex items-center gap-1.5 font-semibold underline-offset-2 hover:underline">
                  <Phone className="h-3.5 w-3.5" />{phone}
                </a>
              )}
              {profileData.contactEmail && (
                <a href={`mailto:${profileData.contactEmail}`} className="inline-flex items-center gap-1.5 font-semibold underline-offset-2 hover:underline">
                  <Mail className="h-3.5 w-3.5" />Email: {profileData.contactEmail}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );

  const communicationCard = (
    // Real feedback, live: the generic subtitle added nothing real, so it's
    // gone -- the card is pushed up to reclaim that space. The title is now
    // a label sitting ON the card's own top border (relative + an
    // absolutely-positioned, card-colored span), a fieldset-legend
    // treatment, not just centered text inside the box -- and carries the
    // real "Organization" qualifier ("Organization Communication"), same as
    // the banner inside already does.
    // Real feedback, live: organizationCard and communicationCard are two
    // items in the same CSS grid row (xl:grid-cols-[minmax(0,1fr)_560px]
    // below) -- grid's default stretch already matches their outer height
    // automatically, so a fixed min-h here was never what caused the gap.
    // The real cause: this section's own CONTENT (a fixed h-36 banner) was
    // shorter than the stretched height the left column's real content
    // (now taller, with the moved Save/Share/Feedback row and the
    // description's expand toggle) forces it to. h-full flex flex-col on
    // the section + flex-1 on the banner/empty-state is what makes the
    // banner itself grow to fill that real space, instead of leaving it
    // blank below a short, fixed-height box.
    <section className="relative flex h-full flex-col rounded-xl border border-border bg-card p-4 pt-6 shadow-sm">
      <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-card px-3 text-sm font-black" style={{ color: companyColor }}>Organization Communication</span>
      <div className="grid shrink-0 grid-cols-2 rounded-md border border-border p-0.5">
        <button onClick={() => setCommunicationMode("announcements")} className={cn("relative h-8 rounded-sm text-xs font-bold", communicationMode === "announcements" ? "bg-card text-primary shadow-sm" : "text-muted-foreground")}>Announcements{communication.filter((item: any) => item.type !== "event").length > 0 && <span className="ml-1.5 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] text-white">{communication.filter((item: any) => item.type !== "event").length}</span>}</button>
        <button onClick={() => setCommunicationMode("events")} className={cn("relative h-8 rounded-sm text-xs font-bold", communicationMode === "events" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>Events & ads{communication.filter((item: any) => item.type === "event").length > 0 && <span className="ml-1.5 rounded-full bg-red-600 px-1.5 py-0.5 text-[9px] text-white">{communication.filter((item: any) => item.type === "event").length}</span>}</button>
      </div>
      {featuredCommunication || communicationMediaUrl ? (
        <div className="mt-4 flex flex-1 flex-col">
          {/* Fixed dark teal->navy gradient, not tokens -- always overlaid with white
              text/captions regardless of site theme, same reasoning as Home.tsx's
              hero banner and this page's own top strip. flex-1 (was a fixed h-36) is
              what lets this banner itself grow into the reclaimed space. */}
          <div className="relative min-h-36 flex-1 overflow-hidden rounded-lg bg-gradient-to-br from-[#044d44] via-[#0c6b5f] to-[#0a2940] text-white">
            {/* Real feedback, live: this real event/announcement video
                wasn't autoplaying -- muted autoplay + loop, same real
                treatment the header's own ad-clip (headerAdClipUrl,
                further down this file) already uses for exactly this kind
                of real organization video. controls stays so a visitor can
                still pause or unmute. */}
            {/* Real feedback, live: this video's natural dimensions are
                portrait (e.g. 1080x1920). A plain h-full/w-full video has
                no definite ancestor height inside this CSS Grid cell, so
                the browser's grid sizing pass fell back to the video's own
                intrinsic aspect ratio -- ballooning this box to ~935px tall
                and stretching the whole grid row (and everything below it)
                with it. absolute+inset-0 takes it out of that content-based
                sizing pass entirely; it now just fills whatever box the
                flex layout above gives this banner. object-cover is
                deliberate: this space is the organization's own ad
                real-estate, meant to be filled edge-to-edge with real
                content, not left with blurred or empty bars on the sides --
                the real tradeoff is cropping, the same one any real ad
                panel makes. */}
            {communicationMediaUrl ? <HlsVideo key={communicationMediaUrl} src={communicationMediaUrl} autoPlay muted loop controls playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" aria-label={`${displayName} featured media`} /> : <div className="grid h-full place-items-center px-7 text-center"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-100">Organization communication</p><p className="mt-2 text-lg font-black">{featuredCommunication?.title}</p></div></div>}
          </div>
          {/* Real feedback, live: the title repeated word-for-word right
              below the banner that already shows it, paired with a
              generic placeholder sentence underneath -- both cut. The
              badge + real published date is the real, non-duplicate
              information this row adds. */}
          <div className="mt-3 flex shrink-0 items-center justify-between gap-4"><div className="flex items-center gap-2"><span className="rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.08em] text-white" style={{ backgroundColor: companyColor }}>{hasFeaturedMedia ? "Featured media" : "Featured update"}</span>{featuredCommunication?.publishedAt && <span className="text-[10px] text-muted-foreground">Published {new Date(featuredCommunication.publishedAt).toLocaleDateString()}</span>}</div>{featuredCommunication?.url && <a href={featuredCommunication.url} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap text-sm font-bold" style={{ color: companyColor }}>Open update <ExternalLink className="inline h-4 w-4" /></a>}</div>
        </div>
      ) : <div className="mt-4 grid flex-1 min-h-[185px] place-items-center rounded-lg border border-dashed border-border bg-muted px-6 text-center"><div><Play className="mx-auto h-7 w-7 text-muted-foreground" /><p className="mt-3 text-sm font-bold text-foreground">No verified {communicationMode === "events" ? "event or media" : "announcement"} is available</p><p className="mt-1 max-w-[260px] text-xs leading-5 text-muted-foreground">This profile will show only organization-scoped, source-verified communications.</p></div></div>}
    </section>
  );

  // interactionGrid (a 4-card teaser row: offerings/locations/requirements/
  // updates) was removed here -- it sat directly above the tab navigation
  // and every one of its cards duplicated either the Overview tab
  // immediately below it or communicationCard beside it. Nothing it linked
  // to is lost; the same destinations are one tab-click away, without
  // showing the same offerings/requirements/updates three times on first
  // load (interactionGrid, Overview tab, and the dedicated tab itself).

  const lowerNavigation = (
    <>
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as ProfileTab)} className="mt-5">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-x-7 gap-y-2 rounded-none border-b border-border bg-transparent p-0 px-1">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className={cn(
                "h-auto shrink-0 rounded-none border-0 border-b-2 bg-transparent px-1 pb-3 text-sm font-bold shadow-none data-[state=active]:bg-transparent data-[state=active]:shadow-none",
                activeTab === tab.id ? "text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
              style={activeTab === tab.id ? { borderColor: companyColor, color: companyColor } : undefined}
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {/* Overview tab rebuild -- reverse-built from what the 7 OIC executive
          layers actually read off this organization's own real data
          (business_service_offerings / business_locations / business_feedback
          / business_profiles), structurally inspired by media/profile.png but
          with none of that mockup's invented numbers. Every section below
          either reuses an existing component's real data shape directly or
          falls back to an honest empty state -- never a placeholder count. */}
      {activeTab === "overview" && <div className="space-y-5 py-4">
        {/* Real feedback, live: industry/location/website/description were
            a word-for-word repeat of the header two inches above -- cut
            entirely rather than kept as a second copy. Registration No.
            (the one field that WASN'T shown anywhere else) now lives as a
            badge in the header instead, next to "Verified organization". */}
        {/* Real stat strip -- real counts only, no invented categories or
            percentages. */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card className="rounded-xl border-border shadow-none"><CardContent className="p-4 text-center"><p className="text-xl font-black text-foreground">{offerings.length}</p><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Products &amp; services</p></CardContent></Card>
          <Card className="rounded-xl border-border shadow-none"><CardContent className="p-4 text-center"><p className="text-xl font-black text-foreground">{locations.length}</p><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Locations</p></CardContent></Card>
          <Card className="rounded-xl border-border shadow-none"><CardContent className="p-4 text-center"><p className="text-xl font-black text-foreground">{documents.length}</p><p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Published documents</p></CardContent></Card>
          <Card className="rounded-xl border-border shadow-none"><CardContent className="p-4 text-center">{Number(profileData.reviewCount) > 0 ? <p className="flex items-center justify-center gap-1 text-xl font-black text-foreground"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{Number(profileData.rating).toFixed(1)}</p> : <p className="text-xl font-black text-muted-foreground">—</p>}<p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{Number(profileData.reviewCount) > 0 ? `${profileData.reviewCount} review${Number(profileData.reviewCount) === 1 ? "" : "s"}` : "No reviews yet"}</p></CardContent></Card>
        </div>

        {/* Top Products & Services -- a small, curated, real showcase (the
            literal "place to display some products, not many" ask) --
            same image-card data AdaptiveProductsServicesCatalogue already
            renders on the Services tab, just the first 3. */}
        <Card className="rounded-xl border-border shadow-none">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-foreground">Top products &amp; services</h3>
              <div className="flex items-center gap-3">
                {ownsThisProfile && <Link href="/organizations/edit" className="text-xs font-bold text-muted-foreground hover:text-foreground">Manage</Link>}
                <button onClick={() => setActiveTab("services")} className="text-xs font-bold" style={{ color: companyColor }}>View all</button>
              </div>
            </div>
            {topOfferings.length ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {topOfferings.map((offering) => (
                  <button key={offering.id ?? offering.name} onClick={() => setActiveTab("services")} className="overflow-hidden rounded-xl border border-border text-left transition-colors hover:border-foreground/30">
                    {offering.imageUrl ? (
                      <img src={offering.imageUrl} alt={offering.name} className="h-28 w-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    ) : (
                      <div className="flex h-28 w-full items-center justify-center bg-muted"><Building2 className="h-6 w-6 text-muted-foreground" /></div>
                    )}
                    <div className="p-3">
                      <p className="text-xs font-bold text-foreground">{offering.name}</p>
                      {offering.category && <p className="mt-0.5 text-[11px] text-muted-foreground">{offering.category}</p>}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs text-muted-foreground">
                No verified products or services are published yet.
                {ownsThisProfile && <> <Link href="/organizations/edit" className="font-bold underline" style={{ color: companyColor }}>Add your first one</Link>.</>}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Explore Locations teaser -- same real map component and data
              shape the Locations tab uses, just a small preview here. */}
          <Card className="overflow-hidden rounded-xl border-border shadow-none">
            <CardContent className="p-5">
              <div className="flex items-center justify-between"><h3 className="text-sm font-black text-foreground">Explore locations</h3><button onClick={() => setActiveTab("locations")} className="text-xs font-bold" style={{ color: companyColor }}>View all</button></div>
            </CardContent>
            {teaserMapLocations.length ? (
              <LeafletLocationsMap locations={teaserMapLocations} className="h-[220px] w-full" />
            ) : (
              <CardContent className="pt-0 pb-5"><p className="text-xs text-muted-foreground">No published locations yet.</p></CardContent>
            )}
          </Card>

          {/* Feedback snapshot -- real average + real review count (fixed
              read, see getBusinessProfile) + the most recent real reviews,
              with a prominent "Leave feedback" trigger for the EXISTING,
              unmodified StructuredFeedbackModal/submitFeedback flow --
              previously only reachable, easy to miss, inside "Support &
              feedback". */}
          <Card className="rounded-xl border-border shadow-none">
            <CardContent className="p-5">
              <div className="flex items-center justify-between"><h3 className="text-sm font-black text-foreground">Feedback</h3><Button size="sm" onClick={() => setFeedbackOpen(true)}>Leave feedback</Button></div>
              {reviews.length ? (
                <div className="mt-4 space-y-3">
                  {reviews.slice(0, 2).map((review: any) => (
                    <div key={review.id} className="rounded-lg border border-border p-3">
                      <div className="flex items-center justify-between"><p className="text-xs font-bold text-foreground">{review.authorName || "Verified contributor"}</p><span className="flex items-center gap-0.5 text-xs font-bold text-amber-500"><Star className="h-3 w-3 fill-amber-400" />{review.rating}</span></div>
                      <p className="mt-1 text-[11px] leading-4 text-muted-foreground line-clamp-2">{review.feedbackText}</p>
                    </div>
                  ))}
                  <button onClick={() => setActiveTab("reviews")} className="text-xs font-bold" style={{ color: companyColor }}>View all feedback</button>
                </div>
              ) : (
                <p className="mt-4 text-xs text-muted-foreground">No published feedback yet. Be the first to share a real experience with {displayName}.</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Service guidance -- kept from the prior overview, real
            requirements-or-generic-fallback content. */}
        <Card className="rounded-xl border-border shadow-none"><CardContent className="p-5"><h3 className="text-sm font-black text-foreground">Service guidance</h3><div className="mt-4 space-y-3">{requirementItems.length ? requirementItems.map((item) => <div key={String(item)} className="flex w-full items-start gap-2 text-left text-xs text-foreground"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{String(item)}<ChevronRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" /></div>) : <p className="text-xs leading-5 text-muted-foreground">Use the official channels in this profile to confirm eligibility, documents and service requirements.</p>}</div><button onClick={() => setActiveTab("documents")} className="mt-5 text-xs font-bold" style={{ color: companyColor }}>View requirements</button></CardContent></Card>

        {/* Trust snapshot -- a link into the real Trust tab (OrganisationTrustProfile,
            already one of the richer tabs) rather than a fabricated CAC/KRA
            checklist with no real backing anywhere in the schema. */}
        <button onClick={() => setActiveTab("trust")} className="flex w-full items-center justify-between rounded-xl border border-border p-4 text-left transition-colors hover:border-foreground/30">
          <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" style={{ color: companyColor }} /><span className="text-xs font-bold text-foreground">View real trust &amp; performance signals</span></span>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>}
      {activeTab === "services" && <AdaptiveProductsServicesCatalogue profile={profile as any} offerings={offerings as any} onAskHaki={(value) => { setQuestion(value); setActiveTab("ask-haki"); }} />}
      {activeTab === "locations" && <OrganizationLocationsNetwork profile={profile as any} locations={locations as any} onAskHaki={(value) => { setQuestion(value); setActiveTab("ask-haki"); }} onSelectService={() => setActiveTab("services")} />}
      {activeTab === "documents" && <OrganizationDocumentsRepository profile={profile as any} documents={documents as any} onAskHaki={(value) => { setQuestion(value); setActiveTab("ask-haki"); }} onSelectService={() => setActiveTab("services")} />}
      {activeTab === "questions" &&<div className="py-6"><Card className="rounded-xl border-border shadow-none"><CardContent className="p-6"><h2 className="text-xl font-black text-foreground">Ask about {displayName}</h2><div className="mt-5 flex gap-3"><Input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about this organization" /><Button onClick={askHaki}>Ask HAKI</Button></div><div className="mt-4 flex flex-wrap gap-2">{presetQuestions.map((item) => <button key={item} onClick={() => setQuestion(item)} className="rounded-full border border-border px-3 py-1.5 text-xs text-foreground hover:bg-muted">{item}</button>)}</div></CardContent></Card></div>}
      {activeTab === "ask-haki" && <div className="py-6"><Card className="rounded-xl border-border shadow-none"><CardContent className="p-6"><div className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /><h2 className="text-xl font-black text-foreground">Ask HAKI</h2></div><p className="mt-2 text-sm text-muted-foreground">Questions remain scoped to {displayName}; answers must be supported by available verified profile information.</p><div className="mt-5 flex gap-3"><Input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a question about this organization" /><Button onClick={() => toast({ title: "Question recorded", description: "The profile-specific assistant response is available when verified source content exists." })}>Ask HAKI</Button></div></CardContent></Card></div>}
      {/* Real feedback, live: "Support & feedback" was one tab doing two
          unrelated jobs -- getting help (a real support question) and
          leaving/reading feedback (social proof for the next visitor).
          Split into two cards with two different purposes, matching how a
          KCB or Safaricom customer actually arrives here: either "how do I
          reach a human" or "what are other people saying." */}
      {activeTab === "reviews" && <div className="py-6 space-y-4">
        <Card className="rounded-xl border-border shadow-none">
          <CardContent className="p-6">
            <h2 className="text-xl font-black text-foreground">Get support</h2>
            <p className="mt-1 text-sm text-muted-foreground">Real, verified channels for reaching {displayName} directly.</p>
            {(phone || profileData.contactEmail || website || socialWhatsapp || profileData.operatingHours) ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {phone && <a href={`tel:${phone}`} onClick={() => trackContactClick("phone")} className="flex items-center gap-3 rounded-lg border border-border p-4 hover:bg-muted"><Phone className="h-4 w-4 shrink-0" style={{ color: companyColor }} /><span><span className="block text-xs font-bold text-foreground">Call</span><span className="block text-[11px] text-muted-foreground">{phone}</span></span></a>}
                {profileData.contactEmail && <a href={`mailto:${profileData.contactEmail}`} className="flex items-center gap-3 rounded-lg border border-border p-4 hover:bg-muted"><Mail className="h-4 w-4 shrink-0" style={{ color: companyColor }} /><span><span className="block text-xs font-bold text-foreground">Email</span><span className="block text-[11px] text-muted-foreground">{profileData.contactEmail}</span></span></a>}
                {socialWhatsapp && <a href={`https://wa.me/${socialWhatsapp.replace(/^\+/, "")}`} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick("whatsapp")} className="flex items-center gap-3 rounded-lg border border-border p-4 hover:bg-muted"><MessageCircle className="h-4 w-4 shrink-0" style={{ color: companyColor }} /><span><span className="block text-xs font-bold text-foreground">WhatsApp</span><span className="block text-[11px] text-muted-foreground">{socialWhatsapp}</span></span></a>}
                {website && <a href={website} target="_blank" rel="noopener noreferrer" onClick={() => trackContactClick("website")} className="flex items-center gap-3 rounded-lg border border-border p-4 hover:bg-muted"><Globe2 className="h-4 w-4 shrink-0" style={{ color: companyColor }} /><span><span className="block text-xs font-bold text-foreground">Website</span><span className="block truncate text-[11px] text-muted-foreground">{website.replace(/^https?:\/\//, "")}</span></span></a>}
                {typeof profileData.operatingHours === "string" && profileData.operatingHours.trim() && <div className="flex items-center gap-3 rounded-lg border border-border p-4 sm:col-span-2"><Clock3 className="h-4 w-4 shrink-0" style={{ color: companyColor }} /><span><span className="block text-xs font-bold text-foreground">Hours</span><span className="block text-[11px] text-muted-foreground">{profileData.operatingHours}</span></span></div>}
              </div>
            ) : (
              <p className="mt-5 text-xs text-muted-foreground">No verified support channels are published for this organization yet.</p>
            )}
          </CardContent>
        </Card>
        <Card className="rounded-xl border-border shadow-none">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-foreground">Feedback &amp; reviews</h2>
                <p className="mt-1 text-sm text-muted-foreground">Real, moderated feedback submitted through HAKI.</p>
              </div>
              <Button onClick={() => setFeedbackOpen(true)}>Leave feedback</Button>
            </div>
            {Number(profileData.reviewCount) > 0 && (
              <div className="mt-4 flex items-center gap-2">
                <span className="flex items-center gap-1 text-lg font-black text-foreground"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{Number(profileData.rating).toFixed(1)}</span>
                <span className="text-xs text-muted-foreground">from {profileData.reviewCount} review{Number(profileData.reviewCount) === 1 ? "" : "s"}</span>
              </div>
            )}
            {reviews.length ? <div className="mt-5 space-y-3">{reviews.map((review: any) => <div key={review.id} className="rounded-lg border border-border p-4"><div className="flex items-center justify-between"><p className="text-sm font-bold text-foreground">{review.authorName || "Verified contributor"}</p>{typeof review.rating === "number" && <span className="flex items-center gap-1 text-xs font-bold text-amber-500"><Star className="h-3 w-3 fill-amber-400" />{review.rating}</span>}</div><p className="mt-1 text-xs leading-5 text-muted-foreground">{review.feedbackText || review.comment}</p></div>)}</div> : <div className="mt-5 rounded-lg border border-dashed border-border bg-muted p-5 text-sm text-muted-foreground">No verified feedback has been published for this organization yet.</div>}
          </CardContent>
        </Card>
        <Card className="rounded-xl border-border shadow-none">
          <CardContent className="p-6">
            <h2 className="text-xl font-black text-foreground">Evidence & sources</h2>
            <p className="mt-1 text-sm text-muted-foreground">Where the information on this profile was sourced from, and its verification status.</p>
            {provenance.length ? (
              <div className="mt-5 space-y-3">
                {provenance.map((item: any) => (
                  <div key={item.id} className="rounded-lg border border-border p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="outline" className="shrink-0 text-[10px] uppercase text-muted-foreground">{item.contentType}</Badge>
                        <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="truncate text-sm font-bold text-primary hover:underline flex items-center gap-1">
                          {item.sourceName}<ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </div>
                      <Badge className={item.verificationStatus === "verified" ? "shrink-0 bg-emerald-100 text-emerald-700" : item.verificationStatus === "disputed" ? "shrink-0 bg-rose-100 text-rose-700" : "shrink-0 bg-muted text-muted-foreground"}>
                        {item.verificationStatus === "verified" && <CheckCircle2 className="mr-1 h-3 w-3" />}
                        {item.verificationStatus}
                      </Badge>
                    </div>
                    {item.notes && <p className="mt-2 text-xs leading-5 text-muted-foreground">{item.notes}</p>}
                    {item.sourcePublishedAt && <p className="mt-1 text-[11px] text-muted-foreground">Published {new Date(item.sourcePublishedAt).toLocaleDateString()}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-lg border border-dashed border-border bg-muted p-5 text-sm text-muted-foreground">No cited sources have been added for this organization yet.</div>
            )}
          </CardContent>
        </Card>
      </div>}
      {activeTab === "trust" && <div className="py-6 space-y-4">
        {/* Real feedback, live: for a regulated business (a bank, a
            telco) or an institution (a university), this is often the
            single most decision-relevant tab on the whole page -- it
            deserved more weight than an equal-sized tab among six. The
            government-registry cross-reference was previously only shown
            as a small header badge, easy to miss; restated here, at full
            size, where a visitor specifically looking for verification
            will actually look. */}
        {profileData.governmentRecord && (
          <Card className="rounded-xl border-emerald-200 bg-emerald-50 shadow-none">
            <CardContent className="flex items-center gap-3 p-5">
              <ShieldCheck className="h-6 w-6 shrink-0 text-emerald-700" />
              <div>
                <p className="text-sm font-black text-emerald-900">Also verified in HAKI's government &amp; regulatory registry</p>
                <p className="mt-0.5 text-xs text-emerald-700">{profileData.governmentRecord.verificationStatus === "verified" ? "Cross-checked against official government records." : "On file in the registry; cross-check still in progress."}</p>
              </div>
            </CardContent>
          </Card>
        )}
        {profile?.organizationId ? (
          <OrganisationTrustProfile organizationId={profile.organizationId} entityName={displayName} slug={slug} />
        ) : (
          <Card className="rounded-xl border-border shadow-none"><CardContent className="p-6 text-center text-sm text-muted-foreground">
            This organization isn't yet linked to a canonical identity, so a trust assessment can't be resolved.
          </CardContent></Card>
        )}
      </div>}
    </>
  );

  return (
    <>
      <div className="min-h-screen bg-background text-foreground">
        {/* Universal organization top strip -- one template rendered per
            organization via profileData (name/logo/brand color), used for
            every /directory/:slug page. Nothing below this header changes:
            organization card, breadcrumbs, tabs, and every existing route/
            API this page already called stay exactly as they were. */}
        <header
          className="sticky top-0 z-50 h-20 border-b border-[#142b4e] text-white"
          style={{ background: `linear-gradient(90deg, #091b35 0%, #091b35 20%, ${companyColor} 38%, color-mix(in srgb, ${companyColor} 55%, #091b35) 64%, #091b35 84%, #091b35 100%)` }}
        >
          <div className="mx-auto flex h-full max-w-[1980px] items-center gap-5 px-6">
            {/* Left — organization identity, real per-org data */}
            <Link href="/" className="flex shrink-0 items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-white" style={{ boxShadow: `0 0 0 2px ${companyColor}` }}>
                {profileData.logoUrl && !logoFailed ? <img src={profileData.logoUrl} alt={`${displayName} logo`} className="h-full w-full object-contain p-1" onError={() => setLogoFailed(true)} /> : <Building2 className="h-5 w-5" style={{ color: companyColor }} />}
              </span>
              <span className="hidden sm:block leading-tight">
                <span className="block text-[11px] font-medium text-slate-300">Welcome to</span>
                <span className="block max-w-[260px] break-words text-base font-black tracking-tight">{displayName}</span>
              </span>
            </Link>

            {/* Middle — the organization's advert clip when one exists (a
                short looping video, "stadium perimeter board" style),
                otherwise the real business communication ribbon as a
                fallback. Seamlessly part of the header's own background (no
                card, no border, no divider lines, no carousel controls).
                This is the organization's own paid ad space -- it's meant
                to be filled edge-to-edge with real video, not left with
                dead or blurred bars on the sides, so object-cover (crop to
                fill) is deliberate here. This flex-1 box already widens on
                its own (no code change needed) for a logged-out visitor,
                since View Analytics -- the thing it's leaving room for --
                simply isn't rendered then. */}
            <div className="mx-auto hidden min-w-0 flex-1 md:flex h-full items-center justify-center px-1 py-2">
              {headerAdClipUrl ? (
                <HlsVideo
                  key={headerAdClipUrl}
                  src={headerAdClipUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full rounded-md object-cover"
                  aria-label={`${displayName} advert`}
                />
              ) : stripItems.length > 0 ? (
                <div className="flex h-full items-center gap-7 overflow-x-auto">
                  {stripItems.map((item) => (
                    <button key={item.key} onClick={item.onClick} className="flex shrink-0 items-center gap-2 text-left hover:opacity-80 transition-opacity">
                      <Megaphone className="h-4 w-4 shrink-0 opacity-90" />
                      <span className="min-w-0">
                        <span className="block max-w-[170px] truncate text-xs font-black">{item.title}</span>
                        <span className="block text-[10px] font-medium opacity-80">{item.subtitle}</span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs font-medium text-slate-300">No verified announcements, media, or services are published for {displayName} yet.</p>
              )}
            </div>

            {/* Right — utility actions, exact order View Analytics → Ask HAKI → Notifications → Sign in → Search.
                Only View Analytics and Sign in keep visible wording; Ask HAKI
                and Notifications are icon-only with a hover tooltip; Search
                is icon-only and never occupies permanent header width. */}
            <div className="ml-auto flex items-center gap-5 text-sm font-semibold">
              {isAuthenticated && (
                <Link href={viewAnalyticsHref} className="flex items-center gap-2 hover:text-white">
                  <LineChart className="h-5 w-5" style={{ color: companyColor }} />
                  <span className="hidden lg:inline">View Analytics</span>
                </Link>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button onClick={() => setActiveTab("ask-haki")} aria-label="Ask HAKI" className="flex items-center hover:text-white">
                    <MessageSquare className="h-5 w-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Ask HAKI</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link href="/notices" aria-label="Notifications" className="flex items-center hover:text-white">
                    <Bell className="h-5 w-5" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="bottom">Notifications</TooltipContent>
              </Tooltip>
              <button onClick={() => isAuthenticated ? navigate("/profile") : navigate(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`)} className="flex items-center gap-2 hover:text-white">
                {isAuthenticated ? (
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-amber-500 text-[10px] font-black text-white">{userInitials}</span>
                ) : (
                  <UserRound className="h-5 w-5" />
                )}
                <span className="hidden lg:inline">{isAuthenticated ? "Profile" : "Sign in"}</span>
                <ChevronDown className="h-4 w-4" />
              </button>
              <GlobalSearchTrigger iconOnly className="!bg-white/10 !border-white/20 !text-slate-200 hover:!bg-white/20" />
              <Tooltip>
                <TooltipTrigger asChild>
                  <button onClick={() => setEmergencyOpen(true)} aria-label="Emergency contacts" className="flex items-center text-red-300 hover:text-red-200">
                    <AlertTriangle className="h-5 w-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Emergency contacts</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </header>
        {/* NAV-A canonical navigation contract (pre-existing, tested by
            server/navigation.navA.test.ts): every page links to the
            generic citizen workspace hub and news feed. This is unrelated
            to organization-owner intelligence and is preserved as-is. */}
        <nav aria-label="Canonical organization profile destinations" className="sr-only">
          <Link href="/workspace">Workspace</Link>
          {canonicalProfileEntryPoints.map((entryPoint) => <Link key={entryPoint.href} href={entryPoint.href}>{entryPoint.label}</Link>)}
        </nav>
        {/* xl:ml-8 previously paired with w-full, adding a 32px margin on
            top of 100% width instead of inside it -- pushed every business
            profile page's content 32px past the right edge of the viewport
            at xl+ widths, forcing an unwanted horizontal scrollbar (measured
            live: document.documentElement.scrollWidth - clientWidth === 32).
            xl:pl-8/xl:pr-0 keeps the same visual left gutter but stays
            inside the box (border-box), so it can never overflow. */}
        <main className="mx-auto w-full max-w-[1980px] px-6 py-7 xl:mx-0 xl:pl-8 xl:pr-0">
          {/* Universal Organization Profile navigation: restores
              Home → Organization Intelligence → Ecosystem → Subcategory →
              Organization, derived from this organization's own canonical
              classification (not carried referrer state), reusing the
              existing buildEcosystemBreadcrumbs() and the same inline
              rendering pattern already used on the directory search page. */}
          <div className="flex flex-col gap-2 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 overflow-x-auto text-xs font-semibold text-muted-foreground">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
                  {crumb.href ? (
                    <Link href={crumb.href} className="shrink-0 transition-colors hover:text-foreground">{crumb.label}</Link>
                  ) : (
                    <span className="shrink-0 font-extrabold text-foreground">{crumb.label}</span>
                  )}
                </React.Fragment>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <ContextualBackButton
                fallbackHref={resolvedEcosystem ? `/directory/search?ecosystem=${resolvedEcosystem.key}` : "/directory"}
                label="Back to directory"
                className="!min-h-0 !px-0"
              />
              {ownsThisProfile && (
                <Link href="/business/intelligence">
                  <Button variant="outline" size="sm" className="h-8 gap-1.5 rounded-md border-primary/30 text-xs font-bold text-primary">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    View Organization Intelligence
                  </Button>
                </Link>
              )}
              {ownsThisProfile ? (
                <>
                  {/* Reach badges: two distinct, differently-colored signals so
                      an owner doesn't confuse "how many people we pushed to"
                      (bounded, deliberate -- members + followers) with "how
                      many looked at us on the public board" (open-ended,
                      pull-based). Aggregated across the profile's recent
                      announcements -- real counts, never fabricated. */}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge className="h-8 gap-1.5 rounded-md bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/40 px-2.5 font-bold">
                        <Send className="h-3.5 w-3.5" />
                        {announcements.reduce((sum: number, a: any) => sum + (a.deliveryCount || 0), 0)} delivered
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>Members, and citizens who follow this organization, notified directly.</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge className="h-8 gap-1.5 rounded-md bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40 px-2.5 font-bold">
                        <Eye className="h-3.5 w-3.5" />
                        {announcements.reduce((sum: number, a: any) => sum + (a.viewsCount || 0), 0)} board views
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>Views from the public organization announcement board.</TooltipContent>
                  </Tooltip>
                  <Button variant="outline" size="sm" className="h-8 gap-1.5 rounded-md border-emerald-200 text-xs font-bold text-emerald-700" onClick={() => setAnnounceOpen(true)}>
                    <Bell className="h-3.5 w-3.5" />
                    Publish Announcement
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant={isFollowing ? "secondary" : "outline"}
                  className="h-8 gap-1.5 rounded-md text-xs font-bold"
                  disabled={followMutation.isPending || unfollowMutation.isPending}
                  onClick={toggleFollow}
                >
                  {isFollowing ? <UserCheck className="h-3.5 w-3.5 text-emerald-600" /> : <UserPlus className="h-3.5 w-3.5" />}
                  {isFollowing ? "Following" : "Follow"}
                  {followerCount > 0 && <span className="text-muted-foreground font-normal">· {followerCount}</span>}
                </Button>
              )}
            </div>
          </div>
          {secondaryEcosystems.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pb-4 text-xs">
              <span className="font-bold uppercase tracking-wide text-muted-foreground">Also operates in</span>
              {secondaryEcosystems.map((eco) => (
                <Link
                  key={eco.key}
                  href={`/directory/search?ecosystem=${eco.key}`}
                  className="rounded-full border border-border bg-card px-2.5 py-1 font-semibold text-foreground transition-colors hover:border-border hover:bg-muted"
                >
                  {eco.name}
                </Link>
              ))}
            </div>
          )}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_560px]">
            {organizationCard}
            {communicationCard}
          </div>
          <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_270px]">
            <div className="min-w-0">
              {lowerNavigation}
            </div>
            <aside className="space-y-6 xl:mt-[91px] xl:self-start">
              <Card className="rounded-xl border-border shadow-sm"><CardContent className="p-4"><h2 className="text-base font-black text-foreground">Source & context</h2><div className="mt-3 divide-y divide-border">{identityRows.map((row) => <div key={row.label} className="py-3"><div className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div className="min-w-0"><p className="text-xs font-bold text-foreground">{row.label}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{row.value}</p></div></div></div>)}<button onClick={() => { if (isAuthenticated) { setClaimOpen(true); } else { window.location.href = getLoginUrl(); } }} className="flex w-full items-start gap-2 py-3 text-left"><FileText className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span><span className="block text-xs font-bold text-foreground">Claim profile</span><span className="block text-[10px] leading-4 text-muted-foreground">View claims about this organization</span></span><ChevronRight className="ml-auto mt-1 h-4 w-4 text-muted-foreground" /></button></div></CardContent></Card>
              <Card className="rounded-xl border-border shadow-sm"><CardContent className="p-4"><h2 className="text-sm font-black text-foreground">Share this profile</h2><div className="mt-3 grid grid-cols-5 gap-1.5"><a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`} target="_blank" rel="noopener noreferrer" className="grid h-10 place-items-center rounded-md bg-blue-50 text-[10px] font-bold text-blue-700">FB</a><a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`} target="_blank" rel="noopener noreferrer" className="grid h-10 place-items-center rounded-md bg-blue-50 text-[10px] font-bold text-blue-800">in</a><a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(typeof window !== "undefined" ? window.location.href : "")}`} target="_blank" rel="noopener noreferrer" className="grid h-10 place-items-center rounded-md bg-muted text-[10px] font-bold text-foreground">X</a><a href={`https://wa.me/?text=${encodeURIComponent(`${displayName}: ${typeof window !== "undefined" ? window.location.href : ""}`)}`} target="_blank" rel="noopener noreferrer" className="grid h-10 place-items-center rounded-md bg-emerald-50 text-[10px] font-bold text-emerald-700">WA</a><button onClick={copyProfileLink} className="grid h-10 place-items-center rounded-md bg-muted text-foreground"><Copy className="h-3.5 w-3.5" /></button></div></CardContent></Card>
            </aside>
          </div>
        </main>
      </div>
      <Dialog open={claimOpen} onOpenChange={setClaimOpen}><DialogContent className="rounded-2xl"><DialogHeader><DialogTitle>Claim {displayName}</DialogTitle><DialogDescription>Provide official representation details to request management access for this organization profile.</DialogDescription></DialogHeader><form onSubmit={(event) => { event.preventDefault(); if (profileData.id) claimMutation.mutate({ businessProfileId: profileData.id, claimDescription: claimDetails }); }} className="space-y-4"><Textarea value={claimDetails} onChange={(event) => setClaimDetails(event.target.value)} required placeholder="Designation, work email, and organization document reference" /><Button type="submit" disabled={!profileData.id || claimMutation.isPending} className="w-full">{claimMutation.isPending ? "Submitting…" : "Submit verification request"}</Button></form></DialogContent></Dialog>
      <Dialog open={announceOpen} onOpenChange={setAnnounceOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Publish an announcement for {displayName}</DialogTitle>
            <DialogDescription>
              Members and followers are notified directly. Everyone else finds it on the public announcement board — ranked for people in your county first.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!profileData.id) return;
              announceMutation.mutate({
                businessProfileId: profileData.id,
                title: announceTitle,
                summary: announceSummary,
                content: announceContent,
                priority: announcePriority,
                expiresAt: announceExpiresAt || undefined,
                imageUrl: announceImageUrl.trim() || undefined,
                videoUrl: announceVideoUrl.trim() || undefined,
              });
            }}
            className="space-y-3"
          >
            <Input value={announceTitle} onChange={(event) => setAnnounceTitle(event.target.value)} required maxLength={255} placeholder="Announcement title" />
            <Textarea value={announceSummary} onChange={(event) => setAnnounceSummary(event.target.value)} required placeholder="Short summary shown in the notification" />
            <Textarea value={announceContent} onChange={(event) => setAnnounceContent(event.target.value)} required placeholder="Full announcement content" className="min-h-28" />
            <Input type="url" value={announceImageUrl} onChange={(event) => setAnnounceImageUrl(event.target.value)} placeholder="Image URL (optional)" />
            <div className="space-y-1">
              <Input type="url" value={announceVideoUrl} onChange={(event) => setAnnounceVideoUrl(event.target.value)} placeholder="Short video clip URL (optional)" />
              <p className="text-[10px] text-muted-foreground">A link to a short hosted clip (e.g. MP4, YouTube) — shown inline as a small preview alongside this announcement.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Priority</label>
                <Select value={announcePriority} onValueChange={(val) => setAnnouncePriority(val as typeof announcePriority)}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-muted-foreground">Valid until (optional)</label>
                <Input type="date" value={announceExpiresAt} onChange={(event) => setAnnounceExpiresAt(event.target.value)} className="h-9 text-xs" min={new Date().toISOString().slice(0, 10)} />
                <p className="text-[10px] text-muted-foreground">Defaults to 21 days — set this for a dated event or offer.</p>
              </div>
            </div>
            <Button type="submit" disabled={!profileData.id || announceMutation.isPending} className="w-full bg-emerald-700 hover:bg-emerald-800">
              {announceMutation.isPending ? "Publishing…" : "Publish announcement"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <StructuredFeedbackModal open={feedbackOpen} onOpenChange={setFeedbackOpen} businessProfileId={profileData.id ?? 0} businessName={displayName} />
      <SendEnquiryModal open={enquiryOpen} onOpenChange={setEnquiryOpen} businessProfileId={profileData.id ?? 0} businessName={displayName} />
      <EmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </>
  );
}
