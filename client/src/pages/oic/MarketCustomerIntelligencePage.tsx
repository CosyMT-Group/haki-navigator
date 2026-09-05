import { OicShell, useOic } from "./OicShell";
import { MarketCustomerIntelligencePanel } from "@/components/oic/MarketCustomerIntelligencePanel";

function Content() {
  const { organizationId, organizationSlug } = useOic();
  return <MarketCustomerIntelligencePanel organizationId={organizationId} organizationSlug={organizationSlug} />;
}

export default function MarketCustomerIntelligencePage() {
  return (
    <OicShell activeScreen="market-customer-intelligence">
      <Content />
    </OicShell>
  );
}
