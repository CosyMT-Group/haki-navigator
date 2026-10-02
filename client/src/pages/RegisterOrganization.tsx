import React, { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Building2, Lock, Loader2, CheckCircle2, MapPin, Phone, Layers, ShieldCheck } from "lucide-react";
import { TaxonomyCascadeSelect } from "@/components/TaxonomyCascadeSelect";

type FormState = {
  name: string;
  acronym: string;
  taxonomyNodeSlug: string | null;
  institutionType: string;
  industry: string;
  registrationNumber: string;
  contactPersonName: string;
  contactEmail: string;
  contactPhone: string;
  area: string;
  countyCode: string;
  town: string;
  physicalAddress: string;
  description: string;
  websiteUrl: string;
  logoUrl: string;
  nseListed: boolean;
  brsRegistered: boolean;
};

const EMPTY_FORM: FormState = {
  name: "", acronym: "", taxonomyNodeSlug: null, institutionType: "", industry: "",
  registrationNumber: "", contactPersonName: "", contactEmail: "", contactPhone: "",
  area: "", countyCode: "", town: "", physicalAddress: "", description: "",
  websiteUrl: "", logoUrl: "", nseListed: false, brsRegistered: false,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/.+/i;

// Client-side validation mirrors the server's zod schema in
// businesses.registerOrganization exactly — the server is the real
// authority (never trust the client), this is real-time UX only.
function validate(form: FormState): Partial<Record<keyof FormState, string>> {
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (form.name.trim().length < 2) errors.name = "Organization name is required.";
  if (!form.taxonomyNodeSlug) errors.taxonomyNodeSlug = "Select a sector at minimum.";
  if (form.contactPersonName.trim().length < 2) errors.contactPersonName = "A contact person's name is required.";
  if (!EMAIL_RE.test(form.contactEmail.trim())) errors.contactEmail = "Enter a valid contact email.";
  if (form.contactPhone.trim().length < 7) errors.contactPhone = "Enter a valid contact phone number.";
  if (form.area.trim().length < 2) errors.area = "Area/locality is required.";
  if (form.websiteUrl.trim() && !URL_RE.test(form.websiteUrl.trim())) errors.websiteUrl = "Enter a valid URL, including https://.";
  if (form.logoUrl.trim() && !URL_RE.test(form.logoUrl.trim())) errors.logoUrl = "Enter a valid URL, including https://.";
  return errors;
}

function Field({ label, error, required, children, hint }: { label: string; error?: string; required?: boolean; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">
        {label}{required && <span className="text-rose-500"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

function Section({ icon: Icon, title, description, children }: { icon: React.ElementType; title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4 pb-6 border-b border-border last:border-b-0 last:pb-0">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-foreground">{title}</h2>
          {description && <p className="text-[11px] text-muted-foreground">{description}</p>}
        </div>
      </div>
      <div className="space-y-4 pl-10">{children}</div>
    </div>
  );
}

export default function RegisterOrganization() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [touched, setTouched] = useState<Partial<Record<keyof FormState, boolean>>>({});
  const [confirmation, setConfirmation] = useState<{ classificationPath: string[]; county: string | null; contactsLinked: number; institutionType: string | null } | null>(null);

  // Real, canonical dropdown sources -- never hardcoded arrays. The
  // institution-type vocabulary is the same 23-value controlled list this
  // session's taxonomy work established (organization_institution_types),
  // and counties are the real, live 47-county registry, both already used
  // by the Directory's own cascade/filter UI.
  const { data: institutionTypes } = trpc.organizations.getInstitutionTypes.useQuery();
  const { data: counties } = trpc.organizations.getCounties.useQuery();

  // businesses.registerOrganization already rejects a second registration
  // server-side (one organization per user) -- this check surfaces that
  // upfront instead of letting someone fill out the full 13-field form only
  // to hit a CONFLICT error on submit. enabled only once authenticated, so
  // this never fires for the signed-out gate below.
  const myDashboard = trpc.businesses.getMyBusinessDashboard.useQuery(undefined, { enabled: isAuthenticated });

  const registerMutation = trpc.businesses.registerOrganization.useMutation({
    onSuccess: (data) => {
      // AccountIdentityMenu (the header) queries getMyBusinessDashboard as
      // soon as the user is authenticated, so it's already cached as `null`
      // by the time this mutation resolves. Without invalidating here, the
      // dashboard the "Go to your workspace" button links to shows the
      // stale "Claim your business" empty state on a client-side SPA
      // navigation -- only a full page reload happened to refetch and show
      // the real data.
      utils.businesses.getMyBusinessDashboard.invalidate();
      setConfirmation(data.summary);
    },
    onError: (err) => {
      toast({ title: "Could not submit registration", description: err.message, variant: "destructive" });
    },
  });

  const errors = validate(form);
  const hasErrors = Object.keys(errors).length > 0;

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const markTouched = (key: keyof FormState) => () => setTouched((prev) => ({ ...prev, [key]: true }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(Object.fromEntries(Object.keys(form).map((k) => [k, true])) as Record<keyof FormState, boolean>);
    if (hasErrors) return;
    registerMutation.mutate({
      name: form.name.trim(),
      acronym: form.acronym.trim() || undefined,
      taxonomyNodeSlug: form.taxonomyNodeSlug ?? undefined,
      institutionType: form.institutionType || undefined,
      industry: form.industry.trim() || undefined,
      registrationNumber: form.registrationNumber.trim() || undefined,
      nseListed: form.nseListed,
      brsRegistered: form.brsRegistered,
      contactPersonName: form.contactPersonName.trim(),
      contactEmail: form.contactEmail.trim(),
      contactPhone: form.contactPhone.trim(),
      area: form.area.trim(),
      countyCode: form.countyCode || undefined,
      town: form.town.trim() || undefined,
      physicalAddress: form.physicalAddress.trim() || undefined,
      description: form.description.trim() || undefined,
      websiteUrl: form.websiteUrl.trim() || undefined,
      logoUrl: form.logoUrl.trim() || undefined,
    });
  };

  if (authLoading) {
    return <div className="p-8 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" /></div>;
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8 text-muted-foreground" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black uppercase tracking-tight">Sign in to register your organization</h1>
          <p className="text-muted-foreground text-sm">HAKI uses one real identity system for every account — sign in first, then register your organization under it.</p>
        </div>
        <Button onClick={() => (window.location.href = getLoginUrl("/organizations/register"))} className="h-12 px-8 font-black uppercase tracking-wider">
          Sign in
        </Button>
      </div>
    );
  }

  if (myDashboard.isLoading) {
    return <div className="p-8 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" /></div>;
  }

  if (myDashboard.data?.profile) {
    const owned = myDashboard.data.profile as any;
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
          <Building2 className="w-8 h-8 text-muted-foreground" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black uppercase tracking-tight">You already manage an organization</h1>
          <p className="text-muted-foreground text-sm">
            HAKI supports one organization per account. <span className="font-bold text-foreground">{owned.name}</span> is
            already registered under yours — contact HAKI support if you need to register an additional one.
          </p>
        </div>
        <Button onClick={() => navigate("/organizations/edit")} className="h-12 px-8 font-black uppercase tracking-wider">
          Go to Edit Organization
        </Button>
      </div>
    );
  }

  if (confirmation) {
    // Reflects exactly what the transaction persisted -- never a generic
    // "success" message claiming sections that weren't actually written.
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8 text-emerald-600" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black uppercase tracking-tight">Registration submitted</h1>
          <p className="text-muted-foreground text-sm">Your organization is on file and awaiting review by the HAKI team. It will not appear publicly until approved.</p>
        </div>
        <Card className="text-left border-border shadow-none">
          <CardContent className="p-5 space-y-3 text-sm">
            {confirmation.classificationPath.length > 0 && (
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">Classification</div>
                <div className="font-semibold text-foreground">{confirmation.classificationPath.join(" → ")}</div>
              </div>
            )}
            {confirmation.institutionType && (
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">Institution Type</div>
                <div className="font-semibold text-foreground">{confirmation.institutionType}</div>
              </div>
            )}
            {confirmation.county && (
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">Location</div>
                <div className="font-semibold text-foreground">{confirmation.county}</div>
              </div>
            )}
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">Contacts Linked</div>
              <div className="font-semibold text-foreground">{confirmation.contactsLinked}</div>
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1">Verification</div>
              <div className="font-semibold text-amber-600">Pending review</div>
            </div>
          </CardContent>
        </Card>
        <Button onClick={() => navigate("/business/dashboard")} className="h-12 px-8 font-black uppercase tracking-wider">
          Go to your workspace
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-primary" />
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Register your organization</h1>
        </div>
        <p className="text-muted-foreground text-sm">
          Submit your organization's details for review. It becomes publicly visible on HAKI once the HAKI team approves it — until then, only you can see it in your workspace.
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate>
        <Card className="border-border shadow-none">
          <CardContent className="p-6 space-y-6">

            <Section icon={Building2} title="Organization Identity">
              <Field label="Official / legal name" required error={touched.name ? errors.name : undefined}>
                <Input value={form.name} onChange={set("name")} onBlur={markTouched("name")} placeholder="e.g. Acme Water Solutions Ltd" />
              </Field>
              <Field label="Abbreviation / acronym (optional)" hint="e.g. KRA, NEMA — how your organization is commonly known.">
                <Input value={form.acronym} onChange={set("acronym")} placeholder="e.g. AWS" maxLength={32} />
              </Field>
              <Field label="Description (optional)">
                <Textarea value={form.description} onChange={set("description")} className="min-h-24" placeholder="What does your organization do?" />
              </Field>
              <Field label="Logo URL (optional)" error={touched.logoUrl ? errors.logoUrl : undefined}>
                <Input value={form.logoUrl} onChange={set("logoUrl")} onBlur={markTouched("logoUrl")} placeholder="https://" />
              </Field>
            </Section>

            <Section icon={Layers} title="Classification" description="Every level narrows the next — pick as deep as your organization's real structure goes.">
              <Field label="Sector → Category → Sub-category" required error={touched.taxonomyNodeSlug ? errors.taxonomyNodeSlug : undefined}>
                <TaxonomyCascadeSelect
                  value={form.taxonomyNodeSlug}
                  onChange={(slug) => { setForm((prev) => ({ ...prev, taxonomyNodeSlug: slug })); markTouched("taxonomyNodeSlug")(); }}
                />
              </Field>
              {(institutionTypes ?? []).length > 0 && (
                <Field label="Institution / organization type (optional)" hint="A real, distinct dimension from sector — e.g. Ministry, State Corporation, Regulatory Authority, NGO.">
                  <select
                    value={form.institutionType}
                    onChange={(e) => setForm((prev) => ({ ...prev, institutionType: e.target.value }))}
                    className="w-full h-10 px-3 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">Not specified</option>
                    {(institutionTypes ?? []).map((t: any) => (
                      <option key={t.code} value={t.label}>{t.label}</option>
                    ))}
                  </select>
                </Field>
              )}
              <Field label="Industry (optional, free text)">
                <Input value={form.industry} onChange={set("industry")} placeholder="e.g. Renewable Energy" />
              </Field>
            </Section>

            <Section icon={ShieldCheck} title="Institutional & Regulatory Information">
              <Field label="Registration / license number (optional)">
                <Input value={form.registrationNumber} onChange={set("registrationNumber")} placeholder="e.g. BN-2020-123456" />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <input
                    id="nseListed" type="checkbox" checked={form.nseListed}
                    onChange={(e) => setForm((prev) => ({ ...prev, nseListed: e.target.checked }))}
                    className="h-4 w-4 rounded border-border"
                  />
                  <label htmlFor="nseListed" className="text-sm text-foreground">Listed on the Nairobi Securities Exchange</label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="brsRegistered" type="checkbox" checked={form.brsRegistered}
                    onChange={(e) => setForm((prev) => ({ ...prev, brsRegistered: e.target.checked }))}
                    className="h-4 w-4 rounded border-border"
                  />
                  <label htmlFor="brsRegistered" className="text-sm text-foreground">Registered with the Business Registration Service</label>
                </div>
              </div>
            </Section>

            <Section icon={MapPin} title="Jurisdiction & Location">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="County (optional)" hint="The real 47-county registry — not free text.">
                  <select
                    value={form.countyCode}
                    onChange={(e) => setForm((prev) => ({ ...prev, countyCode: e.target.value }))}
                    className="w-full h-10 px-3 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">Select a county…</option>
                    {(counties ?? []).map((c: any) => (
                      <option key={c.code} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Town (optional)">
                  <Input value={form.town} onChange={set("town")} placeholder="e.g. Nairobi" />
                </Field>
              </div>
              <Field label="Area / locality" required error={touched.area ? errors.area : undefined}>
                <Input value={form.area} onChange={set("area")} onBlur={markTouched("area")} placeholder="e.g. Westlands" />
              </Field>
              <Field label="Physical address (optional)">
                <Textarea value={form.physicalAddress} onChange={set("physicalAddress")} className="min-h-16" />
              </Field>
            </Section>

            <Section icon={Phone} title="Contact & Digital Presence">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Contact person" required error={touched.contactPersonName ? errors.contactPersonName : undefined}>
                  <Input value={form.contactPersonName} onChange={set("contactPersonName")} onBlur={markTouched("contactPersonName")} placeholder="Full name" />
                </Field>
                <Field label="Contact email" required error={touched.contactEmail ? errors.contactEmail : undefined}>
                  <Input type="email" value={form.contactEmail} onChange={set("contactEmail")} onBlur={markTouched("contactEmail")} placeholder="name@organization.com" />
                </Field>
              </div>
              <Field label="Contact phone" required error={touched.contactPhone ? errors.contactPhone : undefined}>
                <Input value={form.contactPhone} onChange={set("contactPhone")} onBlur={markTouched("contactPhone")} placeholder="+254 7XX XXX XXX" />
              </Field>
              <Field label="Website (optional)" error={touched.websiteUrl ? errors.websiteUrl : undefined}>
                <Input value={form.websiteUrl} onChange={set("websiteUrl")} onBlur={markTouched("websiteUrl")} placeholder="https://" />
              </Field>
            </Section>

            <Button type="submit" disabled={registerMutation.isPending} className="w-full h-12 font-black uppercase tracking-wider">
              {registerMutation.isPending ? "Submitting…" : "Submit for review"}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
