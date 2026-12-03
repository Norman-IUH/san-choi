import Link from "next/link";
import { learningTasks } from "@/lib/english-learning";

export const metadata = { title: "Luyện tiếng Anh" };

export default function EnglishLearning() {
  return <div className="page stack">
    <Link className="back" href="/samples">← Học liệu tiếng Anh</Link>
    <h1>Luyện tiếng Anh</h1>
    <div className="inline-actions">
      <Link href="/samples/learning/pictures" className="button primary">Từ điển tranh</Link>
      <Link href="/samples/learning/review" className="button">Ôn từ theo lịch</Link>
      <Link href="/samples/pronunciation" className="button">Phát âm UK/US</Link>
      <Link href="/samples/phonics" className="button">Phonics</Link>
      <Link href="/samples/cambridge" className="button">Cambridge Practice</Link>
    </div>
    <h2>Bài luyện theo kỹ năng</h2>
    <div className="template-grid">{Object.entries(learningTasks).map(([key, task]) =>
      <Link key={key} className="panel sample-link" href={`/samples/learning/${key}`}>
        <div className="sample-copy"><small>{task.level} · {task.skill}</small><h3>{task.title}</h3></div>
      </Link>)}</div>
    <p>Bài tự chấm hiện phần xem lại câu sai sau khi nộp. Bài nói có thể làm trực tiếp với giáo viên.</p>
  </div>;
}
