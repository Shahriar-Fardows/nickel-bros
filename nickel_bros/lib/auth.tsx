"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api, setAccessToken } from "@/lib/api";

export type Role = "super_admin" | "admin" | "editor";

export interface SessionUser {
  _id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  phone?: string;
  isActive: boolean;
}

interface AuthContextValue {
  user: SessionUser | null;
  /** True until the initial refresh has settled — guards flash-of-login. */
  loading: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount, try to mint an access token from the refresh cookie so a page
  // reload does not log the admin out.
  useEffect(() => {
    let cancelled = false;

    const restore = async () => {
      try {
        const token = await api.refresh();
        if (cancelled) return;
        if (token) {
          const me = await api.get<SessionUser>("/auth/me");
          if (!cancelled) setUser(me);
        }
      } catch {
        /* no valid session — stay logged out */
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.post<{ user: SessionUser; accessToken: string }>(
      "/auth/login",
      { email, password }
    );
    setAccessToken(result.accessToken);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* clearing the client session matters more than the round trip */
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await api.get<SessionUser>("/auth/me");
    setUser(me);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}

/** Roles that may write. Editors can create and edit, admins can delete. */
export const canDelete = (role?: Role) =>
  role === "admin" || role === "super_admin";
