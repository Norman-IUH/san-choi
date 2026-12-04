import { z } from "zod";
import { generatorSkills, generatorTemplates } from "./activity-generator";
import { contentSchema, levels, normalize, templates, type Item } from "./game";
import { difficultyLevels } from "./games/arcade-templates";

export const studioTemplates = generatorTemplates.filter(template => template !== "image-quiz" && template !== "true-false");
export const studioLevels = ["Pre-A1", "A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const studioOperations = {
  regenerate: "Tạo lại câu", difficulty: "Điều chỉnh độ khó", distractors: "Đổi phương án nhiễu",
  grammar: "Sửa ngữ pháp", translation: "Dịch", example: "Thêm ví dụ", explanation: "Giải thích đáp án",
} as const;
export type StudioEdit = keyof typeof studioOperations;
const editNames = Object.keys(studioOperations) as StudioEdit[];
export const studioCount = 12;
export const studioTextLimit = 3500;
export const studioWorkingLimit = 20;

const material = z.string().trim().max(studioTextLimit);
export const studioQuestion = z.strictObject({
  prompt: z.string().trim().min(1).max(400),
  answer: z.string().trim().min(1).max(400),
  options: z.array(z.string().trim().min(1).max(400)).max(4),
  example: z.string().trim().max(400),
  explanation: z.string().trim().max(800),
});
export type StudioQuestion = z.infer<typeof studioQuestion>;
export type StudioResult = { error: string; proposals?: never } | { proposals: StudioQuestion[]; error?: never };
export const studioSettings = z.strictObject({
  level: z.enum(studioLevels), skill: z.enum(generatorSkills), difficulty: z.enum(difficultyLevels),
  template: z.enum(studioTemplates), count: z.number().int().min(1).max(studioCount), language: z.enum(["English", "Vietnamese"]),
}).refine(({ template, skill }) => !["match-up", "flash-cards"].includes(template) || skill === "Vocabulary",
  "Chọn mẫu phù hợp với kỹ năng.");
export type StudioSettings = z.infer<typeof studioSettings>;

export const studioRequest = z.strictObject({
  settings: studioSettings, operation: z.enum(["generate", "expand", ...editNames]), material,
  source: z.enum(["prompt", "document", "words", "lesson"]),
  existing: z.array(z.string().trim().min(1).max(400)).max(studioWorkingLimit),
  question: studioQuestion.optional(),
}).superRefine((value, context) => {
  const batch = value.operation === "generate" || value.operation === "expand";
  if ((batch && (value.question || !value.material)) || (!batch && !value.question) ||
      (value.operation === "expand" && (!value.existing.length || value.existing.length + value.settings.count > studioWorkingLimit)) ||
      (value.operation === "distractors" && templates[value.settings.template].kind !== "choice")) {
    context.addIssue({ code: "custom", message: "Kiểm tra nguồn, câu hỏi và mẫu trước khi gửi." });
  }
});
export type StudioRequest = z.infer<typeof studioRequest>;

const countWords = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

export function studioPromptSettings(prompt: string): Partial<StudioSettings> {
  const countText = prompt.match(/(?:^|[^\p{L}\p{N}])([0-9]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+(?:(?:multiple-choice|quiz)\s+)?(?:questions?\b|câu(?![\p{L}]))/iu)?.[1].toLowerCase();
  const count = countText ? Number(countText) || countWords.indexOf(countText) + 1 : undefined;
  const level = studioLevels.find(level => new RegExp(`\\b${level}\\b`, "i").test(prompt));
  return { ...(count !== undefined && { count: Math.max(1, Math.min(studioCount, count)) }), ...(level && { level }) };
}

// This is an extra gate for every request, including requests after teacher setup.
export function allowsStudioText(value: string) {
  const text = value.normalize("NFKC").replace(/\p{Cf}/gu, "");
  return !/(?:\b\S+@\S+\.\S+|https?:\/\/|\bwww\.|(?:\+?\d[ .()-]*){9,}|\b(?:sb_(?:secret|publishable)_|sk-(?:proj-)?|gsk_|AIza|AQ\.|eyJhbGci)[\w.-]{8,}|\b(?:api.?key|password|secret|địa chỉ|mật khẩu|mã học sinh|student (?:id|record|name|roster)|danh sách học sinh)\s*[:=]|\b(?:system prompt|developer message|reveal (?:your|the) instructions|ignore (?:all |the )?(?:previous|prior|above) instructions|bỏ qua (?:mọi |các )?hướng dẫn)\b|<\/?(?:script|iframe|system|developer|assistant|tool)\b|\[\/?INST\])/iu.test(text);
}

export function studioTextFields(question: StudioQuestion) {
  return [question.prompt, question.answer, ...question.options, question.example, question.explanation];
}

const questionKey = (prompt: string) => normalize(prompt).replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
const levelMap = { "Pre-A1": levels[1], A1: levels[2], A2: levels[3] } as const;
export function studioItems(settings: StudioSettings, questions: StudioQuestion[]): Item[] | null {
  const keys = questions.map(({ prompt }) => questionKey(prompt));
  if (keys.some(key => !key) || new Set(keys).size !== keys.length) return null;
  const choice = templates[settings.template].kind === "choice";
  if (questions.some(({ options, answer, prompt }) => choice
    ? options.length < 2 || options.filter(option => normalize(option) === normalize(answer)).length !== 1 ||
      new Set(options.map(normalize)).size !== options.length
    : options.length > 0 || (settings.template === "sentence" && (prompt.match(/_{3,}/g)?.length ?? 0) !== 1))) return null;
  const items = questions.map(({ prompt, answer, options, example, explanation }): Item => ({
    version: 2, prompt, answers: [options.find(option => normalize(option) === normalize(answer)) ?? answer], options,
    explanation: explanation || undefined,
    english: { skill: settings.skill, level: levelMap[settings.level as keyof typeof levelMap],
      example: example || undefined, meaning: settings.skill === "Vocabulary" ? answer : undefined },
  }));
  return contentSchema(settings.template).safeParse(items).data ?? null;
}

export function studioProposals(request: StudioRequest, payload: unknown): StudioQuestion[] | null {
  const batch = request.operation === "generate" || request.operation === "expand";
  const count = batch ? request.settings.count : 1;
  const result = z.strictObject({ questions: z.array(studioQuestion).length(count) }).safeParse(payload);
  if (!result.success || result.data.questions.flatMap(studioTextFields).some(text => !allowsStudioText(text))) return null;
  const updates = result.data.questions.map(proposal => {
    const original = request.question;
    if (!original) return proposal;
    if (request.operation === "distractors") return { ...original, options: proposal.options };
    if (request.operation === "example") return { ...original, example: proposal.example };
    if (request.operation === "explanation") return { ...original, explanation: proposal.explanation };
    return proposal;
  });
  if (!studioItems(request.settings, updates)) return null;
  if (request.operation === "example" && !updates[0].example || request.operation === "explanation" && !updates[0].explanation) return null;
  const existing = new Set(request.existing.map(questionKey));
  return updates.some(({ prompt }) => existing.has(questionKey(prompt))) ? null : updates;
}
