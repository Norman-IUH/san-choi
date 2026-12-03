"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { downloadCsv } from "@/lib/download-csv";
import { available, defaultRandomSource } from "@/lib/randomizer";
import { arrangeTeams, swapMembers, teamColors, teamIcons, type ClassroomTeam } from "@/lib/randomizer/team-editor";
import { RandomizerLayout, type StageControls } from "./RandomizerLayout";
import { useTeamHandoff } from "@/components/teaching/TeamHandoff";
import { playClassroomTone } from "@/lib/classroom-signals";

export function TeamGenerator({ classrooms }: { classrooms: { id: string; name: string }[] }) {
  const router = useRouter();
  const handoff = useTeamHandoff();
  const [mode, setMode] = useState<"teams" | "size">("teams");
  const [value, setValue] = useState("2");
  const [teams, setTeams] = useState<ClassroomTeam[]>([]);
  const [locks, setLocks] = useState(new Set<string>());
  const [selected, setSelected] = useState("");
  const [target, setTarget] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const closeAudio = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => closeAudio.current?.(), []);

  function renderStage({ session, rosterLoading, sound }: StageControls) {
    const roster = available(session);
    const names = new Map(roster.map((row, index) => [row.id, `${index + 1}. ${row.name}`]));
    const valid = teams.length > 0 && teams.flatMap(team => team.members).length === roster.length &&
      teams.every(team => team.members.every(id => names.has(id)));
    const current = valid ? teams : [];
    const unlocked = current.filter(team => !team.locked).flatMap(team => team.members.filter(id => !locks.has(id)));
    const sourceTeam = current.find(team => team.members.includes(selected));
    const targets = unlocked.filter(id => !sourceTeam?.members.includes(id));
    const rows = current.flatMap(team => team.members.map(id => [team.name, names.get(id) ?? ""]));
    function edit(index: number, data: Partial<ClassroomTeam>) {
      setTeams(old => old.map((team, i) => i === index ? { ...team, ...data } : team));
    }
    return <div className="team-generator stack">
      <div className="team-controls">
        <label>Chia theo<select value={mode} onChange={event => setMode(event.target.value === "size" ? "size" : "teams")}>
          <option value="teams">Số đội</option><option value="size">Số người tối đa mỗi đội</option>
        </select></label>
        <label>{mode === "teams" ? "Số đội" : "Số người mỗi đội"}<input type="number" min={1} max={roster.length || 1}
          value={value} onChange={event => setValue(event.target.value)}/></label>
        <button type="button" className="button primary" disabled={!roster.length || rosterLoading} onClick={() => {
          setError("");
          setNotice("");
          try {
            setTeams(arrangeTeams(defaultRandomSource, roster, Number(value), mode === "size", teams, locks));
            setSelected("");
            setTarget("");
            if (sound) {
              closeAudio.current?.();
              closeAudio.current = playClassroomTone([440, 587]);
            }
          } catch (failure) { setError(failure instanceof Error ? failure.message : "Chưa chia được đội."); }
        }}>{valid ? "Chia lại" : "Chia nhóm"}</button>
        {teams.length > 0 && <button type="button" className="button" onClick={() => {
          if (!window.confirm("Xóa các đội đã chia và mở tất cả khóa?")) return;
          setTeams([]); setLocks(new Set()); setSelected(""); setTarget(""); setError(""); setNotice("");
        }}>Xóa các đội</button>}
      </div>
      {teams.length > 0 && !valid && <p role="status">Danh sách tham gia đã đổi. Hãy chia lại để cập nhật đội.</p>}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {valid && <>
        <div className="team-export inline-actions">
          <button type="button" className="button" onClick={async () => {
            try { await navigator.clipboard.writeText(rows.map(row => row.join(" · ")).join("\n")); setNotice("Đã sao chép danh sách đội."); }
            catch { setNotice("Chưa sao chép được. Bạn có thể tải CSV."); }
          }}>Sao chép</button>
          <button type="button" className="button" onClick={() =>
            downloadCsv("san-choi-chia-nhom.csv", [["Đội", "Người tham gia"], ...rows])}>Tải CSV</button>
          <button type="button" className="button" onClick={() => window.print()}>In nhóm</button>
          <button type="button" className="button" onClick={() => {
            handoff.send(current.map(team => ({ id: crypto.randomUUID(), name: team.name.trim() || "Đội",
              color: team.color, icon: team.icon, score: 0 })));
            router.push("/teaching/tools/scoreboard");
          }}>Chuyển sang bảng điểm</button>
        </div>
        <div className="team-controls team-swap">
          <label>Thành viên thứ nhất<select value={selected} onChange={event => { setSelected(event.target.value); setTarget(""); }}>
            <option value="">Chọn thành viên</option>{unlocked.map(id => <option key={id} value={id}>{names.get(id)}</option>)}
          </select></label>
          <label>Đổi với<select value={target} onChange={event => setTarget(event.target.value)} disabled={!selected}>
            <option value="">Chọn người ở đội khác</option>{targets.map(id => <option key={id} value={id}>{names.get(id)}</option>)}
          </select></label>
          <button type="button" className="button" disabled={!selected || !targets.includes(target)} onClick={() => {
            setTeams(old => swapMembers(old, selected, target, locks)); setSelected(""); setTarget("");
          }}>Đổi thành viên</button>
        </div>
        <div className="team-grid">{current.map((team, index) => <section className="team-sheet" key={index}
          style={{ borderTopColor: team.color }} aria-label={team.name}>
          <h3>{team.icon} {team.name}</h3>
          <details><summary>Tùy chỉnh đội</summary>
            <label>Tên đội {index + 1}<input value={team.name} maxLength={60} onChange={event => edit(index, { name: event.target.value })}
              onBlur={() => { if (!team.name.trim()) edit(index, { name: `Đội ${index + 1}` }); }}/></label>
            <label>Màu đội {index + 1}<select value={team.color} onChange={event => edit(index, { color: event.target.value })}>
              {teamColors.map((color, i) => <option key={color} value={color}>{["Tím", "Lục", "Hồng", "Lam", "Nâu", "Chàm"][i]}</option>)}
            </select></label>
            <label>Biểu tượng đội {index + 1}<select value={team.icon} onChange={event => edit(index, { icon: event.target.value })}>
              {teamIcons.map(icon => <option key={icon}>{icon}</option>)}
            </select></label>
            <label className="check"><input type="checkbox" checked={team.locked} onChange={event => edit(index, { locked: event.target.checked })}/> Khóa đội</label>
          </details>
          <ul>{team.members.map(id => <li key={id} data-team-member={id}><span>{names.get(id)}</span>
            <label className="check"><input type="checkbox" checked={locks.has(id)} disabled={team.locked}
              aria-label={`Khóa ${names.get(id)}`} onChange={event => {
                const next = new Set(locks);
                if (event.target.checked) next.add(id); else next.delete(id);
                setLocks(next);
              }}/> Khóa</label></li>)}</ul>
        </section>)}</div>
      </>}
    </div>;
  }
  return <RandomizerLayout classrooms={classrooms} title="Phiên chia nhóm" renderStage={renderStage} renderSettings={() => null}
    effectControls="sound"/>;
}
