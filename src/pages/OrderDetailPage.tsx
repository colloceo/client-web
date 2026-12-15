import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Navigation, MessageSquare, MapPin, Upload, Trash2, XCircle, Clock } from 'lucide-react';
import useOrders from '../hooks/use-orders';
import useChat from '../hooks/use-chat';
import { useAuth } from '../contexts/AuthContext';
import type { PortalOrder } from '../types/portal';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { canChangeDelivery, stageLabel, statusLabel } from '../utils/orderStatus';

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { getOrder, cancelOrder, attachFile, deleteFile } = useOrders();
  const { getChannels, createChannel } = useChat();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [order, setOrder] = useState<PortalOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const res = await getOrder(id);
      setOrder(res);
    } finally {
      setLoading(false);
    }
  }, [id, getOrder]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    if (!id || !window.confirm('Cancel this delivery order?')) return;
    setBusy(true);
    try {
      const updated = await cancelOrder(id);
      setOrder(updated);
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !id) return;
    const formData = new FormData();
    formData.append('file', file);
    setBusy(true);
    try {
      const updated = await attachFile(id, formData);
      setOrder(updated);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!id) return;
    setBusy(true);
    try {
      const updated = await deleteFile(id, fileId);
      setOrder(updated);
    } finally {
      setBusy(false);
    }
  };

  const handleMessageDriver = async () => {
    if (!order?.driver_assigned?.user_uuid) return;
    const driverUuid = order.driver_assigned.user_uuid;
    const channels = await getChannels();
    const existing = channels.find((ch) =>
      ch.participants?.some((p) => (p.user_uuid ?? p.uuid) === driverUuid)
    );
    if (existing) {
      navigate(`/chat/${existing.uuid ?? existing.id}`);
      return;
    }
    const created = await createChannel({
      name: `${order.driver_assigned.name || 'Driver'} x ${user?.name || 'Customer'}`,
      participants: [driverUuid],
    });
    navigate(`/chat/${created.uuid ?? created.id}`);
  };

  if (loading) return <LoadingSpinner label="Loading order details..." />;
  if (!order) return <div className="text-sm text-slate-500">Order not found.</div>;

  const tracking = order.tracking_number?.tracking_number || order.public_id || id;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
          <button onClick={() => navigate(-1)} className="p-2 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-xl lg:text-2xl font-bold break-all">Order #{tracking}</h1>
              <Badge label={stageLabel(order, order.tracker_data)} status={order.status} />
            </div>
            {order.created_at && !Number.isNaN(new Date(order.created_at).getTime()) && (
              <p className="text-xs text-slate-500 mt-0.5">Created {new Date(order.created_at).toLocaleString()}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">
          <Link
            to={`/orders/${id}/track`}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded sm:rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
          >
            <Navigation className="w-4 h-4" /> Track Live
          </Link>
          {order.driver_assigned?.user_uuid && (
            <button
              onClick={handleMessageDriver}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded sm:rounded border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <MessageSquare className="w-4 h-4" /> Message Driver
            </button>
          )}
          {canChangeDelivery(order) && (
            <button
              disabled={busy}
              onClick={handleCancel}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded sm:rounded border border-rose-500/30 text-rose-500 text-sm font-medium hover:bg-rose-500/10"
            >
              <XCircle className="w-4 h-4" /> Cancel
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 sm:gap-6">
        {/* Route & Driver */}
        <div className="lg:col-span-2 sm:space-y-6">
          <Card flat className="px-4 py-4 sm:p-5 space-y-4">
            <h2 className="font-semibold text-sm sm:text-base">Route Details</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Pickup</p>
                  <p className="text-sm font-medium">{order.payload?.pickup?.name || order.payload?.pickup?.address || '—'}</p>
                  {order.payload?.pickup?.address && <p className="text-xs text-slate-500">{order.payload.pickup.address}</p>}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-indigo-500 shrink-0 mt-1" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">Dropoff</p>
                  <p className="text-sm font-medium">{order.payload?.dropoff?.name || order.payload?.dropoff?.address || '—'}</p>
                  {order.payload?.dropoff?.address && <p className="text-xs text-slate-500">{order.payload.dropoff.address}</p>}
                </div>
              </div>
            </div>
            {order.notes && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 mb-1">Delivery Notes</p>
                <p className="text-sm">{order.notes}</p>
              </div>
            )}
          </Card>

          {/* Tracking Timeline */}
          <Card flat className="px-4 py-4 sm:p-5 space-y-4">
            <h2 className="font-semibold text-sm sm:text-base">Activity Timeline</h2>
            {!order.tracking_statuses?.length ? (
              <p className="text-sm text-slate-500">No tracking updates recorded yet.</p>
            ) : (
              <div className="space-y-4">
                {order.tracking_statuses.map((st, idx) => (
                  <div key={st.id ?? idx} className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium">{statusLabel(st.status)}</p>
                      {st.details && <p className="text-xs text-slate-500">{st.details}</p>}
                      <p className="text-[11px] text-slate-400 mt-0.5">{new Date(st.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Sidebar: Driver & Attachments */}
        <div className="sm:space-y-6">
          <Card flat className="px-4 py-4 sm:p-5 space-y-3">
            <h2 className="font-semibold text-sm sm:text-base">Assigned Driver</h2>
            {order.driver_assigned ? (
              <div className="space-y-1">
                <p className="text-sm font-semibold">{order.driver_assigned.name}</p>
                {order.driver_assigned.phone && <p className="text-xs text-slate-500">{order.driver_assigned.phone}</p>}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Awaiting driver assignment</p>
            )}
          </Card>

          <Card flat className="px-4 py-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-sm sm:text-base">Files</h2>
              <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input type="file" className="hidden" onChange={handleUpload} disabled={busy} />
              </label>
            </div>
            {!order.files?.length ? (
              <p className="text-xs text-slate-500">No files attached.</p>
            ) : (
              <ul className="space-y-2">
                {order.files.map((f: any) => (
                  <li key={f.uuid ?? f.id} className="flex items-center justify-between text-xs p-2 rounded bg-slate-50 dark:bg-slate-900/60">
                    <a href={f.url} target="_blank" rel="noreferrer" className="truncate text-indigo-500 hover:underline">
                      {f.original_filename || f.name || 'Attachment'}
                    </a>
                    <button onClick={() => handleDeleteFile(f.uuid ?? f.id)} className="text-slate-400 hover:text-rose-500 ml-2">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
