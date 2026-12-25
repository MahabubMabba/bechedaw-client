"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { apiFetch, clearTokenCache } from "@/lib/api";

const AuthContext = createContext(null);

/**
 * Shares the Better Auth session across the app and refreshes the user record
 * from the Express API so role / sellerStatus always reflect the database.
 */
export function AuthProvider({ children }) {
  const { data, isPending } = authClient.useSession();
  const sessionUser = data?.user || null;
  const sessionUserId = sessionUser?.id || null;
  const [freshUser, setFreshUser] = useState(null);

  const loadFreshUser = useCallback(async () => {
    if (!sessionUserId) {
      setFreshUser(null);
      return null;
    }
    try {
      const result = await apiFetch("/api/users/me");
      setFreshUser(result.user);
      return result.user;
    } catch {
      return null;
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (sessionUserId) {
      loadFreshUser();
    } else {
      setFreshUser(null);
    }
  }, [sessionUserId, loadFreshUser]);

  useEffect(() => {
    const handleRefresh = () => loadFreshUser();
    window.addEventListener("bechedaw:refresh-user", handleRefresh);
    return () => window.removeEventListener("bechedaw:refresh-user", handleRefresh);
  }, [loadFreshUser]);

  const user = useMemo(() => {
    if (!sessionUser) return null;
    if (freshUser && freshUser.id === sessionUser.id) return { ...sessionUser, ...freshUser };
    return sessionUser;
  }, [sessionUser, freshUser]);

  const refreshUser = useCallback(async () => {
    await loadFreshUser();
    try {
      await authClient.getSession();
    } catch {
      // ignore — the session hook will catch up on its own
    }
  }, [loadFreshUser]);

  const signOut = useCallback(async () => {
    clearTokenCache();
    setFreshUser(null);
    try {
      await authClient.signOut();
    } finally {
      clearTokenCache();
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      sessionUser,
      isPending,
      isAuthenticated: Boolean(sessionUser),
      isFresh: Boolean(freshUser && sessionUser && freshUser.id === sessionUser.id),
      refreshUser,
      signOut,
    }),
    [user, sessionUser, isPending, freshUser, refreshUser, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
