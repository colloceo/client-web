import React, { useEffect, useMemo } from 'react';
import { APIProvider, Map, Marker, useMap } from '@vis.gl/react-google-maps';
import { config } from '../../utils/config';
import { useAppearance } from '../../contexts/AppearanceContext';
import { MAP_DARK_STYLE, MAP_LIGHT_STYLE } from '../../theme/mapStyle';
import { decodePolyline } from '../../utils/polyline';

type LatLng = { lat: number; lng: number };

type OrderMapProps = {
  pickup?: LatLng | null;
  dropoff?: LatLng | null;
  driver?: LatLng | null;
  encodedPolyline?: string | null;
  heightClass?: string;
};

function RouteOverlay({ points, isDark }: { points: LatLng[]; isDark: boolean }) {
  const map = useMap();

  useEffect(() => {
    if (!map || points.length < 2 || typeof google === 'undefined') return;

    const casing = new google.maps.Polyline({
      path: points,
      geodesic: true,
      strokeColor: isDark ? '#0B1322' : '#FFFFFF',
      strokeOpacity: 0.9,
      strokeWeight: 7,
      map,
    });

    const line = new google.maps.Polyline({
      path: points,
      geodesic: true,
      strokeColor: isDark ? '#3FD0E6' : '#0E7C90',
      strokeOpacity: 1,
      strokeWeight: 4,
      map,
    });

    const bounds = new google.maps.LatLngBounds();
    points.forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, 48);

    return () => {
      casing.setMap(null);
      line.setMap(null);
    };
  }, [map, points, isDark]);

  return null;
}

export const OrderMap: React.FC<OrderMapProps> = ({
  pickup,
  dropoff,
  driver,
  encodedPolyline,
  heightClass = 'h-72 lg:h-full min-h-[320px]',
}) => {
  const { isDark } = useAppearance();
  const apiKey = config('GOOGLE_MAPS_API_KEY', '') as string;

  const polylinePoints = useMemo(() => {
    if (!encodedPolyline) return [];
    try {
      return decodePolyline(encodedPolyline);
    } catch {
      return [];
    }
  }, [encodedPolyline]);

  const allPoints = useMemo(() => {
    const pts: LatLng[] = [...polylinePoints];
    if (pickup) pts.push(pickup);
    if (dropoff) pts.push(dropoff);
    if (driver) pts.push(driver);
    return pts;
  }, [polylinePoints, pickup, dropoff, driver]);

  const defaultCenter: LatLng = pickup ?? dropoff ?? driver ?? { lat: -1.286389, lng: 36.817223 };

  if (!apiKey) {
    return (
      <div className={`w-full ${heightClass} rounded-2xl bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-sm text-slate-500`}>
        Google Maps API key not configured.
      </div>
    );
  }

  return (
    <div className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800`}>
      <APIProvider apiKey={apiKey}>
        <Map
          key={isDark ? 'dark' : 'light'}
          defaultCenter={defaultCenter}
          defaultZoom={12}
          styles={isDark ? MAP_DARK_STYLE : MAP_LIGHT_STYLE}
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={true}
          className="w-full h-full"
        >
          {allPoints.length >= 2 && <RouteOverlay points={allPoints} isDark={isDark} />}
          {pickup && <Marker position={pickup} title="Pickup" label="P" />}
          {dropoff && <Marker position={dropoff} title="Dropoff" label="D" />}
          {driver && <Marker position={driver} title="Driver" label="🚚" />}
        </Map>
      </APIProvider>
    </div>
  );
};
