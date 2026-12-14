import { useCallback } from 'react';
import usePortal from './use-portal';
import type { PortalPlace } from '../types/portal';

const useAddressBook = () => {
  const { get, post, patch, del } = usePortal();

  const getAddressBook = useCallback((): Promise<{ places: PortalPlace[]; contacts: any[] }> => get('address-book'), [get]);

  const createPlace = useCallback((data: Partial<PortalPlace>): Promise<PortalPlace> => post('places', data).then((res: any) => res?.place ?? res), [post]);

  const updatePlace = useCallback(
    (id: string, data: Partial<PortalPlace>): Promise<PortalPlace> => patch(`places/${id}`, data).then((res: any) => res?.place ?? res),
    [patch]
  );

  const deletePlace = useCallback((id: string) => del(`places/${id}`), [del]);

  const searchPlaces = useCallback(
    (query: string): Promise<PortalPlace[]> => get(`places/search?query=${encodeURIComponent(query)}`).then((data: any) => data?.places ?? []),
    [get]
  );

  const lookupPlace = useCallback(
    (query: string): Promise<PortalPlace[]> =>
      get(`places/lookup?query=${encodeURIComponent(query)}`).then((data: any) => (Array.isArray(data) ? data : data?.data ?? [])),
    [get]
  );

  return { getAddressBook, createPlace, updatePlace, deletePlace, searchPlaces, lookupPlace };
};

export default useAddressBook;
