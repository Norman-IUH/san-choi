import { z } from "zod";
import { account } from "@/lib/supabase";
import { fromClassroomRoster, MAX_PARTICIPANTS } from "@/lib/randomizer";

type Member = { removed_at: string | null; students: { id: string; name: string; archived_at: string | null } | null };
const headers = { "Cache-Control": "private, no-store" };

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return Response.json({ error: "Lớp học không hợp lệ." }, { status: 404, headers });
  const { db, user } = await account(true);
  const room = await db.from("classrooms").select("id").eq("owner_id", user.id).eq("id", id.data)
    .is("archived_at", null).maybeSingle();
  if (room.error) return Response.json({ error: "Chưa tải được lớp học. Hãy thử lại." }, { status: 503, headers });
  if (!room.data) return Response.json({ error: "Lớp học không khả dụng." }, { status: 404, headers });

  const members = await db.from("classroom_members").select("removed_at,students!inner(id,name,archived_at)")
    .eq("owner_id", user.id).eq("classroom_id", id.data).is("removed_at", null)
    .eq("students.owner_id", user.id).is("students.archived_at", null)
    .order("student_id").limit(MAX_PARTICIPANTS + 1).overrideTypes<Member[], { merge: false }>();
  if (members.error) return Response.json({ error: "Chưa tải được danh sách. Hãy thử lại." }, { status: 503, headers });
  const active = (members.data ?? []).flatMap(({ students, removed_at }) =>
    students && !removed_at && !students.archived_at ? [{ id: students.id, name: students.name }] : []);
  if (active.length > MAX_PARTICIPANTS) {
    return Response.json({ error: "Lớp vượt 200 học sinh. Hãy nhập danh sách nhỏ hơn." }, { status: 422, headers });
  }
  const participants = active.length ? fromClassroomRoster(active).map(({ id, name }) => ({ id, name })) : [];
  return Response.json({ participants }, { headers });
}
