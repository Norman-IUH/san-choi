"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { createSession, remaining, reset, undo, type RandomizerSession } from "@/lib/randomizer";
import { ParticipantSelector } from "./ParticipantSelector";

const preference = "(prefers-reduced-motion: reduce)";
const openParticipantsOnDesktop = (node: HTMLDetailsElement | null) => {
  if (node) node.open = !window.matchMedia("(max-width: 760px)").matches;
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

export function RandomizerLayout({ classrooms, title = "Chuẩn bị phiên", renderStage, renderSettings, renderHistory, locked }: {
  classrooms: { id: string; name: string }[];
  title?: string;
  renderStage?: (controls: StageControls) => ReactNode;
  renderSettings?: (controls: StageControls) => ReactNode;
  renderHistory?: (controls: StageControls) => ReactNode;
  locked?: boolean;
}) {
  const [session, setSession] = useState(() => createSession([]));
  const [sound, setSound] = useState(false);
  const [reduce, setReduce] = useState(false);
  const prefersReduced = useSyncExternalStore(subscribe, () => window.matchMedia(preference).matches, () => false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const [rosterLoading, setRosterLoading] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const ready = remaining(session);
  useEffect(() => {
    let wasFullscreen = false;
    const sync = () => {
      const isFullscreen = document.fullscreenElement === stage.current;
      setFullscreen(isFullscreen);
      if (wasFullscreen && !isFullscreen) requestAnimationFrame(() => openButton.current?.focus());
      wasFullscreen = isFullscreen;
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  useEffect(() => {
    if (fullscreen) closeButton.current?.focus();
  }, [fullscreen]);

  const reducedMotion = reduce || prefersReduced;
  const controls = { session, setSession, sound, reducedMotion, rosterLoading };
  const presentation = renderStage?.(controls) ?? <div className="randomizer-presentation">
    <p>Người tham gia</p><strong>{ready}</strong>
    <p>{ready ? "Danh sách đã sẵn sàng" : "Thêm hoặc chọn người tham gia để chuẩn bị phiên."}</p>
  </div>;

  const selector = <ParticipantSelector classrooms={classrooms} session={session} setSession={setSession}
    locked={locked} onLoading={setRosterLoading}/>;
  const settings = <fieldset className="stack randomizer-fields" disabled={locked || rosterLoading}>
    <label className="check"><input type="checkbox" checked={sound} onChange={event => setSound(event.target.checked)}/> Âm thanh công cụ</label>
    <label className="check"><input type="checkbox" checked={reduce || prefersReduced} disabled={prefersReduced}
      onChange={event => setReduce(event.target.checked)}/> Giảm chuyển động</label>
    {prefersReduced && <small>Đang dùng cài đặt giảm chuyển động của thiết bị.</small>}
    {renderSettings?.(controls)}
    <div className="inline-actions">
      <button className="button" type="button" disabled={!session.history.length}
        onClick={() => setSession(old => old.history.length ? undo(old) : old)}>{renderSettings ? "Hoàn tác" : "Hoàn tác vắng mặt"}</button>
      <button className="button" type="button" disabled={!session.participants.length && !session.history.length} onClick={() => {
        if (renderSettings && session.history.length && !window.confirm("Đặt lại phiên và xóa toàn bộ lịch sử quay?")) return;
        setSession(old => reset({ ...old, participants: old.participants.map(row => ({ ...row, active: true })) }));
      }}>Đặt lại phiên</button>
    </div>
  </fieldset>;

  return <section id="randomizer-session" className="stack" aria-labelledby="randomizer-session-title"
    data-reduced-motion={reducedMotion} data-sound={sound}>
    <header className="randomizer-session-header"><h2 id="randomizer-session-title">{title}</h2></header>
    <div className="randomizer-workspace">
      {renderSettings ? <details className="wheel-participants" ref={openParticipantsOnDesktop}><summary>Danh sách tham gia</summary>{selector}</details> : selector}
      <div className="stack randomizer-workspace-main">
        <section ref={stage} className="randomizer-stage" aria-label="Sân khấu trình chiếu">
          {!fallbackOpen && presentation}
          {fullscreen ? <button ref={closeButton} type="button" className="button" onClick={() => void document.exitFullscreen()}>Thoát toàn màn hình</button> :
            <button ref={openButton} type="button" className="button" onClick={async () => {
              try {
                if (stage.current?.requestFullscreen) { await stage.current.requestFullscreen(); return; }
              } catch { /* Use the viewport dialog when native fullscreen is unavailable. */ }
              dialog.current?.showModal();
              setFallbackOpen(true);
            }}>Toàn màn hình</button>}
        </section>
        {renderSettings ? <details className="panel wheel-details"><summary>Cài đặt phiên</summary>{settings}</details> :
          <section className="panel stack" aria-labelledby="randomizer-settings"><h3 id="randomizer-settings">Cài đặt phiên</h3>{settings}</section>}
        {renderHistory?.(controls)}
      </div>
    </div>
    <dialog ref={dialog} className="randomizer-stage randomizer-dialog" aria-label="Sân khấu toàn màn hình"
      onClose={() => { setFallbackOpen(false); openButton.current?.focus(); }}>
      {fallbackOpen && presentation}
      <form method="dialog"><button className="button" autoFocus>Thoát toàn màn hình</button></form>
    </dialog>
  </section>;
}
