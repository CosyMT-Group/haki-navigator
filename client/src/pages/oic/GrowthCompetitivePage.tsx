import { OicShell, useOic } from "./OicShell";
import { GrowthCompetitivePanel } from "@/components/oic/GrowthCompetitivePanel";

function Content() {
  const { organizationSlug } = useOic();
  return <GrowthCompetitivePanel organizationSlug={organizationSlug} />;
}

export default function GrowthCompetitivePage() {
  return (
    <OicShell activeScreen="growth-competitive">
      <Content />
    </OicShell>
  );
}
