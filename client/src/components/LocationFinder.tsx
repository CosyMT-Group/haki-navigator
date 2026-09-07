/**
 * LocationFinder — Data-driven nearby office and service location discovery.
 * All location data comes from the CKM API.
 * Supports online (Google Maps) and offline (text directions) navigation.
 */
import { useState } from "react";
import {
  MapPin, Navigation, Clock, Wifi, WifiOff, Phone,
  ExternalLink, Search, Filter, CheckCircle, AlertCircle,
  Building2, ChevronRight, X,
} from "lucide-react";
import { trpc } from "../lib/trpc";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Skeleton } from "./ui/skeleton";
import { toast } from "sonner";

// The 8 most-searched counties for physical office lookup, real county
// names (this list previously mixed in town names like "Eldoret"/"Thika"
// instead of their real counties, Uasin Gishu/Kiambu).
const QUICK_SELECT_COUNTIES = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Kiambu", "Machakos", "Uasin Gishu", "Kilifi"] as const;

// ─── Location Type Config ─────────────────────────────────────────────────────
const LOCATION_TYPE_CONFIG: Record<string, { label: string; color: string }> = {
  office: { label: "Office", color: "bg-indigo-100 text-indigo-700" },
  hospital: { label: "Hospital", color: "bg-red-100 text-red-700" },
  police_station: { label: "Police Station", color: "bg-blue-100 text-blue-700" },
  court: { label: "Court", color: "bg-purple-100 text-purple-700" },
  huduma_centre: { label: "Huduma Centre", color: "bg-green-100 text-green-700" },
  land_registry: { label: "Lands Registry", color: "bg-orange-100 text-orange-700" },
  sub_county: { label: "Sub-County", color: "bg-teal-100 text-teal-700" },
  chief_office: { label: "Chief's Office", color: "bg-yellow-100 text-yellow-700" },
  default: { label: "Office", color: "bg-gray-100 text-gray-700" },
};

// ─── Opening Hours Status ─────────────────────────────────────────────────────
function isOpenNow(hours: Record<string, string> | null): "open" | "closed" | "unknown" {
  if (!hours) return "unknown";
  const now = new Date();
  const day = now.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase();
  const todayHours = hours[day];
  if (!todayHours || todayHours.toLowerCase() === "closed") return "closed";
  if (todayHours.toLowerCase() === "24 hours" || todayHours.toLowerCase() === "open 24 hours") return "open";

  const match = todayHours.match(/(\d{1,2}):?(\d{0,2})\s*(am|pm)?\s*[-–]\s*(\d{1,2}):?(\d{0,2})\s*(am|pm)?/i);
  if (!match) return "unknown";

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const parseTime = (h: string, m: string, period: string) => {
    let hours = parseInt(h);
    const mins = parseInt(m || "0");
    if (period?.toLowerCase() === "pm" && hours !== 12) hours += 12;
    if (period?.toLowerCase() === "am" && hours === 12) hours = 0;
    return hours * 60 + mins;
  };

  const openTime = parseTime(match[1], match[2], match[3]);
  const closeTime = parseTime(match[4], match[5], match[6]);
  return currentMinutes >= openTime && currentMinutes < closeTime ? "open" : "closed";
}

