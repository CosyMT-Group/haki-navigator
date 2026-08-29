/**
 * ContextIntakePage — Feature Implementation 03 (FI-03)
 *
 * Citizen Context Intake: a lightweight 3-step wizard that collects citizen
 * context before launching the Citizen Journey Orchestrator. The collected
 * context is stored in sessionStorage and passed as a fully-populated
 * UDREExecutionContext to OrchestratorPage, enabling the UDRE decision engine
 * to produce personalised, context-aware results.
 *
 * Route: /intake/:workflowSlug
 *
 * Steps:
 *   1. Who are you?    — persona type (citizen / business / ngo / government / visitor)
 *   2. Where are you?  — county (Kenya counties dropdown)
 *   3. What do you have? — documents held (checkboxes for common civic documents)
 *
 * On completion: writes context to sessionStorage under
 *   `haki_context_<workflowSlug>` and navigates to /orchestrate/:workflowSlug.
 * Skip link: navigates directly to /orchestrate/:workflowSlug without context.
 *
 * Architecture constraints (Architecture Freeze):
 *   - No new DB tables, schema changes, or tRPC routers.
 *   - All civic knowledge comes from CKM/UDRE — nothing hardcoded except
 *     the Kenya counties list (static geography, not civic knowledge).
 *   - Context shape matches UDREExecutionContext from shared/udre.ts exactly.
 */
import { useState } from "react";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { useParams, useLocation } from "wouter";
import {
  ChevronLeft,
  ChevronRight,
  User,
  MapPin,
  FileText,
  CheckCircle,
  ArrowRight,
  Building2,
  Heart,
  Globe,
  Landmark,
  Loader2,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Progress } from "../components/ui/progress";
import { Checkbox } from "../components/ui/checkbox";
import { Label } from "../components/ui/label";
import type { UDREExecutionContext } from "../../../shared/udre";

// ─── Static Data ──────────────────────────────────────────────────────────────
// Kenya counties — static geography, not civic knowledge
const KENYA_COUNTIES = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu",
  "Garissa", "Homa Bay", "Isiolo", "Kajiado", "Kakamega", "Kericho",
  "Kiambu", "Kilifi", "Kirinyaga", "Kisii", "Kisumu", "Kitui",
  "Kwale", "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera",
  "Marsabit", "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi",
  "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua", "Nyeri",
  "Samburu", "Siaya", "Taita-Taveta", "Tana River", "Tharaka-Nithi",
  "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot",
];

// Common civic documents a citizen may hold
const COMMON_DOCUMENTS = [
  { slug: "national-id", label: "National ID Card" },
  { slug: "passport", label: "Passport" },
  { slug: "birth-certificate", label: "Birth Certificate" },
  { slug: "kra-pin", label: "KRA PIN Certificate" },
  { slug: "nhif-card", label: "NHIF Card" },
  { slug: "nssf-card", label: "NSSF Card" },
  { slug: "driving-license", label: "Driving Licence" },
  { slug: "business-registration", label: "Business Registration Certificate" },
  { slug: "title-deed", label: "Title Deed / Land Documents" },
  { slug: "academic-certificates", label: "Academic Certificates" },
  { slug: "marriage-certificate", label: "Marriage Certificate" },
  { slug: "death-certificate", label: "Death Certificate" },
];

// Persona type options
type PersonaType = "citizen" | "business" | "ngo" | "government" | "visitor";

const PERSONA_OPTIONS: {
  value: PersonaType;
  label: string;
  description: string;
  icon: React.ElementType;
}[] = [
  {
    value: "citizen",
    label: "Individual Citizen",
    description: "I am a Kenyan citizen seeking a personal service",
    icon: User,
  },
  {
    value: "business",
    label: "Business / Company",
    description: "I am acting on behalf of a registered business",
    icon: Building2,
  },
  {
    value: "ngo",
    label: "NGO / Civil Society",
    description: "I represent a non-governmental or civil society organisation",
    icon: Heart,
  },
  {
    value: "government",
    label: "Government Official",
    description: "I am a government employee or official",
    icon: Landmark,
  },
  {
    value: "visitor",
    label: "Visitor / Foreigner",
    description: "I am a foreign national or visitor to Kenya",
    icon: Globe,
  },
];

// ─── Step Indicator ───────────────────────────────────────────────────────────

