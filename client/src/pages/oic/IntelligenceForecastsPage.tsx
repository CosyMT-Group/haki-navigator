import { OicShell, useOic } from "./OicShell";
import { IntelligenceForecastsPanel } from "@/components/oic/IntelligenceForecastsPanel";

function Content() {
  const { organizationId, organizationSlug } = useOic();
  return <IntelligenceForecastsPanel organizationId={organizationId} organizationSlug={organizationSlug} />;
}

export default function IntelligenceForecastsPage() {
  return (
    <OicShell activeScreen="intelligence-forecasts">
      <Content />
    </OicShell>
  );
}
