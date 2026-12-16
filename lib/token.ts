import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "mj_session";
export const SESSION_DAYS = 30;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("SESSION_SECRET is missing or too short (min 32 chars)");
  }
  return s;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

/** Token = "<expiry ms>.<signature>". Nothing secret is stored in it. */
export function createToken(): { token: string; expires: Date } {
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const exp = String(expires.getTime());
  return { token: `${exp}.${sign(`v1.${exp}`)}`, expires };
}

export function verifyToken(token: string | undefined): boolean {
  if (!token || token.length > 200) return false;
  const dot = token.indexOf(".");
  if (dot < 1) return false;
  const exp = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!/^\d{10,16}$/.test(exp)) return false;
  if (Number(exp) < Date.now()) return false;
  const expected = Buffer.from(sign(`v1.${exp}`));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
