"use client";
import { bundledAudioUrl } from "@/lib/audio-url";

import { useRef, useState } from "react";

export function PronunciationAudio({ clips }: { clips: { uk: string; us: string; label: string }[] }) {
  const [accent, setAccent] = useState<"uk" | "us">("uk");
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);

  async function play(source: string) {
    const element = audio.current;
    if (!element) return;
    document.querySelectorAll<HTMLAudioElement>("audio[data-pronunciation]").forEach(other => {
      if (other !== element) other.pause();
    });
    setError(false);
    if (element.getAttribute("src") !== source) element.src = source;
    element.currentTime = 0;
    element.playbackRate = slow ? .75 : 1;
    try {
      await element.play();
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === "AbortError")) setError(true);
    }
  }

  return <div className="stack">
    <audio ref={audio} data-pronunciation preload="none" onError={() => setError(true)}/>
    <div className="inline-actions">
      <label>Giọng<select value={accent} onChange={event => {
        audio.current?.pause();
        setError(false);
        setAccent(event.target.value === "us" ? "us" : "uk");
      }}><option value="uk">Anh–Anh</option><option value="us">Anh–Mỹ</option></select></label>
      <label className="checkbox"><input type="checkbox" checked={slow} onChange={event => {
        setSlow(event.target.checked);
        if (audio.current) audio.current.playbackRate = event.target.checked ? .75 : 1;
      }}/> Phát chậm</label>
    </div>
    <div className="inline-actions">
      {clips.map(clip => <button key={clip.label} type="button" className="button" onClick={() => void play(bundledAudioUrl(clip[accent]))}>
        {clip.label}
      </button>)}
      <button className="button" type="button" onClick={() => audio.current?.pause()}>Dừng</button>
    </div>
    {error && <p role="alert">Chưa phát được audio. Hãy thử lại.</p>}
  </div>;
}
