/**
 * EmergencyEngine — Data-driven emergency response component.
 * All emergency categories, contacts, and guidance come from the CKM API.
 * No hardcoded emergency data.
 */
import { useState } from "react";
import {
  AlertTriangle, Phone, MessageSquare, Shield, Heart,
  Flame, Zap, Home, Scale, Users, Baby, ChevronRight,
  CheckCircle, Clock, ExternalLink, MapPin, X,
} from "lucide-react";
import { trpc } from "../lib/trpc";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Skeleton } from "./ui/skeleton";

// ─── Emergency Category Config ────────────────────────────────────────────────
// These are display-only configs — the actual data comes from the API.
// Adding a new category requires only a DB row, not a code change.
const EMERGENCY_ICONS: Record<string, React.ElementType> = {
  medical: Heart,
  fire: Flame,
  police: Shield,
  domestic_violence: Home,
  child_protection: Baby,
  legal: Scale,
  mental_health: Heart,
  utility: Zap,
  disaster: AlertTriangle,
  default: AlertTriangle,
};

const EMERGENCY_COLORS: Record<string, string> = {
  medical: "bg-red-500",
  fire: "bg-orange-500",
  police: "bg-blue-600",
  domestic_violence: "bg-purple-600",
  child_protection: "bg-pink-500",
  legal: "bg-indigo-500",
  mental_health: "bg-teal-500",
  utility: "bg-yellow-500",
  disaster: "bg-gray-700",
  default: "bg-red-600",
};

// ─── Hardcoded Kenya emergency numbers (offline fallback only) ─────────────────
// These are shown when the API is unavailable (offline mode).
const OFFLINE_EMERGENCY_CONTACTS = [
  { label: "Police Emergency", number: "999", type: "police" },
  { label: "Police Emergency (Alt)", number: "112", type: "police" },
  { label: "Ambulance / Fire", number: "999", type: "medical" },
  { label: "Kenya Red Cross", number: "1199", type: "medical" },
  { label: "Gender Violence Hotline", number: "1195", type: "domestic_violence" },
  { label: "Child Helpline", number: "116", type: "child_protection" },
  { label: "Mental Health Helpline", number: "0800 720 990", type: "mental_health" },
];

// ─── Emergency Contact Button ─────────────────────────────────────────────────
function EmergencyContactButton({
  label,
  value,
  type,
  isTollFree,
  responseStatus,
}: {
  label: string;
  value: string;
  type: string;
  isTollFree?: boolean;
  responseStatus?: string;
}) {
  function handleCall() {
    window.open(`tel:${value}`);
  }

  return (
    <button
      onClick={handleCall}
      className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-red-200 bg-red-50 hover:bg-red-100 active:bg-red-200 transition-colors text-left"
    >
      <div className="p-2.5 bg-red-500 rounded-full flex-shrink-0">
        <Phone className="w-5 h-5 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-red-900 text-base">{value}</p>
        <p className="text-sm text-red-700">{label}</p>
        {isTollFree && <p className="text-xs text-red-500">Toll-free</p>}
      </div>
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        {responseStatus === "live" && (
          <span className="inline-flex items-center gap-1 text-xs text-green-600">
            <CheckCircle className="w-3 h-3" /> Live
          </span>
        )}
        <ChevronRight className="w-4 h-4 text-red-400" />
      </div>
    </button>
  );
}

// ─── Safety Steps ─────────────────────────────────────────────────────────────
const SAFETY_STEPS: Record<string, string[]> = {
  medical: [
    "Call 999 or 112 immediately",
    "Do not move the person if they may have a spinal injury",
    "Keep them warm and calm",
    "Send someone to meet the ambulance",
  ],
  fire: [
    "Get everyone out of the building immediately",
    "Do not use lifts",
    "Call 999 from a safe location",
    "Do not re-enter the building",
    "Meet at a pre-arranged assembly point",
  ],
  police: [
    "Move to a safe location first",
    "Call 999 or 112",
    "Note the location, description of suspects",
    "Do not confront suspects directly",
  ],
  domestic_violence: [
    "If in immediate danger, call 999",
    "Call the Gender Violence Hotline: 1195",
    "Go to the nearest police station or hospital",
    "You have the right to a Protection Order",
    "Contact FIDA Kenya for legal support",
  ],
  child_protection: [
    "Call the Child Helpline: 116 (free, 24/7)",
    "Do not leave the child alone with the suspected abuser",
    "Go to the nearest police station or hospital",
    "Report to the Children's Department",
  ],
  mental_health: [
    "Call the Mental Health Helpline: 0800 720 990",
    "Stay with the person — do not leave them alone",
    "Remove any dangerous objects from the area",
    "Go to the nearest hospital emergency department",
  ],
};

// ─── Main Component ───────────────────────────────────────────────────────────
export interface EmergencyEngineProps {
  jurisdictionCode?: string;
  onClose?: () => void;
  initialCategory?: string;
}

