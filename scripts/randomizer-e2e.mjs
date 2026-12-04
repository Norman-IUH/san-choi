import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { performance } from "node:perf_hooks";
import { createPollFixture, pollFixtureSecret } from "./poll-fixture.mjs";
import { aiStudioFixture, aiFixtureSecret } from "./ai-studio-fixture.mjs";

const teacher = "11111111-1111-4111-8111-111111111111";
const own = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const foreign = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const first = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const second = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const args = process.argv.slice(2);
const modes = ["--all", "--unconfigured", "--single-teacher", "--built"];
const allSpecs = args.includes("--all");
const unconfigured = args.includes("--unconfigured");
const singleTeacher = args.includes("--single-teacher");
const specs = args.filter(arg => !modes.includes(arg));
const filters = specs.filter(arg => !arg.startsWith("--"));
const pollFixture = allSpecs || !filters.length || filters.some(spec => /classroom-(poll|lesson)/.test(spec)) ? await createPollFixture(teacher, own, first) : null;
const vocabularyFixture = allSpecs || filters.some(spec => spec.includes("vocabulary-management.spec.ts"));
const teacherUxFixture = filters.some(spec => spec.includes("teacher-ux.spec.ts"));
const aiFixture = filters.some(spec => spec.includes("ai-studio.spec.ts"));
const documentImportFixture = teacherUxFixture || aiFixture || allSpecs || filters.some(spec => spec.includes("document-import.spec.ts"));
const fixtureService = pollFixture ? pollFixtureSecret : aiFixture ? aiFixtureSecret : "";
const hotfixNavigationOutput = process.env.SANCHOI_HOTFIX_NAVIGATION;
const navigationOutput = hotfixNavigationOutput || process.env.SANCHOI_NAVIGATION_REPORT;
const useBuild = args.includes("--built") || Boolean(navigationOutput);
const navigationRequests = [];
const releaseUi = navigationOutput || teacherUxFixture || allSpecs || filters.some(spec => spec.includes("release-ui.spec.ts"));
const presentationActivity = "11111111-2222-4333-8444-555555555555";
const bank = [];
const importedActivities = new Map();
const wordReviews = new Map();
const user = { id: teacher, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01" };
const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
const expires_at = Math.floor(Date.now() / 1000) + 3600;
const access_token = encode({ alg: "HS256", typ: "JWT" }) + "." + encode({
  sub: teacher, exp: expires_at, iat: expires_at - 3600, role: "authenticated", aud: "authenticated",
}) + ".dGVzdA";
const cookie = "base64-" + encode({ user, access_token, refresh_token: "loopback-only", expires_at, expires_in: 3600, token_type: "bearer" });
let foreignRosterRead = false;
const fixture = createServer((request, response) => {
  const url = new URL(request.url, "http://127.0.0.1");
  const json = (value, status = 200) => {
    if (navigationOutput) {
      const timing = { path: url.pathname, start: performance.now() };
      navigationRequests.push(timing);
      const delay = url.pathname === "/auth/v1/user" ? 180 : url.pathname === "/rest/v1/profiles" ? 120 : 150;
      setTimeout(() => {
        timing.end = performance.now();
        response.writeHead(status, { "Content-Type": "application/json" });
        response.end(JSON.stringify(value));
      }, delay);
      return;
    }
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(value));
  };
  if (aiFixture && aiStudioFixture(teacher, access_token, fixtureService, request, url, json)) return;
  if (pollFixture && (url.pathname.startsWith("/rest/v1/classroom_poll") || url.pathname.startsWith("/rest/v1/rpc/"))) {
    void pollFixture.handle(request, url, json);
    return;
  }
  if (request.headers.authorization !== "Bearer " + access_token) return json({ message: "Fixture requires a synthetic session" }, 401);
  if (url.pathname === "/auth/v1/user") return json(user);
  if (url.pathname === "/rest/v1/profiles") return json({ role: "teacher", display_name: "Giáo viên mẫu" });
  if (documentImportFixture && url.pathname === "/rest/v1/activities") {
    if (request.method === "POST") {
      let body = "";
      request.setEncoding("utf8");
      request.on("data", chunk => { body += chunk; });
      request.on("end", () => {
        const id = randomUUID();
        importedActivities.set(id, { ...JSON.parse(body), id, owner_id: teacher, deleted_at: null, favorite: false });
        json({ id }, 201);
      });
      return;
    }
    const activity = importedActivities.get(url.searchParams.get("id")?.slice(3));
    if (activity) return url.searchParams.get("owner_id") === "eq." + teacher
      ? json([activity]) : json({ message: "Missing activity scope" }, 400);
  }
  if (documentImportFixture && ["/rest/v1/folders", "/rest/v1/activity_versions"].includes(url.pathname) && request.method === "GET") return json([]);
  if ((vocabularyFixture || releaseUi) && ["/rest/v1/vocabulary_entries", "/rest/v1/vocabulary_reviews"].includes(url.pathname)) {
    const reviews = url.pathname.endsWith("vocabulary_reviews");
    if (request.method === "GET") {
      if (url.searchParams.get("owner_id") !== "eq." + teacher) return json({ message: "Missing vocabulary scope" }, 400);
      return json(reviews ? [...wordReviews.values()] : bank);
    }
    if (request.method === "POST") {
      let body = "";
      request.setEncoding("utf8");
      request.on("data", chunk => { body += chunk; });
      request.on("end", () => {
        const value = JSON.parse(body);
        if (reviews) wordReviews.set(value.entry_key, value);
        else bank.push(...value.map(word => ({ id: randomUUID(), archived_at: null, ...word })));
        json(null, 201);
      });
      return;
    }
  }
  if ((vocabularyFixture || releaseUi) && !pollFixture && url.pathname === "/rest/v1/vocabulary_lessons" && request.method === "GET") {
    if (url.searchParams.get("owner_id") !== "eq." + teacher) return json({ message: "Missing lesson scope" }, 400);
    return json([]);
  }
  if (pollFixture && url.pathname === "/rest/v1/vocabulary_lessons") {
    void pollFixture.lesson(request, url, json);
    return;
  }
  if (releaseUi && url.pathname === "/rest/v1/activities" && url.searchParams.get("id") === "eq." + presentationActivity) {
    if (url.searchParams.get("owner_id") !== "eq." + teacher) return json({ message: "Missing activity scope" }, 400);
    return json([{ id: presentationActivity, owner_id: teacher, title: "Từ vựng lớp học", template: "airplane",
      content: [{ prompt: "Which one is a fruit?", options: ["Apple", "Desk"], answers: ["Apple"] }],
      deleted_at: null, draft: false, visibility: "private", favorite: false }]);
  }
  if (releaseUi && url.pathname === "/rest/v1/activity_versions") return json([]);
  if (teacherUxFixture && url.pathname === "/rest/v1/activities" && !url.searchParams.has("id")) {
    if (url.searchParams.get("owner_id") !== "eq." + teacher) return json({ message: "Missing activity scope" }, 400);
    return json([{ id: presentationActivity, title: "Từ vựng lớp học", template: "airplane", draft: false }]);
  }
  if ((pollFixture || releaseUi) && url.pathname === "/rest/v1/activities") return json([]);
  if (releaseUi && url.pathname === "/rest/v1/folders" && request.method === "GET") return json([]);
  if (url.pathname === "/rest/v1/classrooms") {
    if (url.searchParams.get("owner_id") !== "eq." + teacher || url.searchParams.get("archived_at") !== "is.null") return json({ message: "Missing classroom scope" }, 400);
    const id = url.searchParams.get("id");
    return json(!id || id === "eq." + own ? [{ id: own, name: "Lớp mẫu · Starters" }] : []);
  }
  if (url.pathname === "/rest/v1/classroom_members") {
    if ((releaseUi || documentImportFixture) && url.searchParams.get("owner_id") === "eq." + teacher &&
        url.searchParams.get("select") === "classroom_id,students!inner(id,name)") return json([]);
    if (url.searchParams.get("classroom_id") === "eq." + foreign) foreignRosterRead = true;
    if (url.searchParams.get("classroom_id") !== "eq." + own || url.searchParams.get("owner_id") !== "eq." + teacher ||
        url.searchParams.get("students.owner_id") !== "eq." + teacher || url.searchParams.get("removed_at") !== "is.null" ||
        url.searchParams.get("students.archived_at") !== "is.null" ||
        url.searchParams.get("select") !== "removed_at,students!inner(id,name,archived_at)") return json({ message: "Missing roster scope" }, 400);
    return json([
      { removed_at: null, students: { id: first, name: "Minh", archived_at: null } },
      { removed_at: null, students: { id: second, name: "Minh", archived_at: null } },
      { removed_at: "2026-01-01", students: { id: "removed", name: "Đã rời lớp", archived_at: null } },
      { removed_at: null, students: { id: "archived", name: "Đã lưu trữ", archived_at: "2026-01-01" } },
    ]);
  }
  return json({ message: "Fixture route unavailable" }, 404);
});

