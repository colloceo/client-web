import { useCallback } from 'react';
import usePortal from './use-portal';
import type { OrdersSummary, InvoicesSummary, IssuesSummary, PendingAction, PortalOrder } from '../types/portal';

export type DashboardData = {
  orders: OrdersSummary | null;
  invoices: InvoicesSummary | null;
  billingAvailable: boolean;
  issues: IssuesSummary | null;
  pendingActions: PendingAction[];
  recentOrders: PortalOrder[];
};

const useDashboard = () => {
  const { get } = usePortal();

  const load = useCallback(async (): Promise<DashboardData> => {
    const [orders, invoices, issues, pendingActions, recentOrders] = await Promise.all([
      get('orders/summary').catch(() => null),
      get('invoices/summary').catch(() => null),
      get('issues/summary').catch(() => null),
      get('pending-actions')
        .then((data: any) => data?.actions ?? [])
        .catch(() => []),
      get('orders?limit=6')
        .then((data: any) => data?.orders ?? [])
        .catch(() => []),
    ]);

    return {
      orders,
      invoices: invoices?.available === false ? null : invoices,
      billingAvailable: invoices?.available !== false && !!invoices,
      issues,
      pendingActions: Array.isArray(pendingActions) ? pendingActions : [],
      recentOrders,
    };
  }, [get]);

  return { load };
};

export default useDashboard;
