"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { account } from "@/lib/supabase";
import { allowsStudioText, studioQuestion, studioRequest, studioTextFields, studioTextLimit, type StudioResult } from "@/lib/ai-studio";
import { runStudio, studioProvider } from "@/lib/ai-studio-server";
import { lessonActivity } from "@/lib/lesson-plan-server";
import { lessonPlanSchema } from "@/lib/lesson-plan";
import { lessonSchema } from "@/lib/vocabulary-bank";
import { loadWords } from "@/lib/vocabulary-server";
import { hasStudioConsent, rememberStudioConsent } from "@/lib/ai-studio-consent";

export async function setupAiStudio(form: FormData) {
  const { user } = await account(true);
  const provider = await studioProvider(user.id, true);
  if (!provider || form.get("consent") !== "yes") return;
  await rememberStudioConsent(user.id, provider.label);
  revalidatePath("/activities/ai-studio");
}

export async function listStudioLessons() {
  const { db, user } = await account(true);
  if (!await studioProvider(user.id, true)) return null;
  const { data, error } = await db.from("vocabulary_lessons").select("id,title").eq("owner_id", user.id).order("title").limit(100);
  return error ? null : data;
}

export async function suggestStudioQuestions(input: unknown): Promise<StudioResult> {
  const { user } = await account(true);
  const provider = await studioProvider(user.id, true);
  if (!provider) return { error: "AI đang tắt trên môi trường này. Bạn có thể dùng Tạo hoạt động nhanh." } as const;
  if (!await hasStudioConsent(user.id, provider.label)) return { error: "Hãy hoàn tất thiết lập AI trước khi tạo câu." } as const;
  const parsed = studioRequest.safeParse(input);
  if (!parsed.success) return { error: "Hãy kiểm tra nội dung và tùy chọn tạo câu." } as const;
  const request = parsed.data;
  const text = [request.material, ...request.existing, ...(request.question ? studioTextFields(request.question) : [])];
  if (text.some(value => !allowsStudioText(value))) {
    return { error: "Nguồn có dữ liệu riêng tư hoặc chỉ dẫn nhúng. Hãy bỏ phần đó trước khi gửi." } as const;
  }
  return runStudio(provider, request);
}

export async function loadStudioLesson(id: string) {
  const { db, user } = await account(true);
  if (!await studioProvider(user.id, true) || !z.uuid().safeParse(id).success) return { error: "Không mở được giáo án." } as const;
  const { data, error } = await db.from("vocabulary_lessons").select("title,level,skill,topic,unit,difficulty,entry_keys,plan")
    .eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (error || !data) return { error: "Không mở được giáo án." } as const;
  const plan = lessonPlanSchema.safeParse(data.plan).data;
  const lesson = lessonSchema.safeParse(data).data;
  try {
    const [words, parts] = await Promise.all([
      lesson ? loadWords(db, user.id, lesson.entry_keys.slice(0, 12)) : [],
      Promise.all((plan?.steps ?? []).filter(step => step.kind !== "tool").slice(0, 4).map(step => lessonActivity(db, user.id, step))),
    ]);
    const items = parts.flatMap(part => part && !part.draft ? part.items.slice(0, 6) : []);
    const excerpts = [plan?.objectives, ...words.map(word => [word.word, word.meaning, word.example].filter(Boolean).join(" | ")),
      ...items.map(item => [item.prompt, ...item.answers, ...item.options].join(" | "))];
    const material = excerpts.filter(Boolean).join("\n").slice(0, studioTextLimit);
    const questions = items.flatMap(item => {
      if (item.answers.length !== 1 || item.practice || item.media || item.optionMedia?.length) return [];
      const question = studioQuestion.safeParse({ prompt: item.prompt, answer: item.answers[0], options: item.options,
        example: item.english?.example ?? "", explanation: item.explanation ?? "" }).data;
      return question ? [question] : [];
    });
    return material ? { material, questions } : { error: "Giáo án chưa có trích đoạn phù hợp." };
  } catch {
    return { error: "Không mở được nội dung giáo án." };
  }
}
