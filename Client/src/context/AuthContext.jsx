import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import * as authApi from '../api/auth';
import * as profileApi from '../api/profile';

const AuthContext = createContext(null);

const TOKEN_KEY = 'accessToken';
export function AuthProvider({ children }) {
  const [accessToken, setAccessToken] = useState(
    () => localStorage.getItem(TOKEN_KEY) || null
  );
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  const saveToken = useCallback((token) => {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      setAccessToken(token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      setAccessToken(null);
    }
  }, []);

  const login = useCallback(
    async (credentials) => {
      const data = await authApi.login(credentials);
      saveToken(data.accessToken);
      setUser(data.user);
      return data;
    },
    [saveToken]
  );

  const register = useCallback(
    async (payload) => {
      const data = await authApi.register(payload);
      saveToken(data.accessToken);
      setUser(data.user);
      return data;
    },
    [saveToken]
  );

  const clearSession = useCallback(() => {
    saveToken(null);
    setUser(null);
  }, [saveToken]);

  const fetchMe = useCallback(
    async (token) => {
      const authToken = token ?? localStorage.getItem(TOKEN_KEY);
      if (!authToken) return null;
      const data = await authApi.getMe(authToken);
      setUser(data.user);
      return data.user;
    },
    []
  );

  const updateProfile = useCallback(async (payload) => {
    const data = await profileApi.updateProfile(payload);
    const updatedUser = data.user || data.data;
    if (updatedUser) setUser(updatedUser);
    return updatedUser;
  }, []);

  const refreshAccessToken = useCallback(async () => {
    const data = await authApi.refreshToken();
    saveToken(data.accessToken);
    return data.accessToken;
  }, [saveToken]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* clear local state even if server logout fails */
    }
    saveToken(null);
    setUser(null);
  }, [saveToken]);

  const logoutAll = useCallback(async () => {
    try {
      await authApi.logoutAll();
    } catch {
      /* clear local state even if server logout fails */
    }
    saveToken(null);
    setUser(null);
  }, [saveToken]);

  const value = useMemo(
    () => ({
      accessToken,
      user,
      loading,
      setLoading,
      login,
      register,
      fetchMe,
      updateProfile,
      refreshAccessToken,
      clearSession,
      logout,
      logoutAll,
      isAuthenticated: Boolean(accessToken),
    }),
    [
      accessToken,
      user,
      loading,
      login,
      register,
      fetchMe,
      updateProfile,
      refreshAccessToken,
      clearSession,
      logout,
      logoutAll,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
