# Sân Chơi

Giáo viên mở **Công cụ lớp học** để dùng vòng quay, gọi tên, đua vịt, đua ngựa hoặc chia nhóm. [Hướng dẫn công cụ chọn ngẫu nhiên](docs/CLASSROOM_RANDOMIZER.md)

Ứng dụng tiếng Việt dành cho giáo viên soạn hoạt động tương tác, giảng dạy tiếng Anh, quản lý lớp học, tổ chức phòng chơi trực tiếp và theo dõi kết quả. Phiên bản chức năng hiện tại là **V1.6C** (đang ổn định hóa và chuẩn hóa bàn giao ở **V1.6D**).

## Phạm vi tính năng hiện có (V1.6C)

- **34 mẫu hoạt động & trò chơi tương tác:** 12 mẫu cơ bản, 8 mẫu từ vựng (`V1.4A`), 7 câu đố tương tác (`V1.4B`) và 7 mẫu arcade (`V1.4C`, dùng Phaser lazy-load cho 5 game canvas), với Game Shell, toàn màn hình, bàn phím/chạm và giảm chuyển động (`V1.4D`).
- **Kho học liệu tiếng Anh (440 mục từ):** 4 cấp độ (`Kids`, `Pre A1 Starters`, `A1 Movers`, `A2 Flyers`), từ riêng của giáo viên, nhập/xuất CSV/XLSX, quy trình duyệt học liệu (`V1.5B3`) và Lesson Builder đa bước kèm trình chiếu giáo án (`V1.5B2`).
- **Luyện kỹ năng & Cambridge YLE Paper-based:** Nghe, Phonics, Đọc hiểu (6 chế độ), Ngữ pháp (21 chủ điểm), Nói/Viết với chấm thủ công theo rubric (`V1.5B1–B3`) và bộ đề gốc **44 Part + 9 Mock Test** cho Starters (13 Part), Movers (15 Part), Flyers (16 Part) (`V1.5C1–C3`).
- **Teaching Tools (`V1.6A`):** In & xuất PDF học sinh/đáp án/transcript/giáo án (Noto Sans Unicode + ảnh), tạo và tải mã QR (PNG/SVG/trình chiếu), xuất Excel 3 sheet và CSV.
- **Lớp học & Tiến độ (`V1.6B`):** Danh sách lớp, hồ sơ học sinh, nhập CSV/XLSX tối đa 200 dòng, mã cá nhân 20 ký tự dạng hash, giao bài theo lớp/cá nhân, dashboard tiến độ và báo cáo PDF/XLSX riêng cho giáo viên và phụ huynh.
- **Lớp trực tiếp & Công cụ nhanh (`V1.6C`):** Phòng chơi Realtime (tối đa 30 người, mã phòng/QR, bảng vinh danh cá nhân/2 đội tùy chọn), tạo bản nháp hoạt động nhanh theo quy tắc nội bộ tại `/activities/generate` và mã nhúng iframe công khai tại `/embed/[id]`.

## Cài đặt cục bộ trên Windows

Cần Node.js 24 và npm. Với Supabase cục bộ trên Windows, mở Docker Desktop trước khi chạy lệnh CLI.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Mở [localhost:3000](http://localhost:3000). Toàn bộ 34 mẫu demo tại trang chủ và bộ mẫu `/samples` (bao gồm Cambridge Practice) chạy được ngay không cần backend. Để dùng tài khoản giáo viên, thư viện, giao bài, lớp học và phòng trực tiếp, chạy `npx supabase start` (hoặc dùng một project Supabase development riêng), điền `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` và `APP_URL=http://localhost:3000` vào `.env.local`, áp dụng các migration trong `supabase/migrations/`, rồi khởi động lại Next.js.

- Bật chế độ một giáo viên (`TEACHING_MODE=single` + `TEACHER_ACCOUNT_ID`) theo [hướng dẫn triển khai](docs/DEPLOYMENT.md) cho môi trường production riêng.
- Trong Flashcards, Match Up và Find the Match, editor hỗ trợ nhập CSV/XLSX với cột `word`, `meaning` và các cột tùy chọn `level`, `ipa`, `example`. Ảnh và audio tải lên tối đa 3 MB mỗi tệp.

## Kiểm thử

```powershell
npm run lint
npm run typecheck
npm test
npm run vocabulary:check
npm run build
npx playwright install chromium
npm run e2e
```

Vitest kiểm tra luật trò chơi, chấm điểm, xuất PDF/CSV/XLSX, kiểm tra độ phủ học liệu và chạy toàn bộ 14 migration cùng chính sách RLS/RPC trên PostgreSQL nhúng (`@electric-sql/pglite`). Playwright kiểm tra các luồng công khai cục bộ khi không cấu hình biến tài khoản, và chỉ chạy các bài `*-hosted.spec.ts` khi cung cấp `E2E_TEACHER_EMAIL`, `E2E_TEACHER_PASSWORD`, `E2E_OTHER_EMAIL`, `E2E_OTHER_PASSWORD` trên Supabase development/staging biệt lập. Xem [kết quả kiểm thử](docs/TEST_RESULTS.md).

## Tài liệu dự án & Bàn giao AI

- [Bàn giao AI & Trạng thái hiện tại (HANDOFF)](HANDOFF.md)
- [Lịch sử phiên bản (CHANGELOG)](CHANGELOG.md)
- [Lộ trình nâng cấp V1.1–V2.0](docs/UPGRADE_ROADMAP.md)
- [Ma trận tính năng](docs/FEATURE_MATRIX.md)
- [Hướng dẫn triển khai & Bảo mật](docs/DEPLOYMENT.md)
- [Phạm vi còn lại & Hạn chế](docs/LIMITATIONS.md)
- [PRD](docs/PRD.md) · [Kiến trúc](docs/ARCHITECTURE.md) · [Dữ liệu](docs/DATABASE.md) · [Thiết kế](docs/DESIGN.md) · [Mẫu hoạt động](docs/TEMPLATE_MATRIX.md) · [Cambridge Spec](docs/CAMBRIDGE_SPEC.md) · [Teaching Tools](docs/TEACHING_TOOLS.md) · [Classrooms](docs/CLASSROOMS.md) · [Live Classroom](docs/LIVE_CLASSROOM.md) · [Kiểm thử](docs/TEST_PLAN.md)