// ─── Location Card ────────────────────────────────────────────────────────────
function LocationCard({
  location,
  onSelect,
}: {
  location: {
    id: number;
    slug: string | null;
    name: string;
    locationType: string;
    addressStreet: string | null;
    addressCity: string;
    addressCounty: string | null;
    lat: string | null;
    lng: string | null;
    googleMapsUrl: string | null;
    offlineDirections: string | null;
    openingHoursJson: unknown;
    accessibilityJson: unknown;
    operationalInsightsJson: unknown;
    isEmergencyAccessible: boolean;
  };
  onSelect?: (loc: typeof location) => void;
}) {
  const [showOfflineDirections, setShowOfflineDirections] = useState(false);
  const hours = location.openingHoursJson as Record<string, string> | null;
  const insights = location.operationalInsightsJson as Record<string, string | number> | null;
  const openStatus = isOpenNow(hours);
  const typeCfg = LOCATION_TYPE_CONFIG[location.locationType] ?? LOCATION_TYPE_CONFIG.default;

  function handleCopyAddress() {
    const address = [location.addressStreet, location.addressCity, location.addressCounty].filter(Boolean).join(", ");
    navigator.clipboard.writeText(address).then(() => toast.success("Address copied"));
  }

  return (
    <div className="border rounded-xl overflow-hidden bg-white">
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-green-100 rounded-lg flex-shrink-0">
            <MapPin className="w-4 h-4 text-green-700" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeCfg.color}`}>
                {typeCfg.label}
              </span>
              {openStatus === "open" && (
                <span className="inline-flex items-center gap-1 text-xs text-green-600">
                  <CheckCircle className="w-3 h-3" /> Open now
                </span>
              )}
              {openStatus === "closed" && (
                <span className="inline-flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="w-3 h-3" /> Closed
                </span>
              )}
              {location.isEmergencyAccessible && (
                <Badge variant="outline" className="text-xs text-red-600 border-red-200">Emergency</Badge>
              )}
            </div>
            <p className="font-semibold text-gray-900 text-sm">{location.name}</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {[location.addressStreet, location.addressCity, location.addressCounty].filter(Boolean).join(", ")}
            </p>
          </div>
        </div>

        {/* Operational Insights */}
        {insights?.bestTimeToVisit && (
          <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
            <p className="text-xs text-blue-800">
              <span className="font-semibold">Best time to visit:</span> {insights.bestTimeToVisit as string}
            </p>
            {insights.averageWaitMinutes && (
              <p className="text-xs text-blue-700 mt-0.5">
                <span className="font-semibold">Avg wait:</span> {insights.averageWaitMinutes} min
              </p>
            )}
          </div>
        )}

        {/* Offline Directions */}
        {showOfflineDirections && location.offlineDirections && (
          <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-3">
            <p className="text-xs font-semibold text-gray-700 mb-1 flex items-center gap-1">
              <WifiOff className="w-3 h-3" /> Offline Directions
            </p>
            <p className="text-xs text-gray-700 leading-relaxed">{location.offlineDirections}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 mt-3">
          {location.googleMapsUrl && (
            <Button size="sm" variant="outline" asChild className="flex-1">
              <a href={location.googleMapsUrl} target="_blank" rel="noopener noreferrer">
                <Navigation className="w-3 h-3 mr-1" />
                Directions
              </a>
            </Button>
          )}
          {location.offlineDirections && (
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={() => setShowOfflineDirections(d => !d)}
            >
              <WifiOff className="w-3 h-3 mr-1" />
              {showOfflineDirections ? "Hide" : "Offline Map"}
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={handleCopyAddress}>
            <MapPin className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export interface LocationFinderProps {
  jurisdictionCode?: string;
  organisationId?: number;
  emergencyOnly?: boolean;
  defaultCounty?: string;
  title?: string;
}

export function LocationFinder({
  jurisdictionCode = "KE",
  organisationId,
  emergencyOnly = false,
  defaultCounty,
  title = "Find an Office",
}: LocationFinderProps) {
  const [county, setCounty] = useState(defaultCounty ?? "");
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState(defaultCounty ?? "");
  const [locationType, setLocationType] = useState<string | undefined>();

  const { data: locations, isLoading } = trpc.ckm.listLocations.useQuery({
    jurisdictionCode,
    county: activeSearch || undefined,
    organisationId,
    emergencyOnly,
    search: activeSearch || undefined,
    locationType,
    limit: 30,
    offset: 0,
  } as any);

  const LOCATION_TYPES = [
    { value: "huduma_centre", label: "Huduma" },
    { value: "office", label: "Office" },
    { value: "hospital", label: "Hospital" },
    { value: "police_station", label: "Police" },
    { value: "court", label: "Court" },
    { value: "land_registry", label: "Lands" },
  ];

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-gray-900 flex items-center gap-2">
        <MapPin className="w-4 h-4 text-green-600" />
        {title}
      </h3>

      {/* County Quick Select */}
      <div>
        <p className="text-xs text-gray-500 mb-2">Select your county</p>
        <div className="flex gap-2 flex-wrap">
          {QUICK_SELECT_COUNTIES.map(c => (
            <button
              key={c}
              onClick={() => {
                setCounty(c);
                setActiveSearch(c);
              }}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                activeSearch === c
                  ? "bg-green-600 text-white border-green-600"
                  : "bg-white text-gray-600 border-gray-200 hover:border-green-400"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <Input
            value={county}
            onChange={e => setCounty(e.target.value)}
            onKeyDown={e => e.key === "Enter" && setActiveSearch(county)}
            placeholder="Search by county or office name..."
            className="pl-8 h-9 text-sm"
          />
        </div>
        <Button size="sm" onClick={() => setActiveSearch(county)}>Search</Button>
      </div>

      {/* Type Filter */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setLocationType(undefined)}
          className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${!locationType ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200"}`}
        >
          All
        </button>
        {LOCATION_TYPES.map(t => (
          <button
            key={t.value}
            onClick={() => setLocationType(t.value === locationType ? undefined : t.value)}
            className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${locationType === t.value ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      ) : !locations || locations.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <MapPin className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No offices found.</p>
          <p className="text-xs mt-1">Try a different county or search term.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-gray-500">{locations.length} location{locations.length !== 1 ? "s" : ""} found</p>
          {(locations ?? []).map((loc: any) => (
            <LocationCard key={loc.id} location={loc} />
          ))}
        </div>
      )}
    </div>
  );
}
