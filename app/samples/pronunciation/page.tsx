import Link from "next/link";
import { PronunciationAudio } from "@/components/PronunciationAudio";
import { dialogueClip, pronunciationDialogues, vocabularyClip } from "@/lib/pronunciation-samples";
import { vocabularyCatalog } from "@/lib/vocabulary-catalog";

export const metadata = { title: "Luyện phát âm và hội thoại" };

export default function PronunciationPage() {
  const featured = vocabularyCatalog.filter(word => ["catalog/kids/apple", "catalog/starters/window", "catalog/movers/market",
    "catalog/flyers/journey"].includes(word.id));
  return <div className="page stack">
    <Link className="back" href="/samples">← Học liệu tiếng Anh</Link>
    <h1>Luyện phát âm và hội thoại</h1>
    <p>Nghe từ, ví dụ và hội thoại bằng giọng Anh–Anh hoặc Anh–Mỹ. Các clip dùng giọng tổng hợp.</p>
    <div className="inline-actions"><Link className="button" href="/samples/pronunciation/voice-lab">So sánh giọng tiếng Anh</Link></div>
    <h2>Từ và ví dụ</h2>
    <div className="template-grid english-media-grid">
      {featured.map(word => <section className="panel stack" key={word.id}>
        <div><small>{word.level}</small><h3 lang="en">{word.word}</h3><p>{word.meaning}</p></div>
        <p>UK {word.ipa} · US {word.ipa_us}</p>
        <div><p lang="en">{word.example}</p><p>{word.example_vi}</p></div>
        <PronunciationAudio clips={[
          { label: "Nghe từ", uk: vocabularyClip(word.id, "word", "uk"), us: vocabularyClip(word.id, "word", "us") },
          { label: "Nghe câu", uk: vocabularyClip(word.id, "example", "uk"), us: vocabularyClip(word.id, "example", "us") },
        ]}/>
      </section>)}
    </div>
    <h2>Hội thoại</h2>
    <div className="template-grid english-media-grid">
      {pronunciationDialogues.map(dialogue => <section className="panel stack" key={dialogue.id}>
        <div><small>{dialogue.level}</small><h3 lang="en">{dialogue.title}</h3></div>
        <PronunciationAudio clips={[{ label: "Nghe hội thoại", uk: dialogueClip(dialogue.id, "uk"), us: dialogueClip(dialogue.id, "us") }]}/>
        <details>
          <summary>Lời thoại và bản dịch</summary>
          <ol lang="en">{dialogue.turns.map(turn => <li key={turn}>{turn}</li>)}</ol>
          <p>{dialogue.translation}</p>
        </details>
      </section>)}
    </div>
  </div>;
}
