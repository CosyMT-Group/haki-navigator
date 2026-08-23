import { OicNotYetConnected } from "./OicNotYetConnected";

/**
 * OIC — Demand Intelligence. Confirmed platform gap (unchanged since the
 * original OIC investigation): HAKI captures no organization-level search,
 * discovery, or intent-resolution signal anywhere on the platform. There is
 * no demand-by-service, demand-by-geography, or demand-growth data to show
 * for any organization -- fabricating percentages here would be exactly
 * what the master directive's §2 forbids. Confirmed with the user directly
 * before building this as an honest empty screen rather than inventing
 * capture infrastructure in the same pass.
 */
export function DemandPanel() {
  return (
    <OicNotYetConnected
      status="needs-new-capture"
      note="HAKI does not currently capture organization-level search, discovery, or intent-resolution signals anywhere on the platform. This means demand volume, demand by service/geography, emerging intent, and demand seasonality cannot be shown honestly for any organization yet — there is no real data source behind any of those numbers. This is a genuine, platform-wide gap, not something specific to this organization. Closing it requires building real event capture (e.g. wiring directory search and category browsing into ops_signals) before this screen can show anything real."
    />
  );
}
