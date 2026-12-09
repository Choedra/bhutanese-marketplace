"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/src/features/auth/store/authStore";

/** Who is signed in. `ready` is false until the saved session has loaded from storage. */
export function useSession() {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const ready = useAuthStore((state) => state.hydrated);
  const clearSession = useAuthStore((state) => state.clearSession);
  const queryClient = useQueryClient();

  const name = user ? [user.firstName, user.lastName].filter(Boolean).join(" ") : "";

  function logout() {
    clearSession();
    queryClient.clear();
    // A full page load, not router.replace: pages that require sign-in would otherwise
    // redirect to /sign-in the moment the session clears, and win the race to home.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  }

  return { user, name, ready, signedIn: ready && isAuthenticated && Boolean(user), logout };
}

/** Only follow in-app paths after login, never full URLs, so a crafted link cannot send people away. */
export function safeNext(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\r\n]/.test(value)) return null;
  return value;
}
