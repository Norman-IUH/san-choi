"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { available, defaultRandomSource, exclude, MAX_TOTAL_WEIGHT, MAX_WEIGHT, participantWeightSchema, restore, undo,
  type Participant, type RandomizerSession, type SessionEvent } from "@/lib/randomizer";
import { normalizeAngle, planWheelSpin, rotationAt, segmentAt, wheelSegments } from "@/lib/randomizer-wheel";
import { RandomizerLayout, type StageControls } from "./RandomizerLayout";

const palettes = {
  festival: { label: "Lễ hội", colors: ["#ffe27b", "#c9b6ff", "#a3ecc9", "#ffc4a8", "#9cdffc", "#f6add1"] },
  ocean: { label: "Biển xanh", colors: ["#92e3f7", "#b1b4ff", "#b1ebd7", "#daf1a2"] },
  garden: { label: "Vườn hoa", colors: ["#ffce89", "#f4acd3", "#e1efa8", "#c0dfad"] },
};

type Plan = ReturnType<typeof planWheelSpin>;
type Draw = { name: string; remaining: number; excluded: number };
type View = { session: RandomizerSession; segments: Plan["segments"]; angle: number; weightKey: string };
const point = (angle: number, radius: number) => {
  const radians = angle * Math.PI / 180;
  return [160 + radius * Math.sin(radians), 160 - radius * Math.cos(radians)];
};

function WheelFace({ segments, colors, rotor, angle }: {
  segments: Plan["segments"]; colors: readonly string[]; rotor: (node: SVGGElement | null) => void; angle: number;
}) {
  return <svg className="wheel-face" viewBox="0 0 320 320" aria-hidden="true">
    <circle cx="160" cy="160" r="147" fill="#21193e" stroke="#eee1ff" strokeWidth="5"/>
    <g ref={rotor} style={{ transform: `rotate(${angle}deg)` }}>
      {!segments.length && <circle cx="160" cy="160" r="137" fill="#51427e" stroke="#a395cb" strokeDasharray="3 7"/>}
      {segments.map(({ participant, start, end, midpoint }, index) => {
        const color = colors[index === segments.length - 1 && index % colors.length === 0 && index > 0 ? 1 : index % colors.length];
        const span = end - start;
        const characters = Array.from(participant.name);
        const limit = segments.length === 1 ? 22 : 14;
        const label = characters.length > limit ? characters.slice(0, limit - 1).join("") + "…" : participant.name;
        const [x, y] = point(midpoint, segments.length === 1 ? 61 : 88);
        const flip = midpoint > 180;
        return <g key={participant.id} data-segment-id={participant.id}>
          <title>{participant.name}</title>
          {span === 360 ? <circle cx="160" cy="160" r="138" fill={color}/> :
            <path fill={color} d={`M160 160 L${point(start, 138).join(" ")} A138 138 0 ${span > 180 ? 1 : 0} 1 ${point(end, 138).join(" ")} Z`}/>}
          {span >= 12 && <text x={x} y={y} dominantBaseline="central" textAnchor="middle" fill="#262041"
            fontSize={segments.length === 1 ? 15 : 11} fontWeight="800"
            transform={`rotate(${segments.length === 1 ? -midpoint : midpoint + (flip ? 90 : -90)} ${x} ${y})`}>{label}</text>}
        </g>;
      })}
    </g>
    <circle cx="160" cy="160" r="24" fill="#21193e" stroke="#fff3dc" strokeWidth="3"/>
    <circle cx="160" cy="160" r="6" fill="#ffe27b"/>
    <path className="wheel-needle" d="M145 6 Q160 0 175 6 L163 32 Q160 38 157 32 Z" fill="#ffe27b" stroke="#21193e" strokeWidth="3"/>
  </svg>;
}

