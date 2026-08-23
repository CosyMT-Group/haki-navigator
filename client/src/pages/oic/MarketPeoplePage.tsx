import { OicShell } from "./OicShell";
import { OicNotYetConnected } from "@/components/oic/OicNotYetConnected";

export default function MarketPeoplePage() {
  return (
    <OicShell activeScreen="market-people">
      <OicNotYetConnected
        status="needs-new-capture"
        note="HAKI does not currently capture organization-level search, discovery, or intent-resolution signals anywhere on the platform. This is a genuine platform gap, not something specific to this organization — no search-analytics or visitor-intent pipeline exists yet to connect. Real announcement-engagement data (where it exists) will be shown here honestly labeled once that capability is built."
      />
    </OicShell>
  );
}
