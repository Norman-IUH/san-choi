# Triển khai Vercel, Supabase và Bảo mật vận hành

1. Chuẩn bị project Supabase staging/production riêng đang hoạt động. Bật email/password và xác minh email (hoặc tạo sẵn 1 tài khoản giáo viên cho production). Tại V1.8 có 17 migration theo thứ tự trong `supabase/migrations/`. Migration V1.8 thêm IPA US và bản dịch ví dụ cho kho riêng. Chỉ áp dụng lên dự án từ xa được chủ dự án phê duyệt, sau khi xác nhận đích và kiểm tra dữ liệu/RLS cục bộ.
2. Import repo vào Vercel với preset Next.js, dùng Node.js 24. Cấu hình `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` và `APP_URL` cho từng môi trường. Giá trị secret chỉ được dùng phía server; tuyệt đối không lộ vào client hoặc tài liệu.
3. Trong Supabase Auth, đặt Site URL thành origin tương ứng. Allowlist `/auth/callback` và `/auth/callback?next=profile` trên origin đó. Với Google OAuth (tùy chọn cho dev/multi-teacher), cấu hình client, secret và URL callback Supabase rồi đặt `GOOGLE_OAUTH_ENABLED=true`. Cấu hình SMTP để gửi email xác minh và khôi phục.
4. Chạy các kiểm thử từ [README.md](../README.md). Theo dõi log có cấu trúc (`operation`, `code`) trong Vercel Logs và Supabase Logs. Không ghi log bài làm, email, mật khẩu hoặc mã cá nhân.
5. Trước khi dùng với học sinh thật, hoàn tất cổng Personal Edition cho lớp tối đa 20 học sinh, ưu tiên trình chiếu từ máy giáo viên. Duyệt chính sách lưu/xóa và diễn tập phục hồi Auth, DB và Storage. Số liệu tải 100 học sinh là bằng chứng lịch sử. [Cổng phát hành](RELEASE_CHECKLIST.md)