await new Promise((resolve, reject) => fixture.once("error", reject).listen(navigationOutput ? 3054 : 0, "127.0.0.1", resolve));
const base = "http://localhost:3052";
const env = {
  ...process.env, NEXT_PUBLIC_SUPABASE_URL: unconfigured ? "" : "http://127.0.0.1:" + fixture.address().port,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: unconfigured ? "" : "local-fixture", SUPABASE_SECRET_KEY: unconfigured ? "" : fixtureService,
  TEACHING_MODE: singleTeacher ? "single" : "development", TEACHER_ACCOUNT_ID: singleTeacher ? teacher : "", VERCEL_ENV: "",
  AI_STUDIO_FIXTURE: !unconfigured && aiFixture ? "1" : "", AI_STUDIO_GEMINI_FREE_CONFIRMED: "", GEMINI_API_KEY: "",
  VOICE_RECORDING_ENABLED: "0", VOICE_RECORDING_RELEASE_APPROVED: "0", APP_URL: base,
  PLAYWRIGHT_BASE_URL: base, RANDOMIZER_FIXTURE_COOKIE: unconfigured ? "" : cookie,
  E2E_SINGLE_TEACHER: singleTeacher ? "1" : "", E2E_EXPECT_UNCONFIGURED: unconfigured ? "1" : "",
  E2E_TEACHER_EMAIL: "", E2E_TEACHER_PASSWORD: "", E2E_OTHER_EMAIL: "", E2E_OTHER_PASSWORD: "", E2E_VOICE_FIXTURE: "",
};
const run = args => spawn(process.execPath, args, { env, stdio: "inherit" });
let app;
try {
  if (await fetch(base).then(() => true, () => false)) throw Error("Port 3052 already in use");
  if (useBuild && process.env.SANCHOI_NAVIGATION_REUSE_BUILD !== "1") {
    const build = run(["node_modules/next/dist/bin/next", "build"]);
    if (await new Promise(resolve => build.on("exit", resolve)) !== 0) throw Error("Local Next.js build failed");
  }
  app = run(["node_modules/next/dist/bin/next", useBuild ? "start" : "dev", "--hostname", "localhost", "--port", "3052"]);
  let ready = false;
  for (let i = 0; i < 70; i++) {
    if (await fetch(base + "/login").then(result => result.ok, () => false)) { ready = true; break; }
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  if (!ready) throw Error("Local Next.js did not start");
  if (hotfixNavigationOutput) {
    const { measureProductionNavigation } = await import("./production-navigation.mjs");
    await measureProductionNavigation({ base, cookie, requests: navigationRequests, output: hotfixNavigationOutput });
  } else if (navigationOutput) {
    const { measureNavigation } = await import("./navigation-perf.mjs");
    await measureNavigation({ base, cookie, requests: navigationRequests, output: navigationOutput });
  } else {
    const test = run(["node_modules/@playwright/test/cli.js", "test",
      ...(allSpecs || filters.length ? specs : ["randomizer.spec.ts", "randomizer-wheel.spec.ts", "randomizer-picker.spec.ts", "randomizer-race.spec.ts",
        "randomizer-teams.spec.ts", "classroom-timer.spec.ts", "classroom-scoreboard.spec.ts",
        "classroom-dice.spec.ts", "classroom-seating.spec.ts", "classroom-signals.spec.ts", "classroom-screen.spec.ts",
        "classroom-poll.spec.ts", "classroom-whiteboard.spec.ts", "classroom-lesson.spec.ts", "classroom-rewards.spec.ts", "classroom-catalog.spec.ts", ...specs]),
      ...(specs.some(spec => spec.startsWith("--workers=")) ? [] : ["--workers=1"]),
      ...(specs.some(spec => spec.startsWith("--reporter=")) ? [] : ["--reporter=line"]),
      ...(specs.some(spec => spec.startsWith("--output=")) ? [] : ["--output=output/playwright/" +
        (filters.find(spec => /^classroom-[\w-]+\.spec\.ts$/.test(spec))?.replace(".spec.ts", "") ?? (filters.length ? "v17-focused" : "v17"))])]);
    process.exitCode = await new Promise(resolve => test.on("exit", resolve));
  }
  if (foreignRosterRead) throw Error("The server queried a roster before confirming ownership");
} finally {
  app?.kill();
  fixture.close();
  await pollFixture?.close();
}
