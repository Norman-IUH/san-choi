# HANDOFF — Sân Chơi

Tài liệu bàn giao kỹ thuật cho các AI coding agent (OpenAI Codex, Google Antigravity, DeepSeek, v.v.) và kỹ sư tiếp quản dự án **Sân Chơi** tại `D:/Study/Web`.

---

## 1. Tóm tắt trạng thái hiện tại

- **V2.1.1 hotfix:** Nhánh `fix/v211-production-performance` từ production `39c2091`. Giảm prefetch và JS lúc mở hub. Chưa phát hành. [Bằng chứng đo](docs/TEST_RESULTS.md#v211--điều-hướng-production)
- **V2.1.1 AI Studio:** Nhập yêu cầu trước, mở tùy chọn khi cần, duyệt và sửa câu rồi mở Editor. Xác nhận quyền gửi tại màn hình thiết lập. Biên nhận ký phía máy chủ lưu trên trình duyệt một năm, xác thực theo UID, nhà cung cấp và phiên bản thiết lập. Xóa cookie hoặc đổi trình duyệt sẽ cần thiết lập lại. Không cần migration mới. Preview QA giữ cách ly với backend và khóa production. [Kiểm thử](docs/TEST_RESULTS.md#v211--ai-studio-và-luồng-tạo-bài)

- **V2.1 RC:** Runtime `86b6660` đã lên Preview bảo vệ ở Singapore, không kết nối DB. Groq Free và Inference ZDR đã xác minh. Mã cho ứng viên Production có thể dùng backend hiện hành; còn chờ nhập secret an toàn, phê duyệt migration quota và smoke test trước promote. [Preview](https://san-choi-git-feat-v21-intelligent-personal-edition-norman22.vercel.app/) · [Cổng phát hành](docs/V21_ROADMAP.md#cổng-phát-hành-v21)

- **V2.1 D cục bộ:** Studio có Gemini trong phiên loopback riêng cho giáo viên. Gợi ý cần duyệt trước khi mở Editor. Quota DB và kiểm mock chạy cục bộ. Giữ **Tạo hoạt động nhanh** khi AI tắt. [Thiết lập và điều khoản](docs/V21_ROADMAP.md#d--ai-activity-studio)

- **V2.1 C cục bộ:** Thêm Nhập tài liệu ở luồng tạo bài. Đọc tệp trong trình duyệt, chọn sheet, ghép cột, duyệt và mở trình soạn hiện có. [Định dạng và giới hạn](docs/V21_ROADMAP.md#c--nhập-tài-liệu)

- **V2.1 B cục bộ:** Giáo viên duyệt Kokoro. Bộ audio tích hợp dùng Emma, Heart, Fable và Michael, giữ đường dẫn cũ và quyền audio riêng. [Danh mục và kiểm tra audio](docs/V21_AUDIO_AUDIT.md)

- **V2.1 A cục bộ:** Đo và tối ưu điều hướng giáo viên, giữ kiểm quyền theo request. P95 cao nhất sau thay đổi là 698 ms trên bốn tuyến đo. Nhánh V2.1 chưa triển khai. [Lộ trình và số đo](docs/V21_ROADMAP.md)

- **Chuẩn bị Official:** Phạm vi chức năng chốt ở `a05427a`. PR tích hợp nháp #12 và quyết định chuyển SanChoi-Staging sang production được theo dõi chung trong [báo cáo quyết định phát hành](docs/PRODUCTION_RELEASE_DECISION.md).

- **Mục tiêu sản phẩm:** Personal Edition cho một giáo viên dạy tiếng Anh trực tiếp, ưu tiên máy tính kết nối máy chiếu/TV với tối đa 20 học sinh. Giao bài, Live, Poll và quản lý lớp là công cụ bổ trợ. [Đối chiếu Wordwall](docs/WORDWALL_PERSONAL_EDITION.md)
- **Phiên bản chức năng trong nhánh:** V1.8G gồm 34 mẫu game, 15 công cụ lớp, 444 mục từ, 88 Cambridge Parts và 18 Mock Tests. Chạy production cần cổng phát hành riêng.
- **Mốc hiện tại:** V1.9.1 RC2 trên nhánh `feat/v191-final-release`, baseline RC `b04d18e`. Ba ca Playwright từng timeout đã qua 45 lượt kiểm lại. [Kết quả](docs/TEST_RESULTS.md)
- **Checkpoint hiện tại:** RC2 A–E nghiệm thu cục bộ. Lint, typecheck, 189 Vitest, kiểm học liệu, production build và hai audit đều đạt. Đã lưu bản PDF và dữ liệu hiệu năng. [Kết quả](docs/TEST_RESULTS.md)
- **Staging V2.0:** Chủ dự án đã duyệt phạm vi $0 từ RC2 `b63504f`. `SanChoi-Staging` (`wyxdlrozijpftsfhcifo`, Singapore) đang hoạt động trên Supabase Free. Đã áp và xác minh đủ 18 migration, kiểm tra RLS, hai bucket riêng tư, Advisor và broadcast Realtime. Vercel Hobby `norman22/san-choi` xác nhận `master` là nhánh production. [Kết quả staging](docs/TEST_RESULTS.md)
- **Preview staging:** Alias nhánh đã xác minh trỏ vào `dpl_CVeZeyVxTHj6AzBzH8d3rZiXpVJo`, Git `a05427a`, Functions `sin1`. Preview dùng Single Teacher với tài khoản giáo viên cá nhân đã cấu hình và hai cờ ghi âm `0`. Mở từ phiên trình duyệt mới chuyển sang Vercel Authentication. [Mở Staging Preview](https://san-choi-git-feat-v191-final-release-norman22.vercel.app)
- **Bàn giao nghiệm thu:** Đã diễn tập chuyển alias Preview về `d3e0ef8` rồi trả về bản Singapore. Phục hồi thật 23 bảng ứng dụng trên PostgreSQL 17 cô lập và kiểm lại 22 object bằng Storage API staging. Phục hồi Auth độc lập, các ngưỡng tải còn mở và biên bản thiết bị thật được theo dõi trong checklist. **No-Go V2.0 Official.** [Kết quả staging](docs/TEST_RESULTS.md) · [Checklist](docs/RELEASE_CHECKLIST.md)

---

## 2. Cấu trúc Git & Quy tắc nhánh

### Tình trạng nhánh tính tới V1.6D

- `master` (`fb3ebda`): Đang dừng ở V1.2. Các nhánh sau tạo thành chuỗi tuyến tính nối tiếp nhau, **chưa merge lên `master`**:
  1. `feat/v12-v13-game-experience` (`632b8e1`, V1.3)
  2. `codex/v14-word-games` (`77743f5`, V1.4A)
  3. `codex/v14b-puzzle-games` (`806e0a4`, V1.4B)
  4. `codex/v14c-arcade-games` (`98ae902`, V1.4C)
  5. `codex/v14d-visual-polish` (`b4d275f`, V1.4D)
  6. `codex/v15-english-learning` (`1384acb`, V1.5A)
  7. `codex/v15b-english-skills` (`8552b30`, V1.5B1–B3)
  8. `codex/v15c1-starters` (`a996eda`, V1.5C1–C3)
  9. `codex/v16a-teaching-tools` (`9cb7f06`, V1.6A)
  10. `codex/v16b-classroom-progress` (`d1d41b2`, V1.6B)
  11. `codex/v16c-live-classroom` (`4cf508d`, V1.6C)
  12. `feat/v16d-stabilization-handoff` (nhánh V1.6D hiện tại)

### Lưu ý Git quan trọng

- **Không** rewrite/rebase/reset/force-push các branch `codex/*`.
- Ở root có tệp untracked `SanChoi-Review.zip` (~4 MB). Không xóa tệp này tự ý, và **không** `git add` nó khi commit/push (chỉ stage các file mã nguồn/tài liệu chủ đích).

---

## 3. Kiến trúc & Công nghệ

- **Frontend / App:** Next.js `16.4.6` (App Router, Turbopack), React `19.3.1`, TypeScript `6.0.3` (`strict: true`), Tailwind CSS v4 + CSS thuần (`app/globals.css`, `app/game-shell.css`, `app/starters.css`, `app/library/library.css`), `react-hook-form`, `zod`, `lucide-react`.
- **Game Engine:**
  - Registry & Validation tập trung trong `lib/games/registry.ts`, `model.ts`, `validation.ts`, `adapter.ts`, `scoring.ts`.
  - 34 mẫu: 12 legacy + 8 word (`word-templates.ts`) + 7 puzzle (`puzzle-templates.ts`) + 7 arcade (`arcade-templates.ts`).
  - `phaser` `3.90.0` chỉ được lazy-load trong `components/games/ArcadeCanvas.tsx` cho 5 game canvas.
- **Backend / Server:** Next.js Server Actions (`app/**/actions.ts`) và Route Handlers (`app/**/route.ts`), `proxy.ts` (Next.js request proxy làm mới cookie Supabase Auth).
- **Xử lý tài liệu & media:** `pdfkit` + font Noto Sans (`public/fonts/`), `write-excel-file`, `read-excel-file`, `csv-parse`, `qrcode`, `sharp` (re-encode ảnh sang WebP xóa EXIF), `file-type`, `music-metadata`.
- **Supabase (PostgreSQL 17, Auth, Storage, Realtime):**
  - `lib/supabase.ts`: `database()` (theo cookie user + RLS), `privilegedDatabase()` (`SUPABASE_SECRET_KEY`, `service_role`, chỉ dùng phía server), `account(teacher)` kiểm tra Auth + `allowedTeacher(user.id)` + `profile.role`.
  - **Không** dùng `privilegedDatabase()` ở Client Component hay trả trực tiếp đáp án/transcript ẩn/ghi chú riêng về trình duyệt trước khi nộp.
- **Kiểm thử:**
  - Unit & DB integration: `vitest` + `@electric-sql/pglite` (`tests/database.test.ts` kiểm tra migration, RLS/RPC, tín hiệu Live Poll và trigger bước giáo án).
  - E2E Browser: `@playwright/test` (`tests/browser/*.spec.ts`, 501 tests trong 28 files).

---

## 4. Bản đồ module chính

| Thư mục / Tệp | Vai trò |
|---|---|
| `app/activities/` | Thư viện hoạt động, thư mục, thùng rác, editor, tạo hoạt động nhanh (`/activities/generate`), upload media (`/activities/media`) |
| `app/assignments/[id]/` | Quản lý bài giao, link/QR, đóng/mở bài, bảng vinh danh bài giao |
| `app/play/[id]/` | Trình chơi bài giao của học sinh, nhận xét biên nhận (`/review`), endpoint voice (`/voice/[item]`) |
| `app/results/` | Tổng hợp kết quả, hàng chờ chấm Speaking/Writing, xuất CSV & XLSX (`/export`, `/export/xlsx`) |
| `app/library/` | Kho từ vựng tiếng Anh, nhập/xuất CSV/XLSX, duyệt từ vựng (`/review`), Lesson Builder đa bước (`/[id]/plan.tsx`) |
| `app/samples/` | 4 bộ từ mở đầu, Luyện tiếng Anh, Phonics, phát âm và hai bộ Cambridge, mỗi bộ 44 Part và chín bài thi thử |
| `app/teaching/print/[source]/[id]/` | Xem trước và xuất PDF phiếu bài tập, đáp án, transcript, giáo án |
| `app/classrooms/` | Quản lý lớp, hồ sơ học sinh, mã cá nhân, dashboard tiến độ, xuất PDF/XLSX giáo viên & phụ huynh |
| `app/live/` | Nhập mã phòng (`/live`), host điều khiển (`/live/host/[id]`), học sinh chơi Realtime (`/live/join/[code]`) |
| `app/embed/[id]/` & `app/resource/[id]/` | Nhúng iframe công khai (`public` only) và xem học liệu `public`/`unlisted` |
| `lib/randomizer/` | Shared Classroom Randomizer Engine (participant model, random algorithms, session state, team grouping) — V1.7A.1 |
| `app/teaching/randomizer/`, `components/randomizer/` | Hub, route roster theo quyền giáo viên và giao diện phiên dùng chung — V1.7A.2 |
| `supabase/migrations/` | 18 migration SQL theo thứ tự thời gian |
| `scripts/vocabulary-coverage.mjs` | Kiểm tra độ phủ 444 mục từ, 194 mục lô B2 và các clip V1.8 |

---

## 5. Biến môi trường (Tham chiếu `.env.example`)

Tuyệt đối không lưu hoặc in giá trị thật của `.env.local` vào Git, log hoặc tài liệu. Các biến sử dụng:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` (server-only)
- `APP_URL` (mặc định `http://localhost:3000`, dùng cho callback Auth & share link fallback)
- `GOOGLE_OAUTH_ENABLED` (`false` mặc định)
- `TEACHING_MODE` (`development` hoặc `single`; `VERCEL_ENV=production` tự ép `single`)
- `TEACHER_ACCOUNT_ID` (UUID giáo viên duy nhất khi `singleTeacher` bật)
- `VOICE_RECORDING_ENABLED`, `VOICE_RECORDING_RELEASE_APPROVED`, `VOICE_RECORDING_RETENTION_DAYS`, `VOICE_RECORDING_FIXTURE_SHA256` (mặc định tắt `0`)
- Biến E2E shell (chỉ dùng khi test có tài khoản trên Supabase dev/staging): `E2E_TEACHER_EMAIL`, `E2E_TEACHER_PASSWORD`, `E2E_OTHER_EMAIL`, `E2E_OTHER_PASSWORD`, `E2E_SINGLE_TEACHER`, `E2E_EXPECT_UNCONFIGURED`, `E2E_WEBKIT`, `PLAYWRIGHT_BASE_URL`

---

## 6. Danh sách 18 migration hiện có

1. `20261114113207_foundation.sql` — `profiles`, `workspaces`, `folders`, `activities`, `activity_versions`, `assignments`, `attempts`, RLS & `finish_attempt`
2. `20261126104943_attempt_rate_limits.sql` — `private.attempt_rate_limits`, `consume_attempt_limit`
3. `20261126113225_teaching_media.sql` — bucket `teaching-media` riêng tư
4. `20261126122018_assignment_answer_review.sql` — `assignments.show_review`
5. `20261126155849_secure_game_sessions.sql` — `private.hangman_rounds`, `hangman_guess`, `hangman_history`, rate limit `media`
6. `20261127021107_english_learning_library.sql` — `vocabulary_entries`, `vocabulary_lessons`, `activities.vocabulary_lesson_id`
7. `20261127022933_vocabulary_archive.sql` — `archived_at`, `practice_activities_private` constraint
8. `20261127064352_lesson_builder.sql` — `vocabulary_lessons.plan`, `assignments.lesson_id/lesson_step`
9. `20261127071851_manual_assessment.sql` — `assignments.assessment`, `manual_reviews`
10. `20261127072702_voice_recording.sql` — bucket `practice-voice`, `voice_recordings`, `attach_voice_clip`
11. `20261127111628_vocabulary_review.sql` — `vocabulary_reviews` & trigger reset review
12. `20261127165941_classroom_roster.sql` — `classrooms`, `students`, `classroom_members`, RPC import/clone/move
13. `20261127165946_classroom_assignments.sql` — `assignment_students`, `open_classroom_attempt`, `assign_classroom`, `valid_classroom_attempt`, rate limit `student-code`
14. `20261128011611_live_classroom.sql` — `live_rooms`, `live_players`, `live_answers`, Realtime signal triggers & RPC
15. `20261128142926_classroom_live_poll.sql` — phòng, danh tính/phiếu, RLS, RPC và tín hiệu bình chọn
16. `20261128143919_lesson_classroom_tool_steps.sql` — bổ sung bước công cụ vào kiểm tra giáo án
17. `20261129024633_v18_vocabulary_enrichment.sql` — thêm IPA US, bản dịch ví dụ và đường dẫn học liệu tích hợp cho kho riêng
18. `20261130150510_classroom_access_limits.sql` — RPC `consume_classroom_entry`, giới hạn nhập mã nhiều lớp, giữ RPC cũ để rollback app tương thích

---

## 7. Lệnh kiểm tra chuẩn

```powershell
npm run lint
npm run typecheck
npm test
npm run vocabulary:check
npm run build
npm audit --omit=dev
```

Chạy Playwright hoàn toàn cô lập trên Windows (dùng Node `spawnSync` truyền chuỗi rỗng `""` vì trong PowerShell `$env:VAR = ""` sẽ xóa biến và khiến `@next/env` đọc lại `.env.local`):

```powershell
node -e "const {spawnSync}=require('child_process'); const r=spawnSync('npx.cmd',['playwright','test','--reporter=list'],{stdio:'inherit',shell:true,env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:'',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'',SUPABASE_SECRET_KEY:'',E2E_EXPECT_UNCONFIGURED:'1',E2E_TEACHER_EMAIL:'',E2E_TEACHER_PASSWORD:'',E2E_OTHER_EMAIL:'',E2E_OTHER_PASSWORD:'',CI:'1'}}); process.exit(r.status??1);"
```

---

## 8. Những vấn đề mở & Công việc cần chủ dự án thực hiện trước Production

1. **Xoay / thu hồi Secret Key từng lộ trên QuizStudy** và thiết lập project Supabase Production tách biệt hoàn toàn với QuizStudy development.
2. **Xử lý Advisor trên Supabase Dashboard/SQL Editor:** Thu hồi quyền `EXECUTE` trên `public.rls_auto_enable()` khỏi `public, anon, authenticated` và bật **Leaked Password Protection** (chi tiết SQL xem `docs/DEPLOYMENT.md`).
3. **Lịch dọn dữ liệu tự động:** Thiết lập cron dọn `private.attempt_rate_limits` (> 1 ngày) và xử lý `voice_recordings` hết hạn trước khi bật tính năng ghi âm.
4. **Dependency audit:** RC2 đã cập nhật nhóm TypeScript ESLint và audit ghi nhận 0 runtime/dev tại thời điểm đo. Chạy lại trên SHA đem triển khai nếu lockfile thay đổi.
5. **Merge chuỗi nhánh `codex/*` → `feat/v16d-stabilization-handoff` lên `master`** theo quy trình review PR.
6. **Kiểm thử thực tế cho V1.9 / V2.0:** Tải 100 học sinh, 30 thiết bị Realtime đồng thời, thiết bị iOS/Android thật, máy chiếu lớp học, máy in vật lý và diễn tập backup/rollback.

---

## 9. Lộ trình tiếp theo & Yêu cầu cho V1.7

- **V1.6D** — Stabilization & AI Handoff *(đã nghiệm thu)*
- **V1.7A.1** — Shared Randomizer Engine *(đã hoàn thành)*
- **V1.7A.2** — Classroom Tools Hub, Participant Selector và sân khấu dùng chung *(đã hoàn thành)*
- **V1.7A.3–A.4** — Random Wheel và Random Student Picker *(đã triển khai cục bộ)*.
- **V1.7A.5–A.9** — Đua vịt, Đua ngựa và Chia nhóm, dùng engine và trình chiếu chung.
- **V1.7B** — Đồng hồ, Bảng điểm đội, Xúc xắc, Sơ đồ, Tín hiệu và Màn hình lớp học.
- **V1.7C** — Bình chọn, Bảng tương tác, Trình chiếu giáo án, Khen thưởng và tích hợp hub.
- **V1.8** — English Content Expansion. [Học liệu, độ phủ và quy trình giáo viên](docs/ENGLISH_LEARNING.md).
- **V1.9** — Release Candidate (tổng hợp QA, thiết bị thật, tải 100 học sinh / 30 Realtime)
- **V2.0** — Production Release

**Nguyên tắc bắt buộc khi triển khai V1.7:**
- Tái sử dụng hệ thống `classrooms`, `students`, `classroom_members` và Design System hiện tại (`app/globals.css`, `app/game-shell.css`).
- Responsive đầy đủ (desktop, tablet, mobile), chế độ `fullscreen` thân thiện máy chiếu lớp học, hỗ trợ bàn phím/accessibility và `prefers-reduced-motion`.
- Giữ tương thích ngược 100% với các mẫu hoạt động, bài giao và dữ liệu lớp học từ V1.1–V1.6D.

### Checkpoint cục bộ V1.7

| Nhóm | Commit theo thứ tự |
|---|---|
| V1.7A.4–A.9 | `8a11681`, `6ca6b04`, `22e3066`, `0b23606`, `232d484`, `87a3fb0` |
| V1.7B.1–B.6 | `8083189`, `24db81b`, `14d4347`, `7518f97`, `f0a968d`, `3b836c2` |
| V1.7C.1–C.4 | `ed7adc5`, `6de49a7`, `e093ad5`, `cb95c48` |
| V1.7C.5 | Commit `feat: integrate v1.7 classroom tools catalog` trên `feat/v17a-classroom-randomizer` |

### Checkpoint cục bộ V1.8

| Nhóm | Commit |
|---|---|
| A → D | `37d4fed`, `db9939f`, `eb6d1d8`, `26242d7` |
| E → F | `a3d1586`, `b60c4b6` |
| G | Commit `Verify V1.8 integration and regression` |
