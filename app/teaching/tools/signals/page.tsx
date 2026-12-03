import type { Metadata } from "next";
import Link from "next/link";
import { ClassroomSignals } from "@/components/teaching/ClassroomSignals";

export const metadata: Metadata = { title: "Tín hiệu lớp học", robots: { index: false, follow: false } };

export default function SignalsPage() {
  return <div className="page stack classroom-tool">
    <header className="randomizer-heading"><Link href="/teaching/randomizer">← Công cụ lớp học</Link><h1>Tín hiệu lớp học</h1></header>
    <ClassroomSignals/>
  </div>;
}
