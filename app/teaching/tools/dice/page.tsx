import type { Metadata } from "next";
import Link from "next/link";
import { VirtualDice } from "@/components/teaching/VirtualDice";

export const metadata: Metadata = { title: "Xúc xắc ảo", robots: { index: false, follow: false } };

export default function DicePage() {
  return <div className="page stack classroom-tool">
    <header className="randomizer-heading"><Link href="/teaching/randomizer">← Công cụ lớp học</Link><h1>Xúc xắc ảo</h1></header>
    <VirtualDice/>
  </div>;
}
