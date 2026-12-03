import { levels, type Item, type Template } from "./game";
import { grammarSample } from "./grammar-samples";
import { productiveSample } from "./productive-samples";
import { dialogueClip, vocabularyClip } from "./pronunciation-samples";
import { readingSample } from "./reading-samples";
import { vocabularyGame } from "./vocabulary-bank";
import { vocabularyCatalog } from "./vocabulary-catalog";

export const learningTasks = {
  flashcards: { title: "Thẻ từ có âm thanh", skill: "Vocabulary", level: levels[0] },
  dictation: { title: "Nghe và viết câu", skill: "Listening", level: levels[1] },
  sentences: { title: "Ghép câu", skill: "Writing", level: levels[0] },
  scramble: { title: "Xếp chữ thành từ", skill: "Vocabulary", level: levels[1] },
  spelling: { title: "Luyện đánh vần", skill: "Vocabulary", level: levels[1] },
  grammar: { title: "Luyện ngữ pháp", skill: "Grammar", level: levels[2] },
  reading: { title: "Đọc hiểu đoạn văn", skill: "Reading", level: levels[2] },
  conversation: { title: "Nghe và hiểu hội thoại", skill: "Listening", level: levels[2] },
  speaking: { title: "Đóng vai hội thoại", skill: "Speaking", level: levels[2] },
  story: { title: "Kể chuyện theo trình tự", skill: "Reading", level: levels[3] },
} as const;
export type LearningTask = keyof typeof learningTasks;
export function isLearningTask(key: string): key is LearningTask { return Object.hasOwn(learningTasks, key); }

export function learningTask(key: LearningTask): { template: Template; items: Item[] } {
  if (key === "grammar") return grammarSample("past-simple")!;
  if (key === "sentences") return grammarSample("colours-numbers")!;
  if (key === "reading") return readingSample("passage-reading");
  if (key === "speaking") return productiveSample("guided-conversation");
  if (key === "story") {
    const sample = readingSample("story-sequencing");
    return { template: sample.template, items: [{
      ...sample.items[0], prompt: "Put the four events in story order.",
      answers: ["The class planted seedlings.", "It rained all afternoon.", "The seedlings bent in the rain.", "The class put sticks beside the plants."],
      practice: { ...sample.items[0].practice!, stimulus: "The class planted seedlings at lunchtime. It rained all afternoon. The next morning, the seedlings had bent towards the ground. The class put sticks beside the plants so that they could stand up again." },
      explanation: "The class planted first, noticed the damage after the rain and then helped the plants stand up.",
    }] };
  }
  if (key === "dictation") {
    const items = ["carrot", "window", "kitten"].map(text => vocabularyCatalog.find(word => word.id === `catalog/starters/${text}`)!)
      .map((word): Item => ({
        version: 2, prompt: "Nghe rồi viết lại câu bằng tiếng Anh.", answers: [word.example], options: [],
        alternatives: [word.example.replace(/[.?!]$/, "")], media: { audio: vocabularyClip(word.id, "example", "uk") },
        english: { level: word.level, skill: "Listening" },
        practice: { version: 1, mode: "dictation", maxPlays: 0, showTranscript: false, reviewedAudio: false },
      }));
    return { template: "type-answer", items };
  }
  if (key === "conversation") {
    const items = [
      ["Where should you turn left?", "At the library", "At the corner shop", "At the school"],
      ["How long does the walk take?", "About two minutes", "About ten minutes", "About twenty minutes"],
    ].map(([prompt, answer, ...distractors]): Item => ({
      version: 2, prompt, answers: [answer], options: [answer, ...distractors], media: { audio: dialogueClip("bus-stop", "uk") },
      english: { level: levels[2], skill: "Listening" },
      practice: { version: 1, mode: "dialogue", maxPlays: 0, showTranscript: false, reviewedAudio: false },
    }));
    return { template: "quiz", items };
  }
  const template = key === "flashcards" ? "flash-cards" : key === "spelling" ? "spell-word" : "anagram";
  const ids = key === "flashcards" ? ["catalog/kids/kite", "catalog/kids/frog", "catalog/kids/book"]
    : ["catalog/starters/banana", "catalog/starters/duck", "catalog/starters/bread"];
  const words = ids.map(id => vocabularyCatalog.find(word => word.id === id)!);
  const items = vocabularyGame(template, words, "Vocabulary", "gentle");
  if (!items) throw new Error(`Bài luyện tiếng Anh chưa hợp lệ: ${key}`);
  return { template, items };
}
