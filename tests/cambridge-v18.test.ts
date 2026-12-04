import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { cambridgeAudioJobs, cambridgeMaterial, cambridgePapers } from "../lib/cambridge-papers";
import { contentSchema, grade, makePlayItems } from "../lib/game";
import { cambridgeCounts, cambridgeLevelSchema, starterPaperSchema, type StarterPaper } from "../lib/games/starters";
import { builtInMediaUrls } from "../lib/media";
import { worksheet } from "../lib/worksheet";

const scripts = Object.fromEntries(cambridgeAudioJobs.map(([path, text]) => [path, text]));
const autoScores: Record<string, Record<StarterPaper, number | null>> = {
  starters: { listening: 20, reading: 25, speaking: null },
  movers: { listening: 25, reading: 33, speaking: null },
  flyers: { listening: 25, reading: 43, speaking: null },
};

for (const level of cambridgeLevelSchema.options) for (const paper of starterPaperSchema.options) {
  test(`${level} ${paper} set 2 has separate questions, aligned assets and assessment`, () => {
    const first = cambridgePapers[level](paper)!;
    const next = cambridgeMaterial(level, paper, undefined, "2")!;
    expect(cambridgeMaterial(level, paper)).toEqual(first);
    expect(contentSchema(next.template).safeParse(next.items).error?.issues).toBeUndefined();
    const counts = cambridgeCounts({ level: level === "starters" ? undefined : level, paper });
    let offset = 0;
    for (const [index, count] of counts.entries()) {
      const section = cambridgeMaterial(level, paper, index + 1, "2")!;
      expect(section.items, `Part ${index + 1}`).toHaveLength(count);
      expect(contentSchema(section.template).safeParse(section.items).error?.issues).toBeUndefined();
      expect(section.items.map(item => [item.prompt, item.answers, item.practice?.starters?.passage])).not.toEqual(
        first.items.slice(offset, offset + count).map(item => [item.prompt, item.answers, item.practice?.starters?.passage]));
      offset += count;
    }
    expect(grade(next.template, next.items, next.items.map(item => item.answers)).score).toBe(autoScores[level][paper]);
    expect(grade(next.template, next.items, next.items.map(() => ["unrelated answer"])).score).toBe(paper === "speaking" ? null : 0);
    for (const path of Object.values(builtInMediaUrls(next.items))) expect(existsSync("public" + path.split("?")[0]), path).toBe(true);
    const projected = makePlayItems(next.template, next.items);
    expect(projected.every(item => !("answers" in item) && !("teacher" in (item.practice?.starters ?? {})) && !item.practice?.transcript)).toBe(true);
    if (paper === "listening") {
      const clipSet = new Set(next.items.map(item => item.media?.audio));
      expect([...clipSet].every(path => path && scripts[path])).toBe(true);
      expect(worksheet(next.title, next.template, next.items, "transcript", scripts).blocks).toHaveLength(clipSet.size);
      const studentPDF = JSON.stringify(worksheet(next.title, next.template, next.items, "worksheet", scripts));
      for (const clip of clipSet) expect(studentPDF).not.toContain(scripts[clip!]);
    }
    if (paper === "speaking" || paper === "reading" && level !== "starters") {
      expect(next.items[0].practice?.production?.rubric?.length).toBeGreaterThan(0);
    }
  });
}
