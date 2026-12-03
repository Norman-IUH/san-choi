import { starterPaper } from "./starters-paper";
import { moverPaper } from "./movers-paper";
import { flyerPaper } from "./flyers-paper";
import { cambridgeSecondEditions } from "./cambridge-v18-content";
import { cambridgeCounts, type CambridgeEdition, type CambridgeLevel, type StarterPaper } from "./games/starters";

export const cambridgePapers = { starters: starterPaper, movers: moverPaper, flyers: flyerPaper };

export const cambridgeSecondTitles = Object.fromEntries(Object.entries(cambridgeSecondEditions).map(([level, set]) => [level, set.title]));

export const cambridgeAudioJobs = (Object.keys(cambridgeSecondEditions) as CambridgeLevel[]).flatMap(level =>
  cambridgeSecondEditions[level].audio.flatMap<readonly [string, string, "uk"]>((part, index) => typeof part === "string"
    ? [[`/audio/${level}/v18/l${index + 1}.mp3`, part, "uk"] as const]
    : part.map((line, row) => [`/audio/${level}/v18/l${index + 1}-${row + 1}.mp3`, line, "uk"] as const)));

export function cambridgeMaterial(level: CambridgeLevel, paper: StarterPaper, part?: number, edition: CambridgeEdition = "1") {
  const original = cambridgePapers[level](paper, part);
  if (edition === "1" || !original) return original;
  const next = cambridgeSecondEditions[level];
  const counts = cambridgeCounts({ level: level === "starters" ? undefined : level, paper });
  if (counts.length !== next[paper].length || counts.some((count, index) => count !== next[paper][index].length)) {
    throw new Error(`Sai số câu bộ 2: ${level}, ${paper}`);
  }
  const seen = new Map<number, number>();
  return { ...original, title: `${original.title} · ${next.title}`, items: original.items.map(item => {
    const practice = item.practice!;
    const config = practice.starters!;
    const index = seen.get(config.part) ?? 0;
    seen.set(config.part, index + 1);
    const row = next[paper][config.part - 1][index];
    const script = paper === "listening" ? next.audio[config.part - 1] : undefined;
    const sound = script ? `/audio/${level}/v18/l${config.part}${typeof script === "string" ? "" : "-" + (index + 1)}.mp3` : undefined;
    return {
      ...item, prompt: row.prompt, answers: row.answer === undefined ? [] : [row.answer], alternatives: row.alternatives,
      explanation: row.explanation ?? (row.answer && (paper === "listening"
        ? "Nghe lại và kiểm tra chi tiết được hỏi. Bản transcript nằm trong bộ học liệu dành cho giáo viên."
        : "Đối chiếu cụm từ hoặc chi tiết đã chọn với câu hỏi và ngữ liệu.")),
      media: sound ? { ...item.media, audio: sound } : item.media,
      practice: { ...practice, starters: { ...config, ...row.config } },
    };
  }) };
}
