<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project Takeover & Engineering Rules (Sân Chơi)

- **Start here:** Read `HANDOFF.md`, `docs/UPGRADE_ROADMAP.md`, `docs/FEATURE_MATRIX.md`, `docs/DEPLOYMENT.md`, and `docs/LIMITATIONS.md` before modifying code.
- **Preserve working features & compatibility:** Keep all 34 game templates, 440 vocabulary entries, 44 Cambridge Practice parts + 9 Mock Tests, Teaching Tools (`V1.6A`), Classroom Management (`V1.6B`), and Live Classroom (`V1.6C`) working and backward-compatible with existing assignment snapshots and database rows.
- **Database changes:** Only use additive migrations in `supabase/migrations/`. Never modify or drop existing applied migrations, never change auth/RLS semantics casually, and always verify migrations + RLS/RPC rules in `tests/database.test.ts` (PGlite). Do not run migrations on remote Supabase without explicit owner approval.
- **Security & Secrets:** Never read, print, commit, or document `.env.local` values, API keys, tokens, or student answers/transcripts in client payloads. Always enforce `account(true)`, ownership checks, `allowedTeacher(...)`, and server-side validation on Server Actions and Route Handlers. Keep `VOICE_RECORDING_ENABLED=0` and `VOICE_RECORDING_RELEASE_APPROVED=0` unless explicitly approved after passing the security gate.
- **Testing discipline:** Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run vocabulary:check`, and `npm run build` after changes. Only run Playwright hosted specs against an isolated local or explicitly approved staging Supabase project — never mutate remote production/QuizStudy data without approval.
- **Documentation integrity:** Do not mark unverified or planned features (such as V1.7–V2.0) as completed. Update `HANDOFF.md`, `CHANGELOG.md`, `docs/FEATURE_MATRIX.md`, and `docs/TEST_RESULTS.md` whenever completing a milestone.
