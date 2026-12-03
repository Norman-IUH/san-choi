import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";

const directory = new URL("../supabase/migrations/", import.meta.url);
export const releaseMigrations = (await readdir(directory)).filter(name => name.endsWith(".sql")).sort();

/** @param {(db: PGlite, name: string) => Promise<void>} [afterMigration] */
export async function releaseDatabase(afterMigration) {
  const db = new PGlite();
  try {
    // shortcut: model platform SQL dependencies only, use isolated Supabase for service and socket verification.
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql as
        $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth to authenticated;
      create schema storage;
      create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
      create table storage.objects(bucket_id text references storage.buckets(id), name text, primary key(bucket_id,name));
      create function storage.foldername(name text) returns text[] language sql immutable as
        $$select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1]$$;
      alter table storage.objects enable row level security;
      grant usage on schema storage to anon, authenticated;
      grant select, insert on storage.objects to anon, authenticated;
      create schema realtime;
      create table realtime.sent(payload jsonb, event text, topic text, private boolean);
      create function realtime.send(jsonb,text,text,boolean) returns void language sql as
        $$insert into realtime.sent values ($1,$2,$3,$4)$$;
      grant usage on schema realtime to service_role;
      grant insert on realtime.sent to service_role;
    `);
    for (const name of releaseMigrations) {
      try {
        await db.exec(await readFile(new URL(name, directory), "utf8"));
        await afterMigration?.(db, name);
      } catch (cause) {
        throw new Error(`Local migration check failed at ${name}`, { cause });
      }
    }
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
