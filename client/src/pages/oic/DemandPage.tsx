import { OicShell } from "./OicShell";
import { DemandPanel } from "@/components/oic/DemandPanel";

export default function DemandPage() {
  return (
    <OicShell activeScreen="demand">
      <DemandPanel />
    </OicShell>
  );
}
