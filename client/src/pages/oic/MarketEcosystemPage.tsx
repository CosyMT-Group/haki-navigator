import { OicShell, useOic } from "./OicShell";
import { GrowthCompetitivePanel } from "@/components/oic/GrowthCompetitivePanel";

function Content() {
  const { organizationSlug } = useOic();
  return <GrowthCompetitivePanel organizationSlug={organizationSlug} />;
}

export default function MarketEcosystemPage() {
  return (
    <OicShell activeScreen="market-ecosystem">
      <Content />
    </OicShell>
  );
}
