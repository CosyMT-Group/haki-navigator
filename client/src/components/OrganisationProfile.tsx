/**
 * OrganisationProfile — Data-driven organisation profile card.
 * Renders any CKM organisation with its locations, contacts, and services.
 * No hardcoded institution logic.
 */
import { useState } from "react";
import {
  Building2, MapPin, Phone, Globe, Mail, MessageSquare,
  Clock, CheckCircle, AlertCircle, ExternalLink, ChevronRight,
  ShieldCheck, Users, Wifi, WifiOff, ClipboardList, Banknote,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import type { CKMOrganisationRow, CKMLocationRow, CKMContactRow } from "../../../drizzle/schema";
import { JourneyFrictionAlert } from "./citizen/JourneyFrictionAlert";
import { CitizenChoiceMatrix } from "./citizen/CitizenChoiceMatrix";
import { OrganisationTrustProfile } from "./OrganisationTrustProfile";
import { buildDirectionLinks } from "@/lib/directions";

// ─── Contact Icon Map ─────────────────────────────────────────────────────────
const CONTACT_ICONS: Record<string, React.ElementType> = {
  phone: Phone,
  whatsapp: MessageSquare,
  sms: MessageSquare,
  email: Mail,
  website: Globe,
  social: Globe,
};

const CONTACT_LABELS: Record<string, string> = {
  phone: "Phone",
  whatsapp: "WhatsApp",
  sms: "SMS",
  email: "Email",
  website: "Website",
  social: "Social",
};

// ─── Opening Hours ────────────────────────────────────────────────────────────
const DAY_ABBR: Record<string, string> = {
  monday: "Mon", tuesday: "Tue", wednesday: "Wed", thursday: "Thu",
  friday: "Fri", saturday: "Sat", sunday: "Sun",
};

/** Collapses consecutive days sharing the same hours into one range (e.g.
 * "Mon–Fri 8:00–17:00") instead of printing all seven days every time --
 * the single biggest source of wasted vertical space in a location panel.
 * Some records store Monday-Friday as one "weekdays" shorthand key rather
 * than five individual day keys -- expand that first so it isn't silently
 * dropped (it doesn't match any of the seven per-day keys below). */
function OpeningHours({ hours }: { hours: Record<string, string> }) {
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const expanded: Record<string, string> = { ...hours };
  if (hours.weekdays) {
    for (const d of ["monday", "tuesday", "wednesday", "thursday", "friday"]) {
      if (!expanded[d]) expanded[d] = hours.weekdays;
    }
  }
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();

  const ranges: { label: string; value: string; includesToday: boolean }[] = [];
  let i = 0;
  while (i < days.length) {
    const value = expanded[days[i]];
    if (!value) { i++; continue; }
    let j = i;
    while (j + 1 < days.length && expanded[days[j + 1]] === value) j++;
    const includesToday = days.slice(i, j + 1).includes(today);
    const label = j > i ? `${DAY_ABBR[days[i]]}–${DAY_ABBR[days[j]]}` : DAY_ABBR[days[i]];
    ranges.push({ label, value, includesToday });
    i = j + 1;
  }

  return (
    <div className="space-y-0.5">
      {ranges.map((r) => (
        <div key={r.label} className={`flex justify-between text-xs ${r.includesToday ? "font-semibold text-blue-700" : "text-gray-600"}`}>
          <span>{r.label}</span>
          <span>{r.value}</span>
        </div>
      ))}
      {hours.notes && (
        <p className="text-xs text-gray-400 mt-1 italic">{hours.notes}</p>
      )}
    </div>
  );
}

// ─── Accessibility Chips ──────────────────────────────────────────────────────
function AccessibilityChips({ acc }: { acc: Record<string, boolean | string> }) {
  const features = [
    { key: "wheelchairAccess", label: "Wheelchair" },
    { key: "signLanguage", label: "Sign Language" },
    { key: "ramp", label: "Ramp" },
    { key: "parking", label: "Parking" },
    { key: "braille", label: "Braille" },
  ];
  return (
    <div className="flex flex-wrap gap-1.5">
      {features.map(f => (
        <span
          key={f.key}
          className={`text-xs px-2 py-0.5 rounded-full border ${acc[f.key] ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-50 text-gray-400 border-gray-200 line-through"}`}
        >
          {f.label}
        </span>
      ))}
    </div>
  );
}

// ─── Location Card ────────────────────────────────────────────────────────────
export function LocationCard({
  loc,
  showDirections = true,
}: {
  loc: CKMLocationRow;
  /** Suppresses the routing/offline-directions block -- for callers (e.g.
   * ServiceDetail.tsx's Office panel) that render a dedicated Directions
   * panel elsewhere and would otherwise show the same routing buttons
   * twice, once per panel. */
  showDirections?: boolean;
}) {
  const hours = loc.openingHoursJson as Record<string, string> | null;
  const acc = loc.accessibilityJson as Record<string, boolean | string> | null;
  const insights = loc.operationalInsightsJson as Record<string, string | number> | null;
  const [showOffline, setShowOffline] = useState(false);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2 pt-3 px-3">
        <div className="flex items-start gap-2.5">
          <div className="p-1.5 bg-green-100 rounded-lg flex-shrink-0">
            <MapPin className="w-3.5 h-3.5 text-green-700" />
          </div>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-sm">{loc.name}</CardTitle>
            <p className="text-xs text-gray-500 mt-0.5">
              {[loc.addressStreet, loc.addressCity, loc.addressCounty].filter(Boolean).join(", ")}
            </p>
          </div>
          {loc.isEmergencyAccessible && (
            <Badge variant="outline" className="text-xs text-red-600 border-red-200 flex-shrink-0">
              Emergency
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0 px-3 pb-3 space-y-2">
        {insights && (insights.bestTimeToVisit || insights.averageWaitMinutes) && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5 flex flex-wrap gap-x-3 text-xs text-blue-800">
            {insights.bestTimeToVisit && <span><span className="font-semibold">Best time:</span> {insights.bestTimeToVisit as string}</span>}
            {insights.averageWaitMinutes && <span><span className="font-semibold">Avg wait:</span> {insights.averageWaitMinutes} min</span>}
          </div>
        )}
        {hours && <OpeningHours hours={hours} />}
        {acc && <AccessibilityChips acc={acc} />}
        {/* Real, multi-mode directions -- built from this location's own
            lat/lng, never a single generic "Directions" link pretending to
            cover every way a citizen might actually travel there. */}
        {showDirections && (
        <div className="flex gap-1.5 flex-wrap">
          {buildDirectionLinks({
            lat: loc.lat,
            lng: loc.lng,
            googleMapsUrl: loc.googleMapsUrl,
            name: loc.name,
            address: [loc.addressStreet, loc.addressCity, loc.addressCounty].filter(Boolean).join(", "),
          }).map((link) => (
            <Button key={link.mode} size="sm" variant="outline" asChild className="flex-1 min-w-[72px]">
              <a href={link.href} target="_blank" rel="noopener noreferrer">
                <MapPin className="w-3 h-3 mr-1" />
                {link.label}
              </a>
            </Button>
          ))}
          {loc.offlineDirections && (
            <Button
              size="sm"
              variant="outline"
              className="flex-1 min-w-[72px]"
              onClick={() => setShowOffline((v) => !v)}
              aria-expanded={showOffline}
            >
              <WifiOff className="w-3 h-3 mr-1" />
              {showOffline ? "Hide" : "Offline"}
            </Button>
          )}
        </div>
        )}
        {showOffline && loc.offlineDirections && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5">
            <p className="text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1">
              <WifiOff className="w-3 h-3" /> Directions without data
            </p>
            <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-line">{loc.offlineDirections}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Contact Row ──────────────────────────────────────────────────────────────
export function ContactRow({ contact }: { contact: CKMContactRow }) {
  const Icon = CONTACT_ICONS[contact.contactType] ?? Phone;
  const label = CONTACT_LABELS[contact.contactType] ?? contact.contactType;

  function handleContact() {
    if (contact.contactType === "phone" || contact.contactType === "whatsapp" || contact.contactType === "sms") {
      window.open(`tel:${contact.value}`);
    } else if (contact.contactType === "email") {
      window.open(`mailto:${contact.value}`);
    } else {
      window.open(contact.value, "_blank");
    }
  }

  return (
    <button
      onClick={handleContact}
      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg border bg-white hover:bg-gray-50 transition-colors text-left"
    >
      <div className={`p-1.5 rounded-lg flex-shrink-0 ${contact.isEmergency ? "bg-red-100" : "bg-teal-100"}`}>
        <Icon className={`w-3.5 h-3.5 ${contact.isEmergency ? "text-red-700" : "text-teal-700"}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{contact.label ?? contact.value}</p>
        <p className="text-xs text-gray-500">{label}{contact.isTollFree ? " · Toll-free" : ""}</p>
        {contact.operatingHours && (
          <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
            <Clock className="w-3 h-3" />
            {contact.operatingHours}
          </p>
        )}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        {contact.responseStatus === "live" && <CheckCircle className="w-3 h-3 text-green-500" />}
        {contact.responseStatus === "delayed" && <Clock className="w-3 h-3 text-yellow-500" />}
        {contact.responseStatus === "unavailable" && <AlertCircle className="w-3 h-3 text-red-500" />}
        <ChevronRight className="w-3 h-3 text-gray-400" />
      </div>
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export interface OrganisationProfileProps {
  org: CKMOrganisationRow & {
    locations: CKMLocationRow[];
    contacts: CKMContactRow[];
  };
  /** Lets a caller (e.g. a redirect from the old standalone /trust/organisations/:slug
   * route, or the Government Services hub linking straight to an
   * institution's real service list) open the profile with a specific tab
   * already selected. */
  initialTab?: "contacts" | "locations" | "trust" | "services";
}

export function OrganisationProfile({ org, initialTab = "contacts" }: OrganisationProfileProps) {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<"contacts" | "locations" | "trust" | "services">(initialTab);
  // Government Services A-Z orchestration fix: this profile previously had
  // no way to see WHICH real services this institution actually offers --
  // only its contacts/locations/trust score. Sourced live, never a
  // hardcoded per-institution service list.
  const { data: services } = trpc.ckm.listServices.useQuery(
    { organisationId: (org as any).id, limit: 100 },
    { enabled: !!(org as any).id }
  );
  const ORG_TYPE_LABELS: Record<string, string> = {
    government: "Government",
    private: "Private",
    ngo: "NGO",
    healthcare: "Healthcare",
    judicial: "Judicial",
    educational: "Educational",
    financial: "Financial",
    utility: "Utility",
    police: "Police",
    huduma: "Huduma Centre",
    professional: "Professional Body",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        {org.logoUrl ? (
          <img src={org.logoUrl} alt={org.name} className="w-14 h-14 rounded-xl object-contain border bg-white p-1 flex-shrink-0" />
        ) : (
          <div className="w-14 h-14 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
            <Building2 className="w-7 h-7 text-indigo-700" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <Badge variant="outline" className="text-xs">
              {ORG_TYPE_LABELS[org.orgType] ?? org.orgType}
            </Badge>
            {org.acronym && (
              <Badge variant="secondary" className="text-xs">{org.acronym}</Badge>
            )}
            {org.verificationStatus === "verified" && (
              <span className="inline-flex items-center gap-1 text-xs text-green-600">
                <ShieldCheck className="w-3 h-3" /> Verified
              </span>
            )}
          </div>
          <h2 className="text-lg font-bold text-gray-900 leading-snug">{org.name}</h2>
          {org.status !== "active" && (
            <Badge variant="destructive" className="text-xs mt-1">{org.status}</Badge>
          )}
        </div>
      </div>

      {/* Description */}
      {org.description && (
        <p className="text-sm text-gray-700 leading-relaxed">{org.description}</p>
      )}

      {/* Quick Actions -- fixed: this used to always navigate to open-ended
          chat regardless of which real service the citizen actually
          wanted. Now jumps to this institution's own real Services tab
          (added alongside this fix), where every real service on record
          leads to its own full A-Z journey page. */}
      <div className="flex gap-2 flex-wrap">
        {services && services.length > 0 && (
          <Button size="sm" onClick={() => setActiveTab("services")} className="flex-1">
            View Real Services ({services.length})
            <ChevronRight className="w-3 h-3 ml-1" />
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          onClick={() => setActiveTab("trust")}
          className="flex-shrink-0"
        >
          <ShieldCheck className="w-3 h-3 mr-1 text-blue-600" />
          Trust Profile
        </Button>
        {org.website && (
          <Button size="sm" variant="outline" asChild>
            <a href={org.website} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-3 h-3 mr-1" />
              Website
            </a>
          </Button>
        )}
      </div>

      {/* Pillar D: Predictive & Friction Intelligence Alert */}
      <JourneyFrictionAlert serviceSlug={org.slug} />

      {/* Pillar C: Decision Support Comparison Matrix */}
      <CitizenChoiceMatrix category={org.orgType.toUpperCase()} />

      {/* CIPE Civic Intelligence & Active Consultations Card */}
      <Card className="border-teal-200 bg-teal-50/50">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-teal-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-700" />
              Active Public Consultations & Civic Engine (CIPE)
            </CardTitle>
            <Badge className="bg-teal-700 text-white text-[10px]">CIPE Verified</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-teal-800">
            {org.name} publishes official consultations, surveys, and policy feedback mechanisms on HAKI Navigator pursuant to constitutional public participation requirements.
          </p>
          <div className="flex gap-2 flex-wrap pt-1">
            <Button size="sm" variant="default" className="bg-teal-700 hover:bg-teal-800 text-white" onClick={() => navigate(`/cipe?search=${encodeURIComponent(org.name)}`)}>
              <Users className="w-3.5 h-3.5 mr-1" />
              View {org.name} Consultations
            </Button>
            <Button size="sm" variant="outline" className="border-teal-300 text-teal-800 hover:bg-teal-100" onClick={() => navigate(`/cipe`)}>
              Open CIPE Hub
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabs: Services / Contacts / Locations / Trust */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
        <TabsList className="w-full">
          <TabsTrigger value="services" className="flex-1">
            <ClipboardList className="w-3.5 h-3.5 mr-1" />
            Services ({services?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="contacts" className="flex-1">
            <Phone className="w-3.5 h-3.5 mr-1" />
            Contacts ({org.contacts.length})
          </TabsTrigger>
          <TabsTrigger value="locations" className="flex-1">
            <MapPin className="w-3.5 h-3.5 mr-1" />
            Offices ({org.locations.length})
          </TabsTrigger>
          <TabsTrigger value="trust" className="flex-1">
            <ShieldCheck className="w-3.5 h-3.5 mr-1" />
            Trust
          </TabsTrigger>
        </TabsList>

        <TabsContent value="services" className="mt-4 space-y-2">
          {!services || services.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No services listed for {org.name} yet.</p>
          ) : (
            services.map((s: any) => (
              <Link key={s.id} href={`/knowledge/services/${s.slug}`}>
                <button className="w-full flex items-center gap-3 p-3 rounded-lg border bg-white hover:bg-gray-50 transition-colors text-left">
                  <div className="p-2 bg-indigo-100 rounded-lg flex-shrink-0">
                    <ClipboardList className="w-4 h-4 text-indigo-700" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{s.name}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                      {Number(s.baseFeeAmount) > 0 && (
                        <span className="flex items-center gap-0.5"><Banknote className="w-3 h-3" /> KES {Number(s.baseFeeAmount).toLocaleString()}</span>
                      )}
                      {s.estProcessingDays != null && <span>~{s.estProcessingDays} day{s.estProcessingDays === 1 ? "" : "s"}</span>}
                      {s.isFullyDigital && <span className="text-blue-600">Fully online</span>}
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                </button>
              </Link>
            ))
          )}
        </TabsContent>

        <TabsContent value="contacts" className="mt-4 space-y-2">
          {org.contacts.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No contacts listed yet.</p>
          ) : (
            org.contacts.map((c: CKMContactRow) => <ContactRow key={c.id} contact={c} />)
          )}
        </TabsContent>

        <TabsContent value="locations" className="mt-4 space-y-4">
          {org.locations.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No office locations listed yet.</p>
          ) : (
            org.locations.map((l: CKMLocationRow) => <LocationCard key={l.id} loc={l} />)
          )}
        </TabsContent>

        <TabsContent value="trust" className="mt-4">
          {org.organizationId ? (
            <OrganisationTrustProfile organizationId={org.organizationId} entityName={org.name} slug={org.slug} />
          ) : (
            <p className="text-sm text-gray-400 text-center py-6">
              This organisation isn't yet linked to a canonical identity, so a trust assessment can't be resolved.
            </p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
