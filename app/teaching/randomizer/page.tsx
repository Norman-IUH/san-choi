import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { account } from "@/lib/supabase";
import { classroomPages } from "@/lib/classroom-server";
import { RandomizerLayout } from "@/components/randomizer/RandomizerLayout";
import { ClassroomToolsCatalog } from "@/components/teaching/ClassroomToolsCatalog";

export const metadata: Metadata = { title: "Công cụ lớp học", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

async function RandomizerSession() {
  const { db, user } = await account(true);
  const classrooms = await classroomPages((start, end) => db.from("classrooms").select("id,name")
    .eq("owner_id", user.id).is("archived_at", null).order("name").order("id").range(start, end));
  return <RandomizerLayout classrooms={classrooms}/>;
}

export default async function RandomizerHub() {
  await account(true);
  return <div className="page stack randomizer-hub">
    <header className="randomizer-heading"><h1>Công cụ lớp học</h1>
      <p>Chọn công cụ để tổ chức hoạt động, quản lý lớp hoặc trình chiếu.</p>
      <div className="inline-actions">
        <a className="button primary" href="#randomizer-session">Chuẩn bị phiên</a>
        <Link className="button" href="/samples/learning">Học liệu tiếng Anh cho lớp</Link>
      </div>
    </header>
    <ClassroomToolsCatalog/>
    <Suspense fallback={<p id="randomizer-session" className="notice" role="status">Đang tải danh sách lớp…</p>}>
      <RandomizerSession/>
    </Suspense>
  </div>;
}
