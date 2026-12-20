import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { fetchMe, login as loginRequest } from '../api/auth.js';
import { getToken, setToken, subscribeToToken } from '../api/session.js';

export const AuthContext = createContext(null);

const ME_KEY = ['me'];

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const token = useSyncExternalStore(subscribeToToken, getToken);
  const { data, error, refetch } = useQuery({
    queryKey: ME_KEY,
    queryFn: fetchMe,
    enabled: Boolean(token),
    staleTime: 60_000,
  });

  // Nothing cached for one user may be shown to the next.
  useEffect(() => {
    if (!token) queryClient.clear();
  }, [token, queryClient]);

  const login = useCallback(
    async (credentials) => {
      const session = await loginRequest(credentials);
      queryClient.setQueryData(ME_KEY, session.user);
      setToken(session.token);
    },
    [queryClient],
  );

  const logout = useCallback(() => setToken(null), []);
  const setUser = useCallback((user) => queryClient.setQueryData(ME_KEY, user), [queryClient]);

  const value = useMemo(
    () => ({
      user: token ? (data ?? null) : null,
      isLoading: Boolean(token) && !data && !error,
      error: token && !data ? error : null,
      retry: refetch,
      login,
      logout,
      setUser,
    }),
    [token, data, error, refetch, login, logout, setUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
