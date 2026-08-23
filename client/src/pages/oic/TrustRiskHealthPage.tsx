import { OicShell, useOic } from "./OicShell";
import { TrustRiskHealthPanel } from "@/components/oic/TrustRiskHealthPanel";

function Content() {
  const { organizationId } = useOic();
  return <TrustRiskHealthPanel organizationId={organizationId} />;
}

export default function TrustRiskHealthPage() {
  return (
    <OicShell activeScreen="trust-risk">
      <Content />
    </OicShell>
  );
}
