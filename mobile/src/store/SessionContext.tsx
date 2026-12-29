import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { loginRequest, AccountUser } from '../api/account';
import { useContent } from './useContent';

interface SessionValue {
  token: string | null;
  user: AccountUser | null;
  login: (clientId: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  setUser: (user: AccountUser | null) => void;
}

const SessionContext = createContext<SessionValue>({
  token: null,
  user: null,
  login: async () => ({ ok: false, error: 'Session not ready' }),
  logout: () => {},
  setUser: () => {},
});

export const SessionProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AccountUser | null>(null);

  const login = useCallback(async (clientId: string, password: string) => {
    const res = await loginRequest(clientId.trim(), password);
    if (!res.ok) return { ok: false, error: res.error };
    setToken(res.data.token);
    setUser(res.data.user);
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo<SessionValue>(
    () => ({ token, user, login, logout, setUser }),
    [token, user, login, logout],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
};

export function useSession() {
  return useContext(SessionContext);
}

/**
 * Server-backed user data hook: runs `load(token)` when a session token exists
 * and returns the same `{ data, loading, error }` shape as `useContent`.
 */
export function useAccountData<T>(
  load: (token: string) => Promise<T | null>,
  deps: any[] = [],
): { data: T | null; loading: boolean; error: string | null; reload: () => void } {
  const { token } = useSession();
  return useContent(() => (token ? load(token) : Promise.resolve(null)), [token, ...deps]);
}
