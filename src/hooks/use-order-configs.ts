import { useCallback } from 'react';
import usePortal from './use-portal';

export type OrderConfigOption = { id: string; uuid?: string; name: string; key?: string; [key: string]: any };

const useOrderConfigs = () => {
  const { get } = usePortal();

  const listOrderConfigs = useCallback((): Promise<OrderConfigOption[]> => get('order-configs').then((data: any) => data?.order_configs ?? []), [get]);

  return { listOrderConfigs };
};

export default useOrderConfigs;
