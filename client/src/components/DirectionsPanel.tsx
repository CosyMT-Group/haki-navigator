/**
 * DirectionsPanel — real, multi-mode routing + offline text directions +
 * quick contact, for one or more of a service's real office locations.
 *
 * Combines three things that already existed as separate, disconnected
 * pieces (buildDirectionLinks() in lib/directions.ts, the offlineDirections
 * free-text column, and ContactRow) into one compact panel, in the spirit
 * of the reference app's directions bottom-sheet -- routing, an offline
 * fallback, and "call/message the office" all in the same place.
 */
import { useState } from "react";
import { Navigation, WifiOff, MapPin } from "lucide-react";
import { Button } from "./ui/button";
import { ContactRow } from "./OrganisationProfile";
import { buildDirectionLinks } from "@/lib/directions";
import type { CKMLocationRow, CKMContactRow } from "../../../drizzle/schema";

function LocationDirections({ loc }: { loc: CKMLocationRow }) {
  const [showOffline, setShowOffline] = useState(false);
  const links = buildDirectionLinks({
    lat: loc.lat,
    lng: loc.lng,
    googleMapsUrl: loc.googleMapsUrl,
    name: loc.name,
    address: [loc.addressStreet, loc.addressCity, loc.addressCounty].filter(Boolean).join(", "),
  });

  return (
    <div className="rounded-lg border border-border p-2.5 space-y-2">
      <div className="flex items-start gap-2">
        <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{loc.name}</p>
          <p className="text-xs text-muted-foreground truncate">
            {[loc.addressStreet, loc.addressCity, loc.addressCounty].filter(Boolean).join(", ")}
          </p>
        </div>
      </div>

      <div className="flex gap-1.5 flex-wrap">
        {links.map((link) => (
          <Button key={link.mode} size="sm" variant="outline" asChild className="flex-1 min-w-[64px] h-8 text-xs">
            <a href={link.href} target="_blank" rel="noopener noreferrer">
              <Navigation className="w-3 h-3 mr-1" />
              {link.label}
            </a>
          </Button>
        ))}
        {loc.offlineDirections && (
          <Button
            size="sm"
            variant="outline"
            className="flex-1 min-w-[64px] h-8 text-xs"
            onClick={() => setShowOffline((v) => !v)}
            aria-expanded={showOffline}
          >
            <WifiOff className="w-3 h-3 mr-1" />
            {showOffline ? "Hide" : "Offline"}
          </Button>
        )}
      </div>

      {showOffline && loc.offlineDirections && (
        <div className="bg-muted/50 border border-border rounded-lg p-2.5">
          <p className="text-xs font-semibold text-foreground mb-1 flex items-center gap-1">
            <WifiOff className="w-3 h-3" /> Directions without data
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">{loc.offlineDirections}</p>
        </div>
      )}
    </div>
  );
}

export function DirectionsPanel({
  locations,
  contacts,
}: {
  locations: CKMLocationRow[];
  contacts?: CKMContactRow[];
}) {
  if (locations.length === 0) return null;
  const callableContacts = (contacts ?? []).filter(
    (c) => c.contactType === "phone" || c.contactType === "whatsapp"
  );

  return (
    <div className="space-y-2.5">
      {locations.map((loc) => (
        <LocationDirections key={loc.id} loc={loc} />
      ))}
      {callableContacts.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
            Need help on the way?
          </p>
          {callableContacts.map((c) => <ContactRow key={c.id} contact={c} />)}
        </div>
      )}
    </div>
  );
}
