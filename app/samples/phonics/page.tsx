import Link from "next/link";
import { phonicsLessonIds, phonicsSample } from "@/lib/phonics-samples";

export const metadata = { title: "Luyện ngữ âm Phonics" };

export default function PhonicsLibrary() {
  return <div className="page stack">
    <Link href="/samples" className="back">← Học liệu tiếng Anh</Link>
    <h1>Luyện ngữ âm Phonics</h1>
    <p>Chọn một bài, nghe giọng Anh–Anh rồi chọn hoặc ghép âm. Các bài mẫu có thể nghe lại và làm lại.</p>
    <div className="template-grid">
      {phonicsLessonIds.map(mode => {
        const { title, item, items } = phonicsSample(mode);
        return <section className="panel stack" key={mode}>
          <div><small>{item.english?.level}</small><h2 lang="en">{title}</h2></div>
          <p>{item.prompt}</p>
          <Link href={`/samples/phonics/${mode}`} className="button">Luyện {title} · {items.length} câu</Link>
        </section>;
      })}
    </div>
  </div>;
}
