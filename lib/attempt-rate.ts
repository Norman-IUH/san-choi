import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";
import type { privilegedDatabase } from "./supabase";
import { classroomEntryScopes } from "./student-code";

async function trustedNetwork() {
  const ip = process.env.VERCEL === "1" ? (await headers()).get("x-vercel-forwarded-for")?.trim() ?? "" : "";
  return isIP(ip) ? ip : null;
}

const retryLater = "Có quá nhiều yêu cầu. Hãy thử lại sau một phút.";
const unavailable = "Máy chủ đang gián đoạn. Hãy thử lại sau.";

export async function classroomEntryLimit(db: ReturnType<typeof privilegedDatabase>, classroom: string, target: string, codeHash: string) {
  const scopes = classroomEntryScopes(process.env.SUPABASE_SECRET_KEY!, await trustedNetwork() ?? "shared", classroom, target, codeHash);
  const { data, error } = await db.rpc("consume_classroom_entry", { p_scopes: scopes });
  if (error) {
    console.error(JSON.stringify({ operation: "classroom_entry_limit", code: error.code }));
    return unavailable;
  }
  return data === true ? null : retryLater;
}

export async function attemptLimit(db: ReturnType<typeof privilegedDatabase>, id: string, operation: "start" | "finish" | "media", attempt?: string) {
  const ip = attempt ? null : await trustedNetwork();
  // shortcut: non-Vercel hosts share a bucket per assignment until they supply a trusted client address.
  const identity = attempt ? `session:${attempt}` : ip ? `ip:${ip}` : `assignment:${id.toLowerCase()}`;
  const scope = createHmac("sha256", process.env.SUPABASE_SECRET_KEY!).update(identity).digest("hex");
  const { data, error } = await db.rpc("consume_attempt_limit", { p_operation: operation, p_scope: scope });
  if (error) {
    console.error(JSON.stringify({ operation: "attempt_rate_limit", code: error.code }));
    return unavailable;
  }
  return data === true ? null : retryLater;
}
