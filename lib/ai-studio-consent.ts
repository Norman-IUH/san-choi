import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { LlmLabel } from "./ai-provider";

const cookieName = "sanchoi-ai-setup";
const setupVersion = 1;

function receipt(userId: string, provider: LlmLabel) {
  const secret = process.env.SUPABASE_SECRET_KEY;
  return secret ? createHmac("sha256", secret).update(JSON.stringify(["ai-setup", setupVersion, userId, provider])).digest("hex") : null;
}

export async function hasStudioConsent(userId: string, provider: LlmLabel) {
  const expected = receipt(userId, provider);
  const value = (await cookies()).get(cookieName)?.value;
  return Boolean(expected && value && /^[0-9a-f]{64}$/.test(value) &&
    timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(value, "hex")));
}

export async function rememberStudioConsent(userId: string, provider: LlmLabel) {
  const value = receipt(userId, provider);
  if (!value) return;
  (await cookies()).set(cookieName, value, { httpOnly: true, sameSite: "lax", secure: Boolean(process.env.VERCEL),
    path: "/activities/ai-studio", maxAge: 60 * 60 * 24 * 365 });
}
