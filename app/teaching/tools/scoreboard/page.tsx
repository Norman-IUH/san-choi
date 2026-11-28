import type { Metadata } from "next";
import Link from "next/link";
import { TeamScoreboard } from "@/components/teaching/TeamScoreboard";

export const metadata: Metadata = { title: "Bảng điểm đội", robots: { index: false, follow: false } };

export default function ScoreboardPage() {
  return <div className="page stack classroom-tool">
    <header className="randomizer-heading"><Link href="/teaching/randomizer">← Công cụ lớp học</Link><h1>Bảng điểm đội</h1></header>
    <TeamScoreboard/>
  </div>;
}
