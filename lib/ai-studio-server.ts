import "server-only";

import { headers } from "next/headers";
import { studioProposals, type StudioRequest, type StudioResult } from "./ai-studio";
import { geminiProvider, ollamaProvider, LlmHttpError, type LlmProvider } from "./ai-provider";
import { studioModelRequest } from "./ai-studio-prompt";
import { privilegedDatabase, serverConfigured, singleTeacher, teacherId } from "./supabase";

function loopback(value?: string) {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "http:" && !url.username && !url.password && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ? url : null;
  } catch { return null; }
}

export async function studioProvider(userId: string, action = false): Promise<LlmProvider | null> {
  if (process.env.VERCEL || process.env.VERCEL_ENV || !serverConfigured || !singleTeacher || userId !== teacherId) return null;
  const localApp = loopback(process.env.APP_URL);
  const localDatabase = loopback(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!localApp || !localDatabase) return null;
  const requestHeaders = await headers();
  if (requestHeaders.get("host") !== localApp.host || (action && requestHeaders.get("origin") !== localApp.origin)) return null;

  if (process.env.AI_STUDIO_FIXTURE === "1" && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY === "local-fixture") {
    return geminiProvider("loopback-test-only", (_unused, init) => fetch(new URL("/ai-studio-fixture", localDatabase), init));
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
  if (reservation > 12000) return { error: "Nguồn dài quá giới hạn. Hãy chọn một đoạn ngắn hơn." } as const;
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
