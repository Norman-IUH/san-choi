"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { adjustClock, clockValue, timeLabel, type ClassroomClock } from "@/lib/classroom-clock";
import { PresentationStage } from "./PresentationStage";

const minute = 60_000;
const presets = [1, 3, 5, 10, 15, 25];
const modes = { countdown: "Đếm ngược", stopwatch: "Bấm giờ", pomodoro: "Pomodoro" };

export function ClassroomTimer({ standalone = true }: { standalone?: boolean }) {
  const [mode, setMode] = useState<keyof typeof modes>("countdown");
  const [minutes, setMinutes] = useState("5");
  const [rest, setRest] = useState("5");
  const [isRest, setRestPhase] = useState(false);
  const [clock, setClock] = useState<ClassroomClock>({ held: 5 * minute, startedAt: null });
  const [display, setDisplay] = useState(5 * minute);
  const [message, setMessage] = useState("");
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const direction = mode === "stopwatch" ? 1 : -1;
  const valid = (value: string) => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 180;
  const baseline = direction === 1 ? 0 : (Number(isRest ? rest : minutes) || 0) * minute;
  const ticking = clock.startedAt !== null;
  const progress = direction === 1 ? (display % minute) / minute : Math.min(1, display / Math.max(1, baseline));
  function closeAudio() {
    if (audio.current) void audio.current.close().catch(() => {});
    audio.current = null;
  }
  useEffect(() => closeAudio, []);
  useEffect(() => {
    if (clock.startedAt === null) return;
    let finished = false;
    const sync = () => {
      if (finished) return;
      const elapsed = clockValue(clock, performance.now(), direction);
      setDisplay(elapsed);
      if (direction === 1 || elapsed > 0) return;
      finished = true;
      const context = audio.current;
      if (sound && context?.state === "running") {
        const bell = context.createOscillator();
        const volume = context.createGain();
        bell.frequency.setValueAtTime(523, context.currentTime);
        bell.frequency.setValueAtTime(784, context.currentTime + .25);
        volume.gain.setValueAtTime(.13, context.currentTime);
        volume.gain.exponentialRampToValueAtTime(.001, context.currentTime + .6);
        bell.connect(volume).connect(context.destination);
        bell.start();
        bell.stop(context.currentTime + .6);
      }
      if (mode === "pomodoro") {
        const next = Number(isRest ? minutes : rest) * minute;
        setRestPhase(!isRest);
        setClock({ held: next, startedAt: null });
        setDisplay(next);
        setMessage(isRest ? "Hết giờ nghỉ. Sẵn sàng tập trung." : "Hết phiên tập trung. Sẵn sàng nghỉ.");
      } else {
        setClock({ held: 0, startedAt: null });
        setMessage("Hết giờ.");
      }
    };
    const timer = setInterval(sync, 125);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [clock, direction, isRest, minutes, mode, rest, sound]);

  function reset(value: number) {
    setClock({ held: value, startedAt: null });
    setDisplay(value);
    setMessage("");
  }

  const view = <div className="classroom-timer stack">
    <div className="classroom-time-ring" style={{ "--remaining": `${progress * 100}%` } as CSSProperties}>
      <div>
        <p>{mode === "pomodoro" ? isRest ? "Giờ nghỉ" : "Tập trung" : modes[mode]}</p>
        <strong role="timer" aria-label="Thời gian">{timeLabel(display, direction === 1 ? "down" : "up")}</strong>
      </div>
    </div>
    <p className="classroom-clock-message" role="status">{message}</p>
    <div className="classroom-controls">
      <button className="button primary" type="button" disabled={direction === -1 && (!valid(minutes) || (mode === "pomodoro" && !valid(rest)) || (!ticking && display === 0))}
        onClick={() => {
          const now = performance.now();
          if (ticking) {
            const held = clockValue(clock, now, direction);
            setClock({ held, startedAt: null });
            setDisplay(held);
            return;
          }
          if (sound && !audio.current) {
            try {
              audio.current = new AudioContext();
              void audio.current.resume().catch(closeAudio);
            } catch { /* Optional sound. */ }
          }
          setMessage("");
          setClock({ ...clock, startedAt: now });
        }}>{ticking ? "Tạm dừng" : clock.held === baseline ? "Bắt đầu" : "Tiếp tục"}</button>
      <button className="button" type="button" onClick={() => reset(baseline)}>Đặt lại</button>
      {([-1, 1] as const).map(step => <button key={step} className="button" type="button" onClick={() => {
        const next = adjustClock(clock, performance.now(), direction, step * minute);
        setClock(next);
        setDisplay(next.held);
        setMessage("");
      }}>{step < 0 ? "−1 phút" : "+1 phút"}</button>)}
    </div>
    <details className="classroom-tool-settings">
      <summary>Cài đặt đồng hồ</summary>
      <div className="classroom-controls">
        <label>Chế độ<select aria-label="Chế độ" value={mode} onChange={event => {
          const next = event.target.value as keyof typeof modes;
          setMode(next);
          setRestPhase(false);
          const time = next === "pomodoro" ? "25" : minutes;
          setMinutes(time);
          reset(next === "stopwatch" ? 0 : Number(time) * minute);
        }}>{Object.entries(modes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        {direction === -1 && <label>{mode === "pomodoro" ? "Tập trung (phút)" : "Số phút"}<input type="number" min={1} max={180}
          value={minutes} aria-invalid={!valid(minutes)} onChange={event => {
            setMinutes(event.target.value);
            if (!isRest) reset(valid(event.target.value) ? Number(event.target.value) * minute : 0);
          }}/></label>}
        {mode === "pomodoro" && <label>Nghỉ (phút)<input type="number" min={1} max={180} value={rest} aria-invalid={!valid(rest)}
          onChange={event => {
            setRest(event.target.value);
            if (isRest) reset(valid(event.target.value) ? Number(event.target.value) * minute : 0);
          }}/></label>}
        <label className="check"><input type="checkbox" checked={sound} onChange={event => {
          setSound(event.target.checked);
          if (!event.target.checked) closeAudio();
        }}/> Chuông báo</label>
      </div>
      {direction === -1 && <div className="classroom-controls">{presets.map(value => <button className="button" type="button" key={value}
        onClick={() => { if (isRest) setRest(String(value)); else setMinutes(String(value)); reset(value * minute); }}>{value} phút</button>)}</div>}
    </details>
  </div>;
  return standalone ? <PresentationStage>{view}</PresentationStage> : view;
}
