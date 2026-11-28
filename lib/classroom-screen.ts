import { z } from "zod";

export const widgets = {
  timer: "Đồng hồ đếm giờ", clock: "Giờ hiện tại", scoreboard: "Bảng điểm", signals: "Tín hiệu",
  picker: "Gọi tên", dice: "Xúc xắc", text: "Văn bản", image: "Hình ảnh",
};
export const screens = z.object({
  theme: z.enum(["ocean", "paper", "night"]),
  widgets: z.array(z.object({ kind: z.enum(Object.keys(widgets) as [keyof typeof widgets, ...(keyof typeof widgets)[]]),
    wide: z.boolean() })).max(12),
});
export type ScreenConfig = z.infer<typeof screens>;

export function readScreen(raw: string | null): ScreenConfig | null {
  if (!raw) return null;
  try {
    const parsed = screens.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

export function screenConfig(theme: ScreenConfig["theme"], layout: readonly (ScreenConfig["widgets"][number] & { id: string })[]) {
  return { theme, widgets: layout.map(({ kind, wide }) => ({ kind, wide })) };
}
