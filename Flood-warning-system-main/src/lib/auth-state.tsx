import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
  AuthApiError,
  fetchCsrfToken,
  fetchCurrentUser,
  submitCredentials,
  submitLogout,
  type AuthUser,
} from "@/lib/auth-api";

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  error: "network" | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"network" | null>(null);
  const [csrfToken, setCsrfToken] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = await fetchCsrfToken();
        if (active) setCsrfToken(token);
        try {
          const currentUser = await fetchCurrentUser();
          if (active) setUser(currentUser);
        } catch (requestError) {
          if (!(requestError instanceof AuthApiError && requestError.status === 401)) throw requestError;
        }
      } catch {
        if (active) setError("network");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const ensureCsrfToken = useCallback(async () => {
    if (csrfToken) return csrfToken;
    const token = await fetchCsrfToken();
    setCsrfToken(token);
    return token;
  }, [csrfToken]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      error,
      login: async (email, password) => {
        setError(null);
        const result = await submitCredentials("login", email, password, await ensureCsrfToken());
        setUser(result);
      },
      register: async (email, password) => {
        setError(null);
        const result = await submitCredentials("register", email, password, await ensureCsrfToken());
        setUser(result);
      },
      logout: async () => {
        await submitLogout(await ensureCsrfToken());
        setUser(null);
        setCsrfToken(await fetchCsrfToken());
      },
    }),
    [user, loading, error, ensureCsrfToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