[Next.js trên Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Supabase local development](https://supabase.com/docs/guides/local-development) · [Supabase Auth SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs)

## Kiểm tra cấu hình của nhánh RC

`.env.example` liệt kê biến URL, API, origin, Single Teacher và ghi âm. `supabase/config.toml` cho phép đăng ký trong môi trường CLI phát triển. Với production, thiết lập Auth phải được kiểm tra trên project mục tiêu và tắt đăng ký công khai; cấu hình CLI local không xác nhận cấu hình Dashboard. `next.config.ts` tắt `poweredByHeader`, có tracing cho font/ảnh PDF và dùng `frame-ancestors 'none'` ngoài route embed công khai. Repo dùng preset Next.js của Vercel. Tài liệu này dùng dữ liệu cục bộ, chưa đọc cấu hình project triển khai.

RC2 có 18 migration. Migration `20261130150510_classroom_access_limits.sql` thêm RPC nhập mã, giữ RPC cũ phục vụ rollback ứng dụng. Triển khai migration trước build RC2. Bật `NEXT_PUBLIC_RELEASE_DIAGNOSTICS=1` khi cần đo trên đích được duyệt. Các số liệu nằm trong bộ nhớ tab và đặt mặc định tắt. [Kế hoạch staging](V2_DEPLOYMENT_PLAN.md) · [Chẩn đoán](PERFORMANCE_REPORT.md)

## Diễn tập migration V1.9

1. So danh sách migration đã áp dụng với 17 file SQL đã sắp theo timestamp. Kiểm tra cả tên và phiên bản. Dừng khi gặp migration thiếu, ngoài danh sách hoặc sai thứ tự. Giữ các file đã áp dụng để dự án cũ có thể nâng cấp.
2. Trên staging cô lập được phê duyệt, ghi nhận commit ứng dụng, schema, đếm bảng trọng yếu và chụp backup DB. Lưu bản sao object Storage ngoài DB với quyền riêng tư tương đương. Kiểm thử phục hồi vào một đích staging mới trước khi tiếp tục.
3. Chạy dry run trên đích đã đối chiếu. Áp dụng các migration còn thiếu theo timestamp. So lại số hàng trước/sau, đặc biệt snapshot, attempts, reviews, lớp và học liệu riêng. Kiểm tra role giáo viên, học sinh/khách, quyền Storage và socket Live/Poll trên đích staging.
4. Nếu lỗi ứng dụng, quay về bản Vercel đã ghi nhận sau khi xác minh tương thích với schema hiện tại. Nếu có lỗi dữ liệu, tạm ngưng ghi, bảo toàn backup và log, dựng một đích phục hồi cô lập, kiểm tra rồi xin phê duyệt trước khi đổi đích. Không tự động đảo SQL hoặc ghi đè dữ liệu đang phục vụ.

V1.9 đã áp dụng đủ 17 migration vào PGlite mới và vào một schema Foundation có snapshot và bài nộp tổng hợp. Kiểm tra bảng có RLS, khóa/index chính, Storage theo role và dữ liệu cũ đều qua. PGlite mô phỏng Auth, Storage và ghi nhận tín hiệu Realtime ở lớp SQL. Backup/restore trên Supabase và kiểm thử WebSocket thật vẫn chờ.

---

## Production cá nhân (Single-Teacher Mode) và Preview

- Dùng repo Git riêng tư. Kiểm tra `.env.local`, `SanChoi-Review.zip`, `output/`, `test-results/` và fixture không lọt vào staged files trước khi push.
- **Tách biệt hoàn toàn Production với QuizStudy (development):** Tạo một project Supabase mới cho production. Tạo đúng một tài khoản giáo viên trong Auth Dashboard, xác nhận email cho tài khoản đó, đặt `TEACHING_MODE=single` và điền UUID vào `TEACHER_ACCOUNT_ID`. Tắt **Allow new users to sign up** và Google provider trong Supabase Dashboard để chặn cả Auth API (`GOOGLE_OAUTH_ENABLED=false`). Trên Vercel production, `VERCEL_ENV === "production"` tự ép `singleTeacher = true`; nếu thiếu `TEACHER_ACCOUNT_ID`, mọi đăng nhập giáo viên đều bị từ chối.
- Đảm bảo 2 bucket riêng tư `teaching-media` (tối đa 3 MB) và `practice-voice` (tối đa 2 MB) được tạo từ migration. Giữ `VOICE_RECORDING_ENABLED=0` và `VOICE_RECORDING_RELEASE_APPROVED=0` cho tới khi vượt qua cổng bảo mật và kiểm thử microphone vật lý.
- Đặt `APP_URL` thành HTTPS origin chính xác để link chia sẻ, QR và Auth callback hoạt động đúng trên mạng di động.

---

## Runbook Bảo mật & Bảo trì Database (V1.6D)

> **Lưu ý:** Chỉ chủ dự án hoặc người được phê duyệt thực hiện các thao tác dưới đây trên Supabase Dashboard / SQL Editor của từng môi trường mục tiêu. Không chạy tự động từ môi trường local khi chưa được phép.

### 1. Thu hồi và xoay `SUPABASE_SECRET_KEY` từng lộ

1. Trên Supabase Dashboard của **QuizStudy** (development): vào **Project Settings → API Keys**, tạo Secret Key mới (hoặc xoay `service_role` key cũ), cập nhật lại biến `SUPABASE_SECRET_KEY` trên Vercel Preview/Development và `.env.local` của máy phát triển, sau đó **revoke/xóa** khóa cũ từng được chia sẻ.
2. Khởi động lại server local và redeploy Vercel Preview để xác nhận `privilegedDatabase()` hoạt động bình thường với khóa mới.
3. Tuyệt đối không dùng lại khóa hoặc dữ liệu từ QuizStudy cho project **Production**.

### 2. Xử lý cảnh báo Advisor: `public.rls_auto_enable()` và Leaked Password Protection

Trên QuizStudy (và kiểm tra tương tự khi khởi tạo project mới), Supabase Security Advisor báo cảnh báo `0028_anon_security_definer_function_executable` cho hàm event trigger `public.rls_auto_enable()` có sẵn:

1. Kiểm tra định nghĩa hàm trước khi thu hồi quyền trong SQL Editor:
   ```sql
   select n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) as args, p.prosecdef
   from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'rls_auto_enable';
   ```
2. Thu hồi quyền `EXECUTE` khỏi `public`, `anon` và `authenticated` (event trigger vẫn chạy nội bộ theo owner khi DDL thực thi):
   ```sql
   revoke all on function public.rls_auto_enable() from public, anon, authenticated;
   ```
3. Bật **Leaked Password Protection** trong **Supabase Dashboard → Authentication → Providers / Attack Protection** (hoặc Password Security Settings) cho môi trường staging/production.

### 3. Lịch dọn dữ liệu định kỳ (`attempt_rate_limits` & `voice_recordings`)

- **Dọn `private.attempt_rate_limits`:** Bảng lưu bộ đếm theo phút (khóa là HMAC-SHA256, không lưu IP thô). Chạy hằng ngày qua `pg_cron` (hoặc scheduled SQL job với quyền database owner):
  ```sql
  delete from private.attempt_rate_limits
  where window_start < now() - interval '1 day';
  ```
- **Dọn `voice_recordings` & tệp rời trong `practice-voice`:**
  - Giáo viên có thể bấm **Dọn bản ghi đã hết hạn** trong trang `/results` (chỉ hiển thị khi bật `VOICE_RECORDING_ENABLED=1` hoặc có query cleanup) để xóa tối đa 100 clip hết hạn và 100 tệp rời > 24h mỗi lượt.
  - Nếu bật ghi âm dài hạn ở production, cấu hình thêm tác vụ định kỳ phía server/cron dọn các dòng `public.voice_recordings where expires_at <= now()` kèm xóa object tương ứng trong bucket `practice-voice`.

### 4. Đánh giá 7 cảnh báo `devDependencies` (`npm audit`)

- `npm audit --omit=dev` ghi nhận **0 cảnh báo** ở runtime production.
- `npm audit` toàn bộ ghi nhận **7 cảnh báo mức `moderate`** liên quan `minimatch` (ReDoS via globparts amplification, `GHSA-g3hv-75wg-m249`) thông qua nhánh phát triển `typescript-eslint` / `@typescript-eslint/*` (thuộc `eslint-config-next`).
- **Quy tắc xử lý:** **Không** chạy `npm audit fix --force` (có thể nâng major phá vỡ `eslint-config-next` `16.4.6`). Khi muốn khắc phục, nâng cấp `eslint-config-next` / `eslint` lên bản vá tương thích hoặc dùng `overrides` có kiểm soát cho `minimatch` trong `package.json`, sau đó chạy lại `npm run lint && npm run typecheck && npm test && npm run build` để xác nhận không gãy rule ESLint.
