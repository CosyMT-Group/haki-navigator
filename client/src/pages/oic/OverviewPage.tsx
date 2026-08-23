import { OicShell, useOic } from "./OicShell";
import { OverviewPanel } from "@/components/oic/OverviewPanel";

function Content() {
  const { organizationId, organizationSlug } = useOic();
  return <OverviewPanel organizationId={organizationId} organizationSlug={organizationSlug} />;
}

export default function OverviewPage() {
  return (
    <OicShell activeScreen="overview">
      <Content />
    </OicShell>
  );
}
