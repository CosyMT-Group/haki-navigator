/**
 * InstitutionProfile — Public profile for a single institution: identity,
 * self-reported service catalogue, and self-reported metric observations.
 *
 * dataQualityState is always shown next to any observed value ("self_reported"
 * vs "reviewed"/"verified"/"disputed") -- this data comes from the institution
 * itself, not from HAKI Navigator or an independent auditor, and the honesty
 * principle applies just as much here as anywhere else in the product.
 */
import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { CKMBreadcrumb } from "@/components/CKMBreadcrumb";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import { Building2, ShieldCheck, Globe, AlertTriangle, Clock, RefreshCw } from "lucide-react";

const DATA_QUALITY_LABEL: Record<string, string> = {
  raw: "Self-reported, not yet reviewed",
  reviewed: "Reviewed by HAKI",
  verified: "Independently verified",
  disputed: "Disputed",
};

export default function InstitutionProfile() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();
  const { data, isLoading, error, refetch } = trpc.institutions.getPublicBySlug.useQuery(
    { slug: slug! },
    { enabled: !!slug, staleTime: 2 * 60 * 1000 }
  );
  const [logoFailed, setLogoFailed] = useState(false);

  const redirectSlug = data && "redirectToBusinessSlug" in data ? data.redirectToBusinessSlug : null;
  useEffect(() => {
    if (redirectSlug) navigate(`/directory/${redirectSlug}`, { replace: true });
  }, [redirectSlug, navigate]);

  if (isLoading || redirectSlug) {
    return (
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
          <Skeleton className="h-5 w-40 rounded" />
          <div className="flex gap-4">
            <Skeleton className="w-14 h-14 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-6 w-2/3 rounded" />
              <Skeleton className="h-4 w-1/2 rounded" />
            </div>
          </div>
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
    );
  }

  // A genuine fetch failure looked identical to "doesn't exist" -- honest
  // distinction matters here, since one is worth retrying and the other isn't.
  if (error) {
    return (
        <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
          <AlertTriangle className="w-8 h-8 text-destructive mx-auto" />
          <p className="text-foreground font-medium">Couldn't load this institution</p>
          <p className="text-sm text-muted-foreground">This is a connection problem, not a sign it doesn't exist.</p>
          <Button variant="outline" onClick={() => refetch()} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </div>
    );
  }

  if (!data || "redirectToBusinessSlug" in data) {
    return (
        <div className="max-w-2xl mx-auto px-4 py-16">
          <EmptyStateCard
            icon={AlertTriangle}
            title="Institution Not Found"
            description="This institution may not exist, or may have been merged into an existing Business Directory listing."
            action={{ label: "Back to Institutions", onClick: () => navigate("/institutions") }}
          />
        </div>
    );
  }

  const { institution, catalogue, observations } = data;

  return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        <CKMBreadcrumb items={[
          { label: "Institutions", href: "/institutions" },
          { label: institution.name },
        ]} />

        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0 overflow-hidden">
            {institution.logoUrl && !logoFailed ? (
              <img
                src={institution.logoUrl}
                alt=""
                className="h-full w-full object-contain"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <Building2 className="h-7 w-7" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-foreground">{institution.name}</h1>
              {institution.isVerified && (
                <Badge variant="secondary" className="gap-1 text-[10px]">
                  <ShieldCheck className="w-3 h-3" /> Verified
                </Badge>
              )}
            </div>
            {institution.description && (
              <p className="text-sm text-muted-foreground mt-1">{institution.description}</p>
            )}
            {institution.websiteUrl && (
              <a
                href={institution.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline mt-2"
              >
                <Globe className="h-3.5 w-3.5" /> {institution.websiteUrl}
              </a>
            )}
          </div>
        </div>

        {/* Service Catalogue */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Services</h2>
          {catalogue.length === 0 ? (
            <p className="text-sm text-muted-foreground">This institution hasn't published a service catalogue yet.</p>
          ) : (
            <div className="space-y-2">
              {catalogue.map(svc => (
                <div key={svc.id} className="rounded-xl border border-border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-sm text-foreground">{svc.serviceName}</p>
                    {svc.serviceCategory && <Badge variant="outline" className="text-[10px]">{svc.serviceCategory}</Badge>}
                  </div>
                  {svc.serviceDescription && (
                    <p className="text-xs text-muted-foreground mt-1">{svc.serviceDescription}</p>
                  )}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
                    {svc.statedDeliveryTimeLabel && (
                      <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {svc.statedDeliveryTimeLabel}</span>
                    )}
                    {svc.operatingHours && <span>{svc.operatingHours}</span>}
                    <span className="capitalize">{svc.serviceChannel.replace("_", " ")}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Self-Reported Metrics */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Reported Metrics</h2>
          {observations.length === 0 ? (
            <p className="text-sm text-muted-foreground">No metrics have been reported yet.</p>
          ) : (
            <div className="rounded-xl border border-border divide-y divide-border">
              {observations.map((obs, i) => (
                <div key={i} className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{obs.metricName}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(obs.observationDate).toLocaleDateString()} · {DATA_QUALITY_LABEL[obs.dataQualityState] ?? obs.dataQualityState}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-foreground shrink-0">
                    {obs.observedValue}{obs.unit ? ` ${obs.unit}` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
  );
}
