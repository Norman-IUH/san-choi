import type { Metadata } from "next";
import Link from "next/link";
import { ClassroomRewards } from "@/components/teaching/ClassroomRewards";

export const metadata: Metadata = { title: "Khen thưởng lớp học", robots: { index: false, follow: false } };

export default function RewardsPage() {
  return <div className="page stack classroom-tool">
    <header className="randomizer-heading"><Link href="/teaching/randomizer">← Công cụ lớp học</Link><h1>Khen thưởng lớp học</h1></header>
    <ClassroomRewards/>
  </div>;
}