function StepIndicator({
  step,
  total,
  labels,
}: {
  step: number;
  total: number;
  labels: string[];
}) {
  return (
    <div className="space-y-2">
      <Progress value={(step / total) * 100} className="h-1.5" />
      <div className="flex justify-between text-xs text-muted-foreground">
        {labels.map((label, i) => (
          <span
            key={i}
            className={i + 1 === step ? "text-primary font-medium" : i + 1 < step ? "text-green-600" : ""}
          >
            {i + 1 < step ? "✓ " : ""}{label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Step 1: Persona ──────────────────────────────────────────────────────────

function StepPersona({
  value,
  onChange,
}: {
  value: PersonaType | null;
  onChange: (v: PersonaType) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-foreground">Who are you?</h2>
        <p className="text-sm text-muted-foreground mt-1">
          This helps us tailor the guidance to your situation.
        </p>
      </div>
      <div className="space-y-2">
        {PERSONA_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              onClick={() => onChange(opt.value)}
              className={`w-full flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                selected
                  ? "border-primary bg-primary/10"
                  : "border-border bg-background hover:border-primary/40 hover:bg-muted"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                  selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold ${selected ? "text-primary" : "text-foreground"}`}>
                  {opt.label}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{opt.description}</p>
              </div>
              {selected && <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Step 2: County ───────────────────────────────────────────────────────────

function StepCounty({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [search, setSearch] = useState("");
  const filtered = KENYA_COUNTIES.filter((c) =>
    c.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-foreground">Where are you?</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Select your county so we can show you the right offices and contacts.
        </p>
      </div>

      {/* Search filter */}
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search county…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-2.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-background"
        />
      </div>

      {/* County grid */}
      <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-1">
        {filtered.map((county) => {
          const selected = value === county;
          return (
            <button
              key={county}
              onClick={() => onChange(county)}
              className={`px-3 py-2 rounded-lg text-sm text-left transition-all border ${
                selected
                  ? "bg-primary text-primary-foreground border-primary font-medium"
                  : "bg-background text-foreground border-border hover:border-primary/40 hover:bg-muted"
              }`}
            >
              {county}
            </button>
          );
        })}
        {filtered.length === 0 && (
          <p className="col-span-2 text-sm text-muted-foreground text-center py-4">
            No county found for "{search}"
          </p>
        )}
      </div>

      {value && (
        <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          Selected: <strong>{value}</strong>
          <button
            onClick={() => onChange("")}
            className="ml-auto text-xs text-muted-foreground hover:text-foreground underline"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Step 3: Documents ────────────────────────────────────────────────────────

function StepDocuments({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  function toggle(slug: string) {
    onChange(
      value.includes(slug) ? value.filter((d) => d !== slug) : [...value, slug]
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-foreground">What do you have?</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Select the documents you currently hold. This helps us identify which
          steps you can complete immediately.
        </p>
      </div>

      <div className="space-y-2">
        {COMMON_DOCUMENTS.map((doc) => {
          const checked = value.includes(doc.slug);
          return (
            <label
              key={doc.slug}
              className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                checked
                  ? "border-primary bg-primary/10"
                  : "border-border bg-background hover:border-primary/40"
              }`}
            >
              <Checkbox
                id={doc.slug}
                checked={checked}
                onCheckedChange={() => toggle(doc.slug)}
                className="flex-shrink-0"
              />
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <FileText className={`w-4 h-4 flex-shrink-0 ${checked ? "text-primary" : "text-muted-foreground"}`} />
                <span className={`text-sm ${checked ? "text-primary font-medium" : "text-foreground"}`}>
                  {doc.label}
                </span>
              </div>
              {checked && <CheckCircle className="w-4 h-4 text-primary flex-shrink-0" />}
            </label>
          );
        })}
      </div>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {value.map((slug) => {
            const doc = COMMON_DOCUMENTS.find((d) => d.slug === slug);
            return (
              <Badge key={slug} variant="secondary" className="text-xs bg-primary/10 text-primary">
                {doc?.label ?? slug}
              </Badge>
            );
          })}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        You can skip this step if you are unsure. You can always update your
        documents later.
      </p>
    </div>
  );
}

// ─── Session Storage Key ──────────────────────────────────────────────────────

export const INTAKE_CONTEXT_KEY = (workflowSlug: string) =>
  `haki_context_${workflowSlug}`;

// ─── Main Page ────────────────────────────────────────────────────────────────

const STEP_LABELS = ["Who", "Where", "Documents"];
const TOTAL_STEPS = 3;

// Reads whatever was previously saved for this workflow (e.g. via
// OrchestratorPage's "Update profile" link) so revisiting the wizard edits
// your existing answers instead of silently discarding them and starting
// over blank.
function readExistingContext(workflowSlug: string | undefined): UDREExecutionContext | null {
  if (!workflowSlug) return null;
  try {
    const raw = sessionStorage.getItem(INTAKE_CONTEXT_KEY(workflowSlug));
    return raw ? (JSON.parse(raw) as UDREExecutionContext) : null;
  } catch {
    return null;
  }
}

export default function ContextIntakePage() {
  const { workflowSlug } = useParams<{ workflowSlug: string }>();
  const [, navigate] = useLocation();
  const existingContext = useState(() => readExistingContext(workflowSlug))[0];

  const [step, setStep] = useState(1);
  const [persona, setPersona] = useState<PersonaType | null>(existingContext?.citizenProfile?.personaType ?? null);
  const [county, setCounty] = useState(existingContext?.citizenProfile?.county ?? "");
  const [documents, setDocuments] = useState<string[]>(existingContext?.citizenProfile?.documents ?? []);
  const [submitting, setSubmitting] = useState(false);

  function handleSkip() {
    navigate(`/orchestrate/${workflowSlug}`);
  }

  function handleBack() {
    if (step > 1) setStep((s) => s - 1);
  }

  function handleNext() {
    if (step < TOTAL_STEPS) {
      setStep((s) => s + 1);
    } else {
      handleSubmit();
    }
  }

  function handleSubmit() {
    setSubmitting(true);
    // Build the UDREExecutionContext from collected inputs
    const context: UDREExecutionContext = {
      citizenProfile: {
        personaType: persona ?? "citizen",
        county: county || undefined,
        country: "KE",
        documents: documents.length > 0 ? documents : undefined,
      },
      location: county
        ? { county, country: "KE" }
        : undefined,
      journeyState: {
        currentWorkflowSlug: workflowSlug,
      },
    };

    // Persist to sessionStorage so OrchestratorPage can read it
    try {
      sessionStorage.setItem(
        INTAKE_CONTEXT_KEY(workflowSlug!),
        JSON.stringify(context)
      );
    } catch {
      // sessionStorage unavailable — context will be minimal
    }

    navigate(`/orchestrate/${workflowSlug}`);
  }

  // Can the user proceed from the current step?
  const canProceed =
    step === 1 ? persona !== null :
    step === 2 ? true :  // county is optional
    true;                // documents are optional

  return (

    <div className="max-w-lg mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        {step > 1 ? (
          <button
            onClick={handleBack}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>
        ) : (
          // Real browser history when there is any (returns to wherever the
          // user actually came from -- a workflow page, Navigate, etc.),
          // not a hardcoded "/search" that was wrong for every other entry
          // point into this intake flow.
          <ContextualBackButton fallbackHref="/search" label="Search" className="!min-h-0 !px-0 !-ml-0" />
        )}
        <button
          onClick={handleSkip}
          className="text-xs text-muted-foreground hover:text-foreground underline transition-colors"
        >
          Skip intake
        </button>
      </div>

      {/* Step indicator */}
      <StepIndicator step={step} total={TOTAL_STEPS} labels={STEP_LABELS} />

      {/* Step content */}
      <div className="min-h-[320px]">
        {step === 1 && (
          <StepPersona value={persona} onChange={setPersona} />
        )}
        {step === 2 && (
          <StepCounty value={county} onChange={setCounty} />
        )}
        {step === 3 && (
          <StepDocuments value={documents} onChange={setDocuments} />
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-3 pt-2">
        {step > 1 && (
          <Button
            variant="outline"
            onClick={handleBack}
            className="flex-1"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
        )}
        <Button
          onClick={handleNext}
          disabled={!canProceed || submitting}
          className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          {submitting ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Starting…</>
          ) : step === TOTAL_STEPS ? (
            <>Start Journey <ArrowRight className="w-4 h-4 ml-1" /></>
          ) : (
            <>Next <ChevronRight className="w-4 h-4 ml-1" /></>
          )}
        </Button>
      </div>

      {/* Step 2/3 optional hint */}
      {(step === 2 || step === 3) && (
        <p className="text-center text-xs text-muted-foreground">
          This step is optional.{" "}
          <button onClick={handleNext} className="underline hover:text-foreground">
            Skip this step
          </button>
        </p>
      )}
    </div>

  );
}
