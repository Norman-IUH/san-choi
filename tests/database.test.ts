import { test, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import { cambridgeMaterial } from "../lib/cambridge-papers";
import { activitySearchTerm } from "../lib/activity-search";
import { releaseDatabase, releaseMigrations } from "../scripts/release-database.mjs";

test("all shipped migrations install in order and protect storage and public tables", async () => {
  expect(releaseMigrations.length).toBeGreaterThanOrEqual(18);
  const db = await releaseDatabase();
  try {
    expect((await db.query(`select relname from pg_class where relnamespace='public'::regnamespace
      and relkind='r' and not relrowsecurity`)).rows).toEqual([]);
    const { rows } = await db.query<{ indexname: string }>(`select indexname from pg_indexes where schemaname='public' and
      tablename in ('attempts','live_answers','classroom_poll_voters')`);
    expect(rows.map(row => row.indexname)).toEqual(expect.arrayContaining([
      "attempts_pkey", "live_answers_pkey", "classroom_poll_voters_pkey",
    ]));
    expect((await db.query("select id,public from storage.buckets order by id")).rows)
      .toEqual([{ id: "practice-voice", public: false }, { id: "teaching-media", public: false }]);
    expect((await db.query(`select rolname,has_function_privilege(rolname,'public.consume_classroom_entry(text[])','execute') as allowed
      from pg_roles where rolname in ('anon','authenticated','service_role') order by rolname`)).rows).toEqual([
      { rolname: "anon", allowed: false }, { rolname: "authenticated", allowed: false }, { rolname: "service_role", allowed: true },
    ]);
    expect((await db.query(`select proname from pg_proc where pronamespace='public'::regnamespace
      and has_function_privilege('anon',oid,'execute')`)).rows).toEqual([]);
    expect((await db.query(`select proname from pg_proc where pronamespace='public'::regnamespace
      and has_function_privilege('authenticated',oid,'execute') order by proname`)).rows).toEqual([
      { proname: "clone_classroom" }, { proname: "import_classroom_students" }, { proname: "move_classroom_student" },
    ]);
    const owner = "11111111-1111-4111-8111-111111111111";
    const other = "22222222-2222-4222-8222-222222222222";
    const path = owner + "/test.webp";
    await db.query("insert into auth.users values ($1),($2)", [owner, other]);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [owner]);
    await db.exec("set role authenticated");
    await db.query("insert into storage.objects values ('teaching-media',$1)", [path]);
    expect((await db.query("select name from storage.objects")).rows).toEqual([{ name: path }]);
    await expect(db.query("insert into storage.objects values ('practice-voice',$1)", [path])).rejects.toThrow(/row-level security/);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [other]);
    expect((await db.query("select name from storage.objects")).rows).toEqual([]);
    await expect(db.query("insert into storage.objects values ('teaching-media',$1)", [owner + "/new.webp"])).rejects.toThrow(/row-level security/);
    await db.exec("reset role; set role anon");
    expect((await db.query("select name from storage.objects")).rows).toEqual([]);
    await expect(db.query("select public.consume_ai_studio_quota(1000)")).rejects.toThrow(/permission denied/);
    await db.exec("reset role; set role authenticated");
    await expect(db.query("select public.consume_ai_studio_quota(1000)")).rejects.toThrow(/permission denied/);
    await expect(db.query("select * from private.ai_studio_quota")).rejects.toThrow(/permission denied/);
    await db.exec("reset role; set role service_role");
    const reserve = async (tokens: number) => (await db.query("select public.consume_ai_studio_quota($1) as ok", [tokens])).rows[0];
    expect(await reserve(12001)).toEqual({ ok: false });
    expect(await reserve(2000)).toEqual({ ok: true });
    await db.exec("update private.ai_studio_quota set minute_start=clock_timestamp()+interval '1 minute'");
    expect(await reserve(2000)).toEqual({ ok: true });
    expect(await reserve(2000)).toEqual({ ok: false });
    await db.exec("update private.ai_studio_quota set minute_start=clock_timestamp()-interval '2 minutes',day_requests=12");
    expect(await reserve(2000)).toEqual({ ok: false });
    await db.exec("update private.ai_studio_quota set day_requests=10,day_tokens=71000");
    expect(await reserve(2000)).toEqual({ ok: false });
    expect(await reserve(1000)).toEqual({ ok: true });
    await db.exec("update private.ai_studio_quota set minute_start=clock_timestamp()-interval '2 minutes',day_start=day_start-1");
    expect(await reserve(2000)).toEqual({ ok: true });
    expect((await db.query("select day_tokens,day_requests from private.ai_studio_quota")).rows).toEqual([{ day_tokens: 2000, day_requests: 1 }]);
  } finally { await db.close(); }
}, 30000);

