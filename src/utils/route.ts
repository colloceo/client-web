import { config } from './config';

type LatLng = { lat: number; lng: number };

const cache = new Map<string, LatLng[]>();

/**
 * Road route between points from an OSRM server, the same source the Silica Drive app uses.
 * Note: the server sees the coordinates. Set VITE_OSRM_URL to your own instance to keep them in-house.
 * Returns [] if no route can be found (the map then falls back to a dashed straight line).
 */
export async function fetchRoadRoute(points: LatLng[], signal?: AbortSignal): Promise<LatLng[]> {
  if (points.length < 2) return [];
  const coords = points.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
  const hit = cache.get(coords);
  if (hit) return hit;
  const base = (config('OSRM_URL', 'https://router.project-osrm.org') as string).replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/route/v1/driving/${coords}?overview=full&geometries=geojson`, { signal });
    if (!res.ok) return [];
    const json = await res.json();
    const line: [number, number][] | undefined = json?.routes?.[0]?.geometry?.coordinates;
    const route = Array.isArray(line) ? line.map(([lng, lat]) => ({ lat, lng })) : [];
    if (route.length >= 2) cache.set(coords, route);
    return route;
  } catch {
    return [];
  }
}
