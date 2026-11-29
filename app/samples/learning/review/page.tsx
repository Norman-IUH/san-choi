import Link from "next/link";
import { VocabularyStudy } from "@/components/VocabularyStudy";
import { vocabularyCatalog } from "@/lib/vocabulary-catalog";

export const metadata = { title: "Ôn từ theo lịch" };

export default function StudyVocabulary() {
  return <div className="narrow stack">
    <Link className="back" href="/samples/learning">← Luyện tiếng Anh</Link>
    <h1>Ôn từ theo lịch</h1>
    <p>Đọc hoặc nghe từ và thử nhớ nghĩa trước khi lật thẻ. Lịch ôn được lưu trên trình duyệt này.</p>
    <VocabularyStudy words={vocabularyCatalog.map(({ id, word, meaning, example, uk, us, level }) =>
      ({ id, word, meaning, example, uk, us, level }))}/>
  </div>;
}
