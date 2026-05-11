import { User } from "@/lib/api";

const TOKEN_KEY = "auth_token";
const USER_KEY = "auth_user";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

function getCookieValue(name: string) {
  if (typeof document === "undefined") {
    return "";
  }

  const value = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${name}=`))
    ?.split("=")[1];

  return value ? decodeURIComponent(value) : "";
}

function setCookie(name: string, value: string) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${COOKIE_MAX_AGE}; samesite=lax`;
}

function clearCookie(name: string) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${name}=; path=/; max-age=0; samesite=lax`;
}

export function getStoredToken() {
  if (typeof window === "undefined") {
    return "";
  }

  return getCookieValue(TOKEN_KEY);
}

export function getStoredUser() {
  if (typeof window === "undefined") {
    return null;
  }

  const value = getCookieValue(USER_KEY);

  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as User;
  } catch {
    clearSession();
    return null;
  }
}

export function persistSession(user: User, token: string) {
  setCookie(USER_KEY, JSON.stringify(user));
  setCookie(TOKEN_KEY, token);
}

export function clearSession() {
  clearCookie(USER_KEY);
  clearCookie(TOKEN_KEY);
}
