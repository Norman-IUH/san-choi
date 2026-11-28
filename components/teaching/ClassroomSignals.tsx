"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { playClassroomTone, signals, type ClassroomSignal } from "@/lib/classroom-signals";
import { PresentationStage } from "./PresentationStage";

export function ClassroomTimeOfDay() {
  const [clock, setClock] = useState("");
  useEffect(() => {
    const format = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const sync = () => setClock(format.format(new Date()));
    sync();
    const timer = setInterval(sync, 1000);
    return () => clearInterval(timer);
  }, []);
  return <time className="classroom-timeofday" aria-label="Giờ hiện tại">{clock}</time>;
}

export function ClassroomSignals({ standalone = true }: { standalone?: boolean }) {
  const [active, setActive] = useState<ClassroomSignal>("quiet");
  const [custom, setCustom] = useState<Partial<Record<ClassroomSignal, { detail?: string; color?: string }>>>({});
  const [sound, setSound] = useState("off");
  const cleanup = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => cleanup.current?.(), []);
  const preset = signals[active];
  const detail = custom[active]?.detail ?? preset.detail;
  const color = custom[active]?.color ?? preset.color;
  const lit = active === "quiet" ? 0 : active === "group" ? 1 : 2;
  const view = <div className="classroom-signals stack">
    <ClassroomTimeOfDay/>
    <div className="signal-lamps" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => <span key={index} data-lit={index === lit} style={{ "--lamp-color": color } as CSSProperties}/>)}
    </div>
    <div className="signal-message" role="status">
      <h2>{preset.title}</h2>
      <p>{detail}</p>
    </div>
    <div className="classroom-controls">{(Object.entries(signals) as [ClassroomSignal, typeof preset][]).map(([key, option]) =>
      <button type="button" className="button" key={key} aria-pressed={key === active} onClick={() => {
        setActive(key);
        cleanup.current?.();
        if (sound !== "off") cleanup.current = playClassroomTone(sound === "double"
          ? [option.frequency, option.frequency * 1.25] : [option.frequency]);
      }}>{option.title}</button>)}</div>
    <details className="classroom-tool-settings">
      <summary>Cài đặt tín hiệu</summary>
      <div className="classroom-controls">
        <label>Thông điệp<input maxLength={140} value={detail}
          onChange={event => setCustom(old => ({ ...old, [active]: { ...old[active], detail: event.target.value } }))}/></label>
        <label>Màu đèn<input type="color" value={color}
          onChange={event => setCustom(old => ({ ...old, [active]: { ...old[active], color: event.target.value } }))}/></label>
        <label>Âm báo<select aria-label="Âm báo" value={sound} onChange={event => {
          setSound(event.target.value);
          if (event.target.value === "off") cleanup.current?.();
        }}><option value="off">Tắt</option><option value="single">Một tiếng</option><option value="double">Hai tiếng</option></select></label>
      </div>
    </details>
  </div>;
  return standalone ? <PresentationStage>{view}</PresentationStage> : view;
}
