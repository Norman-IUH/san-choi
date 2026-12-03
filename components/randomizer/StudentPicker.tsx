"use client";

import { useEffect, useRef, useState } from "react";
import { available, defaultRandomSource, restore, type Participant } from "@/lib/randomizer";
import { callCounts, prepareCall } from "@/lib/randomizer-picker";
import { RandomizerLayout, type StageControls } from "./RandomizerLayout";

const modes = { slot: "Máy quay tên", card: "Thẻ may mắn", instant: "Gọi ngay" };

function playNote() {
  try {
    const context = new AudioContext();
    const note = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime;
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      void context.close().catch(() => {});
    };
    note.frequency.setValueAtTime(392, start);
    note.frequency.setValueAtTime(523, start + .11);
    gain.gain.setValueAtTime(.08, start);
    gain.gain.exponentialRampToValueAtTime(.001, start + .24);
    note.connect(gain).connect(context.destination);
    note.onended = close;
    note.start();
    note.stop(start + .25);
    void context.resume().catch(close);
    return close;
  } catch {
    return undefined;
  }
}

export function StudentPicker({ classrooms, embedded }: { classrooms: { id: string; name: string }[]; embedded?: boolean }) {
  const [mode, setMode] = useState<keyof typeof modes>("slot");
  const [count, setCount] = useState("1");
  const [replacement, setReplacement] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [busy, setBusy] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const soundCleanup = useRef<(() => void) | undefined>(undefined);
  const focusResult = useRef<HTMLDivElement>(null);
  useEffect(() => () => {
    if (pending.current) clearTimeout(pending.current);
    soundCleanup.current?.();
  }, []);

  function renderStage({ session, setSession, sound, reducedMotion, rosterLoading }: StageControls) {
    const ready = available(session).length;
    const max = replacement ? 200 : ready;
    const amount = Number(count);
    const picks = session.history.filter(event => event.type === "pick");
    const last = picks.at(-1);
    const people = new Map(session.participants.map(row => [row.id, row]));
    const name = (row: Participant) => {
      const same = session.participants.filter(person => person.name === row.name);
      return same.length > 1 ? `${row.name} · ${same.findIndex(person => person.id === row.id) + 1}` : row.name;
    };
    const valid = ready > 0 && Number.isInteger(amount) && amount > 0 && amount <= max;
    const cancel = () => {
      if (pending.current) clearTimeout(pending.current);
      pending.current = null;
      soundCleanup.current?.();
      setBusy(false);
    };
    function draw() {
      if (!valid || rosterLoading || pending.current !== null) return;
      const result = prepareCall(defaultRandomSource, session, amount, replacement);
      const delay = reducedMotion || mode === "instant" ? 0 : mode === "slot" ? 1400 : 800;
      setBusy(true);
      setCelebrate(false);
      if (sound) {
        soundCleanup.current?.();
        soundCleanup.current = playNote();
      }
      pending.current = setTimeout(() => {
        pending.current = null;
        setSession(result.session);
        setBusy(false);
        setCelebrate(confetti && !reducedMotion);
        requestAnimationFrame(() => focusResult.current?.focus({ preventScroll: true }));
      }, delay);
    }
    return <div className="picker-stage" data-mode={mode} data-busy={busy}>
      <label>Kiểu gọi<select value={mode} disabled={busy} onChange={event => setMode(event.target.value as keyof typeof modes)}>
        {Object.entries(modes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <div className="picker-display" aria-busy={busy}>
        {busy ? <span className="picker-ticket">Đang chọn…</span> : <div ref={focusResult} tabIndex={-1} role="status" aria-label="Kết quả gọi tên">
          {last ? <ol key={picks.length} className={celebrate ? "picker-celebrate" : undefined}>{last.ids.map((id, index) => {
            const row = people.get(id);
            return <li key={index} data-picked-id={id}>{row ? name(row) : "Đã xóa khỏi danh sách"}</li>;
          })}</ol> : <span className="picker-ticket">{modes[mode]}</span>}
        </div>}
      </div>
      <div className="inline-actions">
        <button type="button" className="button primary" disabled={busy || !valid || rosterLoading}
          onClick={event => { if (event.detail < 2) draw(); }}>Gọi ngẫu nhiên</button>
        {busy && <button type="button" className="button" onClick={event => { if (event.detail < 2) cancel(); }}>Hủy lượt gọi</button>}
      </div>
      <p>{ready ? `${ready} người có thể được gọi` : "Thêm người, khôi phục hoặc đặt lại phiên."}</p>
      {ready > 0 && !valid && <p role="alert">Chọn số lượt từ 1 đến {max}.</p>}
    </div>;
  }

  return <RandomizerLayout title="Phiên gọi tên" classrooms={classrooms} embedded={embedded} locked={busy} renderStage={renderStage}
    renderSettings={() => <>
      <label>Số lượt gọi<input type="number" min={1} max={200} step={1} value={count} onChange={event => setCount(event.target.value)}/></label>
      <label className="check"><input type="checkbox" checked={replacement} onChange={event => setReplacement(event.target.checked)}/> Chọn có hoàn lại</label>
      <label className="check"><input type="checkbox" checked={confetti} onChange={event => setConfetti(event.target.checked)}/> Hiệu ứng giấy màu</label>
    </>}
    renderHistory={({ session, setSession }) => {
      const counts = callCounts(session);
      const names = new Map(session.participants.map((row, index) => [row.id, `${row.name} (#${index + 1})`]));
      return <details className="panel wheel-details">
        <summary>Lịch sử phiên</summary>
        <p>{session.participants.filter(row => counts.has(row.id)).length} đã gọi · {session.participants.filter(row => !counts.has(row.id)).length} chưa gọi</p>
        <ol className="wheel-history" aria-label="Các lượt gọi">
          {session.history.filter(event => event.type === "pick").map((event, index) =>
            <li key={index}>{event.ids.map(id => names.get(id) ?? "Đã xóa khỏi danh sách").join(", ")}</li>)}
        </ol>
        <ul className="wheel-history" aria-label="Số lần được gọi">{session.participants.map(row =>
          <li key={row.id}>{names.get(row.id)} · {counts.get(row.id) ?? 0} lần
            {session.excluded.has(row.id) && <button type="button" className="button" disabled={busy}
              onClick={() => setSession(old => restore(old, row.id))}>Khôi phục {names.get(row.id)}</button>}</li>)}</ul>
      </details>;
    }}/>;
}
