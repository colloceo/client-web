import { useCallback, useMemo } from 'react';
import { portalRequest, coreIntRequest, isAuthError } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function usePortal() {
  const { token, logout } = useAuth();

  const handle = useCallback(
    async <T = any>(promise: Promise<T>): Promise<T> => {
      try {
        return await promise;
      } catch (err) {
        if (isAuthError(err)) {
          logout();
        }
        throw err;
      }
    },
    [logout]
  );

  const get = useCallback(
    (endpoint: string) => handle(portalRequest(endpoint, { method: 'GET', token })),
    [handle, token]
  );

  const post = useCallback(
    (endpoint: string, body?: any) => handle(portalRequest(endpoint, { method: 'POST', body, token })),
    [handle, token]
  );

  const patch = useCallback(
    (endpoint: string, body?: any) => handle(portalRequest(endpoint, { method: 'PATCH', body, token })),
    [handle, token]
  );

  const del = useCallback(
    (endpoint: string) => handle(portalRequest(endpoint, { method: 'DELETE', token })),
    [handle, token]
  );

  const coreRequest = useCallback(
    (endpoint: string, options: { method?: string; body?: any } = {}) =>
      handle(coreIntRequest(endpoint, { ...options, token })),
    [handle, token]
  );

  return useMemo(() => ({ get, post, patch, del, coreRequest }), [get, post, patch, del, coreRequest]);
}
