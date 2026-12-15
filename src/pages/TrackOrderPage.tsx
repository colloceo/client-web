import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Clock, Crosshair, MapPin, Phone, Truck } from 'lucide-react';
import useOrders from '../hooks/use-orders';
import { useSocketCluster } from '../contexts/SocketClusterContext';
import type { GeoPoint, PortalOrder } from '../types/portal';
import { OrderMap, validPoint } from '../components/maps/OrderMap';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { stageLabel, statusLabel } from '../utils/orderStatus';
import { formatEta } from '../utils/format';
import { resourceIdentifier } from '../utils/identifier';

function toLatLng(point?: GeoPoint | null) {
  if (!point?.coordinates || point.coordinates.length < 2) return null;
  const [lng, lat] = point.coordinates;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  return validPoint({ lat, lng });
}

function useIsDesktop() {
  const query = '(min-width: 1024px)';
  const [desktop, setDesktop] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setDesktop(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return desktop;
}

/**
 * Bottom drawer over the map (phones): the summary always shows; drag it up (or tap the
 * handle) for stops and timeline. On desktop it's a plain side panel.
 */
function useDrawer(desktop: boolean) {
  // Callback refs: the drawer only mounts after the order has loaded, so measure when it appears.
  const [sheetEl, sheetRef] = useState<HTMLDivElement | null>(null);
  const [peekEl, peekRef] = useState<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [sizes, setSizes] = useState({ sheet: 0, peek: 0 });
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ y: number; offset: number; moved: boolean } | null>(null);

  useLayoutEffect(() => {
    if (desktop || !sheetEl || !peekEl) return;
    const measure = () => setSizes({ sheet: sheetEl.offsetHeight, peek: peekEl.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(sheetEl);
    ro.observe(peekEl);
    return () => ro.disconnect();
  }, [desktop, sheetEl, peekEl]);

  const closedOffset = Math.max(0, sizes.sheet - sizes.peek);
  const offset = drag ?? (open ? 0 : closedOffset);

  const onPointerDown = (e: React.PointerEvent) => {
    if (desktop) return;
    start.current = { y: e.clientY, offset, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const dy = e.clientY - s.y;
    if (!s.moved && Math.abs(dy) > 6) {
      s.moved = true;
      // Capture only once it's a drag, so taps on the call button still reach it.
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (s.moved) setDrag(Math.min(closedOffset, Math.max(0, s.offset + dy)));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (!s.moved) {
      // A tap on the handle toggles; taps on buttons inside the summary still work.
      if ((e.target as HTMLElement).closest('[data-drawer-toggle]')) setOpen((o) => !o);
    } else {
      const moved = (drag ?? s.offset) - s.offset;
      setOpen(moved < -40 ? true : moved > 40 ? false : open);
    }
    setDrag(null);
  };

  return {
    sheetRef,
    peekRef,
    open,
    setOpen,
    peekHeight: sizes.peek,
    style: desktop ? undefined : { transform: `translateY(${offset}px)`, transition: drag === null ? 'transform 260ms cubic-bezier(.2,.8,.2,1)' : 'none' },
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}

export const TrackOrderPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { getOrder } = useOrders();
  const { subscribe } = useSocketCluster();
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const drawer = useDrawer(desktop);
  const [recenter, setRecenter] = useState(0);

  const [order, setOrder] = useState<PortalOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    getOrder(id)
      .then((res) => mounted && setOrder(res))
      .finally(() => mounted && setLoading(false));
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
  const driver = useMemo(() => toLatLng(order?.tracker_data?.driver?.location ?? order?.driver_assigned?.location), [order]);

  const back = useCallback(() => (window.history.length > 1 ? navigate(-1) : navigate(`/orders/${id}`)), [navigate, id]);

  if (loading) return <LoadingSpinner label="Loading live tracker..." />;
  if (!order) return <div className="text-sm text-slate-500">Order not found.</div>;

  const tracker = order.tracker_data;
  const pct = Math.min(100, Math.max(0, tracker?.progress?.percentage ?? 0));
  const etaSeconds = tracker?.eta?.completion_seconds ?? tracker?.eta?.active_stop_seconds;
  const trackingNo = order.tracking_number?.tracking_number || order.public_id || id;
  const statuses = order.tracking_statuses ?? [];
  const noLocation = !pickup && !dropoff && !driver;

  // Keep pins clear of the floating bar and the drawer summary on phones.
  const mapPadding = desktop ? undefined : { top: 88, bottom: drawer.peekHeight + 32, left: 40, right: 40 };

  return (
    <div className="fixed inset-0 z-40 bg-slate-100 dark:bg-[#0b101b] lg:static lg:z-auto lg:grid lg:h-[calc(100dvh-13rem)] lg:min-h-[520px] lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-5 lg:bg-transparent lg:dark:bg-transparent">
      {/* Map */}
      <div className="absolute inset-0 lg:relative lg:overflow-hidden lg:rounded lg:border lg:border-slate-200 lg:dark:border-slate-800">
        <OrderMap
          pickup={pickup}
          dropoff={dropoff}
          driver={driver}
          encodedPolyline={tracker?.route?.polyline}
          heightClass="h-full"
          bare
          padding={mapPadding}
          recenterKey={recenter}
        />
        {noLocation && (
          <div className="pointer-events-none absolute inset-x-0 top-24 flex justify-center px-6 lg:top-6">
            <p className="rounded bg-white/95 px-3 py-2 text-xs text-slate-600 shadow dark:bg-[#131b2e]/95 dark:text-slate-300">
              No map location for this order's stops yet.
            </p>
          </div>
        )}
        <button
          type="button"
          onClick={() => setRecenter((n) => n + 1)}
          aria-label="Show the whole route"
          className="absolute right-3 top-[calc(4.25rem+env(safe-area-inset-top))] rounded border border-slate-200 bg-white/95 p-2.5 text-slate-700 shadow-md dark:border-slate-700 dark:bg-[#131b2e]/95 dark:text-slate-200 lg:right-4 lg:top-4"
        >
          <Crosshair className="h-5 w-5" />
        </button>
      </div>

      {/* Floating top bar (phones) */}
      <div className="absolute inset-x-0 top-0 flex items-center gap-2 px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] lg:hidden">
        <button
          type="button"
          onClick={back}
          aria-label="Back"
          className="rounded border border-slate-200 bg-white/95 p-2.5 text-slate-700 shadow-md dark:border-slate-700 dark:bg-[#131b2e]/95 dark:text-slate-200"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1 rounded border border-slate-200 bg-white/95 px-3 py-2 shadow-md dark:border-slate-700 dark:bg-[#131b2e]/95">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Tracking</p>
          <p className="truncate text-sm font-bold text-slate-900 dark:text-white">#{trackingNo}</p>
        </div>
      </div>

      {/* Drawer (phones) / side panel (desktop) */}
      <div
        ref={drawer.sheetRef}
        style={drawer.style}
        className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-2xl border-t border-slate-200 bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.18)] dark:border-slate-800 dark:bg-[#131b2e] lg:static lg:max-h-none lg:rounded lg:border lg:shadow-sm"
      >
        <div ref={drawer.peekRef} {...drawer.handlers} className="touch-none select-none lg:touch-auto lg:select-text">
          <button
            type="button"
            data-drawer-toggle
            aria-label={drawer.open ? 'Show less' : 'Show stops and timeline'}
            aria-expanded={drawer.open}
            className="flex w-full justify-center pb-1 pt-2.5 lg:hidden"
          >
            <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
          </button>

          <div className="px-4 pb-4 pt-1 lg:p-5">
            <div className="mb-3 hidden items-center gap-2.5 lg:flex">
              <button type="button" onClick={back} aria-label="Back" className="shrink-0 rounded border border-slate-200 p-2 dark:border-slate-700">
                <ArrowLeft className="h-4 w-4" />
              </button>
              <h1 className="min-w-0 truncate text-base font-bold">Tracking #{trackingNo}</h1>
            </div>

            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Badge label={stageLabel(order, tracker)} status={order.status} />
                {tracker?.lifecycle?.message && <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{tracker.lifecycle.message}</p>}
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Arrives in</p>
                <p className="flex items-center justify-end gap-1 text-lg font-bold text-indigo-600 dark:text-indigo-400">
                  <Clock className="h-4 w-4" />
                  {formatEta(etaSeconds)}
                </p>
              </div>
            </div>

            <div className="mt-3">
              <div className="mb-1 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>Progress</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">{Math.round(pct)}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>

            {order.driver_assigned ? (
              <div className="mt-3 flex items-center gap-3 rounded border border-slate-200 p-2.5 dark:border-slate-800">
                {order.driver_assigned.photo_url ? (
                  <img src={order.driver_assigned.photo_url} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                ) : (
                  <Truck className="mx-1.5 h-5 w-5 shrink-0 text-indigo-500" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{order.driver_assigned.name || 'Your driver'}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Driver</p>
                </div>
                {order.driver_assigned.phone && (
                  <a
                    href={`tel:${order.driver_assigned.phone}`}
                    aria-label="Call driver"
                    className="rounded bg-indigo-600 p-2.5 text-white hover:bg-indigo-500"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">A driver hasn't been assigned yet.</p>
            )}
          </div>
        </div>

        {/* More: scrolls inside the drawer */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-slate-200 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 dark:border-slate-800 lg:px-5">
          <h2 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Stops</h2>
          <ol className="space-y-3 text-sm">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Pickup</p>
                <p>{order.payload?.pickup?.address || order.payload?.pickup?.name || 'Pickup'}</p>
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Drop-off</p>
                <p>{order.payload?.dropoff?.address || order.payload?.dropoff?.name || 'Drop-off'}</p>
              </div>
            </li>
          </ol>

          <h2 className="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Timeline</h2>
          {!statuses.length ? (
            <p className="text-xs text-slate-500">Waiting for status updates.</p>
          ) : (
            <ol className="space-y-3">
              {statuses.map((st, idx) => (
                <li key={st.id ?? idx} className="border-l-2 border-indigo-500/40 py-0.5 pl-3 text-xs">
                  <p className="font-medium text-slate-900 dark:text-white">{statusLabel(st.status)}</p>
                  <p className="text-slate-400">{new Date(st.created_at).toLocaleString()}</p>
                </li>
              ))}
            </ol>
          )}

          <Link
            to={`/orders/${resourceIdentifier(order) ?? id}`}
            className="mt-6 flex items-center justify-between rounded border border-slate-200 px-3.5 py-3 text-sm font-medium hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
          >
            Order details
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </Link>
        </div>
      </div>
    </div>
  );
};
