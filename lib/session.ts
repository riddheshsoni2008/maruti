import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, createToken, verifyToken } from "./token";

export async function isUnlocked(): Promise<boolean> {
  const store = await cookies();
  // The check compares the expiry with the current time, so it must run on
  // the real request and never be part of a prerender.
  await io();
  return verifyToken(store.get(SESSION_COOKIE)?.value);
}

/** Call at the top of every data read and every Server Action. */
export async function requireSession(): Promise<void> {
  if (!(await isUnlocked())) redirect("/unlock");
}

export async function startSession(): Promise<void> {
  const { token, expires } = createToken();
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
