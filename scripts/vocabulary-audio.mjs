import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

registerHooks({ resolve(specifier, context, next) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const source = new URL(specifier + ".ts", context.parentURL);
    if (existsSync(fileURLToPath(source))) return next(source.href, context);
  }
  return next(specifier, context);
} });

const [modulePath, ffmpegPath] = process.argv.slice(2);
if (!modulePath || !ffmpegPath) throw new Error("Truyền đường dẫn tới espeak-ng.js và ffmpeg (cài ngoài repo).");
const { default: synthesize } = await import(pathToFileURL(resolve(modulePath)).href);
const { vocabularyCatalog } = await import("../lib/vocabulary-catalog.ts");
const { accents, dialogueClip, legacyPronunciationRepairs, pronunciationDialogues, vocabularyClip } = await import("../lib/pronunciation-samples.ts");
const { phonicsClips } = await import("../lib/phonics-samples.ts");
const { cambridgeAudioJobs } = await import("../lib/cambridge-papers.ts");
const jobs = [
  ...vocabularyCatalog.flatMap(entry => accents.flatMap(accent => [
    [vocabularyClip(entry.id, "word", accent), entry.word, accent],
    [vocabularyClip(entry.id, "example", accent), entry.example, accent],
  ])),
  ...pronunciationDialogues.flatMap(dialogue => accents.map(accent => [
    dialogueClip(dialogue.id, accent), dialogue.turns.join(" "), accent,
  ])),
  ...phonicsClips,
  ...cambridgeAudioJobs,
  ...legacyPronunciationRepairs,
];
if (new Set(jobs.map(([path]) => path)).size !== jobs.length) throw new Error("Đường dẫn audio trùng.");

let created = 0;
for (const [path, speech, accent] of jobs) {
  const destination = fileURLToPath(new URL(`../public${path}`, import.meta.url));
  if (existsSync(destination)) continue;
  const engine = await synthesize({
    arguments: ["-b=1", "-s", "148", "-w", "clip.wav", "-v", accent === "uk" ? "en-gb" : "en-us", speech],
  });
  const wav = Buffer.from(engine.FS.readFile("clip.wav"));
  if (wav.length < 46 || wav.toString("ascii", 36, 40) !== "data") throw new Error(`PCM không hợp lệ: ${path}`);
  let peak = 0;
  let energy = 0;
  for (let i = 44; i < wav.length - 1; i += 2) {
    const sample = wav.readInt16LE(i) / 32768;
    peak = Math.max(peak, Math.abs(sample));
    energy += sample ** 2;
  }
  if (!peak) throw new Error(`Audio rỗng: ${path}`);
  const rms = Math.sqrt(energy / ((wav.length - 44) / 2));
  const gain = Math.min(10 ** (-18 / 20) / rms, 10 ** (-3 / 20) / peak);
  mkdirSync(dirname(destination), { recursive: true });
  const temporary = destination + ".tmp";
  const legacy = path.endsWith(".wav");
  const encoding = legacy ? ["-codec:a", "pcm_s16le"] : ["-codec:a", "libmp3lame", "-b:a", "40k"];
  const result = spawnSync(resolve(ffmpegPath), ["-nostdin", "-v", "error", "-y", "-f", "wav", "-i", "pipe:0",
    "-af", `volume=${gain}`, "-ac", "1", "-ar", "22050", ...encoding,
    "-metadata", `language=${accent === "uk" ? "eng-GB" : "eng-US"}`, "-metadata", "artist=Sân Chơi (eSpeak NG)",
    "-f", legacy ? "wav" : "mp3", temporary], { input: wav, windowsHide: true });
  if (result.status !== 0) {
    rmSync(temporary, { force: true });
    throw new Error(`Lỗi mã hóa ${path}: ${result.error ?? result.stderr}`);
  }
  renameSync(temporary, destination);
  if (++created % 200 === 0) console.log(`Đã tạo ${created} clip.`);
}
console.log(`${created} clip mới, ${jobs.length} clip trong danh mục.`);
