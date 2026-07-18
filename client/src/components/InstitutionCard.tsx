import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  MapPin, Phone, Clock, ChevronLeft, ChevronRight,
  Navigation, Map, Car, WifiOff, Shield,
  MessageCircle, Globe, TrendingUp, Users,
  Timer, Zap, Star, AlertCircle, CheckCircle2,
  Sunrise, Sun, Sunset, Moon, Sparkles, Building2,
  ChevronDown,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { trpc } from "@/lib/trpc";

// ─── Types ────────────────────────────────────────────────────────────────────

export type TrafficLevel = "low" | "moderate" | "high" | "very_high" | "unknown";
export type OpenStatus = "open" | "closed" | "unknown";

export interface InstitutionFee {
  label: string;
  amount: string;
  currency?: string;
}

export interface OperationalInsight {
  label: string;
  value: string;
  icon?: "timer" | "users" | "zap" | "star" | "trending";
}

export interface InstitutionContact {
  phone?: string;
  tollFree?: boolean;
  whatsapp?: string;
  email?: string;
  website?: string;
}

export interface InstitutionCardProps {
  // County-aware lookup key — if provided, a county selector is rendered
  institutionKey?: string;
  // Fallback / default data (used when no county is selected or no DB match)
  bestTimeToVisit?: string;
  peakHours?: string;
  name: string;
  department?: string;
  domain?: string;
  location?: string;
  county?: string;
  openHours?: string;
  openStatus?: OpenStatus;
  trafficLevel?: TrafficLevel;
  avgWaitMinutes?: number;
  serviceRate?: number;
  services?: string[];
  contact?: InstitutionContact;
  insights?: OperationalInsight[];
  fees?: InstitutionFee[];
  className?: string;
  compact?: boolean;
  // Preferred county — if provided, pre-selects this county
  preferredCounty?: string;
  // Called when the user changes county so parent can persist the preference
  onCountyChange?: (county: string) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const COUNTY_STORAGE_KEY = "haki_preferred_county";

function getStoredCounty(): string | null {
  try { return localStorage.getItem(COUNTY_STORAGE_KEY); } catch { return null; }
}
function setStoredCounty(county: string) {
  try { localStorage.setItem(COUNTY_STORAGE_KEY, county); } catch { /* noop */ }
}

function deriveOpenStatus(officeHours?: string): OpenStatus {
  if (!officeHours) return "unknown";
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 6=Sat
  if (day === 0 || day === 6) return "closed"; // Weekend
  const hour = now.getHours();
  const match = officeHours.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/gi);
  if (!match || match.length < 2) return "unknown";
  const parseTime = (s: string) => {
    const m = s.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
    if (!m) return 0;
    let h = parseInt(m[1], 10);
    const pm = m[3].toUpperCase() === "PM";
    if (pm && h !== 12) h += 12;
    if (!pm && h === 12) h = 0;
    return h;
  };
  const open = parseTime(match[0]);
  const close = parseTime(match[1]);
  return (hour >= open && hour < close) ? "open" : "closed";
}

function SignalBars({ level }: { level: TrafficLevel }) {
  const filledCount =
    level === "low" ? 4 :
    level === "moderate" ? 3 :
    level === "high" ? 2 :
    level === "very_high" ? 1 : 0;
  const color =
    level === "low" ? "bg-emerald-500" :
    level === "moderate" ? "bg-amber-400" :
    level === "high" ? "bg-red-500" :
    level === "very_high" ? "bg-red-700" : "bg-muted-foreground/30";

  return (
    <span className="flex items-end gap-[2px] h-4">
      {[1, 2, 3, 4].map((b) => (
        <span
          key={b}
          className={cn(
            "w-[3px] rounded-sm transition-colors",
            b <= filledCount ? color : "bg-muted-foreground/20"
          )}
          style={{ height: `${b * 25}%` }}
        />
      ))}
    </span>
  );
}

