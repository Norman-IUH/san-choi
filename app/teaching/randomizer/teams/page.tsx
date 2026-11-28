import type { Metadata } from "next";
import Link from "next/link";
import { TeamGenerator } from "@/components/randomizer/TeamGenerator";
import { classroomPages } from "@/lib/classroom-server";
import { account } from "@/lib/supabase";
import "../randomizer.css";
import "../wheel/wheel.css";
import "./teams.css";

export const metadata: Metadata = { title: "Chia nhóm ngẫu nhiên", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function TeamsPage() {
  const { db, user } = await account(true);
  const classrooms = await classroomPages((start, end) => db.from("classrooms").select("id,name")
    .eq("owner_id", user.id).is("archived_at", null).order("name").order("id").range(start, end));
  return <div className="page stack randomizer-hub wheel-workspace teams-workspace">
    <header className="randomizer-heading"><Link href="/teaching/randomizer">← Công cụ lớp học</Link><h1>Chia nhóm ngẫu nhiên</h1></header>
    <TeamGenerator classrooms={classrooms}/>
  </div>;
}
