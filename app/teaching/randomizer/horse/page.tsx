import type { Metadata } from "next";
import Link from "next/link";
import { ClassroomRace } from "@/components/randomizer/ClassroomRace";
import { classroomPages } from "@/lib/classroom-server";
import { account } from "@/lib/supabase";
import "../randomizer.css";
import "../wheel/wheel.css";
import "../picker/picker.css";
import "../race.css";

export const metadata: Metadata = { title: "Đua ngựa", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function HorsePage() {
  const { db, user } = await account(true);
  const classrooms = await classroomPages((start, end) => db.from("classrooms").select("id,name")
    .eq("owner_id", user.id).is("archived_at", null).order("name").order("id").range(start, end));
  return <div className="page stack randomizer-hub wheel-workspace race-workspace horse-workspace">
    <header className="randomizer-heading"><Link href="/teaching/randomizer">← Công cụ lớp học</Link><h1>Đua ngựa</h1></header>
    <ClassroomRace classrooms={classrooms} kind="horse"/>
  </div>;
}
