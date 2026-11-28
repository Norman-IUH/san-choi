"use client";

import { useEffect, useRef, useState } from "react";
import { available, defaultRandomSource, exclude } from "@/lib/randomizer";
import { cancelRace, MAX_RACE_SECONDS, MIN_RACE_SECONDS, pauseRace, planRace, raceStandings, RACE_COUNTDOWN,
  resumeRace, startRace, updateRace, type RaceState } from "@/lib/randomizer/race";
import { RandomizerLayout, type StageControls } from "./RandomizerLayout";

const colors = ["#ffd464", "#f49cc4", "#a7e28c", "#ceacff", "#8bdaf4", "#ffac81"];

function Duck({ color }: { color: string }) {
  return <svg viewBox="0 0 84 55" aria-hidden="true" className="classroom-racer">
    <path d="M7 45h24m-21 6h16m28-3h16" fill="none" stroke="#eefaff" strokeWidth="2" strokeLinecap="round"/>
    <path d="M12 27q13 5 25 2c6-5 5-21 18-22 13-1 18 13 12 22 2 12-9 17-26 17C25 46 15 40 12 27Z" fill={color} stroke="#163f50" strokeWidth="2.3"/>
    <path d="M66 22q11-4 15 1-4 8-15 6" fill="#ff985b" stroke="#163f50" strokeWidth="2"/>
    <path d="M25 33q10 13 25 0" fill="none" stroke="#163f50" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="60" cy="17" r="2" fill="#163f50"/>
  </svg>;
}

