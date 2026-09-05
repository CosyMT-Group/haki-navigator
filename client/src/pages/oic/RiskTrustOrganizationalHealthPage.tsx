import { OicShell, useOic } from "./OicShell";
import { RiskTrustOrganizationalHealthPanel } from "@/components/oic/RiskTrustOrganizationalHealthPanel";

function Content() {
  const { organizationId, organizationSlug } = useOic();
  return <RiskTrustOrganizationalHealthPanel organizationId={organizationId} organizationSlug={organizationSlug} />;
}

export default function RiskTrustOrganizationalHealthPage() {
  return (
    <OicShell activeScreen="risk-trust-organizational-health">
      <Content />
    </OicShell>
  );
}
