import { OicShell, useOic } from "./OicShell";
import { OperationsServiceIntelligencePanel } from "@/components/oic/OperationsServiceIntelligencePanel";

function Content() {
  const { organizationSlug } = useOic();
  return <OperationsServiceIntelligencePanel organizationSlug={organizationSlug} />;
}

export default function OperationsServiceIntelligencePage() {
  return (
    <OicShell activeScreen="operations-service-intelligence">
      <Content />
    </OicShell>
  );
}
