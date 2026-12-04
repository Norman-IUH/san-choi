import "server-only";

export type LlmRequest = { instructions: string; data: string; schema: Record<string, unknown>; maxOutputTokens: number };
export interface LlmProvider {
  generate(request: LlmRequest, signal: AbortSignal): Promise<unknown>;
}

export const geminiModel = "gemini-3.5-flash-lite";
export class LlmHttpError extends Error {
  constructor(readonly status: number) { super("Model unavailable"); }
}

async function boundedJson(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Missing model response");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) return JSON.parse(text + decoder.decode()) as unknown;
      bytes += chunk.value.byteLength;
      if (bytes > 80_000) throw new Error("Model response too large");
      text += decoder.decode(chunk.value, { stream: true });
    }
  } finally {
    void reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

export function geminiProvider(key: string, transport: typeof fetch = fetch): LlmProvider {
  return {
    async generate(request, signal) {
      const response = await transport(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent`, {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        cache: "no-store", redirect: "error", signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: request.instructions }] },
          contents: [{ role: "user", parts: [{ text: request.data }] }],
          generationConfig: { candidateCount: 1, responseMimeType: "application/json", responseJsonSchema: request.schema,
            maxOutputTokens: request.maxOutputTokens, thinkingConfig: { thinkingLevel: "MINIMAL" } },
        }),
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => undefined);
        throw new LlmHttpError(response.status);
      }
      const result = await boundedJson(response) as {
        candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
      };
      const candidate = result?.candidates?.[0];
      if (candidate?.finishReason !== "STOP" || !Array.isArray(candidate.content?.parts)) throw new Error("Incomplete model response");
      return JSON.parse(candidate.content.parts.filter(part => !part.thought).map(part => part.text ?? "").join("")) as unknown;
    },
  };
}
