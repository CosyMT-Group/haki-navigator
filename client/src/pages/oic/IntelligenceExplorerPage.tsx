import { OicShell, useOic } from "./OicShell";
import { IntelligenceExplorerPanel } from "@/components/oic/IntelligenceExplorerPanel";

function Content() {
  const { organizationId, organizationSlug } = useOic();
  return <IntelligenceExplorerPanel organizationId={organizationId} organizationSlug={organizationSlug} />;
}

export default function IntelligenceExplorerPage() {
  return (
    <OicShell activeScreen="intelligence-explorer">
      <Content />
    </OicShell>
  );
}