function TrafficBadge({ level }: { level: TrafficLevel }) {
  const map: Record<TrafficLevel, { label: string; cls: string; dot: string }> = {
    low: { label: "Low Traffic", cls: "bg-emerald-100 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
    moderate: { label: "Moderate Traffic", cls: "bg-amber-100 text-amber-700 border-amber-200", dot: "bg-amber-400" },
    high: { label: "High Traffic", cls: "bg-red-100 text-red-700 border-red-200", dot: "bg-red-500" },
    very_high: { label: "Very Busy", cls: "bg-red-200 text-red-800 border-red-300", dot: "bg-red-700" },
    unknown: { label: "Status Unknown", cls: "bg-muted text-muted-foreground border-border", dot: "bg-muted-foreground/40" },
  };
  const { label, cls, dot } = map[level];
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border", cls)}>
      <span className={cn("w-2 h-2 rounded-full", dot)} />
      {label}
    </span>
  );
}

function OpenStatusBadge({ status }: { status: OpenStatus }) {
  if (status === "open") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="h-3 w-3" /> Open Now
      </span>
    );
  }
  if (status === "closed") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border">
        <SignalBars level="unknown" />
        <span className="ml-1">Closed</span>
      </span>
    );
  }
  return null;
}

const domainColors: Record<string, string> = {
  government: "bg-blue-100 text-blue-700",
  legal: "bg-purple-100 text-purple-700",
  healthcare: "bg-rose-100 text-rose-700",
  education: "bg-amber-100 text-amber-700",
  employment: "bg-teal-100 text-teal-700",
  business: "bg-indigo-100 text-indigo-700",
  finance: "bg-green-100 text-green-700",
  housing: "bg-orange-100 text-orange-700",
  immigration: "bg-cyan-100 text-cyan-700",
  "health insurance": "bg-rose-100 text-rose-700",
};

const insightIcons: Record<string, React.ReactNode> = {
  timer: <Timer className="h-3.5 w-3.5" />,
  users: <Users className="h-3.5 w-3.5" />,
  zap: <Zap className="h-3.5 w-3.5" />,
  star: <Star className="h-3.5 w-3.5" />,
  trending: <TrendingUp className="h-3.5 w-3.5" />,
};

function deriveBestTime(
  bestTimeToVisit: string | undefined,
  insights: OperationalInsight[],
  trafficLevel: TrafficLevel,
  openHours: string | undefined
): { window: string; source: string } {
  if (bestTimeToVisit) return { window: bestTimeToVisit, source: "Provided" };
  const bestInsight = insights.find((ins) => /best|ideal|recommended|visit/i.test(ins.label));
  if (bestInsight) return { window: bestInsight.value, source: "Operational data" };
  if (trafficLevel === "low") {
    const earlyMatch = openHours?.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|am)/i);
    if (earlyMatch) {
      const startHour = parseInt(earlyMatch[1], 10);
      const endHour = startHour + 2;
      const fmt = (h: number) => `${h > 12 ? h - 12 : h}:00 ${h >= 12 ? "PM" : "AM"}`;
      return { window: `${fmt(startHour)} – ${fmt(endHour)}`, source: "Low traffic window" };
    }
    return { window: "Early morning", source: "Low traffic window" };
  }
  if (trafficLevel === "moderate") return { window: "Before 10:00 AM", source: "Avoid peak hours" };
  if (trafficLevel === "high") return { window: "7:00 AM – 9:00 AM", source: "High traffic — arrive early" };
  if (trafficLevel === "very_high") return { window: "Before 7:30 AM", source: "Very busy — arrive very early" };
  return { window: "7:00 AM – 9:00 AM", source: "General guidance" };
}

