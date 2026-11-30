import Image from "next/image";
import Link from "next/link";
import { PronunciationAudio } from "@/components/PronunciationAudio";
import { levels } from "@/lib/game";
import { vocabularyClip } from "@/lib/pronunciation-samples";
import { vocabularyCatalog } from "@/lib/vocabulary-catalog";

export const metadata = { title: "Từ điển tranh tiếng Anh" };

export default async function PictureDictionary({ searchParams }: { searchParams: Promise<{ level?: string }> }) {
  const query = await searchParams;
  const selected = levels.find(level => level === query.level) ?? levels[0];
  const words = vocabularyCatalog.filter(word => word.level === selected && word.image);
  return <div className="page stack">
    <Link className="back" href="/samples/learning">← Luyện tiếng Anh</Link>
    <h1>Từ điển tranh tiếng Anh</h1>
    <nav aria-label="Cấp độ từ điển" className="inline-actions">
      {levels.map(level => <Link key={level} href={`/samples/learning/pictures?${new URLSearchParams({ level })}`}
        className={`button${selected === level ? " primary" : ""}`} aria-current={selected === level ? "page" : undefined}>{level}</Link>)}
    </nav>
    <div className="template-grid english-media-grid">{words.map((word, index) => <article className="panel stack" key={word.id}>
      <Image src={word.image!} alt="" width={400} height={240} unoptimized loading={index === 0 ? "eager" : "lazy"}
        style={{ width: "100%", height: "auto", aspectRatio: "5/3", objectFit: "contain", borderRadius: ".65rem" }}/>
      <div><h2 lang="en">{word.word}</h2><p>{word.meaning}</p><small>{word.part} · {word.topic}</small></div>
      <details><summary>Ví dụ và phát âm</summary>
        <p>UK {word.ipa} · US {word.ipa_us}</p>
        <p lang="en">{word.example}</p><p>{word.example_vi}</p>
        <PronunciationAudio clips={[
          { label: "Nghe từ", uk: word.uk!, us: word.us! },
          { label: "Nghe câu", uk: vocabularyClip(word.id, "example", "uk"), us: vocabularyClip(word.id, "example", "us") },
        ]}/>
      </details>
    </article>)}</div>
  </div>;
}
