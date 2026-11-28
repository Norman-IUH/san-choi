# Lộ trình nâng cấp Sân Chơi

## Milestones và cổng nghiệm thu

| Phiên bản | Trạng thái | Cổng nghiệm thu và kiểm thử |
|---|---|---|
| V1.1 Foundation | Đạt luồng cốt lõi | QuizStudy đã nghiệm thu Auth, PostgREST, RLS, RPC, snapshot, deadline, nộp trùng, giới hạn tần suất và CSV. |
| V1.2 Một giáo viên & English Content Engine | Đạt trên `master` & Vercel preview | Tạo bài, giao bài, nộp và lưu điểm đã chạy. Bộ 4 English deck mở đầu và media phương án. |
| V1.3 Nâng cấp 12 trò | Đạt trên nhánh review (`feat/v12-v13-game-experience`) | 12 sân khấu riêng, toàn màn hình, kéo thả, hiệu ứng và xem lại theo tùy chọn khi giao bài. |
| V1.4A Nền tảng & 8 trò từ vựng | Đạt trên nhánh review (`codex/v14-word-games`) | Registry, tải renderer theo nhu cầu, URL media ký lại theo quyền và 8 trải nghiệm mới (tổng 20 mẫu). |
| V1.4B 7 câu đố tương tác | Đạt trên nhánh review (`codex/v14b-puzzle-games`) | Labelled Diagram, Flip Tiles, Rank Order, Pair or No Pair, Image Quiz, Watch and Memorize, Maths Generator (tổng 27 mẫu). |
| V1.4C 7 trò arcade | Đạt trên nhánh review (`codex/v14c-arcade-games`) | 5 trò Phaser lazy-load + 2 trò DOM lượt rời rạc (tổng 34 mẫu). |
| V1.4D Visual Polish cho 34 mẫu | Đạt trên nhánh review (`codex/v14d-visual-polish`) | Game Shell thống nhất, HUD, D-pad, cải thiện chữ/chạm di động và thumbnail WebP cho 34 mẫu. |
| V1.5A–V1.5C3 English Practice & Cambridge YLE | Đạt trên nhánh review (`codex/v15*`) | Kho 440 từ, Lesson Builder, 4 kỹ năng + chấm thủ công và 44/44 Part + 9 Mock Test Cambridge (Starters, Movers, Flyers). |
| V1.6A Teaching Tools | Đạt trên nhánh review (`codex/v16a-teaching-tools`) | Phiếu in & PDF tiếng Việt/IPA/ảnh, QR theo origin, Excel 3 sheet nhiều bài giao. [Hướng dẫn](TEACHING_TOOLS.md). |
| V1.6B Lớp học & Tiến độ học sinh | Đạt trên nhánh review (`codex/v16b-classroom-progress`) | Lớp học, hồ sơ, mã cá nhân, bài giao lớp, dashboard và PDF/XLSX riêng. [Hướng dẫn](CLASSROOMS.md). |
| V1.6C Live Classroom & Công cụ tạo bài | Đạt trên nhánh review (`codex/v16c-live-classroom`) | Phòng Realtime, bảng vinh danh tùy chọn, tạo bản nháp từ học liệu và iframe công khai. [Hướng dẫn](LIVE_CLASSROOM.md). |
| **V1.6D Stabilization & AI Handoff** | **Đạt — đã nghiệm thu (`feat/v16d-stabilization-handoff`)** | Chuẩn hóa `HANDOFF.md`, `CHANGELOG.md`, đồng bộ tài liệu, security hardening & runbook bảo mật, hồi quy cục bộ đầy đủ và cập nhật roadmap V1.7–V2.0. |
| V1.7A Classroom Randomizer Tools | Hub và năm công cụ đã qua hồi quy Chromium A.9 | Tiếp theo là V1.7B.1 Classroom Timer và tích hợp bảng điểm ở B.2. |
| V1.7B Classroom Management Tools | Sáu công cụ đã kiểm thử cục bộ | Timer, Scoreboard, Dice, Seating, Signals và Classroom Screen. |
| V1.7C Interactive Classroom Experience | Live Poll đã kiểm thử SQL và giao diện cục bộ | Tiếp theo là Interactive Whiteboard, Interactive Presentation, Rewards và tích hợp Hub. |
| V1.8 English Content Expansion | Planned (Chưa triển khai) | Mở rộng IPA, câu ví dụ, audio/ảnh cho A1 Movers & A2 Flyers, hoàn tất rà soát học liệu B2 & Phonics. |
| V1.9 Release Candidate | Planned (Chưa triển khai) | Hợp nhất nhánh về `master`, kiểm thử tải 100 học sinh / 30 thiết bị Realtime, kiểm thử phần cứng iOS/Android & máy chiếu, chốt security gate. |
| V2.0 Production Release | Not Started | Project Supabase production riêng biệt, xoay secret key, cấu hình `TEACHING_MODE=single`, backup/rollback drill và triển khai HTTPS chính thức. |

---

## Tiến độ và kế hoạch V1.7A–V1.7C

### Nguyên tắc kiến trúc & UX chung cho V1.7

