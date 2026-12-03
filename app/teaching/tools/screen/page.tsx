import type { Metadata } from "next";
import Link from "next/link";
import { ClassroomScreen } from "@/components/teaching/ClassroomScreen";
import { classroomPages } from "@/lib/classroom-server";
import { account } from "@/lib/supabase";
import "../../randomizer/wheel/wheel.css";
import "../../randomizer/picker/picker.css";

export const metadata: Metadata = { title: "Màn hình lớp học", robots: { index: false, follow: false } };

export default async function ScreenPage() {
  const { db, user } = await account(true);
  const classrooms = await classroomPages((start, end) => db.from("classrooms").select("id,name")
    .eq("owner_id", user.id).is("archived_at", null).order("name").order("id").range(start, end));
  return <div className="page stack classroom-tool classroom-screen-page">
    <header className="randomizer-heading"><Link href="/teaching/randomizer">← Công cụ lớp học</Link><h1>Màn hình lớp học</h1></header>
    <ClassroomScreen classrooms={classrooms}/>
  </div>;
}
