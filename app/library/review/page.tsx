import Link from "next/link";
import { z } from "zod";
import { levels, normalize } from "@/lib/game";
import { mediaUrls } from "@/lib/media-server";
import { account } from "@/lib/supabase";
import { vocabularyCatalog } from "@/lib/vocabulary-catalog";
import { wordItem } from "@/lib/vocabulary-bank";
import { currentWordReview, listWordReviews, wordReviewStates, wordSignature } from "@/lib/vocabulary-review-server";
import { listBankWords } from "@/lib/vocabulary-server";
import { reviewWord } from "./actions";
import { PronunciationAudio } from "@/components/PronunciationAudio";
import { vocabularyClip } from "@/lib/pronunciation-samples";

const perPage = 20;
const coverageFields = { ipa: "IPA UK/US", audio: "Audio UK/US", examples: "Ví dụ Anh–Việt" } as const;
const checks = {
  ipa: (word: typeof vocabularyCatalog[number]) => Boolean(word.ipa && word.ipa_us),
  audio: (word: typeof vocabularyCatalog[number]) => Boolean(word.uk && word.us),
  examples: (word: typeof vocabularyCatalog[number]) => Boolean(word.example && word.example_vi),
};
export const metadata = { title: "Duyệt học liệu" };

export default async function VocabularyReview({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ db, user }, query] = await Promise.all([account(true), searchParams]);
  const level = z.enum(levels).safeParse(query.level).data;
  const state = z.enum(["pending", "changes", "approved"]).safeParse(query.state).data;
  const missing = z.enum(["ipa", "audio", "examples"]).safeParse(query.missing).data;
  const search = typeof query.q === "string" ? query.q.slice(0, 100) : "";
  const [words, reviews] = await Promise.all([listBankWords(db, user.id), listWordReviews(db, user.id)]);
  const scoped = [...vocabularyCatalog, ...words].filter(word => !level || word.level === level);
  const topics = [...new Set(scoped.map(word => word.topic))].sort();
  const topic = topics.find(value => value === query.topic);
  const matching = scoped.filter(word => (!topic || word.topic === topic) &&
    normalize(`${word.word} ${word.meaning}`).includes(normalize(search)));
  const summary = matching.reduce((data, word) => {
    for (const key of Object.keys(checks) as (keyof typeof checks)[]) if (checks[key](word)) data[key]++;
    data[currentWordReview(word, reviews.get(word.id))]++;
    return data;
  }, { ipa: 0, audio: 0, examples: 0, pending: 0, changes: 0, approved: 0 });
  const filtered = matching.filter(word => (!state || currentWordReview(word, reviews.get(word.id)) === state) &&
    (!missing || !checks[missing](word)));
  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const page = Math.min(z.coerce.number().int().min(1).safeParse(query.page).data ?? 1, pages);
  const displayed = filtered.slice((page - 1) * perPage, page * perPage);
  const assets = await mediaUrls(displayed.map(word => wordItem(word)), user.id);
  const filter = (position: number) => new URLSearchParams({ ...(level && { level }), ...(state && { state }),
    ...(topic && { topic }), ...(missing && { missing }), q: search, page: String(position) }).toString();
  return <div className="narrow wide stack bank-page"><Link className="back" href="/library">← Thư viện tiếng Anh</Link>
    <h1>Duyệt học liệu từ vựng</h1>
    {query.result && <p className="notice" role="status">{query.result === "saved" ? "Đã lưu trạng thái duyệt." : query.result === "changed"
      ? "Nội dung từ đã thay đổi. Hãy kiểm tra bản mới trước khi lưu." : "Kiểm tra trạng thái và độ dài nhận xét."}</p>}
    <form action="/library/review" className="panel stack" key={filter(page)}><div className="form-grid">
      <label>Từ hoặc nghĩa<input name="q" type="search" defaultValue={search} maxLength={100}/></label>
      <label>Cấp độ<select name="level" defaultValue={level ?? ""}><option value="">Tất cả</option>{levels.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Chủ đề<select name="topic" defaultValue={topic ?? ""}><option value="">Tất cả</option>
        {topics.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Trạng thái duyệt<select name="state" defaultValue={state ?? ""}><option value="">Tất cả</option>
        {Object.entries(wordReviewStates).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label>Thiếu học liệu<select name="missing" defaultValue={missing ?? ""}><option value="">Tất cả</option>
        {Object.entries(coverageFields).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
    </div><button className="button">Lọc học liệu</button></form>
    <section className="panel stack" aria-labelledby="review-coverage">
      <h2 id="review-coverage">Độ phủ và trạng thái duyệt</h2>
      <p>Chưa duyệt là bản nháp. Chọn Cần chỉnh sửa để đưa mục vào lượt duyệt lại.</p>
      <dl className="form-grid">
        {Object.entries({ ...coverageFields, ...wordReviewStates }).map(([key, label]) => <div key={key}>
          <dt>{label}</dt><dd>{summary[key as keyof typeof summary]}/{matching.length}</dd>
        </div>)}
      </dl>
    </section>
    <p>{filtered.length} mục phù hợp</p>
    {displayed.map(word => {
      const record = reviews.get(word.id);
      const current = currentWordReview(word, record);
      const catalog = word.id.startsWith("catalog/");
      return <article className="panel stack" key={word.id}><div className="section-head">
        <div><h2 lang="en">{word.word}</h2><p>{word.meaning} · {word.part || "Chưa có từ loại"} · {word.level} · {word.topic}</p></div>
        <Link className="button" href={catalog ? `/library/words/new?${new URLSearchParams({ copy: word.id })}` : `/library/words/${word.id}`}>
          {catalog ? "Sao chép vào kho riêng" : "Chỉnh nội dung"}</Link>
      </div>
        <p>{word.ipa ? `UK ${word.ipa}` : "Chưa có IPA"}{word.ipa_us && ` · US ${word.ipa_us}`}</p>
        <p lang="en">{word.example || "Chưa có câu ví dụ"}</p>
        {word.example_vi && <p>{word.example_vi}</p>}
        {word.related && <p>{word.related}</p>}
        {catalog && word.uk && word.us ? <PronunciationAudio clips={[
          { label: "Nghe từ", uk: word.uk, us: word.us },
          { label: "Nghe câu", uk: vocabularyClip(word.id, "example", "uk"), us: vocabularyClip(word.id, "example", "us") },
        ]}/> : <div className="inline-actions">{(["uk", "us"] as const).map(accent => {
          const source = word[accent] && assets[word[accent]];
          return source && <div key={accent}><p>{accent === "uk" ? "Anh–Anh" : "Anh–Mỹ"}</p>
            <audio controls preload="none" src={source} aria-label={accent === "uk" ? "Nghe Anh–Anh" : "Nghe Anh–Mỹ"}/></div>;
        })}</div>}
        <p><strong>{wordReviewStates[current]}</strong>{record?.reviewed_at && current !== "pending" ? ` · ${new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(record.reviewed_at))}` : ""}</p>
        <form action={reviewWord.bind(null, word.id, filter(page), wordSignature(word))} className="stack" key={wordSignature(word)}>
          <label>Nhận xét duyệt<textarea name="note" defaultValue={record?.note} rows={2} maxLength={1500}/></label>
          <div className="inline-actions">{Object.entries(wordReviewStates).map(([key, label]) =>
            <button type="submit" className={`button${key === "approved" ? " primary" : ""}`} key={key} name="state" value={key}>{label}</button>)}</div>
        </form>
      </article>;
    })}
    {pages > 1 && <nav className="inline-actions" aria-label="Trang duyệt học liệu">
      {page > 1 && <Link className="button" href={`/library/review?${filter(page - 1)}`}>Trang trước</Link>}
      <span>{page}/{pages}</span>{page < pages && <Link className="button" href={`/library/review?${filter(page + 1)}`}>Trang sau</Link>}
    </nav>}
  </div>;
}
