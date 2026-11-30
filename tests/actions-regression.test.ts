import { beforeEach, describe, expect, test, vi } from "vitest";
import type { Room } from "@/lib/live-server";

const h = vi.hoisted(() => {
  const redirects: string[] = [];
  return {
    redirects,
    redirect(url: string): never {
      redirects.push(url);
      throw new Error("REDIRECT:" + url);
    },
    notFound(): never {
      throw new Error("NOT_FOUND");
    },
  };
});

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ set: vi.fn(), get: () => undefined, getAll: () => [] })),
  headers: vi.fn(async () => new Headers()),
}));
vi.mock("next/navigation", () => ({ redirect: h.redirect, notFound: h.notFound }));
vi.mock("@/lib/supabase", () => ({
  configured: true,
  serverConfigured: true,
  singleTeacher: false,
  teacherId: undefined,
  allowedTeacher: vi.fn(() => true),
  check: (error: { code?: string } | null) => {
    if (error) throw new Error("check:" + error.code);
  },
  account: vi.fn(),
  privilegedDatabase: vi.fn(),
  database: vi.fn(),
  urlFor: (path: string) => path,
}));
vi.mock("@/lib/assignment-server", () => ({ insertAssignment: vi.fn() }));
vi.mock("@/lib/attempt-rate", () => ({ attemptLimit: vi.fn(), classroomEntryLimit: vi.fn() }));
vi.mock("@/lib/lesson-plan-server", () => ({ lessonActivity: vi.fn() }));
vi.mock("@/lib/live-server", () => ({
  liveCookie: (code: string) => "live-" + code,
  liveGuestToken: vi.fn(async () => undefined),
  findRoom: vi.fn(),
  verifyPlayer: vi.fn(async () => null),
  roomState: vi.fn(),
  createLiveSnapshot: vi.fn(),
}));

import { changeActivity } from "../app/activities/actions";
import { joinLive } from "../app/live/actions";
import { submitPoll } from "../app/teaching/tools/poll/actions";
import { cookies } from "next/headers";
import { account, allowedTeacher, privilegedDatabase } from "@/lib/supabase";
import { attemptLimit, classroomEntryLimit } from "@/lib/attempt-rate";
import { findRoom } from "@/lib/live-server";
import { findPoll } from "@/lib/poll-server";
import { studentCodeHash } from "@/lib/student-code";

const owner = "11111111-1111-4111-8111-111111111111";
const folderId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const roomId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const code = "ABCDEF123456";

function activitiesDb(id: string) {
  const updates: Array<Record<string, unknown>> = [];
  return {
    updates,
    from: (table: string) => {
      if (table !== "activities") throw new Error("Unexpected table: " + table);
      return {
        select: () => ({
          eq: () => ({ maybeSingle: async () => ({ data: { id }, error: null }) }),
        }),
        update: (changes: Record<string, unknown>) => ({
          eq: () => ({
            select: () => ({
              single: async () => {
                updates.push(changes);
                return { data: { id }, error: null };
              },
            }),
          }),
        }),
      };
    },
  };
}

const rpc = vi.fn(async () => ({ data: "ok", error: null }));

beforeEach(() => {
  vi.clearAllMocks();
  h.redirects.length = 0;
  vi.mocked(attemptLimit).mockResolvedValue(null);
  vi.mocked(classroomEntryLimit).mockResolvedValue(null);
  vi.mocked(allowedTeacher).mockReturnValue(true);
});

test("poll lookup observes the teacher allowlist before returning a room", async () => {
  const room = { id: roomId, owner_id: owner, code, classroom_id: null, question: "Question",
    kind: "single", options: ["A", "B"], phase: "open", guest_topic: roomId, host_topic: folderId, expires_at: "2030-01-01" };
  const query = { eq: vi.fn().mockReturnThis(), maybeSingle: vi.fn().mockResolvedValue({ data: room, error: null }) };
  const database = { from: () => ({ select: () => query }) };
  vi.mocked(privilegedDatabase).mockReturnValue(database as unknown as ReturnType<typeof privilegedDatabase>);
  vi.mocked(allowedTeacher).mockReturnValueOnce(false);
  await expect(findPoll("code", code)).resolves.toBeNull();
  await expect(findPoll("id", roomId, owner)).resolves.toEqual(room);
  expect(allowedTeacher).toHaveBeenCalledWith(owner);
  expect(query.eq).toHaveBeenCalledWith("owner_id", owner);
});