export function ClassroomRace({ classrooms }: { classrooms: { id: string; name: string }[] }) {
  const [duration, setDuration] = useState(15);
  const [confetti, setConfetti] = useState(false);
  const [state, setState] = useState<RaceState | null>(null);
  const active = useRef<RaceState | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const progressing = state?.phase === "countdown" || state?.phase === "running";
  const locked = progressing || state?.phase === "paused";

  function stopAudio() {
    if (audio.current) void audio.current.close().catch(() => {});
    audio.current = null;
  }

  useEffect(() => stopAudio, []);
  useEffect(() => {
    if (!progressing) return;
    const timer = setInterval(() => {
      const current = active.current;
      if (!current || current.startedAt === null) return;
      const next = updateRace(current, performance.now());
      active.current = next;
      setState(next);
      if (next.phase === "finished" && audio.current?.state === "running") {
        const context = audio.current;
        const note = context.createOscillator();
        const gain = context.createGain();
        note.frequency.setValueAtTime(440, context.currentTime);
        note.frequency.setValueAtTime(660, context.currentTime + .11);
        gain.gain.setValueAtTime(.09, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .24);
        note.connect(gain).connect(context.destination);
        note.onended = () => { if (audio.current === context) stopAudio(); };
        note.start();
        note.stop(context.currentTime + .25);
      } else if (next.phase === "finished") stopAudio();
    }, 50);
    return () => clearInterval(timer);
  }, [progressing]);

  function change(next: RaceState) {
    active.current = next;
    setState(next);
  }

  function renderStage({ session, setSession, sound, reducedMotion, rosterLoading }: StageControls) {
    const roster = available(session);
    const ranked = state ? raceStandings(state) : [];
    const finished = state?.phase === "finished";
    const elapsed = state?.elapsed ?? 0;
    const validDuration = Number.isInteger(duration) && duration >= MIN_RACE_SECONDS && duration <= MAX_RACE_SECONDS;
    const winner = ranked[0];
    const shown = ranked.slice(0, 8).sort((a, b) => a.lane - b.lane);
    const remaining = Math.ceil(Math.max(0, (state?.plan.duration ?? 0) - Math.max(0, elapsed - RACE_COUNTDOWN)) / 1000);
    function begin(replay = false) {
      const current = active.current;
      if (rosterLoading || (current && ["countdown", "running", "paused"].includes(current.phase))) return;
      if (!replay && (!roster.length || !validDuration)) return;
      stopAudio();
      if (sound) {
        try {
          const context = new AudioContext();
          audio.current = context;
          void context.resume().catch(() => { if (audio.current === context) stopAudio(); });
        } catch { /* Optional sound. */ }
      }
      const plan = replay && current ? current.plan : planRace(defaultRandomSource, roster, duration);
      change(startRace(plan, performance.now()));
    }
    return <div className="classroom-race" data-phase={state?.phase ?? "ready"} data-reduced={reducedMotion}>
      <div className="classroom-race-controls">
        <label>Thời lượng (giây)<input type="number" min={5} max={120} value={duration || ""} disabled={locked}
          onChange={event => setDuration(Number(event.target.value))}/></label>
        <button type="button" className="button primary" disabled={locked || rosterLoading || !validDuration || !roster.length}
          onClick={() => begin()}>Bắt đầu cuộc đua</button>
        {progressing && <button type="button" className="button" onClick={() => change(pauseRace(active.current!, performance.now()))}>Tạm dừng</button>}
        {state?.phase === "paused" && <button type="button" className="button" onClick={() => change(resumeRace(active.current!, performance.now()))}>Tiếp tục</button>}
        {locked && <button type="button" className="button" onClick={() => {
          change(cancelRace(active.current!, performance.now()));
          stopAudio();
        }}>Hủy cuộc đua</button>}
        {state && !locked && <button type="button" className="button" disabled={rosterLoading || state.plan.racers.some(row =>
          !roster.some(person => person.id === row.participant.id))}
          onClick={() => begin(true)}>Chơi lại cuộc đua</button>}
      </div>
      <p className="classroom-race-status" role="status">
        {state?.phase === "countdown" ? `Xuất phát sau ${Math.ceil((RACE_COUNTDOWN - elapsed) / 1000)}` :
          state?.phase === "paused" ? "Đã tạm dừng" : state?.phase === "canceled" ? "Đã hủy cuộc đua" :
            finished ? "Đã về đích" : progressing ? `Còn ${remaining} giây` : `${roster.length} người sẵn sàng`}
      </p>
      <div className="classroom-track" aria-label="Đường đua mặt nước">
        {shown.length ? shown.map(row => <div className="classroom-lane" key={row.participant.id}>
          <div className="classroom-lane-racer" style={{ left: `${reducedMotion && !finished ? 0 : row.progress * 100}%` }}>
            <Duck color={colors[row.lane % colors.length]}/>
            <span title={row.participant.name}>{row.lane + 1}. {row.participant.name}</span>
          </div>
        </div>) : <div className="classroom-lane classroom-lane-preview"><Duck color={colors[0]}/></div>}
      </div>
      {ranked.length > 8 && <p>Đường đua theo dõi 8 vị trí đầu. Bảng dưới có đủ {ranked.length} người.</p>}
      {ranked.length > 0 && state?.phase !== "canceled" && <details className="classroom-standings" open>
        <summary>Bảng xếp hạng</summary>
        <ol aria-label="Thứ hạng cuộc đua">{ranked.map(row => <li key={row.participant.id}>
          {row.lane + 1}. {row.participant.name}
        </li>)}</ol>
      </details>}
      {finished && <div className={confetti && !reducedMotion ? "classroom-podium picker-celebrate" : "classroom-podium"}>
        <h3>Bục vinh danh</h3>
        <ol>{ranked.slice(0, 3).map(row => <li key={row.participant.id} data-racer-id={row.participant.id}>
          {row.lane + 1}. {row.participant.name}
        </li>)}</ol>
        <button type="button" className="button" disabled={!roster.some(row => row.id === winner.participant.id)}
          onClick={() => setSession(old => exclude(old, winner.participant.id))}>Loại người thắng khỏi lượt sau</button>
      </div>}
    </div>;
  }

  return <RandomizerLayout classrooms={classrooms} title="Phiên đua vịt" locked={locked} renderStage={renderStage}
    renderSettings={() => <label className="check"><input type="checkbox" checked={confetti}
      onChange={event => setConfetti(event.target.checked)}/> Hiệu ứng giấy màu</label>}/>;
}
