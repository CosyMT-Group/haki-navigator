import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
// Leaflet's default marker icon paths resolve to the npm package's own
// internal asset paths, which break under Vite's bundling unless imported
// explicitly like this -- a well-known Leaflet+bundler issue, not specific
// to this app. Bundled locally (not a CDN fetch) so the map stays fully
// self-contained.
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png?url";
import markerIcon from "leaflet/dist/images/marker-icon.png?url";
import markerShadow from "leaflet/dist/images/marker-shadow.png?url";

delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl: markerIcon2x, iconUrl: markerIcon, shadowUrl: markerShadow });

export type MapLocation = { id: string | number; name: string; query: string };

interface LeafletLocationsMapProps {
  locations: MapLocation[];
  className?: string;
}

// Standalone geocoding via OpenStreetMap's free Nominatim search API -- no
// API key, no account, no billing, nothing tied to any vendor or platform.
// Nominatim's usage policy caps anonymous use at roughly one request per
// second; geocoding runs sequentially with a one-second gap between calls
// (never in parallel) to stay well inside that policy for a location list
// this size.
//
// Cached at module scope (not per-render state) so that a parent re-render
// supplying a content-identical but referentially-new `locations` array --
// which happens routinely with React Query-backed props -- never re-pays
// the network round trip or the rate-limit delay for a query already
// resolved this session.
const geocodeCache = new Map<string, [number, number] | null>();

async function geocode(query: string): Promise<[number, number] | null> {
  if (geocodeCache.has(query)) return geocodeCache.get(query)!;
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`);
    const result = res.ok ? await res.json() : null;
    const coords = Array.isArray(result) && result.length > 0
      ? [parseFloat(result[0].lat), parseFloat(result[0].lon)] as [number, number]
      : null;
    geocodeCache.set(query, coords);
    return coords;
  } catch {
    geocodeCache.set(query, null);
    return null;
  }
}

const DEFAULT_CENTER: [number, number] = [-1.2864, 36.8172]; // Nairobi
const DEFAULT_ZOOM = 6;

export function LeafletLocationsMap({ locations, className }: LeafletLocationsMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [geocodingDone, setGeocodingDone] = useState(false);
  const [placedCount, setPlacedCount] = useState(0);
  // A content-derived key, not the array reference -- a parent re-render
  // (query refetch, sibling state change, etc.) routinely hands this
  // component a brand-new array with the exact same locations in it, which
  // must NOT restart geocoding/marker-placement from scratch each time.
  const locationsKey = locations.map((l) => `${l.id}:${l.query}`).join("|");

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;
    const markers: L.Marker[] = [];
    setGeocodingDone(false);
    setPlacedCount(0);

    (async () => {
      const bounds = L.latLngBounds([]);
      for (const loc of locations) {
        if (cancelled) return;
        const coords = await geocode(loc.query);
        if (coords && !cancelled) {
          const marker = L.marker(coords).addTo(map).bindPopup(loc.name);
          markers.push(marker);
          bounds.extend(coords);
          map.fitBounds(bounds, { padding: [32, 32], maxZoom: 12 });
          setPlacedCount((n) => n + 1);
        }
        if (!cancelled) await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      if (!cancelled) setGeocodingDone(true);
    })();

    return () => {
      cancelled = true;
      markers.forEach((m) => m.remove());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationsKey]);

  return (
    <div className="relative">
      <div ref={containerRef} className={className} />
      {geocodingDone && placedCount === 0 && locations.length > 0 && (
        <div className="absolute bottom-2 left-2 right-2 rounded-md bg-white/95 px-3 py-2 text-xs text-slate-600 shadow">
          Couldn't resolve map coordinates for these addresses — see the full list below.
        </div>
      )}
    </div>
  );
}
