import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Building2, Lock, Loader2, CheckCircle2, MapPin, Phone, Layers, ShieldCheck, AlertTriangle, Twitter, Youtube, Linkedin, MessageCircle, Facebook, Instagram, Music2, Trash2, Plus, Package, Pencil, Megaphone } from "lucide-react";
import { TaxonomyCascadeSelect } from "@/components/TaxonomyCascadeSelect";
import { OrganizationClassificationEditor } from "@/components/OrganizationClassificationEditor";

type FormState = {
  acronym: string;
  taxonomyNodeSlug: string | null;
  institutionType: string;
  industry: string;
  registrationNumber: string;
  contactEmail: string;
  contactPhone: string;
  area: string;
  countyCode: string;
  town: string;
  physicalAddress: string;
  description: string;
  websiteUrl: string;
  socialTwitter: string;
  socialYoutube: string;
  socialLinkedin: string;
  socialWhatsapp: string;
  socialFacebook: string;
  socialInstagram: string;
  socialTiktok: string;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
};

const EMPTY_FORM: FormState = {
  acronym: "", taxonomyNodeSlug: null, institutionType: "", industry: "",
  registrationNumber: "", contactEmail: "", contactPhone: "",
  area: "", countyCode: "", town: "", physicalAddress: "", description: "", websiteUrl: "",
  socialTwitter: "", socialYoutube: "", socialLinkedin: "", socialWhatsapp: "",
  socialFacebook: "", socialInstagram: "", socialTiktok: "",
  logoUrl: "", primaryColor: "", secondaryColor: "", accentColor: "",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/.+/i;
const HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

// Mirrors the server's zod schema in businesses.updateMyOrganization --
// server is the real authority, this is real-time UX only.
function validate(form: FormState): Partial<Record<keyof FormState, string>> {
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (!form.taxonomyNodeSlug) errors.taxonomyNodeSlug = "Select a sector at minimum.";
  if (!EMAIL_RE.test(form.contactEmail.trim())) errors.contactEmail = "Enter a valid contact email.";
  if (form.contactPhone.trim().length < 7) errors.contactPhone = "Enter a valid contact phone number.";
  if (form.area.trim().length < 2) errors.area = "Area/locality is required.";
  if (form.websiteUrl.trim() && !URL_RE.test(form.websiteUrl.trim())) errors.websiteUrl = "Enter a valid URL, including https://.";
  if (form.logoUrl.trim() && !URL_RE.test(form.logoUrl.trim())) errors.logoUrl = "Enter a valid URL, including https://.";
  if (form.primaryColor.trim() && !HEX_RE.test(form.primaryColor.trim())) errors.primaryColor = "Enter a hex color, e.g. #0F172A.";
  if (form.secondaryColor.trim() && !HEX_RE.test(form.secondaryColor.trim())) errors.secondaryColor = "Enter a hex color, e.g. #1E293B.";
  if (form.accentColor.trim() && !HEX_RE.test(form.accentColor.trim())) errors.accentColor = "Enter a hex color, e.g. #F59E0B.";
  if (form.socialTwitter.trim() && !URL_RE.test(form.socialTwitter.trim())) errors.socialTwitter = "Enter a valid URL, including https://.";
  if (form.socialYoutube.trim() && !URL_RE.test(form.socialYoutube.trim())) errors.socialYoutube = "Enter a valid URL, including https://.";
  if (form.socialLinkedin.trim() && !URL_RE.test(form.socialLinkedin.trim())) errors.socialLinkedin = "Enter a valid URL, including https://.";
  if (form.socialWhatsapp.trim() && form.socialWhatsapp.trim().length < 7) errors.socialWhatsapp = "Enter a valid WhatsApp number.";
  if (form.socialFacebook.trim() && !URL_RE.test(form.socialFacebook.trim())) errors.socialFacebook = "Enter a valid URL, including https://.";
  if (form.socialInstagram.trim() && !URL_RE.test(form.socialInstagram.trim())) errors.socialInstagram = "Enter a valid URL, including https://.";
  if (form.socialTiktok.trim() && !URL_RE.test(form.socialTiktok.trim())) errors.socialTiktok = "Enter a valid URL, including https://.";
  return errors;
}

// Real logo -> color extraction (canvas pixel sampling), not a third-party
// service and no new dependency. Downscales to 48x48 for speed, buckets
// pixels into coarse RGB buckets (skipping near-white/near-black/near-
// transparent, which are almost always padding, not the mark's own color)
// and returns the most frequent buckets as hex -- an honest best-effort
// "what color is this logo", never a fabricated brand palette. Most image
// hosts don't send CORS headers, which taints the canvas and makes pixel
// reads throw a real SecurityError -- that's reported to the caller as
// `null` (try manually) rather than silently guessing.
async function extractPaletteFromImage(url: string): Promise<string[] | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timeout = setTimeout(() => resolve(null), 8000);
    img.onload = () => {
      clearTimeout(timeout);
      try {
        const size = 48;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
        const step = 32;
        for (let i = 0; i < data.length; i += 4) {
          const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
          if (a < 128) continue;
          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          if (lum > 240 || lum < 15) continue; // near-white/near-black padding
          const key = `${Math.round(r / step)}-${Math.round(g / step)}-${Math.round(b / step)}`;
          const existing = buckets.get(key);
          if (existing) { existing.count++; existing.r += r; existing.g += g; existing.b += b; }
          else buckets.set(key, { count: 1, r, g, b });
        }
        const ranked = [...buckets.values()].sort((a, b) => b.count - a.count);
        if (ranked.length === 0) return resolve(null);
        const toHex = (n: number) => Math.round(n).toString(16).padStart(2, "0");
        const palette = ranked.slice(0, 3).map((bucket) => {
          const r = bucket.r / bucket.count, g = bucket.g / bucket.count, b = bucket.b / bucket.count;
          return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
        });
        resolve(palette);
      } catch {
        resolve(null); // tainted canvas (no CORS header on the image host) or decode failure
      }
    };
    img.onerror = () => { clearTimeout(timeout); resolve(null); };
    img.src = url;
  });
}