test("a forged poll cookie cannot allocate a vote rate bucket or submit a ballot", async () => {
  vi.mocked(cookies).mockResolvedValueOnce({ get: () => ({ value: "A".repeat(43) }) } as unknown as Awaited<ReturnType<typeof cookies>>);
  const room = { id: roomId, owner_id: owner, code, classroom_id: null, question: "Question",
    kind: "single", options: ["A", "B"], phase: "open", guest_topic: roomId, host_topic: folderId, expires_at: "2030-01-01" };
  const database = { from: (table: string) => ({ select: () => ({ eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data: table === "classroom_polls" ? room : null, error: null }),
  }) }), rpc };
  vi.mocked(privilegedDatabase).mockReturnValue(database as unknown as ReturnType<typeof privilegedDatabase>);
  await expect(submitPoll(code, [0])).resolves.toHaveProperty("error");
  expect(attemptLimit).not.toHaveBeenCalled();
  expect(rpc).not.toHaveBeenCalled();
});

describe("changeActivity folder UUID validation", () => {
  test("rejects an invalid folder UUID with an invalid redirect instead of throwing", async () => {
    const db = activitiesDb(owner);
    vi.mocked(account).mockResolvedValue({ db, user: { id: owner }, profile: { role: "teacher", display_name: "Teacher" } } as unknown as Awaited<ReturnType<typeof account>>);
    const form = new FormData();
    form.set("folder", "not-a-uuid");
    await expect(changeActivity(owner, "move", form)).rejects.toThrow(`REDIRECT:/activities/${owner}?invalid=1`);
    expect(db.updates).toHaveLength(0);
  });

  test("moves an activity into a valid folder and redirects to saved", async () => {
    const db = activitiesDb(owner);
    vi.mocked(account).mockResolvedValue({ db, user: { id: owner }, profile: { role: "teacher", display_name: "Teacher" } } as unknown as Awaited<ReturnType<typeof account>>);
    const form = new FormData();
    form.set("folder", folderId);
    await expect(changeActivity(owner, "move", form)).rejects.toThrow(`REDIRECT:/activities/${owner}?saved=1`);
    expect(db.updates).toHaveLength(1);
    expect(db.updates[0].folder_id).toBe(folderId);
  });

  test("moves an activity to the root when no folder is provided", async () => {
    const db = activitiesDb(owner);
    vi.mocked(account).mockResolvedValue({ db, user: { id: owner }, profile: { role: "teacher", display_name: "Teacher" } } as unknown as Awaited<ReturnType<typeof account>>);
    const form = new FormData();
    await expect(changeActivity(owner, "move", form)).rejects.toThrow(`REDIRECT:/activities/${owner}?saved=1`);
    expect(db.updates).toHaveLength(1);
    expect(db.updates[0].folder_id).toBeNull();
  });
});

describe("joinLive student-code rate limiting", () => {
  const classroomRoom: Room = {
    id: roomId, owner_id: owner, classroom_id: folderId, code, guest_topic: "Khách", host_topic: "Chủ",
    title: "Phòng", template: "quiz", items: [], phase: "lobby", pace: "teacher", question: 0,
    expires_at: new Date(Date.now() + 3_600_000).toISOString(), leaderboard: false, teams: false,
  };
  const openRoom: Room = { ...classroomRoom, classroom_id: null };

  test("consumes the student-code limit for classroom-bound rooms", async () => {
    vi.mocked(privilegedDatabase).mockReturnValue({ rpc } as unknown as ReturnType<typeof privilegedDatabase>);
    vi.mocked(findRoom).mockResolvedValue(classroomRoom);
    const personalCode = "FixtureStudentCode01";
    const result = await joinLive(code, personalCode);
    expect(result.error).toBeTruthy();
    expect(attemptLimit).toHaveBeenCalledWith(expect.anything(), "live", "start");
    expect(classroomEntryLimit).toHaveBeenCalledWith(expect.anything(), folderId, `live:${roomId}`, studentCodeHash(personalCode));
    expect(rpc).toHaveBeenCalledWith("join_live_room", expect.objectContaining({ p_room: roomId }));
  });

  test("blocks joining a classroom-bound room when the student-code limit is reached", async () => {
    vi.mocked(privilegedDatabase).mockReturnValue({ rpc } as unknown as ReturnType<typeof privilegedDatabase>);
    vi.mocked(findRoom).mockResolvedValue(classroomRoom);
    vi.mocked(classroomEntryLimit).mockResolvedValue("Có quá nhiều yêu cầu. Hãy thử lại sau một phút.");
    const result = await joinLive(code, "FixtureStudentCode01");
    expect(result).toEqual({ error: "Có quá nhiều yêu cầu. Hãy thử lại sau một phút." });
    expect(rpc).not.toHaveBeenCalled();
  });

  test("does not apply the student-code limit to rooms without a classroom", async () => {
    vi.mocked(privilegedDatabase).mockReturnValue({ rpc } as unknown as ReturnType<typeof privilegedDatabase>);
    vi.mocked(findRoom).mockResolvedValue(openRoom);
    const result = await joinLive(code, "");
    expect(result.error).toBeTruthy();
    expect(classroomEntryLimit).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("join_live_room", expect.objectContaining({ p_room: roomId }));
  });
});
