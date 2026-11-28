import type { Metadata } from "next";
import Link from "next/link";
import { RandomizerWheel } from "@/components/randomizer/RandomizerWheel";
import { classroomPages } from "@/lib/classroom-server";
import { account } from "@/lib/supabase";
import "../randomizer.css";
import "./wheel.css";

export const metadata: Metadata = { title: "Vòng quay may mắn", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function WheelPage() {
  const { db, user } = await account(true);
  const classrooms = await classroomPages((start, end) => db.from("classrooms").select("id,name")
    .eq("owner_id", user.id).is("archived_at", null).order("name").order("id").range(start, end));
  return <div className="page stack randomizer-hub wheel-workspace">
    <header className="randomizer-heading">
      <Link href="/teaching/randomizer">← Công cụ lớp học</Link>
      <h1>Vòng quay may mắn</h1>
      <p>Chọn ngẫu nhiên một người từ danh sách tham gia.</p>
    </header>
    <RandomizerWheel classrooms={classrooms}/>
  </div>;
}
