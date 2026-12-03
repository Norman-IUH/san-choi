"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export function PresentationStage({ children, preserveChildren = false }: { children: ReactNode; preserveChildren?: boolean }) {
  const [fullscreen, setFullscreen] = useState(false);
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const fallbackHost = useRef<HTMLDivElement>(null);
  const inlineHost = useRef<HTMLDivElement>(null);
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  const mountHost = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    inlineHost.current = node;
    const content = document.createElement("div");
    content.className = "presentation-content";
    node.append(content);
    setPortal(content);
    return () => content.remove();
  }, []);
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
      {preserveChildren ? <div ref={mountHost} className="presentation-host" hidden={fallbackOpen}/> : !fallbackOpen && children}
      {fullscreen ? <button ref={closeButton} type="button" className="button" onClick={() => void document.exitFullscreen()}>Thoát toàn màn hình</button> :
        <button ref={openButton} type="button" className="button" onClick={async () => {
          try {
            if (stage.current?.requestFullscreen) { await stage.current.requestFullscreen(); return; }
          } catch { /* Use a dialog when native fullscreen is unavailable. */ }
          dialog.current?.showModal();
          if (portal) fallbackHost.current?.append(portal);
          setFallbackOpen(true);
        }}>Toàn màn hình</button>}
    </section>
    <dialog ref={dialog} className="randomizer-stage randomizer-dialog" aria-label="Sân khấu toàn màn hình"
      onClose={event => {
        if (event.target !== event.currentTarget) return;
        if (portal) inlineHost.current?.append(portal);
        setFallbackOpen(false);
        openButton.current?.focus();
      }}>
      {preserveChildren ? <div ref={fallbackHost} className="presentation-host"/> : fallbackOpen && children}
      <form method="dialog"><button ref={fullscreen ? undefined : closeButton} className="button">Thoát toàn màn hình</button></form>
    </dialog>
    {portal && createPortal(children, portal)}
  </>;
}
