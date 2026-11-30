import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { releaseDatabase } from "./release-database.mjs";

registerHooks({ resolve(specifier, context, next) {
  if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const source = new URL(specifier + ".ts", context.parentURL);
    if (existsSync(source)) return next(source.href, context);
  }
  return next(specifier, context);
} });
const { splitByTeams } = await import("../lib/randomizer/teams.ts");
const { defaultRandomSource } = await import("../lib/randomizer/random.ts");
const { parseParticipants } = await import("../lib/randomizer/participants.ts");
const { classroomEntryScopes } = await import("../lib/student-code.ts");
const db = await releaseDatabase();
const rows = async (sql, params = []) => (await db.query(sql, params)).rows;
const one = async (sql, params = []) => (await rows(sql, params))[0];
const code = index => (index + 1).toString(16).padStart(64, "0");
const metrics = {};
const rss = () => Math.round(process.memoryUsage.rss() / 1024 ** 2 * 10) / 10;
const round = value => Math.round(value * 100) / 100;
async function measure(label, count, operation) {
  const start = performance.now();
  const initialRss = rss();
  let sampledPeakRss = initialRss;
  const results = await Promise.allSettled(Array.from({ length: count }, async (_, index) => {
    const issued = performance.now();
    try { return { value: await operation(index), elapsed: performance.now() - issued }; }
    finally { sampledPeakRss = Math.max(sampledPeakRss, rss()); }
  }));
  const duration = performance.now() - start;
  const values = results.flatMap(result => result.status === "fulfilled" ? [result.value] : []);
  const latencies = values.map(value => value.elapsed).sort((a, b) => a - b);
  const quantile = rank => latencies.length ? round(latencies[Math.ceil(rank * latencies.length) - 1]) : null;
  metrics[label] = { count, p50Ms: quantile(.5), p95Ms: quantile(.95), p99Ms: quantile(.99),
    operationsPerSecond: round(count / duration * 1000), errors: count - values.length, initialRssMiB: initialRss, sampledPeakRssMiB: sampledPeakRss };
  if (values.length !== count) throw new AggregateError(results.flatMap(result => result.status === "rejected" ? [result.reason] : []), label);
  return values.map(value => value.value);
}