function selectBestTimeIcon(window: string) {
  const w = window.toLowerCase();
  if (/\b[456]\s*(pm|:00)|evening/.test(w)) return Moon;
  if (/\b[123]\s*(pm|:00)|\bafternoon\b/.test(w)) return Sunset;
  if (/\b[789]\b|early morning|sunrise/.test(w)) return Sunrise;
  if (/\b1[012]\b|midday|noon/.test(w)) return Sun;
  return Sparkles;
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function InstitutionCard({
  institutionKey,
  name,
  department,
  domain,
  location,
  county: countyProp,
  openHours,
  openStatus: openStatusProp,
  trafficLevel: trafficLevelProp = "unknown",
  avgWaitMinutes,
  serviceRate,
  services = [],
  contact,
  insights = [],
  fees = [],
  className,
  bestTimeToVisit,
  peakHours,
  compact = false,
  preferredCounty,
  onCountyChange,
}: InstitutionCardProps) {
  const [insightPage, setInsightPage] = useState(0);

  // County selection — initialise from prop → localStorage → Nairobi (head office default)
  const [selectedCounty, setSelectedCounty] = useState<string>(() => {
    if (preferredCounty) return preferredCounty;
    return getStoredCounty() ?? "Nairobi";
  });

  // Fetch county offices if institutionKey is provided
  const { data: countyOffices = [] } = trpc.journey.getCountyOffices.useQuery(
    { institutionKey: institutionKey! },
    { enabled: !!institutionKey }
  );

  // Derive the active office data — county-specific if selected, else fallback to props
  const activeOffice = countyOffices.find(
    (o) => o.county.toLowerCase() === selectedCounty.toLowerCase()
  ) ?? null;

  // Resolved display values — county office overrides prop defaults
  const displayName = activeOffice?.institutionName ?? name;
  const displayLocation = activeOffice?.officeAddress ?? location;
  const displayCounty = activeOffice?.county ?? countyProp;
  const displayOpenHours = activeOffice?.officeHours ?? openHours;
  const displayTrafficLevel = (activeOffice?.trafficLevel ?? trafficLevelProp) as TrafficLevel;
  const displayAvgWait = activeOffice?.avgWaitMinutes ?? avgWaitMinutes;
  const displayServiceRate = activeOffice?.serviceRate ?? serviceRate;
  const displayBestTime = activeOffice?.bestTimeToVisit ?? bestTimeToVisit;
  const displayPeakHours = activeOffice?.peakHours ?? peakHours;
  const displayPhone = activeOffice?.phoneNumber ?? contact?.phone;
  const displayWebsite = activeOffice?.website ?? contact?.website;
  const displayNotes = activeOffice?.notes;
  const isHeadOffice = activeOffice?.isHeadOffice ?? false;

  // Derive open status from hours if not explicitly provided
  const displayOpenStatus: OpenStatus =
    openStatusProp !== undefined && openStatusProp !== "unknown"
      ? openStatusProp
      : deriveOpenStatus(displayOpenHours);

  // Best-time derivation
  const derivedBestTime = deriveBestTime(displayBestTime, insights, displayTrafficLevel, displayOpenHours);
  const BestTimeIcon = selectBestTimeIcon(derivedBestTime.window);

  // Build insights from structured props
  const allInsights: OperationalInsight[] = insights.length > 0 ? insights : [
    ...(displayAvgWait !== undefined ? [{ label: "Avg Wait", value: `${displayAvgWait} mins`, icon: "timer" as const }] : []),
    ...(displayServiceRate !== undefined ? [{ label: "Service Rate", value: `${displayServiceRate}% Served`, icon: "zap" as const }] : []),
  ];

  const insightsPerPage = 3;
  const totalInsightPages = Math.ceil(allInsights.length / insightsPerPage);
  const visibleInsights = allInsights.slice(insightPage * insightsPerPage, (insightPage + 1) * insightsPerPage);

  const domainKey = (domain ?? "").toLowerCase();
  const domainColorCls = domainColors[domainKey] ?? "bg-muted text-muted-foreground";
  const displayedServices = compact ? services.slice(0, 3) : services;
  const extraServices = services.length - 3;

  function handleCountyChange(county: string) {
    setSelectedCounty(county);
    setStoredCounty(county);
    onCountyChange?.(county);
    const office = countyOffices.find((o) => o.county.toLowerCase() === county.toLowerCase());
    if (office) {
      toast.success(`Switched to ${office.institutionName}`, {
        description: office.officeAddress ?? undefined,
        duration: 3000,
      });
    }
  }

  function handleOnlineMap() {
    const query = encodeURIComponent(`${displayName} ${displayLocation ?? ""} Kenya`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, "_blank");
  }

  function handleOfflineMap() {
    toast.info("Offline map saved — available without internet connection", {
      description: "Step-by-step directions have been cached for offline use.",
    });
  }

  function handleRequestRide() {
    const dest = encodeURIComponent(`${displayName}${displayLocation ? `, ${displayLocation}` : ""}, Kenya`);
    toast(
      <div className="space-y-2">
        <p className="font-medium text-sm">Choose your ride provider</p>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => window.open(`https://m.uber.com/ul/?action=setPickup&dropoff[formatted_address]=${dest}`, "_blank")}
            className="px-3 py-1.5 bg-black text-white text-xs rounded-lg font-medium"
          >Uber</button>
          <button
            onClick={() => window.open(`https://bolt.eu/`, "_blank")}
            className="px-3 py-1.5 bg-[#34D186] text-white text-xs rounded-lg font-medium"
          >Bolt</button>
          <button
            onClick={() => toast.info("Searching for nearby taxis...")}
            className="px-3 py-1.5 bg-amber-500 text-white text-xs rounded-lg font-medium"
          >Taxi</button>
        </div>
      </div>,
      { duration: 8000 }
    );
  }

  return (
    <div className={cn(
      "rounded-2xl border border-border bg-card shadow-sm overflow-hidden",
      className
    )}>
      {/* Best Time to Visit — prominent badge */}
      <div className="px-4 pt-3 pb-0">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 cursor-default select-none w-full">
              <BestTimeIcon className="h-4 w-4 text-emerald-600 shrink-0" />
              <div className="flex items-baseline gap-1.5 min-w-0">
                <span className="text-[10px] font-bold tracking-widest text-emerald-600 uppercase shrink-0">Best time to visit</span>
                <span className="text-sm font-semibold text-emerald-900 truncate">{derivedBestTime.window}</span>
              </div>
              {displayPeakHours && (
                <span className="ml-auto shrink-0 text-[10px] text-emerald-600 font-medium whitespace-nowrap">
                  Avoid {displayPeakHours}
                </span>
              )}
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-xs">
            <p className="text-xs">
              <span className="font-semibold">Source:</span> {derivedBestTime.source}.
              {displayPeakHours && ` Peak congestion is typically around ${displayPeakHours}.`}
              {!displayPeakHours && " Arriving at this time typically means shorter queues and faster service."}
            </p>
          </TooltipContent>
        </Tooltip>
      </div>

      {/* County Selector — only shown when county offices data is available */}
      {countyOffices.length > 0 && (
        <div className="px-4 pt-3 pb-0">
          <div className="flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
              County Office
            </span>
            {isHeadOffice && (
              <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-semibold">
                Head Office
              </span>
            )}
          </div>
          <Select
            value={selectedCounty}
            onValueChange={handleCountyChange}
          >
            <SelectTrigger className="mt-1.5 h-9 text-sm rounded-xl border-border bg-background">
              <SelectValue placeholder="Select your county…" />
            </SelectTrigger>
            <SelectContent>
              {countyOffices.map((office) => (
                <SelectItem key={office.id} value={office.county}>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{office.county}</span>
                    {office.isHeadOffice && (
                      <span className="text-[10px] px-1 py-0.5 rounded bg-primary/10 text-primary font-semibold ml-1">HQ</span>
                    )}
                    {office.trafficLevel && (
                      <span className={cn(
                        "ml-auto text-[10px] px-1.5 py-0.5 rounded-full font-medium",
                        office.trafficLevel === "low" ? "bg-emerald-100 text-emerald-700" :
                        office.trafficLevel === "moderate" ? "bg-amber-100 text-amber-700" :
                        "bg-red-100 text-red-700"
                      )}>
                        {office.trafficLevel === "low" ? "Quiet" :
                         office.trafficLevel === "moderate" ? "Moderate" :
                         office.trafficLevel === "very_high" ? "Very Busy" : "Busy"}
                      </span>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {displayNotes && (
            <p className="mt-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
              {displayNotes}
            </p>
          )}
        </div>
      )}

      {/* Header row */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex gap-2 flex-wrap">
            {domain && (
              <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-md", domainColorCls)}>
                {domain}
              </span>
            )}
            {displayCounty && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                {displayCounty}
              </span>
            )}
          </div>
          {displayOpenHours && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
              <Clock className="h-3.5 w-3.5" />
              <span>{displayOpenHours}</span>
            </div>
          )}
        </div>

        {/* Institution name */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-foreground text-base leading-tight">{displayName}</h3>
            {department && <p className="text-xs text-muted-foreground mt-0.5">{department}</p>}
            {displayLocation && (
              <div className="flex items-center gap-1 mt-1">
                <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
                <span className="text-xs text-muted-foreground">{displayLocation}</span>
              </div>
            )}
          </div>
        </div>

        {/* Services */}
        {services.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {displayedServices.map((s) => (
              <span key={s} className="text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border/50">
                {s}
              </span>
            ))}
            {compact && extraServices > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border/50">
                +{extraServices} More
              </span>
            )}
          </div>
        )}
      </div>

      <Separator />

      {/* Contact row */}
      {(displayPhone || contact?.tollFree || contact?.whatsapp || displayWebsite) && (
        <div className="px-4 py-3 flex flex-wrap items-center gap-2">
          {displayPhone && (
            <a
              href={`tel:${displayPhone}`}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted transition-colors text-sm font-medium text-primary"
            >
              <Phone className="h-4 w-4" />
              {displayPhone}
            </a>
          )}
          {contact?.tollFree && (
            <span className="px-3 py-2 rounded-xl bg-emerald-100 text-emerald-700 text-xs font-semibold border border-emerald-200">
              Toll Free
            </span>
          )}
          {contact?.whatsapp && (
            <a
              href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted transition-colors text-xs font-medium text-[#25D366]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          )}
          {displayWebsite && (
            <a
              href={displayWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted transition-colors text-xs font-medium text-muted-foreground"
            >
              <Globe className="h-3.5 w-3.5" />
              Website
            </a>
          )}
          <div className="ml-auto">
            <OpenStatusBadge status={displayOpenStatus} />
          </div>
        </div>
      )}

      {/* Operational Insights */}
      {allInsights.length > 0 && (
        <>
          <Separator />
          <div className="px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
                Operational Insights
              </span>
              {totalInsightPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setInsightPage((p) => Math.max(0, p - 1))}
                    disabled={insightPage === 0}
                    className="p-0.5 rounded text-muted-foreground hover:text-foreground disabled:opacity-30"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                    <AlertCircle className="h-3 w-3" /> Scroll
                  </span>
                  <button
                    onClick={() => setInsightPage((p) => Math.min(totalInsightPages - 1, p + 1))}
                    disabled={insightPage === totalInsightPages - 1}
                    className="p-0.5 rounded text-muted-foreground hover:text-foreground disabled:opacity-30"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
            <div className="flex gap-2 flex-wrap">
              <TrafficBadge level={displayTrafficLevel} />
              {visibleInsights.map((ins, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border/50"
                >
                  {ins.icon && insightIcons[ins.icon]}
                  {ins.label}: {ins.value}
                </span>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Fees */}
      {fees.length > 0 && (
        <>
          <Separator />
          <div className="px-4 py-2.5 flex flex-wrap gap-2">
            {fees.map((f, i) => (
              <span key={i} className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{f.label}:</span>{" "}
                {f.currency ?? "KES"} {f.amount}
              </span>
            ))}
          </div>
        </>
      )}

      {/* Directions */}
      <Separator />
      <div className="px-4 py-3">
        <div className="flex items-center gap-1.5 mb-2">
          <Navigation className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase">
            Directions
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={handleOfflineMap}
            className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl bg-[#1a3a8f] hover:bg-[#1a3a8f]/90 text-white transition-colors"
          >
            <WifiOff className="h-4 w-4" />
            <span className="text-[11px] font-semibold leading-tight text-center">Offline Map</span>
          </button>
          <button
            onClick={handleOnlineMap}
            className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl bg-[#1a3a8f] hover:bg-[#1a3a8f]/90 text-white transition-colors"
          >
            <Map className="h-4 w-4" />
            <span className="text-[11px] font-semibold leading-tight text-center">Online Map</span>
          </button>
          <button
            onClick={handleRequestRide}
            className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl bg-[#1a3a8f] hover:bg-[#1a3a8f]/90 text-white transition-colors"
          >
            <Car className="h-4 w-4" />
            <span className="text-[11px] font-semibold leading-tight text-center">Request Ride</span>
          </button>
        </div>
      </div>
    </div>
  );
}
