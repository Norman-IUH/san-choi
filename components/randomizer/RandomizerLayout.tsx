"use client";

import { useId, useState, useSyncExternalStore, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createSession, remaining, reset, undo, type RandomizerSession } from "@/lib/randomizer";
import { ParticipantSelector } from "./ParticipantSelector";
import { PresentationStage } from "@/components/teaching/PresentationStage";

const preference = "(prefers-reduced-motion: reduce)";
const openParticipantsOnDesktop = (node: HTMLDetailsElement | null) => {
  if (node && !window.matchMedia("(max-width: 760px)").matches) node.open = true;
};
const subscribe = (notify: () => void) => {
  const query = window.matchMedia(preference);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

export type StageControls = {
  session: RandomizerSession;
  setSession: Dispatch<SetStateAction<RandomizerSession>>;
  sound: boolean;
  reducedMotion: boolean;
  rosterLoading: boolean;
};

export function RandomizerLayout({ classrooms, title = "Chuẩn bị phiên", renderStage, renderSettings, renderHistory, locked, embedded,
  effectControls = "motion-and-sound" }: {
  classrooms: { id: string; name: string }[];
  title?: string;
  renderStage?: (controls: StageControls) => ReactNode;
  renderSettings?: (controls: StageControls) => ReactNode;
  renderHistory?: (controls: StageControls) => ReactNode;
  locked?: boolean;
  embedded?: boolean;
  effectControls?: "motion-and-sound" | "sound" | "none";
}) {
  const titleId = useId();
  const [session, setSession] = useState(() => createSession([]));
  const [sound, setSound] = useState(false);
  const [reduce, setReduce] = useState(false);
  const prefersReduced = useSyncExternalStore(subscribe, () => window.matchMedia(preference).matches, () => false);
  const [rosterLoading, setRosterLoading] = useState(false);
  const ready = remaining(session);

  const reducedMotion = reduce || prefersReduced;
  const controls = { session, setSession, sound, reducedMotion, rosterLoading };
  const presentation = renderStage?.(controls) ?? <div className="randomizer-presentation">
    <p>Người tham gia</p><strong>{ready}</strong>
    <p>{ready ? "Danh sách đã sẵn sàng" : "Thêm hoặc chọn người tham gia để chuẩn bị phiên."}</p>
  </div>;

  const selector = <ParticipantSelector classrooms={classrooms} session={session} setSession={setSession}
    locked={locked} onLoading={setRosterLoading}/>;
  const settings = <fieldset className="stack randomizer-fields" disabled={locked || rosterLoading}>
    {effectControls !== "none" && <label className="check"><input type="checkbox" checked={sound}
      onChange={event => setSound(event.target.checked)}/> Âm thanh công cụ</label>}
    {effectControls === "motion-and-sound" && <>
      <label className="check"><input type="checkbox" checked={reduce || prefersReduced} disabled={prefersReduced}
        onChange={event => setReduce(event.target.checked)}/> Giảm chuyển động</label>
      {prefersReduced && <small>Đang dùng cài đặt giảm chuyển động của thiết bị.</small>}
    </>}
    {renderSettings?.(controls)}
    <div className="inline-actions">
      <button className="button" type="button" disabled={!session.history.length}
        onClick={() => setSession(old => old.history.length ? undo(old) : old)}>{renderSettings ? "Hoàn tác" : "Hoàn tác vắng mặt"}</button>
      <button className="button" type="button" disabled={!session.participants.length && !session.history.length} onClick={() => {
        if (renderSettings && session.history.length && !window.confirm("Đặt lại phiên và xóa toàn bộ lịch sử?")) return;
        setSession(old => reset({ ...old, participants: old.participants.map(row => ({ ...row, active: true })) }));
      }}>Đặt lại phiên</button>
    </div>
  </fieldset>;

  return <section id={embedded ? undefined : "randomizer-session"} className="stack" aria-labelledby={titleId}
    data-reduced-motion={reducedMotion} data-sound={sound}>
    <header className="randomizer-session-header"><h2 id={titleId}>{title}</h2></header>
    <div className={embedded ? "stack randomizer-embedded" : "randomizer-workspace"}>
      {renderSettings ? <details className="wheel-participants" ref={openParticipantsOnDesktop} suppressHydrationWarning>
        <summary>Danh sách tham gia</summary>{selector}
      </details> : selector}
      <div className="stack randomizer-workspace-main">
        {embedded ? presentation : <PresentationStage>{presentation}</PresentationStage>}
        {renderSettings ? <details className="panel wheel-details"><summary>Cài đặt phiên</summary>{settings}</details> :
          <section className="panel stack" aria-labelledby="randomizer-settings"><h3 id="randomizer-settings">Cài đặt phiên</h3>{settings}</section>}
        {renderHistory?.(controls)}
      </div>
    </div>
  </section>;
}
