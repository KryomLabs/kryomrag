import type { AuthUser } from "./types";

// MVP storage only. Production should move the JWT to an httpOnly, Secure,
// SameSite cookie so it is not exposed to XSS in localStorage.
const TOKEN_KEY = "kryomind:auth-token";
const USER_KEY = "kryomind:auth-user";

export const AUTH_EXPIRED_EVENT = "kryomind:auth-expired";

function storage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  return storage()?.getItem(TOKEN_KEY) ?? null;
}

export function setToken(token: string): void {
  storage()?.setItem(TOKEN_KEY, token);
}

export function getStoredUser(): AuthUser | null {
  const raw = storage()?.getItem(USER_KEY);

  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (
      parsed &&
      typeof parsed === "object" &&
      "id" in parsed &&
      "email" in parsed &&
      "name" in parsed &&
      "role" in parsed
    ) {
      return parsed as AuthUser;
    }
  } catch {
    return null;
  }

  return null;
}

export function setStoredUser(user: AuthUser): void {
  storage()?.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth(): void {
  const store = storage();
  store?.removeItem(TOKEN_KEY);
  store?.removeItem(USER_KEY);
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}

export function userInitials(user: AuthUser | null): string {
  if (!user) {
    return "KR";
  }

  const parts = user.name.trim().split(/\s+/).filter(Boolean);

  if (!parts.length) {
    return user.email.slice(0, 2).toUpperCase();
  }

  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}
