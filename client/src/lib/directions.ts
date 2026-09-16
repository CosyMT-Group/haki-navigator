/**
 * Real, verifiable direction/ride links built from a location's own lat/lng
 * (or, failing that, its stored googleMapsUrl) -- never a fabricated map
 * embed. Used anywhere a government office/location needs a "how do I
 * actually get there" action, not just an address string.
 */
export interface DirectionTargetLocation {
  lat?: string | number | null;
  lng?: string | number | null;
  googleMapsUrl?: string | null;
  name: string;
  /** Street/city/county, used only to build a Maps *search* link (not a
   * coordinate pin) when nothing more precise is on record. */
  address?: string | null;
}

export interface DirectionLink {
  mode: "walking" | "transit" | "driving" | "uber";
  label: string;
  href: string;
}

export function buildDirectionLinks(loc: DirectionTargetLocation): DirectionLink[] {
  const lat = loc.lat != null ? Number(loc.lat) : null;
  const lng = loc.lng != null ? Number(loc.lng) : null;
  const hasCoords = lat != null && lng != null && !Number.isNaN(lat) && !Number.isNaN(lng);

  if (!hasCoords) {
    // No coordinates on record -- fall back to whatever single map link is
    // stored, an honest single "Directions" option rather than fabricated
    // walking/transit/driving variants we can't actually back with real
    // coordinates.
    if (loc.googleMapsUrl) {
      return [{ mode: "driving", label: "Directions", href: loc.googleMapsUrl }];
    }
    // No stored map link either -- a Maps *search* built from the real name
    // and address is still honest (it's the same query a citizen would type
    // themselves) even though we can't offer mode-specific routing without
    // real coordinates.
    const query = [loc.name, loc.address].filter(Boolean).join(", ");
    if (query) {
      return [{ mode: "driving", label: "Find on Map", href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` }];
    }
    return [];
  }

  const dest = `${lat},${lng}`;
  const destLabel = encodeURIComponent(loc.name);
  return [
    { mode: "walking", label: "Walk", href: `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=walking` },
    { mode: "transit", label: "Transit", href: `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=transit` },
    { mode: "driving", label: "Drive", href: `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving` },
    { mode: "uber", label: "Uber", href: `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[latitude]=${lat}&dropoff[longitude]=${lng}&dropoff[nickname]=${destLabel}` },
  ];
}
