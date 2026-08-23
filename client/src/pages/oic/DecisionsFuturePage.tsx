import { OicShell, useOic } from "./OicShell";
import { DecisionsFuturePanel } from "@/components/oic/DecisionsFuturePanel";

function Content() {
  const { organizationId, organizationSlug } = useOic();
  return <DecisionsFuturePanel organizationId={organizationId} organizationSlug={organizationSlug} />;
}

export default function DecisionsFuturePage() {
  return (
    <OicShell activeScreen="decisions-future">
      <Content />
    </OicShell>
  );
}