test("ordered upgrade and isolated restore retain legacy submissions and activity snapshots", async () => {
  const owner = "11111111-1111-4111-8111-111111111111";
  const db = await releaseDatabase(async (database, name) => {
    if (!name.endsWith("_foundation.sql")) return;
    await database.query("insert into auth.users values ($1)", [owner]);
    const { rows } = await database.query<{ id: string }>(`insert into public.activities(owner_id,title,template,content)
      values ($1,'Original','quiz','[]') returning id`, [owner]);
    const { rows: snapshots } = await database.query<{ id: string }>(`insert into public.assignments(owner_id,activity_id,title,template,content)
      values ($1,$2,'Snapshot title','quiz','[]') returning id`, [owner, rows[0].id]);
    await database.query(`insert into public.attempts(id,assignment_id,nickname,score,total,completed_at,answers)
      values (gen_random_uuid(),$1,'Former anonymous pupil',0,1,now(),'[]')`, [snapshots[0].id]);
  });
  const snapshotQuery = `select a.title,a.show_review,a.classroom_id,t.nickname,t.score,t.total,t.student_id
    from assignments a join attempts t on t.assignment_id=a.id`;
  const expected = [{ title: "Snapshot title", show_review: false, classroom_id: null, nickname: "Former anonymous pupil",
    score: 0, total: 1, student_id: null }];
  let archive: Blob;
  try {
    expect((await db.query(snapshotQuery)).rows).toEqual(expected);
    archive = await db.dumpDataDir("gzip");
  } finally { await db.close(); }
  const restored = new PGlite({ loadDataDir: archive });
  try {
    expect((await restored.query(snapshotQuery)).rows).toEqual(expected);
    await restored.exec("set role service_role");
    expect((await restored.query("select consume_attempt_limit('student-code',$1) as allowed", ["a".repeat(64)])).rows)
      .toEqual([{ allowed: true }]);
    await restored.exec("reset role; set role anon");
    await expect(restored.query("select * from attempts")).rejects.toThrow(/permission denied/);
  } finally { await restored.close(); }
}, 30000);

