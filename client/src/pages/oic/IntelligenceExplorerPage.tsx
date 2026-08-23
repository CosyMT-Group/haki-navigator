import { OicShell } from "./OicShell";
import { OicNotYetConnected } from "@/components/oic/OicNotYetConnected";

export default function IntelligenceExplorerPage() {
  return (
    <OicShell activeScreen="explorer">
      <OicNotYetConnected
        status="security-gated"
        note="A real relationship-graph table exists in HAKI's governance system, but is currently reachable only through an unsafe, admin-only path. This screen is intentionally blocked until that access path is secured through separately-approved security work — not bypassed to make this screen look complete."
      />
    </OicShell>
  );
}
