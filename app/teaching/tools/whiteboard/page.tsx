import type { Metadata } from "next";
import Link from "next/link";
import { InteractiveWhiteboard } from "@/components/teaching/InteractiveWhiteboard";

export const metadata: Metadata = { title: "Bảng tương tác", robots: { index: false, follow: false } };

export default function WhiteboardPage() {
  return <div className="page stack classroom-tool">
    <header className="randomizer-heading"><Link href="/teaching/randomizer">← Công cụ lớp học</Link><h1>Bảng tương tác</h1></header>
    <InteractiveWhiteboard/>
  </div>;
}
