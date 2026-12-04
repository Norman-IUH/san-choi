import "server-only";

export type LlmRequest = { instructions: string; data: string; schema: Record<string, unknown>; maxOutputTokens: number };
export type LlmLabel = "Gemini" | "Ollama" | "Groq";
export interface LlmProvider {
  label: LlmLabel;
  generate(request: LlmRequest, signal: AbortSignal): Promise<unknown>;
}

export const geminiModel = "gemini-3.5-flash-lite";
export const groqModel = "openai/gpt-oss-20b";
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
    label: "Gemini",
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

export function ollamaProvider(transport: typeof fetch = fetch): LlmProvider {
  return {
    label: "Ollama",
    async generate(request, signal) {
      const response = await transport("http://127.0.0.1:11434/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", redirect: "error", signal,
        body: JSON.stringify({ model: "qwen3:4b", stream: false, think: false, format: request.schema,
          messages: [{ role: "system", content: request.instructions }, { role: "user", content: request.data }],
          options: { num_ctx: 12_288, num_predict: request.maxOutputTokens } }),
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => undefined);
        throw new LlmHttpError(response.status);
      }
      const result = await boundedJson(response) as { done?: boolean; done_reason?: string; message?: { content?: string } };
      if (result?.done !== true || result.done_reason !== "stop" || typeof result.message?.content !== "string") {
        throw new Error("Incomplete model response");
      }
      return JSON.parse(result.message.content) as unknown;
    },
  };
}

export function groqProvider(key: string, transport: typeof fetch = fetch): LlmProvider {
  return {
    label: "Groq",
    async generate(request, signal) {
      const response = await transport("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        cache: "no-store", redirect: "error", signal,
        body: JSON.stringify({ model: groqModel, stream: false, include_reasoning: false, reasoning_effort: "low",
          max_completion_tokens: request.maxOutputTokens,
          messages: [{ role: "system", content: request.instructions }, { role: "user", content: request.data }],
          response_format: { type: "json_schema", json_schema: { name: "teaching_questions", strict: true, schema: request.schema } } }),
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => undefined);
        throw new LlmHttpError(response.status);
      }
      const result = await boundedJson(response) as { choices?: { finish_reason?: string; message?: { content?: string; refusal?: unknown } }[] };
      const choice = result?.choices?.[0];
      if (choice?.finish_reason !== "stop" || choice.message?.refusal || typeof choice.message?.content !== "string") {
        throw new Error("Incomplete model response");
      }
      return JSON.parse(choice.message.content) as unknown;
    },
  };
}
