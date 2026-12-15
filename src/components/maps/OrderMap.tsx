import React, { useEffect, useMemo, useState } from 'react';
import { APIProvider, Map, Marker, useMap } from '@vis.gl/react-google-maps';
import { config } from '../../utils/config';
import { useAppearance } from '../../contexts/AppearanceContext';
import { MAP_DARK_STYLE, MAP_LIGHT_STYLE } from '../../theme/mapStyle';
import { decodePolyline } from '../../utils/polyline';
import { fetchRoadRoute } from '../../utils/route';

type LatLng = { lat: number; lng: number };
type Padding = { top: number; right: number; bottom: number; left: number };

type OrderMapProps = {
  pickup?: LatLng | null;
  dropoff?: LatLng | null;
  driver?: LatLng | null;
  encodedPolyline?: string | null;
  heightClass?: string;
  /** Full-bleed map: no border or rounded corners, no Google buttons, one-finger panning. */
  bare?: boolean;
  /** Space to keep clear around the pins, e.g. for a drawer over the map. */
  padding?: Partial<Padding>;
  /** Change this number to bring every pin back into view. */
  recenterKey?: number;
};

/** A stop with no location saved comes back as 0,0; treat it as missing. */
export function validPoint(p?: LatLng | null): LatLng | null {
  if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return null;
  if (Math.abs(p.lat) < 0.0001 && Math.abs(p.lng) < 0.0001) return null;
  if (Math.abs(p.lat) > 90 || Math.abs(p.lng) > 180) return null;
  return p;
}

function RouteLine({ points, dashed, isDark }: { points: LatLng[]; dashed: boolean; isDark: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (!map || points.length < 2 || typeof google === 'undefined') return;
    const color = isDark ? '#3FD0E6' : '#0E7C90';
    const lines = dashed
      ? [
          // No route from the server yet: a light dashed line, so it doesn't pass for a road.
          new google.maps.Polyline({
            path: points,
            geodesic: true,
            strokeOpacity: 0,
            icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 0.8, strokeColor: color, scale: 3 }, offset: '0', repeat: '14px' }],
            map,
          }),
        ]
      : [
          new google.maps.Polyline({ path: points, strokeColor: isDark ? '#0B1322' : '#FFFFFF', strokeOpacity: 0.9, strokeWeight: 7, map }),
          new google.maps.Polyline({ path: points, strokeColor: color, strokeOpacity: 1, strokeWeight: 4, map }),
        ];
    return () => lines.forEach((l) => l.setMap(null));
  }, [map, points, dashed, isDark]);
  return null;
}

function FitToPoints({ points, padding, recenterKey }: { points: LatLng[]; padding: Padding; recenterKey: number }) {
  const map = useMap();
  // Only refit when the set of points really changes (not on every live update), or on request.
  const signature = points.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join('|');
  const pad = `${padding.top},${padding.right},${padding.bottom},${padding.left}`;
  useEffect(() => {
    if (!map || !points.length || typeof google === 'undefined') return;
    if (points.length === 1) {
      map.setCenter(points[0]);
      map.setZoom(15);
      if (padding.bottom || padding.top) map.panBy(0, (padding.bottom - padding.top) / 2);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    points.forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, padding);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, signature, pad, recenterKey]);
  return null;
}

export const OrderMap: React.FC<OrderMapProps> = ({
  pickup: rawPickup,
  dropoff: rawDropoff,
  driver: rawDriver,
  encodedPolyline,
  heightClass = 'h-72 lg:h-full min-h-[320px]',
  bare = false,
  padding,
  recenterKey = 0,
}) => {
  const { isDark } = useAppearance();
  const apiKey = config('GOOGLE_MAPS_API_KEY', '') as string;
  const pickup = validPoint(rawPickup);
  const dropoff = validPoint(rawDropoff);
  const driver = validPoint(rawDriver);

  // The server's route is only meaningful when the order's stops have real locations. Stops saved
  // without coordinates (0,0) still get a "route" snapped to some far-away road: a bogus line.
  const routeTrusted = !!dropoff && (!!pickup || !!driver);
  const route = useMemo(() => {
    if (!encodedPolyline || !routeTrusted) return [];
    try {
      return decodePolyline(encodedPolyline).filter((p) => validPoint(p));
    } catch {
      return [];
    }
  }, [encodedPolyline, routeTrusted]);

  // No route from the server yet (e.g. while booking): ask the road router for one.
  const [roadRoute, setRoadRoute] = useState<LatLng[]>([]);
  const routeKey = !route.length && pickup && dropoff ? `${pickup.lat},${pickup.lng};${dropoff.lat},${dropoff.lng}` : '';
  useEffect(() => {
    setRoadRoute([]);
    if (!routeKey || !pickup || !dropoff) return;
    const ctl = new AbortController();
    fetchRoadRoute([pickup, dropoff], ctl.signal).then((r) => !ctl.signal.aborted && setRoadRoute(r));
    return () => ctl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);
  const shownRoute = route.length >= 2 ? route : roadRoute;

  const pins = useMemo(() => [pickup, dropoff, driver].filter(Boolean) as LatLng[], [pickup, dropoff, driver]);
  const fitPoints = useMemo(() => (shownRoute.length ? [...shownRoute, ...pins] : pins), [shownRoute, pins]);
  const straight = useMemo(() => (pickup && dropoff ? [pickup, dropoff] : []), [pickup, dropoff]);
  const pad: Padding = { top: 48, right: 48, bottom: 48, left: 48, ...padding };

  const defaultCenter: LatLng = pickup ?? dropoff ?? driver ?? { lat: -1.286389, lng: 36.817223 };
  const frame = bare ? '' : 'rounded overflow-hidden border border-slate-200 dark:border-slate-800';

  if (!apiKey) {
    return (
      <div className={`w-full ${heightClass} ${bare ? '' : 'rounded'} bg-slate-100 dark:bg-slate-900 flex items-center justify-center p-6 text-center text-sm text-slate-500`}>
        Google Maps API key not configured.
      </div>
    );
  }

  return (
    <div className={`w-full ${heightClass} ${frame}`}>
      <APIProvider apiKey={apiKey}>
        <Map
          key={isDark ? 'dark' : 'light'}
          defaultCenter={defaultCenter}
          defaultZoom={12}
          styles={isDark ? MAP_DARK_STYLE : MAP_LIGHT_STYLE}
          disableDefaultUI={bare}
          gestureHandling={bare ? 'greedy' : 'cooperative'}
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={!bare}
          className="w-full h-full"
        >
          <FitToPoints points={fitPoints} padding={pad} recenterKey={recenterKey} />
          {shownRoute.length >= 2 ? (
            <RouteLine points={shownRoute} dashed={false} isDark={isDark} />
          ) : (
            straight.length === 2 && <RouteLine points={straight} dashed isDark={isDark} />
          )}
          {pickup && <Marker position={pickup} title="Pickup" label="P" />}
          {dropoff && <Marker position={dropoff} title="Dropoff" label="D" />}
          {driver && <Marker position={driver} title="Driver" label="🚚" />}
        </Map>
      </APIProvider>
    </div>
  );
};
