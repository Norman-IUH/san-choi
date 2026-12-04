import "server-only";

import { headers } from "next/headers";
import { studioProposals, type StudioRequest, type StudioResult } from "./ai-studio";
import { geminiProvider, groqProvider, ollamaProvider, LlmHttpError, type LlmProvider } from "./ai-provider";
import { studioModelRequest } from "./ai-studio-prompt";
import { privilegedDatabase, serverConfigured, singleTeacher, teacherId } from "./supabase";

const productionDatabaseOrigin = "https://wyxdlrozijpftsfhcifo.supabase.co";
const quizStudyRef = "unarohbxeqzsqcyyxveo";

function configuredOrigin(value?: string) {
  try {
    const url = new URL(value ?? "");
    return !url.username && !url.password && url.href === url.origin + "/" ? url : null;
  } catch { return null; }
}

function loopback(url: URL | null) {
  return url?.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}

export async function studioProvider(userId: string, action = false): Promise<LlmProvider | null> {
  if (!serverConfigured || !singleTeacher || userId !== teacherId) return null;
  const app = configuredOrigin(process.env.APP_URL);
  const database = configuredOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!app || !database) return null;
  const hosted = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
  if (!hosted && (!loopback(app) || !loopback(database))) return null;
  const production = process.env.VERCEL === "1" && process.env.VERCEL_ENV === "production";
  const deploymentHost = process.env.VERCEL_URL;
  // Staging the production build keeps APP_URL canonical while the teacher tests the immutable URL.
  const candidate = production && deploymentHost?.endsWith(".vercel.app") ? configuredOrigin(`https://${deploymentHost}`) : null;
  const requestHeaders = await headers();
  const requestOrigin = [app, candidate].find(url => url && url.host === requestHeaders.get("host"));
  if (!requestOrigin || (action && requestHeaders.get("origin") !== requestOrigin.origin)) return null;

  if (hosted) {
    const key = process.env.GROQ_API_KEY;
    if (process.env.VERCEL !== "1" || process.env.AI_STUDIO_GROQ_FREE_ZDR_CONFIRMED !== "1" || !key) return null;
    if (production) {
      return app.protocol === "https:" && database.origin === productionDatabaseOrigin &&
        process.env.AI_STUDIO_GROQ_PRODUCTION_ENABLED === "1" ? groqProvider(key) : null;
    }
    const ref = process.env.AI_STUDIO_PREVIEW_SUPABASE_REF ?? "";
    const isolated = /^[a-z]{20}$/.test(ref) && database.origin === `https://${ref}.supabase.co` &&
      ref !== quizStudyRef && database.origin !== productionDatabaseOrigin;
    return process.env.VERCEL_ENV === "preview" && isolated &&
      [deploymentHost, process.env.VERCEL_BRANCH_URL].some(host => host && app.origin === `https://${host}`) ? groqProvider(key) : null;
  }
  if (process.env.AI_STUDIO_FIXTURE === "1" && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY === "local-fixture") {
    return geminiProvider("loopback-test-only", (_unused, init) => fetch(new URL("/ai-studio-fixture", database), init));
  }
  if (process.env.NODE_ENV !== "development") return null;
  if (process.env.AI_STUDIO_LOCAL_PROVIDER === "ollama") {
    return process.env.OLLAMA_NO_CLOUD === "1" ? ollamaProvider() : null;
  }
  const key = process.env.GEMINI_API_KEY;
  return process.env.AI_STUDIO_GEMINI_FREE_CONFIRMED === "1" && key
    ? geminiProvider(key) : null;
}

export async function runStudio(provider: LlmProvider, request: StudioRequest): Promise<StudioResult> {
  const modelRequest = studioModelRequest(request);
  // UTF-8 bytes plus framing headroom are a conservative local reservation, not provider billing telemetry.
  const reservation = Buffer.byteLength(modelRequest.data + modelRequest.instructions + JSON.stringify(modelRequest.schema)) +
    modelRequest.maxOutputTokens + 512;
  if (reservation > (provider.label === "Groq" ? 8000 : 12000)) {
    return { error: "Nguồn dài quá giới hạn. Hãy chọn một đoạn ngắn hơn hoặc giảm số câu." } as const;
  }
  const { data, error } = await privilegedDatabase().rpc("consume_ai_studio_quota", { p_tokens: reservation })
    .abortSignal(AbortSignal.timeout(4_000));
  if (error) return { error: "Chưa thể kiểm tra hạn mức AI. Bạn vẫn có thể dùng Tạo hoạt động nhanh." } as const;
  const limit = "Đã đến giới hạn AI. Hãy thử lại sau hoặc dùng Tạo hoạt động nhanh.";
  if (data !== true) return { error: limit } as const;
  const deadline = AbortSignal.timeout(provider.label === "Ollama" ? 60_000 : 18_000);
  try {
    const proposals = studioProposals(request, await provider.generate(modelRequest, deadline));
    return proposals ? { proposals } : { error: "Gợi ý không hợp lệ hoặc trùng câu. Hãy điều chỉnh nguồn và thử lại." };
  } catch (cause) {
    return { error: cause instanceof LlmHttpError && cause.status === 429 ? limit : deadline.aborted ? "AI phản hồi quá chậm. Hãy thử ít câu hơn." :
      provider.label === "Ollama" ? "Không nhận được gợi ý từ Ollama. Kiểm tra máy đã chạy qwen3:4b hoặc dùng Tạo hoạt động nhanh." :
      "Chưa nhận được gợi ý AI. Bạn vẫn có thể dùng Tạo hoạt động nhanh." };
  }
}
