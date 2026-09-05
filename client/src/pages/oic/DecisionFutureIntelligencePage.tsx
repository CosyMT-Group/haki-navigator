import { OicShell, useOic } from "./OicShell";
import { DecisionFutureIntelligencePanel } from "@/components/oic/DecisionFutureIntelligencePanel";

function Content() {
  const { organizationId, organizationSlug } = useOic();
  return <DecisionFutureIntelligencePanel organizationId={organizationId} organizationSlug={organizationSlug} />;
}

export default function DecisionFutureIntelligencePage() {
  return (
    <OicShell activeScreen="decision-future-intelligence">
      <Content />
    </OicShell>
  );
}
