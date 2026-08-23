import { OicShell, useOic } from "./OicShell";
import { CustomersJourneysPanel } from "@/components/oic/CustomersJourneysPanel";

function Content() {
  const { organizationId } = useOic();
  return <CustomersJourneysPanel organizationId={organizationId} />;
}

export default function CustomersJourneysPage() {
  return (
    <OicShell activeScreen="customers-journeys">
      <Content />
    </OicShell>
  );
}
