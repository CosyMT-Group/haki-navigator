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
import { ECOSYSTEMS } from "@/lib/ecosystemIntelligence";

const OTHER = "__other__";

type FormState = {
  name: string;
  category: string;
  categoryOther: string;
  subcategory: string;
  subcategoryOther: string;
  institutionType: string;
  institutionTypeOther: string;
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
  nseListed: boolean;
  brsRegistered: boolean;
};

const EMPTY_FORM: FormState = {
  name: "", category: "", categoryOther: "", subcategory: "", subcategoryOther: "",
  institutionType: "", institutionTypeOther: "", industry: "", registrationNumber: "",
  contactPersonName: "", contactEmail: "", contactPhone: "", area: "", county: "",
  town: "", physicalAddress: "", description: "", websiteUrl: "", logoUrl: "",
  nseListed: false, brsRegistered: false,
};

// Real sector options: the same canonical categories every other HAKI
// directory/analytics page already treats as the platform's true taxonomy
// (client/src/lib/ecosystemIntelligence.ts) -- not a separate list a
// registering organization could drift from. A free-text sector was
// exactly how the existing 3,000+ organizations ended up fragmented into
// duplicate/near-duplicate categories (e.g. "Manufacturing" vs
// "Manufacturing & Industry") in the first place; this closes that gap for
// every organization registered from now on. "Other" stays available for a
// genuinely new sector, but goes to HAKI review rather than silently
// minting an uncurated top-level category.
const SECTOR_OPTIONS = [...new Set(ECOSYSTEMS.map((e) => e.categoryName))].sort();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/.+/i;

// Client-side validation mirrors the server's zod schema in
// businesses.registerOrganization exactly — the server is the real
// authority (never trust the client), this is real-time UX only.
function validate(form: FormState): Partial<Record<keyof FormState, string>> {
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (form.name.trim().length < 2) errors.name = "Organization name is required.";
  if (!form.category) errors.category = "Sector/category is required.";
  else if (form.category === OTHER && form.categoryOther.trim().length < 2) errors.categoryOther = "Describe your sector.";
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

  // Real subcategories for whichever real sector is selected -- the same
  // canonical taxonomy the Directory/Explore pages already read, so a
  // registering organization is guided into an existing real classification
  // instead of typing a new one that happens to almost match.
  const { data: taxonomyData } = trpc.businesses.getSectorTaxonomy.useQuery();
  const taxonomy = taxonomyData?.taxonomy ?? [];
  const subcategoryOptions = React.useMemo(() => {
    if (!form.category || form.category === OTHER) return [];
    const topNode = taxonomy.find((t) => t.parentSlug === null && t.label === form.category);
    if (!topNode) return [];
    return taxonomy
      .filter((t) => t.parentSlug === topNode.slug)
      .map((t) => t.label)
      .sort();
  }, [taxonomy, form.category]);

  // Real institution types already on record for the selected sector (e.g.
  // Government -> Ministry/Regulatory Authority/Constitutional Commission;
  // Finance -> SACCO/Insurance/Capital Markets) -- a dimension distinct from
  // subcategory (domain/specialty). Empty for a sector with no real
  // institutionType data yet, which is honest: nothing to pick from rather
  // than a fabricated menu.
  const { data: institutionTypeData } = trpc.businesses.getInstitutionTypesByCategory.useQuery();
  const institutionTypeOptions = React.useMemo(() => {
    if (!form.category || form.category === OTHER) return [];
    return (institutionTypeData?.byCategory[form.category] ?? []).map((o) => o.value);
  }, [institutionTypeData, form.category]);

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

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, category: e.target.value, subcategory: "", subcategoryOther: "", institutionType: "", institutionTypeOther: "" }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(Object.fromEntries(Object.keys(form).map((k) => [k, true])) as Record<keyof FormState, boolean>);
    if (hasErrors) return;
    const resolvedCategory = form.category === OTHER ? form.categoryOther.trim() : form.category;
    const resolvedSubcategory = form.subcategory === OTHER ? form.subcategoryOther.trim() : form.subcategory;
    const resolvedInstitutionType = form.institutionType === OTHER ? form.institutionTypeOther.trim() : form.institutionType;
    registerMutation.mutate({
      name: form.name.trim(),
      category: resolvedCategory,
      subcategory: resolvedSubcategory.trim() || undefined,
      institutionType: resolvedInstitutionType.trim() || undefined,
      industry: form.industry.trim() || undefined,
      registrationNumber: form.registrationNumber.trim() || undefined,
      nseListed: form.nseListed,
      brsRegistered: form.brsRegistered,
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
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Register your organization</h1>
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
                  <select
                    value={form.category}
                    onChange={handleCategoryChange}
                    onBlur={markTouched("category")}
                    className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select a sector…</option>
                    {SECTOR_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                    <option value={OTHER}>Other (not listed)</option>
                  </select>
                </Field>
                {form.category === OTHER ? (
                  <Field label="Describe your sector" required error={touched.categoryOther ? errors.categoryOther : undefined}>
                    <Input value={form.categoryOther} onChange={set("categoryOther")} onBlur={markTouched("categoryOther")} placeholder="e.g. Renewable Energy" />
                  </Field>
                ) : (
                  <Field label="Sub-category (optional)">
                    <select
                      value={form.subcategory}
                      onChange={set("subcategory") as unknown as React.ChangeEventHandler<HTMLSelectElement>}
                      disabled={!form.category}
                      className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                    >
                      <option value="">
                        {form.category ? "Select a sub-category (optional)…" : "Select a sector first"}
                      </option>
                      {subcategoryOptions.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                      <option value={OTHER}>Other (not listed)</option>
                    </select>
                  </Field>
                )}
              </div>

              {form.category !== OTHER && form.subcategory === OTHER && (
                <Field label="Describe your sub-category">
                  <Input value={form.subcategoryOther} onChange={set("subcategoryOther")} placeholder="e.g. Water & Sanitation" />
                </Field>
              )}

              {/* Institution type is a real, distinct dimension from
                  sub-category (e.g. Government -> Ministry/Regulatory
                  Authority/State Corporation; Finance -> SACCO/Insurance) --
                  only shown once real options exist for the chosen sector,
                  never a dropdown offering nothing but "Other". */}
              {form.category !== OTHER && institutionTypeOptions.length > 0 && (
                <Field label="Institution / organization type (optional)">
                  <select
                    value={form.institutionType}
                    onChange={set("institutionType") as unknown as React.ChangeEventHandler<HTMLSelectElement>}
                    className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select an institution type (optional)…</option>
                    {institutionTypeOptions.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                    <option value={OTHER}>Other (not listed)</option>
                  </select>
                </Field>
              )}
              {form.institutionType === OTHER && (
                <Field label="Describe your institution type">
                  <Input value={form.institutionTypeOther} onChange={set("institutionTypeOther")} placeholder="e.g. Statutory Board" />
                </Field>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-2 pt-6">
                  <input
                    id="nseListed"
                    type="checkbox"
                    checked={form.nseListed}
                    onChange={(e) => setForm((prev) => ({ ...prev, nseListed: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  <label htmlFor="nseListed" className="text-sm text-slate-700">Listed on the Nairobi Securities Exchange</label>
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    id="brsRegistered"
                    type="checkbox"
                    checked={form.brsRegistered}
                    onChange={(e) => setForm((prev) => ({ ...prev, brsRegistered: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  <label htmlFor="brsRegistered" className="text-sm text-slate-700">Registered with the Business Registration Service</label>
                </div>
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
