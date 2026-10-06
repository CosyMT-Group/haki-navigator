import { useState, useMemo, useEffect, useCallback } from "react";
import {
  enqueueReport, markSubmitting, markSubmitted, markFailed, getRetryableReports,
  type QueuedReportPayload,
} from "@/lib/emergencyOfflineQueue";
import { Link, useSearch } from "wouter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import {
  Phone, MessageCircle, AlertTriangle, ChevronRight,
  Shield, Heart, Flame, Droplets, UserX,
  Baby, Home, Brain, Zap, Building2, Cloud, Car, Wrench,
  Waves, HelpCircle, Users, MapPin,
  Camera, Mic, ArrowLeft, Radio,
  Send, Share2, Upload, Siren, Hospital, Clock,
  CheckCircle2, Loader2, ClipboardList, LogIn, Route, ListChecks, ChevronDown
} from "lucide-react";
import { GuidanceDisclosure } from "@/components/GuidanceDisclosure";
import { useHumanNavigationContract } from "@/hooks/useHumanNavigationContract";
import { useHumanNavigationDisclosureTelemetry } from "@/hooks/useHumanNavigationDisclosureTelemetry";

// Emergency Architecture backend (migrations 0034-0050, server/routers/emergency.ts)
// was built and tested this session with zero frontend consumer -- a
// citizen had no way to actually create a trackable incident/missing-person
// case. This maps the pre-existing static category list to real
// emergencyScenarios.key values so "Report to HAKI" can call the real
// reportIncident/reportMissingPerson procedures. Only categories with a
// genuine, non-forced scenario match are wired -- misclassifying a report's
// dimension type would be its own data-integrity problem, so categories
// without a real match (electrical_hazard, drowning, etc.) keep the
// existing hotline/guidance-only experience rather than a guessed mapping.
// theft/robbery now have real scenarios (migration 0052, added for the
// Institutional Reporting / police-OB feature) -- were missing here purely
// because this map predates that migration, not by design; without this
// entry a citizen selecting "Theft" could never reach that already-tested
// backend flow at all.
const CATEGORY_TO_SCENARIO_KEY: Record<string, string> = {
  fire: "structure_fire",
  flood: "flood",
  building_collapse: "building_collapse",
  gas_leak: "gas_leak",
  accident: "road_traffic_accident",
  medical: "medical_emergency",
  poisoning: "poisoning",
  domestic_violence: "domestic_violence",
  sexual_violence: "sexual_assault",
  human_trafficking: "human_trafficking",
  crime_in_progress: "physical_assault_or_threat",
  mental_health: "mental_health_crisis",
  suicide_intervention: "suicide_self_harm",
  child_protection: "child_abuse",
  theft: "theft",
  robbery: "robbery",
  drowning: "drowning",
  missing_person: "missing_person",
  // "crime" is the real, seeded production category (server/seeds/
  // emergencies.ts -- "Crime & Police Intervention", covering "Robbery,
  // assault, security threats, burglary" per its own description) --
  // distinct from the more granular "crime_in_progress"/"theft"/"robbery"
  // ids above, which only exist in this file's local fallback category
  // list until the live taxonomy is split further. Mapped to "robbery"
  // (not the milder "theft") since the category description leads with
  // it and robbery_response's playbook (migration 0085) is the more
  // safety-critical of the two.
  crime: "robbery",
  // Added (redesign pass, migration 0098): these 6 real, reachable DB
  // categories had no scenario key at all, so there was no "Step 5:
  // Report to HAKI" tab for any of them -- a citizen could not file a
  // trackable case for a road breakdown, utility emergency, water
  // emergency, civil unrest, urgent legal protection, or an unclassified
  // "other" emergency. Each maps to a real emergency_scenarios row
  // (key/label/description only -- no fabricated guidance), verified to
  // exist before wiring this.
  road_breakdown: "road_breakdown",
  utility: "utility",
  water: "water",
  civil_unrest: "civil_unrest",
  legal_aid: "legal_aid",
  other: "other",
};

// Broad category umbrellas that map to several genuinely distinct backend
// scenarios rather than one -- the citizen picks which one applies before
// anything backend-sourced can be shown (Section: "never guess which
// scenario this is"). Confirmed via direct browser testing that
// "Natural Disaster" previously had NO genericScenarioKey mapping at all
// -- selecting it showed hotlines only, with no way to file a report.
const SUB_SCENARIO_BRANCHES: Record<string, Array<{ key: string; label: string; description: string }>> = {
  natural_disaster: [
    { key: "earthquake", label: "Earthquake", description: "Ground shaking, structural damage, aftershocks." },
    { key: "landslide", label: "Landslide", description: "Moving ground, mudslide, or a slope giving way." },
    { key: "explosion", label: "Explosion", description: "A blast, from gas, fuel, chemicals, or another cause." },
  ],
  medical: [
    { key: "cardiac_arrest", label: "Chest Pain / Heart Attack", description: "Severe chest pain, or a person collapsed and not breathing normally." },
    { key: "stroke", label: "Stroke Symptoms", description: "Sudden face drooping, arm weakness, or slurred speech." },
    { key: "unconscious_collapse", label: "Unconscious Person", description: "A person who won't wake up or respond." },
    { key: "overdose", label: "Overdose", description: "Too much of a medication or drug taken." },
    { key: "medical_emergency", label: "Other Medical Emergency", description: "Any other serious medical situation." },
  ],
  crime: [
    { key: "robbery", label: "Robbery / Theft in Progress", description: "Someone is taking property by force or threat, right now or just happened." },
    { key: "physical_assault_or_threat", label: "Assault or Threat", description: "Someone has been physically attacked or threatened." },
    { key: "abduction_kidnapping", label: "Abduction / Kidnapping", description: "A person has been taken against their will." },
    { key: "human_trafficking", label: "Human Trafficking", description: "You suspect someone is being trafficked or exploited." },
    { key: "unlawful_arrest_detention", label: "Unlawful Arrest / Detention", description: "Someone has been arrested or is being held unlawfully." },
    { key: "torture", label: "Torture", description: "Deliberate infliction of severe pain or suffering, by anyone." },
    // Real backend playbooks existed (migration 0088) but these two had no
    // citizen entry point at all before this fix -- not a category, not a
    // branch, genuinely unreachable.
    { key: "enforced_disappearance", label: "Enforced Disappearance", description: "Someone has disappeared under suspicious circumstances." },
    { key: "extrajudicial_killing", label: "Extrajudicial Killing", description: "A suspected unlawful killing, often involving state actors." },
  ],
};

// All five map to the same "missing_person" scenario -- what differs is
// isMinor and the on-screen language, not the underlying case type.
const MISSING_PERSON_CATEGORIES: Record<string, { isMinor: boolean; personLabel: string }> = {
  missing_child: { isMinor: true, personLabel: "child" },
  missing_adult: { isMinor: false, personLabel: "adult" },
  lost_person: { isMinor: false, personLabel: "person" },
  missing_elderly: { isMinor: false, personLabel: "elderly person" },
  missing_dementia: { isMinor: false, personLabel: "person with dementia" },
  // "missing_person" is the real, live taxonomy id (server LEGACY_ID_MAP:
  // "emergency-missing-person" -> "missing_person") -- confirmed via
  // direct browser testing that without this entry, selecting "Missing
  // Person" showed only the generic 4-tab hotline wizard with no way to
  // actually file a report at all (no Step 5, no trackable case). Reuses
  // the exact same MissingChildGuidedWorkflow, which already branches its
  // hotline/wording correctly on isMinor/personLabel.
  missing_person: { isMinor: false, personLabel: "person" },
};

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

interface EmergencyCategoryItem {
  id: string;
  slug: string;
  label: string;
  description?: string | null;
  icon: React.ReactNode;
  iconName: string;
  color: string;
  group: string;
  exampleQuery?: string | null;
  journeyDomain?: string | null;
}

interface GuidanceStep {
  step: number;
  action: string;
  warning?: boolean;
}

const STATIC_CONTACTS: EmergencyContact[] = [
  { name: "Police Emergency", number: "999", tollFree: true, description: "National police emergency line", traffic: "moderate", category: "police" },
  // SHA 922 Lifeline / National Ambulance Dispatch Centre -- launched by
  // President Ruto 2026-08-05, confirmed via news coverage (the-star.co.ke,
  // dawan.africa, radio47.fm, nairobiwire.com, switchtv.ke). Free on every
  // network including with no airtime; a dispatcher takes your location and
  // the emergency's urgency, stays on the line, and sends the nearest of
  // 600+ accredited public/private ambulances nationwide -- covers
  // evacuation and the first 24h of treatment regardless of SHA
  // registration. The real, purpose-built number for "I need an ambulance,"
  // listed first since that is the single most common emergency reason.
  { name: "922 Ambulance Lifeline", number: "922", tollFree: true, description: "National Ambulance Dispatch Centre — free, dispatches the nearest of 600+ ambulances", traffic: "low", category: "medical" },
  { name: "Ambulance / Emergency", number: "112", tollFree: true, description: "Multi-agency emergency response", traffic: "low", category: "medical" },
  { name: "Kenya Red Cross", number: "1199", tollFree: true, whatsapp: "+254703037000", description: "Disaster response & ambulance rescue", traffic: "low", category: "rescue" },
  { name: "NLAS Legal Aid", number: "0800 720 640", tollFree: true, description: "Free legal assistance", traffic: "low", category: "legal" },
  { name: "Childline Kenya", number: "116", tollFree: true, description: "Child protection & missing child hotline", traffic: "low", category: "child" },
  { name: "GBV Hotline", number: "1195", tollFree: true, whatsapp: "+254719638006", description: "Gender-based violence support", traffic: "moderate", category: "gbv" },
  { name: "Mental Health Helpline", number: "0800 723 253", tollFree: true, description: "Befrienders Kenya — crisis support", traffic: "low", category: "mental" },
  { name: "Fire Brigade Nairobi", number: "020 222 2181", tollFree: false, description: "Nairobi City County fire services", traffic: "unknown", category: "fire" },
  { name: "NTSA Road Rescue", number: "0800 723 723", tollFree: true, description: "Road traffic accident response", traffic: "low", category: "road" },
  { name: "Poison Control (KNH)", number: "020 272 6300", tollFree: false, description: "KNH Poison Information Centre", traffic: "unknown", category: "medical" },
  { name: "DCI Hotline", number: "0800 722 203", tollFree: true, description: "Directorate of Criminal Investigations", traffic: "low", category: "crime" },
  { name: "Disaster Operations Centre", number: "020 2210101", tollFree: false, description: "National Disaster Management Unit", traffic: "low", category: "disaster" },
];

function getCategoryIcon(iconName: string) {
  switch (iconName) {
    case "car":
    case "car-crash":
      return <Car className="h-5 w-5" />;
    case "heart":
      return <Heart className="h-5 w-5" />;
    case "flame":
      return <Flame className="h-5 w-5" />;
    case "droplets":
    case "waves":
      return <Waves className="h-5 w-5" />;
    case "cloud":
      return <Cloud className="h-5 w-5" />;
    case "building-2":
      return <Building2 className="h-5 w-5" />;
    case "shield":
      return <Shield className="h-5 w-5" />;
    case "home":
      return <Home className="h-5 w-5" />;
    case "baby":
      return <Baby className="h-5 w-5" />;
    case "user-search":
    case "users":
      return <Users className="h-5 w-5" />;
    case "brain":
      return <Brain className="h-5 w-5" />;
    case "zap":
      return <Zap className="h-5 w-5" />;
    case "siren":
      return <Siren className="h-5 w-5" />;
    case "hospital":
      return <Hospital className="h-5 w-5" />;
    default:
      return <AlertTriangle className="h-5 w-5" />;
  }
}

// ─── Complete list of 29 Emergency Categories with grouped hierarchy ───
const ALL_EMERGENCY_CATEGORIES: EmergencyCategoryItem[] = [
  // Fire & Disaster
  { id: "fire", slug: "emergency-fire", label: "Fire", icon: <Flame className="h-5 w-5" />, iconName: "flame", color: "bg-orange-100 text-orange-700 border-orange-200", group: "Fire & Disaster" },
  { id: "flood", slug: "emergency-flood", label: "Flood", icon: <Waves className="h-5 w-5" />, iconName: "waves", color: "bg-blue-100 text-blue-700 border-blue-200", group: "Fire & Disaster" },
  { id: "building_collapse", slug: "emergency-building-collapse", label: "Building Collapse", icon: <Building2 className="h-5 w-5" />, iconName: "building-2", color: "bg-stone-100 text-stone-700 border-stone-200", group: "Fire & Disaster" },
  { id: "gas_leak", slug: "emergency-gas-leak", label: "Gas Leak", icon: <Zap className="h-5 w-5" />, iconName: "zap", color: "bg-amber-100 text-amber-700 border-amber-200", group: "Fire & Disaster" },
  { id: "electrical_hazard", slug: "emergency-electrical-hazard", label: "Electrical Hazard", icon: <Zap className="h-5 w-5" />, iconName: "zap", color: "bg-yellow-100 text-yellow-700 border-yellow-200", group: "Fire & Disaster" },
  { id: "drowning", slug: "emergency-drowning", label: "Drowning", icon: <Waves className="h-5 w-5" />, iconName: "waves", color: "bg-cyan-100 text-cyan-700 border-cyan-200", group: "Fire & Disaster" },
  { id: "disaster_response", slug: "emergency-disaster-response", label: "Disaster Response", icon: <Cloud className="h-5 w-5" />, iconName: "cloud", color: "bg-slate-100 text-slate-700 border-slate-200", group: "Fire & Disaster" },

  // Medical & Trauma
  { id: "accident", slug: "emergency-accident", label: "Road Accident", icon: <Car className="h-5 w-5" />, iconName: "car", color: "bg-red-100 text-red-700 border-red-200", group: "Medical & Trauma" },
  { id: "medical", slug: "emergency-medical", label: "Medical Emergency", icon: <Heart className="h-5 w-5" />, iconName: "heart", color: "bg-rose-100 text-rose-700 border-rose-200", group: "Medical & Trauma" },
  { id: "poisoning", slug: "emergency-poisoning", label: "Poisoning", icon: <AlertTriangle className="h-5 w-5" />, iconName: "alert-triangle", color: "bg-purple-100 text-purple-700 border-purple-200", group: "Medical & Trauma" },
  { id: "burns", slug: "emergency-burns", label: "Burns", icon: <Flame className="h-5 w-5" />, iconName: "flame", color: "bg-rose-100 text-rose-700 border-rose-200", group: "Medical & Trauma" },
  { id: "animal_attack", slug: "emergency-animal-attack", label: "Animal Attack", icon: <AlertTriangle className="h-5 w-5" />, iconName: "alert-triangle", color: "bg-amber-100 text-amber-700 border-amber-200", group: "Medical & Trauma" },

  // Child & Family Protection
  { id: "missing_child", slug: "emergency-missing-child", label: "Missing Child", icon: <Baby className="h-5 w-5" />, iconName: "baby", color: "bg-teal-100 text-teal-700 border-teal-200", group: "Child & Family Protection" },
  { id: "missing_adult", slug: "emergency-missing-adult", label: "Missing Adult", icon: <UserX className="h-5 w-5" />, iconName: "user-search", color: "bg-teal-100 text-teal-700 border-teal-200", group: "Child & Family Protection" },
  { id: "lost_person", slug: "emergency-lost-person", label: "Lost Person", icon: <MapPin className="h-5 w-5" />, iconName: "user-search", color: "bg-teal-100 text-teal-700 border-teal-200", group: "Child & Family Protection" },
  { id: "found_child", slug: "emergency-found-child", label: "Found Child", icon: <Baby className="h-5 w-5" />, iconName: "baby", color: "bg-emerald-100 text-emerald-700 border-emerald-200", group: "Child & Family Protection" },
  { id: "missing_elderly", slug: "emergency-missing-elderly", label: "Missing Elderly Person", icon: <Users className="h-5 w-5" />, iconName: "users", color: "bg-indigo-100 text-indigo-700 border-indigo-200", group: "Child & Family Protection" },
  { id: "missing_dementia", slug: "emergency-missing-dementia", label: "Missing Person with Dementia", icon: <Users className="h-5 w-5" />, iconName: "users", color: "bg-purple-100 text-purple-700 border-purple-200", group: "Child & Family Protection" },
  { id: "child_protection", slug: "emergency-child-protection", label: "Child Protection", icon: <Baby className="h-5 w-5" />, iconName: "baby", color: "bg-pink-100 text-pink-700 border-pink-200", group: "Child & Family Protection" },
  { id: "human_trafficking", slug: "emergency-human-trafficking", label: "Human Trafficking", icon: <Shield className="h-5 w-5" />, iconName: "shield", color: "bg-violet-100 text-violet-700 border-violet-200", group: "Child & Family Protection" },

  // Violence, Crime & Public Safety
  { id: "domestic_violence", slug: "emergency-domestic-violence", label: "Domestic Violence", icon: <Home className="h-5 w-5" />, iconName: "home", color: "bg-pink-100 text-pink-700 border-pink-200", group: "Violence & Public Safety" },
  { id: "sexual_violence", slug: "emergency-sexual-violence", label: "Sexual Violence (SGBV)", icon: <Shield className="h-5 w-5" />, iconName: "shield", color: "bg-rose-100 text-rose-700 border-rose-200", group: "Violence & Public Safety" },
  { id: "crime_in_progress", slug: "emergency-crime-in-progress", label: "Crime in Progress", icon: <Siren className="h-5 w-5" />, iconName: "siren", color: "bg-red-100 text-red-700 border-red-200", group: "Violence & Public Safety" },
  { id: "theft", slug: "emergency-theft", label: "Theft", icon: <Shield className="h-5 w-5" />, iconName: "shield", color: "bg-slate-100 text-slate-700 border-slate-200", group: "Violence & Public Safety" },
  { id: "robbery", slug: "emergency-robbery", label: "Robbery", icon: <Siren className="h-5 w-5" />, iconName: "siren", color: "bg-red-100 text-red-700 border-red-200", group: "Violence & Public Safety" },
  { id: "terror_incident", slug: "emergency-terror-incident", label: "Terror Incident", icon: <Siren className="h-5 w-5" />, iconName: "siren", color: "bg-red-100 text-red-700 border-red-200", group: "Violence & Public Safety" },
  { id: "public_disorder", slug: "emergency-public-disorder", label: "Public Disorder", icon: <AlertTriangle className="h-5 w-5" />, iconName: "alert-triangle", color: "bg-amber-100 text-amber-700 border-amber-200", group: "Violence & Public Safety" },

  // Mental Health & Intervention
  { id: "mental_health", slug: "emergency-mental-health", label: "Mental Health Crisis", icon: <Brain className="h-5 w-5" />, iconName: "brain", color: "bg-violet-100 text-violet-700 border-violet-200", group: "Mental Health" },
  { id: "suicide_intervention", slug: "emergency-suicide-intervention", label: "Suicide Intervention", icon: <Heart className="h-5 w-5" />, iconName: "heart", color: "bg-purple-100 text-purple-700 border-purple-200", group: "Mental Health" },
];

