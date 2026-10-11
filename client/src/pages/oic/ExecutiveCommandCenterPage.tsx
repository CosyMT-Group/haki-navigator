import { OicShell, useOic } from "./OicShell";
import { ExecutiveCommandCenterPanel } from "@/components/oic/ExecutiveCommandCenterPanel";

function Content() {
  const { organizationId, organizationSlug, organizationName, logoUrl, industry, category, verificationStatus } = useOic();
  return (
    <ExecutiveCommandCenterPanel
      organizationId={organizationId}
      organizationSlug={organizationSlug}
      organizationName={organizationName}
      logoUrl={logoUrl}
      industry={industry}
      category={category}
      verificationStatus={verificationStatus}
    />
  );
}

export default function ExecutiveCommandCenterPage() {
  return (
    <OicShell activeScreen="executive-command-center">
      <Content />
    </OicShell>
  );
}
