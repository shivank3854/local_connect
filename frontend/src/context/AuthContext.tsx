import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, TOKEN_STORAGE_KEY } from '../services/api';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: 'customer' | 'provider' | 'admin';
  profileImage?: string;
  isEmailVerified: boolean;
  preferredLanguage?: 'en' | 'hi';
}

export interface ProviderSummary {
  _id: string;
  profession: string;
  categorySlug: string;
  verificationStatus: 'pending' | 'approved' | 'rejected' | 'suspended';
  rejectionReason?: string;
  city: string;
  isAvailable: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  provider: ProviderSummary | null;
  token: string | null;
  isLoading: boolean;
  setSession: (token: string, user: AuthUser, provider?: ProviderSummary | null) => void;
  refreshMe: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [provider, setProvider] = useState<ProviderSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const setSession = useCallback(
    (newToken: string, newUser: AuthUser, newProvider: ProviderSummary | null = null) => {
      localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
      setToken(newToken);
      setUser(newUser);
      setProvider(newProvider);
    },
    []
  );

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setProvider(null);
  }, []);

  const refreshMe = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      setIsLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setProvider(data.provider || null);
    } catch {
      clearSession();
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        provider,
        token,
        isLoading,
        setSession,
        refreshMe,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
