import Link from "next/link";
import { deckIds, englishDecks } from "@/lib/english-samples";

export const metadata = { title: "Học liệu tiếng Anh" };

export default function Samples() {
  return <div className="page stack english-library"><div className="section-head"><h1>Học liệu tiếng Anh</h1>
    <Link className="button" href="/library">Kho từ vựng cho giáo viên</Link></div>
    <p className="muted">Chọn cấp độ để chơi thử hoặc đưa bộ từ vựng vào thư viện cá nhân.</p>
    <div className="inline-actions">
      <Link prefetch={false} className="button primary" href="/samples/learning">Luyện tiếng Anh</Link>
      <Link prefetch={false} className="button" href="/samples/pronunciation">Luyện phát âm và hội thoại</Link>
      <Link prefetch={false} className="button" href="/samples/phonics">Luyện ngữ âm Phonics</Link>
    </div>
    <section className="panel section-head">
      <div><h2>Cambridge Practice</h2><p>Bộ luyện Paper-based cho Starters, Movers và Flyers.</p></div>
      <Link prefetch={false} className="button primary" href="/samples/cambridge">Mở Cambridge Practice</Link>
    </section>
    <section className="panel section-head">
      <div><h2>Cambridge Pre A1 Starters</h2><p>Hai bộ Paper-based, mỗi bộ có 13 Part và ba bài thi thử.</p></div>
      <Link prefetch={false} className="button primary" href="/samples/cambridge-starters">Mở bộ luyện Starters</Link>
    </section>
    <section className="panel section-head">
      <div><h2>Cambridge A1 Movers</h2><p>Hai bộ Paper-based, mỗi bộ có 15 Part và ba bài thi thử.</p></div>
      <Link prefetch={false} className="button primary" href="/samples/cambridge-movers">Mở bộ luyện Movers</Link>
    </section>
    <section className="panel section-head">
      <div><h2>Cambridge A2 Flyers</h2><p>Hai bộ Paper-based, mỗi bộ có 16 Part và ba bài thi thử.</p></div>
      <Link prefetch={false} className="button primary" href="/samples/cambridge-flyers">Mở bộ luyện Flyers</Link>
    </section>
    <div className="template-grid">{deckIds.map(id => {
      const deck = englishDecks[id];
      return <Link prefetch={false} key={id} className="sample-link" href={`/samples/${id}`}>
        <span className={`sample-art sample-art-${id}`} aria-hidden="true"/>
        <div className="sample-copy"><strong>{deck.level}</strong><h2 lang="en">{deck.title}</h2><span>{deck.entries.length} từ vựng</span></div>
      </Link>;
    })}</div>
  </div>;
}
