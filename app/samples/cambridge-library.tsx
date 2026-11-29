import Link from "next/link";
import { cambridgeEditionSchema, cambridgeLevels, cambridgePartNames, cambridgeSeconds, starterPapers, starterPaperSchema, type CambridgeLevel } from "@/lib/games/starters";
import { cambridgeSecondTitles } from "@/lib/cambridge-papers";

export type CambridgeLibraryProps = { searchParams: Promise<{ set?: string | string[] }> };
export async function CambridgeLibrary({ level, searchParams }: CambridgeLibraryProps & { level: CambridgeLevel }) {
  const path = `/samples/cambridge-${level}`;
  const second = cambridgeEditionSchema.safeParse((await searchParams).set).data === "2";
  return <div className="page stack starters-library">
    <Link className="back" href="/samples/cambridge">← Cambridge Practice</Link>
    <header className="starter-cover">
      <p className="welcome">Paper-based</p>
      <h1>Cambridge {cambridgeLevels[level]}</h1>
      <p>Chọn một Part để luyện tập hoặc làm bài thi thử theo từng kỹ năng. Phần Speaking cần giáo viên hướng dẫn.</p>
    </header>
    <nav className="inline-actions" aria-label="Bộ học liệu Cambridge">
      <Link href={path} className="button" aria-current={second ? undefined : "page"}>Bộ 1</Link>
      <Link href={path + "?set=2"} className="button" aria-current={second ? "page" : undefined}>Bộ 2 · {cambridgeSecondTitles[level]}</Link>
    </nav>
    <div className="starter-paper-grid">{starterPaperSchema.options.map(paper => <section className="panel stack" key={paper}>
      <h2 lang="en">{starterPapers[paper]}</h2>
      <ol>{cambridgePartNames[level][paper].map((label, i) => <li key={label}>
        <Link href={`${path}/${paper}?part=${i + 1}${second ? "&set=2" : ""}`}>Part {i + 1} · {label}</Link>
      </li>)}</ol>
      <Link className="button primary" href={`${path}/${paper}${second ? "?set=2" : ""}`}>Thi thử · {cambridgeSeconds[level][paper] / 60} phút</Link>
    </section>)}</div>
    <p className="hint">Hai bộ luyện độc lập do Sân Chơi biên soạn. Giáo viên chấm Speaking{level !== "starters" && " và câu viết mở"}.</p>
  </div>;
}
