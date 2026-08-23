import { OicShell, useOic } from "./OicShell";
import { ServicesOperationsPanel } from "@/components/oic/ServicesOperationsPanel";

function Content() {
  const { organizationSlug } = useOic();
  return <ServicesOperationsPanel organizationSlug={organizationSlug} />;
}

export default function ServicesPerformancePage() {
  return (
    <OicShell activeScreen="services-performance">
      <Content />
    </OicShell>
  );
}
