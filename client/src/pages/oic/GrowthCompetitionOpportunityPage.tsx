import { OicShell, useOic } from "./OicShell";
import { GrowthCompetitionOpportunityPanel } from "@/components/oic/GrowthCompetitionOpportunityPanel";

function Content() {
  const { organizationSlug } = useOic();
  return <GrowthCompetitionOpportunityPanel organizationSlug={organizationSlug} />;
}

export default function GrowthCompetitionOpportunityPage() {
  return (
    <OicShell activeScreen="growth-competition-opportunity">
      <Content />
    </OicShell>
  );
}
