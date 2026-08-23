import { OicShell, useOic } from "./OicShell";
import { ExecutiveIntelligencePanel } from "@/components/oic/ExecutiveIntelligencePanel";

function Content() {
  const { organizationId, organizationSlug } = useOic();
  return <ExecutiveIntelligencePanel organizationId={organizationId} organizationSlug={organizationSlug} />;
}

export default function ExecutiveIntelligencePage() {
  return (
    <OicShell activeScreen="executive">
      <Content />
    </OicShell>
  );
}
