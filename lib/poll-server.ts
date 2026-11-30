import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { allowedTeacher, privilegedDatabase, serverConfigured } from "./supabase";
import { studentCodeHash } from "./student-code";
import { countPollVotes, pollPhases, type PollState } from "./poll";

export const pollCookie = (code: string) => `sanch-poll-${code}`;
const pollRow = z.object({
  id: z.uuid(), owner_id: z.uuid(), code: z.string(), classroom_id: z.uuid().nullable(), question: z.string(),
  kind: z.enum(["single", "multiple", "yes_no"]), options: z.array(z.string()),
  phase: pollPhases, guest_topic: z.uuid(), host_topic: z.uuid(), expires_at: z.string(),
});
type PollRow = z.infer<typeof pollRow>;

export async function ownedPolls(owner: string) {
  if (!serverConfigured) return [];
  const { data } = await privilegedDatabase().from("classroom_polls").select("id,question").eq("owner_id", owner)
    .gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(50);
  return (data ?? []) as { id: string; question: string }[];
}

export async function findPoll(field: "id" | "code", value: string, owner?: string) {
  let query = privilegedDatabase().from("classroom_polls").select("id,owner_id,code,classroom_id,question,kind,options,phase,guest_topic,host_topic,expires_at").eq(field, value);
  if (owner) query = query.eq("owner_id", owner);
  const { data, error } = await query.maybeSingle();
  if (error) throw Error("Chưa đọc được bình chọn.");
  const room = pollRow.safeParse(data).data;
  return room && allowedTeacher(room.owner_id) ? room : null;
}

export async function pollToken(code: string) {
  const value = (await cookies()).get(pollCookie(code))?.value;
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
}

export async function verifyPollVoter(db: ReturnType<typeof privilegedDatabase>, room: PollRow, token: string) {
  if (Date.parse(room.expires_at) <= Date.now()) return null;
  const { data: voter, error } = await db.from("classroom_poll_voters").select("id,choices").eq("poll_id", room.id)
    .eq("token_hash", studentCodeHash(token)).maybeSingle();
  if (error || !voter) return null;
  const valid = await db.rpc("poll_voter_valid", { p_poll: room.id, p_voter: voter.id });
  return valid.data === true && !valid.error ? voter : null;
}

export async function pollState(room: PollRow, host: boolean, token?: string | null): Promise<PollState | null> {
  const db = privilegedDatabase();
  const expired = Date.parse(room.expires_at) <= Date.now();
  let voted = false;
  if (!host) {
    const voter = token ? await verifyPollVoter(db, room, token) : null;
    if (!voter) return null;
    voted = voter.choices !== null;
  }
  let results: PollState["results"] = null;
  if (host || room.phase === "published") {
    const { data, error } = await db.from("classroom_poll_voters").select("choices").eq("poll_id", room.id).not("choices", "is", null);
    if (error) throw Error("Chưa đọc được kết quả.");
    results = countPollVotes(room.options.length, (data ?? []).map(row => row.choices));
  }
  return {
    question: room.question, options: room.options, kind: room.kind, phase: expired ? "expired" : room.phase,
    topic: host ? room.host_topic : room.guest_topic, voted, results,
  };
}