function ColorField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (hex: string) => void; placeholder: string }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={HEX_RE.test(value) && value.length === 7 ? value : "#888888"}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
          aria-label={`${label} color picker`}
        />
        <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="font-mono" />
      </div>
    </div>
  );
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

export default function EditOrganization() {
  const { isAuthenticated, loading: authLoading, user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const search = useSearch();
  // Admin-only: ?org=<slug> edits a DIFFERENT organization's profile --
  // e.g. an unclaimed reference/benchmark organization with no owner to
  // log in as. Resolved to a real businessProfileId via the same public
  // lookup the profile page itself uses, then threaded through every
  // mutation below as targetBusinessProfileId (rejected server-side for
  // non-admins by resolveEditableBusinessProfile).
  const orgSlugParam = useMemo(() => new URLSearchParams(search).get("org")?.trim() || undefined, [search]);
  const isAdminEditingOther = Boolean(orgSlugParam) && user?.role === "admin";
  const slugLookup = trpc.businesses.getBusinessProfile.useQuery(
    { slug: orgSlugParam! },
    { enabled: Boolean(orgSlugParam) && isAuthenticated },
  );
  const targetBusinessProfileId = isAdminEditingOther ? slugLookup.data?.profile?.id : undefined;
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [touched, setTouched] = useState<Partial<Record<keyof FormState, boolean>>>({});
  const [hydrated, setHydrated] = useState(false);
  const [confirmation, setConfirmation] = useState<{ classificationPath: string[]; county: string | null; contactsLinked: number; institutionType: string | null } | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  const EMPTY_LOCATION_FORM = { locationName: "", locationType: "Branch", country: "Kenya", town: "", county: "", address: "", phone: "", email: "" };
  const [locationForm, setLocationForm] = useState(EMPTY_LOCATION_FORM);
  const [locationFormOpen, setLocationFormOpen] = useState(false);
  // null = the open form is adding a new location; a number = it's editing
  // that existing location's id instead (same form, same submit button,
  // different mutation underneath -- see handleSubmitLocation).
  const [editingLocationId, setEditingLocationId] = useState<number | null>(null);

  const EMPTY_OFFERING_FORM = { offeringType: "service", offeringName: "", description: "", category: "", priceRangeLabel: "", availability: "", imageUrl: "" };
  const [offeringForm, setOfferingForm] = useState(EMPTY_OFFERING_FORM);
  const [offeringFormOpen, setOfferingFormOpen] = useState(false);
  const [editingOfferingId, setEditingOfferingId] = useState<number | null>(null);

  const EMPTY_MEDIA_FORM = { mediaType: "video", title: "", caption: "", mediaUrl: "", thumbnailUrl: "", actionUrl: "", sourceUrl: "", isFeatured: false };
  const [mediaForm, setMediaForm] = useState(EMPTY_MEDIA_FORM);
  const [mediaFormOpen, setMediaFormOpen] = useState(false);
  const [editingMediaId, setEditingMediaId] = useState<number | null>(null);

  const utils = trpc.useUtils();
  const dashboard = trpc.businesses.getMyBusinessDashboard.useQuery(
    orgSlugParam ? { targetBusinessProfileId } : undefined,
    { enabled: isAuthenticated && (!orgSlugParam || Boolean(targetBusinessProfileId)) },
  );
  const { data: institutionTypes } = trpc.organizations.getInstitutionTypes.useQuery();
  const { data: counties } = trpc.organizations.getCounties.useQuery();

  // Pre-populate from whatever is actually on record -- resolved taxonomy
  // slug and county code (real cascade/registry values), not the legacy
  // free-text columns, since those are what the canonical write path reads.
  useEffect(() => {
    if (hydrated || !dashboard.data?.profile) return;
    const p = dashboard.data.profile as any;
    setForm({
      acronym: dashboard.data.acronym ?? "",
      taxonomyNodeSlug: dashboard.data.taxonomyNodeSlug ?? null,
      institutionType: dashboard.data.institutionTypeLabel ?? "",
      industry: p.industry ?? "",
      registrationNumber: p.registrationNumber ?? "",
      contactEmail: p.contactEmail ?? "",
      contactPhone: p.contactPhone ?? "",
      area: p.area ?? "",
      countyCode: dashboard.data.countyCode ?? "",
      town: p.town ?? "",
      physicalAddress: p.physicalAddress ?? "",
      description: p.description ?? "",
      websiteUrl: p.websiteUrl ?? "",
      socialTwitter: p.socialLinks?.twitter ?? "",
      socialYoutube: p.socialLinks?.youtube ?? "",
      socialLinkedin: p.socialLinks?.linkedin ?? "",
      socialWhatsapp: p.socialLinks?.whatsapp ?? "",
      socialFacebook: p.socialLinks?.facebook ?? "",
      socialInstagram: p.socialLinks?.instagram ?? "",
      socialTiktok: p.socialLinks?.tiktok ?? "",
      logoUrl: p.logoUrl ?? "",
      primaryColor: p.primaryColor ?? "",
      secondaryColor: p.secondaryColor ?? "",
      accentColor: p.accentColor ?? "",
    });
    setHydrated(true);
  }, [dashboard.data, hydrated]);

  const updateMutation = trpc.businesses.updateMyOrganization.useMutation({
    onSuccess: (data) => {
      // Same stale-cache issue as RegisterOrganization: other consumers of
      // this query (BusinessDashboard, AccountIdentityMenu) hold their own
      // cached copy keyed the same way -- without invalidating, navigating
      // to the workspace after saving shows the pre-edit data.
      utils.businesses.getMyBusinessDashboard.invalidate();
      setConfirmation(data.summary);
    },
    onError: (err) => toast({ title: "Could not save changes", description: err.message, variant: "destructive" }),
  });

  const addLocationMutation = trpc.businesses.addMyBusinessLocation.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinessDashboard.invalidate();
      setLocationForm(EMPTY_LOCATION_FORM);
      setLocationFormOpen(false);
      toast({ title: "Location added" });
    },
    onError: (err) => toast({ title: "Could not add location", description: err.message, variant: "destructive" }),
  });
  const updateLocationMutation = trpc.businesses.updateMyBusinessLocation.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinessDashboard.invalidate();
      setLocationForm(EMPTY_LOCATION_FORM);
      setLocationFormOpen(false);
      setEditingLocationId(null);
      toast({ title: "Location updated" });
    },
    onError: (err) => toast({ title: "Could not update location", description: err.message, variant: "destructive" }),
  });
  const deleteLocationMutation = trpc.businesses.deleteMyBusinessLocation.useMutation({
    onSuccess: () => utils.businesses.getMyBusinessDashboard.invalidate(),
    onError: (err) => toast({ title: "Could not remove location", description: err.message, variant: "destructive" }),
  });

  const addOfferingMutation = trpc.businesses.addMyBusinessOffering.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinessDashboard.invalidate();
      setOfferingForm(EMPTY_OFFERING_FORM);
      setOfferingFormOpen(false);
      toast({ title: "Offering added" });
    },
    onError: (err) => toast({ title: "Could not add offering", description: err.message, variant: "destructive" }),
  });
  const updateOfferingMutation = trpc.businesses.updateMyBusinessOffering.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinessDashboard.invalidate();
      setOfferingForm(EMPTY_OFFERING_FORM);
      setOfferingFormOpen(false);
      setEditingOfferingId(null);
      toast({ title: "Offering updated" });
    },
    onError: (err) => toast({ title: "Could not update offering", description: err.message, variant: "destructive" }),
  });
  const deleteOfferingMutation = trpc.businesses.deleteMyBusinessOffering.useMutation({
    onSuccess: () => utils.businesses.getMyBusinessDashboard.invalidate(),
    onError: (err) => toast({ title: "Could not remove offering", description: err.message, variant: "destructive" }),
  });

  const addMediaMutation = trpc.businesses.addMyBusinessMedia.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinessDashboard.invalidate();
      setMediaForm(EMPTY_MEDIA_FORM);
      setMediaFormOpen(false);
      toast({ title: "Event/ad published", description: "Live on your public profile's \"Events & ads\" tab now." });
    },
    onError: (err) => toast({ title: "Could not publish event/ad", description: err.message, variant: "destructive" }),
  });
  const updateMediaMutation = trpc.businesses.updateMyBusinessMedia.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinessDashboard.invalidate();
      setMediaForm(EMPTY_MEDIA_FORM);
      setMediaFormOpen(false);
      setEditingMediaId(null);
      toast({ title: "Event/ad updated" });
    },
    onError: (err) => toast({ title: "Could not update event/ad", description: err.message, variant: "destructive" }),
  });
  const deleteMediaMutation = trpc.businesses.deleteMyBusinessMedia.useMutation({
    onSuccess: () => utils.businesses.getMyBusinessDashboard.invalidate(),
    onError: (err) => toast({ title: "Could not remove event/ad", description: err.message, variant: "destructive" }),
  });

  const handleStartEditLocation = (loc: any) => {
    setEditingLocationId(loc.id);
    setLocationForm({
      locationName: loc.locationName ?? "",
      locationType: loc.locationType ?? "Branch",
      country: loc.country ?? "Kenya",
      town: loc.town ?? "",
      county: loc.county ?? "",
      address: loc.address ?? "",
      phone: loc.phone ?? "",
      email: loc.email ?? "",
    });
    setLocationFormOpen(true);
  };

  const handleCancelLocationForm = () => {
    setLocationFormOpen(false);
    setEditingLocationId(null);
    setLocationForm(EMPTY_LOCATION_FORM);
  };

  const handleSubmitLocation = () => {
    if (!locationForm.locationName.trim() || !locationForm.country.trim()) return;
    const payload = {
      locationName: locationForm.locationName.trim(),
      locationType: locationForm.locationType as any,
      country: locationForm.country.trim(),
      town: locationForm.town.trim() || undefined,
      county: locationForm.county.trim() || undefined,
      address: locationForm.address.trim() || undefined,
      phone: locationForm.phone.trim() || undefined,
      email: locationForm.email.trim() || undefined,
      targetBusinessProfileId,
    };
    if (editingLocationId !== null) {
      updateLocationMutation.mutate({ locationId: editingLocationId, ...payload });
    } else {
      addLocationMutation.mutate(payload);
    }
  };

  const handleStartEditOffering = (off: any) => {
    setEditingOfferingId(off.id);
    setOfferingForm({
      offeringType: off.offeringType ?? "service",
      offeringName: off.offeringName ?? "",
      description: off.description ?? "",
      category: off.category ?? "",
      priceRangeLabel: off.priceRangeLabel ?? "",
      availability: off.availability ?? "",
      imageUrl: off.imageUrl ?? "",
    });
    setOfferingFormOpen(true);
  };

  const handleCancelOfferingForm = () => {
    setOfferingFormOpen(false);
    setEditingOfferingId(null);
    setOfferingForm(EMPTY_OFFERING_FORM);
  };

  const handleSubmitOffering = () => {
    if (!offeringForm.offeringName.trim()) return;
    const payload = {
      offeringType: offeringForm.offeringType as any,
      offeringName: offeringForm.offeringName.trim(),
      description: offeringForm.description.trim() || undefined,
      category: offeringForm.category.trim() || undefined,
      priceRangeLabel: offeringForm.priceRangeLabel.trim() || undefined,
      availability: offeringForm.availability.trim() || undefined,
      imageUrl: offeringForm.imageUrl.trim() || undefined,
      targetBusinessProfileId,
    };
    if (editingOfferingId !== null) {
      updateOfferingMutation.mutate({ offeringId: editingOfferingId, ...payload });
    } else {
      addOfferingMutation.mutate(payload);
    }
  };

  const handleStartEditMedia = (m: any) => {
    setEditingMediaId(m.id);
    setMediaForm({
      mediaType: m.mediaType ?? "video",
      title: m.title ?? "",
      caption: m.caption ?? "",
      mediaUrl: m.mediaUrl ?? "",
      thumbnailUrl: m.thumbnailUrl ?? "",
      actionUrl: m.actionUrl ?? "",
      sourceUrl: m.sourceUrl ?? "",
      isFeatured: Boolean(m.isFeatured),
    });
    setMediaFormOpen(true);
  };

  const handleCancelMediaForm = () => {
    setMediaFormOpen(false);
    setEditingMediaId(null);
    setMediaForm(EMPTY_MEDIA_FORM);
  };

  const handleSubmitMedia = () => {
    if (!mediaForm.title.trim() || !mediaForm.mediaUrl.trim()) return;
    const payload = {
      mediaType: mediaForm.mediaType as any,
      title: mediaForm.title.trim(),
      caption: mediaForm.caption.trim() || undefined,
      mediaUrl: mediaForm.mediaUrl.trim(),
      thumbnailUrl: mediaForm.thumbnailUrl.trim() || undefined,
      actionUrl: mediaForm.actionUrl.trim() || undefined,
      sourceUrl: mediaForm.sourceUrl.trim() || undefined,
      isFeatured: mediaForm.isFeatured,
      targetBusinessProfileId,
    };
    if (editingMediaId !== null) {
      updateMediaMutation.mutate({ mediaId: editingMediaId, ...payload });
    } else {
      addMediaMutation.mutate(payload);
    }
  };

  const errors = validate(form);
  const hasErrors = Object.keys(errors).length > 0;

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const markTouched = (key: keyof FormState) => () => setTouched((prev) => ({ ...prev, [key]: true }));

  const handleExtractColors = async () => {
    const url = form.logoUrl.trim();
    if (!url || !URL_RE.test(url)) { setExtractError("Enter a valid logo URL first."); return; }
    setExtracting(true);
    setExtractError(null);
    const palette = await extractPaletteFromImage(url);
    setExtracting(false);
    if (!palette) {
      setExtractError("Couldn't read colors from this image (the host may not allow cross-origin reads). Pick colors manually below instead.");
      return;
    }
    setForm((prev) => ({
      ...prev,
      primaryColor: palette[0] ?? prev.primaryColor,
      secondaryColor: palette[1] ?? prev.secondaryColor,
      accentColor: palette[2] ?? prev.accentColor,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(Object.fromEntries(Object.keys(form).map((k) => [k, true])) as Record<keyof FormState, boolean>);
    if (hasErrors) return;
    updateMutation.mutate({
      acronym: form.acronym.trim() || undefined,
      taxonomyNodeSlug: form.taxonomyNodeSlug ?? undefined,
      institutionType: form.institutionType || undefined,
      industry: form.industry.trim() || undefined,
      registrationNumber: form.registrationNumber.trim() || undefined,
      contactEmail: form.contactEmail.trim(),
      contactPhone: form.contactPhone.trim(),
      area: form.area.trim(),
      countyCode: form.countyCode || undefined,
      town: form.town.trim() || undefined,
      physicalAddress: form.physicalAddress.trim() || undefined,
      description: form.description.trim() || undefined,
      websiteUrl: form.websiteUrl.trim() || undefined,
      socialLinks: {
        twitter: form.socialTwitter.trim() || undefined,
        youtube: form.socialYoutube.trim() || undefined,
        linkedin: form.socialLinkedin.trim() || undefined,
        whatsapp: form.socialWhatsapp.trim() || undefined,
        facebook: form.socialFacebook.trim() || undefined,
        instagram: form.socialInstagram.trim() || undefined,
        tiktok: form.socialTiktok.trim() || undefined,
      },
      logoUrl: form.logoUrl.trim() || undefined,
      primaryColor: form.primaryColor.trim() || undefined,
      secondaryColor: form.secondaryColor.trim() || undefined,
      accentColor: form.accentColor.trim() || undefined,
      targetBusinessProfileId,
    });
  };

  if (authLoading || (isAuthenticated && dashboard.isLoading)) {
    return <div className="p-8 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" /></div>;
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8 text-muted-foreground" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black uppercase tracking-tight">Sign in to edit your organization</h1>
          <p className="text-muted-foreground text-sm">Sign in with the account that registered this organization.</p>
        </div>
        <Button onClick={() => (window.location.href = getLoginUrl("/organizations/edit"))} className="h-12 px-8 font-black uppercase tracking-wider">
          Sign in
        </Button>
      </div>
    );
  }

  if (orgSlugParam && dashboard.error) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto">
          <AlertTriangle className="w-8 h-8 text-rose-600" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black uppercase tracking-tight">Can't edit this organization</h1>
          <p className="text-muted-foreground text-sm">{dashboard.error.message}</p>
        </div>
      </div>
    );
  }

  if (!dashboard.data?.profile) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto">
          <AlertTriangle className="w-8 h-8 text-amber-600" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black uppercase tracking-tight">No organization on file</h1>
          <p className="text-muted-foreground text-sm">This account hasn't registered an organization yet.</p>
        </div>
        <Button onClick={() => navigate("/organizations/register")} className="h-12 px-8 font-black uppercase tracking-wider">
          Register an organization
        </Button>
      </div>
    );
  }

  if (confirmation) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8 text-emerald-600" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black uppercase tracking-tight">Changes saved</h1>
          <p className="text-muted-foreground text-sm">Here's exactly what was updated on your organization's record.</p>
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
          </CardContent>
        </Card>
        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={() => setConfirmation(null)} className="h-11 px-6 font-black uppercase tracking-wider text-xs">
            Keep editing
          </Button>
          <Button onClick={() => navigate("/business/dashboard")} className="h-11 px-6 font-black uppercase tracking-wider text-xs">
            Go to your workspace
          </Button>
        </div>
      </div>
    );
  }

  const profileName = (dashboard.data.profile as any).name as string;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {isAdminEditingOther && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-amber-800">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          Editing on behalf of this organization as HAKI staff — it has no logged-in owner of its own.
        </div>
      )}
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-primary" />
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Edit {profileName}</h1>
        </div>
        <p className="text-muted-foreground text-sm">
          Update your organization's record. Changes are written straight to the canonical record used by the directory, search, and filters — there's no separate "publish" step.
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate>
        <Card className="border-border shadow-none">
          <CardContent className="p-6 space-y-6">

            <Section icon={Building2} title="Organization Identity" description="Legal name is fixed once registered — contact HAKI support to correct it.">
              <Field label="Official / legal name">
                <Input value={profileName} disabled className="opacity-60" />
              </Field>
              <Field label="Abbreviation / acronym (optional)" hint="e.g. KRA, NEMA — how your organization is commonly known.">
                <Input value={form.acronym} onChange={set("acronym")} placeholder="e.g. AWS" maxLength={32} />
              </Field>
              <Field label="Description (optional)">
                <Textarea value={form.description} onChange={set("description")} className="min-h-24" placeholder="What does your organization do?" />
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
              {dashboard.data?.profile && (dashboard.data.profile as any).organizationId && (
                <Field label="Secondary ecosystems (optional)" hint="Real, additional ecosystems this organization genuinely operates in — e.g. a bank that also finances agriculture.">
                  <OrganizationClassificationEditor organizationId={(dashboard.data.profile as any).organizationId} />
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

            <Section icon={Building2} title="Branches & Locations" description="Other offices your organization operates, beyond the primary address above.">
              {((dashboard.data?.locations ?? []) as any[]).length === 0 && !locationFormOpen && (
                <p className="text-sm text-muted-foreground">No additional locations on file yet.</p>
              )}
              {((dashboard.data?.locations ?? []) as any[]).map((loc) => (
                <div key={loc.id} className="flex items-start justify-between gap-3 rounded-md border border-border p-3">
                  <div className="space-y-0.5 text-sm">
                    <div className="font-semibold text-foreground">{loc.locationName} <span className="font-normal text-muted-foreground">— {loc.locationType}</span></div>
                    <div className="text-xs text-muted-foreground">{[loc.town, loc.county, loc.country].filter(Boolean).join(", ")}</div>
                    {(loc.phone || loc.email) && <div className="text-xs text-muted-foreground">{[loc.phone, loc.email].filter(Boolean).join(" · ")}</div>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button" variant="ghost" size="sm"
                      onClick={() => handleStartEditLocation(loc)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button" variant="ghost" size="sm"
                      disabled={deleteLocationMutation.isPending}
                      onClick={() => deleteLocationMutation.mutate({ locationId: loc.id, targetBusinessProfileId })}
                      className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}

              {locationFormOpen ? (
                <div className="space-y-3 rounded-md border border-dashed border-border p-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Location name">
                      <Input value={locationForm.locationName} onChange={(e) => setLocationForm((p) => ({ ...p, locationName: e.target.value }))} placeholder="e.g. Mombasa Branch" />
                    </Field>
                    <Field label="Type">
                      <select
                        value={locationForm.locationType}
                        onChange={(e) => setLocationForm((p) => ({ ...p, locationType: e.target.value }))}
                        className="w-full h-10 px-3 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        {["Headquarters", "Branch", "Regional Office", "Project Office", "Manufacturing Facility", "Service Centre", "Other"].map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Country">
                      <Input value={locationForm.country} onChange={(e) => setLocationForm((p) => ({ ...p, country: e.target.value }))} placeholder="Kenya" />
                    </Field>
                    <Field label="County (optional)">
                      <Input value={locationForm.county} onChange={(e) => setLocationForm((p) => ({ ...p, county: e.target.value }))} placeholder="e.g. Mombasa" />
                    </Field>
                    <Field label="Town (optional)">
                      <Input value={locationForm.town} onChange={(e) => setLocationForm((p) => ({ ...p, town: e.target.value }))} placeholder="e.g. Nyali" />
                    </Field>
                    <Field label="Phone (optional)">
                      <Input value={locationForm.phone} onChange={(e) => setLocationForm((p) => ({ ...p, phone: e.target.value }))} placeholder="+254 7XX XXX XXX" />
                    </Field>
                  </div>
                  <Field label="Address (optional)">
                    <Textarea value={locationForm.address} onChange={(e) => setLocationForm((p) => ({ ...p, address: e.target.value }))} className="min-h-14" />
                  </Field>
                  <Field label="Email (optional)">
                    <Input type="email" value={locationForm.email} onChange={(e) => setLocationForm((p) => ({ ...p, email: e.target.value }))} placeholder="branch@organization.com" />
                  </Field>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" disabled={addLocationMutation.isPending || updateLocationMutation.isPending || !locationForm.locationName.trim() || !locationForm.country.trim()} onClick={handleSubmitLocation} className="font-bold">
                      {(addLocationMutation.isPending || updateLocationMutation.isPending) ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
                      {editingLocationId !== null ? "Save changes" : "Add location"}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={handleCancelLocationForm}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <Button type="button" variant="outline" size="sm" onClick={() => setLocationFormOpen(true)} className="font-bold">
                  <Plus className="w-3.5 h-3.5 mr-1.5" /> Add a location
                </Button>
              )}
            </Section>

            <Section icon={Package} title="Products & Services" description="What your organization offers — shown on your public profile.">
              {((dashboard.data?.offerings ?? []) as any[]).length === 0 && !offeringFormOpen && (
                <p className="text-sm text-muted-foreground">No products or services on file yet.</p>
              )}
              {((dashboard.data?.offerings ?? []) as any[]).map((off) => (
                <div key={off.id} className="flex items-start justify-between gap-3 rounded-md border border-border p-3">
                  <div className="flex items-start gap-3">
                    {off.imageUrl && (
                      <img src={off.imageUrl} alt="" className="h-12 w-12 shrink-0 rounded-md border border-border object-cover bg-muted" onError={(e) => { (e.target as HTMLImageElement).style.visibility = "hidden"; }} />
                    )}
                    <div className="space-y-0.5 text-sm">
                      <div className="font-semibold text-foreground">{off.offeringName} <span className="font-normal text-muted-foreground">— {off.offeringType}</span></div>
                      {off.description && <div className="text-xs text-muted-foreground">{off.description}</div>}
                      {(off.category || off.priceRangeLabel) && <div className="text-xs text-muted-foreground">{[off.category, off.priceRangeLabel].filter(Boolean).join(" · ")}</div>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button" variant="ghost" size="sm"
                      onClick={() => handleStartEditOffering(off)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button" variant="ghost" size="sm"
                      disabled={deleteOfferingMutation.isPending}
                      onClick={() => deleteOfferingMutation.mutate({ offeringId: off.id, targetBusinessProfileId })}
                      className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}

              {offeringFormOpen ? (
                <div className="space-y-3 rounded-md border border-dashed border-border p-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Name">
                      <Input value={offeringForm.offeringName} onChange={(e) => setOfferingForm((p) => ({ ...p, offeringName: e.target.value }))} placeholder="e.g. Solar installation" />
                    </Field>
                    <Field label="Type">
                      <select
                        value={offeringForm.offeringType}
                        onChange={(e) => setOfferingForm((p) => ({ ...p, offeringType: e.target.value }))}
                        className="w-full h-10 px-3 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="service">Service</option>
                        <option value="product">Product</option>
                      </select>
                    </Field>
                    <Field label="Category (optional)">
                      <Input value={offeringForm.category} onChange={(e) => setOfferingForm((p) => ({ ...p, category: e.target.value }))} placeholder="e.g. Renewable Energy" />
                    </Field>
                    <Field label="Price range (optional)">
                      <Input value={offeringForm.priceRangeLabel} onChange={(e) => setOfferingForm((p) => ({ ...p, priceRangeLabel: e.target.value }))} placeholder="e.g. KES 50,000 - 200,000" />
                    </Field>
                  </div>
                  <Field label="Description (optional)">
                    <Textarea value={offeringForm.description} onChange={(e) => setOfferingForm((p) => ({ ...p, description: e.target.value }))} className="min-h-14" />
                  </Field>
                  <Field label="Availability (optional)">
                    <Input value={offeringForm.availability} onChange={(e) => setOfferingForm((p) => ({ ...p, availability: e.target.value }))} placeholder="e.g. Nationwide, by appointment" />
                  </Field>
                  <Field label="Image URL (optional)" hint="A photo of the product or service — shown as a thumbnail on your public profile.">
                    <div className="flex items-center gap-3">
                      {offeringForm.imageUrl.trim() && (
                        <img src={offeringForm.imageUrl.trim()} alt="Preview" className="h-11 w-11 shrink-0 rounded-md border border-border object-cover bg-muted" onError={(e) => { (e.target as HTMLImageElement).style.visibility = "hidden"; }} />
                      )}
                      <Input value={offeringForm.imageUrl} onChange={(e) => setOfferingForm((p) => ({ ...p, imageUrl: e.target.value }))} placeholder="https://" />
                    </div>
                  </Field>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" disabled={addOfferingMutation.isPending || updateOfferingMutation.isPending || !offeringForm.offeringName.trim()} onClick={handleSubmitOffering} className="font-bold">
                      {(addOfferingMutation.isPending || updateOfferingMutation.isPending) ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
                      {editingOfferingId !== null ? "Save changes" : "Add offering"}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={handleCancelOfferingForm}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <Button type="button" variant="outline" size="sm" onClick={() => setOfferingFormOpen(true)} className="font-bold">
                  <Plus className="w-3.5 h-3.5 mr-1.5" /> Add a product or service
                </Button>
              )}
            </Section>

            <Section icon={Megaphone} title="Events & Ads" description={`Announcements, event clips, and promotional media — shown on your public profile's Communication panel and "Events & ads" tab.`}>
              {((dashboard.data?.media ?? []) as any[]).length === 0 && !mediaFormOpen && (
                <p className="text-sm text-muted-foreground">No events or ads on file yet.</p>
              )}
              {((dashboard.data?.media ?? []) as any[]).map((m) => (
                <div key={m.id} className="flex items-start justify-between gap-3 rounded-md border border-border p-3">
                  <div className="flex items-start gap-3">
                    {m.thumbnailUrl && (
                      <img src={m.thumbnailUrl} alt="" className="h-12 w-12 shrink-0 rounded-md border border-border object-cover bg-muted" onError={(e) => { (e.target as HTMLImageElement).style.visibility = "hidden"; }} />
                    )}
                    <div className="space-y-0.5 text-sm">
                      <div className="font-semibold text-foreground">{m.title} <span className="font-normal text-muted-foreground">— {m.mediaType}</span></div>
                      {m.caption && <div className="text-xs text-muted-foreground">{m.caption}</div>}
                      {m.isFeatured && <div className="text-xs font-semibold text-emerald-700">Featured</div>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button" variant="ghost" size="sm"
                      onClick={() => handleStartEditMedia(m)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button" variant="ghost" size="sm"
                      disabled={deleteMediaMutation.isPending}
                      onClick={() => deleteMediaMutation.mutate({ mediaId: m.id, targetBusinessProfileId })}
                      className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}

              {mediaFormOpen ? (
                <div className="space-y-3 rounded-md border border-dashed border-border p-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Title">
                      <Input value={mediaForm.title} onChange={(e) => setMediaForm((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. New branch opening" />
                    </Field>
                    <Field label="Type">
                      <select
                        value={mediaForm.mediaType}
                        onChange={(e) => setMediaForm((p) => ({ ...p, mediaType: e.target.value }))}
                        className="w-full h-10 px-3 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="video">Video</option>
                        <option value="image">Image</option>
                        <option value="audio">Audio</option>
                      </select>
                    </Field>
                  </div>
                  <Field label="Caption (optional)">
                    <Textarea value={mediaForm.caption} onChange={(e) => setMediaForm((p) => ({ ...p, caption: e.target.value }))} className="min-h-14" />
                  </Field>
                  <Field label="Media URL" hint="A direct link to the video/image/audio file — shown on your public profile.">
                    <Input value={mediaForm.mediaUrl} onChange={(e) => setMediaForm((p) => ({ ...p, mediaUrl: e.target.value }))} placeholder="https://" />
                  </Field>
                  <Field label="Thumbnail URL (optional)">
                    <div className="flex items-center gap-3">
                      {mediaForm.thumbnailUrl.trim() && (
                        <img src={mediaForm.thumbnailUrl.trim()} alt="Preview" className="h-11 w-11 shrink-0 rounded-md border border-border object-cover bg-muted" onError={(e) => { (e.target as HTMLImageElement).style.visibility = "hidden"; }} />
                      )}
                      <Input value={mediaForm.thumbnailUrl} onChange={(e) => setMediaForm((p) => ({ ...p, thumbnailUrl: e.target.value }))} placeholder="https://" />
                    </div>
                  </Field>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Action URL (optional)" hint={`Where the "Learn more" link on this item goes.`}>
                      <Input value={mediaForm.actionUrl} onChange={(e) => setMediaForm((p) => ({ ...p, actionUrl: e.target.value }))} placeholder="https://" />
                    </Field>
                    <Field label="Source URL (optional)" hint="Where this media originally came from, if different.">
                      <Input value={mediaForm.sourceUrl} onChange={(e) => setMediaForm((p) => ({ ...p, sourceUrl: e.target.value }))} placeholder="https://" />
                    </Field>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-foreground">
                    <input type="checkbox" checked={mediaForm.isFeatured} onChange={(e) => setMediaForm((p) => ({ ...p, isFeatured: e.target.checked }))} className="h-4 w-4 rounded border-border" />
                    Feature this at the top of my Communication panel
                  </label>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" disabled={addMediaMutation.isPending || updateMediaMutation.isPending || !mediaForm.title.trim() || !mediaForm.mediaUrl.trim()} onClick={handleSubmitMedia} className="font-bold">
                      {(addMediaMutation.isPending || updateMediaMutation.isPending) ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
                      {editingMediaId !== null ? "Save changes" : "Publish"}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={handleCancelMediaForm}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <Button type="button" variant="outline" size="sm" onClick={() => setMediaFormOpen(true)} className="font-bold">
                  <Plus className="w-3.5 h-3.5 mr-1.5" /> Add an event or ad
                </Button>
              )}
            </Section>

            <Section icon={Phone} title="Contact & Digital Presence">
              <Field label="Contact email" required error={touched.contactEmail ? errors.contactEmail : undefined}>
                <Input type="email" value={form.contactEmail} onChange={set("contactEmail")} onBlur={markTouched("contactEmail")} placeholder="name@organization.com" />
              </Field>
              <Field label="Contact phone" required error={touched.contactPhone ? errors.contactPhone : undefined}>
                <Input value={form.contactPhone} onChange={set("contactPhone")} onBlur={markTouched("contactPhone")} placeholder="+254 7XX XXX XXX" />
              </Field>
              <Field label="Website (optional)" error={touched.websiteUrl ? errors.websiteUrl : undefined}>
                <Input value={form.websiteUrl} onChange={set("websiteUrl")} onBlur={markTouched("websiteUrl")} placeholder="https://" />
              </Field>
            </Section>

            {/* Branding: a logo URL (no file-upload backend exists in this
                app yet -- same "paste a URL" pattern RegisterOrganization
                already uses, zero new infra) plus real brand colors. These
                colors are what every Organization Intelligence Center
                screen already reads (oicTheme.ts resolveOicTheme) but,
                until now, nothing anywhere let an organization actually SET
                them -- the columns existed and were read, never written.
                "Extract from logo" is a genuine client-side best-effort
                (canvas pixel sampling, see extractPaletteFromImage above),
                not a guess -- and every field stays manually editable
                whether or not extraction works. */}
            <Section icon={ShieldCheck} title="Branding" description="Your logo and brand colors -- used across your public profile and Organization Intelligence Center.">
              <Field label="Logo URL (optional)" error={touched.logoUrl ? errors.logoUrl : undefined} hint="A direct link to your logo image (PNG or SVG with a transparent background works best).">
                <div className="flex items-start gap-3">
                  {form.logoUrl.trim() && !errors.logoUrl && (
                    <img
                      src={form.logoUrl.trim()}
                      alt="Logo preview"
                      className="h-11 w-11 shrink-0 rounded-lg border border-border object-contain bg-muted"
                      onError={(e) => { (e.target as HTMLImageElement).style.visibility = "hidden"; }}
                    />
                  )}
                  <div className="flex-1 space-y-2">
                    <Input value={form.logoUrl} onChange={set("logoUrl")} onBlur={markTouched("logoUrl")} placeholder="https://" />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={extracting || !form.logoUrl.trim()}
                      onClick={handleExtractColors}
                      className="text-xs font-bold"
                    >
                      {extracting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
                      {extracting ? "Reading colors…" : "Extract colors from logo"}
                    </Button>
                    {extractError && <p className="text-xs font-medium text-amber-600">{extractError}</p>}
                  </div>
                </div>
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <ColorField label="Primary" value={form.primaryColor} onChange={(hex) => setForm((p) => ({ ...p, primaryColor: hex }))} placeholder="#0F172A" />
                <ColorField label="Secondary" value={form.secondaryColor} onChange={(hex) => setForm((p) => ({ ...p, secondaryColor: hex }))} placeholder="#1E293B" />
                <ColorField label="Accent" value={form.accentColor} onChange={(hex) => setForm((p) => ({ ...p, accentColor: hex }))} placeholder="#F59E0B" />
              </div>
              {(errors.primaryColor || errors.secondaryColor || errors.accentColor) && (touched.primaryColor || touched.secondaryColor || touched.accentColor) && (
                <p className="text-xs font-medium text-rose-600">{errors.primaryColor || errors.secondaryColor || errors.accentColor}</p>
              )}
            </Section>

            <Section icon={MessageCircle} title="Social Accounts" description="Shown on your public profile. Leave any blank to hide it.">
              <Field label="X / Twitter (optional)" error={touched.socialTwitter ? errors.socialTwitter : undefined}>
                <div className="relative">
                  <Twitter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-9" value={form.socialTwitter} onChange={set("socialTwitter")} onBlur={markTouched("socialTwitter")} placeholder="https://x.com/yourorg" />
                </div>
              </Field>
              <Field label="YouTube (optional)" error={touched.socialYoutube ? errors.socialYoutube : undefined}>
                <div className="relative">
                  <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-9" value={form.socialYoutube} onChange={set("socialYoutube")} onBlur={markTouched("socialYoutube")} placeholder="https://youtube.com/@yourorg" />
                </div>
              </Field>
              <Field label="LinkedIn (optional)" error={touched.socialLinkedin ? errors.socialLinkedin : undefined}>
                <div className="relative">
                  <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-9" value={form.socialLinkedin} onChange={set("socialLinkedin")} onBlur={markTouched("socialLinkedin")} placeholder="https://linkedin.com/company/yourorg" />
                </div>
              </Field>
              <Field label="WhatsApp number (optional)" error={touched.socialWhatsapp ? errors.socialWhatsapp : undefined} hint="Visitors can tap to start a WhatsApp chat.">
                <div className="relative">
                  <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-9" value={form.socialWhatsapp} onChange={set("socialWhatsapp")} onBlur={markTouched("socialWhatsapp")} placeholder="+254 7XX XXX XXX" />
                </div>
              </Field>
              <Field label="Facebook (optional)" error={touched.socialFacebook ? errors.socialFacebook : undefined}>
                <div className="relative">
                  <Facebook className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-9" value={form.socialFacebook} onChange={set("socialFacebook")} onBlur={markTouched("socialFacebook")} placeholder="https://facebook.com/yourorg" />
                </div>
              </Field>
              <Field label="Instagram (optional)" error={touched.socialInstagram ? errors.socialInstagram : undefined}>
                <div className="relative">
                  <Instagram className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-9" value={form.socialInstagram} onChange={set("socialInstagram")} onBlur={markTouched("socialInstagram")} placeholder="https://instagram.com/yourorg" />
                </div>
              </Field>
              <Field label="TikTok (optional)" error={touched.socialTiktok ? errors.socialTiktok : undefined}>
                <div className="relative">
                  <Music2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input className="pl-9" value={form.socialTiktok} onChange={set("socialTiktok")} onBlur={markTouched("socialTiktok")} placeholder="https://tiktok.com/@yourorg" />
                </div>
              </Field>
            </Section>

            <Button type="submit" disabled={updateMutation.isPending} className="w-full h-12 font-black uppercase tracking-wider">
              {updateMutation.isPending ? "Saving…" : "Save changes"}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
