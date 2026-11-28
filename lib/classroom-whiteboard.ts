export const boardTools = { pen: "Bút", marker: "Bút dạ quang", eraser: "Tẩy", line: "Đường thẳng",
  rectangle: "Hình chữ nhật", ellipse: "Hình tròn", text: "Văn bản" } as const;
export const boardBackgrounds = { white: "Trắng", chalk: "Bảng đen", grid: "Ô lưới", ruled: "Dòng kẻ" } as const;
export type BoardTool = keyof typeof boardTools;
export type BoardBackground = keyof typeof boardBackgrounds;
export type Point = { x: number; y: number };
export type BoardMark = { tool: BoardTool; color: string; width: number; points: Point[]; text: string };
export type BoardHistory = { past: BoardMark[][]; marks: BoardMark[]; future: BoardMark[][] };
export type BoardAction = { type: "add"; mark: BoardMark } | { type: "undo" | "redo" | "clear" };

export function boardEdit(state: BoardHistory, action: BoardAction): BoardHistory {
  if (action.type === "undo") {
    const marks = state.past.at(-1);
    return marks ? { past: state.past.slice(0, -1), marks, future: [state.marks, ...state.future] } : state;
  }
  if (action.type === "redo") {
    const [marks, ...future] = state.future;
    return marks ? { past: [...state.past, state.marks], marks, future } : state;
  }
  if (action.type === "clear" && !state.marks.length) return state;
  if (action.type === "add" && state.marks.length >= 400) return state;
  return { past: [...state.past.slice(-59), state.marks], marks: action.type === "clear" ? [] : [...state.marks, action.mark], future: [] };
}

export function pointWithin(x: number, y: number): Point {
  const clamp = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
  return { x: clamp(x), y: clamp(y) };
}

export function paintBoardMark(ctx: CanvasRenderingContext2D, mark: BoardMark, width: number, height: number) {
  const [first] = mark.points;
  const last = mark.points.at(-1)!;
  const x = first.x * width, y = first.y * height;
  const dx = last.x * width - x, dy = last.y * height - y;
  ctx.save();
  ctx.lineWidth = mark.width * Math.max(1, width / 800);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = mark.color;
  ctx.strokeStyle = mark.color;
  if (mark.tool === "eraser") ctx.globalCompositeOperation = "destination-out";
  if (mark.tool === "marker") ctx.globalAlpha = .32;
  ctx.beginPath();
  if (mark.tool === "text") {
    ctx.font = `700 ${Math.max(14, ctx.lineWidth * 5)}px sans-serif`;
    ctx.textBaseline = "top";
    ctx.fillText(mark.text, x, y, Math.max(10, width - x));
  } else if (mark.tool === "rectangle") {
    ctx.strokeRect(x, y, dx, dy);
  } else if (mark.tool === "ellipse") {
    ctx.ellipse(x + dx / 2, y + dy / 2, Math.abs(dx) / 2, Math.abs(dy) / 2, 0, 0, 2 * Math.PI);
    ctx.stroke();
  } else {
    ctx.moveTo(x, y);
    if (mark.tool === "line") ctx.lineTo(x + dx, y + dy);
    else if (mark.points.length === 1) ctx.lineTo(x + .01, y + .01);
    else for (const point of mark.points.slice(1)) ctx.lineTo(point.x * width, point.y * height);
    ctx.stroke();
  }
  ctx.restore();
}
