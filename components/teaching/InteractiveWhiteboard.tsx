"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { boardBackgrounds, boardEdit, boardTools, paintBoardMark, pointWithin,
  type BoardBackground, type BoardMark, type BoardTool, type Point } from "@/lib/classroom-whiteboard";
import { PresentationStage } from "./PresentationStage";

export function InteractiveWhiteboard() {
  const [history, dispatch] = useReducer(boardEdit, { past: [], marks: [], future: [] });
  const [tool, setTool] = useState<BoardTool>("pen");
  const [background, setBackground] = useState<BoardBackground>("white");
  const [color, setColor] = useState("#243249");
  const [width, setWidth] = useState(5);
  const [text, setText] = useState("");
  const [keyboardDrawing, setKeyboardDrawing] = useState(false);
  const [cursor, setCursor] = useState<Point>({ x: .5, y: .5 });
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLCanvasElement | null>(null);
  const active = useRef<BoardMark | null>(null);
  const frame = useRef(0);

  const paint = useCallback(() => {
    const node = canvas.current;
    const cached = layer.current;
    const ctx = node?.getContext("2d");
    if (!ctx || !node || !cached) return;
    ctx.clearRect(0, 0, node.width, node.height);
    ctx.drawImage(cached, 0, 0);
    if (active.current) paintBoardMark(ctx, active.current, node.width, node.height);
  }, []);

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const render = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.max(1, Math.round(node.clientWidth * ratio));
      const height = Math.max(1, Math.round(node.clientHeight * ratio));
      node.width = width;
      node.height = height;
      const cached = layer.current ?? document.createElement("canvas");
      layer.current = cached;
      cached.width = width;
      cached.height = height;
      const ctx = cached.getContext("2d");
      if (ctx) history.marks.forEach(mark => paintBoardMark(ctx, mark, width, height));
      paint();
    };
    const observer = new ResizeObserver(render);
    observer.observe(node);
    render();
    return () => { observer.disconnect(); cancelAnimationFrame(frame.current); };
  }, [history.marks, paint]);

  function extend(point: Point) {
    const stroke = active.current;
    if (!stroke) return;
    if (stroke.tool === "pen" || stroke.tool === "eraser" || stroke.tool === "marker") {
      if (stroke.points.length < 1500) stroke.points.push(point);
      else stroke.points[stroke.points.length - 1] = point;
    } else stroke.points[1] = point;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(paint);
  }
  function begin(point: Point) {
    if (active.current || history.marks.length >= 400 || (tool === "text" && !text.trim())) return;
    active.current = { tool, color, width: tool === "eraser" ? width * 3 : tool === "marker" ? width * 2 : width,
      points: [point], text: text.trim() };
    paint();
  }
  function finish(commit: boolean) {
    const mark = active.current;
    active.current = null;
    setKeyboardDrawing(false);
    if (commit && mark) dispatch({ type: "add", mark });
    else paint();
  }
  function download() {
    const source = layer.current;
    if (!source) return;
    const image = document.createElement("canvas");
    image.width = source.width;
    image.height = source.height;
    const ctx = image.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = background === "chalk" ? "#193b39" : "#fff";
    ctx.fillRect(0, 0, image.width, image.height);
    if (background === "grid" || background === "ruled") {
      ctx.strokeStyle = "#d7e2ef";
      ctx.beginPath();
      const spacing = Math.max(20, Math.round(image.width / 30));
      for (let y = spacing; y < image.height; y += spacing) { ctx.moveTo(0, y); ctx.lineTo(image.width, y); }
      if (background === "grid") for (let x = spacing; x < image.width; x += spacing) { ctx.moveTo(x, 0); ctx.lineTo(x, image.height); }
      ctx.stroke();
    }
    ctx.drawImage(source, 0, 0);
    const link = document.createElement("a");
    link.href = image.toDataURL("image/png");
    link.download = "san-choi-bang-tuong-tac.png";
    link.click();
  }
  return <PresentationStage preserveChildren>
    <div className="classroom-whiteboard stack">
      <div className="classroom-controls">
        <label>Dụng cụ<select aria-label="Dụng cụ" value={tool} onChange={event => setTool(event.target.value as BoardTool)}>
          {Object.entries(boardTools).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
        </select></label>
        <label>Nền bảng<select aria-label="Nền bảng" value={background} onChange={event => {
          const next = event.target.value as BoardBackground;
          if (next === "chalk" && color === "#243249") setColor("#ffffff");
          if (next !== "chalk" && color === "#ffffff") setColor("#243249");
          setBackground(next);
        }}>{Object.entries(boardBackgrounds).map(([key, value]) => <option key={key} value={key}>{value}</option>)}</select></label>
        <label>Màu nét<input type="color" value={color} onChange={event => setColor(event.target.value)}/></label>
        <label>Độ dày<input type="range" min={1} max={25} value={width} onChange={event => setWidth(Number(event.target.value))}/></label>
        {tool === "text" && <label>Nội dung chữ<input value={text} maxLength={90} onChange={event => setText(event.target.value)}/></label>}
      </div>
      <p>Vẽ bằng chuột, cảm ứng hoặc bút. Dùng phím mũi tên di chuyển điểm vẽ và phím cách để bắt đầu hoặc kết thúc nét.</p>
      <div className="whiteboard-canvas-wrap" data-background={background}>
        <canvas ref={canvas} tabIndex={0} aria-label="Bảng vẽ" data-marks={history.marks.length}
          onPointerDown={event => {
            if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            const bounds = event.currentTarget.getBoundingClientRect();
            begin(pointWithin((event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height));
            if (tool === "text") finish(true);
          }}
          onPointerMove={event => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const bounds = event.currentTarget.getBoundingClientRect();
            extend(pointWithin((event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height));
          }}
          onPointerUp={event => { if (event.isPrimary) finish(true); }}
          onPointerCancel={event => { if (event.isPrimary) finish(false); }}
          onBlur={() => { if (keyboardDrawing) finish(false); }}
          onKeyDown={event => {
            const directions: Record<string, Point> = { ArrowLeft: { x: -.03, y: 0 }, ArrowRight: { x: .03, y: 0 },
              ArrowUp: { x: 0, y: -.03 }, ArrowDown: { x: 0, y: .03 } };
            const distance = directions[event.key];
            if (distance) {
              event.preventDefault();
              const next = pointWithin(cursor.x + distance.x, cursor.y + distance.y);
              setCursor(next);
              if (keyboardDrawing) extend(next);
            } else if (event.code === "Space" && !event.repeat) {
              event.preventDefault();
              if (keyboardDrawing) finish(true);
              else {
                begin(cursor);
                if (tool === "text") finish(true);
                else if (active.current) setKeyboardDrawing(true);
              }
            } else if (event.key === "Escape" && keyboardDrawing) {
              event.stopPropagation();
              finish(false);
            }
          }}/>
        <span className="whiteboard-cursor" aria-hidden="true" style={{ left: `${cursor.x * 100}%`, top: `${cursor.y * 100}%` }}/>
      </div>
      {history.marks.length >= 400 && <p role="status">Bảng đã đủ 400 nét. Hoàn tác hoặc xóa bảng để tiếp tục.</p>}
      <div className="classroom-controls">
        <button type="button" className="button" disabled={!history.past.length} onClick={() => dispatch({ type: "undo" })}>Hoàn tác nét</button>
        <button type="button" className="button" disabled={!history.future.length} onClick={() => dispatch({ type: "redo" })}>Làm lại nét</button>
        <button type="button" className="button" disabled={!history.marks.length} onClick={() => {
          if (window.confirm("Xóa toàn bộ nét trên bảng?")) dispatch({ type: "clear" });
        }}>Xóa bảng</button>
        <button type="button" className="button primary" onClick={download}>Xuất PNG</button>
      </div>
    </div>
  </PresentationStage>;
}
