import { PGlite } from "@electric-sql/pglite";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";

const localSecret = "local-poll-fixture-only";
export const pollFixtureSecret = localSecret;

export async function createPollFixture(teacher, classroom, student) {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated;
    create schema realtime;
    create function realtime.send(jsonb,text,text,boolean) returns void language plpgsql as $$begin return; end;$$;
    grant usage on schema realtime to service_role;
  `);
  const migrationNames = await readdir("supabase/migrations");
  for (const suffix of ["_foundation.sql", "_attempt_rate_limits.sql", "_english_learning_library.sql", "_lesson_builder.sql",
    "_classroom_roster.sql", "_classroom_assignments.sql", "_classroom_live_poll.sql", "_lesson_classroom_tool_steps.sql", "_classroom_access_limits.sql"]) {
    const name = migrationNames.find(file => file.endsWith(suffix));
    if (!name) throw Error("Missing fixture migration " + suffix);
    await db.exec(await readFile("supabase/migrations/" + name, "utf8"));
  }
  await db.query("insert into auth.users values ($1)", [teacher]);
  await db.query("insert into classrooms(id,owner_id,name,level) values ($1,$2,'Lớp mẫu','Starters')", [classroom, teacher]);
  const hash = createHash("sha256").update("FixtureStudentCode01").digest("hex");
  await db.query("insert into students(id,owner_id,name,code_hash) values ($1,$2,'Bạn mẫu',$3)", [student, teacher, hash]);
  await db.query("insert into classroom_members(owner_id,classroom_id,student_id) values ($1,$2,$3)", [teacher, classroom, student]);
  await db.exec("set role service_role");
  return {
    async lesson(request, url, json) {
      try {
        const rows = await db.transaction(async tx => {
          await tx.exec("set local role authenticated");
          await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [teacher]);
          if (request.method === "GET") {
            const id = url.searchParams.get("id")?.replace(/^eq\./, "");
            return (await tx.query("select * from vocabulary_lessons where id=$1 and owner_id=$2", [id, teacher])).rows;
          }
          const chunks = [];
          for await (const chunk of request) chunks.push(chunk);
          const input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          const values = [input.title, input.level, input.skill, input.topic, input.unit, JSON.stringify(input.plan), teacher];
          const sql = "insert into vocabulary_lessons(title,level,skill,topic,unit,difficulty,entry_keys,plan,owner_id) " +
            "values ($1,$2,$3,$4,$5,'gentle','{}',$6::jsonb,$7) returning id";
          return (await tx.query(sql, values)).rows;
        });
        return json(request.headers.accept?.includes("application/vnd.pgrst.object") ? rows[0] ?? null : rows);
      }
      catch { return json({ message: "Lesson fixture database request failed" }, 500); }
    },
    async handle(request, url, json) {
      if (request.headers.authorization !== "Bearer " + localSecret) return json({ message: "Fixture service required" }, 401);
      try {
        const params = url.searchParams;
        const isObject = request.headers.accept?.includes("application/vnd.pgrst.object");
        const returnRows = rows => json(isObject ? rows[0] ?? null : rows);
        async function body() {
          const chunks = [];
          for await (const chunk of request) chunks.push(chunk);
          return JSON.parse(Buffer.concat(chunks).toString("utf8"));
        }
        if (url.pathname.startsWith("/rest/v1/rpc/")) {
          const fn = url.pathname.split("/").at(-1);
          const data = await body();
          const commands = {
            consume_attempt_limit: ["$1,$2", [data.p_operation, data.p_scope]],
            consume_classroom_entry: ["$1::text[]", [data.p_scopes]],
            join_classroom_poll: ["$1,$2,$3", [data.p_poll, data.p_hash, data.p_code]],
            vote_classroom_poll: ["$1,$2,$3::smallint[]", [data.p_poll, data.p_hash, data.p_choices]],
            poll_voter_valid: ["$1,$2", [data.p_poll, data.p_voter]],
          };
          if (!Object.hasOwn(commands, fn)) return json({ message: "Unknown fixture RPC" }, 404);
          const [placeholders, values] = commands[fn];
          return json((await db.query(`select ${fn}(${placeholders}) as result`, values)).rows[0].result);
        }
        const table = url.pathname === "/rest/v1/classroom_polls" ? "classroom_polls" : "classroom_poll_voters";
        if (request.method === "POST" && table === "classroom_polls") {
          const input = await body();
          return returnRows((await db.query("insert into classroom_polls(owner_id,classroom_id,code,question,options,kind) values ($1,$2,$3,$4,$5,$6) returning id",
            [input.owner_id, input.classroom_id, input.code, input.question, input.options, input.kind])).rows);
        }
        const allowed = new Set(["id","owner_id","classroom_id","code","question","options","kind","phase","guest_topic",
          "host_topic","expires_at","created_at","poll_id","choices","token_hash"]);
        const select = (params.get("select") ?? "id").split(",");
        if (!select.every(column => allowed.has(column))) return json({ message: "Unknown fixture columns" }, 400);
        const filters = [], values = [];
        for (const [column, filter] of params) {
          if (!allowed.has(column)) continue;
          if (filter === "not.is.null") { filters.push(column + " is not null"); continue; }
          const [operator] = filter.split(".");
          if (!["eq","gt"].includes(operator)) return json({ message: "Unknown fixture filter" }, 400);
          values.push(filter.slice(operator.length + 1));
          filters.push(column + (operator === "eq" ? " = $" : " > $") + values.length);
        }
        const where = filters.length ? " where " + filters.join(" and ") : "";
        if (request.method === "PATCH" && table === "classroom_polls") {
          const input = await body();
          values.push(input.phase);
          return returnRows((await db.query(`update classroom_polls set phase=$${values.length}${where} returning id`, values)).rows);
        }
        if (request.method === "GET") {
          const order = params.get("order") === "created_at.desc" ? " order by created_at desc" : "";
          return returnRows((await db.query(`select ${select.join(",")} from ${table}${where}${order} limit 50`, values)).rows);
        }
        return json({ message: "Unexpected fixture method" }, 405);
      } catch {
        return json({ message: "Poll fixture database request failed" }, 500);
      }
    },
    close: () => db.close(),
  };
}
