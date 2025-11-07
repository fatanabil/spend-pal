const TOKEN_KEY = "token";
const USER_KEY = "user";
const TOKEN_COOKIE = "token";
const DEFAULT_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export type AuthUser = {
  id: number;
  name: string;
  email: string;
};

function isBrowser() {
  return typeof window !== "undefined";
}

function setCookie(value: string, maxAge = DEFAULT_MAX_AGE) {
  if (!isBrowser()) return;
  document.cookie = `${TOKEN_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

function clearCookie() {
  if (!isBrowser()) return;
  document.cookie = `${TOKEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function getToken(): string | null {
  if (!isBrowser()) return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (error) {
    console.warn("Unable to read token from localStorage", error);
    return null;
  }
}

export function setToken(token: string, options?: { maxAge?: number }) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(TOKEN_KEY, token);
    setCookie(token, options?.maxAge);
  } catch (error) {
    console.warn("Unable to persist token", error);
  }
}

export function clearToken() {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(TOKEN_KEY);
    clearCookie();
  } catch (error) {
    console.warn("Unable to clear token", error);
  }
}

export function getUser(): AuthUser | null {
  if (!isBrowser()) return null;
  try {
    const stored = localStorage.getItem(USER_KEY);
    return stored ? (JSON.parse(stored) as AuthUser) : null;
  } catch (error) {
    console.warn("Unable to read user from localStorage", error);
    return null;
  }
}

export function setUser(user: AuthUser) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (error) {
    console.warn("Unable to persist user", error);
  }
}

export function clearUser() {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(USER_KEY);
  } catch (error) {
    console.warn("Unable to clear user", error);
  }
}

export function setSession(token: string, user?: AuthUser, options?: { maxAge?: number }) {
  setToken(token, options);
  if (user) {
    setUser(user);
  }
}

export function clearSession() {
  clearToken();
  clearUser();
}

export function isAuthenticated() {
  return Boolean(getToken());
}

export function requireAuth() {
  const token = getToken();
  if (!token) {
    throw new Error("User is not authenticated");
  }
  return token;
}

