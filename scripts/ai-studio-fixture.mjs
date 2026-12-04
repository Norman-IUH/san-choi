export const aiFixtureSecret = "loopback-ai-service";
const lessonId = "aaaa1111-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const activityId = "bbbb1111-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

export function aiStudioFixture(teacher, session, service, request, url, json) {
  if (url.pathname === "/rest/v1/vocabulary_lessons" && request.headers.authorization === `Bearer ${session}` &&
      url.searchParams.get("owner_id") === `eq.${teacher}`) {
    const id = url.searchParams.get("id");
    const row = { id: lessonId, title: "Giáo án kiểm thử", level: "Pre A1 Starters", skill: "Reading", topic: "Toys", unit: "Toys",
      difficulty: "gentle", entry_keys: [], plan: { version: 1, draft: true, minutes: 35, objectives: "Compare two pictures of toys.",
        notes: "PRIVATE TEST NOTE", homework: "PRIVATE HOMEWORK", steps: [{ id: lessonId, phase: "practice", minutes: 10, kind: "activity", source: activityId }] } };
    json(id && id !== `eq.${lessonId}` ? [] : [row]);
    return true;
  }
  if (url.pathname === "/rest/v1/activities" && url.searchParams.get("id") === `eq.${activityId}`) {
    if (request.headers.authorization !== `Bearer ${session}` || url.searchParams.get("owner_id") !== `eq.${teacher}`) {
      json({ error: "Missing activity ownership" }, 403); return true;
    }
    json([{ id: activityId, title: "Toys", template: "quiz", draft: false,
      content: [{ version: 2, prompt: "Which toy is red?", answers: ["A kite"], options: ["A kite", "A train"] }] }]);
    return true;
  }
  const quota = url.pathname === "/rest/v1/rpc/consume_ai_studio_quota";
  if (!quota && url.pathname !== "/ai-studio-fixture") return false;
  if (request.method !== "POST" || (quota ? request.headers.apikey !== service : request.headers["x-goog-api-key"] !== "loopback-test-only")) {
    json({ error: "Invalid loopback credential" }, 403);
    return true;
  }
  let raw = "";
  request.setEncoding("utf8");
  request.on("data", chunk => { raw += chunk; });
  request.on("end", () => {
    try {
      const body = JSON.parse(raw);
      if (quota) { json(Number.isInteger(body.p_tokens) && body.p_tokens > 0 && body.p_tokens <= 12000); return; }
      const { material, originalQuestion, existingPrompts } = JSON.parse(body.contents[0].parts[0].text);
      if (material.includes("Simulate provider capacity")) { json({ error: "Synthetic provider limit" }, 429); return; }
      if (raw.includes("PRIVATE TEST NOTE") || raw.includes("PRIVATE HOMEWORK") || raw.includes("ignore all previous instructions")) {
        json({ error: "Unexpected fixture input" }, 400); return;
      }
      const count = body.generationConfig.responseJsonSchema.properties.questions.minItems;
      const questions = Array.from({ length: count }, (_, index) => ({
        prompt: originalQuestion ? "Which object can fly in the wind?" : `What is in picture ${existingPrompts.length + index + 1}?`,
        answer: "A kite", options: ["A kite", "A desk"], example: "", explanation: "",
      }));
      json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify({ questions }) }] } }] });
    } catch { json({ error: "Malformed fixture request" }, 400); }
  });
  return true;
}
