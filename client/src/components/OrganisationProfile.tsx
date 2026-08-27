/**
 * OrganisationProfile — Data-driven organisation profile card.
 * Renders any CKM organisation with its locations, contacts, and services.
 * No hardcoded institution logic.
 */
import { useState } from "react";
import {
  Building2, MapPin, Phone, Globe, Mail, MessageSquare,
  Clock, CheckCircle, AlertCircle, ExternalLink, ChevronRight,
  ShieldCheck, Users, Wifi, WifiOff,
} from "lucide-react";
import { useLocation } from "wouter";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import type { CKMOrganisationRow, CKMLocationRow, CKMContactRow } from "../../../drizzle/schema";
import { JourneyFrictionAlert } from "./citizen/JourneyFrictionAlert";
import { CitizenChoiceMatrix } from "./citizen/CitizenChoiceMatrix";
import { OrganisationTrustProfile } from "./OrganisationTrustProfile";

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
function OpeningHours({ hours }: { hours: Record<string, string> }) {
  const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();

  return (
    <div className="space-y-1">
      {days.map(day => {
        const value = hours[day];
        if (!value) return null;
        const isToday = day === today;
        return (
          <div key={day} className={`flex justify-between text-xs ${isToday ? "font-semibold text-blue-700" : "text-gray-600"}`}>
            <span className="capitalize">{day}</span>
            <span>{value}</span>
          </div>
        );
      })}
      {hours.notes && (
        <p className="text-xs text-gray-400 mt-2 italic">{hours.notes}</p>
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
function LocationCard({ loc }: { loc: CKMLocationRow }) {
  const hours = loc.openingHoursJson as Record<string, string> | null;
  const acc = loc.accessibilityJson as Record<string, boolean | string> | null;
  const insights = loc.operationalInsightsJson as Record<string, string | number> | null;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-green-100 rounded-lg flex-shrink-0">
            <MapPin className="w-4 h-4 text-green-700" />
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
      <CardContent className="pt-0 space-y-3">
        {insights && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            {insights.bestTimeToVisit && (
              <p className="text-xs text-blue-800">
                <span className="font-semibold">Best time:</span> {insights.bestTimeToVisit as string}
              </p>
            )}
            {insights.averageWaitMinutes && (
              <p className="text-xs text-blue-800 mt-1">
                <span className="font-semibold">Avg wait:</span> {insights.averageWaitMinutes} min
              </p>
            )}
          </div>
        )}
        {hours && <OpeningHours hours={hours} />}
        {acc && <AccessibilityChips acc={acc} />}
        <div className="flex gap-2">
          {loc.googleMapsUrl && (
            <Button size="sm" variant="outline" asChild className="flex-1">
              <a href={loc.googleMapsUrl} target="_blank" rel="noopener noreferrer">
                <MapPin className="w-3 h-3 mr-1" />
                Directions
              </a>
            </Button>
          )}
          {loc.offlineDirections && (
            <Button size="sm" variant="outline" className="flex-1">
              <WifiOff className="w-3 h-3 mr-1" />
              Offline Map
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Contact Row ──────────────────────────────────────────────────────────────
function ContactRow({ contact }: { contact: CKMContactRow }) {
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
      className="w-full flex items-center gap-3 p-3 rounded-lg border bg-white hover:bg-gray-50 transition-colors text-left"
    >
      <div className={`p-2 rounded-lg flex-shrink-0 ${contact.isEmergency ? "bg-red-100" : "bg-teal-100"}`}>
        <Icon className={`w-4 h-4 ${contact.isEmergency ? "text-red-700" : "text-teal-700"}`} />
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
  onStartWorkflow?: (orgSlug: string) => void;
  /** Lets a caller (e.g. a redirect from the old standalone /trust/organisations/:slug
   * route) open the profile with the Trust tab already selected. */
  initialTab?: "contacts" | "locations" | "trust";
}

export function OrganisationProfile({ org, onStartWorkflow, initialTab = "contacts" }: OrganisationProfileProps) {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<"contacts" | "locations" | "trust">(initialTab);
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

      {/* Quick Actions */}
      <div className="flex gap-2 flex-wrap">
        {onStartWorkflow && (
          <Button size="sm" onClick={() => onStartWorkflow(org.slug)} className="flex-1">
            Start a Process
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

      {/* Tabs: Contacts / Locations / Trust */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
        <TabsList className="w-full">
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
