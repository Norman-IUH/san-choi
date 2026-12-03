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
| V1.7A Classroom Randomizer Tools | Hub và năm công cụ đã qua hồi quy Chromium | Chia nhóm chuyển tên và nhận diện đội đến bảng điểm trong phiên. |
| V1.7B Classroom Management Tools | Sáu công cụ đã kiểm thử cục bộ | Timer, Scoreboard, Dice, Seating, Signals và Classroom Screen. |
| V1.7C Interactive Classroom Experience | Live Poll, Whiteboard, Presentation, Rewards và hub tích hợp cục bộ | Kiểm thử socket Supabase thật và thiết bị lớp học trước phát hành. |
| V1.8 English Content Expansion | A–G đạt cục bộ | 444 mục, 13 bài Phonics, Bộ 2 Cambridge cho 44 Part, 10 bài tiếng Anh, từ điển 27 tranh, xuất XLSX và duyệt học liệu. [Học liệu](ENGLISH_LEARNING.md) · [Kiểm thử](TEST_RESULTS.md) |
| V1.9 Release Candidate | RC cục bộ, No-Go production | [Đối chiếu tính năng](RELEASE_AUDIT.md) · [Kết quả](TEST_RESULTS.md) · [Cổng phát hành](RELEASE_CHECKLIST.md) |
| V1.9.1 RC2 | Đạt cổng cục bộ, staging chờ phê duyệt | 18 migration, 100 lượt hợp lệ cùng NAT tại lớp SQL, PDF A4 và chẩn đoán tùy chọn. [Kết quả](TEST_RESULTS.md) |
| V2.0 Production Release | Chưa triển khai | Project production riêng, Single Teacher, kiểm thử thật và diễn tập backup/restore. [Kế hoạch](V2_DEPLOYMENT_PLAN.md) |
| V2.0 Personal Edition | Ứng viên Preview | Một giáo viên, máy chiếu/TV và lớp tối đa 20 người. Trình chiếu từ hoạt động, Race cố định làn, theme dùng chung và in đủ 34 mẫu. [Đối chiếu](WORDWALL_PERSONAL_EDITION.md) |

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
2. **Duck Race & Horse Race:** Đua 5–120 giây, thứ tự chốt trước animation. Đua ngựa có chế độ đại diện đội.
3. **Random Student Picker:** Chọn nhanh một hoặc nhiều học sinh ngẫu nhiên (hỗ trợ lọc theo lớp, lịch sử đã gọi trong phiên).
4. **Random Team Generator:** Chia lớp thành *N* nhóm hoặc nhóm *K* học sinh ngẫu nhiên, hỗ trợ xuất/chuyển sang Team Scoreboard.

### V1.7B — Classroom Management Tools

1. **Classroom Timer:** Đếm ngược, bấm giờ và Pomodoro với preset, thời lượng tự chọn, điều chỉnh và âm báo.
2. **Team Scoreboard:** Nhập đội hoặc nhận từ Chia nhóm, cộng/trừ điểm, mục tiêu, lịch sử và hoàn tác.
3. **Virtual Dice:** D4–D20, chữ cái, từ vựng, ảnh và mặt tùy chỉnh. Có reduced motion và lịch sử.
4. **Seating Planner:** Sơ đồ hàng, cột và nhóm bàn với roster, kéo thả, bàn phím, khóa và xuất CSV.
5. **Classroom Signals:** Tín hiệu im lặng, thảo luận, làm bài, nghỉ, cùng đồng hồ và âm báo tùy chọn.
6. **Classroom Screen:** Ghép tám loại tiện ích trên sân khấu trình chiếu. Chỉ lưu bố cục và nền khi giáo viên yêu cầu.

### V1.7C — Interactive Classroom Experience

1. **Live Poll:** Bình chọn nhanh trực tiếp trên lớp (tái sử dụng cơ chế phòng/tín hiệu không chứa dữ liệu nhạy cảm tương tự Live Classroom, tổng hợp biểu đồ kết quả theo thời gian thực).
2. **Interactive Whiteboard:** Vẽ và viết, hình khối, nhiều nền, hoàn tác, làm lại và PNG.
3. **Interactive Presentation:** Chèn sáu công cụ vào giáo án và giữ trạng thái khi chuyển bước.
4. **Classroom Rewards:** Hiệu ứng, âm báo và điểm khen tích cực trong phiên.
5. **Tools Hub:** 15 công cụ thuộc ba nhóm, tìm kiếm tiếng Việt và mục yêu thích.

---

## Cổng bảo mật & Vận hành còn lại từ V1.1–V1.6C

- **Secret Key từng lộ trên QuizStudy:** Vẫn là cổng chặn phát hành production. Phải xoay/thu hồi khóa trên QuizStudy và tạo project Supabase Production tách biệt trước V2.0.
- **Advisor & Dọn dữ liệu định kỳ:** Thu hồi quyền `EXECUTE` trên `public.rls_auto_enable()` khỏi `public, anon, authenticated`, bật Leaked Password Protection, và lập lịch chạy SQL dọn `private.attempt_rate_limits` (`window_start < now() - interval '1 day'`) cùng `voice_recordings` hết hạn.
- **Ghi âm học sinh:** Giữ `VOICE_RECORDING_ENABLED=0` và `VOICE_RECORDING_RELEASE_APPROVED=0` cho tới khi vượt qua cổng bảo mật và kiểm thử microphone vật lý.
- **Chuỗi PR tích hợp:** Merge theo thứ tự chuỗi nhánh `feat/v12-v13-game-experience` → `codex/v14*` → `codex/v15*` → `codex/v16*` → `feat/v16d-stabilization-handoff` về `master` (hoặc kiểm tra diff từng PR khi cập nhật base) sau khi chủ dự án phê duyệt.