function WinnerDialog({ winner, confetti, close, choose, returnFocus }: {
  winner: Participant; confetti: boolean; close: () => void;
  choose: (action: "keep" | "remove" | "undo") => void;
  returnFocus: RefObject<HTMLDivElement | null>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    closeButton.current?.focus();
    const closeOnExit = () => {
      if (!document.fullscreenElement) dialog.current?.close();
    };
    const wasFullscreen = Boolean(document.fullscreenElement);
    if (wasFullscreen) document.addEventListener("fullscreenchange", closeOnExit);
    return () => document.removeEventListener("fullscreenchange", closeOnExit);
  }, []);
  return <dialog ref={dialog} className="wheel-winner" aria-labelledby="wheel-winner-title" data-winner-id={winner.id}
    onKeyDown={event => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      dialog.current?.close();
    }}
    onCancel={event => {
      event.preventDefault();
      event.stopPropagation();
      dialog.current?.close();
    }}
    onClose={event => {
      event.stopPropagation();
      close();
      requestAnimationFrame(() => returnFocus.current?.focus());
    }}>
    {confetti && <div className="wheel-confetti" aria-hidden="true">{Array.from({ length: 12 }, (_, index) =>
      <i key={index} style={{ left: `${4 + index * 8}%`, animationDelay: `${index % 4 * 75}ms`,
        background: palettes.festival.colors[index % 6] }}/>)}</div>}
    <p>Người được chọn</p>
    <h3 id="wheel-winner-title">{winner.name}</h3>
    <div className="inline-actions">
      <button type="button" className="button primary" onClick={() => { choose("keep"); dialog.current?.close(); }}>Giữ lại</button>
      <button type="button" className="button" onClick={() => { choose("remove"); dialog.current?.close(); }}>Loại khỏi lượt sau</button>
      <button type="button" className="button" onClick={() => { choose("undo"); dialog.current?.close(); }}>Hoàn tác lượt quay</button>
    </div>
    <form method="dialog"><button ref={closeButton} className="button">Đóng kết quả</button></form>
  </dialog>;
}

