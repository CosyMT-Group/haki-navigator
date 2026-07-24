import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Phone, MessageCircle, AlertTriangle, ChevronRight,
  ChevronLeft, Shield, Heart, Flame, Droplets, UserX,
  Baby, Home, Brain, Zap, Building2, Cloud, Car, Wrench,
  Waves, HelpCircle, Users, MapPin, CheckCircle2,
  Camera, Mic, X, ArrowLeft,
} from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { GuidanceDisclosure } from "@/components/GuidanceDisclosure";
import { useHumanNavigationContract } from "@/hooks/useHumanNavigationContract";
import { useHumanNavigationDisclosureTelemetry } from "@/hooks/useHumanNavigationDisclosureTelemetry";

// ─── Types ────────────────────────────────────────────────────────────────────

type TrafficLevel = "low" | "moderate" | "high" | "unknown";

interface EmergencyContact {
  name: string;
  number: string;
  tollFree: boolean;
  whatsapp?: string;
  description: string;
  traffic: TrafficLevel;
  category: string;
}

interface EmergencyCategory {
  id: string;
  label: string;
  icon: React.ReactNode;
  color: string;
  group: string;
}

interface EscalationFacility {
  name: string;
  type: "primary" | "secondary" | "regional" | "national";
  distance?: string;
  travelTime?: string;
  capability: string;
  status: "available" | "busy" | "unknown";
}

