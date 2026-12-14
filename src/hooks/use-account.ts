import { useCallback } from 'react';
import usePortal from './use-portal';
import { useAuth } from '../contexts/AuthContext';
import type { PortalAccount } from '../types/portal';

const useAccount = () => {
  const { get, post, del, coreRequest } = usePortal();
  const { user } = useAuth();

  const refreshAccount = useCallback((): Promise<PortalAccount> => get('account'), [get]);

  const updateProfile = useCallback(
    (data: { name?: string; email?: string; phone?: string; avatarFile?: File }) => {
      if (!user?.user_uuid) return Promise.reject(new Error('Not authenticated.'));
      const id = user.user_uuid;
      if (data.avatarFile) {
        const formData = new FormData();
        if (data.name) formData.append('name', data.name);
        if (data.email) formData.append('email', data.email);
        if (data.phone) formData.append('phone', data.phone);
        formData.append('avatar', data.avatarFile);
        return coreRequest(`users/${id}`, { method: 'PATCH', body: formData });
      }
      return coreRequest(`users/${id}`, {
        method: 'PATCH',
        body: { name: data.name, email: data.email, phone: data.phone },
      });
    },
    [coreRequest, user]
  );

  const convertToVendor = useCallback(
    (data?: { name?: string }) => post('account/convert-to-vendor', data ?? {}).then((res: any) => res?.vendor ?? res),
    [post]
  );

  const listPersonnel = useCallback((): Promise<any[]> => get('account/personnels').then((data: any) => data?.personnels ?? []), [get]);

  const listPersonnelCandidates = useCallback((): Promise<any[]> => get('account/personnel-candidates').then((data: any) => data?.contacts ?? []), [get]);

  const addPersonnel = useCallback(
    (data: { contact?: string; name?: string; email?: string; phone?: string; role: 'admin' | 'member'; create_login?: boolean }) =>
      post('account/personnels', data).then((res: any) => res?.personnel ?? res),
    [post]
  );

  const removePersonnel = useCallback((contactId: string) => del(`account/personnels/${contactId}`), [del]);

  return { refreshAccount, updateProfile, convertToVendor, listPersonnel, listPersonnelCandidates, addPersonnel, removePersonnel };
};

export default useAccount;
