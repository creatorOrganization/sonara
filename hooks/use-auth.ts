"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import * as AuthService from "@/services/auth";
import {
  ApiError,
  SESSION_EXPIRED_EVENT,
  beginLogout,
  isSessionDefinitelyDead,
} from "@/services/api-client";
import type { AuthUser } from "@/types/auth";

/**
 * Cache key for the session probe. Exported so non-redirecting consumers
 * (e.g. the live source poller) can read whether a session exists without
 * mounting the full `useAuth` hook and its side effects.
 */
export const AUTH_QUERY_KEY = ["sonara", "auth", "me"] as const;

// Several consumers mount `useAuth` at once (dashboard + shell). Debounce the
// redirect so multiple listeners firing in the same tick show one toast.
let sessionExpiredHandledAt = 0;

export function useAuth() {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { data: user, isLoading } = useQuery<AuthUser | null>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      try {
        return await AuthService.getMe();
      } catch (error) {
        // Only a definitive 401/403 means "logged out". Transient failures
        // (network blips, 5xx) rethrow so React Query retries and keeps the
        // previously-known user instead of flashing the login gate.
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          return null;
        }
        throw error;
      }
    },
    staleTime: 5 * 60_000,
    retry: 3,
    placeholderData: (previous) => previous,
  });

  // One session-expired listener shared by every mounted consumer. The api-client
  // only emits this when the refresh endpoint definitively rejects the session,
  // so it never fires on a transient network failure. The backend clears the
  // auth cookies in that same 401/403 response, so the middleware's presence
  // gate releases and /login renders (no dashboard redirect loop).
  useEffect(() => {
    const onSessionExpired = () => {
      if (pathname?.startsWith("/login") || pathname?.startsWith("/register")) return;
      if (Date.now() - sessionExpiredHandledAt < 5_000) return;
      sessionExpiredHandledAt = Date.now();
      queryClient.clear();
      toast.error("Your session expired. Please sign in again.");
      router.replace("/login");
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
  }, [pathname, queryClient, router]);

  // Fallback: the /auth/me query resolved to `null` (definitive 401/403) AND the
  // refresh endpoint has already confirmed the session is dead. Route to /login
  // instead of leaving the shell on a placeholder dashboard. Gated on
  // isSessionDefinitelyDead() so a transient network blip can never log the
  // user out. The backend cleared the auth cookies in the rejecting response,
  // so the middleware lets /login render.
  useEffect(() => {
    if (isLoading) return;
    if (user !== null) return;
    if (!isSessionDefinitelyDead()) return;
    if (pathname?.startsWith("/login") || pathname?.startsWith("/register")) return;
    if (Date.now() - sessionExpiredHandledAt < 5_000) return;
    sessionExpiredHandledAt = Date.now();
    queryClient.clear();
    router.replace("/login");
  }, [isLoading, user, pathname, queryClient, router]);

  const logout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    // Tell the API client the 401s that follow are EXPECTED, so the dashboard
    // never flashes an "access denied" gate or a spurious session-expired toast.
    beginLogout();
    try {
      // Await the server round-trip: the backend clears the httpOnly session
      // cookies in this response. Navigating before that lands lets the
      // middleware bounce /login back to /dashboard (the intermittent failure).
      await AuthService.logout();
    } catch {
      // Best-effort teardown — still drop local state and leave the app.
    } finally {
      queryClient.clear();
      // replace (not push) so the Back button can't return to the dead session.
      router.replace("/login");
    }
  };

  return { user: user ?? null, isLoading, isLoggingOut, logout };
}