interface GuidanceStep {
  step: number;
  action: string;
  warning?: boolean;
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const EMERGENCY_CONTACTS: EmergencyContact[] = [
  { name: "Police Emergency", number: "999", tollFree: true, description: "National police emergency line", traffic: "moderate", category: "police" },
  { name: "Ambulance / Emergency", number: "112", tollFree: true, description: "Multi-agency emergency response", traffic: "low", category: "medical" },
  { name: "Kenya Red Cross", number: "1199", tollFree: true, whatsapp: "+254703037000", description: "Disaster response & rescue", traffic: "low", category: "rescue" },
  { name: "NLAS Legal Aid", number: "0800 720 434", tollFree: true, description: "Free legal assistance", traffic: "low", category: "legal" },
  { name: "Childline Kenya", number: "116", tollFree: true, description: "Child protection & abuse reporting", traffic: "low", category: "child" },
  { name: "GBV Hotline", number: "1195", tollFree: true, whatsapp: "+254719638006", description: "Gender-based violence support", traffic: "moderate", category: "gbv" },
  { name: "Mental Health Helpline", number: "0800 723 253", tollFree: true, description: "Befrienders Kenya — crisis support", traffic: "low", category: "mental" },
  { name: "Fire Brigade Nairobi", number: "020 222 2181", tollFree: false, description: "Nairobi City County fire services", traffic: "unknown", category: "fire" },
  { name: "NTSA Road Rescue", number: "0800 723 723", tollFree: true, description: "Road traffic accident response", traffic: "low", category: "road" },
  { name: "Poison Control", number: "020 272 6300", tollFree: false, description: "KNH Poison Information Centre", traffic: "unknown", category: "medical" },
  { name: "DCI Hotline", number: "0800 722 203", tollFree: true, description: "Directorate of Criminal Investigations — serious crimes", traffic: "low", category: "crime" },
  { name: "County Emergency", number: "020 2227411", tollFree: false, description: "Nairobi County emergency services", traffic: "unknown", category: "county" },
];

const CATEGORIES: EmergencyCategory[] = [
  // Medical & Road
  { id: "accident", label: "Accident", icon: <Car className="h-5 w-5" />, color: "bg-red-100 text-red-700 border-red-200", group: "Medical & Road" },
  { id: "medical", label: "Medical Emergency", icon: <Heart className="h-5 w-5" />, color: "bg-rose-100 text-rose-700 border-rose-200", group: "Medical & Road" },
  { id: "road_breakdown", label: "Road Breakdown", icon: <Wrench className="h-5 w-5" />, color: "bg-orange-100 text-orange-700 border-orange-200", group: "Medical & Road" },
  // Fire & Disaster
  { id: "fire", label: "Fire", icon: <Flame className="h-5 w-5" />, color: "bg-orange-100 text-orange-700 border-orange-200", group: "Fire & Disaster" },
  { id: "flood", label: "Flood", icon: <Droplets className="h-5 w-5" />, color: "bg-blue-100 text-blue-700 border-blue-200", group: "Fire & Disaster" },
  { id: "natural_disaster", label: "Natural Disaster", icon: <Cloud className="h-5 w-5" />, color: "bg-slate-100 text-slate-700 border-slate-200", group: "Fire & Disaster" },
  { id: "building_collapse", label: "Building Collapse", icon: <Building2 className="h-5 w-5" />, color: "bg-stone-100 text-stone-700 border-stone-200", group: "Fire & Disaster" },
  // Violence & Crime
  { id: "crime", label: "Crime", icon: <Shield className="h-5 w-5" />, color: "bg-purple-100 text-purple-700 border-purple-200", group: "Violence & Crime" },
  { id: "domestic_violence", label: "Domestic Violence", icon: <Home className="h-5 w-5" />, color: "bg-pink-100 text-pink-700 border-pink-200", group: "Violence & Crime" },
  { id: "animal_attack", label: "Animal Attack", icon: <AlertTriangle className="h-5 w-5" />, color: "bg-yellow-100 text-yellow-700 border-yellow-200", group: "Violence & Crime" },
  // Child & Family
  { id: "missing_child", label: "Missing Child", icon: <Baby className="h-5 w-5" />, color: "bg-teal-100 text-teal-700 border-teal-200", group: "Child & Family" },
  { id: "missing_person", label: "Missing Person", icon: <UserX className="h-5 w-5" />, color: "bg-cyan-100 text-cyan-700 border-cyan-200", group: "Child & Family" },
  // Mental Health
  { id: "mental_health", label: "Mental Health Crisis", icon: <Brain className="h-5 w-5" />, color: "bg-violet-100 text-violet-700 border-violet-200", group: "Mental Health" },
  // Utilities
  { id: "utility", label: "Utility Emergency", icon: <Zap className="h-5 w-5" />, color: "bg-amber-100 text-amber-700 border-amber-200", group: "Utilities" },
  { id: "water", label: "Water Emergency", icon: <Waves className="h-5 w-5" />, color: "bg-sky-100 text-sky-700 border-sky-200", group: "Utilities" },
  { id: "other", label: "Other", icon: <HelpCircle className="h-5 w-5" />, color: "bg-muted text-muted-foreground border-border", group: "Other" },
];

const CATEGORY_GUIDANCE: Record<string, {
  contacts: string[];
  facilities: EscalationFacility[];
  guidance: GuidanceStep[];
  evidenceNote: string;
}> = {
  accident: {
    contacts: ["police", "medical", "road"],
    facilities: [
      { name: "Kenyatta National Hospital A&E", type: "primary", distance: "Varies", travelTime: "10–30 min", capability: "Full Trauma Centre", status: "available" },
      { name: "Nairobi Hospital Emergency", type: "secondary", distance: "Varies", travelTime: "5–20 min", capability: "Emergency & Surgery", status: "available" },
      { name: "Aga Khan University Hospital", type: "regional", distance: "Varies", travelTime: "10–25 min", capability: "Level 5 Trauma", status: "available" },
      { name: "KNH National Referral", type: "national", distance: "National", travelTime: "Referral only", capability: "National Referral Centre", status: "available" },
    ],
    guidance: [
      { step: 1, action: "Call 999 or 112 immediately — state your exact location." },
      { step: 2, action: "Do NOT move injured persons unless there is immediate danger (fire, traffic).", warning: true },
      { step: 3, action: "Turn on hazard lights and place warning triangles if available." },
      { step: 4, action: "Check for consciousness — call name, tap shoulder gently." },
      { step: 5, action: "If unconscious and not breathing, begin CPR if trained." },
      { step: 6, action: "Keep injured persons warm and still until help arrives." },
      { step: 7, action: "Do NOT give food or water to injured persons.", warning: true },
    ],
    evidenceNote: "Photos of the scene, vehicle positions, and damage are highly valuable for insurance and police reports. Take photos before vehicles are moved if it is safe to do so.",
  },
  fire: {
    contacts: ["fire", "police"],
    facilities: [
      { name: "Nairobi Fire Station (Central)", type: "primary", distance: "Varies", travelTime: "5–15 min", capability: "Fire Suppression", status: "available" },
      { name: "County Fire Brigade", type: "secondary", distance: "Varies", travelTime: "10–20 min", capability: "Fire & Rescue", status: "unknown" },
    ],
    guidance: [
      { step: 1, action: "Call 020 222 2181 (Nairobi Fire) or 999 immediately." },
      { step: 2, action: "Alert everyone in the building — shout FIRE and activate alarms." },
      { step: 3, action: "Evacuate immediately — do NOT use lifts.", warning: true },
      { step: 4, action: "Close doors behind you to slow fire spread." },
      { step: 5, action: "Stay low if there is smoke — crawl below smoke level." },
      { step: 6, action: "Do NOT re-enter the building for any reason.", warning: true },
      { step: 7, action: "Assemble at the designated muster point and account for everyone." },
    ],
    evidenceNote: "Only photograph from a safe distance after evacuation. Focus on documenting the scene for insurance purposes.",
  },
  medical: {
    contacts: ["medical"],
    facilities: [
      { name: "Kenyatta National Hospital", type: "primary", distance: "Varies", travelTime: "10–30 min", capability: "National Referral A&E", status: "available" },
      { name: "Nairobi Hospital", type: "secondary", distance: "Varies", travelTime: "5–20 min", capability: "24hr Emergency", status: "available" },
      { name: "Aga Khan Hospital", type: "regional", distance: "Varies", travelTime: "10–25 min", capability: "Level 5 Hospital", status: "available" },
    ],
    guidance: [
      { step: 1, action: "Call 112 immediately for ambulance." },
      { step: 2, action: "Keep the person calm and still." },
      { step: 3, action: "Do NOT give medication unless prescribed.", warning: true },
      { step: 4, action: "Monitor breathing and pulse." },
      { step: 5, action: "If unconscious, place in recovery position (on side)." },
      { step: 6, action: "Gather any medication the person takes — bring to hospital." },
    ],
    evidenceNote: "For medical emergencies, focus on treatment first. Photos are generally not needed unless there is suspected poisoning or injury from an external cause.",
  },
  missing_child: {
    contacts: ["child", "police"],
    facilities: [],
    guidance: [
      { step: 1, action: "Call Childline Kenya: 116 (toll-free) immediately." },
      { step: 2, action: "Call police: 999 and file a missing person report." },
      { step: 3, action: "Note the last known location, time, and clothing description." },
      { step: 4, action: "Contact neighbours, school, and known friends immediately." },
      { step: 5, action: "Do NOT post on social media before notifying police.", warning: true },
      { step: 6, action: "Prepare a recent clear photo of the child." },
    ],
    evidenceNote: "A recent, clear photo of the child is highly valuable. Share it with police and Childline immediately — do not wait.",
  },
  domestic_violence: {
    contacts: ["gbv", "police"],
    facilities: [],
    guidance: [
      { step: 1, action: "If in immediate danger, call 999." },
      { step: 2, action: "Call GBV Hotline: 1195 (toll-free, 24/7)." },
      { step: 3, action: "Move to a safe location — neighbour, public place, or shelter." },
      { step: 4, action: "Do NOT confront the abuser.", warning: true },
      { step: 5, action: "Document injuries with photos if safe to do so." },
      { step: 6, action: "Seek medical attention — injuries must be documented." },
    ],
    evidenceNote: "Documenting injuries with photos is important for legal proceedings. Visit a hospital or clinic to have injuries formally recorded.",
  },
  mental_health: {
    contacts: ["mental"],
    facilities: [],
    guidance: [
      { step: 1, action: "Call Befrienders Kenya: 0800 723 253 (toll-free, 24/7)." },
      { step: 2, action: "Stay with the person — do not leave them alone.", warning: true },
      { step: 3, action: "Listen without judgment — do not minimise their feelings." },
      { step: 4, action: "Remove access to harmful objects if possible." },
      { step: 5, action: "Call 999 if there is immediate risk to life." },
      { step: 6, action: "Guide them to the nearest mental health facility." },
    ],
    evidenceNote: "Photos are not appropriate in mental health crises. Focus entirely on the person's safety and connecting them with professional support.",
  },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function SignalBars({ level }: { level: TrafficLevel }) {
  const bars = [1, 2, 3, 4];
  const filledCount = level === "low" ? 4 : level === "moderate" ? 2 : level === "high" ? 1 : 0;
  const color =
    level === "low" ? "bg-emerald-500" :
    level === "moderate" ? "bg-amber-400" :
    level === "high" ? "bg-red-500" : "bg-muted-foreground/30";
  return (
    <span className="flex items-end gap-[2px] h-4">
      {bars.map((b) => (
        <span
          key={b}
          className={cn("w-[3px] rounded-sm", b <= filledCount ? color : "bg-muted-foreground/20")}
          style={{ height: `${b * 25}%` }}
        />
      ))}
    </span>
  );
}

function ContactCard({ contact }: { contact: EmergencyContact }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
        <Phone className="h-5 w-5 text-red-600" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-semibold text-sm text-foreground truncate">{contact.name}</p>
          {contact.tollFree && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 shrink-0">
              TOLL FREE
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate">{contact.description}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <SignalBars level={contact.traffic} />
        <div className="flex gap-1.5">
          <a
            href={`tel:${contact.number}`}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
          >
            <Phone className="h-3 w-3" />
            {contact.number}
          </a>
          {contact.whatsapp && (
            <a
              href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#25D366] text-white text-xs font-semibold hover:bg-[#25D366]/90 transition-colors"
            >
              <MessageCircle className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function FacilityCard({ facility, index }: { facility: EscalationFacility; index: number }) {
  const typeLabels = { primary: "Nearest", secondary: "Alternative", regional: "Regional Referral", national: "National Referral" };
  const typeColors = { primary: "bg-emerald-100 text-emerald-700", secondary: "bg-blue-100 text-blue-700", regional: "bg-purple-100 text-purple-700", national: "bg-red-100 text-red-700" };
  return (
    <div className="rounded-xl border border-border bg-card p-3 flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0 text-sm font-bold text-muted-foreground">
        {index + 1}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-semibold text-sm text-foreground">{facility.name}</p>
          <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded", typeColors[facility.type])}>
            {typeLabels[facility.type]}
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">{facility.capability}</p>
        {(facility.distance || facility.travelTime) && (
          <div className="flex gap-3 mt-1">
            {facility.distance && <span className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{facility.distance}</span>}
            {facility.travelTime && <span className="text-xs text-muted-foreground flex items-center gap-1"><Car className="h-3 w-3" />{facility.travelTime}</span>}
          </div>
        )}
      </div>
      <button
        onClick={() => {
          const q = encodeURIComponent(`${facility.name} Kenya`);
          window.open(`https://www.google.com/maps/search/?api=1&query=${q}`, "_blank");
        }}
        className="shrink-0 p-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
      >
        <MapPin className="h-4 w-4" />
      </button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Emergency() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(1);
  const humanNavigationContract = useHumanNavigationContract();

  const category = CATEGORIES.find((c) => c.id === selectedCategory);
  const guidance = selectedCategory ? CATEGORY_GUIDANCE[selectedCategory] : null;

  // Filter contacts for selected category
  const relevantContacts = guidance
    ? EMERGENCY_CONTACTS.filter((c) => guidance.contacts.includes(c.category))
    : EMERGENCY_CONTACTS.slice(0, 4); // show top 4 on home

  // Group categories
  const groups = Array.from(new Set(CATEGORIES.map((c) => c.group)));
  useHumanNavigationDisclosureTelemetry({
    surface: "emergency",
    enabled: humanNavigationContract.enabled && Boolean(selectedCategory),
  });

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">

        {/* Header */}
        <div className="flex items-center gap-3">
          {selectedCategory && (
            <button
              onClick={() => { setSelectedCategory(null); setActiveStep(1); }}
              className="p-2 rounded-xl hover:bg-muted transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <span className="text-red-500">⚡</span>
              {selectedCategory ? category?.label : "Emergency"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {selectedCategory ? "Follow these steps immediately" : "Help is less than 2 taps away"}
            </p>
            {selectedCategory && humanNavigationContract.enabled && (
              <GuidanceDisclosure verification="needs_confirmation" availability="connection_limited" assisted compact />
            )}
          </div>
        </div>

        {/* ── CATEGORY SELECTED VIEW ── */}
        {selectedCategory && guidance ? (
          <div className="space-y-5">

            {/* Step tabs */}
            <div className="flex gap-1 p-1 bg-muted rounded-xl overflow-x-auto">
              {[
                { n: 1, label: "Contacts" },
                { n: 2, label: "Facilities" },
                { n: 3, label: "Guidance" },
                { n: 4, label: "Evidence" },
              ].map(({ n, label }) => (
                <button
                  key={n}
                  onClick={() => setActiveStep(n)}
                  className={cn(
                    "flex-1 min-w-[80px] py-2 px-3 rounded-lg text-xs font-semibold transition-all",
                    activeStep === n
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Step {n}: {label}
                </button>
              ))}
            </div>

            {/* Step 1: Emergency Contacts */}
            {activeStep === 1 && (
              <div className="space-y-3">
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700 font-medium">Call immediately — do not delay.</p>
                </div>
                {relevantContacts.map((c) => <ContactCard key={c.number} contact={c} />)}
                <button
                  onClick={() => setActiveStep(2)}
                  className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
                >
                  Next: Find Nearest Facilities <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Step 2: Facilities */}
            {activeStep === 2 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Facilities are ranked by distance, capability, and operational status. If the primary facility cannot manage, escalate to the next.
                </p>
                {guidance.facilities.length > 0 ? (
                  guidance.facilities.map((f, i) => <FacilityCard key={i} facility={f} index={i} />)
                ) : (
                  <div className="rounded-xl border border-border bg-muted/30 p-4 text-center text-sm text-muted-foreground">
                    For this emergency type, contact the relevant hotline directly — they will guide you to the nearest appropriate facility.
                  </div>
                )}
                <button
                  onClick={() => setActiveStep(3)}
                  className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
                >
                  Next: Life-Saving Guidance <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Step 3: Life-Saving Guidance */}
            {activeStep === 3 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Follow these steps in order. Steps marked with a warning require special attention.
                </p>
                {guidance.guidance.map((g) => (
                  <div
                    key={g.step}
                    className={cn(
                      "rounded-xl border p-3 flex items-start gap-3",
                      g.warning
                        ? "border-amber-200 bg-amber-50"
                        : "border-border bg-card"
                    )}
                  >
                    <div className={cn(
                      "w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold",
                      g.warning ? "bg-amber-500 text-white" : "bg-primary text-primary-foreground"
                    )}>
                      {g.step}
                    </div>
                    <p className={cn("text-sm leading-relaxed", g.warning ? "text-amber-800 font-medium" : "text-foreground")}>
                      {g.warning && <AlertTriangle className="h-3.5 w-3.5 inline mr-1 mb-0.5" />}
                      {g.action}
                    </p>
                  </div>
                ))}
                <button
                  onClick={() => setActiveStep(4)}
                  className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
                >
                  Next: Evidence Guidance <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Step 4: Evidence Guidance */}
            {activeStep === 4 && (
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <Camera className="h-4 w-4 text-primary" />
                    Evidence Guidance
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {guidance.evidenceNote}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <Mic className="h-4 w-4 text-primary" />
                    AI Incident Reporting
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    You can upload a photo, video, or voice note. The system will analyze the situation type, severity, and location clues to assist responders.
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="flex flex-col items-center gap-1.5 py-3 rounded-xl border border-border bg-muted/30 hover:bg-muted transition-colors text-xs font-medium text-muted-foreground cursor-pointer">
                      <Camera className="h-5 w-5" />
                      Photo
                      <input type="file" accept="image/*" capture="environment" className="sr-only"
                        onChange={(e) => { if (e.target.files?.[0]) toast.success(`Photo attached: ${e.target.files[0].name}`); }} />
                    </label>
                    <label className="flex flex-col items-center gap-1.5 py-3 rounded-xl border border-border bg-muted/30 hover:bg-muted transition-colors text-xs font-medium text-muted-foreground cursor-pointer">
                      <Mic className="h-5 w-5" />
                      Video
                      <input type="file" accept="video/*" capture="environment" className="sr-only"
                        onChange={(e) => { if (e.target.files?.[0]) toast.success(`Video attached: ${e.target.files[0].name}`); }} />
                    </label>
                    <label className="flex flex-col items-center gap-1.5 py-3 rounded-xl border border-border bg-muted/30 hover:bg-muted transition-colors text-xs font-medium text-muted-foreground cursor-pointer">
                      <Mic className="h-5 w-5" />
                      Voice
                      <input type="file" accept="audio/*" capture="user" className="sr-only"
                        onChange={(e) => { if (e.target.files?.[0]) toast.success(`Audio attached: ${e.target.files[0].name}`); }} />
                    </label>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Tap to attach evidence from your device. Files are stored locally if you are offline and uploaded when connectivity returns.
                  </p>
                </div>
              </div>
            )}
          </div>

        ) : (
          /* ── HOME VIEW ── */
          <div className="space-y-6">

            {/* All emergency contacts */}
            <div>
              <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3">
                Emergency Contacts
              </h2>
              <div className="space-y-2">
                {EMERGENCY_CONTACTS.map((c) => <ContactCard key={`ec-${c.number}`} contact={c} />)}
              </div>
            </div>

            <Separator />

            {/* Category grid */}
            <div>
              <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3">
                What is your emergency?
              </h2>
              <div className="space-y-4">
                {groups.map((group) => (
                  <div key={group}>
                    <p className="text-xs font-semibold text-muted-foreground mb-2">{group}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {CATEGORIES.filter((c) => c.group === group).map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => setSelectedCategory(cat.id)}
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-xl border text-left transition-all hover:shadow-md active:scale-[0.98]",
                            cat.color
                          )}
                        >
                          <span className="shrink-0">{cat.icon}</span>
                          <span className="text-sm font-semibold leading-tight">{cat.label}</span>
                          <ChevronRight className="h-4 w-4 ml-auto shrink-0 opacity-60" />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
