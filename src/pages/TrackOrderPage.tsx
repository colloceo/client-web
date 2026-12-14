import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, Truck, MapPin } from 'lucide-react';
import useOrders from '../hooks/use-orders';
import { useSocketCluster } from '../contexts/SocketClusterContext';
import type { PortalOrder, GeoPoint } from '../types/portal';
import { OrderMap } from '../components/maps/OrderMap';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { stageLabel, statusLabel } from '../utils/orderStatus';
import { formatEta } from '../utils/format';

function toLatLng(point?: GeoPoint | null) {
  if (!point?.coordinates || point.coordinates.length < 2) return null;
  const [lng, lat] = point.coordinates;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  return { lat, lng };
}

export const TrackOrderPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { getOrder } = useOrders();
  const { subscribe } = useSocketCluster();
  const navigate = useNavigate();

  const [order, setOrder] = useState<PortalOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    getOrder(id)
      .then((res) => {
        if (mounted) setOrder(res);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id, getOrder]);

  useEffect(() => {
    const channelId = order?.uuid ?? id;
    if (!channelId) return;
    return subscribe(`order.${channelId}`, () => {
      getOrder(channelId).then(setOrder).catch(() => {});
    });
  }, [order?.uuid, id, subscribe, getOrder]);

  const pickup = useMemo(() => toLatLng(order?.payload?.pickup?.location), [order]);
  const dropoff = useMemo(() => toLatLng(order?.payload?.dropoff?.location), [order]);
  const driver = useMemo(
    () => toLatLng(order?.tracker_data?.driver?.location ?? order?.driver_assigned?.location),
    [order]
  );

  if (loading) return <LoadingSpinner label="Loading live tracker..." />;
  if (!order) return <div className="text-sm text-slate-500">Order not found.</div>;

  const tracker = order.tracker_data;
  const pct = Math.min(100, Math.max(0, tracker?.progress?.percentage ?? 0));
  const etaSeconds = tracker?.eta?.completion_seconds ?? tracker?.eta?.active_stop_seconds;

  return (
    <div className="space-y-4">
      <div className="flex items-start sm:items-center gap-2.5 sm:gap-3">
        <button onClick={() => navigate(-1)} className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base sm:text-xl font-bold break-all">
              Tracking #{order.tracking_number?.tracking_number || order.public_id || id}
            </h1>
            <Badge label={stageLabel(order, tracker)} status={order.status} />
          </div>
          {tracker?.lifecycle?.message && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{tracker.lifecycle.message}</p>
          )}
        </div>
      </div>

      {/* Responsive Split: Map + Live Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 lg:h-[calc(100vh-11rem)]">
        <div className="lg:col-span-2 h-64 sm:h-80 lg:h-full">
          <OrderMap
            pickup={pickup}
            dropoff={dropoff}
            driver={driver}
            encodedPolyline={tracker?.route?.polyline}
            heightClass="h-full"
          />
        </div>

        <div className="space-y-3.5 sm:space-y-4 overflow-y-auto pr-0.5">
          <Card className="p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Estimated Arrival</span>
              <span className="text-sm font-bold text-indigo-500 flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {formatEta(etaSeconds)}
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-500">Progress</span>
                <span className="font-semibold">{Math.round(pct)}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>

            {order.driver_assigned && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
                <Truck className="w-4 h-4 text-indigo-500 shrink-0" />
                <div>
                  <p className="text-sm font-semibold">{order.driver_assigned.name}</p>
                  <p className="text-xs text-slate-500">{order.driver_assigned.phone || 'Assigned driver'}</p>
                </div>
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="font-semibold text-sm">Stops</h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                <span>{order.payload?.pickup?.address || order.payload?.pickup?.name || 'Pickup'}</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-indigo-500 mt-0.5 shrink-0" />
                <span>{order.payload?.dropoff?.address || order.payload?.dropoff?.name || 'Dropoff'}</span>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="font-semibold text-sm">Timeline</h2>
            {!order.tracking_statuses?.length ? (
              <p className="text-xs text-slate-500">Waiting for status updates.</p>
            ) : (
              <div className="space-y-3">
                {order.tracking_statuses.map((st, idx) => (
                  <div key={st.id ?? idx} className="text-xs border-l-2 border-indigo-500/40 pl-3 py-0.5">
                    <p className="font-medium">{statusLabel(st.status)}</p>
                    <p className="text-slate-400">{new Date(st.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