export function RandomizerWheel({ classrooms, embedded }: { classrooms: { id: string; name: string }[]; embedded?: boolean }) {
  const [duration, setDuration] = useState(5);
  const [confetti, setConfetti] = useState(false);
  const [palette, setPalette] = useState<keyof typeof palettes>("festival");
  const [weighted, setWeighted] = useState(false);
  const [replacement, setReplacement] = useState(false);
  const [weights, setWeights] = useState<Record<string, string>>({});
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<Participant | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [draws, setDraws] = useState(new Map<SessionEvent, Draw>());
  const [announcement, setAnnouncement] = useState("");
  const rotor = useRef<SVGGElement | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const pending = useRef<{ cancel: () => void; finish: () => void } | null>(null);
  const resultOpen = useRef(false);
  const attachRotor = (node: SVGGElement | null) => {
    rotor.current = node;
    if (node && pending.current) node.style.transform = `rotate(${angle.current}deg)`;
  };
  useEffect(() => () => pending.current?.cancel(), []);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      if (media.matches) pending.current?.finish();
    };
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);

  const weightValue = (person: Participant) => weights[person.id] ?? String(person.weight ?? 1);
  const displayName = (person: Participant, roster: readonly Participant[]) => {
    const duplicates = roster.filter(row => row.name === person.name);
    return duplicates.length > 1 ? `${person.name} · ${duplicates.findIndex(row => row.id === person.id) + 1}` : person.name;
  };

  function renderStage({ session, setSession, sound, reducedMotion, rosterLoading }: StageControls) {
    const candidates = available(session);
    const ready = candidates.length;
    const configured = candidates.map(person => ({ ...person, weight: Number(weightValue(person)) }));
    const invalidWeight = weighted && configured.some(person => !participantWeightSchema.safeParse(person.weight).success);
    const overWeight = weighted && !invalidWeight && configured.reduce((sum, person) => sum + person.weight, 0) > MAX_TOTAL_WEIGHT;
    const invalid = invalidWeight || overWeight;
    const weightKey = weighted ? session.participants.map(weightValue).join(",") : "uniform";
    const shown = view?.session === session && view.weightKey === weightKey ? view : null;
    const segments = shown?.segments ?? wheelSegments(invalid || !weighted ? candidates : configured, weighted && !invalid);
    const pointerId = segmentAt(segments, -(shown?.angle ?? 0))?.participant.id;

    function spin() {
      if (!ready || invalid || rosterLoading || pending.current || resultOpen.current) return;
      const snapshot = weighted ? { ...session, participants: configured } : session;
      const startAngle = shown?.angle ?? 0;
      const plan = planWheelSpin(defaultRandomSource, snapshot, { replacement, weighted }, startAngle);
      const milliseconds = duration * 1000;
      const startTime = performance.now();
      let frame = 0;
      let audio: AudioContext | undefined;
      let lastSegment = pointerId;
      let lastTick = 0;
      angle.current = startAngle;
      if (sound && !reducedMotion) {
        try {
          audio = new AudioContext();
          void audio.resume().catch(() => {});
        } catch { /* Sound is optional on devices without Web Audio. */ }
      }
      function cleanup() {
        cancelAnimationFrame(frame);
        if (audio) void audio.close().catch(() => {});
        pending.current = null;
      }
      function finish() {
        const settled = plan.settle(true);
        if (!settled) return;
        cleanup();
        const next = { ...settled, participants: session.participants };
        const name = displayName(plan.winner, session.participants);
        const event = next.history[next.history.length - 1];
        const stopAngle = normalizeAngle(plan.stop);
        if (rotor.current) rotor.current.style.transform = `rotate(${stopAngle}deg)`;
        resultOpen.current = true;
        setDraws(old => new Map([...old].filter(([key]) => session.history.includes(key)).concat(
          [[event, { name, remaining: available(next).length, excluded: next.excluded.size }]],
        )));
        setView({ session: next, segments: plan.segments, angle: stopAngle, weightKey });
        setSession(next);
        setWinner({ ...plan.winner, name });
        setSpinning(false);
        setAnnouncement(`Đã chọn ${name}.`);
      }
      function tick(now: number) {
        if (now - startTime >= milliseconds) { finish(); return; }
        angle.current = rotationAt(startAngle, plan.stop, now - startTime, milliseconds);
        const node = rotor.current;
        if (node) node.style.transform = `rotate(${angle.current}deg)`;
        const current = segmentAt(plan.segments, -angle.current)?.participant.id;
        if (current !== lastSegment) {
          lastSegment = current;
          if (audio?.state === "running" && !document.hidden && now - lastTick > 65) {
            lastTick = now;
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();
            oscillator.frequency.value = 310;
            gain.gain.setValueAtTime(0.13, audio.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.045);
            oscillator.connect(gain).connect(audio.destination);
            oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
            oscillator.start();
            oscillator.stop(audio.currentTime + 0.05);
          }
        }
        frame = requestAnimationFrame(tick);
      }
      pending.current = { finish, cancel() { plan.settle(false); cleanup(); } };
      if (reducedMotion) { finish(); return; }
      setView({ session, segments: plan.segments, angle: startAngle, weightKey });
      setSpinning(true);
      setAnnouncement("Đang quay.");
      frame = requestAnimationFrame(tick);
    }

    return <div className="wheel-stage" ref={stage} tabIndex={-1} data-spinning={spinning} data-pointer-id={spinning ? undefined : pointerId}>
      <WheelFace segments={segments} colors={palettes[palette].colors} rotor={attachRotor} angle={shown?.angle ?? 0}/>
      <div className="wheel-stage-actions">
        <button className="button wheel-spin" type="button" disabled={!ready || spinning || invalid || rosterLoading || Boolean(winner)}
          onClick={spin}>{spinning ? "Đang quay…" : "Quay vòng"}</button>
        {spinning && <button className="button" type="button" onClick={() => {
          pending.current?.cancel();
          if (rotor.current) rotor.current.style.transform = `rotate(${shown?.angle ?? 0}deg)`;
          setSpinning(false);
          setAnnouncement("Đã hủy lượt quay.");
          stage.current?.focus();
        }}>Hủy lượt quay</button>}
        <p>{ready ? `${ready} người có thể được chọn` : session.participants.length
          ? "Hết người để quay. Khôi phục người tham gia hoặc đặt lại phiên."
          : "Thêm người tham gia để bắt đầu."}</p>
        {invalid && <p role="alert">{invalidWeight ? `Trọng số phải là số nguyên từ 1 đến ${MAX_WEIGHT}.` : "Tổng trọng số vượt giới hạn."}</p>}
      </div>
      <span className="wheel-sr" role="status">{announcement}</span>
      {winner && <WinnerDialog winner={winner} confetti={confetti && !reducedMotion} returnFocus={stage}
        close={() => {
          if (shown && shown.segments.length !== ready) setView(null);
          resultOpen.current = false;
          setWinner(null);
        }}
        choose={action => {
          setSession(old => {
            if (action === "undo") return undo(old);
            const excluded = old.excluded.has(winner.id);
            if (action === "keep" && excluded) return restore(old, winner.id);
            if (action === "remove" && !excluded) return exclude(old, winner.id);
            return old;
          });
        }}/>}
    </div>;
  }

  return <RandomizerLayout classrooms={classrooms} title="Phiên vòng quay" embedded={embedded} locked={spinning || Boolean(winner)} renderStage={renderStage}
    renderSettings={({ session }) => <>
      <label>Thời lượng quay<select value={duration} onChange={event => setDuration(Number(event.target.value))}>
        {Array.from({ length: 13 }, (_, index) => index + 3).map(seconds =>
          <option key={seconds} value={seconds}>{seconds} giây</option>)}
      </select></label>
      <label>Màu phân đoạn<select value={palette} onChange={event => setPalette(event.target.value as keyof typeof palettes)}>
        {Object.entries(palettes).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
      </select></label>
      <label>Xác suất chọn<select value={weighted ? "weighted" : "uniform"} onChange={event => setWeighted(event.target.value === "weighted")}>
        <option value="uniform">Đồng xác suất</option><option value="weighted">Theo trọng số</option>
      </select></label>
      <label className="check"><input type="checkbox" checked={replacement} onChange={event => setReplacement(event.target.checked)}/> Chọn có hoàn lại</label>
      <label className="check"><input type="checkbox" checked={confetti} onChange={event => setConfetti(event.target.checked)}/> Hiệu ứng giấy màu</label>
      {weighted && <>
        <small>Phân đoạn rộng hơn có xác suất cao hơn. Mọi phân đoạn đều tham gia, kể cả khi tên quá nhỏ để hiển thị.</small>
        <ul className="wheel-weights">
          {session.participants.map(person => <li key={person.id}>
            <label>{displayName(person, session.participants)}<input type="number" min={1} max={MAX_WEIGHT} step={1}
              aria-label={`Trọng số ${displayName(person, session.participants)}`}
              aria-invalid={!participantWeightSchema.safeParse(Number(weightValue(person))).success}
              value={weightValue(person)} onChange={event => setWeights(old => ({ ...old, [person.id]: event.target.value }))}/></label>
          </li>)}
        </ul>
      </>}
    </>}
    renderHistory={({ session, setSession }) => <details className="panel wheel-details">
      <summary>Lịch sử phiên</summary>
      <p>{available(session).length} còn lại · {session.excluded.size} bị loại khỏi lượt sau</p>
      <ol className="wheel-history">
        {session.history.flatMap(event => {
          const draw = draws.get(event);
          return draw ? [draw] : [];
        }).map((draw, index) => <li key={index}><strong>{draw.name}</strong> · {draw.remaining} còn lại · {draw.excluded} bị loại</li>)}
      </ol>
      {session.participants.filter(person => session.excluded.has(person.id)).map(person =>
        <button key={person.id} type="button" className="button" disabled={spinning || Boolean(winner)}
          onClick={() => setSession(old => restore(old, person.id))}>Khôi phục {displayName(person, session.participants)}</button>)}
    </details>}/>;
}