const CATEGORY_GUIDANCE: Record<string, {
  contacts: string[];
  guidance: GuidanceStep[];
  evidenceNote: string;
}> = {
  accident: {
    contacts: ["police", "medical", "road"],
    guidance: [
      { step: 1, action: "Call 999 or 112 immediately — state your location and number of injured victims." },
      { step: 2, action: "Do NOT move injured persons unless there is an immediate threat of fire or explosion.", warning: true },
      { step: 3, action: "Assess injuries: Check for responsiveness, airway, severe bleeding, and fractures." },
      { step: 4, action: "Apply direct pressure to heavy bleeding wounds using clean cloth." },
      { step: 5, action: "Select receiving hospital and notify ER before arrival to prepare trauma bay." },
      { step: 6, action: "Log police station name and OB Number for casualty record and insurance." },
    ],
    evidenceNote: "Photos of vehicle positions, road conditions, and damage are crucial for police OB entry and insurance claims. Only take photos if it is safe to do so.",
  },
  missing_child: {
    contacts: ["child", "police"],
    guidance: [
      { step: 1, action: "Call Childline Kenya: 116 (toll-free) immediately." },
      { step: 2, action: "Report to nearest Police Station immediately to obtain an Occurrence Book (OB) Number." },
      { step: 3, action: "Check immediate vicinity: water bodies, nearby roads, neighbour houses, and school routes." },
      { step: 4, action: "Upload a recent clear photo of the child to trigger local community alerts." },
      { step: 5, action: "Activate staged alert broadcast: initial 2 km radius expansion, scaling up to sub-county & county level." },
      { step: 6, action: "Coordinate volunteer search parties and check nearby pediatric emergency rooms." },
    ],
    evidenceNote: "Provide a clear recent photograph, exact height, weight, hair type, and clothing details when filing the OB report.",
  },
  fire: {
    contacts: ["fire", "police"],
    guidance: [
      { step: 1, action: "Call 020 222 2181 or 999 immediately. State fire type (chemical, structural, electrical)." },
      { step: 2, action: "Evacuate immediately — crawl low under smoke.", warning: true },
      { step: 3, action: "Do NOT use lifts or re-enter burning buildings.", warning: true },
      { step: 4, action: "For electrical fires, cut off main breaker if safe to reach." },
    ],
    evidenceNote: "Take photographs from safe assembly points after evacuation.",
  },
  // Previously, every category below silently fell back to this file's
  // "accident" guidance -- road-trauma triage steps shown for domestic
  // violence, suicide intervention, human trafficking, and more. That
  // fallback is now removed (see CATEGORY_GUIDANCE lookup below); these
  // are real, added entries for the categories where showing NO steps at
  // all would be a worse outcome than a small set of standard,
  // universally-taught safety-first steps. Deliberately conservative:
  // no invented clinical/legal protocol, no new facility names or phone
  // numbers -- every contact referenced already exists in this file's
  // vetted STATIC_CONTACTS list.
  domestic_violence: {
    contacts: ["gbv", "domestic_violence", "police"],
    guidance: [
      { step: 1, action: "If you are in immediate danger, get to a safe location first — a neighbour, relative, or public place." },
      { step: 2, action: "Call the GBV Hotline: 1195 (toll-free) for confidential support and safe-shelter referral." },
      { step: 3, action: "Call 999 or 112 if there is an immediate physical threat.", warning: true },
      { step: 4, action: "If safe to do so, keep any evidence (messages, injuries, damaged property) — do not confront the person yourself.", warning: true },
      { step: 5, action: "Seek medical attention for any injuries, even if they seem minor." },
    ],
    evidenceNote: "Photos of injuries or damage, and saved messages, can support a protection order — only collect these if it is safe to do so.",
  },
  sexual_violence: {
    contacts: ["gbv", "domestic_violence", "police", "medical"],
    guidance: [
      { step: 1, action: "Get to a safe location first." },
      { step: 2, action: "Call the GBV Hotline: 1195 (toll-free) for confidential support and guidance on next steps." },
      { step: 3, action: "Seek medical care as soon as possible — timing matters for both health and evidence.", warning: true },
      { step: 4, action: "If possible, avoid washing, changing clothes, or cleaning up before a medical exam, so evidence is preserved — your safety and wellbeing still come first.", warning: true },
      { step: 5, action: "Report to the nearest police station when you are ready; a GBV Hotline counsellor can help you through this." },
    ],
    evidenceNote: "A medical exam soon after the incident can both treat you and preserve evidence — the GBV Hotline (1195) can guide you to a facility equipped for this.",
  },
  mental_health: {
    contacts: ["mental", "mental_health"],
    guidance: [
      { step: 1, action: "If there is immediate danger to life, call 999 or 112.", warning: true },
      { step: 2, action: "Call the Mental Health Helpline: 0800 723 253 (toll-free) — Befrienders Kenya crisis support." },
      { step: 3, action: "Stay with the person if it is safe to do so, and speak calmly." },
      { step: 4, action: "Remove access to anything that could be used for immediate self-harm, if you can do so safely." },
      { step: 5, action: "Encourage — don't force — professional follow-up care after the immediate crisis passes." },
    ],
    evidenceNote: "No evidence collection applies here — focus on the person's immediate safety and getting them connected to support.",
  },
  suicide_intervention: {
    contacts: ["mental", "mental_health"],
    guidance: [
      { step: 1, action: "If there is immediate danger to life, call 999 or 112.", warning: true },
      { step: 2, action: "Call the Mental Health Helpline: 0800 723 253 (toll-free) — Befrienders Kenya crisis support, immediately." },
      { step: 3, action: "Do not leave the person alone if you can safely stay with them.", warning: true },
      { step: 4, action: "Remove access to means of self-harm if you can do so safely." },
      { step: 5, action: "Listen without judgment — you do not need to have the answers, just help them reach real support." },
    ],
    evidenceNote: "No evidence collection applies here — focus on the person's immediate safety and getting them connected to support.",
  },
  human_trafficking: {
    contacts: ["crime", "police"],
    guidance: [
      { step: 1, action: "Do not confront suspected traffickers directly — this can endanger the victim and yourself.", warning: true },
      { step: 2, action: "Call the DCI Hotline: 0800 722 203 (toll-free) to report what you've seen." },
      { step: 3, action: "Note identifying details safely if possible: location, vehicle, description — only if it does not put you at risk." },
      { step: 4, action: "If a victim is in immediate danger, call 999 or 112.", warning: true },
    ],
    evidenceNote: "Details you note safely (time, place, descriptions) help investigators — never attempt to intervene directly.",
  },
  child_protection: {
    contacts: ["child", "missing_child", "police"],
    guidance: [
      { step: 1, action: "If a child is in immediate danger, call 999 or 112.", warning: true },
      { step: 2, action: "Call Childline Kenya: 116 (toll-free) to report concerns about a child's safety." },
      { step: 3, action: "Do not confront a suspected abuser directly — report to the police or Childline instead.", warning: true },
      { step: 4, action: "Report to the nearest police station to obtain an Occurrence Book (OB) Number." },
    ],
    evidenceNote: "Note dates, locations, and what was observed as soon as possible — Childline (116) can advise on next steps.",
  },
  // Added alongside the specialized guided-workflow widgets above (Fire/
  // Flood/Gas Leak/Building Collapse/Robbery/Drowning) so these categories
  // stop falling into the honest "no detailed guidance yet" state. Sourced
  // the same way as the existing entries: safety-first, universally-taught
  // steps only, no invented clinical specifics.
  flood: {
    contacts: ["disaster", "rescue"],
    guidance: [
      { step: 1, action: "Call Kenya Red Cross: 1199 (toll-free) for disaster response and rescue." },
      { step: 2, action: "Move to higher ground as early as possible.", warning: true },
      { step: 3, action: "Never walk or drive through moving water, even if it looks shallow.", warning: true },
      { step: 4, action: "Avoid contact with electrical equipment if standing in or near water.", warning: true },
      { step: 5, action: "If someone is in fast water, throw them something that floats rather than entering the water yourself." },
    ],
    evidenceNote: "Photos of water levels and access routes help responders plan — only take them from a safe, dry position.",
  },
  gas_leak: {
    contacts: ["fire", "rescue"],
    guidance: [
      { step: 1, action: "Call 999 or the Fire Brigade: 020 222 2181 immediately." },
      { step: 2, action: "Do not switch any electrical switches, use a phone, or light a flame inside the building.", warning: true },
      { step: 3, action: "Evacuate the building and move well away from it.", warning: true },
      { step: 4, action: "Only shut off a gas valve yourself if you know how and it is safe to reach." },
      { step: 5, action: "Wait outside for the fire service or utility provider — do not go back in.", warning: true },
    ],
    evidenceNote: "Note the suspected source of the leak if known — this helps the utility provider and fire service respond faster.",
  },
  building_collapse: {
    contacts: ["rescue", "disaster"],
    guidance: [
      { step: 1, action: "Call Kenya Red Cross: 1199 (toll-free) for search and rescue." },
      { step: 2, action: "Keep everyone away from the collapse zone — further collapse is possible.", warning: true },
      { step: 3, action: "Do not attempt to enter the structure or move debris yourself.", warning: true },
      { step: 4, action: "If you can safely hear or see a trapped person, note their approximate location for responders." },
      { step: 5, action: "Watch for nearby hazards: gas, electrical lines, or leaning structures." },
    ],
    evidenceNote: "Photos of the structure from a safe distance help rescue teams plan their approach.",
  },
  // "crime" is the real, seeded production category id (see
  // CATEGORY_TO_SCENARIO_KEY's own comment above) -- identical content to
  // "robbery" below since it maps to the same scenario/playbook; kept as a
  // separate key rather than a lookup fallback so CATEGORY_GUIDANCE stays
  // a plain, directly-indexed record like every other entry here.
  crime: {
    contacts: ["crime", "police"],
    guidance: [
      { step: 1, action: "Call 999 or 112 immediately." },
      { step: 2, action: "Do not resist or confront an armed or threatening offender — your safety comes first.", warning: true },
      { step: 3, action: "Move to a safe location as soon as you can do so without drawing attention." },
      { step: 4, action: "If it is not safe to speak, stay on the line — the operator can still dispatch help.", warning: true },
      { step: 5, action: "Once safe, avoid touching or moving anything at the scene until police arrive." },
      { step: 6, action: "Report to the nearest police station to obtain an Occurrence Book (OB) Number." },
    ],
    evidenceNote: "Note the offender's description, direction of flight, and any vehicle only if it is safe to do so.",
  },
  robbery: {
    contacts: ["crime", "police"],
    guidance: [
      { step: 1, action: "Call 999 or 112 immediately." },
      { step: 2, action: "Do not resist or confront an armed or threatening offender — your safety comes first.", warning: true },
      { step: 3, action: "Move to a safe location as soon as you can do so without drawing attention." },
      { step: 4, action: "If it is not safe to speak, stay on the line — the operator can still dispatch help.", warning: true },
      { step: 5, action: "Once safe, avoid touching or moving anything at the scene until police arrive." },
      { step: 6, action: "Report to the nearest police station to obtain an Occurrence Book (OB) Number." },
    ],
    evidenceNote: "Note the offender's description, direction of flight, and any vehicle only if it is safe to do so.",
  },
  crime_in_progress: {
    contacts: ["crime", "police"],
    guidance: [
      { step: 1, action: "Call 999 or 112 immediately." },
      { step: 2, action: "Do not intervene directly — your safety comes first.", warning: true },
      { step: 3, action: "Move to a safe location if you are at risk." },
      { step: 4, action: "If it is not safe to speak, stay on the line — the operator can still dispatch help.", warning: true },
    ],
    evidenceNote: "Note what you saw only if it is safe to do so — location, time, and description help responders and investigators.",
  },
  drowning: {
    contacts: ["rescue", "medical"],
    guidance: [
      { step: 1, action: "Call 112 or Kenya Red Cross: 1199 (toll-free) immediately." },
      { step: 2, action: "If the person is still in the water and you are not a trained rescuer, throw a flotation object rather than entering the water.", warning: true },
      { step: 3, action: "Once out of the water, check whether they are breathing normally." },
      { step: 4, action: "If not breathing normally, begin CPR immediately and continue until help arrives.", warning: true },
      { step: 5, action: "Remove wet clothing if possible and keep the person warm." },
    ],
    evidenceNote: "Get medical attention even if the person seems to recover — complications can appear hours later.",
  },
};

// Every remaining category still gets routed to its real, correct hotline
// (via relevantContacts below), even without a full CATEGORY_GUIDANCE
// entry -- this only fixes which existing STATIC_CONTACTS/DB contact
// category tags are considered relevant. It intentionally does not
// invent step-by-step guidance for categories like burns, poisoning, or
// electrical hazards, where wrong specifics could cause real harm; those
// categories show an honest "no detailed guidance yet" state instead.
const CATEGORY_CONTACT_HINTS: Record<string, string[]> = {
  flood: ["disaster", "rescue"],
  building_collapse: ["rescue", "disaster"],
  gas_leak: ["fire", "rescue"],
  electrical_hazard: ["fire", "rescue"],
  drowning: ["rescue", "medical"],
  disaster_response: ["disaster", "rescue"],
  medical: ["medical"],
  poisoning: ["medical"],
  burns: ["medical", "fire"],
  animal_attack: ["medical"],
  missing_adult: ["child", "missing_child", "crime", "police"],
  lost_person: ["child", "missing_child", "crime", "police"],
  found_child: ["child", "missing_child", "crime", "police"],
  missing_elderly: ["child", "missing_child", "crime", "police"],
  missing_dementia: ["child", "missing_child", "crime", "police", "medical"],
  crime_in_progress: ["crime", "police"],
  theft: ["crime", "police"],
  robbery: ["crime", "police"],
  terror_incident: ["crime", "police"],
  public_disorder: ["crime", "police"],
  // Added (redesign pass): these 5 real, reachable DB categories had no
  // entry at all, so they fell through to `contacts.slice(0,5)` --
  // live-confirmed on road_breakdown showing "NLAS Legal Aid" and generic
  // police/ambulance numbers for a car breakdown, with the real, already-
  // seeded "NTSA Road Rescue" contact (category "road") never surfacing.
  road_breakdown: ["road"],
  utility: ["fire", "rescue"],
  water: ["disaster", "rescue"],
  civil_unrest: ["crime", "police"],
  legal_aid: ["legal"],
};

