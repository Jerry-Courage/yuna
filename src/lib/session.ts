import { getCookie } from "@tanstack/react-start/server";
import { getUserByToken } from "./auth";

export const SESSION_COOKIE = "examglow_session";

export function getTokenFromRequest(): string | null {
  const token = getCookie(SESSION_COOKIE);
  return token ?? null;
}

export async function getCurrentUser() {
  const token = getTokenFromRequest();
  if (!token) return null;
  return getUserByToken(token);
}

export function makeSessionCookie(token: string): string {
  const maxAge = 30 * 24 * 60 * 60;
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}
