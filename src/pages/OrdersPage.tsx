import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, Package, MapPin, Navigation } from 'lucide-react';
import useOrders from '../hooks/use-orders';
import type { PortalOrder } from '../types/portal';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { isCanceledStatus, isTerminalStatus, orderIdentifier, stageLabel } from '../utils/orderStatus';

type Tab = 'active' | 'completed' | 'canceled';

export const OrdersPage: React.FC = () => {
  const { listOrders } = useOrders();
  const [tab, setTab] = useState<Tab>('active');
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState<PortalOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    listOrders({ completed: tab !== 'active', query: query.trim() || undefined })
      .then((res) => {
        if (mounted) setOrders(res);
      })
      .catch(() => {
        if (mounted) setOrders([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [tab, query, listOrders]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (tab === 'active') return !isTerminalStatus(o.status);
      if (tab === 'canceled') return isCanceledStatus(o.status);
      return isTerminalStatus(o.status) && !isCanceledStatus(o.status);
    });
  }, [orders, tab]);

  return (
    <div className="space-y-3.5 sm:space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Orders</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">Track active deliveries or past shipments.</p>
        </div>
        <Link
          to="/new-order"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-medium shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="sm:hidden">New</span>
          <span className="hidden sm:inline">New Order</span>
        </Link>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="grid grid-cols-3 sm:inline-flex p-1 rounded bg-slate-200/70 dark:bg-slate-800/80 w-full sm:w-auto">
          {(['active', 'completed', 'canceled'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 sm:py-1.5 rounded text-xs font-semibold capitalize transition-colors ${
                tab === t
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tracking # or address..."
            className="w-full pl-10 pr-4 py-2.5 sm:py-2 rounded sm:rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading orders..." />
      ) : !filtered.length ? (
        <Card>
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title={`No ${tab} orders`}
            description="Orders matching this filter will appear here."
          />
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden md:block overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Tracking</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Route</th>
                  <th className="px-5 py-3.5 font-semibold">Created</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.map((order) => {
                  const id = orderIdentifier(order);
                  const tracking = order.tracking_number?.tracking_number || order.public_id || id;
                  const pickup = order.payload?.pickup?.address || order.payload?.pickup?.name || '—';
                  const dropoff = order.payload?.dropoff?.address || order.payload?.dropoff?.name || '—';
                  return (
                    <tr
                      key={id}
                      onClick={() => navigate(`/orders/${id}`)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-4 font-semibold">#{tracking}</td>
                      <td className="px-5 py-4">
                        <Badge label={stageLabel(order, order.tracker_data)} status={order.status} />
                      </td>
                      <td className="px-5 py-4 max-w-xs truncate text-slate-600 dark:text-slate-300">
                        {pickup} → {dropoff}
                      </td>
                      <td className="px-5 py-4 text-slate-500 text-xs">
                        {new Date(order.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4 text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                        <Link
                          to={`/orders/${id}/track`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-medium hover:bg-indigo-500/20"
                        >
                          <Navigation className="w-3 h-3" /> Track
                        </Link>
                        <Link
                          to={`/orders/${id}`}
                          className="inline-flex items-center px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((order) => {
              const id = orderIdentifier(order);
              const tracking = order.tracking_number?.tracking_number || order.public_id || id;
              const pickup = order.payload?.pickup?.address || order.payload?.pickup?.name || 'Pickup';
              const dropoff = order.payload?.dropoff?.address || order.payload?.dropoff?.name || 'Dropoff';
              return (
                <Card key={id} className="p-4 space-y-3 cursor-pointer active:scale-[0.99] transition-transform" onClick={() => navigate(`/orders/${id}`)}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">#{tracking}</span>
                    <Badge label={stageLabel(order, order.tracker_data)} status={order.status} />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{pickup} → {dropoff}</span>
                  </p>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
                    <span className="text-[11px] text-slate-400">{new Date(order.created_at).toLocaleDateString()}</span>
                    <Link
                      to={`/orders/${id}/track`}
                      className="px-3 py-1.5 rounded bg-indigo-600 text-white text-xs font-medium"
                    >
                      Track Live
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
