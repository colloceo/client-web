import { useCallback, useMemo } from 'react';
import usePortal from './use-portal';
import type { PortalOrder, OrdersSummary } from '../types/portal';

const useOrders = () => {
  const { get, post, del } = usePortal();

  const listOrders = useCallback(
    (params?: { completed?: boolean; query?: string; limit?: number }): Promise<PortalOrder[]> => {
      const parts: string[] = [];
      if (params?.completed !== undefined) parts.push(`completed=${encodeURIComponent(String(params.completed))}`);
      if (params?.query) parts.push(`query=${encodeURIComponent(params.query)}`);
      if (params?.limit !== undefined) parts.push(`limit=${encodeURIComponent(String(params.limit))}`);
      const qs = parts.join('&');
      return get(`orders${qs ? `?${qs}` : ''}`).then((data: any) => data?.orders ?? []);
    },
    [get]
  );

  const getOrder = useCallback((id: string): Promise<PortalOrder> => get(`orders/${id}`).then((data: any) => data?.order ?? data), [get]);

  const createOrder = useCallback((data: Record<string, any>): Promise<PortalOrder> => post('orders', data).then((res: any) => res?.order ?? res), [post]);

  const getSummary = useCallback((): Promise<OrdersSummary> => get('orders/summary'), [get]);

  const cancelOrder = useCallback((id: string): Promise<PortalOrder> => post(`orders/${id}/cancel`).then((res: any) => res?.order ?? res), [post]);

  const rescheduleOrder = useCallback(
    (id: string, scheduledAt: string): Promise<PortalOrder> => post(`orders/${id}/reschedule`, { scheduled_at: scheduledAt }).then((res: any) => res?.order ?? res),
    [post]
  );

  const attachFile = useCallback((id: string, formData: FormData): Promise<PortalOrder> => post(`orders/${id}/files`, formData).then((res: any) => res?.order ?? res), [post]);

  const deleteFile = useCallback((id: string, fileId: string): Promise<PortalOrder> => del(`orders/${id}/files/${fileId}`).then((res: any) => res?.order ?? res), [del]);

  return useMemo(
    () => ({ listOrders, getOrder, createOrder, getSummary, cancelOrder, rescheduleOrder, attachFile, deleteFile }),
    [listOrders, getOrder, createOrder, getSummary, cancelOrder, rescheduleOrder, attachFile, deleteFile]
  );
};

export default useOrders;