// ─── Real, admin-approved public alerts (draftPublicAlert -> approvePublicAlert,
// server/routers/emergency.ts) had no citizen-facing surface at all -- the
// entire broadcast half of the public-alerts feature was invisible. This
// is the missing display side: real, currently-published, non-expired
// alerts only (listPublicAlerts already filters status='published' and
// expiresAt in the future -- nothing here is simulated or pre-filtered
// client-side).
function PublicAlertsBanner() {
  const { data: alerts } = trpc.emergency.listPublicAlerts.useQuery();
  if (!alerts || alerts.length === 0) return null;
  return (
    <div className="space-y-2">
      {alerts.map((a) => (
        <div key={a.id} className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 flex items-start gap-3">
          <Siren className="h-5 w-5 text-red-600 shrink-0 mt-0.5 animate-pulse" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-red-700 dark:text-red-400">{a.title}</p>
            <p className="text-xs text-foreground mt-0.5">{a.message}</p>
            <p className="text-[10px] text-muted-foreground mt-1.5 flex items-center gap-2 flex-wrap">
              {a.generalArea && <span>{a.generalArea}</span>}
              {a.publishedAt && <span>Published {new Date(a.publishedAt).toLocaleString()}</span>}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Real incident reporting: creates an actual, trackable incident via
// server/routers/emergency.ts's reportIncident (publicProcedure -- GBV and
// child-safety scenarios need a non-forced-login path, matching that
// procedure's own precedent). Anonymous reporters get a reference number
// to save; logged-in reporters get it saved to "My Emergency Reports"
// automatically since reportIncident sets reportedByUserId from ctx.user.
function ReportToHakiPanel({ scenarioKey, initialDescription }: { scenarioKey: string; initialDescription?: string }) {
  const { isAuthenticated } = useAuth();
  const { data: scenarios } = trpc.emergency.listScenarios.useQuery();
  const scenario = scenarios?.find((s) => s.key === scenarioKey);

  const [description, setDescription] = useState(initialDescription ?? "");
  // Real automation, not a claim: the critical questions a citizen already
  // answered above (EmergencyCaseFlow) auto-draft this description instead
  // of asking them to retype what they just said. Stops syncing the moment
  // they edit it themselves -- their words always win over the draft.
  const [descriptionEdited, setDescriptionEdited] = useState(false);
  useEffect(() => {
    if (!descriptionEdited && initialDescription !== undefined) setDescription(initialDescription);
  }, [initialDescription, descriptionEdited]);
  const [locationDescription, setLocationDescription] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [submitted, setSubmitted] = useState<{ incidentId: number; dimensionId: number | null } | null>(null);
  const [showMoreLocation, setShowMoreLocation] = useState(false);
  const [landmark, setLandmark] = useState("");
  const [road, setRoad] = useState("");
  const [county, setCounty] = useState("");
  // Offline-first submission state (Section 19): never collapsed into a
  // single "done" the moment something is written to disk. "waiting"
  // means saved locally but not yet confirmed by the server -- shown
  // honestly as its own state, not as "sent".
  const [pendingState, setPendingState] = useState<"idle" | "waiting" | "retry_failed">("idle");

  const reportMutation = trpc.emergency.reportIncident.useMutation();
  const retryMutation = trpc.emergency.reportIncident.useMutation();

  // Flushes any report saved locally (this session or a prior one that
  // never reached the server) whenever the panel mounts or the device
  // regains connectivity. A report is never lost just because the tab was
  // closed before the network call succeeded.
  const flushQueue = useCallback(async () => {
    const retryable = getRetryableReports();
    for (const entry of retryable) {
      markSubmitting(entry.localId);
      try {
        const result = await retryMutation.mutateAsync({ ...entry.payload, idempotencyKey: entry.idempotencyKey } as any);
        markSubmitted(entry.localId, result.incident.id);
        if (entry.payload.scenarioId === scenario?.id) {
          setSubmitted({ incidentId: result.incident.id, dimensionId: result.dimension?.id ?? null });
          setPendingState("idle");
        }
      } catch (e: any) {
        markFailed(entry.localId, e?.message || "Could not reach the server");
      }
    }
  }, [retryMutation, scenario?.id]);

  useEffect(() => {
    flushQueue();
    window.addEventListener("online", flushQueue);
    const interval = window.setInterval(flushQueue, 20000);
    return () => {
      window.removeEventListener("online", flushQueue);
      window.clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Post-submission acknowledgment tracking (Section 19's "Submitted" ->
  // "Acknowledged" distinction). Only for signed-in reporters -- getIncident
  // requires authorization, same as My Emergency Reports already does; an
  // anonymous reporter still gets their reference number, just not a live
  // status feed (honest given there's no verified identity to authorize
  // showing case detail to).
  const { data: liveIncident } = trpc.emergency.getIncident.useQuery(
    { id: submitted?.incidentId ?? 0 },
    {
      enabled: Boolean(submitted && isAuthenticated),
      refetchInterval: (query) => {
        const d = query.state.data as any;
        if (!d) return 15000;
        return d.acknowledgedAt || d.status !== "reported" ? false : 15000;
      },
    },
  );

  const useMyLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Location isn't available on this device or browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
        toast.success("Location captured.");
      },
      () => {
        setLocating(false);
        toast.error("Couldn't get your location — you can still describe it below.");
      },
      { timeout: 10000 },
    );
  };

  const submit = async () => {
    if (!scenario) {
      toast.error("This category isn't connected to structured reporting yet — please use the hotlines above.");
      return;
    }
    const hasDescribedLocation = Boolean(landmark.trim() || road.trim() || county.trim());
    const payload: QueuedReportPayload = {
      scenarioId: scenario.id,
      description: description.trim() || undefined,
      locationDescription: locationDescription.trim() || undefined,
      latitude: coords?.lat,
      longitude: coords?.lng,
      landmark: landmark.trim() || undefined,
      road: road.trim() || undefined,
      county: county.trim() || undefined,
      // "exact" only when a device GPS fix actually exists; a
      // landmark/road/county description without GPS is real and
      // operationally useful but never claims GPS-level precision.
      locationConfidence: coords ? "exact" : hasDescribedLocation ? "described" : undefined,
      locationSource: coords ? "gps" : hasDescribedLocation ? "manual" : undefined,
    };

    // Saved locally BEFORE any network attempt -- this survives a lost
    // connection, a crashed tab, or a page reload. "waiting" is shown
    // honestly, never collapsed into "sent" at this point.
    const entry = enqueueReport(payload);
    setPendingState("waiting");
    markSubmitting(entry.localId);
    try {
      const result = await reportMutation.mutateAsync({ ...payload, idempotencyKey: entry.idempotencyKey } as any);
      markSubmitted(entry.localId, result.incident.id);
      setSubmitted({ incidentId: result.incident.id, dimensionId: result.dimension?.id ?? null });
      setPendingState("idle");
      try {
        const raw = window.localStorage.getItem("haki_emergency_report_refs");
        const existing: number[] = raw ? JSON.parse(raw) : [];
        window.localStorage.setItem("haki_emergency_report_refs", JSON.stringify([...existing, result.incident.id]));
      } catch {
        // localStorage unavailable — the on-screen reference is still shown below.
      }
      toast.success(`Reported to HAKI — reference #${result.incident.id}`);
    } catch (e: any) {
      markFailed(entry.localId, e?.message || "Could not reach the server");
      setPendingState("retry_failed");
      toast.error("Saved on this device — we'll keep trying to send it automatically. You can also use the hotlines above right now.");
    }
  };

  if (submitted) {
    // Honest, distinct states (Section 19): Submitted -> Acknowledged ->
    // (resolved/false_report), never collapsed into one "done" badge.
    // liveIncident is only ever populated for signed-in reporters
    // (getIncident requires authorization); an anonymous reporter sees
    // "Submitted" only, which is exactly what's actually verifiable for them.
    const incidentStatus: string | undefined = (liveIncident as any)?.status;
    const acknowledgedAt: string | null | undefined = (liveIncident as any)?.acknowledgedAt;
    let statusLabel = "Submitted";
    let statusIcon = <Send className="h-3.5 w-3.5" />;
    if (incidentStatus === "false_report") { statusLabel = "Marked as a false report"; }
    else if (incidentStatus === "resolved" || incidentStatus === "closed") { statusLabel = "Resolved"; statusIcon = <CheckCircle2 className="h-3.5 w-3.5" />; }
    else if (acknowledgedAt) { statusLabel = "Acknowledged by HAKI"; statusIcon = <CheckCircle2 className="h-3.5 w-3.5" />; }

    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-base">
          <CheckCircle2 className="h-5 w-5" />
          Reported to HAKI
        </div>
        <p className="text-sm text-foreground">
          Your reference number is <span className="font-mono font-bold">#{submitted.incidentId}</span>. Save it — you'll need it if you contact HAKI or a responder about this report.
        </p>
        {isAuthenticated && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/30">
            {statusIcon} {statusLabel}
          </span>
        )}
        {isAuthenticated ? (
          <Link href="/emergency/reports" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
            <ClipboardList className="h-3.5 w-3.5" /> Track this report in My Emergency Reports
          </Link>
        ) : (
          <p className="text-xs text-muted-foreground">
            Signed out — this reference is saved on this device only.{" "}
            <button onClick={() => { window.location.href = getLoginUrl(window.location.pathname + window.location.search); }} className="text-primary font-semibold underline">
              Sign in
            </button>{" "}
            to track it under your account instead.
          </p>
        )}
        {scenario && <DigitalOccurrenceBookStep dimensionId={submitted.dimensionId} scenarioKey={scenario.key} />}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4 sm:p-5 space-y-3">
      <div className="flex items-center gap-2 text-primary font-bold text-base">
        <ClipboardList className="h-5 w-5" />
        Report This to HAKI
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        This creates a real, trackable incident record — separate from calling the hotlines above. Use both: call for immediate response, and report here so it can be tracked and escalated.
      </p>
      {pendingState === "retry_failed" && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/20 p-2.5 text-[11px] text-amber-800 dark:text-amber-300">
          <Loader2 className="h-3.5 w-3.5 shrink-0 mt-0.5 animate-spin" />
          <span>Saved on this device — couldn't reach the server yet. We'll keep trying automatically as soon as you have a connection. Use the hotlines above for immediate help.</span>
        </div>
      )}
      <textarea
        value={description}
        onChange={(e) => { setDescription(e.target.value); setDescriptionEdited(true); }}
        placeholder="Briefly describe what's happening"
        rows={3}
        className="w-full text-xs p-2.5 rounded-lg border bg-background outline-none focus:border-primary resize-none"
      />
      {!descriptionEdited && initialDescription && (
        <p className="text-[10px] text-muted-foreground -mt-1">Drafted from your answers above — edit freely.</p>
      )}
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          type="text"
          value={locationDescription}
          onChange={(e) => setLocationDescription(e.target.value)}
          placeholder="Location (e.g. Kibera Olympic, near the market)"
          className="flex-1 text-xs p-2.5 rounded-lg border bg-background outline-none focus:border-primary"
        />
        <Button type="button" variant="outline" size="sm" onClick={useMyLocation} disabled={locating} className="gap-1.5 text-xs shrink-0">
          {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5" />}
          {coords ? "Location captured" : "Use my location"}
        </Button>
      </div>
      {!coords && (
        <button
          type="button"
          onClick={() => setShowMoreLocation((v) => !v)}
          className="text-[11px] font-semibold text-primary hover:underline"
        >
          {showMoreLocation ? "Hide" : "No GPS? Describe the location more precisely"}
        </button>
      )}
      {showMoreLocation && !coords && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Input
            type="text"
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            placeholder="Landmark (e.g. near Shell station)"
            className="text-xs p-2.5 rounded-lg border bg-background outline-none focus:border-primary"
          />
          <Input
            type="text"
            value={road}
            onChange={(e) => setRoad(e.target.value)}
            placeholder="Road / street"
            className="text-xs p-2.5 rounded-lg border bg-background outline-none focus:border-primary"
          />
          <Input
            type="text"
            value={county}
            onChange={(e) => setCounty(e.target.value)}
            placeholder="County"
            className="text-xs p-2.5 rounded-lg border bg-background outline-none focus:border-primary"
          />
        </div>
      )}
      <Button
        // Disabled while a save is pending/retrying so a re-tap can never
        // create a second, duplicate local entry for the same report.
        // Known gap: if MAX_AUTO_RETRIES (emergencyOfflineQueue.ts) is
        // exhausted, this stays disabled with no manual "start over"
        // affordance yet -- the hotlines above remain the honest fallback.
        onClick={submit}
        disabled={reportMutation.isPending || pendingState !== "idle" || !scenario}
        className="w-full font-semibold text-xs sm:text-sm py-2.5 rounded-xl gap-2"
      >
        {(reportMutation.isPending || pendingState === "waiting") ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {pendingState === "retry_failed" ? "Saved locally — retrying automatically" : "Submit Report to HAKI"}
      </Button>
      {!isAuthenticated && (
        <p className="text-[11px] text-muted-foreground">
          You can report without signing in. Signing in lets you track this report's status afterward.
        </p>
      )}
    </div>
  );
}

// ─── Digital Occurrence Book — fill it like a station's front desk would
// ask, submit, get a number back. Drives the already-built, already-
// researched Institutional Reporting backend (server/institutionalReporting/
// — getPoliceReportGuidance's sourced matrix, SimulatedPoliceReportingAdapter)
// which had zero frontend consumer until now. Deliberately does NOT ask for
// a fresh narrative: "Section 13 — never re-ask the citizen's story" means
// natureOfOccurrence is built server-side from the incident's own
// description, exactly like a real station copies from what you already
// told the officer at the counter, not a second interview from scratch.
// Mounted in two places: inside ReportToHakiPanel's success state (covers
// every EmergencyCaseFlow-based scenario — Road Accident, Robbery, Theft,
// Domestic Violence, Sexual Assault, Child Abuse, FGM — automatically, since
// eligibility comes from the backend matrix, not a hardcoded per-scenario
// list here) and inside the Missing Person workflow's own bespoke flow.
function DigitalOccurrenceBookStep({ dimensionId, scenarioKey }: { dimensionId: number | null; scenarioKey: string }) {
  const { isAuthenticated } = useAuth();
  const { data: guidance } = trpc.emergency.getPoliceReportGuidance.useQuery(
    { scenarioKey }, { enabled: !!scenarioKey },
  );
  const [expanded, setExpanded] = useState(false);
  const [relationship, setRelationship] = useState<"self" | "guardian" | "bystander" | "witness">("self");
  const [contact, setContact] = useState("");
  const [affectedPersonDescription, setAffectedPersonDescription] = useState("");
  const [propertyInvolved, setPropertyInvolved] = useState("");
  const [injurySustained, setInjurySustained] = useState<boolean | null>(null);
  const [filedReportId, setFiledReportId] = useState<number | null>(null);
  const [obResult, setObResult] = useState<{ value: string; provenance?: string } | null>(null);
  const [rejection, setRejection] = useState<string | null>(null);

  const createMutation = trpc.emergency.createInstitutionalReport.useMutation();
  const submitMutation = trpc.emergency.submitInstitutionalReport.useMutation();
  const retryMutation = trpc.emergency.retryInstitutionalReport.useMutation();
  const referencesQuery = trpc.emergency.listInstitutionalReportsForDimension.useQuery(
    { dimensionId: dimensionId ?? 0 },
    { enabled: false },
  );

  if (!dimensionId || !scenarioKey) return null;
  const recommended = guidance?.recommendation === "recommended";
  if (!recommended && !expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="text-[11px] font-semibold text-muted-foreground hover:text-primary underline"
      >
        File a Digital Occurrence Book anyway
      </button>
    );
  }

  const fileReport = async () => {
    setRejection(null);
    try {
      const report = await createMutation.mutateAsync({
        dimensionId,
        institutionType: "police",
        reporterRelationship: relationship,
        reporterContact: contact.trim() || undefined,
        affectedPersonDescription: affectedPersonDescription.trim() || undefined,
        propertyInvolved: propertyInvolved.trim() || undefined,
        injurySustained: injurySustained ?? undefined,
        requestedExplicitly: !recommended,
      });
      setFiledReportId(report.id);

      const idempotencyKey = `ob-${report.id}-${Date.now()}`;
      const submitted = await submitMutation.mutateAsync({ institutionalReportId: report.id, idempotencyKey });

      if (submitted.status === "rejected") {
        setRejection(submitted.rejectionReason ?? "The digital occurrence book could not be filed.");
        return;
      }

      const { data: withRefs } = await referencesQuery.refetch();
      const obRef = withRefs?.find((r) => r.id === report.id)?.references?.find((ref: any) => ref.referenceType === "OB_NUMBER");
      if (obRef) {
        setObResult({ value: obRef.referenceValue, provenance: obRef.provenance ?? undefined });
        toast.success(`Digital Occurrence Book filed — number ${obRef.referenceValue}`);
      } else {
        toast.success("Digital Occurrence Book filed.");
      }
    } catch (e: any) {
      toast.error(e?.message || "Could not file the Digital Occurrence Book right now.");
    }
  };

  const retry = async () => {
    if (!filedReportId) return;
    setRejection(null);
    try {
      await retryMutation.mutateAsync({ institutionalReportId: filedReportId });
      await fileReport();
    } catch (e: any) {
      toast.error(e?.message || "Could not retry.");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="rounded-xl bg-card border border-border p-3.5 space-y-2">
        <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Shield className="h-4 w-4 text-blue-600" /> Digital Occurrence Book
        </div>
        <p className="text-xs text-muted-foreground">
          <button onClick={() => { window.location.href = getLoginUrl(window.location.pathname + window.location.search); }} className="text-primary font-semibold underline inline-flex items-center gap-1">
            <LogIn className="h-3 w-3" /> Sign in
          </button>{" "}
          to file a Digital Occurrence Book HAKI can generate a reference number for.
        </p>
      </div>
    );
  }

  if (obResult) {
    return (
      <div className="rounded-xl bg-blue-500/5 border border-blue-500/30 p-3.5 space-y-2">
        <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4" /> Digital Occurrence Book filed
        </div>
        <p className="font-mono text-sm font-bold text-foreground select-all">{obResult.value}</p>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          This is HAKI's own digital record, not yet an official police OB entry — HAKI has no live integration with
          the National Police Service's occurrence book system. Quote this number if you contact HAKI about this
          case, and still present yourself (or this number) at the responsible station when it's safe to do so.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-card border border-border p-3.5 space-y-3">
      <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
        <Shield className="h-4 w-4 text-blue-600" /> Digital Occurrence Book
      </div>
      {guidance && (
        <p className="text-[11px] text-muted-foreground leading-relaxed">{guidance.rationale}</p>
      )}
      <p className="text-[11px] text-muted-foreground">
        Fill this the way a station's front desk would ask — HAKI generates a reference number when you submit.
        This is a HAKI digital record, not yet synced to an official police OB.
      </p>
      {rejection && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-2.5 text-[11px] text-destructive flex items-center justify-between gap-2">
          <span>{rejection}</span>
          <Button size="sm" variant="outline" className="text-[11px] h-6 shrink-0" onClick={retry} disabled={retryMutation.isPending}>
            Retry
          </Button>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <select
          value={relationship}
          onChange={(e) => setRelationship(e.target.value as typeof relationship)}
          className="text-xs p-2.5 rounded-lg border bg-background outline-none"
        >
          <option value="self">Reporting for myself</option>
          <option value="guardian">Reporting as a guardian</option>
          <option value="bystander">Reporting as a bystander</option>
          <option value="witness">Reporting as a witness</option>
        </select>
        <Input
          type="text"
          placeholder="Your phone number"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          className="text-xs p-2.5 rounded-lg border bg-background outline-none"
        />
        <Input
          type="text"
          placeholder="Affected person (name/description, optional)"
          value={affectedPersonDescription}
          onChange={(e) => setAffectedPersonDescription(e.target.value)}
          className="text-xs p-2.5 rounded-lg border bg-background outline-none sm:col-span-2"
        />
        <Input
          type="text"
          placeholder="Property involved (optional, e.g. for insurance)"
          value={propertyInvolved}
          onChange={(e) => setPropertyInvolved(e.target.value)}
          className="text-xs p-2.5 rounded-lg border bg-background outline-none sm:col-span-2"
        />
      </div>
      <CriticalQuestionToggle label="Was anyone injured?" value={injurySustained} onChange={setInjurySustained} />
      <Button
        onClick={fileReport}
        disabled={createMutation.isPending || submitMutation.isPending}
        className="w-full bg-blue-600 text-white hover:bg-blue-700 font-semibold text-xs py-2.5 rounded-xl gap-2"
      >
        {(createMutation.isPending || submitMutation.isPending) ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
        File Digital Occurrence Book
      </Button>
    </div>
  );
}

// ─── Specialized Interactive Guided Workflow Component: Missing Person ───
function MissingChildGuidedWorkflow({ isMinor = true, personLabel = "child" }: { isMinor?: boolean; personLabel?: string }) {
  const [childName, setChildName] = useState("");
  const [childAge, setChildAge] = useState("");
  const [clothing, setClothing] = useState("");
  const [lastLocation, setLastLocation] = useState("");
  const [photoUploaded, setPhotoUploaded] = useState(false);
  const [photoName, setPhotoName] = useState("");
  const [alertRadius, setAlertRadius] = useState<"2km" | "5km" | "15km" | "national">("2km");
  const [alertTriggered, setAlertTriggered] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);

  const { isAuthenticated } = useAuth();
  const { data: missingPersonScenarios } = trpc.emergency.listScenarios.useQuery();
  const missingPersonScenario = missingPersonScenarios?.find((s) => s.key === "missing_person");
  const reportIncidentMutation = trpc.emergency.reportIncident.useMutation();
  const reportMissingPersonMutation = trpc.emergency.reportMissingPerson.useMutation();
  const [caseReference, setCaseReference] = useState<{ incidentId: number; caseId: number; dimensionId: number | null } | null>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setPhotoUploaded(true);
      setPhotoName(e.target.files[0].name);
      toast.success(`Photo saved on this device: ${e.target.files[0].name}. Attach it yourself when you report to police or share the alert message.`);
    }
  };

  // Real, trackable case creation -- separate from the self-share alert
  // below. Requires login: reportMissingPerson uses assertCanManageIncident,
  // which needs a real user id to establish standing (owner/guardian), and
  // a case this sensitive should be attributable, not anonymous.
  const submitTrackableCase = async () => {
    if (!missingPersonScenario) {
      toast.error("Structured reporting isn't available right now — use the alert and OB steps below.");
      return;
    }
    try {
      const { subject, dimension } = await reportIncidentMutation.mutateAsync({
        scenarioId: missingPersonScenario.id,
        subjectType: "individual",
        description: clothing ? `Clothing: ${clothing}` : undefined,
        locationDescription: lastLocation || undefined,
        isMinor,
      });
      const record = await reportMissingPersonMutation.mutateAsync({
        incidentSubjectId: subject.id,
        fullName: childName || undefined,
        lastSeenDescription: lastLocation || undefined,
        isMinor,
      });
      setCaseReference({ incidentId: subject.incidentId, caseId: record.id, dimensionId: dimension?.id ?? null });
      toast.success(`Filed with HAKI — case reference #${record.id}`);
    } catch (e: any) {
      toast.error(e?.message || "Could not file this report. Please continue with the alert and OB steps below.");
    }
  };

  // HAKI does not operate a community alert broadcast, volunteer, or area-
  // administrator network — no such system exists to dispatch to. Instead
  // of fabricating a "broadcast", this composes a real alert message the
  // parent/guardian sends themselves via their own phone's share sheet,
  // WhatsApp, or SMS to their actual contacts (MASTER/10 production
  // integrity: no simulated success on a safety-critical action).
  const handleTriggerAlert = async () => {
    if (!consentChecked) {
      toast.error("Please confirm safeguarding & consent guidelines before sharing this alert.");
      return;
    }

    const alertMessage = [
      `MISSING ${personLabel.toUpperCase()} ALERT`,
      childName ? `Name: ${childName}` : null,
      childAge ? `Age/Height: ${childAge}` : null,
      lastLocation ? `Last seen: ${lastLocation}` : null,
      clothing ? `Clothing: ${clothing}` : null,
      `Please share as widely as possible (${alertRadius === "national" ? "nationally" : `within ~${alertRadius}`}) and call ${isMinor ? "Childline Kenya 116" : "999 or 112"} or the nearest police station with any information.`,
    ].filter(Boolean).join("\n");

    setAlertTriggered(true);

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `Missing ${personLabel} Alert`, text: alertMessage });
        toast.success("Alert message ready to share — send it to your contacts and local groups now.");
        return;
      } catch {
        // User cancelled or share unsupported — fall through to clipboard.
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(alertMessage);
        toast.success("Alert message copied to your clipboard — paste and send it via WhatsApp, SMS, or social media now.");
        return;
      } catch {
        // Clipboard unavailable — leave the composed message visible in the dossier below.
      }
    }

    toast.success("Alert message composed below — copy it and send it via WhatsApp, SMS, or social media now.");
  };

  return (
    <div className="space-y-4 rounded-2xl border border-teal-500/30 bg-teal-500/5 p-4 sm:p-5">
      <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 font-bold text-base">
        <Baby className="h-5 w-5 text-teal-600" />
        <span>Missing {personLabel[0]!.toUpperCase() + personLabel.slice(1)} Rapid Guided Emergency Protocol</span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        Complete these steps in sequence. Information entered below instantly builds an actionable missing-person dossier for police & search response.
      </p>

      {/* Step 1: Immediate Action Checklist */}
      <div className="rounded-xl bg-card border border-border p-3.5 space-y-2">
        <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-amber-500" />
          Step 1: Immediate Safety Checklist
        </div>
        <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
          {isMinor ? (
            <li>Call Childline Kenya: <a href="tel:116" className="font-bold text-primary underline">116 (Toll Free)</a> immediately.</li>
          ) : (
            <li>Call the Police Emergency line: <a href="tel:999" className="font-bold text-primary underline">999</a> or <a href="tel:112" className="font-bold text-primary underline">112</a> immediately.</li>
          )}
          <li>Check high-risk locations nearby: swimming pools, busy roads, construction sites, riverbanks.</li>
          <li>Gather neighbours and designate one person to stay at home while others search routes.</li>
        </ul>
      </div>

      {/* Step 2: Details & Photograph Upload */}
      <div className="rounded-xl bg-card border border-border p-3.5 space-y-3">
        <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Upload className="h-4 w-4 text-teal-600" />
          Step 2: Details & Photo Dossier
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Input
            type="text"
            placeholder="Full Name"
            value={childName}
            onChange={(e) => setChildName(e.target.value)}
            className="w-full text-xs p-2.5 rounded-lg border bg-background outline-none focus:border-teal-500"
          />
          <Input
            type="text"
            placeholder="Age / Approx Height"
            value={childAge}
            onChange={(e) => setChildAge(e.target.value)}
            className="w-full text-xs p-2.5 rounded-lg border bg-background outline-none focus:border-teal-500"
          />
          <Input
            type="text"
            placeholder="Last Known Location (e.g. Kibera Olympic)"
            value={lastLocation}
            onChange={(e) => setLastLocation(e.target.value)}
            className="w-full text-xs p-2.5 rounded-lg border bg-background outline-none focus:border-teal-500"
          />
          <Input
            type="text"
            placeholder="Clothing Description (e.g. Red hoodie, blue jeans)"
            value={clothing}
            onChange={(e) => setClothing(e.target.value)}
            className="w-full text-xs p-2.5 rounded-lg border bg-background outline-none focus:border-teal-500"
          />
        </div>

        {/* Photo Upload Zone */}
        <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-teal-500/40 rounded-xl bg-teal-500/5 hover:bg-teal-500/10 transition-colors cursor-pointer text-center">
          <Camera className="h-6 w-6 text-teal-600 mb-1" />
          <span className="text-xs font-medium text-foreground">
            {photoUploaded ? `Saved: ${photoName}` : "Upload Recent Clear Photograph"}
          </span>
          <span className="text-[10px] text-muted-foreground mt-0.5">Saved on this device only — attach it yourself to your alert message and police report</span>
          <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
        </label>
      </div>

      {/* Step 3: File a real, trackable case with HAKI -- distinct from
          the self-share alert below. */}
      <div className="rounded-xl bg-card border border-border p-3.5 space-y-3">
        <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <ClipboardList className="h-4 w-4 text-primary" />
          Step 3: File a Trackable Report with HAKI
        </div>
        {caseReference ? (
          <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-1.5">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> Filed — case reference #{caseReference.caseId}
            </p>
            <Link href="/emergency/reports" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
              <ClipboardList className="h-3.5 w-3.5" /> Track this case in My Emergency Reports
            </Link>
          </div>
        ) : isAuthenticated ? (
          <>
            <p className="text-xs text-muted-foreground">
              Uses the {personLabel} details above to create a real case HAKI staff and partner responders can see and act on.
            </p>
            <Button
              onClick={submitTrackableCase}
              disabled={reportIncidentMutation.isPending || reportMissingPersonMutation.isPending || !missingPersonScenario}
              className="w-full font-semibold text-xs py-2.5 rounded-xl gap-2"
            >
              {(reportIncidentMutation.isPending || reportMissingPersonMutation.isPending) ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardList className="h-4 w-4" />}
              File Trackable Report
            </Button>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            <button onClick={() => { window.location.href = getLoginUrl(window.location.pathname + window.location.search); }} className="text-primary font-semibold underline inline-flex items-center gap-1">
              <LogIn className="h-3 w-3" /> Sign in
            </button>{" "}
            to file a trackable case HAKI staff and partner responders can act on. You can still share the alert below without signing in.
          </p>
        )}
      </div>

      {/* Step 4: Compose & Share Alert Message. HAKI has no community
          broadcast network — this composes a message the parent/guardian
          sends themselves via their own phone. */}
      <div className="rounded-xl bg-card border border-border p-3.5 space-y-3">
        <div className="text-xs font-semibold text-foreground flex items-center justify-between">
          <span className="flex items-center gap-1.5"><Radio className="h-4 w-4 text-teal-600 animate-pulse" /> Step 4: Compose & Share Alert Message</span>
          <Badge variant="outline" className="text-[10px]">You Send This</Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          HAKI does not operate a broadcast network. Choose how widely you intend to share, then send the composed message yourself to family, neighbourhood groups, and local contacts via WhatsApp or SMS.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(["2km", "5km", "15km", "national"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setAlertRadius(r)}
              className={cn(
                "py-2 px-2.5 rounded-lg text-xs font-semibold border transition-all text-center",
                alertRadius === r
                  ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                  : "bg-muted/40 border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {r === "2km" && "2 km (Initial)"}
              {r === "5km" && "5 km (Sub-County)"}
              {r === "15km" && "15 km (County)"}
              {r === "national" && "National Alert"}
            </button>
          ))}
        </div>

        <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-0.5 rounded border-input text-teal-600 focus:ring-teal-500"
          />
          <span>{isMinor ? "I confirm I am parent/guardian and consent to sharing this safeguard alert under Kenyan Child Protection laws." : "I confirm the information above is accurate and consent to sharing this alert."}</span>
        </label>

        <Button
          onClick={handleTriggerAlert}
          disabled={alertTriggered}
          className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs py-2.5 rounded-xl gap-2"
        >
          <Radio className="h-4 w-4" />
          {alertTriggered ? "Alert Message Shared" : `Share ${alertRadius.toUpperCase()} Alert Message`}
        </Button>
      </div>

      {/* Step 5: a real Digital Occurrence Book, generated by HAKI's
          Institutional Reporting backend once the trackable case above
          exists (it needs that case's dimensionId) -- replaces the old
          free-text "type in the number you got at the station" field,
          which never generated anything and never connected to the real
          simulated-adapter backend built for exactly this. */}
      <div className="rounded-xl bg-card border border-border p-3.5 space-y-1.5">
        <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <Shield className="h-4 w-4 text-blue-600" />
          Step 5: Digital Occurrence Book
        </div>
        {caseReference ? (
          <DigitalOccurrenceBookStep dimensionId={caseReference.dimensionId} scenarioKey="missing_person" />
        ) : (
          <p className="text-[11px] text-muted-foreground">
            File the trackable report in Step 3 above first — HAKI needs that case on file before it can generate a
            Digital Occurrence Book number for it.
          </p>
        )}
      </div>
      <FirstAidChecklist scenarioKey="missing_person" />
    </div>
  );
}

