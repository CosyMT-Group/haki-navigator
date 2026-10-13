import { OicShell, useOic } from "./OicShell";
import { ExecutiveCommandCenterPanel } from "@/components/oic/ExecutiveCommandCenterPanel";

function Content() {
  const { organizationId, organizationSlug } = useOic();
  return (
    <ExecutiveCommandCenterPanel
      organizationId={organizationId}
      organizationSlug={organizationSlug}
    />
  );
}

export default function ExecutiveCommandCenterPage() {
  return (
    <OicShell activeScreen="executive-command-center">
      <Content />
    </OicShell>
  );
}
