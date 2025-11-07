"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import {
  AuthUser,
  clearSession,
  getToken,
  getUser,
} from "@/lib/auth";

type UseAuthOptions = {
  redirectTo?: string;
  redirectIfAuthenticated?: boolean;
  redirectIfUnauthenticated?: boolean;
};

type UseAuthResult = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  refresh: () => void;
  logout: () => void;
};

const DEFAULT_PROTECTED_REDIRECT = "/login";
const DEFAULT_AUTH_REDIRECT = "/dashboard";

export function useAuth(options: UseAuthOptions = {}): UseAuthResult {
  const {
    redirectTo,
    redirectIfAuthenticated = false,
    redirectIfUnauthenticated = true,
  } = options;

  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [token, setTokenState] = useState<string | null>(null);

  const handleRedirect = useCallback(
    (target: string) => {
      if (pathname !== target) {
        router.replace(target);
      }
    },
    [pathname, router]
  );

  const hydrateSession = useCallback(() => {
    const storedToken = getToken();
    const storedUser = getUser();
    setTokenState(storedToken);
    setUser(storedUser);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    hydrateSession();
    handleRedirect(DEFAULT_PROTECTED_REDIRECT);
  }, [handleRedirect, hydrateSession]);

  useEffect(() => {
    const storedToken = getToken();
    hydrateSession();
    setLoading(false);

    if (redirectIfUnauthenticated && !storedToken) {
      handleRedirect(redirectTo ?? DEFAULT_PROTECTED_REDIRECT);
    }

    if (redirectIfAuthenticated && storedToken) {
      handleRedirect(redirectTo ?? DEFAULT_AUTH_REDIRECT);
    }
  }, [
    handleRedirect,
    hydrateSession,
    redirectIfAuthenticated,
    redirectIfUnauthenticated,
    redirectTo,
  ]);

  useEffect(() => {
    const onStorageChange = (event: StorageEvent) => {
      if (event.key === "token" || event.key === "user") {
        hydrateSession();
      }
    };

    window.addEventListener("storage", onStorageChange);
    return () => window.removeEventListener("storage", onStorageChange);
  }, [hydrateSession]);

  const refresh = useCallback(() => {
    hydrateSession();
  }, [hydrateSession]);

  const isAuthenticated = useMemo(() => Boolean(token), [token]);

  return {
    user,
    isAuthenticated,
    loading,
    refresh,
    logout,
  };
}

