"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { awardPoints, type Reward } from "@/lib/classroom-rewards";
import { playClassroomTone } from "@/lib/classroom-signals";
import { PresentationStage } from "./PresentationStage";
import { useTeamHandoff } from "./TeamHandoff";
import { useClientReady } from "@/components/useClientReady";

const show = {
  confetti: { label: "Giấy màu", icon: "✦" }, burst: { label: "Pháo giấy", icon: "✷" },
  star: { label: "Ngôi sao", icon: "★" }, medal: { label: "Huy chương", icon: "◆" },
};
const sounds = {
  welcome: { label: "Bắt đầu", notes: [440, 554] }, correct: { label: "Tuyệt vời", notes: [523, 659, 784] },
  break: { label: "Đến giờ nghỉ", notes: [659, 523, 392] },
};

export function ClassroomRewards() {
  const ready = useClientReady();
  const handoff = useTeamHandoff();
  const [rewards, setRewards] = useState<readonly Reward[]>(() => handoff.teams.map(team => ({
    id: team.id, name: team.name, category: "team", points: 0,
  })));
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Reward["category"]>("person");
  const [points, setPoints] = useState("1");
  const [effect, setEffect] = useState<keyof typeof show>("star");
  const [enabled, setEnabled] = useState(false);
  const [audio, setAudio] = useState(false);
  const [celebration, setCelebration] = useState<{ name: string; kind: keyof typeof show; id: number } | null>(null);
  const [present, setPresent] = useState(false);
  const cleanup = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => cleanup.current?.(), []);
  const valid = Number.isInteger(Number(points)) && Number(points) >= 1 && Number(points) <= 20;
  function cheer(label: string, kind: keyof typeof show) {
    setCelebration(old => ({ name: label, kind, id: (old?.id ?? 0) + 1 }));
  }
  return <PresentationStage>
    <div className="classroom-rewards stack">
      <button className="button" type="button" onClick={() => setPresent(value => !value)}>{present ? "Mở điều khiển" : "Chỉ trình chiếu lời khen"}</button>
      <div className="reward-display" role="status">
        {celebration ? <div key={celebration.id} className="reward-celebration" data-effect={enabled ? celebration.kind : "off"}>
          <span className="reward-mark" aria-hidden="true">{show[celebration.kind].icon}</span>
          <strong>{celebration.name}</strong>
          {enabled && (celebration.kind === "confetti" || celebration.kind === "burst") &&
            <div className="reward-particles" aria-hidden="true">{Array.from({ length: 15 }, (_, index) => <i key={index}
              style={{ "--particle": index, background: ["#ffd26d", "#e2a7e8", "#9fe6a9", "#8de8ef"][index % 4] } as CSSProperties}/>)}</div>}
        </div> : <p>Chọn hiệu ứng hoặc khen một người tham gia.</p>}
      </div>
      {!present && <>
        <div className="classroom-controls">
          <label>Hiệu ứng<select aria-label="Hiệu ứng" value={effect} onChange={event => setEffect(event.target.value as keyof typeof show)}>
            {Object.entries(show).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
          </select></label>
          <label className="check"><input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)}/> Bật chuyển động</label>
          <button className="button" type="button" onClick={() => cheer("Cả lớp làm tốt lắm!", effect)}>Chúc mừng cả lớp</button>
          <button className="button" type="button" disabled={!celebration} onClick={() => setCelebration(null)}>Ẩn lời khen</button>
        </div>
        <div className="classroom-controls" aria-label="Bảng âm báo">
          <label className="check"><input type="checkbox" checked={audio} onChange={event => {
            setAudio(event.target.checked);
            if (!event.target.checked) cleanup.current?.();
          }}/> Bật âm thanh</label>
          {Object.values(sounds).map(sound => <button key={sound.label} className="button" type="button" disabled={!audio} onClick={() => {
            cleanup.current?.();
            cleanup.current = playClassroomTone(sound.notes);
          }}>{sound.label}</button>)}
        </div>
        <form className="classroom-controls" onSubmit={event => {
          event.preventDefault();
          const title = name.trim();
          if (!title || rewards.length >= 200) return;
          const id = crypto.randomUUID();
          setRewards(old => [...old, { id, name: title, category, points: 0 }]);
          setName("");
        }}>
          <label>Tên để khen<input value={name} disabled={!ready} maxLength={80} onChange={event => setName(event.target.value)}/></label>
          <label>Đối tượng<select aria-label="Đối tượng" value={category} onChange={event => setCategory(event.target.value === "team" ? "team" : "person")}>
            <option value="person">Cá nhân</option><option value="team">Đội</option>
          </select></label>
          <button className="button" disabled={!name.trim() || rewards.length >= 200}>Thêm vào bảng khen</button>
        </form>
        {!!rewards.length && <section className="reward-list stack"><h2>Bảng khen</h2>
          <label>Điểm khen mỗi lượt<input type="number" min={1} max={20} value={points} onChange={event => setPoints(event.target.value)}/></label>
          <ul>{rewards.map((row, index) => <li key={row.id} data-reward-id={row.id}>
            <span>{row.category === "team" ? "Đội" : "Cá nhân"} · {row.name} · {row.points} điểm</span>
            <button className="button primary" type="button" disabled={!valid || row.points >= 9999} aria-label={`Khen ${row.name} · ${index + 1}`} onClick={() => {
              setRewards(old => awardPoints(old, row.id, Number(points)));
              cheer(row.name, effect);
            }}>Khen</button>
          </li>)}</ul>
        </section>}
      </>}
    </div>
  </PresentationStage>;
}