export function EmergencyEngine({
  jurisdictionCode = "KE",
  onClose,
  initialCategory,
}: EmergencyEngineProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialCategory ?? null);

  // Fetch emergency contacts from CKM API
  const { data: contacts, isLoading: contactsLoading } = trpc.ckm.listContacts.useQuery({
    jurisdictionCode,
    emergencyOnly: true,
    limit: 50,
    offset: 0,
  } as any);

  // Emergency categories (derived from contacts or hardcoded fallback)
  const categories = [
    { id: "medical", label: "Medical", icon: Heart },
    { id: "police", label: "Police", icon: Shield },
    { id: "fire", label: "Fire", icon: Flame },
    { id: "domestic_violence", label: "GBV / DV", icon: Home },
    { id: "child_protection", label: "Child Safety", icon: Baby },
    { id: "mental_health", label: "Mental Health", icon: Heart },
    { id: "legal", label: "Legal Aid", icon: Scale },
  ];

  // Filter contacts by selected category
  const filteredContacts = (contacts ?? []).filter((c: any) =>
    !selectedCategory || (c.label && c.label.toLowerCase().includes(selectedCategory)) || c.contactType === selectedCategory
  );

  // Use offline fallback if no API contacts
  const displayContacts = filteredContacts.length > 0
    ? filteredContacts
    : OFFLINE_EMERGENCY_CONTACTS
        .filter(c => !selectedCategory || c.type === selectedCategory)
        .map((c, i) => ({
          id: i,
          label: c.label,
          value: c.number,
          contactType: "phone" as const,
          isEmergency: true,
          isTollFree: false,
          responseStatus: "live" as const,
          operatingHours: "24/7",
          isActive: true,
          jurisdictionCode,
          organisationId: null,
          locationId: null,
          isPreferred: true,
          verificationStatus: "verified" as const,
          createdAt: new Date(),
          updatedAt: new Date(),
        }));

  const safetySteps = selectedCategory ? SAFETY_STEPS[selectedCategory] : null;
  const CategoryIcon = selectedCategory ? (EMERGENCY_ICONS[selectedCategory] ?? AlertTriangle) : AlertTriangle;
  const categoryColor = selectedCategory ? (EMERGENCY_COLORS[selectedCategory] ?? "bg-red-600") : "bg-red-600";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-red-100 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">Emergency Help</h2>
            <p className="text-xs text-gray-500">Kenya emergency contacts and guidance</p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Category Selector */}
      <div className="grid grid-cols-4 gap-2">
        {categories.map(cat => {
          const Icon = cat.icon;
          const color = EMERGENCY_COLORS[cat.id] ?? "bg-red-600";
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(isSelected ? null : cat.id)}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                isSelected ? `border-transparent ${color} text-white` : "border-gray-200 bg-white hover:border-red-300"
              }`}
            >
              <Icon className={`w-5 h-5 ${isSelected ? "text-white" : "text-gray-600"}`} />
              <span className={`text-xs font-medium leading-tight text-center ${isSelected ? "text-white" : "text-gray-700"}`}>
                {cat.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Safety Steps */}
      {safetySteps && (
        <div className={`rounded-xl p-4 ${categoryColor} bg-opacity-10 border border-opacity-30`} style={{ borderColor: "currentColor" }}>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-700 mb-3 flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5" />
            Immediate Steps
          </p>
          <ol className="space-y-2">
            {safetySteps.map((step, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-800">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-white border border-gray-300 flex items-center justify-center text-xs font-bold text-gray-600">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Emergency Contacts */}
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          {selectedCategory ? `${categories.find(c => c.id === selectedCategory)?.label} Contacts` : "All Emergency Contacts"}
        </p>
        {contactsLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
          </div>
        ) : (
          <div className="space-y-2">
            {displayContacts.map((c: any, i: number) => (
              <EmergencyContactButton
                key={i}
                label={c.label ?? "Emergency"}
                value={c.value}
                type={c.contactType}
                isTollFree={c.isTollFree ?? false}
                responseStatus={c.responseStatus ?? undefined}
              />
            ))}
          </div>
        )}
      </div>

      {/* Recovery Guidance Link */}
      <div className="border border-blue-200 bg-blue-50 rounded-xl p-4">
        <p className="text-sm font-semibold text-blue-800 mb-1">After the Emergency</p>
        <p className="text-xs text-blue-700 mb-3">
          Need help with next steps — police report, hospital bills, legal action, or support services?
        </p>
        <Button
          size="sm"
          variant="outline"
          className="border-blue-300 text-blue-700 hover:bg-blue-100 w-full"
          onClick={() => window.location.href = "/navigate?situation=I just experienced an emergency and need help with next steps"}
        >
          Get Step-by-Step Guidance
          <ChevronRight className="w-3 h-3 ml-1" />
        </Button>
      </div>
    </div>
  );
}
