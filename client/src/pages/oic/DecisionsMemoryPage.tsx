import { OicShell, useOic } from "./OicShell";
import { DecisionsMemoryPanel } from "@/components/oic/DecisionsMemoryPanel";

function Content() {
  const { organizationSlug } = useOic();
  return <DecisionsMemoryPanel organizationSlug={organizationSlug} />;
}

export default function DecisionsMemoryPage() {
  return (
    <OicShell activeScreen="decisions-memory">
      <Content />
    </OicShell>
  );
}