const owner = "11111111-1111-4111-8111-111111111111";
try {
  await db.query("insert into auth.users values ($1)", [owner]);
  const { id: classroom } = await one("insert into classrooms(owner_id,name,level) values ($1,'Synthetic','Starters') returning id", [owner]);
  await db.query(`with roster as (insert into students(owner_id,name,code_hash)
    select $1,'Synthetic '||n,lpad(to_hex(n),64,'0') from generate_series(1,100) n returning id)
    insert into classroom_members(owner_id,classroom_id,student_id) select $1,$2,id from roster`, [owner, classroom]);
  const { id: assignment } = await one(`select assign_classroom($1,$2,null,1,
    '{"title":"Load","template":"quiz","content":[],"show_score":true,"show_review":false}') as id`, [owner, classroom]);
  const { id: live } = await one(`insert into live_rooms(owner_id,code,title,template,items,pace)
    values ($1,'ABCDEF123456','Load','quiz','[{}]','student') returning id`, [owner]);
  const { id: poll } = await one(`insert into classroom_polls(owner_id,code,question,options,kind,phase)
    values ($1,'ABCDABCDABCD','Load',array['One','Two'],'single','open') returning id`, [owner]);
  await db.exec("set role service_role");

  const allowEntry = async (hash, network = "same-school", target = `assignment:${assignment}`, group = classroom) => (await one(
    "select consume_classroom_entry($1::text[]) as ok", [classroomEntryScopes("local-qa-only", network, group, target, hash)])).ok;
  const beforeReset = 60_000 - Date.now() % 60_000;
  if (beforeReset < 2_000) await new Promise(resolve => setTimeout(resolve, beforeReset + 20));
  const [attempts, spam] = await Promise.all([
    measure("assignmentStartSameNetwork", 100, async index => {
      assert.equal(await allowEntry(code(index)), true);
      const opened = await one("select * from open_classroom_attempt($1,$2,null,false)", [assignment, code(index)]);
      assert.equal(opened.issue, null);
      assert.ok(opened.attempt_id);
      return opened.attempt_id;
    }),
    measure("repeatInvalidCodeSameNetwork", 20, async () => {
      const hash = "d".repeat(64);
      if (!await allowEntry(hash)) return false;
      assert.equal((await one("select * from open_classroom_attempt($1,$2,null,false)", [assignment, hash])).issue, "code");
      return true;
    }),
  ]);
  assert.equal(spam.filter(Boolean).length, 8);
  metrics.repeatInvalidCodeSameNetwork.rateLimited = 12;
  assert.equal(new Set(attempts).size, 100);
  assert.equal((await one("select attempt_id from open_classroom_attempt($1,$2,$3,true)", [assignment, code(1), attempts[0]])).attempt_id, attempts[1]);
  assert.equal((await one("select valid_classroom_attempt($1,gen_random_uuid()) as ok", [assignment])).ok, false);

  await measure("assignmentFinish", 100, async index => {
    const finish = () => one("select score from finish_attempt($1,$2,'[]',$3,1)", [assignment, attempts[index], index % 2]);
    assert.deepEqual(await Promise.all([finish(), finish()]), [{ score: index % 2 }, { score: index % 2 }]);
  });
  await measure("assignmentRetry", 100, async index => {
    assert.equal((await one("select score from finish_attempt($1,$2,'[]',$3,1)", [assignment, attempts[index], 1 - index % 2])).score, index % 2);
  });
  assert.equal((await one("select count(*)::int as n from attempts where assignment_id=$1 and completed_at is not null", [assignment])).n, 100);
  const rotating = await measure("rotatingCodesOneNetwork", 181, index => allowEntry(code(index), "rotating-qa", "qa-target", "qa-class"));
  assert.equal(rotating.filter(Boolean).length, 180);
  metrics.rotatingCodesOneNetwork.rateLimited = 1;

  await measure("liveJoin", 30, async index => {
    assert.equal((await one("select join_live_room($1,$2,null) as status", [live, code(index)])).status, "ok");
  });
  assert.equal((await one("select join_live_room($1,$2,null) as status", [live, code(30)])).status, "full");
  await db.query("update live_players set ready=true where room_id=$1", [live]);
  assert.equal((await one("select control_live_room($1,$2,'start',0) as ok", [live, owner])).ok, true);
  assert.equal((await one("select submit_live_answer($1,$2,0,array[0::smallint],true) as status", [live, "a".repeat(64)])).status, "denied");
  await measure("liveAnswer", 30, async index => {
    await one("select submit_live_answer($1,$2,0,array[0::smallint],true)", [live, code(index)]);
  });
  await one("select submit_live_answer($1,$2,0,array[1::smallint],false)", [live, code(0)]);
  assert.deepEqual(await one("select count(*)::int as n,bool_and(correct) as correct from live_answers where room_id=$1", [live]), { n: 30, correct: true });

  await measure("pollJoin", 50, async index => {
    assert.equal((await one("select join_classroom_poll($1,$2,null) as status", [poll, code(index)])).status, "ok");
  });
  assert.equal((await one("select join_classroom_poll($1,$2,null) as status", [poll, code(50)])).status, "full");
  assert.equal((await one("select vote_classroom_poll($1,$2,array[0::smallint]) as status", [poll, "a".repeat(64)])).status, "denied");
  await measure("pollVote", 50, async index => {
    assert.equal((await one("select vote_classroom_poll($1,$2,array[0::smallint]) as status", [poll, code(index)])).status, "ok");
  });
  assert.equal((await one("select vote_classroom_poll($1,$2,array[1::smallint]) as status", [poll, code(0)])).status, "already");

  const roster = Array.from({ length: 200 }, (_, index) => ({ id: String(index), name: `Synthetic ${index}` }));
  await measure("randomizerTeamSplit200", 30, () => {
    const teams = splitByTeams(defaultRandomSource, parseParticipants(roster), 8);
    assert.equal(new Set(teams.flat().map(person => person.id)).size, 200);
    assert.ok(teams.every(team => team.length === 25));
  });
} finally {
  await db.close();
  const directory = new URL("../output/playwright/", import.meta.url);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL("v191-load.json", directory), JSON.stringify(metrics, null, 2) + "\n");
  console.table(metrics);
}
