import type { User } from "./api";

const SITE_TOKEN_KEY = "site_auth_token";
const SITE_USER_KEY = "site_auth_user";

function getCookieValue(name: string) {
  const value = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${name}=`))
    ?.split("=")[1];

  return value ? decodeURIComponent(value) : "";
}

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`;
}

function clearCookie(name: string) {
  document.cookie = `${name}=; path=/; max-age=0; samesite=lax`;
}

export function getStoredSiteToken() {
  return getCookieValue(SITE_TOKEN_KEY);
}

export function getStoredSiteUser() {
  const value = getCookieValue(SITE_USER_KEY);

  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as User;
  } catch {
    clearSiteSession();
    return null;
  }
}

export function persistSiteSession(user: User, token: string) {
  setCookie(SITE_USER_KEY, JSON.stringify(user));
  setCookie(SITE_TOKEN_KEY, token);
}

export function clearSiteSession() {
  clearCookie(SITE_USER_KEY);
  clearCookie(SITE_TOKEN_KEY);
}
