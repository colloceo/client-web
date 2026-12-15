import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  Truck,
  CheckCircle2,
  Receipt,
  LifeBuoy,
  Plus,
  ArrowRight,
  AlertCircle,
  MapPin,
} from 'lucide-react';
import type { PendingAction } from '../types/portal';
import useDashboard, { DashboardData } from '../hooks/use-dashboard';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { orderIdentifier, stageLabel } from '../utils/orderStatus';
import { formatMoneyRaw } from '../utils/format';

/**
 * Where a pending action leads. The server sends type 'billing' (unpaid invoices) or 'support'
 * (open tickets), usually without an id, so map by type and only deep-link when there is an id.
 */
function pendingActionPath(act: PendingAction): string {
  const billing = act.type === 'billing' || act.type === 'invoice' || act.type === 'invoices';
  const base = billing ? '/account/invoices' : '/account/support';
  return act.id ? `${base}/${act.id}` : base;
}

export const DashboardPage: React.FC = () => {
  const { load } = useDashboard();
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    load()
      .then((res) => {
        if (mounted) setData(res);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [load]);

  if (loading) return <LoadingSpinner label="Loading dashboard..." />;

  const firstName = user?.name?.trim().split(/\s+/)[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const todayLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <div className="space-y-3.5 sm:space-y-6">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-slate-500 dark:text-slate-400">{todayLabel}</p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight truncate">
            {firstName ? `${greeting}, ${firstName}` : 'Dashboard'}
          </h1>
        </div>
        <Link
          to="/new-order"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="sm:hidden">New</span>
          <span className="hidden sm:inline">New Delivery</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <Card className="p-4 sm:p-5 min-h-[88px] flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Active Orders</span>
            <Truck className="w-4 h-4 text-indigo-500 shrink-0" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold">{data?.orders?.active ?? 0}</p>
        </Card>

        <Card className="p-4 sm:p-5 min-h-[88px] flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold">{data?.orders?.completed ?? 0}</p>
        </Card>

        {data?.billingAvailable ? (
          <Card className="p-4 sm:p-5 min-h-[88px] flex flex-col justify-between cursor-pointer hover:border-indigo-500/40 transition-colors" onClick={() => navigate('/account/invoices')}>
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>Unpaid Balance</span>
              <Receipt className="w-4 h-4 text-amber-500 shrink-0" />
            </div>
            <p className="mt-2 text-lg sm:text-2xl font-bold truncate">
              {formatMoneyRaw(data.invoices?.balance ?? 0, data.invoices?.currency ?? 'KES')}
            </p>
          </Card>
        ) : (
          <Card className="p-4 sm:p-5 min-h-[88px] flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>Total Orders</span>
              <Package className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <p className="mt-2 text-xl sm:text-2xl font-bold">{data?.orders?.total ?? 0}</p>
          </Card>
        )}

        <Card className="p-4 sm:p-5 min-h-[88px] flex flex-col justify-between cursor-pointer hover:border-indigo-500/40 transition-colors" onClick={() => navigate('/account/support')}>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Open Tickets</span>
            <LifeBuoy className="w-4 h-4 text-rose-500 shrink-0" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold">{data?.issues?.open ?? 0}</p>
        </Card>
      </div>

      {/* Pending Actions */}
      {data && data.pendingActions.length > 0 && (
        <Card className="p-4 lg:p-5 border-amber-500/30 bg-amber-500/5">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-semibold text-sm mb-3">
            <AlertCircle className="w-4 h-4" />
            <span>Action Required ({data.pendingActions.length})</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {data.pendingActions.map((act, i) => (
              <div
                key={act.id ?? `${act.type}-${i}`}
                onClick={() => navigate(pendingActionPath(act))}
                className="p-3 rounded bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between cursor-pointer hover:border-indigo-500/40"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{act.title}</p>
                  {(act.subtitle ?? act.description) && (
                    <p className="text-xs text-slate-500 truncate">{act.subtitle ?? act.description}</p>
                  )}
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Recent Orders */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-semibold text-base">Recent Orders</h2>
          <Link to="/orders" className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {!data?.recentOrders.length ? (
          <EmptyState
            icon={<Package className="w-6 h-6" />}
            title="No orders yet"
            description="Create your first delivery order to start tracking in real time."
            action={
              <Link to="/new-order" className="px-4 py-2 rounded bg-indigo-600 text-white text-sm font-medium">
                Create Order
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {data.recentOrders.map((order) => {
              const id = orderIdentifier(order);
              const tracking = order.tracking_number?.tracking_number || order.public_id || id;
              const pickup = order.payload?.pickup?.address || order.payload?.pickup?.name || 'Pickup';
              const dropoff = order.payload?.dropoff?.address || order.payload?.dropoff?.name || 'Dropoff';
              return (
                <div
                  key={id}
                  className="p-4 lg:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0 space-y-1 cursor-pointer" onClick={() => navigate(`/orders/${id}`)}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm break-all">#{tracking}</span>
                      <Badge label={stageLabel(order, order.tracker_data)} status={order.status} />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{pickup} → {dropoff}</span>
                    </p>
                  </div>
                  <div className="hidden sm:flex items-center gap-2 shrink-0">
                    <Link
                      to={`/orders/${id}/track`}
                      className="px-3 py-1.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-medium hover:bg-indigo-500/20"
                    >
                      Track
                    </Link>
                    <Link
                      to={`/orders/${id}`}
                      className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Details
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
