"use client";

import { useState, type CSSProperties } from "react";
import { RandomizerLayout, type StageControls } from "@/components/randomizer/RandomizerLayout";
import { arrangeSeats, swapSeats, type Seat } from "@/lib/classroom-seating";
import { downloadCsv } from "@/lib/download-csv";
import { available, defaultRandomSource } from "@/lib/randomizer";

type Plan = { seats: readonly Seat[]; rows: number; columns: number };
const empty: Plan = { seats: [], rows: 0, columns: 0 };

export function SeatingPlanner({ classrooms }: { classrooms: { id: string; name: string }[] }) {
  const [rows, setRows] = useState("3");
  const [columns, setColumns] = useState("4");
  const [layout, setLayout] = useState("rows");
  const [plan, setPlan] = useState(empty);
  const [history, setHistory] = useState<Plan[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  function apply(next: Plan, message: string) {
    setHistory(old => [...old, plan]);
    setPlan(next);
    setSelected(null);
    setStatus(message);
    setError("");
  }

  function renderStage({ session, rosterLoading }: StageControls) {
    const roster = available(session);
    const names = new Map(roster.map((row, index) => [row.id, `${index + 1}. ${row.name}`]));
    const presentName = (seat: Seat) => (seat.id ? names.get(seat.id) : null) ?? "Trống";
    function move(a: number, b: number) {
      const seats = swapSeats(plan.seats, a, b);
      if (seats === plan.seats) { setSelected(null); return; }
      apply({ ...plan, seats }, `Đã đổi chỗ ${a + 1} và ${b + 1}.`);
    }
    const banks = layout === "groups" ? Array.from({ length: Math.ceil(plan.seats.length / 4) }, (_, index) =>
      plan.seats.slice(index * 4, index * 4 + 4)) : [plan.seats];
    return <div className="seating-planner stack">
      <div className="classroom-controls">
        <label>Bố cục<select aria-label="Bố cục" value={layout} onChange={event => setLayout(event.target.value)}>
          <option value="rows">Hàng ngang</option><option value="columns">Cột dọc</option><option value="groups">Nhóm bàn 4 chỗ</option>
        </select></label>
        <label>Số hàng<input type="number" min={1} max={20} value={rows} onChange={event => setRows(event.target.value)}/></label>
        <label>Số cột<input type="number" min={1} max={20} value={columns} onChange={event => setColumns(event.target.value)}/></label>
        <button className="button primary" type="button" disabled={!roster.length || rosterLoading} onClick={() => {
          const r = Number(rows), c = Number(columns);
          try {
            if (![r, c].every(number => Number.isInteger(number) && number >= 1 && number <= 20)) throw Error("Chọn 1–20 hàng và cột.");
            const seats = arrangeSeats(defaultRandomSource, roster.map(row => row.id), r * c, plan.seats);
            apply({ seats, rows: r, columns: c }, `Đã xếp ${roster.length} người vào ${seats.length} chỗ.`);
          } catch (failure) { setError(failure instanceof Error ? failure.message : "Chưa xếp được chỗ."); }
        }}>Xếp chỗ ngẫu nhiên</button>
      </div>
      <div className="classroom-controls seating-actions">
        <button type="button" className="button" disabled={!history.length} onClick={() => {
          const previous = history.at(-1)!;
          setPlan(previous);
          if (previous.rows) { setRows(String(previous.rows)); setColumns(String(previous.columns)); }
          setHistory(old => old.slice(0, -1)); setSelected(null); setError(""); setStatus("Đã hoàn tác.");
        }}>Hoàn tác sơ đồ</button>
        <button type="button" className="button" disabled={!plan.seats.length} onClick={() => {
          if (window.confirm("Xóa sơ đồ và lịch sử xếp chỗ?")) {
            setPlan(empty); setHistory([]); setSelected(null); setError(""); setStatus("Đã xóa sơ đồ.");
          }
        }}>Xóa sơ đồ</button>
        <button type="button" className="button" disabled={!plan.seats.length} onClick={() =>
          downloadCsv("san-choi-so-do-lop.csv", [["Chỗ", "Người tham gia", "Khóa"], ...plan.seats.map((seat, index) =>
            [index + 1, presentName(seat), seat.locked ? "Có" : "Không"])])}>Xuất sơ đồ CSV</button>
        <button type="button" className="button" disabled={!plan.seats.length} onClick={() => window.print()}>In sơ đồ</button>
      </div>
      {status && <p role="status">{status}</p>}
      {error && <p role="alert">{error}</p>}
      {plan.seats.length > 0 && <>
        <p className="seating-front">Bảng lớp</p>
        <div className="seating-scroll" role="region" aria-label="Sơ đồ chỗ ngồi" tabIndex={0}>
          <div className="seating-grid" data-layout={layout}>
            {banks.map((bank, bankIndex) => <section className="seating-bank" key={bankIndex}
              style={{ "--seat-cols": layout === "groups" ? 2 : plan.columns, "--seat-rows": plan.rows } as CSSProperties}>
              {layout === "groups" && <h3>Bàn {bankIndex + 1}</h3>}
              {bank.map((seat, offset) => {
                const index = bankIndex * 4 + offset;
                return <div className="seat-card" key={index} data-seat={index + 1} data-student-id={names.has(seat.id ?? "") ? seat.id : undefined}
                  draggable={!seat.locked} onDragStart={event => event.dataTransfer.setData("application/x-sanch-oseat", String(index))}
                  onDragOver={event => { if (!seat.locked) event.preventDefault(); }}
                  onDrop={event => {
                    event.preventDefault();
                    const raw = event.dataTransfer.getData("application/x-sanch-oseat");
                    if (/^\d+$/.test(raw)) move(Number(raw), index);
                  }}>
                  <button type="button" className="button" aria-pressed={selected === index} disabled={seat.locked}
                    onClick={() => selected === null ? setSelected(index) : move(selected, index)}>
                    Chỗ {index + 1} · {presentName(seat)}
                  </button>
                  <label className="check"><input type="checkbox" checked={seat.locked} aria-label={`Khóa chỗ ${index + 1}`}
                    onChange={event => apply({ ...plan, seats: plan.seats.map((item, i) =>
                      i === index ? { ...item, locked: event.target.checked } : item) },
                    event.target.checked ? `Đã khóa chỗ ${index + 1}.` : `Đã mở khóa chỗ ${index + 1}.`)}/> Khóa</label>
                </div>;
              })}
            </section>)}
          </div>
        </div>
      </>}
    </div>;
  }
  return <RandomizerLayout classrooms={classrooms} title="Phiên xếp chỗ" renderStage={renderStage} renderSettings={() => null}
    effectControls="none"/>;
}