test("migration provisions accounts, locks teacher rows and allows one authoritative completion", async () => {
  const db = new PGlite();
  const owner = "11111111-1111-4111-8111-111111111111";
  const other = "22222222-2222-4222-8222-222222222222";
  const student = "33333333-3333-4333-8333-333333333333";
  const assignment = "44444444-4444-4444-8444-444444444444";
  const attempt = "55555555-5555-4555-8555-555555555555";
  const session = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql as
        $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth to authenticated;
    `);
    await db.exec(await readFile("supabase/migrations/20261114113207_foundation.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/20261126104943_attempt_rate_limits.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/20261126155849_secure_game_sessions.sql", "utf8"));
    await db.exec(`insert into auth.users values ('${owner}'),('${other}'),('${student}');
      update profiles set role='student' where id='${student}';`);
    await session(owner);
    const folder = (await db.query<{id: string}>("insert into folders(name) values ('Một') returning id")).rows[0].id;
    const activity = (await db.query<{id: string}>(
      "insert into activities(title,template,content,folder_id) values ('Câu hỏi','quiz','[]',$1) returning id", [folder])).rows[0].id;
    expect((await db.query("select 'T-shirt và Hoa’s book' ilike $1 as matched", [`%${activitySearchTerm("T-shirt")}%`])).rows)
      .toEqual([{ matched: true }]);
    expect(activitySearchTerm("  Hoa’s   book %_*  ")).toBe("Hoa’s book");
    expect((await db.query("select * from activity_versions")).rows).toHaveLength(1);
    await expect(db.query("update profiles set role='admin'")).rejects.toThrow(/permission denied/);
    await session(other);
    expect((await db.query("select * from activities")).rows).toHaveLength(0);
    expect((await db.query("select * from activity_versions")).rows).toHaveLength(0);
    await expect(db.query("insert into activities(title,template,content,folder_id) values ('Test','quiz','[]',$1)", [folder])).rejects.toThrow(/foreign key/);
    await session(student);
    await expect(db.query("insert into activities(title,template,content) values ('Test','quiz','[]')")).rejects.toThrow(/row-level security/);
    await db.exec(`reset role; insert into assignments(id,owner_id,activity_id,title,template,content)
      values ('${assignment}','${owner}','${activity}','Snapshot','quiz','[]');
      insert into attempts(id,assignment_id,nickname) values ('${attempt}','${assignment}','Học sinh');`);
    await session(other);
    expect((await db.query("select * from assignments")).rows).toHaveLength(0);
    expect((await db.query("select * from attempts")).rows).toHaveLength(0);
    await expect(db.query("select * from finish_attempt($1,$2,'[]',1,2)", [assignment,attempt])).rejects.toThrow(/permission denied/);
    const scope = "a".repeat(64);
    await expect(db.query("select consume_attempt_limit('start',$1)", [scope])).rejects.toThrow(/permission denied/);
    await expect(db.query("select hangman_guess($1,$2,0,'A')", [assignment, attempt])).rejects.toThrow(/permission denied/);
    await db.exec("reset role; set role anon;");
    await expect(db.query("select * from activities")).rejects.toThrow(/permission denied/);
    await db.exec("reset role; set role service_role;");
    const useLimit = (operation: string) => db.query<{ allowed: boolean }>(
      "select consume_attempt_limit($1,$2) as allowed", [operation, scope]);
    expect((await useLimit("start")).rows[0].allowed).toBe(true);
    await db.query("update private.attempt_rate_limits set hits=179 where operation='start' and scope=$1", [scope]);
    expect((await useLimit("start")).rows[0].allowed).toBe(true);
    expect((await useLimit("start")).rows[0].allowed).toBe(false);
    expect((await useLimit("finish")).rows[0].allowed).toBe(true);
    await db.query("update private.attempt_rate_limits set hits=239 where operation='finish' and scope=$1", [scope]);
    expect((await useLimit("finish")).rows[0].allowed).toBe(true);
    expect((await useLimit("finish")).rows[0].allowed).toBe(false);
    await useLimit("media");
    await db.query("update private.attempt_rate_limits set hits=29 where operation='media' and scope=$1", [scope]);
    expect((await useLimit("media")).rows[0].allowed).toBe(true);
    expect((await useLimit("media")).rows[0].allowed).toBe(false);
    await db.query("update private.attempt_rate_limits set window_start=now()-interval '2 minutes' where operation='start' and scope=$1", [scope]);
    expect((await useLimit("start")).rows[0].allowed).toBe(true);
    const finish = (score: number) => db.query<{score: number}>("select score from finish_attempt($1,$2,'[]',$3,2)", [assignment,attempt,score]);
    expect((await finish(1)).rows[0].score).toBe(1);
    expect((await finish(2)).rows[0].score).toBe(1);
    await db.query("update assignments set deadline=now()-interval '1 second' where id=$1", [assignment]);
    await expect(finish(1)).rejects.toThrow(/assignment closed/);
    await session(owner);
    await db.query("update activities set title='Tên mới' where id=$1", [activity]);
    expect((await db.query("select title from assignments")).rows[0]).toEqual({ title: "Snapshot" });
    await db.query("delete from folders where id=$1", [folder]);
    expect((await db.query("select folder_id from activities")).rows[0]).toEqual({ folder_id: null });
    const puzzleAttempt = "66666666-6666-4666-8666-666666666666";
    await db.exec(`reset role; update assignments set template='hangman', deadline=null,
      content='[{"prompt":"Animal","answers":["CAT"]}]' where id='${assignment}';
      insert into attempts(id,assignment_id,nickname) values ('${puzzleAttempt}','${assignment}','Hangman'); set role service_role;`);
    const guess = async (letter: string | null) => (await db.query<{ guesses: string | null }>(
      "select hangman_guess($1,$2,0,$3) as guesses", [assignment, puzzleAttempt, letter])).rows[0].guesses;
    expect(await guess("ABC")).toBeNull();
    expect(await guess("B\n")).toBeNull();
    expect(await guess("B")).toBe("B");
    expect(await guess("B")).toBe("B");
    for (const letter of "DEFGH") await guess(letter);
    expect(await guess("C")).toBe("BDEFGH");
    expect(await guess(null)).toBe("BDEFGH");
    await db.query("update assignments set closed=true where id=$1", [assignment]);
    expect(await guess(null)).toBeNull();
    await db.exec("reset role");
    const migrationFiles = await readdir("supabase/migrations");
    const libraryMigration = migrationFiles.find(file => file.endsWith("_english_learning_library.sql"))!;
    await db.exec(await readFile("supabase/migrations/" + libraryMigration, "utf8"));
    await session(owner);
    expect((await db.query("select vocabulary_lesson_id from activities where id=$1", [activity])).rows[0])
      .toEqual({ vocabulary_lesson_id: null });
    const word = (await db.query<{ id: string }>(
      "insert into vocabulary_entries(word,meaning,level,topic) values ('book','sách','Kids','School') returning id")).rows[0].id;
    const lesson = (await db.query<{ id: string }>(
      "insert into vocabulary_lessons(title,level,skill,topic,unit,difficulty,entry_keys) values ('Read','Kids','Vocabulary','School','Unit 1','gentle',array[$1::text]) returning id",
      [word])).rows[0].id;
    await db.query("insert into activities(title,template,content,vocabulary_lesson_id) values ('Read','quiz','[]',$1)", [lesson]);
    await expect(db.query("update activities set vocabulary_lesson_id=$1 where id=$2", [lesson, activity])).rejects.toThrow(/permission denied/);
    await expect(db.query("update vocabulary_entries set uk=$1", [other + "/aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa.wav"])).rejects.toThrow(/check constraint/);
    await session(other);
    expect((await db.query("select id from vocabulary_entries")).rows).toHaveLength(0);
    expect((await db.query("select id from vocabulary_lessons")).rows).toHaveLength(0);
    await expect(db.query("insert into activities(title,template,content,vocabulary_lesson_id) values ('Test','quiz','[]',$1)", [lesson]))
      .rejects.toThrow(/foreign key/);
    await session(student);
    await expect(db.query("insert into vocabulary_entries(word,meaning,level,topic) values ('book','sách','Kids','School')"))
      .rejects.toThrow(/row-level security/);
    await db.exec("reset role; set role anon;");
    await expect(db.query("select id from vocabulary_entries")).rejects.toThrow(/permission denied/);
    await db.exec("reset role");
    const archiveMigration = migrationFiles.find(file => file.endsWith("_vocabulary_archive.sql"))!;
    await db.exec(await readFile("supabase/migrations/" + archiveMigration, "utf8"));
    await session(owner);
    await db.query("update vocabulary_entries set archived_at=now() where id=$1", [word]);
    expect((await db.query("select id from vocabulary_entries where id=$1 and archived_at is not null", [word])).rows).toHaveLength(1);
    expect((await db.query("select entry_keys from vocabulary_lessons where id=$1", [lesson])).rows).toEqual([{ entry_keys: [word] }]);
    await expect(db.query("insert into activities(title,template,content,visibility) values ('Private key','quiz','[{\"practice\":{}}]','public')"))
      .rejects.toThrow(/practice_activities_private/);
    await db.exec("reset role");
    const planMigration = migrationFiles.find(file => file.endsWith("_lesson_builder.sql"))!;
    await db.exec(await readFile("supabase/migrations/" + planMigration, "utf8"));
    await session(owner);
    expect((await db.query("select plan,entry_keys from vocabulary_lessons where id=$1", [lesson])).rows)
      .toEqual([{ plan: null, entry_keys: [word] }]);
    const plan = { version: 1, notes: "PRIVATE PLAN NOTE", steps: [{ kind: "activity", source: activity }] };
    const createPlan = () => db.query<{ id: string }>(`insert into vocabulary_lessons(title,level,skill,topic,unit,difficulty,entry_keys,plan)
      values ('Plan','Kids','Vocabulary','School','Unit 1','gentle','{}',$1) returning id`, [JSON.stringify(plan)]);
    const planId = (await createPlan()).rows[0].id;
    await session(other);
    await expect(createPlan()).rejects.toThrow(/outside owner workspace/);
    expect((await db.query("select plan from vocabulary_lessons where id=$1", [planId])).rows).toHaveLength(0);
    await db.exec("reset role; set role anon;");
    await expect(db.query("select plan from vocabulary_lessons")).rejects.toThrow(/permission denied/);
    await db.exec("reset role; set role service_role;");
    await db.query("update assignments set lesson_id=$1, lesson_step=$2 where id=$3", [planId, attempt, assignment]);
    expect((await db.query("select lesson_id, lesson_step from assignments where id=$1", [assignment])).rows)
      .toEqual([{ lesson_id: planId, lesson_step: attempt }]);
    await db.exec("reset role");
    const assessmentMigration = migrationFiles.find(file => file.endsWith("_manual_assessment.sql"))!;
    await db.exec(await readFile("supabase/migrations/" + assessmentMigration, "utf8"));
    const manualId = "77777777-7777-4777-8777-777777777777";
    const submission = "88888888-8888-4888-8888-888888888888";
    const rubric = { version: 1, skill: "Writing", level: "Kids", rubric: [{ title: "Words", max: 4, description: "Clear words" }] };
    const createAssessment = () => db.query("insert into assignments(id,owner_id,title,template,content,lesson_id,lesson_step,assessment) values ($1,$2,'Writing','speaking','[]',$3,$4,$5)",
      [manualId, owner, planId, attempt, JSON.stringify(rubric)]);
    await db.exec("set role service_role");
    await expect(createAssessment()).rejects.toThrow(/lesson draft/);
    await db.query("update vocabulary_lessons set plan = plan || '{\"draft\":false}' where id=$1", [planId]);
    await createAssessment();
    await db.query("insert into attempts(id,assignment_id,nickname) values ($1,$2,'Synthetic')", [submission, manualId]);
    expect((await db.query("select state from manual_reviews")).rows).toHaveLength(0);
    await db.query("select * from finish_attempt($1,$2,'[]',null,0)", [manualId, submission]);
    await db.query("select * from finish_attempt($1,$2,'[{\"answer\":[\"replacement\"]}]',null,0)", [manualId, submission]);
    await session(owner);
    expect((await db.query("select state from manual_reviews")).rows).toEqual([{ state: "pending" }]);
    expect((await db.query("select answers from attempts where id=$1", [submission])).rows).toEqual([{ answers: [] }]);
    await expect(db.query("update manual_reviews set total=4")).rejects.toThrow(/permission denied/);
    await session(other);
    expect((await db.query("select * from manual_reviews")).rows).toHaveLength(0);
    await db.exec("reset role; set role anon");
    await expect(db.query("select * from manual_reviews")).rejects.toThrow(/permission denied/);
    await db.exec(`reset role;
      create schema storage;
      create table storage.buckets (id text primary key, name text, public boolean, file_size_limit integer, allowed_mime_types text[]);`);
    const voiceMigration = migrationFiles.find(file => file.endsWith("_voice_recording.sql"))!;
    await db.exec(await readFile("supabase/migrations/" + voiceMigration, "utf8"));
    expect((await db.query("select public,file_size_limit from storage.buckets where id='practice-voice'")).rows)
      .toEqual([{ public: false, file_size_limit: 2097152 }]);
    await db.query("update assignments set assessment = assessment || '{\"skill\":\"Speaking\"}', content='[{\"practice\":{\"production\":{}}}]' where id=$1", [manualId]);
    const openAttempt = "99999999-9999-4999-8999-999999999999";
    await db.query("insert into attempts(id,assignment_id,nickname) values ($1,$2,'Voice QA')", [openAttempt, manualId]);
    const attached = (target: string, index = 0) => db.query("select attach_voice_clip($1,$2,$3,$4,$5,4,now()+interval '1 day') as attached",
      [manualId, target, index, `${owner}/aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa.wav`, "f".repeat(64)]);
    await session(owner);
    await expect(attached(openAttempt)).rejects.toThrow(/permission denied/);
    await expect(db.query("select * from voice_recordings")).rejects.toThrow(/permission denied/);
    await db.exec("reset role; set role service_role");
    expect((await attached(submission)).rows).toEqual([{ attached: false }]);
    expect((await attached(openAttempt, 1)).rows).toEqual([{ attached: false }]);
    expect((await attached(openAttempt)).rows).toEqual([{ attached: true }]);
    expect((await attached(openAttempt)).rows).toEqual([{ attached: false }]);
    await db.exec("reset role");
    const vocabularyReview = migrationFiles.find(file => file.endsWith("_vocabulary_review.sql"))!;
    await db.exec(await readFile("supabase/migrations/" + vocabularyReview, "utf8"));
    await session(owner);
    await db.query("insert into vocabulary_reviews(entry_key,state,signature,note) values ($1,'approved',$2,'QA reviewed')", [word, "a".repeat(64)]);
    await session(other);
    expect((await db.query("select state from vocabulary_reviews")).rows).toHaveLength(0);
    await session(owner);
    await db.query("update vocabulary_entries set meaning='cuốn sách' where id=$1", [word]);
    expect((await db.query("select state, note from vocabulary_reviews")).rows).toEqual([{ state: "pending", note: "QA reviewed" }]);
    await db.exec("reset role");
    await db.exec(await readFile("supabase/migrations/20261126122018_assignment_answer_review.sql", "utf8"));
    for (const file of migrationFiles.filter(file => file.endsWith("_classroom_roster.sql") || file.endsWith("_classroom_assignments.sql")).sort()) {
      await db.exec(await readFile("supabase/migrations/" + file, "utf8"));
    }
    await session(owner);
    const room = (await db.query<{ id: string }>("insert into classrooms(name,level) values ('Synthetic','Movers') returning id")).rows[0].id;
    await db.query("select import_classroom_students($1,array['Same name','Same name'])", [room]);
    const ids = (await db.query<{ id: string }>("select id from students order by id")).rows.map(row => row.id);
    expect(ids).toHaveLength(2);
    expect(ids[0]).not.toBe(ids[1]);
    const cloned = (await db.query<{ id: string }>("select clone_classroom($1,true) as id", [room])).rows[0].id;
    expect((await db.query("select student_id from classroom_members where classroom_id=$1", [cloned])).rows).toHaveLength(2);
    await session(other);
    expect((await db.query("select id from classrooms")).rows).toHaveLength(0);
    expect((await db.query("select id from students")).rows).toHaveLength(0);
    await expect(db.query("select code_hash from students")).rejects.toThrow(/permission denied/);
    await expect(db.query("select import_classroom_students($1,array['Unowned'])", [room])).rejects.toThrow(/no rows/);
    await db.exec("reset role; set role service_role");
    const firstCode = "b".repeat(64), secondCode = "c".repeat(64);
    await db.query("update students set code_hash=$1 where id=$2", [firstCode, ids[0]]);
    await db.query("update students set code_hash=$1 where id=$2", [secondCode, ids[1]]);
    const snapshot = JSON.stringify({ title: "Class snapshot", template: "quiz", content: [], show_score: true, show_review: false });
    const classAssignment = (await db.query<{ id: string }>("select assign_classroom($1,$2,array[$3::uuid],2,$4) as id",
      [owner, room, ids[0], snapshot])).rows[0].id;
    const start = async (code: string) => (await db.query<{ attempt_id: string | null; issue: string | null }>(
      "select * from open_classroom_attempt($1,$2,null,false)", [classAssignment, code])).rows[0];
    await db.query("update classroom_members set removed_at=now() where classroom_id=$1 and student_id=$2", [room, ids[0]]);
    expect((await start(secondCode)).issue).toBe("code");
    await expect(db.query("insert into attempts(id,assignment_id,nickname) values (gen_random_uuid(),$1,'No code')",
      [classAssignment])).rejects.toThrow(/classroom identity required/);
    const first = (await start(firstCode)).attempt_id;
    expect(first).toBeTruthy();
    expect((await start(firstCode)).attempt_id).toBe(first);
    await db.query("select * from finish_attempt($1,$2,'[]',0,1)", [classAssignment, first]);
    const second = (await start(firstCode)).attempt_id;
    expect(second).not.toBe(first);
    await db.query("select * from finish_attempt($1,$2,'[]',1,1)", [classAssignment, second]);
    expect((await start(firstCode)).issue).toBe("tries");
    await db.query("update assignments set deadline=now()-interval '1 second' where id=$1", [classAssignment]);
    expect((await start(firstCode)).issue).toBe("closed");
    await db.query("update assignments set deadline=null where id=$1", [classAssignment]);
    const codeScope = "e".repeat(64);
    expect((await db.query("select consume_attempt_limit('student-code',$1) as allowed", [codeScope])).rows).toEqual([{ allowed: true }]);
    await db.query("update private.attempt_rate_limits set hits=60 where operation='student-code' and scope=$1", [codeScope]);
    expect((await db.query("select consume_attempt_limit('student-code',$1) as allowed", [codeScope])).rows).toEqual([{ allowed: false }]);
    await db.query("update students set code_hash=null,code_version=gen_random_uuid() where id=$1", [ids[0]]);
    expect((await start(firstCode)).issue).toBe("code");
    expect((await db.query("select valid_classroom_attempt($1,$2) as valid", [classAssignment, second])).rows).toEqual([{ valid: false }]);
    await db.query("delete from students where id=$1", [ids[0]]);
    expect((await db.query("select student_id from attempts where assignment_id=$1", [classAssignment])).rows).toHaveLength(0);
    await db.exec(`reset role; create schema realtime;
      create table realtime.sent(payload jsonb, event text, topic text, private boolean);
      create function realtime.send(jsonb,text,text,boolean) returns void language sql as $$
        insert into realtime.sent values ($1,$2,$3,$4);
      $$;
      grant usage on schema realtime to service_role;
      grant all on realtime.sent to service_role;`);
    const liveMigration = migrationFiles.find(file => file.endsWith("_live_classroom.sql"));
    if (!liveMigration) throw Error("Missing live classroom migration");
    await db.exec(await readFile("supabase/migrations/" + liveMigration, "utf8"));
    await db.exec("set role service_role");
    const live = (await db.query<{ id:string }>(`insert into live_rooms(owner_id,code,title,template,items,pace)
      values ($1,'ABCDEF123456','Synthetic live','quiz','[{},{}]','teacher') returning id`,[owner])).rows[0].id;
    const hash="a".repeat(64);
    expect((await db.query("select join_live_room($1,$2,null) as status",[live,hash])).rows).toEqual([{status:"ok"}]);
    await db.query("update live_players set ready=true where room_id=$1",[live]);
    expect((await db.query("select control_live_room($1,$2,'start',0) as ok",[live,other])).rows).toEqual([{ok:false}]);
    await db.query("select control_live_room($1,$2,'start',0)",[live,owner]);
    await db.query("select submit_live_answer($1,$2,0,array[0::smallint],true)",[live,hash]);
    await db.query("select submit_live_answer($1,$2,0,array[1::smallint],false)",[live,hash]);
    expect((await db.query("select choices,correct from live_answers where room_id=$1",[live])).rows).toEqual([{choices:[0],correct:true}]);
    await db.query("select control_live_room($1,$2,'pause',0)",[live,owner]);
    expect((await db.query("select submit_live_answer($1,$2,1,array[0::smallint],true) as status",[live,hash])).rows).toEqual([{status:"paused"}]);
    const capacity=(await db.query<{id:string}>(`insert into live_rooms(owner_id,code,title,template,items,pace)
      values ($1,'ABCDEF123457','Capacity QA','quiz','[{}]','student') returning id`,[owner])).rows[0].id;
    for(let i=0;i<30;i++) await db.query("select join_live_room($1,$2,null)",[capacity,i.toString(16).padStart(64,"0")]);
    expect((await db.query("select join_live_room($1,$2,null) as status",[capacity,hash])).rows).toEqual([{status:"full"}]);
    await db.exec("reset role");
    const pollMigration = migrationFiles.find(file => file.endsWith("_classroom_live_poll.sql"));
    if (!pollMigration) throw Error("Missing poll migration");
    await db.exec(await readFile("supabase/migrations/" + pollMigration, "utf8"));
    await expect(db.query(`insert into classroom_polls(owner_id,classroom_id,code,question,options,kind)
      values ($1,$2,'ABCDABCDABCE','Mẫu',array['Một','Hai'],'single')`, [other, room])).rejects.toThrow(/foreign key/);
    const poll = (await db.query<{ id: string }>(`insert into classroom_polls(owner_id,code,question,options,kind,phase)
      values ($1,'ABCDABCDABCD','Mẫu',array['Một','Hai','Ba'],'multiple','open') returning id`, [owner])).rows[0].id;
    await session(other);
    await expect(db.query("select * from classroom_polls")).rejects.toThrow(/permission denied/);
    await expect(db.query("select join_classroom_poll($1,$2,null)", [poll, hash])).rejects.toThrow(/permission denied/);
    await db.exec("reset role; set role service_role");
    const joinPoll = (token: string) => db.query("select join_classroom_poll($1,$2,null) as status", [poll, token]);
    const votePoll = (token: string, choices: number[]) => db.query("select vote_classroom_poll($1,$2,$3::smallint[]) as status", [poll, token, choices]);
    expect((await joinPoll(hash)).rows).toEqual([{ status: "ok" }]);
    expect((await votePoll(hash, [0, 0])).rows).toEqual([{ status: "invalid" }]);
    expect((await votePoll(hash, [3])).rows).toEqual([{ status: "invalid" }]);
    expect((await votePoll(hash, [0, 2])).rows).toEqual([{ status: "ok" }]);
    const topics = (await db.query<{ host_topic: string; guest_topic: string }>(
      "select host_topic,guest_topic from classroom_polls where id=$1", [poll])).rows[0];
    expect((await db.query("select topic,payload from realtime.sent where topic in ($1,$2)", [topics.host_topic, topics.guest_topic])).rows)
      .toEqual([{ topic: topics.host_topic, payload: {} }]);
    expect((await votePoll(hash, [1])).rows).toEqual([{ status: "already" }]);
    const another = "f".repeat(64);
    expect((await joinPoll(another)).rows).toEqual([{ status: "ok" }]);
    await db.query(`insert into classroom_poll_voters(poll_id,token_hash)
      select $1,lpad(to_hex(n),64,'0') from generate_series(1,48) n`, [poll]);
    expect((await joinPoll("e".repeat(64))).rows).toEqual([{ status: "full" }]);
    await db.query("update classroom_polls set phase='closed' where id=$1", [poll]);
    expect((await db.query("select payload from realtime.sent where topic=$1", [topics.guest_topic])).rows)
      .toEqual([{ payload: {} }]);
    expect((await votePoll(another, [1])).rows).toEqual([{ status: "closed" }]);
    expect((await db.query("select choices from classroom_poll_voters where poll_id=$1 and token_hash=$2", [poll, hash])).rows)
      .toEqual([{ choices: [0, 2] }]);
    await db.query("update classroom_polls set expires_at=now()-interval '1 second' where id=$1", [poll]);
    expect((await joinPoll(hash)).rows).toEqual([{ status: "closed" }]);
    await db.exec("reset role");
    const toolSteps = migrationFiles.find(file => file.endsWith("_lesson_classroom_tool_steps.sql"));
    if (!toolSteps) throw Error("Missing lesson tools migration");
    await db.exec(await readFile("supabase/migrations/" + toolSteps, "utf8"));
    await session(owner);
    const createToolLesson = (source: string) => db.query(`insert into vocabulary_lessons(title,level,skill,topic,unit,difficulty,entry_keys,plan)
      values ('Tools','Kids','Vocabulary','School','Unit 1','gentle','{}',$1::jsonb) returning id`,
    [JSON.stringify({ version: 1, steps: [{ kind: "tool", source }] })]);
    expect((await createToolLesson("timer")).rows).toHaveLength(1);
    await expect(createToolLesson("invalid")).rejects.toThrow("invalid classroom tool step");
    await db.exec("reset role");
    const vocabularyV18 = migrationFiles.find(file => file.endsWith("_v18_vocabulary_enrichment.sql"))!;
    await db.exec(await readFile("supabase/migrations/" + vocabularyV18, "utf8"));
    await session(owner);
    expect((await db.query("select meaning, ipa_us, example_vi from vocabulary_entries where id=$1", [word])).rows)
      .toEqual([{ meaning: "cuốn sách", ipa_us: "", example_vi: "" }]);
    await db.query("update vocabulary_reviews set state='approved' where entry_key=$1", [word]);
    await db.query(`update vocabulary_entries set ipa_us='/bʊk/', example_vi='Đây là sách.',
      image='/illustrations/starters/book.webp', uk='/audio/vocabulary/v18/kids/book-word-uk.mp3',
      us='/audio/vocabulary/v18/kids/book-word-us.mp3' where id=$1`, [word]);
    expect((await db.query("select state, note from vocabulary_reviews where entry_key=$1", [word])).rows)
      .toEqual([{ state: "pending", note: "QA reviewed" }]);
    await expect(db.query("update vocabulary_entries set uk=$1 where id=$2",
      ["/audio/vocabulary/v18/kids/book-example-uk.mp3", word])).rejects.toThrow(/check constraint/);
    await session(other);
    expect((await db.query("update vocabulary_entries set example_vi='foreign' where id=$1 returning id", [word])).rows).toEqual([]);
    expect((await db.query("select ipa_us, example_vi from vocabulary_entries where id=$1", [word])).rows).toEqual([]);

    const setTwo = cambridgeMaterial("flyers", "reading", 6, "2")!;
    await session(owner);
    const source = (await db.query<{ id: string }>("insert into activities(title,template,content) values ($1,$2,$3) returning id",
      [setTwo.title, setTwo.template, JSON.stringify(setTwo.items)])).rows[0].id;
    const step = "f1111111-1111-4111-8111-111111111111";
    await db.query("update vocabulary_lessons set plan=$1 where id=$2", [
      JSON.stringify({ version: 1, draft: false, objectives: "", notes: "", homework: "", minutes: 35,
        steps: [{ id: step, kind: "activity", source, phase: "practice", minutes: 10 }] }), lesson,
    ]);
    const lessonSnapshot = JSON.stringify({ title: setTwo.title, activity_id: source, lesson_id: lesson,
      lesson_step: step, template: setTwo.template, content: setTwo.items,
      show_score: true, show_review: false });
    await db.exec("reset role; set role service_role");
    const archivedSnapshot = (await db.query<{ id: string }>("select assign_classroom($1,$2,array[$3::uuid],1,$4) as id",
      [owner, room, ids[1], lessonSnapshot])).rows[0].id;
    await session(owner);
    await db.query("update activities set content='[]' where id=$1", [source]);
    expect((await db.query("select lesson_id, content->0->'answers' as answer from assignments where id=$1",
      [archivedSnapshot])).rows).toEqual([{ lesson_id: lesson, answer: setTwo.items[0].answers }]);
  } finally {
    await db.close();
  }
}, 20000);
