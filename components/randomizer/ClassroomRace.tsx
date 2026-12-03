"use client";

import { useEffect, useRef, useState } from "react";
import { available, defaultRandomSource, exclude } from "@/lib/randomizer";
import { cancelRace, MAX_RACE_SECONDS, MIN_RACE_SECONDS, pauseRace, planRace, raceLanes, raceRepresentatives, raceStandings, RACE_COUNTDOWN,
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

function Horse({ color }: { color: string }) {
  return <svg viewBox="0 0 84 55" aria-hidden="true" className="classroom-racer">
    <path d="M24 26Q12 20 7 34" fill="none" stroke="#392a32" strokeWidth="5" strokeLinecap="round"/>
    <path d="M18 34q-2-14 17-13h19l4-13 5 5 6-7 3 11 8 8-4 7-13-1q-3 8-12 9H34q-8 0-16-6Z" fill={color} stroke="#392a32" strokeWidth="2.4"/>
    <path className="horse-legs" d="m29 37-7 12h-8m21-9 8 10h6m7-11-4 11h-5m15-13 6 10h7" fill="none" stroke="#392a32" strokeWidth="3" strokeLinecap="round"/>
    <path d="M59 14q-9 7-7 14" fill="none" stroke="#392a32" strokeWidth="4"/>
    <circle cx="69" cy="22" r="1.9" fill="#392a32"/>
  </svg>;
}

export function ClassroomRace({ classrooms, kind = "duck" }: {
  classrooms: { id: string; name: string }[];
  kind?: "duck" | "horse";
}) {
  const [duration, setDuration] = useState(15);
  const [confetti, setConfetti] = useState(false);
  const [teamCount, setTeamCount] = useState(0);
  const [state, setState] = useState<RaceState | null>(null);
  const active = useRef<RaceState | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const progressing = state?.phase === "countdown" || state?.phase === "running";
  const locked = progressing || state?.phase === "paused";
  const Racer = kind === "duck" ? Duck : Horse;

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
    const lanes = state ? raceLanes(state) : [];
    const ranked = raceStandings(lanes);
    const finished = state?.phase === "finished";
    const elapsed = state?.elapsed ?? 0;
    const validDuration = Number.isInteger(duration) && duration >= MIN_RACE_SECONDS && duration <= MAX_RACE_SECONDS;
    const validTeams = teamCount === 0 || (Number.isInteger(teamCount) && teamCount >= 2 && teamCount <= roster.length);
    const winner = ranked[0];
    const remaining = Math.ceil(Math.max(0, (state?.plan.duration ?? 0) - Math.max(0, elapsed - RACE_COUNTDOWN)) / 1000);
    function begin(replay = false) {
      const current = active.current;
      if (rosterLoading || (current && ["countdown", "running", "paused"].includes(current.phase))) return;
      if (!replay && (!roster.length || !validDuration || !validTeams)) return;
      stopAudio();
      if (sound) {
        try {
          const context = new AudioContext();
          audio.current = context;
          void context.resume().catch(() => { if (audio.current === context) stopAudio(); });
        } catch { /* Optional sound. */ }
      }
      const plan = replay && current ? current.plan : planRace(defaultRandomSource, teamCount
        ? raceRepresentatives(defaultRandomSource, roster, teamCount) : roster, duration);
      change(startRace(plan, performance.now()));
    }
    return <div className="classroom-race" data-race={kind} data-phase={state?.phase ?? "ready"} data-reduced={reducedMotion}>
      <div className="classroom-race-controls">
        <label>Thời lượng (giây)<input type="number" min={5} max={120} value={duration || ""} disabled={locked}
          onChange={event => setDuration(Number(event.target.value))}/></label>
        {kind === "horse" && <label>Thi đấu<select value={teamCount ? "teams" : "individual"} disabled={locked}
          onChange={event => setTeamCount(event.target.value === "teams" ? 2 : 0)}>
          <option value="individual">Cá nhân</option><option value="teams">Đại diện đội</option>
        </select></label>}
        {teamCount !== 0 && <label>Số đội<input type="number" min={2} max={roster.length} value={teamCount} disabled={locked}
          onChange={event => setTeamCount(Number(event.target.value) || 1)}/></label>}
        <button type="button" className="button primary" disabled={locked || rosterLoading || !validDuration || !roster.length || !validTeams}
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
      {!validTeams && <p role="alert">Cần ít nhất hai đội. Mỗi đội cần một người đại diện.</p>}
      <p className="classroom-race-status" role="status">
        {state?.phase === "countdown" ? `Xuất phát sau ${Math.ceil((RACE_COUNTDOWN - elapsed) / 1000)}` :
          state?.phase === "paused" ? "Đã tạm dừng" : state?.phase === "canceled" ? "Đã hủy cuộc đua" :
            finished ? "Đã về đích" : progressing ? `Còn ${remaining} giây` : `${roster.length} người sẵn sàng`}
      </p>
      <div className="classroom-track" data-compact={lanes.length > 8}
        role={lanes.length > 20 ? "region" : undefined} tabIndex={lanes.length > 20 ? 0 : undefined}
        aria-label={kind === "duck" ? "Đường đua mặt nước" : "Đường đua nhiều làn"}>
        {lanes.length ? lanes.map(row => <div className="classroom-lane" key={row.participant.id} data-lane-racer={row.participant.id}>
          <span className="classroom-lane-name" title={row.participant.name}>{row.lane + 1}. {row.participant.name}</span>
          <div className="classroom-course">
            <div className="classroom-lane-racer" style={{ transform: `translateX(${reducedMotion && !finished ? 0 : row.progress * 100}%)` }}>
              <Racer color={colors[row.lane % colors.length]}/>
            </div>
          </div>
        </div>) : <div className="classroom-lane classroom-lane-preview"><Racer color={colors[0]}/></div>}
      </div>
      {ranked.length > 0 && state?.phase !== "canceled" && <details className="classroom-standings" open={lanes.length <= 8}>
        <summary>Bảng xếp hạng</summary>
        <ol aria-label="Thứ hạng cuộc đua">{ranked.map(row => <li key={row.participant.id}>
          {row.participant.name} · Làn {row.lane + 1}
        </li>)}</ol>
      </details>}
      {finished && <div className={confetti && !reducedMotion ? "classroom-podium picker-celebrate" : "classroom-podium"}>
        <h3>Bục vinh danh</h3>
        <ol>{ranked.slice(0, 3).map(row => <li key={row.participant.id} data-racer-id={row.participant.id}>
          {row.participant.name} · Làn {row.lane + 1}
        </li>)}</ol>
        <button type="button" className="button" disabled={!roster.some(row => row.id === winner.participant.id)}
          onClick={() => setSession(old => exclude(old, winner.participant.id))}>Loại người thắng khỏi lượt sau</button>
      </div>}
    </div>;
  }

  return <RandomizerLayout classrooms={classrooms} title={kind === "duck" ? "Phiên đua vịt" : "Phiên đua ngựa"} locked={locked} renderStage={renderStage}
    renderSettings={() => <label className="check"><input type="checkbox" checked={confetti}
      onChange={event => setConfetti(event.target.checked)}/> Hiệu ứng giấy màu</label>}/>;
}
