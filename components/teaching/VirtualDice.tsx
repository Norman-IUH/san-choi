"use client";

import { useEffect, useRef, useState } from "react";
import { diceSizes, rollDice } from "@/lib/classroom-dice";
import { defaultRandomSource } from "@/lib/randomizer";
import { PresentationStage } from "./PresentationStage";

type Face = { label: string; number?: number; image?: string };
type Throw = { faces: Face[]; total: number | null };
const vocabulary = ["apple", "book", "chair", "cloud", "duck", "flower", "green", "window"];
const templates = { letters: "Chữ cái A–Z", words: "Từ vựng tiếng Anh", photos: "Hình ảnh", custom: "Nội dung tùy chỉnh" };

export function VirtualDice({ standalone = true }: { standalone?: boolean }) {
  const [type, setType] = useState("6");
  const [count, setCount] = useState("1");
  const [text, setText] = useState("");
  const [images, setImages] = useState<Face[]>([]);
  const [history, setHistory] = useState<Throw[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const urls = useRef<string[]>([]);
  useEffect(() => () => {
    if (pending.current !== null) clearTimeout(pending.current);
    urls.current.forEach(url => URL.revokeObjectURL(url));
  }, []);
  const numeric = diceSizes.some(size => String(size) === type);
  const custom = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const faces: Face[] = numeric ? Array.from({ length: Number(type) }, (_, index) => ({ label: String(index + 1), number: index + 1 })) :
    type === "photos" ? images : (type === "letters" ? [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"] : type === "words" ? vocabulary : custom)
      .map(label => ({ label }));
  const valid = Number.isInteger(Number(count)) && Number(count) >= 1 && Number(count) <= 12 &&
    faces.length >= 2 && faces.length <= 60 && faces.every(face => face.label.length <= 120);
  const current = history.at(-1);
  function roll() {
    if (!valid || pending.current !== null) return;
    const picked = rollDice(defaultRandomSource, faces, Number(count));
    const total = numeric ? picked.reduce((sum, face) => sum + (face.number ?? 0), 0) : null;
    setBusy(true);
    pending.current = setTimeout(() => {
      pending.current = null;
      setHistory(old => [...old, { faces: picked, total }]);
      setBusy(false);
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 720);
  }
  const view = <div className="classroom-dice stack">
    <div className="classroom-controls">
      <label>Kiểu xúc xắc<select aria-label="Kiểu xúc xắc" value={type} disabled={busy} onChange={event => { setType(event.target.value); setError(""); }}>
        {diceSizes.map(size => <option key={size} value={size}>D{size}</option>)}
        {Object.entries(templates).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <label>Số xúc xắc<input type="number" min={1} max={12} value={count} disabled={busy} onChange={event => setCount(event.target.value)}/></label>
      <button type="button" className="button primary" disabled={busy || !valid}
        onClick={event => { if (event.detail < 2) roll(); }}>Tung xúc xắc</button>
      {busy && <button type="button" className="button" onClick={event => {
        if (event.detail > 1) return;
        if (pending.current !== null) clearTimeout(pending.current);
        pending.current = null;
        setBusy(false);
      }}>Hủy lượt tung</button>}
    </div>
    {type === "custom" && <label>Mỗi dòng một mặt, từ 2 đến 60 mặt<textarea rows={3} value={text} disabled={busy} maxLength={7260}
      onChange={event => setText(event.target.value)}/></label>}
    {type === "photos" && <label>Chọn 2–12 ảnh JPG, PNG hoặc WebP<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy}
      onChange={event => {
        const files = Array.from(event.target.files ?? []);
        if (files.length < 2 || files.length > 12 || files.some(file =>
          file.size > 2_000_000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
          setError("Chọn 2–12 ảnh hợp lệ, mỗi ảnh tối đa 2 MB.");
          return;
        }
        if (urls.current.length + files.length > 60) {
          setError("Xóa lịch sử để thay thêm ảnh.");
          return;
        }
        const added = files.map(file => ({ label: file.name.slice(0, 120), image: URL.createObjectURL(file) }));
        urls.current.push(...added.map(face => face.image));
        setImages(added);
        setError("");
      }}/></label>}
    {error && <p role="alert">{error}</p>}
    <div className="dice-result" role="status" aria-busy={busy}>
      {busy ? <div className="dice-cube" aria-label="Đang tung">⚄</div> : current ?
        current.faces.map((face, index) => <div className="dice-cube" key={index} data-face={face.label}>
          {face.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- Object URLs stay in the current tab.
            <img src={face.image} alt={face.label}/>
          ) : face.label}
        </div>) : <p>{type === "photos" ? "Chọn ảnh để bắt đầu." : "Sẵn sàng tung."}</p>}
      {!busy && current?.total != null && <strong className="dice-total">Tổng {current.total}</strong>}
    </div>
    <details className="classroom-tool-settings">
      <summary>Lịch sử tung</summary>
      <ol className="classroom-score-history">{history.map((entry, index) => <li key={index}>
        {entry.faces.map(face => face.label).join(", ")}{entry.total === null ? "" : ` · Tổng ${entry.total}`}
      </li>)}</ol>
      <button type="button" className="button" disabled={busy || (!history.length && !images.length)} onClick={() => {
        if (!window.confirm("Xóa lịch sử tung và giải phóng các ảnh đã thay?")) return;
        setHistory([]);
        const inUse = new Set(images.map(image => image.image));
        urls.current = urls.current.filter(url => {
          if (inUse.has(url)) return true;
          URL.revokeObjectURL(url);
          return false;
        });
        setError("");
      }}>Xóa lịch sử tung</button>
    </details>
  </div>;
  return standalone ? <PresentationStage>{view}</PresentationStage> : view;
}
