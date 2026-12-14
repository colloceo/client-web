import { useCallback } from 'react';
import usePortal from './use-portal';
import type { PortalDocument } from '../types/portal';

const useDocuments = () => {
  const { get } = usePortal();

  const listDocuments = useCallback((): Promise<PortalDocument[]> => get('documents').then((data: any) => data?.documents ?? []), [get]);

  return { listDocuments };
};

export default useDocuments;
