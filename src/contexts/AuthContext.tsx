import React, { createContext, useContext, useReducer, useMemo, useCallback, useEffect } from 'react';
import { storage } from '../utils/storage';
import { portalRequest, isAuthError } from '../services/api';
import * as twoFa from '../services/twoFa';
import type { PortalAccount, PortalUser, AccountType } from '../types/portal';

type Session = {
  user: PortalUser | null;
  account: Record<string, any> | null;
  accounts: Record<string, any>[] | null;
  accountType: AccountType | null;
  token: string | null;
};

const EMPTY_SESSION: Session = { user: null, account: null, accounts: null, accountType: null, token: null };

type PendingTwoFa = { identity: string; token: string; clientToken: string } | null;

type AuthState = Session & {
  pendingTwoFa: PendingTwoFa;
  isAuthenticating: boolean;
  isVerifyingTwoFa: boolean;
};

type AuthAction = { type: string; [key: string]: any };

const initialReducerState: AuthState = {
  ...EMPTY_SESSION,
  pendingTwoFa: null,
  isAuthenticating: false,
  isVerifyingTwoFa: false,
};

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'LOGIN_START':
      return { ...state, isAuthenticating: true };
    case 'LOGIN_CODE_SENT':
      return {
        ...state,
        isAuthenticating: false,
        pendingTwoFa: { identity: action.identity, token: action.token, clientToken: action.clientToken },
      };
    case 'LOGIN_FAILED':
      return { ...state, isAuthenticating: false };
    case 'TWO_FA_START':
      return { ...state, isVerifyingTwoFa: true };
    case 'TWO_FA_DONE':
      return { ...state, isVerifyingTwoFa: false };
    case 'TWO_FA_CLIENT_TOKEN':
      return {
        ...state,
        pendingTwoFa: state.pendingTwoFa ? { ...state.pendingTwoFa, clientToken: action.clientToken } : null,
      };
    case 'SESSION':
      return {
        ...state,
        ...action.session,
        isAuthenticating: false,
        isVerifyingTwoFa: false,
        pendingTwoFa: null,
      };
    case 'LOGOUT':
      return { ...initialReducerState };
    default:
      return state;
  }
};

type AuthContextValue = {
  user: PortalUser | null;
  account: Record<string, any> | null;
  accounts: Record<string, any>[] | null;
  accountType: AccountType | null;
  token: string | null;
  pendingTwoFa: PendingTwoFa;
  isAuthenticating: boolean;
  isVerifyingTwoFa: boolean;
  isAuthenticated: boolean;
  isVendorAccount: boolean;
  requestLoginCode: (identity: string) => Promise<void>;
  verifyTwoFa: (code: string) => Promise<void>;
  resendTwoFa: () => Promise<void>;
  invalidateTwoFa: () => void;
  refreshSession: () => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, dispatch] = useReducer(authReducer, undefined, () => ({
    ...initialReducerState,
    ...(storage.getMap<Session>('session') ?? {}),
  }));

  const persistSession = useCallback((session: Session) => {
    storage.setMap('session', session);
  }, []);

  const refreshSession = useCallback(async () => {
    if (!state.token) return;
    try {
      const data: PortalAccount = await portalRequest('account', { method: 'GET', token: state.token });
      const nextSession: Session = {
        user: data.customer ?? null,
        account: data.account ?? null,
        accounts: data.accounts ?? null,
        accountType: data.account_type ?? null,
        token: state.token,
      };
      persistSession(nextSession);
      dispatch({ type: 'SESSION', session: nextSession });
    } catch (err) {
      if (isAuthError(err)) {
        storage.removeItem('session');
        dispatch({ type: 'LOGOUT' });
      }
    }
  }, [state.token, persistSession]);

  useEffect(() => {
    if (state.token && !state.user) {
      refreshSession();
    }
  }, [state.token, state.user, refreshSession]);

  const requestLoginCode = useCallback(async (identity: string) => {
    dispatch({ type: 'LOGIN_START' });
    try {
      const { token, clientToken } = await twoFa.requestCode(identity.trim());
      dispatch({ type: 'LOGIN_CODE_SENT', identity: identity.trim(), token, clientToken });
    } catch (err) {
      dispatch({ type: 'LOGIN_FAILED' });
      throw err;
    }
  }, []);

  const verifyTwoFa = useCallback(
    async (code: string) => {
      if (!state.pendingTwoFa) throw new Error('No active verification session.');
      dispatch({ type: 'TWO_FA_START' });
      try {
        const { authToken } = await twoFa.verifyCode(
          state.pendingTwoFa.identity,
          state.pendingTwoFa.token,
          state.pendingTwoFa.clientToken,
          code.trim()
        );
        const data: PortalAccount = await portalRequest('account', { method: 'GET', token: authToken });
        const nextSession: Session = {
          user: data.customer ?? null,
          account: data.account ?? null,
          accounts: data.accounts ?? null,
          accountType: data.account_type ?? null,
          token: authToken,
        };
        persistSession(nextSession);
        dispatch({ type: 'SESSION', session: nextSession });
      } catch (err) {
        dispatch({ type: 'TWO_FA_DONE' });
        throw err;
      }
    },
    [state.pendingTwoFa, persistSession]
  );

  const resendTwoFa = useCallback(async () => {
    if (!state.pendingTwoFa) throw new Error('No active verification session.');
    const { clientToken } = await twoFa.resendCode(state.pendingTwoFa.identity, state.pendingTwoFa.token);
    dispatch({ type: 'TWO_FA_CLIENT_TOKEN', clientToken });
  }, [state.pendingTwoFa]);

  const invalidateTwoFa = useCallback(() => {
    if (state.pendingTwoFa) {
      twoFa.invalidateSession(state.pendingTwoFa.identity, state.pendingTwoFa.token).catch(() => {});
    }
    dispatch({ type: 'LOGOUT' });
  }, [state.pendingTwoFa]);

  const logout = useCallback(() => {
    storage.removeItem('session');
    dispatch({ type: 'LOGOUT' });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: state.user,
      account: state.account,
      accounts: state.accounts,
      accountType: state.accountType,
      token: state.token,
      pendingTwoFa: state.pendingTwoFa,
      isAuthenticating: state.isAuthenticating,
      isVerifyingTwoFa: state.isVerifyingTwoFa,
      isAuthenticated: !!state.token,
      isVendorAccount: state.accountType === 'vendor',
      requestLoginCode,
      verifyTwoFa,
      resendTwoFa,
      invalidateTwoFa,
      refreshSession,
      logout,
    }),
    [state, requestLoginCode, verifyTwoFa, resendTwoFa, invalidateTwoFa, refreshSession, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
