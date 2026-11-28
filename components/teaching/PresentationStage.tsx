"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function PresentationStage({ children }: { children: ReactNode }) {
  const [fullscreen, setFullscreen] = useState(false);
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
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
    if (fullscreen || fallbackOpen) closeButton.current?.focus();
  }, [fullscreen, fallbackOpen]);

  return <>
    <section ref={stage} className="randomizer-stage" aria-label="Sân khấu trình chiếu">
      {!fallbackOpen && children}
      {fullscreen ? <button ref={closeButton} type="button" className="button" onClick={() => void document.exitFullscreen()}>Thoát toàn màn hình</button> :
        <button ref={openButton} type="button" className="button" onClick={async () => {
          try {
            if (stage.current?.requestFullscreen) { await stage.current.requestFullscreen(); return; }
          } catch { /* Use a dialog when native fullscreen is unavailable. */ }
          dialog.current?.showModal();
          setFallbackOpen(true);
        }}>Toàn màn hình</button>}
    </section>
    <dialog ref={dialog} className="randomizer-stage randomizer-dialog" aria-label="Sân khấu toàn màn hình"
      onClose={event => {
        if (event.target !== event.currentTarget) return;
        setFallbackOpen(false);
        openButton.current?.focus();
      }}>
      {fallbackOpen && children}
      <form method="dialog"><button ref={fullscreen ? undefined : closeButton} className="button">Thoát toàn màn hình</button></form>
    </dialog>
  </>;
}