- **Tái sử dụng dữ liệu sẵn có:** Lấy danh sách học sinh trực tiếp từ `classrooms`, `students` và `classroom_members` (tôn trọng `owner_id`, `removed_at IS NULL`, `archived_at IS NULL`), đồng thời cho phép nhập nhanh danh sách tạm nếu chưa gắn lớp.
- **Design System thống nhất:** Kế thừa biến màu, kiểu chữ `Be Vietnam Pro` và layout trong `app/globals.css` / `app/game-shell.css`.
- **Trình chiếu & Đa thiết bị:** Mọi công cụ phải hỗ trợ responsive (desktop, tablet, mobile), chế độ **Fullscreen** tối ưu cho máy chiếu lớp học (chữ lớn, tương phản cao, khoảng trống gọn), điều khiển bằng bàn phím + chạm và tuân thủ `prefers-reduced-motion` (tắt hoặc rút gọn hoạt ảnh quay/đua khi người dùng bật giảm chuyển động).
- **Bảo toàn tương thích ngược:** Không phá vỡ schema hoặc luồng hiện có của V1.1–V1.6D; mọi bổ sung DB (ví dụ lưu sơ đồ chỗ ngồi `Seating Planner` hoặc trạng thái `Live Poll`) phải dùng migration additive có RLS theo `owner_id` và kiểm thử trên `tests/database.test.ts`.

### V1.7A — Classroom Randomizer Tools

**V1.7A.1 và V1.7A.2 đã hoàn thành:** Shared Randomizer Engine trong `lib/randomizer/`, hub giáo viên, chọn người, roster và sân khấu dùng chung. [Hướng dẫn](CLASSROOM_RANDOMIZER.md).

**V1.7A.3–A.4 đã triển khai cục bộ:** Random Wheel và Random Student Picker dùng `pick`, ghi lượt khi kết thúc, hỗ trợ giảm chuyển động, toàn màn hình và hoàn tác.

1. **Random Wheel:** Vòng quay chọn ngẫu nhiên học sinh từ lớp đã chọn hoặc danh sách tùy chỉnh; hỗ trợ loại trừ người đã trúng lượt trước và giảm chuyển động.
2. **Duck Race & Horse Race:** Trò chơi đua ngẫu nhiên trực quan cho lớp học (chọn thí sinh từ danh sách lớp/tổ, cài thời lượng ngắn 5–30s, chế độ giảm chuyển động hiển thị kết quả an toàn).
3. **Random Student Picker:** Chọn nhanh một hoặc nhiều học sinh ngẫu nhiên (hỗ trợ lọc theo lớp, lịch sử đã gọi trong phiên).
4. **Random Team Generator:** Chia lớp thành *N* nhóm hoặc nhóm *K* học sinh ngẫu nhiên, hỗ trợ xuất/chuyển sang Team Scoreboard.

### V1.7B — Classroom Management Tools

1. **Classroom Timer:** Đồng hồ đếm ngược / bấm giờ toàn màn hình cho hoạt động nhóm (preset 1/3/5/10 phút, tạm dừng, cộng thêm giờ, âm báo tùy chọn).
2. **Team Scoreboard:** Bảng điểm theo nhóm/tổ dùng trên máy chiếu lớp học (cộng/trừ điểm nhanh, đổi tên/màu đội, đặt lại điểm).
3. **Virtual Dice:** Xúc xắc 1–6 mặt (1 hoặc nhiều viên) phục vụ trò chơi lớp học, hỗ trợ bàn phím và reduced motion.
4. **Seating Planner:** Sơ đồ chỗ ngồi theo lưới lớp học gắn với hồ sơ `students` của lớp (kéo thả + bàn phím, lưu cấu hình theo lớp qua migration additive nếu cần).
5. **Traffic Light:** Đèn tín hiệu kiểm soát tiếng ồn / trạng thái hoạt động lớp học (Đỏ–Vàng–Xanh, phóng to máy chiếu, phím tắt).

### V1.7C — Interactive Classroom Experience

1. **Live Poll:** Bình chọn nhanh trực tiếp trên lớp (tái sử dụng cơ chế phòng/tín hiệu không chứa dữ liệu nhạy cảm tương tự Live Classroom, tổng hợp biểu đồ kết quả theo thời gian thực).
2. **Classroom Screen:** Màn hình bảng lớp hợp nhất (ghép các widget như Timer, Scoreboard, Traffic Light, Picker, QR bài tập trên một khung trình chiếu toàn màn hình).

---

## Cổng bảo mật & Vận hành còn lại từ V1.1–V1.6C

- **Secret Key từng lộ trên QuizStudy:** Vẫn là cổng chặn phát hành production. Phải xoay/thu hồi khóa trên QuizStudy và tạo project Supabase Production tách biệt trước V2.0.
- **Advisor & Dọn dữ liệu định kỳ:** Thu hồi quyền `EXECUTE` trên `public.rls_auto_enable()` khỏi `public, anon, authenticated`, bật Leaked Password Protection, và lập lịch chạy SQL dọn `private.attempt_rate_limits` (`window_start < now() - interval '1 day'`) cùng `voice_recordings` hết hạn.
- **Ghi âm học sinh:** Giữ `VOICE_RECORDING_ENABLED=0` và `VOICE_RECORDING_RELEASE_APPROVED=0` cho tới khi vượt qua cổng bảo mật và kiểm thử microphone vật lý.
- **Chuỗi PR tích hợp:** Merge theo thứ tự chuỗi nhánh `feat/v12-v13-game-experience` → `codex/v14*` → `codex/v15*` → `codex/v16*` → `feat/v16d-stabilization-handoff` về `master` (hoặc kiểm tra diff từng PR khi cập nhật base) sau khi chủ dự án phê duyệt.
