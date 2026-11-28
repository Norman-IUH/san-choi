import type { Metadata } from "next";
import Link from "next/link";
import { StudentPicker } from "@/components/randomizer/StudentPicker";
import { classroomPages } from "@/lib/classroom-server";
import { account } from "@/lib/supabase";
import "../randomizer.css";
import "../wheel/wheel.css";
import "./picker.css";

export const metadata: Metadata = { title: "Gọi học sinh ngẫu nhiên", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PickerPage() {
  const { db, user } = await account(true);
  const classrooms = await classroomPages((start, end) => db.from("classrooms").select("id,name")
    .eq("owner_id", user.id).is("archived_at", null).order("name").order("id").range(start, end));
  return <div className="page stack randomizer-hub wheel-workspace picker-workspace">
    <header className="randomizer-heading">
      <Link href="/teaching/randomizer">← Công cụ lớp học</Link>
      <h1>Gọi học sinh ngẫu nhiên</h1>
    </header>
    <StudentPicker classrooms={classrooms}/>
  </div>;
}
