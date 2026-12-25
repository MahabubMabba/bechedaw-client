"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import LoginRequiredDialog from "@/components/login-required-dialog";

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [savedIds, setSavedIds] = useState(() => new Set());
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [loginRedirect, setLoginRedirect] = useState("/");
  const userId = user?.id || null;

  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated || !userId) {
      return undefined;
    }
    apiFetch("/api/wishlist")
      .then((data) => {
        if (!cancelled) setSavedIds(new Set((data.items || []).map((item) => item.id)));
      })
      .catch(() => {
        // A wishlist that fails to load should never block browsing.
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, userId]);

  const activeSavedIds = useMemo(
    () => (isAuthenticated && userId ? savedIds : new Set()),
    [isAuthenticated, userId, savedIds]
  );

  const toggle = useCallback(
    async (listingId) => {
      if (!isAuthenticated) {
        const currentPath =
          typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : "/";
        setLoginRedirect(currentPath);
        setLoginPromptOpen(true);
        return false;
      }
      const currentlySaved = activeSavedIds.has(listingId);
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (currentlySaved) next.delete(listingId);
        else next.add(listingId);
        return next;
      });
      try {
        if (currentlySaved) {
          await apiFetch(`/api/wishlist/${listingId}`, { method: "DELETE" });
        } else {
          await apiFetch(`/api/wishlist/${listingId}`, { method: "POST" });
        }
        toast.success(currentlySaved ? "Removed from your wishlist" : "Saved to your wishlist");
        return true;
      } catch (error) {
        setSavedIds((prev) => {
          const next = new Set(prev);
          if (currentlySaved) next.add(listingId);
          else next.delete(listingId);
          return next;
        });
        toast.error(error?.message || "Could not update your wishlist");
        return false;
      }
    },
    [isAuthenticated, activeSavedIds]
  );

  const value = useMemo(
    () => ({
      savedIds: activeSavedIds,
      toggle,
      isSaved: (id) => activeSavedIds.has(id),
    }),
    [activeSavedIds, toggle]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
      <LoginRequiredDialog
        open={loginPromptOpen}
        onOpenChange={setLoginPromptOpen}
        title="Sign in to save items"
        description="Create a free account or sign in to add listings to your personal wishlist and find them again anytime."
        redirectTo={loginRedirect}
      />
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used inside <WishlistProvider>");
  return context;
}
