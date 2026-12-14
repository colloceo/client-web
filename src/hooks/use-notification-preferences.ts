import { useCallback } from 'react';
import usePortal from './use-portal';
import type { NotificationPreferences } from '../types/portal';

const useNotificationPreferences = () => {
  const { get, post } = usePortal();

  const getPreferences = useCallback(
    (): Promise<NotificationPreferences> => get('notification-preferences').then((data: any) => data?.preferences ?? {}),
    [get]
  );

  const savePreferences = useCallback(
    (preferences: NotificationPreferences) => post('notification-preferences', { preferences }).then((res: any) => res?.preferences ?? res),
    [post]
  );

  return { getPreferences, savePreferences };
};

export default useNotificationPreferences;
