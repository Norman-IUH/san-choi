"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { readScreen, screenConfig, widgets, type ScreenConfig } from "@/lib/classroom-screen";
import { ClassroomSignals, ClassroomTimeOfDay } from "./ClassroomSignals";
import { PresentationStage } from "./PresentationStage";

const ClassroomTimer = dynamic(() => import("./ClassroomTimer").then(module => module.ClassroomTimer));
const TeamScoreboard = dynamic(() => import("./TeamScoreboard").then(module => module.TeamScoreboard));
const VirtualDice = dynamic(() => import("./VirtualDice").then(module => module.VirtualDice));
const StudentPicker = dynamic(() => import("@/components/randomizer/StudentPicker").then(module => module.StudentPicker));

type Widget = ScreenConfig["widgets"][number] & { id: string };
const storageKey = "sanch-classroom-screen-v1";
const presets: Record<string, ScreenConfig["widgets"]> = {
  "Bắt đầu tiết học": [{ kind: "clock", wide: false }, { kind: "text", wide: false }],
  "Hoạt động nhóm": [{ kind: "timer", wide: false }, { kind: "signals", wide: false }, { kind: "scoreboard", wide: true }],
  "Luyện từ vựng": [{ kind: "picker", wide: true }, { kind: "dice", wide: false }, { kind: "image", wide: false }],
};

function ScreenImage() {
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [alt, setAlt] = useState("");
  const url = useRef("");
  useEffect(() => () => { if (url.current) URL.revokeObjectURL(url.current); }, []);
  return <>
    <label>Ảnh trong phiên<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5_000_000) {
        setError("Chọn PNG, JPG hoặc WebP tối đa 5 MB.");
        return;
      }
      if (url.current) URL.revokeObjectURL(url.current);
      url.current = URL.createObjectURL(file);
      setImage(url.current);
      setError("");
    }}/></label>
    {error && <p role="alert">{error}</p>}
    {image && <>
      <label>Mô tả ảnh<input value={alt} maxLength={120} onChange={event => setAlt(event.target.value)}/></label>
      {/* eslint-disable-next-line @next/next/no-img-element -- The file URL is local to the current tab. */}
      <img src={image} alt={alt}/>
    </>}
  </>;
}

function TextWidget() {
  const [text, setText] = useState("");
  return <div className="stack"><label>Nội dung trình chiếu<textarea aria-label="Nội dung trình chiếu" rows={3} maxLength={1200} value={text}
    onChange={event => setText(event.target.value)}/></label>{text && <p className="screen-text-preview">{text}</p>}</div>;
}

export function ClassroomScreen({ classrooms }: { classrooms: { id: string; name: string }[] }) {
  const [theme, setTheme] = useState<ScreenConfig["theme"]>("ocean");
  const [kind, setKind] = useState<keyof typeof widgets>("timer");
  const [layout, setLayout] = useState<Widget[]>([
    { id: "clock", kind: "clock", wide: false }, { id: "text", kind: "text", wide: false },
  ]);
  const [notice, setNotice] = useState("");
  const [present, setPresent] = useState(false);
  const contents = {
    timer: () => <ClassroomTimer standalone={false}/>,
    clock: () => <ClassroomTimeOfDay/>,
    scoreboard: () => <TeamScoreboard standalone={false}/>,
    signals: () => <ClassroomSignals standalone={false}/>,
    picker: () => <StudentPicker classrooms={classrooms} embedded/>,
    dice: () => <VirtualDice standalone={false}/>,
    text: () => <TextWidget/>,
    image: () => <ScreenImage/>,
  };
  const place = (next: ScreenConfig["widgets"]) => setLayout(next.map(widget => ({ ...widget, id: crypto.randomUUID() })));
  function move(index: number, direction: number) {
    const other = index + direction;
    setLayout(old => old.map((widget, i) => i === index ? old[other] : i === other ? old[index] : widget));
  }
  return <PresentationStage preserveChildren>
    <div className="classroom-screen stack" data-theme={theme} data-present={present}>
      <button type="button" className="button" onClick={() => setPresent(value => !value)}>{present ? "Sửa bố cục" : "Chế độ trình chiếu 16:9"}</button>
      {!present && <div className="classroom-controls screen-controls">
        <label>Bố cục mẫu<select aria-label="Bố cục mẫu" defaultValue="" onChange={event => {
          const preset = presets[event.target.value];
          if (preset && window.confirm("Thay bố cục và nội dung đang dùng bằng mẫu?")) place(preset);
          event.target.value = "";
        }}><option value="">Chọn mẫu</option>{Object.keys(presets).map(preset => <option key={preset}>{preset}</option>)}</select></label>
        <label>Nền<select aria-label="Nền" value={theme} onChange={event => setTheme(event.target.value as ScreenConfig["theme"])}>
          <option value="ocean">Biển sâu</option><option value="paper">Giấy sáng</option><option value="night">Bảng đêm</option>
        </select></label>
        <label>Tiện ích<select aria-label="Tiện ích" value={kind} onChange={event => setKind(event.target.value as keyof typeof widgets)}>
          {Object.entries(widgets).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <button className="button primary" type="button" disabled={layout.length >= 12} onClick={() =>
          setLayout(old => [...old, { kind, wide: false, id: crypto.randomUUID() }])}>Thêm tiện ích</button>
        <button className="button" type="button" onClick={() => {
          try {
            localStorage.setItem(storageKey, JSON.stringify(screenConfig(theme, layout)));
            setNotice("Đã lưu bố cục và nền.");
          } catch { setNotice("Trình duyệt chưa cho phép lưu bố cục."); }
        }}>Lưu bố cục</button>
        <button className="button" type="button" onClick={() => {
          try {
            const saved = readScreen(localStorage.getItem(storageKey));
            if (!saved) { setNotice("Chưa có bố cục đã lưu."); return; }
            if (!window.confirm("Tải bố cục đã lưu và thay nội dung đang dùng?")) return;
            setTheme(saved.theme);
            place(saved.widgets);
            setNotice("Đã tải bố cục đã lưu.");
          } catch { setNotice("Trình duyệt chưa cho phép đọc bố cục."); }
        }}>Tải bố cục</button>
      </div>}
      {notice && <p role="status">{notice}</p>}
      <div className="screen-grid">{layout.map((widget, index) => <section className="screen-widget" data-wide={widget.wide}
        aria-label={widgets[widget.kind]} key={widget.id}>
        <h2>{widgets[widget.kind]}</h2>
        {!present && <div className="screen-widget-tools">
          <button className="button" type="button" disabled={index === 0} onClick={() => move(index, -1)}>Lên</button>
          <button className="button" type="button" disabled={index === layout.length - 1} onClick={() => move(index, 1)}>Xuống</button>
          <button className="button" type="button" onClick={() => setLayout(old => old.map(row =>
            row.id === widget.id ? { ...row, wide: !row.wide } : row))}>{widget.wide ? "Thu hẹp" : "Mở rộng"}</button>
          <button className="button" type="button" onClick={() => setLayout(old => old.filter(row => row.id !== widget.id))}>Xóa tiện ích</button>
        </div>}
        {contents[widget.kind]()}
      </section>)}</div>
    </div>
  </PresentationStage>;
}
