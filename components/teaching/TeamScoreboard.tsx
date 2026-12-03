"use client";

import { useState } from "react";
import { changeScore, rankTeams, undoScore, type Scoreboard } from "@/lib/classroom-scoreboard";
import { teamColors, teamIcons } from "@/lib/randomizer/team-editor";
import { PresentationStage } from "./PresentationStage";
import { useTeamHandoff } from "./TeamHandoff";

export function TeamScoreboard({ standalone = true }: { standalone?: boolean }) {
  const handoff = useTeamHandoff();
  const [board, setBoard] = useState<Scoreboard>(() => ({ teams: handoff.teams, history: [] }));
  const [name, setName] = useState("");
  const [step, setStep] = useState("1");
  const [target, setTarget] = useState("");
  const ranked = rankTeams(board.teams);
  const goal = Number(target);
  const stepValue = Number(step);
  const validStep = Number.isInteger(stepValue) && stepValue >= 1 && stepValue <= 1000;
  const winners = goal > 0 && Number.isInteger(goal) && ranked[0]?.score >= goal
    ? ranked.filter(team => team.score === ranked[0].score) : [];
  const view = <div className="classroom-scoreboard stack">
    <form className="classroom-controls" onSubmit={event => {
      event.preventDefault();
      const clean = name.trim();
      if (!clean || board.teams.length >= 200) return;
      const index = board.teams.length;
      const team = { id: crypto.randomUUID(), name: clean, color: teamColors[index % teamColors.length],
        icon: teamIcons[index % teamIcons.length], score: 0 };
      setBoard(old => ({ ...old, teams: [...old.teams, team] }));
      setName("");
    }}>
      <label>Tên đội mới<input value={name} maxLength={60} onChange={event => setName(event.target.value)}/></label>
      <button type="submit" className="button primary" disabled={!name.trim() || board.teams.length >= 200}>Thêm đội</button>
    </form>
    <div className="classroom-controls">
      <label>Bước điểm<input type="number" min={1} max={1000} value={step} aria-invalid={!validStep} onChange={event => setStep(event.target.value)}/></label>
      <label>Mục tiêu điểm<input type="number" min={1} max={99999} value={target} onChange={event => setTarget(event.target.value)}/></label>
      <button type="button" className="button" disabled={!board.history.length} onClick={() => setBoard(undoScore)}>Hoàn tác điểm</button>
      <button type="button" className="button" disabled={!board.history.length} onClick={() => {
        if (!window.confirm("Đặt lại điểm và xóa lịch sử?")) return;
        setBoard(old => ({ history: [], teams: old.teams.map(team => ({ ...team, score: 0 })) }));
      }}>Đặt lại điểm</button>
    </div>
    {winners.length > 0 && <p className="classroom-win" role="status">✦ Đạt mục tiêu {goal} điểm · {winners.map(team => team.name).join(", ")}</p>}
    <ol className="classroom-score-grid" aria-label="Xếp hạng đội">{ranked.map((team, index) =>
      <li key={team.id} className="classroom-score-card" style={{ borderTopColor: team.color }}>
        <h2>{team.icon} {team.name}</h2>
        <strong aria-label={`Điểm của ${team.name}`}>{team.score}</strong>
        <div className="classroom-controls">
          <button type="button" className="button" aria-label={`Trừ điểm ${team.name}`} disabled={!validStep || team.score === 0}
            onClick={() => setBoard(old => changeScore(old, team.id, -stepValue))}>−{validStep ? stepValue : ""}</button>
          <button type="button" className="button primary" aria-label={`Cộng điểm ${team.name}`} disabled={!validStep || team.score >= 99999}
            onClick={() => setBoard(old => changeScore(old, team.id, stepValue))}>+{validStep ? stepValue : ""}</button>
        </div>
        <details><summary>Tùy chỉnh {team.name}</summary>
          <label>Màu đội {index + 1}<select value={team.color} onChange={event => {
            const color = event.target.value;
            setBoard(old => ({ ...old, teams: old.teams.map(row => row.id === team.id ? { ...row, color } : row) }));
          }}>{teamColors.map((color, i) => <option key={color} value={color}>{["Tím", "Lục", "Hồng", "Lam", "Nâu", "Chàm"][i]}</option>)}</select></label>
          <label>Biểu tượng đội {index + 1}<select value={team.icon} onChange={event => {
            const icon = event.target.value;
            setBoard(old => ({ ...old, teams: old.teams.map(row => row.id === team.id ? { ...row, icon } : row) }));
          }}>{teamIcons.map(icon => <option key={icon}>{icon}</option>)}</select></label>
        </details>
      </li>)}</ol>
    <details className="classroom-tool-settings">
      <summary>Lịch sử điểm</summary>
      <ol className="classroom-score-history">{board.history.map((event, index) => <li key={index}>
        {board.teams.find(row => row.id === event.id)?.name} · {event.before} → {event.after}
      </li>)}</ol>
    </details>
  </div>;
  return standalone ? <PresentationStage>{view}</PresentationStage> : view;
}