// ─── Specialized Interactive Guided Workflow Component: Road Accident ───
function RoadAccidentGuidedWorkflow() {
  const [triage, setTriage] = useState<"red" | "yellow" | "green" | null>(null);
  const [injuryType, setInjuryType] = useState<"trauma" | "burns" | "cardiac" | "pediatric" | null>(null);
  const [victimsCount, setVictimsCount] = useState("1");
  const [summaryCopied, setSummaryCopied] = useState(false);

  const danger = triage === "red"
    ? { level: "critical" as const, message: "Critical or unconscious casualty. Call 922 now — the dispatcher will send the nearest available ambulance." }
    : { level: "elevated" as const, message: "Call 922 for ambulance dispatch, and keep casualties still until help arrives." };

  const triageLabel: Record<"red" | "yellow" | "green", string> = {
    red: "Critical / Unconscious", yellow: "Moderate / Bleeding", green: "Minor / Walking",
  };
  const injuryLabel: Record<"trauma" | "burns" | "cardiac" | "pediatric", string> = {
    trauma: "Trauma / Fracture", burns: "Burn Unit", cardiac: "Cardiac Care", pediatric: "Pediatric ER",
  };

  const copySummary = async () => {
    const summary = `PRE-ARRIVAL: ${victimsCount} casualty(ies). Triage: ${triage ? triageLabel[triage] : "not assessed"}. Injury type: ${injuryType ? injuryLabel[injuryType] : "not specified"}.`;
    setSummaryCopied(true);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(summary);
        toast.success("Summary copied — read this out when you call.");
        return;
      } catch {
        // Clipboard unavailable -- the toast below still shows the summary text.
      }
    }
    toast.success(`Summary ready — read this out when you call: "${summary}"`);
  };

  return (
    <EmergencyCaseFlow
      title="Road Accident & Trauma Triage"
      accentClass="border-red-500/30 bg-red-500/5"
      danger={danger}
      callActions={[{ label: "Call Ambulance Dispatch", number: "922" }]}
      scenarioKey="road_traffic_accident"
      draftDescription={buildDraftDescription("Road accident", [
        ["Casualties", victimsCount], ["Triage", triage ? triageLabel[triage] : null], ["Injury type", injuryType ? injuryLabel[injuryType] : null],
      ])}
      actions={[
        "Call 922 — free ambulance dispatch to the nearest of 600+ accredited vehicles, regardless of SHA registration.",
        "Do not move injured persons unless there is an immediate threat (fire, further collision).",
        "Keep the casualty still and warm while waiting for the ambulance.",
        "Share your triage assessment and casualty count with the 922 dispatcher.",
      ]}
    >
      <div className="space-y-3">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-foreground">Injury severity</span>
          <div className="grid grid-cols-3 gap-2">
            {(["red", "yellow", "green"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTriage(t)}
                className={cn("py-2 px-2 text-center rounded-lg text-[11px] font-bold border transition-all",
                  triage === t
                    ? (t === "red" ? "bg-red-600 text-white border-red-600" : t === "yellow" ? "bg-amber-500 text-white border-amber-500" : "bg-emerald-600 text-white border-emerald-600")
                    : "bg-muted/40 text-muted-foreground border-border")}
              >
                {triageLabel[t]}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-foreground">Specialized care needed</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(["trauma", "burns", "cardiac", "pediatric"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setInjuryType(t)}
                className={cn("py-2 px-2 text-center rounded-lg text-[11px] font-semibold border transition-all",
                  injuryType === t ? "bg-primary text-primary-foreground border-primary" : "bg-muted/40 border-border text-muted-foreground")}
              >
                {injuryLabel[t]}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground shrink-0">Number of casualties:</label>
          <Input type="number" min="1" max="50" value={victimsCount} onChange={(e) => setVictimsCount(e.target.value)} className="w-16 text-xs p-1.5 rounded border text-center font-bold" />
        </div>
        <Button type="button" variant="outline" onClick={copySummary} className="w-full text-xs gap-2">
          <Send className="h-3.5 w-3.5" /> {summaryCopied ? "Copy Summary Again" : "Copy Summary to Read on Call"}
        </Button>
      </div>
    </EmergencyCaseFlow>
  );
}

// ─── Shared shell for the critical-questions guided workflows below. Every
// emergency type asks a SMALL set of type-specific critical questions
// (server/routers/emergency.ts's questions table has the same content,
// keyed identically -- e.g. "fire_anyone_trapped" -- so a later pass can
// wire these to answerQuestion once a real dimension exists; pre-report,
// this stays local state, matching RoadAccidentGuidedWorkflow's own
// established pattern of client-only triage before Step 5 submits
// anything). Answers only ever change what's SHOWN here (banner text,
// urgency), never what gets silently submitted -- no answer is sent
// anywhere without a citizen's own explicit "Report to HAKI" action.
function CriticalQuestionToggle({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-2.5">
      <span className="text-xs font-medium text-foreground flex-1">{label}</span>
      <div className="flex gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onChange(true)}
          className={cn("px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all",
            value === true ? "bg-red-600 text-white border-red-600" : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30")}
        >
          Yes
        </button>
        <button
          type="button"
          onClick={() => onChange(false)}
          className={cn("px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all",
            value === false ? "bg-emerald-600 text-white border-emerald-600" : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30")}
        >
          No
        </button>
      </div>
    </div>
  );
}

// Real, backend-sourced (WHO Basic Emergency Care / mhGAP / structured
// approach references, never invented here) first aid steps for a
// scenario, rendered as an actual checklist a citizen can tick through --
// not just prose. Pulls the same previewPathwaysForScenario data the
// Step 3 "Guidance" tab already surfaces (server/routers/emergency.ts),
// so this and the backend can never drift apart: one source of truth,
// two presentations. Ticking a box is local-only (never sent anywhere) --
// it's a personal aid, not incident data.
function FirstAidChecklist({ scenarioKey }: { scenarioKey: string }) {
  const { data: preview } = trpc.emergency.previewPathwaysForScenario.useQuery(
    { scenarioKey }, { enabled: !!scenarioKey },
  );
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [cachedPreview, setCachedPreview] = useState<any[] | null>(() => {
    try {
      if (!scenarioKey) return null;
      const raw = window.localStorage.getItem(`haki_preview_pathways_${scenarioKey}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  // Persist successful online previews so citizens can still access
  // critical protocol steps when offline or during connectivity loss.
  useEffect(() => {
    if (!scenarioKey || !preview || (Array.isArray(preview) && preview.length === 0)) return;
    try {
      window.localStorage.setItem(`haki_preview_pathways_${scenarioKey}`, JSON.stringify(preview));
      setCachedPreview(preview);
    } catch {
      // ignore storage errors
    }
  }, [preview, scenarioKey]);

  const effectivePreview = (() => {
    if (preview && preview.length > 0) return preview;
    // Use cached preview when offline or when preview is missing
    if (cachedPreview && cachedPreview.length > 0) return cachedPreview;
    return null;
  })();

  const protocolStages = (effectivePreview ?? []).flatMap((p: any) => p.stages).filter((s: any) => s.protocol);
  if (protocolStages.length === 0) return null;

  return (
    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 space-y-3">
      <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
        <ListChecks className="h-4 w-4 text-emerald-600" /> First Aid Checklist
      </p>
      {protocolStages.map((s: any, sIdx: number) => (
        <div key={`${s.protocol.id}-${sIdx}`} className="space-y-1.5">
          {protocolStages.length > 1 && <p className="text-[11px] font-semibold text-foreground">{s.protocol.label}</p>}
          <ul className="space-y-1.5">
            {(s.protocol.stepsJson as any[]).map((step: any) => {
              const itemKey = `${s.protocol.id}-${step.order}`;
              return (
                <li key={itemKey}>
                  <label className={cn("flex items-start gap-2 text-xs cursor-pointer", step.warning && "text-red-700 dark:text-red-400 font-semibold")}>
                    <input
                      type="checkbox"
                      checked={!!checked[itemKey]}
                      onChange={(e) => setChecked((c) => ({ ...c, [itemKey]: e.target.checked }))}
                      className="mt-0.5 rounded border-input shrink-0"
                    />
                    <span className={checked[itemKey] ? "line-through opacity-60" : undefined}>{step.instruction}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {s.protocol.sourceName && <p className="text-[9px] text-muted-foreground pl-6">Source: {s.protocol.sourceName}</p>}
        </div>
      ))}
    </div>
  );
}

// Real automation mechanism, not a claim: turns the critical questions a
// citizen already answered into the Report to HAKI description, instead of
// asking them to type the same thing again from scratch. Only answered
// questions (value !== null) appear -- an unasked/unanswered question is
// never guessed into the report.
function buildDraftDescription(scenarioLabel: string, answers: Array<[label: string, value: string | null]>): string {
  const parts = [`${scenarioLabel} reported.`];
  for (const [label, value] of answers) {
    if (value !== null) parts.push(`${label}: ${value}.`);
  }
  return parts.join(" ");
}

// Replaces GuidedWorkflowShell for migrated scenarios: one Call Now action
// (not duplicated against the old Contacts tab), one real protocol render
// (FirstAidChecklist, not duplicated against the old Guidance tab), one
// real Facilities render (previewRespondersForScenario, not duplicated
// against the old Facilities tab or a widget's own hardcoded list), and
// Report to HAKI pre-drafted from whatever critical questions the caller
// passes via `answers` -- a single adaptive flow per case instead of a
// bespoke widget bolted on top of a generic 5-tab template underneath it.
function EmergencyCaseFlow({
  title, accentClass, danger, actions, callActions, scenarioKey, draftDescription, children,
}: {
  title: string;
  accentClass: string;
  danger: { level: "critical" | "elevated" | "monitor"; message: string };
  actions: string[];
  callActions: Array<{ label: string; number: string }>;
  scenarioKey: string;
  draftDescription: string;
  children?: React.ReactNode;
}) {
  const dangerStyles = {
    critical: "bg-red-600 text-white border-red-600",
    elevated: "bg-amber-500 text-white border-amber-500",
    monitor: "bg-emerald-600 text-white border-emerald-600",
  } as const;

  const { data: respondersPreview } = trpc.emergency.previewRespondersForScenario.useQuery({ scenarioKey }, { enabled: !!scenarioKey });

  return (
    <div className={cn("space-y-4 rounded-2xl border p-4 sm:p-5", accentClass)}>
      <p className="font-bold text-base">{title}</p>

      {/* Call Now -- always first, no click required; real automation of
          "which number applies here" instead of a generic hotline list the
          citizen has to scan themselves. */}
      <div className="space-y-2">
        {callActions.map((c) => (
          <a key={c.number} href={`tel:${c.number.replace(/\s+/g, "")}`} className="block">
            <Button className="w-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm py-2.5 rounded-xl gap-2">
              <Phone className="h-4 w-4" /> {c.label}: {c.number}
            </Button>
          </a>
        ))}
      </div>

      <div className={cn("rounded-xl border p-3 flex items-start gap-2", dangerStyles[danger.level])}>
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm font-semibold">{danger.message}</p>
      </div>

      {children}

      <div className="rounded-xl bg-card border border-border p-3.5 space-y-1.5">
        <p className="text-xs font-semibold text-foreground">What to do now</p>
        <ol className="space-y-1">
          {actions.map((a, i) => (
            <li key={i} className="text-xs text-muted-foreground flex gap-1.5">
              <span className="font-bold text-foreground shrink-0">{i + 1}.</span>
              <span>{a}</span>
            </li>
          ))}
        </ol>
      </div>

      <FirstAidChecklist scenarioKey={scenarioKey} />

      {respondersPreview && respondersPreview.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
          <p className="text-xs font-semibold text-foreground">Nearby help</p>
          {respondersPreview.map((r) => (
            <div key={`${r.organizationId}-${r.capabilityKey}`} className="flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-foreground truncate">{r.canonicalName ?? "Unnamed organization"}</p>
                {r.capabilityKey && <p className="text-muted-foreground capitalize">{r.capabilityKey.replace(/_/g, " ")} &middot; {r.verificationStatus}</p>}
              </div>
              {r.contactPhone && <a href={`tel:${r.contactPhone}`} className="shrink-0 text-primary font-semibold">Call</a>}
            </div>
          ))}
        </div>
      )}

      <ReportToHakiPanel scenarioKey={scenarioKey} initialDescription={draftDescription} />
    </div>
  );
}

// Emergency Contacts is a pure phone-number directory (its own DB
// description: "Directory of toll-free emergency hotlines") -- a calm list,
// not an incident. No step tabs, no urgency styling, no "Evidence & Log".
function EmergencyContactsReference({ contacts }: { contacts: EmergencyContact[] }) {
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-2 font-bold text-base">
        <Phone className="h-5 w-5 text-primary" />
        <span>Emergency Contacts Directory</span>
      </div>
      <p className="text-xs text-muted-foreground">
        Every verified emergency hotline in one place. Tap a number to call directly.
      </p>
      <div className="space-y-2">
        {contacts.map((c) => (
          <div key={c.number + c.name} className="rounded-xl border border-border bg-background p-3 flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-foreground">{c.name}</span>
                {c.tollFree && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">TOLL FREE</span>}
              </div>
              <p className="text-xs text-muted-foreground">{c.description}</p>
            </div>
            <a href={`tel:${c.number}`} className="bg-primary text-primary-foreground hover:bg-primary/90 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0">
              <Phone className="h-3.5 w-3.5" />
              {c.number}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

// First Aid Guides is a reference category (its own DB description: "Step-
// by-step CPR, choking, bleeding, burn management") -- the real step-by-
// step content already exists, scenario by scenario, via FirstAidChecklist
// (seeded protocol data), not invented here. This is an honest index into
// it rather than a second copy of the content: tapping a card takes the
// citizen straight into that scenario's real EmergencyCaseFlow, where the
// checklist already renders. Limited to the classic first-aid-flavoured
// scenarios (physical/medical, not the violence/crime/mental-health
// protocols) since that's genuinely what someone looking for "first aid"
// means.
function FirstAidGuidesReference({ onSelectCategory }: { onSelectCategory: (categoryKey: string) => void }) {
  const topics = [
    { key: "fire", label: "Fire", icon: <Flame className="h-4 w-4" /> },
    { key: "drowning", label: "Drowning", icon: <Waves className="h-4 w-4" /> },
    { key: "accident", label: "Road Accident", icon: <Car className="h-4 w-4" /> },
    { key: "building_collapse", label: "Building Collapse", icon: <Building2 className="h-4 w-4" /> },
    { key: "gas_leak", label: "Gas Leak", icon: <Zap className="h-4 w-4" /> },
    { key: "flood", label: "Flood", icon: <Cloud className="h-4 w-4" /> },
  ];
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-2 font-bold text-base">
        <ListChecks className="h-5 w-5 text-emerald-600" />
        <span>First Aid Guides</span>
      </div>
      <p className="text-xs text-muted-foreground">
        Verified, step-by-step first aid guidance is shown inside each specific emergency type — select what's happening to see the real checklist for it.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {topics.map((t) => (
          <button
            key={t.key}
            onClick={() => onSelectCategory(t.key)}
            className="flex items-center gap-2 rounded-xl border border-border bg-background p-3 text-left hover:border-emerald-500 transition-all"
          >
            <span className="text-emerald-600 shrink-0">{t.icon}</span>
            <span className="text-sm font-semibold text-foreground">{t.label}</span>
          </button>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">
        Not sure which applies? Call <a href="tel:922" className="font-bold text-primary underline">922</a> — the dispatcher can guide you either way.
      </p>
    </div>
  );
}

// GuidedWorkflowShell was removed (scale/redesign pass): it duplicated
// EmergencyCaseFlow's shape minus the "Nearby help" responders preview and
// the embedded ReportToHakiPanel, which is why every scenario built on it
// (Crime & Security's 7 branches, Robbery/Theft, Domestic Violence's 3
// branches, Mental Health/Suicide's 2 branches, Child Protection's 3
// branches) still fell through to render the old generic Step 1-5 tab bar
// underneath -- Facilities and Report still had real, non-duplicate value
// there. All of those were migrated onto EmergencyCaseFlow directly, which
// already has both, and added to hasUnifiedFlow below so the duplicate tab
// bar no longer renders for any of them.

function FireGuidedWorkflow() {
  const [trapped, setTrapped] = useState<boolean | null>(null);
  const [spreading, setSpreading] = useState<boolean | null>(null);
  const [fuelInvolved, setFuelInvolved] = useState<boolean | null>(null);

  const danger = trapped === true
    ? { level: "critical" as const, message: "Someone is trapped inside. Do not attempt to re-enter — tell arriving responders immediately." }
    : spreading === true
      ? { level: "critical" as const, message: "The fire is spreading. Evacuate everyone now and keep clear of the building." }
      : fuelInvolved === true
        ? { level: "elevated" as const, message: "A gas cylinder or fuel source is involved — keep everyone at a safe distance in case of explosion." }
        : { level: "elevated" as const, message: "Evacuate and stay clear until the fire service confirms it is safe." };

  const yn = (v: boolean | null) => (v === null ? null : v ? "Yes" : "No");

  return (
    <EmergencyCaseFlow
      title="Fire Response"
      accentClass="border-orange-500/30 bg-orange-500/5"
      danger={danger}
      callActions={[{ label: "Call Fire & Rescue", number: "999" }]}
      scenarioKey="structure_fire"
      draftDescription={buildDraftDescription("Fire", [
        ["Trapped", yn(trapped)], ["Spreading", yn(spreading)], ["Gas/fuel involved", yn(fuelInvolved)],
      ])}
      actions={[
        "Get everyone out and stay low under smoke — do not use lifts.",
        "Do not re-enter the building for any reason, including belongings.",
        "Close doors behind you as you leave to slow the fire's spread.",
        "Move to the agreed assembly point, away from the building and any parked fuel/gas sources.",
        "Tell responders on arrival if anyone is unaccounted for or a gas/fuel source is nearby.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is anyone trapped inside?" value={trapped} onChange={setTrapped} />
        <CriticalQuestionToggle label="Is the fire spreading?" value={spreading} onChange={setSpreading} />
        <CriticalQuestionToggle label="Is a gas cylinder or fuel involved?" value={fuelInvolved} onChange={setFuelInvolved} />
      </div>
    </EmergencyCaseFlow>
  );
}

function FloodGuidedWorkflow() {
  const [rising, setRising] = useState<boolean | null>(null);
  const [trapped, setTrapped] = useState<boolean | null>(null);
  const [vulnerable, setVulnerable] = useState<boolean | null>(null);

  const danger = trapped === true
    ? { level: "critical" as const, message: "People are trapped by floodwater. Do not attempt a water rescue yourself unless trained." }
    : rising === true
      ? { level: "critical" as const, message: "Water is still rising. Move to higher ground now, before access routes are cut off." }
      : vulnerable === true
        ? { level: "elevated" as const, message: "Children or other vulnerable people are affected — prioritise moving them to safety first." }
        : { level: "elevated" as const, message: "Stay away from moving water and keep monitoring the water level." };

  const yn = (v: boolean | null) => (v === null ? null : v ? "Yes" : "No");

  return (
    <EmergencyCaseFlow
      title="Flood Response"
      accentClass="border-blue-500/30 bg-blue-500/5"
      danger={danger}
      callActions={[
        { label: "Call Kenya Red Cross", number: "1199" },
        { label: "Call Ambulance Dispatch", number: "922" },
      ]}
      scenarioKey="flood"
      draftDescription={buildDraftDescription("Flood", [
        ["Water rising", yn(rising)], ["Trapped", yn(trapped)], ["Vulnerable people affected", yn(vulnerable)],
      ])}
      actions={[
        "Move to higher ground as early as possible.",
        "Never walk or drive through moving water, even if it looks shallow.",
        "Stay away from electrical equipment if you are standing in or near water.",
        "If someone is in fast water, throw them something that floats rather than entering the water yourself.",
        "Keep children and vulnerable people together and account for everyone before moving.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is the water rising?" value={rising} onChange={setRising} />
        <CriticalQuestionToggle label="Is anyone trapped?" value={trapped} onChange={setTrapped} />
        <CriticalQuestionToggle label="Are children or other vulnerable people affected?" value={vulnerable} onChange={setVulnerable} />
      </div>
    </EmergencyCaseFlow>
  );
}

function GasLeakGuidedWorkflow() {
  const [active, setActive] = useState<boolean | null>(null);
  const [symptoms, setSymptoms] = useState<boolean | null>(null);
  const [occupied, setOccupied] = useState<boolean | null>(null);

  const danger = symptoms === true
    ? { level: "critical" as const, message: "Someone is showing symptoms (dizziness, headache, nausea). Get everyone outside into fresh air now." }
    : active === true
      ? { level: "critical" as const, message: "The leak is still active. Do not use switches, flames, or phones inside — evacuate immediately." }
      : occupied === true
        ? { level: "elevated" as const, message: "The building is occupied — make sure everyone has evacuated before anything else." }
        : { level: "elevated" as const, message: "Stay outside and away from the building until the fire service or utility provider confirms it is safe." };

  const yn = (v: boolean | null) => (v === null ? null : v ? "Yes" : "No");

  return (
    <EmergencyCaseFlow
      title="Gas Leak Response"
      accentClass="border-amber-500/30 bg-amber-500/5"
      danger={danger}
      callActions={[{ label: "Call Fire & Rescue", number: "999" }]}
      scenarioKey="gas_leak"
      draftDescription={buildDraftDescription("Gas leak", [
        ["Leak active", yn(active)], ["Symptoms present", yn(symptoms)], ["Building occupied", yn(occupied)],
      ])}
      actions={[
        "Do not switch any electrical switches, use a phone, or light a flame inside the building.",
        "If safe to do so, open doors and windows on your way out.",
        "Leave the building and move well away from it.",
        "Only shut off a gas valve yourself if you know how and it is safe to reach — otherwise wait for professionals.",
        "Do not go back in for any reason until the fire service or utility provider confirms it is safe.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is the leak still active?" value={active} onChange={setActive} />
        <CriticalQuestionToggle label="Is anyone experiencing symptoms (dizziness, headache, nausea)?" value={symptoms} onChange={setSymptoms} />
        <CriticalQuestionToggle label="Is the building currently occupied?" value={occupied} onChange={setOccupied} />
      </div>
    </EmergencyCaseFlow>
  );
}

function BuildingCollapseGuidedWorkflow() {
  const [peopleTrapped, setPeopleTrapped] = useState<boolean | null>(null);
  const [unstable, setUnstable] = useState<boolean | null>(null);

  const danger = peopleTrapped === true
    ? { level: "critical" as const, message: "People are trapped in the structure. Keep everyone else back and wait for trained rescue teams." }
    : unstable === true
      ? { level: "critical" as const, message: "The structure is still unstable — keep everyone clear of the collapse zone; further collapse is possible." }
      : { level: "elevated" as const, message: "Keep a safe distance from the structure until rescue teams assess it." };

  const yn = (v: boolean | null) => (v === null ? null : v ? "Yes" : "No");

  return (
    <EmergencyCaseFlow
      title="Building Collapse Response"
      accentClass="border-stone-500/30 bg-stone-500/5"
      danger={danger}
      callActions={[
        { label: "Call Kenya Red Cross (Search & Rescue)", number: "1199" },
        { label: "Call Ambulance Dispatch", number: "922" },
      ]}
      scenarioKey="building_collapse"
      draftDescription={buildDraftDescription("Building collapse", [
        ["People trapped", yn(peopleTrapped)], ["Structure still unstable", yn(unstable)],
      ])}
      actions={[
        "Keep everyone away from the collapse zone — further collapse is possible.",
        "Do not attempt to enter the structure or move debris yourself.",
        "If you can safely hear or see a trapped person, note their approximate location for responders — do not approach.",
        "Watch for hazards nearby: gas, electrical lines, or leaning structures.",
        "Wait for trained search-and-rescue teams before anyone approaches the site.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle label="Are people trapped in the structure?" value={peopleTrapped} onChange={setPeopleTrapped} />
        <CriticalQuestionToggle label="Is the structure still unstable?" value={unstable} onChange={setUnstable} />
      </div>
    </EmergencyCaseFlow>
  );
}

// Handles both "robbery" and "theft" -- the backend's robbery_response
// playbook is dimension-level (criminal_security), so it already covers
// theft too (migration 0085's own header); theft was previously excluded
// here purely by an oversight in the trigger condition (fixed at the call
// site below), not a real content gap. scenarioKey/title adapt so a theft
// report doesn't read as if it were misreported as a robbery.
function RobberyGuidedWorkflow({ scenarioKey = "robbery", title = "Robbery / Crime Response Guided Protocol" }: { scenarioKey?: string; title?: string }) {
  const [offenderPresent, setOffenderPresent] = useState<boolean | null>(null);
  const [weaponsVisible, setWeaponsVisible] = useState<boolean | null>(null);
  const [safeToSpeak, setSafeToSpeak] = useState<boolean | null>(null);

  const danger = offenderPresent === true && weaponsVisible === true
    ? { level: "critical" as const, message: "The offender is present and weapons are visible. Do not resist or confront — prioritise your safety." }
    : offenderPresent === true
      ? { level: "critical" as const, message: "The offender may still be nearby. Move to a safe location before doing anything else." }
      : safeToSpeak === false
        ? { level: "elevated" as const, message: "If it isn't safe to speak, stay on the line silently — the operator can still act on your call." }
        : { level: "elevated" as const, message: "Once safe, report what happened and preserve any evidence at the scene." };

  return (
    <EmergencyCaseFlow
      title={title}
      accentClass="border-red-500/30 bg-red-500/5"
      danger={danger}
      callActions={[{ label: "Call Police", number: "999" }]}
      scenarioKey={scenarioKey}
      draftDescription={buildDraftDescription(scenarioKey === "theft" ? "Theft" : "Robbery", [
        ["Offender still present or nearby", offenderPresent === null ? null : offenderPresent ? "Yes" : "No"],
        ["Weapons visible", weaponsVisible === null ? null : weaponsVisible ? "Yes" : "No"],
        ["Safe to speak", safeToSpeak === null ? null : safeToSpeak ? "Yes" : "No"],
      ])}
      actions={[
        "Do not resist or confront an armed or threatening offender — your safety comes first.",
        "Move to a safe location as soon as you can do so without drawing attention.",
        "If it is not safe to speak, stay on the line — the operator can still dispatch help.",
        "Once safe, avoid touching or moving anything at the scene until police arrive.",
        "Note details only if it is safe to do so: description, direction of flight, vehicle.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is the offender still present or nearby?" value={offenderPresent} onChange={setOffenderPresent} />
        <CriticalQuestionToggle label="Are weapons visible?" value={weaponsVisible} onChange={setWeaponsVisible} />
        <CriticalQuestionToggle label="Is it safe for you to speak right now?" value={safeToSpeak} onChange={setSafeToSpeak} />
      </div>
    </EmergencyCaseFlow>
  );
}

function DrowningGuidedWorkflow() {
  const [pulledFromWater, setPulledFromWater] = useState<boolean | null>(null);
  const [breathing, setBreathing] = useState<"normal" | "abnormal" | "none" | null>(null);

  const danger = pulledFromWater === false
    ? { level: "critical" as const, message: "Do not enter the water yourself unless trained — throw a flotation object instead and call for a trained rescuer." }
    : breathing === "none"
      ? { level: "critical" as const, message: "The person is not breathing. Begin CPR immediately and continue until help arrives." }
      : breathing === "abnormal"
        ? { level: "critical" as const, message: "Breathing is abnormal — stay with the person, keep them warm, and get medical help urgently." }
        : { level: "elevated" as const, message: "Keep the person warm and monitor their breathing closely until help arrives." };

  const breathingLabel: Record<"normal" | "abnormal" | "none", string> = { normal: "Normal", abnormal: "Abnormal", none: "Not breathing" };

  return (
    <EmergencyCaseFlow
      title="Drowning Response"
      accentClass="border-cyan-500/30 bg-cyan-500/5"
      danger={danger}
      callActions={[{ label: "Call Ambulance Dispatch", number: "922" }]}
      scenarioKey="drowning"
      draftDescription={buildDraftDescription("Drowning", [
        ["Pulled from water", pulledFromWater === null ? null : pulledFromWater ? "Yes" : "No"],
        ["Breathing", breathing ? breathingLabel[breathing] : null],
      ])}
      actions={[
        "If the person is still in the water and you are not a trained rescuer, throw a flotation object rather than entering the water.",
        "Once out of the water, check whether they are breathing normally.",
        "If not breathing normally, begin CPR immediately and continue until help arrives.",
        "Remove wet clothing if possible and keep the person warm — cold-water drowning carries a hypothermia risk.",
        "Get medical attention even if the person seems to recover: complications can appear hours later.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle label="Has the person been pulled out of the water?" value={pulledFromWater} onChange={setPulledFromWater} />
        <div className="rounded-lg border border-border bg-card p-2.5 space-y-1.5">
          <span className="text-xs font-medium text-foreground">Is the person breathing?</span>
          <div className="flex flex-wrap gap-1.5">
            {([
              { key: "normal", label: "Breathing normally" },
              { key: "abnormal", label: "Breathing abnormally" },
              { key: "none", label: "Not breathing" },
            ] as const).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setBreathing(opt.key)}
                className={cn("px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all",
                  breathing === opt.key ? "bg-red-600 text-white border-red-600" : "bg-muted/40 text-muted-foreground border-border")}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </EmergencyCaseFlow>
  );
}

// ─── The five widgets below close the gap a direct browser click-through
// audit found: cardiac_arrest/stroke/poisoning/domestic_violence/
// mental_health_crisis/suicide_self_harm all had real, tested backend
// playbooks (migrations 0086/0087) but no bespoke frontend widget --
// selecting them showed only the generic 4-tab wizard. Critical questions
// below are copied verbatim from server/pathwayEngine's seeded question
// labels so the two never drift silently out of sync.

function CardiacArrestGuidedWorkflow() {
  const [breathing, setBreathing] = useState<boolean | null>(null);
  const [aedAvailable, setAedAvailable] = useState<boolean | null>(null);

  const danger = breathing === false
    ? { level: "critical" as const, message: "The person is not breathing normally. Begin CPR immediately — do not wait for an ambulance to arrive." }
    : { level: "elevated" as const, message: "Call for help now and keep the person calm and still while you wait." };

  return (
    <EmergencyCaseFlow
      title="Cardiac Arrest / Heart Attack Response"
      accentClass="border-rose-500/30 bg-rose-500/5"
      danger={danger}
      callActions={[{ label: "Call Ambulance Dispatch", number: "922" }]}
      scenarioKey="cardiac_arrest"
      draftDescription={buildDraftDescription("Cardiac arrest", [
        ["Breathing normally", breathing === null ? null : breathing ? "Yes" : "No"],
        ["AED available", aedAvailable === null ? null : aedAvailable ? "Yes" : "No"],
      ])}
      actions={[
        "Check responsiveness and breathing before starting anything.",
        "Call for emergency help before beginning compressions.",
        "If not breathing normally, push hard and fast in the centre of the chest, 100 to 120 compressions per minute.",
        "If an AED is available, use it as soon as possible and follow its voice instructions.",
        "Continue until professional help arrives or the person shows signs of life.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is the person breathing normally?" value={breathing} onChange={setBreathing} />
        <CriticalQuestionToggle label="Is an AED (automated defibrillator) available nearby?" value={aedAvailable} onChange={setAedAvailable} />
      </div>
    </EmergencyCaseFlow>
  );
}

function StrokeGuidedWorkflow() {
  const [fastSigns, setFastSigns] = useState<boolean | null>(null);
  const [onsetTime, setOnsetTime] = useState("");

  const danger = fastSigns === true
    ? { level: "critical" as const, message: "FAST signs present (face, arm, or speech). Call an ambulance now — every minute matters for stroke treatment." }
    : { level: "elevated" as const, message: "Note the exact time symptoms started and call for help." };

  return (
    <EmergencyCaseFlow
      title="Stroke Response"
      accentClass="border-purple-500/30 bg-purple-500/5"
      danger={danger}
      callActions={[{ label: "Call Ambulance Dispatch", number: "922" }]}
      scenarioKey="stroke"
      draftDescription={buildDraftDescription("Stroke", [
        ["FAST signs present", fastSigns === null ? null : fastSigns ? "Yes" : "No"],
        ["Onset time", onsetTime.trim() || null],
      ])}
      actions={[
        "Call 922 for ambulance dispatch immediately.",
        "Note the exact time symptoms started, or when the person was last seen normal — tell this to responders.",
        "Do not give the person food, drink, or medication.",
        "If the person is unconscious or vomiting, turn them onto their side.",
        "Keep the person calm and reassured while you wait.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle
          label="Sudden face drooping, arm weakness, or slurred speech (even if it has since improved)?"
          value={fastSigns}
          onChange={setFastSigns}
        />
        <div className="rounded-lg border border-border bg-card p-2.5 space-y-1.5">
          <span className="text-xs font-medium text-foreground">What time did symptoms start, or when were they last seen normal?</span>
          <Input type="text" value={onsetTime} onChange={(e) => setOnsetTime(e.target.value)} placeholder="e.g. 2:30pm, or 'about an hour ago'" className="text-xs" />
        </div>
      </div>
    </EmergencyCaseFlow>
  );
}

function PoisoningGuidedWorkflow() {
  const [conscious, setConscious] = useState<boolean | null>(null);
  const [substance, setSubstance] = useState("");

  const danger = conscious === false
    ? { level: "critical" as const, message: "The person is not conscious and breathing normally. Be ready to begin CPR and call an ambulance now." }
    : { level: "elevated" as const, message: "Call the KNH Poison Information Centre or an ambulance — do not attempt to treat this yourself." };

  return (
    <EmergencyCaseFlow
      title="Poisoning Response"
      accentClass="border-violet-500/30 bg-violet-500/5"
      danger={danger}
      callActions={[
        { label: "Call Ambulance Dispatch", number: "922" },
        { label: "Call Poison Control (KNH)", number: "020 272 6300" },
      ]}
      scenarioKey="poisoning"
      draftDescription={buildDraftDescription("Poisoning", [
        ["Conscious and breathing normally", conscious === null ? null : conscious ? "Yes" : "No"],
        ["Substance", substance.trim() || null],
      ])}
      actions={[
        "Call 922 for ambulance dispatch, or the KNH Poison Information Centre: 020 272 6300.",
        "Do not induce vomiting or give anything by mouth unless a professional instructs you to.",
        "If possible, bring the container, packaging, or substance with you.",
        "If the person is unconscious or not breathing normally, be ready to begin CPR.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is the person conscious and breathing normally?" value={conscious} onChange={setConscious} />
        <div className="rounded-lg border border-border bg-card p-2.5 space-y-1.5">
          <span className="text-xs font-medium text-foreground">What was taken or what was the person exposed to, if known?</span>
          <Input type="text" value={substance} onChange={(e) => setSubstance(e.target.value)} placeholder="e.g. paraffin, medication name, pesticide" className="text-xs" />
        </div>
      </div>
    </EmergencyCaseFlow>
  );
}

// Domestic Violence & GBV: one of the highest safety/legal-stakes
// categories in the whole taxonomy, previously a dead generic wizard.
// Branches locally (never guessing which situation applies) into the
// three real backend scenarios migration 0086 built playbooks for.
function DomesticViolenceGuidedWorkflow() {
  // All hooks declared unconditionally at the top -- React's Rules of
  // Hooks forbid calling useState inside an if/branch, since the set of
  // hooks called must be identical on every render regardless of which
  // "situation" is selected. Branching below only ever changes what's
  // RENDERED, never which hooks run.
  const [situation, setSituation] = useState<"domestic_violence" | "sexual_assault" | "femicide" | null>(null);
  const [abuserPresent, setAbuserPresent] = useState<boolean | null>(null);
  const [within72h, setWithin72h] = useState<boolean | null>(null);
  const [othersInDanger, setOthersInDanger] = useState<boolean | null>(null);
  const [suspectPresent, setSuspectPresent] = useState<boolean | null>(null);
  const [abuserHasAccess, setAbuserHasAccess] = useState<boolean | null>(null);
  const [needsMedicalCare, setNeedsMedicalCare] = useState<boolean | null>(null);
  const [childrenAtRisk, setChildrenAtRisk] = useState<boolean | null>(null);

  if (!situation) {
    return (
      <div className="rounded-2xl border border-pink-500/30 bg-pink-500/5 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-base text-pink-700 dark:text-pink-400">
          <Shield className="h-5 w-5" />
          <span>Domestic Violence & GBV</span>
        </div>
        <p className="text-xs text-muted-foreground">What's happening, specifically? This changes the safety steps and who HAKI recommends you contact.</p>
        <div className="space-y-2">
          {([
            { key: "domestic_violence" as const, label: "Domestic or gender-based violence", desc: "Ongoing violence or threat, at home or from a partner." },
            { key: "sexual_assault" as const, label: "Sexual assault", desc: "A sexual assault has just happened or recently happened." },
            { key: "femicide" as const, label: "Killing or life-threatening violence", desc: "Someone has been killed or is in mortal danger." },
          ]).map((opt) => (
            <button key={opt.key} onClick={() => setSituation(opt.key)} className="w-full text-left rounded-xl border border-border bg-card p-3 hover:border-pink-500 transition-all">
              <span className="block text-sm font-semibold text-foreground">{opt.label}</span>
              <span className="block text-[11px] text-muted-foreground">{opt.desc}</span>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">
          GBV Hotline: <a href="tel:1195" className="font-bold text-primary underline">1195 (toll-free)</a> — confidential support, any time, whether or not you choose an option above.
        </p>
      </div>
    );
  }

  if (situation === "sexual_assault") {
    const danger = abuserPresent === true
      ? { level: "critical" as const, message: "The person who did this may still be nearby. Get to a safe location first." }
      : within72h === true
        ? { level: "elevated" as const, message: "Seeking medical care soon matters: some treatments are most effective within 72 hours." }
        : { level: "elevated" as const, message: "The GBV Hotline can guide you through medical care and reporting at your own pace." };
    return (
      <EmergencyCaseFlow
        title="Sexual Assault Response Guided Protocol"
        accentClass="border-pink-500/30 bg-pink-500/5"
        danger={danger}
        callActions={[{ label: "Call GBV Hotline", number: "1195" }]}
        scenarioKey="sexual_assault"
        draftDescription={buildDraftDescription("Sexual assault", [
          ["Person who did this present or able to reach you", abuserPresent === null ? null : abuserPresent ? "Yes" : "No"],
          ["Happened within the last 72 hours", within72h === null ? null : within72h ? "Yes" : "No"],
        ])}
        actions={[
          "Your safety comes first: get to a safe location.",
          "Seek medical care as soon as possible — some treatments are most effective within 72 hours.",
          "If possible, avoid washing, changing clothes, or cleaning up before a medical exam so evidence is preserved — your safety and wellbeing still come first.",
          "Call the GBV Hotline: 1195 (toll-free) — a counsellor can guide you through medical care and reporting at your own pace.",
        ]}
      >
        <div className="space-y-2">
          <CriticalQuestionToggle label="Is the person who did this present or able to reach you right now?" value={abuserPresent} onChange={setAbuserPresent} />
          <CriticalQuestionToggle label="Did this happen within the last 72 hours?" value={within72h} onChange={setWithin72h} />
        </div>
      </EmergencyCaseFlow>
    );
  }

  if (situation === "femicide") {
    const danger = othersInDanger === true
      ? { level: "critical" as const, message: "Others, possibly including children, are in immediate danger. Get them to safety and call 999/112 now." }
      : { level: "critical" as const, message: "Call 999 or 112 immediately for medical dispatch if the person may still be alive." };
    return (
      <EmergencyCaseFlow
        title="Lethal Violence Response Guided Protocol"
        accentClass="border-red-600/30 bg-red-600/5"
        danger={danger}
        callActions={[{ label: "Call Police & Ambulance", number: "999" }]}
        scenarioKey="femicide"
        draftDescription={buildDraftDescription("Lethal violence", [
          ["Others (e.g. children) in immediate danger", othersInDanger === null ? null : othersInDanger ? "Yes" : "No"],
          ["Suspect still present or nearby", suspectPresent === null ? null : suspectPresent ? "Yes" : "No"],
        ])}
        actions={[
          "If the person may still be alive, call 999 or 112 immediately for medical dispatch.",
          "If others, including children, are in danger, help them get to safety first.",
          "Do not disturb the scene if a crime may have occurred.",
          "Contact the nearest police station to obtain an Occurrence Book (OB) Number.",
        ]}
      >
        <div className="space-y-2">
          <CriticalQuestionToggle label="Are other people (such as children) in immediate danger right now?" value={othersInDanger} onChange={setOthersInDanger} />
          <CriticalQuestionToggle label="Is the suspect still present or nearby?" value={suspectPresent} onChange={setSuspectPresent} />
        </div>
      </EmergencyCaseFlow>
    );
  }

  // situation === "domestic_violence"
  const danger = abuserHasAccess === true
    ? { level: "critical" as const, message: "The person who harmed you may still be able to reach you. Get to a location they cannot access first." }
    : childrenAtRisk === true
      ? { level: "elevated" as const, message: "Children may also be at risk — prioritise their safety alongside your own." }
      : { level: "elevated" as const, message: "Call the GBV Hotline for confidential support and safe-shelter referral." };
  return (
    <EmergencyCaseFlow
      title="Domestic Violence Response Guided Protocol"
      accentClass="border-pink-500/30 bg-pink-500/5"
      danger={danger}
      callActions={[{ label: "Call GBV Hotline", number: "1195" }]}
      scenarioKey="domestic_violence"
      draftDescription={buildDraftDescription("Domestic violence", [
        ["Person who harmed you present or able to reach you", abuserHasAccess === null ? null : abuserHasAccess ? "Yes" : "No"],
        ["Needs medical attention now", needsMedicalCare === null ? null : needsMedicalCare ? "Yes" : "No"],
        ["Children in the home also at risk", childrenAtRisk === null ? null : childrenAtRisk ? "Yes" : "No"],
      ])}
      actions={[
        "If it is safe to do so, move to a location the other person cannot access.",
        "Call the GBV Hotline: 1195 (toll-free) for confidential support and safe-shelter referral.",
        "Call 999 or 112 if there is an immediate physical threat.",
        "Do not confront the person who harmed you.",
        "Seek medical attention for any injury, even if it seems minor.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is the person who harmed you present or able to reach you right now?" value={abuserHasAccess} onChange={setAbuserHasAccess} />
        <CriticalQuestionToggle label="Do you need medical attention right now?" value={needsMedicalCare} onChange={setNeedsMedicalCare} />
        <CriticalQuestionToggle label="Are there children in the home who may also be at risk?" value={childrenAtRisk} onChange={setChildrenAtRisk} />
      </div>
    </EmergencyCaseFlow>
  );
}

// Mental Health Crisis: branches into general crisis vs. suicide/self-harm
// risk, matching migration 0086's two distinct playbooks -- a suicide-risk
// answer set (plan + means + prior self-harm) is the standard WHO mhGAP
// crisis-triage question set, not this app's invention.
function MentalHealthGuidedWorkflow() {
  const [situation, setSituation] = useState<"crisis" | "suicide" | null>(null);
  const [hasPlan, setHasPlan] = useState<boolean | null>(null);
  const [hasMeans, setHasMeans] = useState<boolean | null>(null);
  const [alreadyHarmed, setAlreadyHarmed] = useState<boolean | null>(null);
  const [riskToOthers, setRiskToOthers] = useState<boolean | null>(null);
  const [safeLocation, setSafeLocation] = useState<boolean | null>(null);

  if (!situation) {
    return (
      <div className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-base text-violet-700 dark:text-violet-400">
          <Brain className="h-5 w-5" />
          <span>Mental Health Crisis</span>
        </div>
        <p className="text-xs text-muted-foreground">Is there any risk the person might harm themselves?</p>
        <div className="space-y-2">
          <button onClick={() => setSituation("suicide")} className="w-full text-left rounded-xl border border-red-300 bg-red-50 dark:bg-red-950/20 p-3 hover:border-red-500 transition-all">
            <span className="block text-sm font-semibold text-red-700 dark:text-red-400">Yes, there's a risk of suicide or self-harm</span>
            <span className="block text-[11px] text-muted-foreground">The person has talked about it, has a plan, or has already harmed themselves.</span>
          </button>
          <button onClick={() => setSituation("crisis")} className="w-full text-left rounded-xl border border-border bg-card p-3 hover:border-violet-500 transition-all">
            <span className="block text-sm font-semibold text-foreground">No — this is a different kind of crisis</span>
            <span className="block text-[11px] text-muted-foreground">Severe panic, confusion, agitation, or another acute crisis.</span>
          </button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {/* Fixed a real mismatch: this link's href previously dialed
              +254722178177 while the visible label read a different number
              (0800 723 253) -- whichever number a citizen read, tapping
              dialed the other one. 0800 723 253 is the number used
              consistently everywhere else in this app (STATIC_CONTACTS,
              both EmergencyCaseFlow call buttons below), so this link now
              matches it rather than silently disagreeing with itself. */}
          Mental Health Helpline: <a href="tel:0800723253" className="font-bold text-primary underline">0800 723 253 (toll-free)</a> — Befrienders Kenya, any time.
        </p>
      </div>
    );
  }

  if (situation === "suicide") {
    const danger = alreadyHarmed === true
      ? { level: "critical" as const, message: "The person has already harmed themselves. Call 999 or 112 immediately." }
      : (hasPlan === true && hasMeans === true)
        ? { level: "critical" as const, message: "There is a specific plan and access to means — this is an emergency. Call 999 or 112 now and do not leave the person alone." }
        : { level: "elevated" as const, message: "Stay with the person if it is safe to do so, and call the Mental Health Helpline for guidance." };
    return (
      <EmergencyCaseFlow
        title="Suicide / Self-Harm Risk Guided Protocol"
        accentClass="border-red-500/30 bg-red-500/5"
        danger={danger}
        callActions={[{ label: "Call Ambulance", number: "999" }]}
        scenarioKey="suicide_self_harm"
        draftDescription={buildDraftDescription("Suicide / self-harm risk", [
          ["Has a specific plan", hasPlan === null ? null : hasPlan ? "Yes" : "No"],
          ["Has access to means", hasMeans === null ? null : hasMeans ? "Yes" : "No"],
          ["Already harmed themselves", alreadyHarmed === null ? null : alreadyHarmed ? "Yes" : "No"],
        ])}
        actions={[
          "If there is immediate danger to life, call 999 or 112.",
          "Call the Mental Health Helpline: 0800 723 253 (toll-free) — Befrienders Kenya crisis support.",
          "If it is safe to do so, remove access to the means of self-harm.",
          "Do not leave the person alone if it is safe for you to stay with them.",
          "Listen without judgment — you do not need to have the answers, just help them reach real support.",
        ]}
      >
        <div className="space-y-2">
          <CriticalQuestionToggle label="Does the person have a specific plan to end their life right now?" value={hasPlan} onChange={setHasPlan} />
          <CriticalQuestionToggle label="Do they have access to the means (pills, a weapon, a height) right now?" value={hasMeans} onChange={setHasMeans} />
          <CriticalQuestionToggle label="Has the person already harmed themselves?" value={alreadyHarmed} onChange={setAlreadyHarmed} />
        </div>
      </EmergencyCaseFlow>
    );
  }

  // situation === "crisis"
  const danger = riskToOthers === true
    ? { level: "critical" as const, message: "There is a risk of harm to the person or someone else. Call 999 or 112 now." }
    : safeLocation === false
      ? { level: "critical" as const, message: "The person is not in a safe physical location — help them move away from roads, water, or heights if it is safe to do so." }
      : { level: "elevated" as const, message: "Speak calmly and call the Mental Health Helpline for guidance." };
  return (
    <EmergencyCaseFlow
      title="Mental Health Crisis Guided Protocol"
      accentClass="border-violet-500/30 bg-violet-500/5"
      danger={danger}
      callActions={[{ label: "Call Mental Health Helpline", number: "0800 723 253" }]}
      scenarioKey="mental_health_crisis"
      draftDescription={buildDraftDescription("Mental health crisis", [
        ["Risk of harming self or someone else", riskToOthers === null ? null : riskToOthers ? "Yes" : "No"],
        ["In a safe physical location", safeLocation === null ? null : safeLocation ? "Yes" : "No"],
      ])}
      actions={[
        "Speak calmly and avoid arguing with or directly challenging what the person is experiencing.",
        "If safe to do so, move away from immediate hazards such as roads, water, or heights.",
        "Call the Mental Health Helpline: 0800 723 253 (toll-free) for guidance.",
        "If there is danger to the person or others, call 999 or 112.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is the person at risk of harming themselves or someone else right now?" value={riskToOthers} onChange={setRiskToOthers} />
        <CriticalQuestionToggle label="Is the person in a safe physical location right now (not near a road, water, or height)?" value={safeLocation} onChange={setSafeLocation} />
      </div>
    </EmergencyCaseFlow>
  );
}

// ─── Criminal Security: the 7 "crime" branches that previously fell through
// to generic treatment despite each having a real, scenario-specific
// critical question and protocol/checklist seeded in migration 0088 --
// abduction_kidnapping, enforced_disappearance, extrajudicial_killing,
// human_trafficking, physical_assault_or_threat, torture, and
// unlawful_arrest_detention (robbery/theft already had their own widget).
// DCI Hotline (0800 722 203) is the real, already-vetted number used
// throughout this file for crime reporting generally -- no new number
// invented. Per 0088's own header, these lean toward safe documentation
// and routing to free legal aid rather than invented dispatch logic, so
// the primary call action is DCI, with the danger banner itself escalating
// to "call 999" for the branches where a question reveals live physical
// danger -- matching the DomesticViolenceGuidedWorkflow/MentalHealthGuidedWorkflow
// precedent of a fixed call button plus an adaptive danger message, not a
// second button.
function CriminalSecurityGuidedWorkflow({ initialBranch }: { initialBranch?: string }) {
  const [situation, setSituation] = useState<string | null>(initialBranch ?? null);
  const [q1, setQ1] = useState<boolean | null>(null);
  const [q2, setQ2] = useState<boolean | null>(null);
  const [tortureOngoing, setTortureOngoing] = useState<"ongoing" | "occurred" | null>(null);

  if (!situation) {
    return (
      <div className="rounded-2xl border border-purple-500/30 bg-purple-500/5 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-base text-purple-700 dark:text-purple-400">
          <Shield className="h-5 w-5" />
          <span>Crime & Security</span>
        </div>
        <p className="text-xs text-muted-foreground">What's happening, specifically? This changes the safety steps and what HAKI recommends you do next.</p>
        <div className="space-y-2">
          {([
            { key: "physical_assault_or_threat", label: "Assault or Threat", desc: "Someone has been physically attacked or threatened." },
            { key: "abduction_kidnapping", label: "Abduction / Kidnapping", desc: "A person has been taken against their will." },
            { key: "human_trafficking", label: "Human Trafficking", desc: "You suspect someone is being trafficked or exploited." },
            { key: "unlawful_arrest_detention", label: "Unlawful Arrest / Detention", desc: "Someone has been arrested or is being held unlawfully." },
            { key: "torture", label: "Torture", desc: "Deliberate infliction of severe pain or suffering, by anyone." },
            { key: "enforced_disappearance", label: "Enforced Disappearance", desc: "Someone has disappeared under suspicious circumstances." },
            { key: "extrajudicial_killing", label: "Extrajudicial Killing", desc: "A suspected unlawful killing, often involving state actors." },
          ]).map((opt) => (
            <button key={opt.key} onClick={() => setSituation(opt.key)} className="w-full text-left rounded-xl border border-border bg-card p-3 hover:border-purple-500 transition-all">
              <span className="block text-sm font-semibold text-foreground">{opt.label}</span>
              <span className="block text-[11px] text-muted-foreground">{opt.desc}</span>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">
          DCI Hotline: <a href="tel:0800722203" className="font-bold text-primary underline">0800 722 203 (toll-free)</a> — whether or not you choose an option above.
        </p>
      </div>
    );
  }

  const shell = (
    title: string,
    danger: { level: "critical" | "elevated" | "monitor"; message: string },
    actions: string[],
    children: React.ReactNode,
    draftPairs: Array<[label: string, value: string | null]>,
  ) => (
    <EmergencyCaseFlow
      title={title}
      accentClass="border-purple-500/30 bg-purple-500/5"
      danger={danger}
      callActions={[{ label: "Call DCI Hotline", number: "0800 722 203" }]}
      scenarioKey={situation}
      draftDescription={buildDraftDescription(title.replace(/ Response Guided Protocol$/, ""), draftPairs)}
      actions={actions}
    >
      {children}
    </EmergencyCaseFlow>
  );

  const yesNo = (v: boolean | null) => (v === null ? null : v ? "Yes" : "No");

  if (situation === "physical_assault_or_threat") {
    const danger = q1 === true
      ? { level: "critical" as const, message: "The person who did this may still be nearby. Get to a safe location first, then call 999 or 112." }
      : q2 === true
        ? { level: "elevated" as const, message: "Seek medical attention now, then report once you are safe." }
        : { level: "elevated" as const, message: "Once safe, report this to DCI or your nearest police station for an OB number." };
    return shell("Assault / Threat Response Guided Protocol", danger, [
      "Your safety comes first: get to a safe location if the person who did this is still nearby.",
      "If you need medical attention, seek it now -- call 999 or 112 for an ambulance if needed.",
      "Once safe, report this to the nearest police station to obtain an OB number.",
      "Note details only if safe to do so: description, time, location, any witnesses.",
    ], (
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is the person who assaulted or threatened you still present or nearby?" value={q1} onChange={setQ1} />
        <CriticalQuestionToggle label="Do you need medical attention right now?" value={q2} onChange={setQ2} />
      </div>
    ), [
      ["Offender still present or nearby", yesNo(q1)],
      ["Needs medical attention", yesNo(q2)],
    ]);
  }

  if (situation === "abduction_kidnapping") {
    const danger = q1 === true
      ? { level: "critical" as const, message: "The person is still being held. Call 999 or 112 immediately and the DCI Hotline." }
      : { level: "elevated" as const, message: "Report this immediately to DCI -- time matters even after a release." };
    return shell("Abduction / Kidnapping Response Guided Protocol", danger, [
      "If the person is still being held, call 999 or 112 immediately.",
      "Call the DCI Hotline: 0800 722 203 (toll-free) to report an abduction or kidnapping.",
      "If a ransom or demand has been made, do not negotiate alone -- let trained responders handle contact.",
      "Preserve any messages, calls, or communication related to the demand as evidence.",
    ], (
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is the person still being held right now?" value={q1} onChange={setQ1} />
        <CriticalQuestionToggle label="Has a ransom or demand been made?" value={q2} onChange={setQ2} />
      </div>
    ), [
      ["Person still being held", yesNo(q1)],
      ["Ransom or demand made", yesNo(q2)],
    ]);
  }

  if (situation === "human_trafficking") {
    const danger = q1 === true
      ? { level: "critical" as const, message: "The person is in immediate danger. Call 999 or 112 now." }
      : { level: "elevated" as const, message: "Report what you know to the DCI Hotline -- even partial information can help." };
    return shell("Human Trafficking Response Guided Protocol", danger, [
      "If the person is in immediate danger, call 999 or 112 now.",
      "Call the DCI Hotline: 0800 722 203 (toll-free) to report suspected trafficking.",
      "Note identifying details safely -- never confront suspected traffickers directly.",
      "If you know the person's location, share it with responders as precisely as possible.",
    ], (
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is the person in immediate danger right now?" value={q1} onChange={setQ1} />
        <CriticalQuestionToggle label="Do you know their current location?" value={q2} onChange={setQ2} />
      </div>
    ), [
      ["Person in immediate danger", yesNo(q1)],
      ["Current location known", yesNo(q2)],
    ]);
  }

  if (situation === "unlawful_arrest_detention") {
    const danger = q2 === false
      ? { level: "elevated" as const, message: "Access to a lawyer is a constitutionally-protected right -- request this explicitly when you contact the station." }
      : { level: "elevated" as const, message: "Contact NLAS Legal Aid or DCI for guidance on next steps." };
    return shell("Unlawful Arrest / Detention Response Guided Protocol", danger, [
      "If you know where the person is being held, contact family or a lawyer and share that location.",
      "Access to a lawyer and family contact is a constitutionally-protected right -- request it explicitly.",
      "Call NLAS Legal Aid: 0800 720 640 (toll-free) for free legal assistance.",
      "Document the time, location, and circumstances of the arrest as soon as it is safe to do so.",
    ], (
      <div className="space-y-2">
        <CriticalQuestionToggle label="Do you know where the person is being held?" value={q1} onChange={setQ1} />
        <CriticalQuestionToggle label="Has the person been allowed access to a lawyer or family member?" value={q2} onChange={setQ2} />
      </div>
    ), [
      ["Location known", yesNo(q1)],
      ["Allowed access to lawyer/family", yesNo(q2)],
    ]);
  }

  if (situation === "torture") {
    const danger = tortureOngoing === "ongoing"
      ? { level: "critical" as const, message: "This is happening right now. Call 999 or 112 immediately." }
      : q1 === true
        ? { level: "elevated" as const, message: "Seek medical attention now -- a medical record can also support a future report." }
        : { level: "elevated" as const, message: "Report this to DCI or IPOA when it is safe to do so." };
    return shell("Torture Response Guided Protocol", danger, [
      "If this is happening right now, call 999 or 112 immediately.",
      "If the person needs medical attention, seek it now -- this also helps document what happened.",
      "Report to the DCI Hotline: 0800 722 203 (toll-free), or IPOA if officials were involved.",
      "Document injuries and circumstances as soon as it is safe to do so.",
    ], (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-2.5">
          <span className="text-xs font-medium text-foreground flex-1">Is this happening right now, or has it already occurred?</span>
          <div className="flex gap-1 shrink-0">
            <button type="button" onClick={() => setTortureOngoing("ongoing")} className={cn("px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all", tortureOngoing === "ongoing" ? "bg-red-600 text-white border-red-600" : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30")}>Now</button>
            <button type="button" onClick={() => setTortureOngoing("occurred")} className={cn("px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all", tortureOngoing === "occurred" ? "bg-emerald-600 text-white border-emerald-600" : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30")}>Already occurred</button>
          </div>
        </div>
        <CriticalQuestionToggle label="Does the person need medical attention right now?" value={q1} onChange={setQ1} />
      </div>
    ), [
      ["Timing", tortureOngoing === "ongoing" ? "Happening now" : tortureOngoing === "occurred" ? "Already occurred" : null],
      ["Needs medical attention", yesNo(q1)],
    ]);
  }

  if (situation === "enforced_disappearance") {
    const danger = q1 === true
      ? { level: "elevated" as const, message: "If security agencies or officials may be involved, IPOA (Independent Policing Oversight Authority) is the relevant oversight body." }
      : { level: "elevated" as const, message: "Report this to DCI as soon as possible -- details on last contact matter for the search." };
    return shell("Enforced Disappearance Response Guided Protocol", danger, [
      "Report to the DCI Hotline: 0800 722 203 (toll-free) as soon as possible.",
      "If security agencies or officials may be involved, this is also a matter for IPOA.",
      "Note exactly when and where the person was last seen or in contact.",
      "Call NLAS Legal Aid: 0800 720 640 (toll-free) for guidance on next steps.",
    ], (
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is there reason to believe security agencies or officials were involved?" value={q1} onChange={setQ1} />
      </div>
    ), [
      ["Security agencies/officials possibly involved", yesNo(q1)],
    ]);
  }

  // extrajudicial_killing
  const danger = q1 === true
    ? { level: "critical" as const, message: "Other people are in immediate danger. Call 999 or 112 now." }
    : { level: "elevated" as const, message: "Report what you witnessed to DCI or IPOA when it is safe to do so." };
  return shell("Extrajudicial Killing Response Guided Protocol", danger, [
    "If other people are in immediate danger, call 999 or 112 now.",
    "Report to the DCI Hotline: 0800 722 203 (toll-free), or IPOA if officials were involved.",
    "Do not disturb the scene if it is safe to preserve it for investigation.",
    "Document what you witnessed as soon as it is safe to do so.",
  ], (
    <div className="space-y-2">
      <CriticalQuestionToggle label="Did you witness this directly?" value={q2} onChange={setQ2} />
      <CriticalQuestionToggle label="Are other people in immediate danger right now?" value={q1} onChange={setQ1} />
    </div>
  ), [
    ["Witnessed directly", yesNo(q2)],
    ["Others in immediate danger", yesNo(q1)],
  ]);
}

// ─── Child Protection: the 3 real scenarios (child_abuse, fgm, child_labour)
// behind the "Child Protection" category, which previously hardcoded
// straight to child_abuse with no branch picker -- fgm and child_labour
// (real playbooks, migration 0086) were unreachable despite the category
// claiming to cover child protection broadly. Childline 116 throughout,
// matching this app's existing, consistently-used child-protection hotline.
function ChildProtectionGuidedWorkflow() {
  const [situation, setSituation] = useState<"child_abuse" | "fgm" | "child_labour" | null>(null);
  const [withAbuser, setWithAbuser] = useState<boolean | null>(null);
  const [needsMedicalCare, setNeedsMedicalCare] = useState<boolean | null>(null);
  const [fgmStatus, setFgmStatus] = useState<"prevent" | "at_risk" | "happened" | null>(null);
  const [immediateDanger, setImmediateDanger] = useState<boolean | null>(null);

  if (!situation) {
    return (
      <div className="rounded-2xl border border-pink-500/30 bg-pink-500/5 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-base text-pink-700 dark:text-pink-400">
          <Baby className="h-5 w-5" />
          <span>Child Protection</span>
        </div>
        <p className="text-xs text-muted-foreground">What's happening, specifically? This changes the safety steps and what HAKI recommends you do next.</p>
        <div className="space-y-2">
          <button onClick={() => setSituation("child_abuse")} className="w-full text-left rounded-xl border border-border bg-card p-3 hover:border-pink-500 transition-all">
            <span className="block text-sm font-semibold text-foreground">Child abuse</span>
            <span className="block text-[11px] text-muted-foreground">A child may be being abused, right now or recently.</span>
          </button>
          <button onClick={() => setSituation("fgm")} className="w-full text-left rounded-xl border border-border bg-card p-3 hover:border-pink-500 transition-all">
            <span className="block text-sm font-semibold text-foreground">FGM (Female Genital Mutilation)</span>
            <span className="block text-[11px] text-muted-foreground">Trying to prevent it, or responding after it has happened.</span>
          </button>
          <button onClick={() => setSituation("child_labour")} className="w-full text-left rounded-xl border border-border bg-card p-3 hover:border-pink-500 transition-all">
            <span className="block text-sm font-semibold text-foreground">Child labour</span>
            <span className="block text-[11px] text-muted-foreground">A child may be in exploitative or hazardous work.</span>
          </button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Childline Kenya: <a href="tel:116" className="font-bold text-primary underline">116 (toll-free)</a> — confidential, any time, whether or not you choose an option above.
        </p>
      </div>
    );
  }

  if (situation === "child_abuse") {
    const danger = withAbuser === true
      ? { level: "critical" as const, message: "The child is still with the person who may have harmed them. Call Childline or the police now." }
      : needsMedicalCare === true
        ? { level: "elevated" as const, message: "Seek medical attention for the child now." }
        : { level: "elevated" as const, message: "Call Childline Kenya for guidance on safe next steps." };
    return (
      <EmergencyCaseFlow
        title="Child Abuse Response Guided Protocol"
        accentClass="border-pink-500/30 bg-pink-500/5"
        danger={danger}
        callActions={[{ label: "Call Childline Kenya", number: "116" }]}
        scenarioKey="child_abuse"
        draftDescription={buildDraftDescription("Child abuse", [
          ["Child with the person who may have harmed them", withAbuser === null ? null : withAbuser ? "Yes" : "No"],
          ["Needs medical attention", needsMedicalCare === null ? null : needsMedicalCare ? "Yes" : "No"],
        ])}
        actions={[
          "If the child is still with the person who may have harmed them, call Childline or the police now.",
          "If the child needs medical attention, seek it now.",
          "Call Childline Kenya: 116 (toll-free) -- confidential, 24/7 guidance.",
          "Report to the nearest Children's Officer or police station for an OB number.",
        ]}
      >
        <div className="space-y-2">
          <CriticalQuestionToggle label="Is the child with the person who may have harmed them right now?" value={withAbuser} onChange={setWithAbuser} />
          <CriticalQuestionToggle label="Does the child need medical attention right now?" value={needsMedicalCare} onChange={setNeedsMedicalCare} />
        </div>
      </EmergencyCaseFlow>
    );
  }

  if (situation === "fgm") {
    const danger = fgmStatus === "at_risk"
      ? { level: "critical" as const, message: "The child is at immediate risk. Call Childline or the police now to try to prevent this." }
      : fgmStatus === "happened" && needsMedicalCare === true
        ? { level: "critical" as const, message: "Seek medical attention for the child immediately." }
        : { level: "elevated" as const, message: "Call Childline Kenya for guidance on safe next steps." };
    const fgmStatusLabel: Record<"prevent" | "at_risk" | "happened", string> = {
      prevent: "Trying to prevent it", at_risk: "At immediate risk", happened: "Already happened",
    };
    return (
      <EmergencyCaseFlow
        title="FGM Response Guided Protocol"
        accentClass="border-pink-500/30 bg-pink-500/5"
        danger={danger}
        callActions={[{ label: "Call Childline Kenya", number: "116" }]}
        scenarioKey="fgm"
        draftDescription={buildDraftDescription("FGM", [
          ["Status", fgmStatus ? fgmStatusLabel[fgmStatus] : null],
          ["Needs medical attention", needsMedicalCare === null ? null : needsMedicalCare ? "Yes" : "No"],
        ])}
        actions={[
          "If the child is at immediate risk and this has not yet happened, call Childline or the police now.",
          "If it has already happened and the child needs medical attention, seek it immediately.",
          "Call Childline Kenya: 116 (toll-free) -- confidential, 24/7 guidance either way.",
          "Report to the nearest Children's Officer or police station.",
        ]}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-2.5">
            <span className="text-xs font-medium text-foreground flex-1">Has this already happened, or are you trying to prevent it?</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {([
              { key: "prevent" as const, label: "Trying to prevent it" },
              { key: "at_risk" as const, label: "At immediate risk" },
              { key: "happened" as const, label: "Already happened" },
            ]).map((opt) => (
              <button key={opt.key} type="button" onClick={() => setFgmStatus(opt.key)} className={cn("py-2 px-2 text-center rounded-lg text-[11px] font-bold border transition-all", fgmStatus === opt.key ? "bg-pink-600 text-white border-pink-600" : "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/30")}>
                {opt.label}
              </button>
            ))}
          </div>
          {fgmStatus === "happened" && (
            <CriticalQuestionToggle label="Does the child need medical attention right now?" value={needsMedicalCare} onChange={setNeedsMedicalCare} />
          )}
        </div>
      </EmergencyCaseFlow>
    );
  }

  // child_labour
  const danger = immediateDanger === true
    ? { level: "critical" as const, message: "The child is in immediate physical danger. Call Childline or the police now." }
    : { level: "elevated" as const, message: "Call Childline Kenya to report this for investigation." };
  return (
    <EmergencyCaseFlow
      title="Child Labour Response Guided Protocol"
      accentClass="border-pink-500/30 bg-pink-500/5"
      danger={danger}
      callActions={[{ label: "Call Childline Kenya", number: "116" }]}
      scenarioKey="child_labour"
      draftDescription={buildDraftDescription("Child labour", [
        ["Child in immediate physical danger", immediateDanger === null ? null : immediateDanger ? "Yes" : "No"],
      ])}
      actions={[
        "If the child is in immediate physical danger, call Childline or the police now.",
        "Call Childline Kenya: 116 (toll-free) to report this for investigation.",
        "Note the nature of the work and the employer or responsible party if known.",
        "A Children's Officer can investigate and intervene even without immediate danger.",
      ]}
    >
      <div className="space-y-2">
        <CriticalQuestionToggle label="Is the child in immediate physical danger right now?" value={immediateDanger} onChange={setImmediateDanger} />
      </div>
    </EmergencyCaseFlow>
  );
}

// ─── Found Person: the symmetric counterpart to the missing-person
// workflow above, and previously entirely unbuilt -- "found_child" has
// existed as a category since this file's original category list with no
// UI at all. reportFoundPerson requires standing on the incident it
// attaches to (assertCanManageIncident) -- but reportIncident already
// makes its caller the incident's owner, so a bystander finding someone
// files their OWN incident first (creating a subject they own), then
// attaches the found-person record to it. No new backend procedure
// needed; this was a missing frontend path on top of already-real logic.
function FoundPersonGuidedWorkflow() {
  const { isAuthenticated } = useAuth();
  const [description, setDescription] = useState("");
  const [foundLocationDescription, setFoundLocationDescription] = useState("");
  const [isMinor, setIsMinor] = useState(false);
  const [caseReference, setCaseReference] = useState<{ caseId: number } | null>(null);

  const { data: scenarios } = trpc.emergency.listScenarios.useQuery();
  const missingPersonScenario = scenarios?.find((s) => s.key === "missing_person");
  const reportIncidentMutation = trpc.emergency.reportIncident.useMutation();
  const reportFoundPersonMutation = trpc.emergency.reportFoundPerson.useMutation();

  const submit = async () => {
    if (!missingPersonScenario) {
      toast.error("Structured reporting isn't available right now — call the hotlines above instead.");
      return;
    }
    try {
      const { subject } = await reportIncidentMutation.mutateAsync({
        scenarioId: missingPersonScenario.id,
        subjectType: "individual",
        locationDescription: foundLocationDescription || undefined,
        isMinor,
      });
      const record = await reportFoundPersonMutation.mutateAsync({
        incidentSubjectId: subject.id,
        description: description || undefined,
        foundLocationDescription: foundLocationDescription || undefined,
        isMinor,
      });
      setCaseReference({ caseId: record.id });
      toast.success(`Filed with HAKI — case reference #${record.id}`);
    } catch (e: any) {
      toast.error(e?.message || "Could not file this report. Please call the hotlines above.");
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 sm:p-5">
      <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-base">
        <Baby className="h-5 w-5 text-emerald-600" />
        <span>Found Person Guided Protocol</span>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        If you've found someone who appears lost, unaccompanied, or unable to say where they belong, this files a real case
        HAKI staff and partner responders can match against open missing-person reports.
      </p>
      <div className="rounded-xl bg-card border border-border p-3.5 space-y-2">
        <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
          <li>Call the Police Emergency line: <a href="tel:999" className="font-bold text-primary underline">999</a> or <a href="tel:112" className="font-bold text-primary underline">112</a> for immediate safety concerns.</li>
          <li>Stay with the person in a safe, public place if possible.</li>
        </ul>
      </div>

      {caseReference ? (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-1.5">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4" /> Filed — case reference #{caseReference.caseId}
          </p>
          {isAuthenticated && (
            <Link href="/emergency/reports" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
              <ClipboardList className="h-3.5 w-3.5" /> Track this case in My Emergency Reports
            </Link>
          )}
        </div>
      ) : isAuthenticated ? (
        <div className="rounded-xl bg-card border border-border p-3.5 space-y-3">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the person (appearance, approximate age, clothing)"
            rows={3}
            className="w-full text-xs p-2.5 rounded-lg border bg-background outline-none focus:border-emerald-500 resize-none"
          />
          <Input
            type="text"
            value={foundLocationDescription}
            onChange={(e) => setFoundLocationDescription(e.target.value)}
            placeholder="Where you found them (e.g. Kibera Olympic)"
            className="w-full text-xs p-2.5 rounded-lg border bg-background outline-none focus:border-emerald-500"
          />
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
            <input type="checkbox" checked={isMinor} onChange={(e) => setIsMinor(e.target.checked)} className="rounded border-input text-emerald-600 focus:ring-emerald-500" />
            This person appears to be a minor
          </label>
          <Button
            onClick={submit}
            disabled={reportIncidentMutation.isPending || reportFoundPersonMutation.isPending || !missingPersonScenario}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-2.5 rounded-xl gap-2"
          >
            {(reportIncidentMutation.isPending || reportFoundPersonMutation.isPending) ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardList className="h-4 w-4" />}
            File Found-Person Report
          </Button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          <button onClick={() => { window.location.href = getLoginUrl(window.location.pathname + window.location.search); }} className="text-primary font-semibold underline inline-flex items-center gap-1">
            <LogIn className="h-3 w-3" /> Sign in
          </button>{" "}
          to file a found-person report HAKI staff and partner responders can match against open missing-person cases.
        </p>
      )}
    </div>
  );
}

export default function Emergency() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState<number>(1);
  // Some categories (Natural Disaster, Medical Emergency, Crime & Security)
  // are broad umbrellas over several genuinely distinct backend scenarios
  // (earthquake vs. explosion vs. landslide; cardiac arrest vs. stroke vs.
  // overdose; robbery vs. kidnapping vs. trafficking) -- confirmed via
  // direct browser testing that without this, e.g. "Natural Disaster"
  // showed nothing backend-sourced at all (no genericScenarioKey mapping
  // exists or reasonably could, for one category id to one of several
  // unrelated scenarios). This lets the citizen pick which one within the
  // category, then everything downstream (bespoke widget if one exists,
  // real pathway/protocol/checklist content, Report to HAKI) uses that
  // real scenario key instead of nothing.
  const [subScenario, setSubScenario] = useState<{ key: string; label: string } | null>(null);

  const humanNavigationContract = useHumanNavigationContract();

  // tRPC Queries
  const { data: dbCategoriesData, isLoading: isCatLoading } = trpc.emergency.listCategories.useQuery();
  const { data: dbContactsData } = trpc.emergency.listContacts.useQuery({ category: selectedCategory || undefined });

  // Map database response or fallback to full 29 categories
  const categories: EmergencyCategoryItem[] = useMemo(() => {
    if (dbCategoriesData && dbCategoriesData.length > 0) {
      return dbCategoriesData.map((c) => ({
        id: c.id,
        slug: c.slug,
        label: c.label,
        description: c.description,
        icon: getCategoryIcon(c.icon),
        iconName: c.icon,
        color: c.color,
        group: c.group,
        exampleQuery: c.exampleQuery,
        journeyDomain: c.journeyDomain,
      }));
    }
    return ALL_EMERGENCY_CATEGORIES;
  }, [dbCategoriesData]);

  const contacts: EmergencyContact[] = useMemo(() => {
    const list = dbContactsData && dbContactsData.length > 0
      ? dbContactsData.map((c) => ({
        name: c.name,
        number: c.phone,
        tollFree: c.phone.startsWith("0800") || ["999", "112", "1199", "116", "1195", "922"].includes(c.phone),
        whatsapp: c.altPhone?.includes("+") ? c.altPhone : undefined,
        description: c.description || "Emergency hotline",
        traffic: "low" as const,
        category: c.category,
      }))
      : STATIC_CONTACTS;
    // 922 (the real national ambulance dispatch line) is the single most
    // universally relevant number -- most emergencies need medical
    // transport -- but emergency_contacts has no sortOrder column, so the
    // DB's own row order isn't guaranteed. Pin it first explicitly rather
    // than hope for the right insertion order.
    return [...list].sort((a, b) => (a.number === "922" ? -1 : b.number === "922" ? 1 : 0));
  }, [dbContactsData]);

  const category = categories.find((c) => c.id === selectedCategory || c.slug === selectedCategory);
  const guidanceKey = selectedCategory?.replace(/^emergency-/, "") || "";
  // Fixed: this used to fall back to CATEGORY_GUIDANCE["accident"] for any
  // unmapped category -- road-trauma triage steps shown for domestic
  // violence, suicide intervention, human trafficking, and more. No
  // fallback now; a category either has its own real guidance or shows an
  // honest "not yet available" state (Step 3 below), never someone else's.
  const guidance = guidanceKey ? CATEGORY_GUIDANCE[guidanceKey] ?? null : null;
  const contactHints = guidance?.contacts ?? CATEGORY_CONTACT_HINTS[guidanceKey];

  const relevantContacts = contactHints
    ? contacts.filter((c) => contactHints.some((cat) => c.category.includes(cat) || cat.includes(c.category)))
    : contacts.slice(0, 5);

  const groups = useMemo(() => Array.from(new Set(categories.map((c) => c.group))), [categories]);

  const { isAuthenticated } = useAuth();
  const missingPersonMeta = MISSING_PERSON_CATEGORIES[guidanceKey];
  const genericScenarioKey = subScenario?.key || CATEGORY_TO_SCENARIO_KEY[guidanceKey];
  const subBranches = SUB_SCENARIO_BRANCHES[guidanceKey];
  const needsSubSelection = Boolean(subBranches && !subScenario);
  // Every scenario below now renders through EmergencyCaseFlow (or, for the
  // missing/found-person widgets, its own complete self-contained flow),
  // which already contains everything the old Step 1-5 tab bar shows
  // (contacts, facilities, guidance, report) -- rendering both would
  // recreate the exact duplication this redesign removed. Live-confirmed
  // broken before this fix on `?scenario=torture`: a full second "Step 1:
  // Contacts" tab bar rendered underneath the real, differentiated protocol
  // widget, with its own separate, more generic contact list.
  //
  // Grouped by what actually gates each one from the outer scope, since
  // several of these components branch *internally* on their own local
  // state rather than on guidanceKey/genericScenarioKey:
  //   - Domestic Violence, Mental Health, Child Protection each have an
  //     internal picker (e.g. domestic_violence/sexual_assault/femicide)
  //     that this outer scope never sees -- checking the outer category
  //     once covers every internal branch.
  //   - Crime & Security's 7 branches and Missing/Found Person DO set a
  //     distinct genericScenarioKey/guidanceKey per branch, checked
  //     individually.
  const hasUnifiedFlow = !needsSubSelection && (
    guidanceKey === "fire" || guidanceKey === "flood" || guidanceKey === "gas_leak" || guidanceKey === "building_collapse" ||
    guidanceKey === "accident" || guidanceKey === "road_accident" || guidanceKey === "drowning" ||
    genericScenarioKey === "cardiac_arrest" || genericScenarioKey === "stroke" || genericScenarioKey === "poisoning" ||
    // Robbery / Theft
    guidanceKey === "robbery" || guidanceKey === "crime_in_progress" || guidanceKey === "theft" ||
    genericScenarioKey === "robbery" || genericScenarioKey === "theft" ||
    // Crime & Security's 7 branches
    ["physical_assault_or_threat", "abduction_kidnapping", "human_trafficking", "unlawful_arrest_detention", "torture", "enforced_disappearance", "extrajudicial_killing"].includes(genericScenarioKey ?? "") ||
    // Domestic Violence (covers its internal sexual_assault/femicide branches too)
    genericScenarioKey === "domestic_violence" ||
    // Mental Health / Suicide (covers its internal crisis/suicide branches too)
    genericScenarioKey === "mental_health_crisis" || genericScenarioKey === "suicide_self_harm" ||
    // Child Protection (covers its internal child_abuse/fgm/child_labour branches too) --
    // checked on guidanceKey, not genericScenarioKey, same reason as its render condition below.
    guidanceKey === "child_protection" ||
    // Missing / Found Person -- both have their own complete, self-contained
    // flow (including their own trackable-case creation), never ReportToHakiPanel.
    Boolean(missingPersonMeta) || guidanceKey === "found_child" ||
    // Reference/directory categories, not incidents -- see their render
    // condition above for why they get their own calm treatment.
    guidanceKey === "contacts" || guidanceKey === "first-aid"
  );

  // Consumes the "?scenario=" deep link server/routers/udre.ts's keyword
  // fast-path already promises (e.g. typing "there is a fire" redirects
  // to "/emergency?scenario=structure_fire", verified real and tested in
  // server/emergencyKeywordScenarioReconciliation.test.ts) -- confirmed by
  // direct browser testing that this page never read that param at all,
  // so every one of those redirects silently landed on the generic hub
  // instead of the matching category. Runs once categories have loaded,
  // and only when nothing is already selected, so it never fights a
  // citizen who has already started navigating manually.
  const searchString = useSearch();
  useEffect(() => {
    if (isCatLoading || selectedCategory) return;
    const params = new URLSearchParams(searchString);

    // Direct category deep link (e.g. from Life Services -> Emergencies,
    // which already knows the real category id via emergency.listCategories)
    // -- same selection a citizen gets from tapping the category card
    // itself, just pre-applied from the URL.
    //
    // Normalizes to the matched category's real `.id` (the legacy
    // underscore id every lookup in this file is keyed on) rather than
    // reusing whatever string was literally in the URL. Found live while
    // testing: a `?category=` link built from the DB SLUG (hyphenated,
    // e.g. "emergency-mental-health") previously got stored as-is, so
    // `guidanceKey` (derived from selectedCategory) came out hyphenated
    // ("mental-health") and silently matched none of CATEGORY_GUIDANCE/
    // CATEGORY_TO_SCENARIO_KEY/CATEGORY_CONTACT_HINTS's underscore keys --
    // same class of bug as the emergency-legal-aid id mismatch, just
    // triggered by the URL instead of a missing LEGACY_ID_MAP entry. The
    // real category-card click handler already uses `cat.id` directly
    // (line ~3442), so this only affected the URL deep-link path.
    const categoryParam = params.get("category");
    const matchedCategory = categoryParam ? categories.find((c) => c.id === categoryParam || c.slug === categoryParam) : undefined;
    if (matchedCategory) {
      setSelectedCategory(matchedCategory.id);
      setActiveStep(1);
      return;
    }

    const scenarioParam = params.get("scenario");
    if (!scenarioParam) return;

    const directEntry = Object.entries(CATEGORY_TO_SCENARIO_KEY).find(([, v]) => v === scenarioParam);
    if (directEntry) {
      setSelectedCategory(directEntry[0]);
      setActiveStep(1);
      return;
    }
    for (const [catId, branches] of Object.entries(SUB_SCENARIO_BRANCHES)) {
      const match = branches.find((b) => b.key === scenarioParam);
      if (match) {
        setSelectedCategory(catId);
        setSubScenario({ key: match.key, label: match.label });
        setActiveStep(1);
        return;
      }
    }
  }, [searchString, isCatLoading, selectedCategory, categories]);
  // Real, backend-sourced pathway/protocol/checklist preview for this
  // scenario (migration 0055's engine) -- shown alongside the static
  // CATEGORY_GUIDANCE content below, never replacing it: only 6 dimension
  // types have real seed content today (see EMERGENCY_ARCHITECTURE_DESIGN_GATE.md
  // Part E), so most categories would show nothing if this were the only
  // source. Real content is additive; the static fallback stays for
  // everything the engine doesn't cover yet.
  const { data: pathwayPreview } = trpc.emergency.previewPathwaysForScenario.useQuery(
    { scenarioKey: genericScenarioKey || "" },
    { enabled: !!genericScenarioKey }
  );
  // Real Facilities data (capability-matched organizations), replacing the
  // CATEGORY_GUIDANCE.facilities hardcoded hospital lists -- see
  // server/routers/emergency.ts's previewRespondersForScenario for why this
  // can't reuse rankRespondersForDimension pre-report. No distance claim:
  // production has no real organization coordinates yet, so an honest
  // capability-matched list (or an honest empty state) replaces the
  // fabricated "status: available" + invented distance the old data had.
  const { data: respondersPreview } = trpc.emergency.previewRespondersForScenario.useQuery(
    { scenarioKey: genericScenarioKey || "" },
    { enabled: !!genericScenarioKey }
  );
  const tabs = genericScenarioKey
    ? [
      { n: 1, label: "Contacts" },
      { n: 2, label: "Facilities" },
      { n: 3, label: "Guidance" },
      { n: 4, label: "Evidence & Log" },
      { n: 5, label: "Report to HAKI" },
    ]
    : [
      { n: 1, label: "Contacts" },
      { n: 2, label: "Facilities" },
      { n: 3, label: "Guidance" },
      { n: 4, label: "Evidence & Log" },
    ];

  useHumanNavigationDisclosureTelemetry({
    surface: "emergency",
    enabled: humanNavigationContract.enabled && Boolean(selectedCategory),
  });

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {selectedCategory && (
            <button
              onClick={() => { setSelectedCategory(null); setActiveStep(1); setSubScenario(null); }}
              className="p-2 rounded-xl hover:bg-muted transition-colors cursor-pointer"
              aria-label="Back to emergency categories"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <span className="text-red-600">⚡</span>
              {selectedCategory ? category?.label : "Your Emergency Services"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {selectedCategory
                ? (category?.description || "Follow these verified emergency steps immediately")
                : "Select your situation below to access instant hotlines and guided resolution workflows."}
            </p>
            {selectedCategory && humanNavigationContract.enabled && (
              <GuidanceDisclosure verification="needs_confirmation" availability="connection_limited" assisted compact />
            )}
          </div>
        </div>
        {isAuthenticated && (
          <Link
            href="/emergency/reports"
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <ClipboardList className="h-3.5 w-3.5" /> My Reports
          </Link>
        )}
      </div>

      <PublicAlertsBanner />

      {/* The "quick select chips" row that used to live here (Fire/
            Accident/Missing Child/Medical/Flood/Crime/Gender Violence/
            Legal Aid) called the exact same setSelectedCategory(cat.id)
            as the full grouped category grid below -- same handler, same
            destinations, zero behavioral difference. On a page whose
            whole point is "real hotline numbers and the situation
            selector visible with as little scrolling as possible," an
            entire duplicate entry point to the same 6-8 categories was
            pure cost: it pushed the Hotlines strip further down for no
            new capability. Removed; every one of those categories is
            still one tap away in the grid below, with the same speed. */}

      {/* ─── CATEGORY SELECTED VIEW ─── */}
      {selectedCategory ? (
        <div className="space-y-5">

          {/* Broad-umbrella categories (Natural Disaster / Medical Emergency /
                Crime & Security) ask which real situation this is before showing
                anything backend-sourced -- confirmed by direct testing that
                guessing (or showing nothing) was the previous behaviour. */}
          {needsSubSelection && subBranches && (
            <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4 sm:p-5 space-y-3">
              <p className="text-sm font-bold text-foreground">What's happening, specifically?</p>
              <p className="text-xs text-muted-foreground">
                This helps HAKI show the right critical questions, safety steps, and first aid for your exact situation.
              </p>
              <div className="grid grid-cols-1 gap-2">
                {subBranches.map((b) => (
                  <button
                    key={b.key}
                    onClick={() => setSubScenario({ key: b.key, label: b.label })}
                    className="text-left rounded-xl border border-border bg-card p-3 hover:border-primary hover:shadow-sm transition-all flex items-center justify-between gap-2"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-foreground">{b.label}</span>
                      <span className="block text-[11px] text-muted-foreground">{b.description}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Not sure, or none of these fit? Call the hotline above now — you don't need to answer this to get help.
              </p>
            </div>
          )}

          {/* Specialized interactive guided workflows for Missing/Found Persons & Road Accident */}
          {!needsSubSelection && missingPersonMeta && <MissingChildGuidedWorkflow isMinor={missingPersonMeta.isMinor} personLabel={missingPersonMeta.personLabel} />}
          {!needsSubSelection && guidanceKey === "found_child" && <FoundPersonGuidedWorkflow />}
          {!needsSubSelection && (guidanceKey === "accident" || guidanceKey === "road_accident") && <RoadAccidentGuidedWorkflow />}
          {!needsSubSelection && guidanceKey === "fire" && <FireGuidedWorkflow />}
          {!needsSubSelection && guidanceKey === "flood" && <FloodGuidedWorkflow />}
          {!needsSubSelection && guidanceKey === "gas_leak" && <GasLeakGuidedWorkflow />}
          {!needsSubSelection && guidanceKey === "building_collapse" && <BuildingCollapseGuidedWorkflow />}
          {/* theft previously fell through to generic treatment despite
              robbery_response (migration 0085) already covering it -- a
              trigger-condition oversight, not a missing backend. */}
          {!needsSubSelection && (guidanceKey === "robbery" || guidanceKey === "crime_in_progress" || genericScenarioKey === "robbery") && <RobberyGuidedWorkflow />}
          {!needsSubSelection && (guidanceKey === "theft" || genericScenarioKey === "theft") && <RobberyGuidedWorkflow scenarioKey="theft" title="Theft Response Guided Protocol" />}
          {!needsSubSelection && guidanceKey === "drowning" && <DrowningGuidedWorkflow />}
          {!needsSubSelection && genericScenarioKey === "cardiac_arrest" && <CardiacArrestGuidedWorkflow />}
          {!needsSubSelection && genericScenarioKey === "stroke" && <StrokeGuidedWorkflow />}
          {!needsSubSelection && genericScenarioKey === "poisoning" && <PoisoningGuidedWorkflow />}
          {!needsSubSelection && genericScenarioKey === "domestic_violence" && <DomesticViolenceGuidedWorkflow />}
          {!needsSubSelection && (genericScenarioKey === "mental_health_crisis" || genericScenarioKey === "suicide_self_harm") && <MentalHealthGuidedWorkflow />}
          {!needsSubSelection && ["physical_assault_or_threat", "abduction_kidnapping", "human_trafficking", "unlawful_arrest_detention", "torture", "enforced_disappearance", "extrajudicial_killing"].includes(genericScenarioKey ?? "") && (
            <CriminalSecurityGuidedWorkflow initialBranch={genericScenarioKey ?? undefined} />
          )}
          {/* child_protection is self-contained (its own 3-way branch
              picker, same shape as DomesticViolenceGuidedWorkflow) rather
              than going through the outer SUB_SCENARIO_BRANCHES mechanism
              "crime" uses -- CATEGORY_TO_SCENARIO_KEY.child_protection
              defaults genericScenarioKey to "child_abuse", so this checks
              guidanceKey (the category itself) instead. */}
          {!needsSubSelection && guidanceKey === "child_protection" && <ChildProtectionGuidedWorkflow />}

          {/* Emergency Contacts & First Aid Guides are reference/directory
              categories, not incidents -- their own DB descriptions say so
              ("Directory of toll-free emergency hotlines" / step-by-step
              first aid reference), but they were rendering the identical
              alarm-toned 5-step incident wizard (including an "Evidence &
              Log" step) as a real emergency. Calmer, purpose-built
              treatment instead; both are included in hasUnifiedFlow so the
              old wizard never renders underneath either. */}
          {!needsSubSelection && guidanceKey === "contacts" && <EmergencyContactsReference contacts={contacts} />}
          {!needsSubSelection && guidanceKey === "first-aid" && (
            <FirstAidGuidesReference onSelectCategory={(key) => { setSelectedCategory(key); setActiveStep(1); setSubScenario(null); }} />
          )}

          {/* The old generic Step 1-5 tab bar below is now skipped entirely
              for scenarios EmergencyCaseFlow already handles in full
              (hasUnifiedFlow) -- rendering both recreated the exact
              duplication (two call buttons, two protocol checklists, two
              facilities lists) this redesign exists to remove. */}
          {!hasUnifiedFlow && (
          <>
          {/* Step navigation tabs -- still shown even before a sub-selection
                is made above, using whatever generic content already applies
                (e.g. robbery_response for "crime" by default); the branch
                picker is a shortcut to more specific content, not a gate. */}
          <div className="flex gap-1 p-1 bg-muted rounded-xl overflow-x-auto">
            {tabs.map(({ n, label }) => (
              <button
                key={n}
                onClick={() => setActiveStep(n)}
                className={cn(
                  "flex-1 min-w-[90px] py-2 px-3 rounded-lg text-xs font-semibold transition-all",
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
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-red-700 dark:text-red-400 font-medium">
                  Call immediately — state your exact location and situation details clearly.
                </p>
              </div>
              {(relevantContacts.length > 0 ? relevantContacts : contacts.slice(0, 5)).map((c) => (
                <div key={c.number + c.name} className="rounded-xl border border-border bg-card p-3 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm text-foreground truncate">{c.name}</p>
                      {c.tollFree && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 shrink-0">
                          TOLL FREE
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{c.description}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <a
                      href={`tel:${c.number}`}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {c.number}
                    </a>
                    {c.whatsapp && (
                      <a
                        href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#25D366] text-white text-xs font-semibold hover:bg-[#25D366]/90 transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
              <button
                onClick={() => setActiveStep(2)}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-xs sm:text-sm hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
              >
                Next: Find Facilities & Referral Network <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Step 2: Facilities -- real, capability-matched organizations
              (server/routers/emergency.ts previewRespondersForScenario),
              never a hardcoded hospital list. No distance/status claims:
              production has no real organization coordinates yet, so this
              is honest about what's actually known rather than inventing
              "available" or a plausible-looking distance. */}
          {activeStep === 2 && (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground leading-relaxed">
                Organizations with a verified or claimed capability to respond to this situation.
              </p>
              {respondersPreview && respondersPreview.length > 0 ? (
                respondersPreview.map((r) => (
                  <div key={`${r.organizationId}-${r.capabilityKey}`} className="rounded-xl border border-border bg-card p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-foreground">{r.canonicalName ?? "Unnamed organization"}</span>
                      <Badge variant="outline" className="text-[10px] uppercase shrink-0">{r.verificationStatus}</Badge>
                    </div>
                    {r.capabilityKey && <p className="text-xs text-muted-foreground">{r.capabilityKey.replace(/_/g, " ")}</p>}
                    {r.contactPhone && (
                      <a href={`tel:${r.contactPhone}`} className="inline-flex items-center gap-1 text-xs text-primary font-semibold mt-1">
                        <Phone className="h-3 w-3" /> Call: {r.contactPhone}
                      </a>
                    )}
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-border bg-muted/30 p-4 text-center text-xs text-muted-foreground">
                  No specific organization is confirmed for this situation yet — contact the primary emergency hotline above; responders will direct you to the right facility.
                </div>
              )}
              <button
                onClick={() => setActiveStep(3)}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-xs sm:text-sm hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
              >
                Next: Life-Saving Step-by-Step Guidance <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Step 3: Life-Saving Guidance */}
          {activeStep === 3 && (
            <div className="space-y-3">
              {pathwayPreview && pathwayPreview.length > 0 && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2.5">
                  <p className="text-[10px] font-bold text-indigo-800 uppercase tracking-wide flex items-center gap-1.5">
                    <Route className="h-3.5 w-3.5" /> Response plan (from HAKI's verified pathway engine)
                  </p>
                  <p className="text-[10px] text-indigo-700">
                    Reporting this will activate: {pathwayPreview.map((p: any) => p.pathway?.label).filter(Boolean).join(", ")}.
                    {pathwayPreview.some((p: any) => p.activationType === "conditional") && " Some pathways only activate when they apply (e.g. if a minor is involved)."}
                  </p>
                  {pathwayPreview.flatMap((p: any) => p.stages).filter((s: any) => s.protocol).map((s: any, idx: number) => (
                    <div key={`${s.protocol.id}-${idx}`} className="rounded-lg bg-card border border-indigo-100 p-2.5 space-y-1">
                      <p className="text-[10px] font-bold text-foreground">{s.protocol.label}</p>
                      <ol className="space-y-1">
                        {(s.protocol.stepsJson as any[]).map((step: any) => (
                          <li key={step.order} className={cn("text-[11px] flex gap-1.5", step.warning ? "text-red-700 font-semibold" : "text-foreground")}>
                            {step.warning && <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />}
                            <span>{step.order}. {step.instruction}</span>
                          </li>
                        ))}
                      </ol>
                      {s.protocol.sourceName && <p className="text-[9px] text-muted-foreground">Source: {s.protocol.sourceName}</p>}
                    </div>
                  ))}
                </div>
              )}
              {guidance ? (
                <p className="text-xs text-muted-foreground">
                  Follow these verified action steps in order.
                </p>
              ) : (
                <div className="rounded-xl border border-border bg-muted/30 p-4 text-center text-xs text-muted-foreground">
                  Detailed step-by-step guidance isn't available yet for this specific category. Call the hotline above — they will guide you through what to do next.
                </div>
              )}
              {guidance?.guidance.map((g) => (
                <div
                  key={g.step}
                  className={cn(
                    "rounded-xl border p-3 flex items-start gap-3",
                    g.warning ? "border-amber-500/30 bg-amber-500/10" : "border-border bg-card"
                  )}
                >
                  <div className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-bold",
                    g.warning ? "bg-amber-500 text-white" : "bg-primary text-primary-foreground"
                  )}>
                    {g.step}
                  </div>
                  <p className={cn("text-xs sm:text-sm leading-relaxed", g.warning ? "text-amber-800 dark:text-amber-300 font-medium" : "text-foreground")}>
                    {g.warning && <AlertTriangle className="h-3.5 w-3.5 inline mr-1 mb-0.5" />}
                    {g.action}
                  </p>
                </div>
              ))}
              <button
                onClick={() => setActiveStep(4)}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-xs sm:text-sm hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
              >
                Next: Evidence Guidance & Reporting <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Step 4: Evidence & Incident Reporting */}
          {activeStep === 4 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-card p-4 space-y-2">
                <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
                  <Camera className="h-4 w-4 text-primary" />
                  Evidence & Documentation Protocol
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {guidance?.evidenceNote || "Collect photos, video logs, or witness details where safe."}
                </p>
              </div>
              {pathwayPreview?.flatMap((p: any) => p.stages).filter((s: any) => s.checklist).map((s: any, idx: number) => (
                <div key={`${s.checklist.id}-${idx}`} className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2">
                  <h3 className="font-semibold text-sm text-indigo-900 flex items-center gap-2">
                    <ListChecks className="h-4 w-4" /> {s.checklist.label}
                  </h3>
                  <p className="text-[10px] text-indigo-700">Have this information ready — it's what HAKI will ask for when you report.</p>
                  <ul className="space-y-1">
                    {s.checklist.items.map((item: any) => (
                      <li key={item.id} className="text-xs text-foreground flex items-start gap-1.5">
                        <span className="text-indigo-400">•</span>
                        <span>{item.label}{item.isRequired && <span className="text-red-500">*</span>}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
                  <Mic className="h-4 w-4 text-primary" />
                  Incident Attachment
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Files stay on this device only — HAKI does not submit them anywhere. Bring or send them yourself when you file your report.
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <label className="flex flex-col items-center gap-1.5 py-3 rounded-xl border border-border bg-muted/30 hover:bg-muted transition-colors text-xs font-medium text-muted-foreground cursor-pointer">
                    <Camera className="h-5 w-5 text-primary" />
                    Photo
                    <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => e.target.files?.[0] && toast.success(`Saved on this device: ${e.target.files[0].name}`)} />
                  </label>
                  <label className="flex flex-col items-center gap-1.5 py-3 rounded-xl border border-border bg-muted/30 hover:bg-muted transition-colors text-xs font-medium text-muted-foreground cursor-pointer">
                    <Mic className="h-5 w-5 text-primary" />
                    Video
                    <input type="file" accept="video/*" capture="environment" className="sr-only" onChange={(e) => e.target.files?.[0] && toast.success(`Saved on this device: ${e.target.files[0].name}`)} />
                  </label>
                  <label className="flex flex-col items-center gap-1.5 py-3 rounded-xl border border-border bg-muted/30 hover:bg-muted transition-colors text-xs font-medium text-muted-foreground cursor-pointer">
                    <Mic className="h-5 w-5 text-primary" />
                    Voice Note
                    <input type="file" accept="audio/*" capture="user" className="sr-only" onChange={(e) => e.target.files?.[0] && toast.success(`Saved on this device: ${e.target.files[0].name}`)} />
                  </label>
                </div>
              </div>
              {genericScenarioKey && (
                <button
                  onClick={() => setActiveStep(5)}
                  className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-xs sm:text-sm hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
                >
                  Next: Report to HAKI <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {/* Step 5: Real, trackable incident reporting */}
          {activeStep === 5 && genericScenarioKey && (
            <ReportToHakiPanel scenarioKey={genericScenarioKey} />
          )}
          </>
          )}

        </div>
      ) : (
        /* ─── MAIN EMERGENCY GATEWAY ─── */
        <div className="space-y-6">

          {/* Hotline contacts strip -- collapsed by default. This used to
              stack 6 full-width cards above "What's Your Emergency?",
              pushing the actual decision below the fold on every visit.
              The numbers are a reference a citizen checks occasionally, not
              the first thing they need when they already know what's
              wrong -- so it folds into one line and expands on request. */}
          <Collapsible defaultOpen={false} className="group">
            <CollapsibleTrigger className="w-full text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between gap-2 py-1">
              <span className="flex items-center gap-1.5">
                <ChevronDown className="h-3.5 w-3.5 transition-transform group-data-[state=open]:rotate-180" />
                National Emergency Hotlines
              </span>
              <span className="text-[10px] font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Toll-Free & Direct</span>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2 pt-2.5">
              {contacts.slice(0, 6).map((c) => (
                <div key={c.number + c.name} className="rounded-xl border border-border bg-card p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">{c.name}</span>
                      {c.tollFree && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">TOLL FREE</span>}
                    </div>
                    <p className="text-xs text-muted-foreground">{c.description}</p>
                  </div>
                  <a href={`tel:${c.number}`} className="bg-red-600 text-white hover:bg-red-700 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" />
                    {c.number}
                  </a>
                </div>
              ))}
            </CollapsibleContent>
          </Collapsible>

          <Separator />

          {/* "What's Your Emergency?" Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                <Siren className="h-4 w-4 text-red-600" />
                What's Your Emergency?
              </h2>
              {!isCatLoading && (
                <span className="text-[10px] font-medium text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                  {categories.length} Emergency Categories
                </span>
              )}
            </div>

            {isCatLoading ? (
              // Never fall through to the static ALL_EMERGENCY_CATEGORIES
              // list while the real taxonomy is still loading -- that
              // list includes categories with no backend scenario at all
              // (Terror Incident, Public Disorder, Burns, Electrical
              // Hazard) and splits Missing Person into ids the live
              // taxonomy no longer uses. A citizen on a slow connection
              // (this app's own target case) could tap one mid-load and
              // land on a dead end. A skeleton is honest about "still
              // loading"; the stale fallback is not.
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" aria-label="Loading emergency categories">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-14 rounded-xl border border-border bg-muted/40 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-5">
                {groups.map((group) => (
                  <div key={group} className="space-y-2">
                    <p className="text-xs font-bold text-primary uppercase tracking-wider">{group}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {categories.filter((c) => c.group === group).map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => { setSelectedCategory(cat.id); setActiveStep(1); setSubScenario(null); }}
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-xl border text-left transition-all hover:shadow-md active:scale-[0.98]",
                            cat.color
                          )}
                        >
                          <span className="shrink-0">{cat.icon}</span>
                          <span className="text-xs sm:text-sm font-semibold leading-tight flex-1">{cat.label}</span>
                          <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
