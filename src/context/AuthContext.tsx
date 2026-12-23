import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useI18n, type Language } from "../i18n";
import { api, ApiError } from "../lib/api";
import { clearOffline } from "../lib/offline";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  language: Language;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  /** Sets a new password with the token of an emailed link, and signs in. */
  resetPassword: (token: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (changes: Partial<Pick<AuthUser, "name" | "language">>) => Promise<void>;
  /** Forgets the user and everything saved on this device. */
  forget: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const KEY = "user";

/** Who was last signed in on this device, if they did not sign out. */
export const remembered = (): AuthUser | null => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const { language, setLanguage } = useI18n();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const keep = useCallback(
    async (next: AuthUser) => {
      const before = remembered();
      if (before && before.id !== next.id) await clearOffline();
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // Then the trips cannot be opened offline, but everything else works.
      }
      setLanguage(next.language);
      setUser(next);
    },
    [setLanguage]
  );

  const forget = useCallback(async () => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      // Nothing was stored.
    }
    await clearOffline();
    setUser(null);
  }, []);

  useEffect(() => {
    api<{ user: AuthUser }>("/auth/me")
      .then(({ user }) => keep(user))
      // Without a connection the saved trips stay readable for the last person signed in here.
      .catch((err: ApiError) => (err.isOffline ? setUser(remembered()) : err.status === 401 ? setUser(null) : undefined))
      .finally(() => setLoading(false));
  }, [keep]);

  const login = async (email: string, password: string) => keep((await api<{ user: AuthUser }>("/auth/login", "POST", { email, password })).user);
  const signup = async (name: string, email: string, password: string) => keep((await api<{ user: AuthUser }>("/auth/signup", "POST", { name, email, password, language })).user);
  const resetPassword = async (token: string, password: string) => keep((await api<{ user: AuthUser }>("/auth/reset-password", "POST", { token, password })).user);
  const logout = async () => {
    await api("/auth/logout", "POST");
    await forget();
  };
  const updateUser: AuthContextValue["updateUser"] = async (changes) => keep((await api<{ user: AuthUser }>("/account", "PATCH", changes)).user);

  return <AuthContext.Provider value={{ user, loading, login, signup, resetPassword, logout, updateUser, forget }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
