"use client";

import { useRef, useState } from "react";
import samples from "@/lib/voice-lab-samples.json";

export function VoiceLab() {
  const [accent, setAccent] = useState<"uk" | "us">("uk");
  const [speaker, setSpeaker] = useState<"female" | "male">("female");
  const [speed, setSpeed] = useState(1);
  const [activeLabel, setActiveLabel] = useState("");
  const [error, setError] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const voice = samples.voices[accent][speaker];
  const otherVoice = samples.voices[accent][speaker === "female" ? "male" : "female"];

  async function play(caseId: string, voiceId: string, label: string) {
    const audio = player.current;
    if (!audio) return;
    const source = `/audio/voice-lab/v21b/${caseId}-${voiceId}.mp3`;
    setActiveLabel(label);
    setError(false);
    if (audio.getAttribute("src") !== source) audio.src = source;
    audio.currentTime = 0;
    audio.defaultPlaybackRate = speed;
    audio.playbackRate = speed;
    try {
      await audio.play();
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === "AbortError")) setError(true);
    }
  }

  function stop() {
    const audio = player.current;
    audio?.pause();
    if (audio?.hasAttribute("src")) {
      audio.removeAttribute("src");
      audio.load();
    }
    setActiveLabel("");
    setError(false);
  }

  return <>
    <section className="panel stack" aria-label="Điều khiển so sánh">
      <div className="inline-actions">
        <label>Giọng vùng<select value={accent} onChange={event => {
          stop();
          setAccent(event.target.value === "us" ? "us" : "uk");
        }}><option value="uk">Anh–Anh</option><option value="us">Anh–Mỹ</option></select></label>
        <label>Người nói Kokoro<select value={speaker} onChange={event => {
          stop();
          setSpeaker(event.target.value === "male" ? "male" : "female");
        }}><option value="female">Nữ</option><option value="male">Nam</option></select></label>
        <label>Tốc độ phát<select value={speed} onChange={event => {
          const value = Number(event.target.value);
          setSpeed(value);
          if (player.current) {
            player.current.defaultPlaybackRate = value;
            player.current.playbackRate = value;
          }
        }}><option value={.75}>0,75×</option><option value={.9}>0,9×</option><option value={1}>1×</option>
          <option value={1.15}>1,15×</option></select></label>
      </div>
      <p role="status">{activeLabel || "Chọn một mẫu để nghe."}</p>
      <audio ref={player} controls preload="none" aria-label="Trình phát mẫu giọng" onError={() => { if (player.current?.hasAttribute("src")) setError(true); }}/>
      {error && <p role="alert">Không phát được clip. Hãy chọn lại mẫu.</p>}
    </section>
    <div className="template-grid english-media-grid">
      {samples.cases.map(sample => <section className="panel stack" key={sample.id}>
        <h2>{sample.title}</h2>
        {sample.dialogue ? <ol lang="en">{sample.text.map(line => <li key={line}>{line}</li>)}</ol> :
          <p lang="en">{sample.text.join(sample.phonemes ? " · " : " ")}</p>}
        <p className="muted">{sample.note}</p>
        <div className="inline-actions">
          <button type="button" className="button" onClick={() => void play(sample.id, `espeak-${accent}`, `${sample.title} · eSpeak NG`)}>
            Giọng cũ · eSpeak NG
          </button>
          <button type="button" className="button primary" onClick={() => void play(sample.id, voice.id,
            `${sample.title} · ${sample.dialogue ? `${voice.name} + ${otherVoice.name}` : voice.name}`)}>
            {sample.dialogue ? `${voice.name} + ${otherVoice.name}` : voice.name}
          </button>
        </div>
      </section>)}
    </div>
  </>;
}
