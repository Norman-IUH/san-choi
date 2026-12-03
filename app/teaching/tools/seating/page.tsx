import type { Metadata } from "next";
import Link from "next/link";
import { SeatingPlanner } from "@/components/teaching/SeatingPlanner";
import { account } from "@/lib/supabase";
import { classroomPages } from "@/lib/classroom-server";
import "../../randomizer/wheel/wheel.css";

export const metadata: Metadata = { title: "Sơ đồ lớp học", robots: { index: false, follow: false } };

export default async function SeatingPage() {
  const { db, user } = await account(true);
  const classrooms = await classroomPages((start, end) => db.from("classrooms").select("id,name")
    .eq("owner_id", user.id).is("archived_at", null).order("name").order("id").range(start, end));
  return <div className="page stack classroom-tool wheel-workspace seating-workspace">
    <header className="randomizer-heading"><Link href="/teaching/randomizer">← Công cụ lớp học</Link><h1>Sơ đồ lớp học</h1></header>
    <SeatingPlanner classrooms={classrooms}/>
  </div>;
}
