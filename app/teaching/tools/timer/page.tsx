import type { Metadata } from "next";
import Link from "next/link";
import { ClassroomTimer } from "@/components/teaching/ClassroomTimer";

export const metadata: Metadata = { title: "Đồng hồ lớp học", robots: { index: false, follow: false } };

export default function TimerPage() {
  return <div className="page stack classroom-tool">
    <header className="randomizer-heading"><Link href="/teaching/randomizer">← Công cụ lớp học</Link><h1>Đồng hồ lớp học</h1></header>
    <ClassroomTimer/>
  </div>;
}
