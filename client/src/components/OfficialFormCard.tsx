import { FileText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ProvenanceChip, type VerificationTier } from "@/components/ProvenanceChip";

interface OfficialFormCardProps {
  form: {
    formCode: string;
    title: string;
    purpose: string;
    issuingOrganisationSlug?: string | null;
    officialUrl?: string | null;
    sourceUrl?: string | null;
    sourceName?: string | null;
    verificationTier?: string | null;
    lastVerifiedAt?: Date | string | null;
  };
  className?: string;
}

export function OfficialFormCard({ form, className }: OfficialFormCardProps) {
  return (
    <Card className={className}>
      <CardContent className="p-4 space-y-2">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
            <FileText className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-mono font-semibold text-primary">{form.formCode}</p>
            <p className="text-sm font-semibold text-foreground leading-tight">{form.title}</p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">{form.purpose}</p>
        <ProvenanceChip
          tier={(form.verificationTier ?? "verified") as VerificationTier}
          sourceName={form.sourceName ?? undefined}
          sourceUrl={form.sourceUrl ?? form.officialUrl ?? undefined}
          lastVerifiedAt={form.lastVerifiedAt ?? undefined}
          compact
        />
      </CardContent>
    </Card>
  );
}
