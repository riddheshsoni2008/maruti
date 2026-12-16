"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { collections } from "@/lib/db";
import { endSession, startSession } from "@/lib/session";

export type UnlockState = { error?: string };

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 5;
const MAX_TOTAL = 20;

const sha = (v: string) => createHash("sha256").update(v).digest();

export async function unlock(
  _prev: UnlockState,
  formData: FormData,
): Promise<UnlockState> {
  const expected = process.env.APP_PIN;
  if (!expected || expected.length < 6) {
    throw new Error("APP_PIN is missing or too short (min 6 characters)");
  }

  const raw = formData.get("pin");
  const pin = typeof raw === "string" ? raw.slice(0, 200) : "";

  const forwarded = (await headers()).get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0].trim().slice(0, 64) || "unknown";

  // Wrong tries are counted in the database, so the limit also holds on
  // serverless hosting where memory does not survive between requests.
  const { attempts } = await collections();
  const since = new Date(Date.now() - WINDOW_MS);
  const [mine, total] = await Promise.all([
    attempts.countDocuments({ ip, at: { $gte: since } }),
    attempts.countDocuments({ at: { $gte: since } }),
  ]);
  if (mine >= MAX_PER_IP || total >= MAX_TOTAL) {
    return { error: "Too many wrong tries. Try again after 15 minutes." };
  }

  if (!timingSafeEqual(sha(pin), sha(expected))) {
    await attempts.insertOne({ ip, at: new Date() });
    return { error: "Wrong PIN" };
  }

  await startSession();
  redirect("/");
}

export async function lock(): Promise<void> {
  await endSession();
  redirect("/unlock");
}
