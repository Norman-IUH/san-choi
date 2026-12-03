"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { attemptLimit, classroomEntryLimit } from "@/lib/attempt-rate";
import { joinCodeSchema } from "@/lib/classroom";
import { liveCode } from "@/lib/live";
import { pollChoices, pollDraft, pollPhases } from "@/lib/poll";
import { findPoll, pollCookie, pollState, pollToken, verifyPollVoter } from "@/lib/poll-server";
import { studentCodeHash } from "@/lib/student-code";
import { account, privilegedDatabase, serverConfigured } from "@/lib/supabase";

const unavailable = "Bình chọn chưa mở hoặc mã không hợp lệ.";

export async function createPoll(form: FormData) {
  const { user, db } = await account(true);
  const kind = form.get("kind");
  const input = pollDraft.safeParse({
    question: form.get("question"), kind, classroom: form.get("classroom") || null,
    options: kind === "yes_no" ? ["Có", "Không"] : String(form.get("options") ?? "").split(/\r?\n/).map(option => option.trim()).filter(Boolean),
  });
  if (!input.success || !serverConfigured) redirect("/teaching/tools/poll?invalid=1");
  const data = input.data;
  if (data.classroom) {
    const classroom = await db.from("classrooms").select("id").eq("id", data.classroom).eq("owner_id", user.id).is("archived_at", null).maybeSingle();
    if (classroom.error || !classroom.data) redirect("/teaching/tools/poll?invalid=1");
  }
  const result = await privilegedDatabase().from("classroom_polls").insert({
    owner_id: user.id, classroom_id: data.classroom, code: randomBytes(6).toString("hex").toUpperCase(),
    question: data.question, options: data.options, kind: data.kind,
  }).select("id").single();
  if (result.error || !result.data) redirect("/teaching/tools/poll?invalid=1");
  redirect(`/teaching/tools/poll/${result.data.id}`);
}

export async function refreshPollHost(id: string) {
  const { user } = await account(true);
  const room = serverConfigured && z.uuid().safeParse(id).success ? await findPoll("id", id, user.id) : null;
  return room ? pollState(room, true) : null;
}

export async function controlPoll(id: string, phase: string) {
  const { user } = await account(true);
  if (!serverConfigured || !z.uuid().safeParse(id).success || !pollPhases.safeParse(phase).success) return { error: unavailable };
  const from = phase === "closed" ? "open" : "closed";
  const { data, error } = await privilegedDatabase().from("classroom_polls").update({ phase }).eq("id", id).eq("owner_id", user.id)
    .eq("phase", from).gt("expires_at", new Date().toISOString()).select("id").maybeSingle();
  if (error || !data) return { error: "Trạng thái bình chọn đã thay đổi." };
  const room = await findPoll("id", id, user.id);
  return { state: room ? await pollState(room, true) : null };
}

export async function refreshPollGuest(code: string) {
  const parsed = liveCode.safeParse(code);
  if (!serverConfigured || !parsed.success) return null;
  const token = await pollToken(parsed.data);
  if (!token) return null;
  const room = await findPoll("code", parsed.data);
  return room ? pollState(room, false, token) : null;
}

export async function joinPoll(code: string, personalCode: string) {
  const parsed = liveCode.safeParse(code);
  if (!serverConfigured || !parsed.success) return { error: unavailable };
  const db = privilegedDatabase();
  const limited = await attemptLimit(db, "poll", "start");
  if (limited) return { error: limited };
  const room = await findPoll("code", parsed.data);
  if (!room) return { error: unavailable };
  const personal = joinCodeSchema.safeParse(personalCode);
  const codeHash = personal.success ? studentCodeHash(personal.data) : null;
  if (room.classroom_id && codeHash) {
    const limitedCode = await classroomEntryLimit(db, room.classroom_id, `poll:${room.id}`, codeHash);
    if (limitedCode) return { error: limitedCode };
  }
  const token = await pollToken(parsed.data) ?? randomBytes(32).toString("base64url");
  const { data, error } = await db.rpc("join_classroom_poll", { p_poll: room.id, p_hash: studentCodeHash(token),
    p_code: codeHash });
  if (error || data !== "ok") return { error: data === "code" ? "Nhập mã cá nhân hợp lệ của học sinh trong lớp." :
    data === "full" ? "Bình chọn đã đủ 50 người." : unavailable };
  (await cookies()).set(pollCookie(parsed.data), token, { httpOnly: true, sameSite: "strict",
    secure: process.env.VERCEL === "1" || process.env.APP_URL?.startsWith("https:"), path: "/", maxAge: 14400 });
  return { state: await pollState(room, false, token) };
}

export async function submitPoll(code: string, choices: number[]) {
  const parsed = liveCode.safeParse(code);
  if (!serverConfigured || !parsed.success || !pollChoices.safeParse(choices).success) return { error: "Chọn phương án hợp lệ." };
  const token = await pollToken(parsed.data);
  if (!token) return { error: unavailable };
  const room = await findPoll("code", parsed.data);
  if (!room) return { error: unavailable };
  const db = privilegedDatabase();
  const voter = await verifyPollVoter(db, room, token);
  if (!voter) return { error: unavailable };
  const limited = await attemptLimit(db, room.id, "finish", `poll:${voter.id}`);
  if (limited) return { error: limited };
  const { data, error } = await db.rpc("vote_classroom_poll", { p_poll: room.id, p_hash: studentCodeHash(token), p_choices: choices });
  if (!error && (data === "ok" || data === "already")) return { voted: true };
  return { error: "Không thể gửi phiếu. Kiểm tra trạng thái bình chọn.", state: await refreshPollGuest(parsed.data) };
}

export async function goToPoll(form: FormData) {
  const code = liveCode.safeParse(form.get("code"));
  redirect(code.success ? `/poll/${code.data}` : "/poll?invalid=1");
}
