import React, { useState } from "react";
import { useLocation } from "wouter";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Building2, Lock, Loader2, CheckCircle2 } from "lucide-react";

type FormState = {
  name: string;
  category: string;
  subcategory: string;
  industry: string;
  registrationNumber: string;
  contactPersonName: string;
  contactEmail: string;
  contactPhone: string;
  area: string;
  county: string;
  town: string;
  physicalAddress: string;
  description: string;
  websiteUrl: string;
  logoUrl: string;
};

const EMPTY_FORM: FormState = {
  name: "", category: "", subcategory: "", industry: "", registrationNumber: "",
  contactPersonName: "", contactEmail: "", contactPhone: "", area: "", county: "",
  town: "", physicalAddress: "", description: "", websiteUrl: "", logoUrl: "",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/.+/i;

// Client-side validation mirrors the server's zod schema in
// businesses.registerOrganization exactly — the server is the real
// authority (never trust the client), this is real-time UX only.
function validate(form: FormState): Partial<Record<keyof FormState, string>> {
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (form.name.trim().length < 2) errors.name = "Organization name is required.";
  if (form.category.trim().length < 2) errors.category = "Sector/category is required.";
  if (form.contactPersonName.trim().length < 2) errors.contactPersonName = "A contact person's name is required.";
  if (!EMAIL_RE.test(form.contactEmail.trim())) errors.contactEmail = "Enter a valid contact email.";
  if (form.contactPhone.trim().length < 7) errors.contactPhone = "Enter a valid contact phone number.";
  if (form.area.trim().length < 2) errors.area = "Area/locality is required.";
  if (form.websiteUrl.trim() && !URL_RE.test(form.websiteUrl.trim())) errors.websiteUrl = "Enter a valid URL, including https://.";
  if (form.logoUrl.trim() && !URL_RE.test(form.logoUrl.trim())) errors.logoUrl = "Enter a valid URL, including https://.";
  return errors;
}

function Field({ label, error, required, children }: { label: string; error?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-black uppercase tracking-widest text-slate-500">
        {label}{required && <span className="text-rose-500"> *</span>}
      </label>
      {children}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export default function RegisterOrganization() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [touched, setTouched] = useState<Partial<Record<keyof FormState, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  const registerMutation = trpc.businesses.registerOrganization.useMutation({
    onSuccess: () => {
      setSubmitted(true);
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
      category: form.category.trim(),
      subcategory: form.subcategory.trim() || undefined,
      industry: form.industry.trim() || undefined,
      registrationNumber: form.registrationNumber.trim() || undefined,
      contactPersonName: form.contactPersonName.trim(),
      contactEmail: form.contactEmail.trim(),
      contactPhone: form.contactPhone.trim(),
      area: form.area.trim(),
      county: form.county.trim() || undefined,
      town: form.town.trim() || undefined,
      physicalAddress: form.physicalAddress.trim() || undefined,
      description: form.description.trim() || undefined,
      websiteUrl: form.websiteUrl.trim() || undefined,
      logoUrl: form.logoUrl.trim() || undefined,
    });
  };

  if (authLoading) {
    return <AppLayout><div className="p-8 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-slate-400" /></div></AppLayout>;
  }

  if (!isAuthenticated) {
    return (
      <AppLayout>
        <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8 text-slate-400" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black uppercase tracking-tight">Sign in to register your organization</h1>
            <p className="text-slate-500 text-sm">HAKI uses one real identity system for every account — sign in first, then register your organization under it.</p>
          </div>
          <Button onClick={() => (window.location.href = getLoginUrl())} className="h-12 px-8 font-black uppercase tracking-wider bg-blue-600">
            Sign in
          </Button>
        </div>
      </AppLayout>
    );
  }

  if (submitted) {
    return (
      <AppLayout>
        <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black uppercase tracking-tight">Registration submitted</h1>
            <p className="text-slate-500 text-sm">Your organization is on file and awaiting review by the HAKI team. It will not appear publicly until approved. You can track its status from your organization workspace.</p>
          </div>
          <Button onClick={() => navigate("/business/dashboard")} className="h-12 px-8 font-black uppercase tracking-wider bg-blue-600">
            Go to your workspace
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <header className="space-y-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <h1 className="text-3xl font-black uppercase tracking-tight">Register your organization</h1>
          </div>
          <p className="text-slate-500 text-sm">
            Submit your organization's details for review. It becomes publicly visible on HAKI once the HAKI team approves it — until then, only you can see it in your workspace.
          </p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <Card className="border-slate-200 shadow-none">
            <CardContent className="p-6 space-y-5">
              <Field label="Organization name" required error={touched.name ? errors.name : undefined}>
                <Input value={form.name} onChange={set("name")} onBlur={markTouched("name")} placeholder="e.g. Acme Water Solutions Ltd" />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Sector / category" required error={touched.category ? errors.category : undefined}>
                  <Input value={form.category} onChange={set("category")} onBlur={markTouched("category")} placeholder="e.g. Construction" />
                </Field>
                <Field label="Sub-category (optional)">
                  <Input value={form.subcategory} onChange={set("subcategory")} placeholder="e.g. Water & Sanitation" />
                </Field>
              </div>

              <Field label="Registration / license number (optional)">
                <Input value={form.registrationNumber} onChange={set("registrationNumber")} placeholder="e.g. BN-2020-123456" />
              </Field>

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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Area / locality" required error={touched.area ? errors.area : undefined}>
                  <Input value={form.area} onChange={set("area")} onBlur={markTouched("area")} placeholder="e.g. Westlands" />
                </Field>
                <Field label="County (optional)">
                  <Input value={form.county} onChange={set("county")} placeholder="e.g. Nairobi" />
                </Field>
                <Field label="Town (optional)">
                  <Input value={form.town} onChange={set("town")} placeholder="e.g. Nairobi" />
                </Field>
              </div>

              <Field label="Physical address (optional)">
                <Textarea value={form.physicalAddress} onChange={set("physicalAddress")} className="min-h-16" />
              </Field>

              <Field label="Description (optional)">
                <Textarea value={form.description} onChange={set("description")} className="min-h-24" placeholder="What does your organization do?" />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Website (optional)" error={touched.websiteUrl ? errors.websiteUrl : undefined}>
                  <Input value={form.websiteUrl} onChange={set("websiteUrl")} onBlur={markTouched("websiteUrl")} placeholder="https://" />
                </Field>
                <Field label="Logo URL (optional)" error={touched.logoUrl ? errors.logoUrl : undefined}>
                  <Input value={form.logoUrl} onChange={set("logoUrl")} onBlur={markTouched("logoUrl")} placeholder="https://" />
                </Field>
              </div>

              <Button type="submit" disabled={registerMutation.isPending} className="w-full h-12 font-black uppercase tracking-wider bg-blue-600">
                {registerMutation.isPending ? "Submitting…" : "Submit for review"}
              </Button>
            </CardContent>
          </Card>
        </form>
      </div>
    </AppLayout>
  );
}
