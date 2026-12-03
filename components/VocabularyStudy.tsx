"use client";

import { useRef, useState } from "react";
import { levels } from "@/lib/game";
import { dueWords, scheduleWord, studySchedules, type StudySchedule } from "@/lib/vocabulary-study";
import type { BankWord } from "@/lib/vocabulary-bank";
import { PronunciationAudio } from "./PronunciationAudio";

const studyKey = "san-choi-vocabulary-study-v1";
type StudyWord = Pick<BankWord, "id" | "level" | "word" | "meaning" | "example" | "uk" | "us">;
function loadStudy(fallback: Record<string, StudySchedule>) {
  try { return studySchedules.parse(JSON.parse(localStorage.getItem(studyKey) ?? "{}")); }
  catch { return fallback; }
}

export function VocabularyStudy({ words }: { words: StudyWord[] }) {
  const [level, setLevel] = useState<(typeof levels)[number]>(levels[0]);
  const [records, setRecords] = useState<Record<string, StudySchedule>>({});
  const [queue, setQueue] = useState<StudyWord[] | null>(null);
  const [show, setShow] = useState(false);
  const [filterMisses, setFilterMisses] = useState(false);
  const [notice, setNotice] = useState("");
  const card = queue?.[0];
  const heading = useRef<HTMLHeadingElement>(null);

  function begin() {
    const saved = loadStudy(records);
    const eligible = words.filter(word => word.level === level && (!filterMisses || saved[word.id]?.retry));
    setRecords(saved);
    setQueue(filterMisses ? eligible : dueWords(eligible, saved, Date.now()));
    setShow(false);
    setNotice("");
  }

  function mark(recalled: boolean) {
    if (!card || !queue || !show) return;
    const next = { ...records, [card.id]: scheduleWord(records[card.id], recalled, Date.now()) };
    setRecords(next);
    setNotice(recalled ? "Đã lưu lần ôn kế tiếp." : "Từ này sẽ đến lịch ôn lại sau 10 phút.");
    try { localStorage.setItem(studyKey, JSON.stringify(next)); }
    catch { setNotice("Trình duyệt chặn lưu. Lịch ôn chỉ còn trong phiên này."); }
    setQueue(queue.slice(1));
    setShow(false);
    requestAnimationFrame(() => heading.current?.focus());
  }

  return <div className="stack">
    <div className="panel stack">
      <div className="inline-actions">
        <label>Cấp độ<select value={level} onChange={event => {
          setLevel(levels.find(value => value === event.target.value) ?? levels[0]); setQueue(null);
        }}>{levels.map(value => <option key={value}>{value}</option>)}</select></label>
        <label className="check"><input type="checkbox" checked={filterMisses} onChange={event => {
          setFilterMisses(event.target.checked); setQueue(null);
        }}/> Chỉ ôn từ chưa nhớ</label>
      </div>
      <button type="button" className="button primary" onClick={begin}>Bắt đầu ôn</button>
    </div>
    {notice && <p role="status">{notice}</p>}
    {queue && <section className="panel stack">
      <h2 ref={heading} tabIndex={-1} lang={card ? "en" : "vi"}>{card?.word ?? "Đã hết thẻ trong lượt ôn"}</h2>
      {card && <>
        <p>{queue.length} thẻ còn lại</p>
        {card.uk && card.us && <PronunciationAudio key={card.id} clips={[{ label: "Nghe từ", uk: card.uk, us: card.us }]}/>}
        {show ? <>
          <p>{card.meaning}</p><p lang="en">{card.example}</p>
          <div className="inline-actions">
            <button type="button" className="button" onClick={() => mark(false)}>Chưa nhớ</button>
            <button type="button" className="button primary" onClick={() => mark(true)}>Đã nhớ lần này</button>
          </div>
        </> : <button type="button" className="button" onClick={() => setShow(true)}>Hiện nghĩa</button>}
      </>}
    </section>}
  </div>;
}
