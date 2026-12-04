import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({ resolve(specifier, context, next) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const source = new URL(specifier + ".ts", context.parentURL);
    if (existsSync(source)) return next(source.href, context);
  }
  return next(specifier, context);
} });

const { vocabularyCatalog } = await import("../lib/vocabulary-catalog.ts");
const { accents, dialogueClip, pronunciationDialogues, vocabularyClip } = await import("../lib/pronunciation-samples.ts");
const { phonicsClips } = await import("../lib/phonics-samples.ts");
const { cambridgeAudioJobs } = await import("../lib/cambridge-papers.ts");
const transcripts = JSON.parse(readFileSync(new URL("../lib/cambridge-transcripts.json", import.meta.url), "utf8"));
const files = execFileSync("git", ["ls-files", "public/audio"], { encoding: "utf8" }).trim().split(/\r?\n/)
  .map(path => path.slice("public".length)).filter(path => !path.startsWith("/audio/voice-lab/"));
const practice = [
  { text: "Put the apple in your bag." },
  { text: "Look at the kite." },
  { text: "Colour the book blue." },
  { text: "I have two red cups." },
  { turns: ["What do you want for lunch, Eli?", "A cheese sandwich, please.", "Would you like some water?", "Yes, please."] },
];
const jobs = [
  ...vocabularyCatalog.flatMap(entry => accents.flatMap(accent => [
    { path: vocabularyClip(entry.id, "word", accent), accent, text: entry.word, word: entry.word, example: entry.example, meaning: entry.meaning },
    { path: vocabularyClip(entry.id, "example", accent), accent, text: entry.example },
  ])),
  ...pronunciationDialogues.flatMap(dialogue => accents.map(accent => ({ path: dialogueClip(dialogue.id, accent), accent, turns: dialogue.turns }))),
  ...files.flatMap(path => {
    const oldWord = path.match(/^\/audio\/vocabulary\/([a-z-]+)-(uk|us)\.wav$/);
    return oldWord ? [{ path, text: oldWord[1].replaceAll("-", " "), accent: oldWord[2] }] : [];
  }),
  ...phonicsClips.map(([path, text, accent]) => ({ path, text, accent })),
  ...cambridgeAudioJobs.map(([path, text, accent]) => ({ path, text, accent, cambridge: "second" })),
  ...Object.entries({ ...transcripts, "/audio/flyers/l1.mp3": transcripts["/audio/flyers/l1.wav"] })
    .map(([path, text]) => ({ path, text, accent: "uk", cambridge: "original" })),
  ...practice.map((clip, index) => ({ ...clip, path: `/audio/practice/aa100000000${index + 1}.wav`, accent: "uk" })),
];

const assigned = new Set(jobs.map(job => job.path));
if (assigned.size !== jobs.length || jobs.some(job => !files.includes(job.path))) throw new Error("Bundled audio job paths differ from tracked files.");
const pending = files.filter(path => !assigned.has(path));
if (pending.length) throw new Error("Unmapped audio: " + pending.join(", "));
process.stdout.write(JSON.stringify(jobs));
