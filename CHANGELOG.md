# Changelog — Sân Chơi

Tài liệu tóm tắt tiến trình phát triển thực tế qua các nhánh tính năng từ `master` đến nhánh hiện tại.

## V2.1.1 · Hiệu năng điều hướng

- AI Studio mở thẳng ô yêu cầu, với thiết lập quyền gửi một lần trên trình duyệt, tùy chọn thu gọn, duyệt cả bộ và sửa từng câu trước khi mở Editor.
- Luồng tạo bài làm nóng Editor khi chọn mẫu hoặc khi nhận gợi ý AI, hiển thị lỗi tải kèm nút thử lại và giữ khôi phục bản soạn.
- Giảm prefetch theo lô ở bộ lọc hoạt động và thư viện mẫu. Tải Editor sau khi giáo viên chọn mẫu. Giữ kiểm quyền và bản soạn trên tab. [Số đo](docs/TEST_RESULTS.md#v211--điều-hướng-production)

## V2.1 RC · Release readiness

- Thêm adapter Groq cho giáo viên trên Preview cô lập, có cổng Free và Inference ZDR. Phân phiên bản URL phát audio tích hợp, giữ đường dẫn lưu trong snapshot và upload. [Cổng phát hành](docs/V21_ROADMAP.md#cổng-phát-hành-v21)
- Chuẩn bị Groq Production cho đúng giáo viên và backend hiện hành. URL ứng viên bất biến dùng origin riêng cho Server Action, giữ `APP_URL` chính thức cho link và Auth. [Kế hoạch phát hành](docs/V21_ROADMAP.md#cổng-phát-hành-v21)

## V2.1 E · Trải nghiệm giáo viên

- Gom bốn cách tạo hoạt động, giảm bước để chỉnh sửa và trình chiếu, thu gọn điều hướng quản lý lớp và giữ bản soạn chưa lưu trên tab. Thêm Ollama cục bộ tùy chọn và trạng thái AI theo môi trường. [Cổng phát hành](docs/V21_ROADMAP.md#cổng-phát-hành-v21)

## V2.1 D · AI Activity Studio

- Sinh và sửa câu hỏi từ yêu cầu, tài liệu, từ vựng hoặc giáo án, duyệt từng gợi ý rồi mở Editor. Thêm adapter Gemini chỉ bật cho giáo viên cục bộ, kiểm dữ liệu và hạn mức phía server. Giữ bộ sinh theo quy tắc. [Phạm vi và thiết lập](docs/V21_ROADMAP.md#d--ai-activity-studio)

## V2.1 C · Nhập tài liệu

- Thêm luồng DOCX, XLSX, CSV, PDF có lớp chữ, TXT và văn bản dán. Cho phép chọn bảng, ghép cột và sửa trước khi mở Editor. [Lộ trình và hướng dẫn](docs/V21_ROADMAP.md#c--nhập-tài-liệu)

## V2.1 B · Duyệt giọng tiếng Anh

- Thêm bộ so sánh eSpeak NG và Kokoro UK/US ở bốn tốc độ. Tạo lại audio tích hợp bằng bốn giọng được duyệt. Giữ WAV cũ theo đúng đường dẫn và định dạng, quyền media riêng và snapshot hiện có. [Kiểm kê, giấy phép và cách tạo lại](docs/V21_AUDIO_AUDIT.md)

## V2.1 A · Hiệu năng điều hướng

- Gộp xác thực trùng trong lần render, tải danh sách lớp qua streaming và tách tiện ích ít dùng khỏi JavaScript đầu tiên. [Số đo](docs/V21_ROADMAP.md#a--điều-hướng)

## V2.0 Personal Edition · Preview

- Thêm trình chiếu trực tiếp từ hoạt động và từ bản xem trước khi đổi mẫu.
- Cố định đủ 20 làn Duck Race và Horse Race, giữ kết quả engine và replay.
- Thêm tám bảng màu trình chiếu và âm lượng phản hồi. Theme lưu trên trình duyệt.
- Mở phiếu in cho đủ 34 mẫu với đáp án riêng và bản giấy tương ứng cho arcade.
- Đặt mục tiêu lớp học tối đa 20 người, giữ kết quả tải cũ làm tham chiếu. [Đối chiếu Personal Edition](docs/WORDWALL_PERSONAL_EDITION.md)

## [V1.9.1 RC2] — Kiểm tra phát hành và chuẩn bị staging

- Ổn định ba ca Cambridge từng timeout và giảm clip mở đầu Flyers từ WAV xuống MP3, giữ tham chiếu dữ liệu cũ.
- Phân tầng giới hạn nhập mã lớp theo mạng, lớp, bài/phòng và mã. Kiểm thử 100 lượt hợp lệ cùng scope mạng và retry.
- Thu gọn phiếu A4, giữ nhóm câu hỏi và hình, cân trang cuối, kiểm dấu tiếng Việt, IPA và QR trên bản render.
- Siết allowlist cho Poll, cập nhật TypeScript ESLint và thêm chẩn đoán số liệu trong tab theo tùy chọn.
- Chuẩn bị Preview, cổng bảo mật, tải và khôi phục staging. [Kế hoạch](docs/V2_DEPLOYMENT_PLAN.md)

## [V1.9 RC] — Ổn định và nghiệm thu cục bộ · 30/11/2026

- Giữ dấu câu trong từ khóa tìm kiếm. Chỉnh điều hướng màn hẹp, focus bàn phím, tương phản, trạng thái dashboard và thử tải lại trang lỗi. Giữ trạng thái danh sách tham gia khi mở trước lúc trang khởi tạo xong.
- Giảm JavaScript ban đầu của gallery và thêm cache cho audio đã có đường dẫn phiên bản. Đo thực tế cho thấy FCP/LCP tăng ở một số màn dù số byte JavaScript giảm.
- Siết vai trò khi ký lại media của activity và đặt `no-store` cho callback Auth, phản hồi upload có signed URL.
- Kiểm tra 17 migration cục bộ, dữ liệu cũ và quyền Storage. Đo tải tổng hợp ở lớp SQL và kiểm tra Poll qua mạng giả lập ngắt/kết nối lại.
- Kiểm dữ liệu học liệu và chuẩn bị checklist giáo viên. Kết quả hiện hành và cổng production ở [TEST_RESULTS](docs/TEST_RESULTS.md) và [RELEASE_CHECKLIST](docs/RELEASE_CHECKLIST.md).

## [V1.8G] — Tích hợp và hồi quy

- Rà soát một số IPA và bổ sung từ liên quan, nâng độ phủ trường từ liên quan lên 59 mục. Từ điển tranh và trang phát âm dùng bố cục một cột trên điện thoại hẹp.
- Khôi phục bốn WAV cũ phục vụ bài đã lưu. Kiểm tra media toàn bộ 34 mẫu, hồi quy 15 Classroom Tools, hai bộ Cambridge và snapshot giao bài từ giáo án bằng dữ liệu tổng hợp cục bộ.

## [V1.8F] — Teacher Content Management

- Thêm xuất XLSX, giữ CSV và cho phép nhập, sửa IPA US và bản dịch ví dụ trong kho riêng. Mở rộng chỉnh hàng loạt từ loại.
- Trang duyệt có bộ lọc chủ đề và trường còn thiếu. Chữ ký duyệt theo nội dung đang dùng, và chỉnh sửa đưa mục về trạng thái chờ duyệt.
- Đưa bài mẫu tiếng Anh vào Editor, thêm đường dẫn học liệu trong Công cụ lớp học, dùng các luồng Giáo án và Giao bài đã có.

## [V1.8E] — English Learning Activities

- Tạo trang luyện tiếng Anh với 10 bài dùng trình chơi hiện có, từ điển 27 thẻ tranh, nghe chép chính tả và xem lại câu sai.
- Thêm lịch ôn từ theo trình duyệt với các mốc 1, 3, 7 và 14 ngày. Từ chưa nhớ trở lại lịch sau 10 phút và có thể chọn ôn lại ngay.

## [V1.8D] — Cambridge YLE Content

- Thêm bộ luyện thứ hai cho 44 Part và chín bài thi thử. Có 26 clip Listening, transcript riêng cho giáo viên, tranh kể chuyện Flyers và phần giải thích ngữ pháp.
- Bộ 1 giữ lựa chọn mặc định và dữ liệu cũ. Bộ 2 dùng khóa bản nháp và lượt nghe riêng, lưu qua cùng luồng Activities, rubric và Teaching Tools.

## [V1.8C] — Phonics Expansion

- Thêm bộ ngữ âm công khai có 13 bài, 26 câu và audio UK. Học sinh luyện chọn âm, phân biệt từ và ghép từng chữ hoặc nhóm chữ.
- Tái sử dụng Practice Engine, Player, Editor và chấm điểm. Giáo viên nghe và xác nhận từng clip trước khi xuất bản.

## [V1.8B] — Audio & Pronunciation

- Tạo audio từ, câu ví dụ và hội thoại ngắn cho hai giọng Anh–Anh và Anh–Mỹ. Giao diện hỗ trợ phát chậm, phát lại và dừng.
- Tệp audio nguồn và IPA sinh ngoại tuyến. Clip cũ tiếp tục phục vụ những bài đã lưu. Chữ ký duyệt kiểm tra cả IPA US và bản dịch nếu có.

## [V1.8A] — Vocabulary Enrichment

- Giữ 440 ID từ vựng và thêm bốn mục theo chủ đề. Bổ sung 210 ví dụ Movers/Flyers, bản dịch tiếng Việt và IPA UK/US cho danh mục tích hợp.
- Thư viện và Duyệt học liệu hiển thị IPA hai giọng, ví dụ song ngữ và các cụm từ, từ đồng nghĩa, trái nghĩa hoặc họ từ tại mục có dữ liệu.

## [V1.7C.5] — Final Integration & Polish

- Tập hợp 15 công cụ vào ba danh mục có tìm kiếm tiếng Việt, bộ lọc, mục yêu thích và đường dẫn truy cập nhanh.
- Kiểm tra tín hiệu SQL của Live Poll. Khi nhận phiếu, chỉ giáo viên nhận tín hiệu làm mới. Khi đổi trạng thái, cả hai phía đồng bộ lại qua server.
- Kiểm tra Chromium và WebKit. Giữ giá trị biểu mẫu khi trang vừa khởi tạo, và đóng kết quả vòng quay khi phím Escape thoát toàn màn hình.

## [V1.7C.4] — Classroom Rewards & Effects

- Thêm lời khen, giấy màu, pháo giấy, ngôi sao, huy chương, bảng âm báo và điểm khen tích cực cho cá nhân hoặc đội trong phiên.

## [V1.7C.3] — Interactive Presentation

- Lesson Builder hỗ trợ các bước đồng hồ, vòng quay, gọi tên, xúc xắc, bảng điểm và bình chọn đã tạo. Phiên trình chiếu giữ trạng thái công cụ khi chuyển qua lại.

## [V1.7C.2] — Interactive Whiteboard

- Thêm bảng vẽ canvas, bút, tẩy, dạ quang, hình, chữ, bốn nền, hoàn tác, làm lại và PNG. Hỗ trợ pointer và bàn phím.

## [V1.7C.1] — Live Poll

- Thêm bình chọn chọn một, chọn nhiều hoặc có/không. Học sinh dùng mã, link hoặc QR, có thể tham gia ẩn danh theo phiên hoặc dùng mã cá nhân của lớp.
- Thêm RLS, phiếu duy nhất, bảng kết quả theo tỷ lệ và công bố theo điều khiển giáo viên. Dùng tín hiệu Realtime và đồng bộ dự phòng của Live Classroom.

## [V1.7B.6] — Classroom Screen

- Ghép tám tiện ích trên màn hình lớp học, tùy chỉnh bố cục theo mẫu, đổi nền, di chuyển, thay kích thước và trình chiếu. Chỉ lưu kiểu, vị trí, kích thước và nền.

## [V1.7B.5] — Classroom Signals

- Thêm đèn trạng thái, đồng hồ và tín hiệu im lặng, thảo luận, làm bài, nghỉ. Mỗi tín hiệu có thông điệp và màu tùy chỉnh.

## [V1.7B.4] — Seating Planner

- Thêm sơ đồ theo hàng, cột và nhóm bàn. Hỗ trợ xếp ngẫu nhiên, đổi chỗ bằng kéo thả hoặc bàn phím, khóa chỗ, hoàn tác, in và CSV.

## [V1.7B.3] — Virtual Dice

- Thêm D4–D20, chữ cái, từ vựng, ảnh cục bộ và mặt tùy chỉnh. Tung nhiều xúc xắc, xem tổng và lịch sử.

## [V1.7B.2] — Team Scoreboard

- Thêm bảng điểm đội với bước điểm, xếp hạng, mục tiêu, vinh danh, lịch sử và hoàn tác. Nhận tên, màu và biểu tượng từ Team Generator trong cùng phiên.

## [V1.7B.1] — Classroom Timer

- Thêm đếm ngược, bấm giờ và Pomodoro. Hỗ trợ preset, tạm dừng, cộng/trừ thời gian, chuông báo và trình chiếu.

## [V1.7A.9] — Randomizer Polish

- Tập trung CSS tại layout để giữ phiên ổn định khi chuyển từ hub sang công cụ. Dùng chung sân khấu toàn màn hình, focus và hộp thoại dự phòng.

## [V1.7A.8] — Random Team Generator

- Mở chia nhóm cân bằng theo số đội hoặc sức chứa. Thêm đổi thành viên, khóa đội và người, tùy chỉnh đội, sao chép, CSV và bản in.

## [V1.7A.7] — Horse Race

- Mở đua ngựa nhiều làn với cổng xuất phát, hình ngựa và động tác chạy riêng. Hỗ trợ cá nhân hoặc một đại diện cho mỗi đội được chia từ danh sách tham gia.

## [V1.7A.6] — Duck Race

- Mở đường đua mặt nước, đội hình vịt SVG, bảng thứ hạng đủ người và bục vinh danh. Giáo viên có thể chơi lại cùng kế hoạch hoặc loại người thắng trước lượt mới.

## [V1.7A.5] — Shared Race Engine

- Chốt thứ tự về đích trước khi chạy, mô phỏng vượt lên bằng thời gian đã trôi qua, hỗ trợ tối đa 200 người và cuộc đua 5–120 giây.
- Thêm trạng thái đếm ngược, tạm dừng, tiếp tục, kết thúc, hủy và chơi lại từ cùng kế hoạch.

## [V1.7A.4] — Random Student Picker

- Thêm máy quay tên, thẻ may mắn và gọi ngay. Hỗ trợ gọi nhiều người, lịch sử, đếm lượt theo ID và đổi kiểu gọi trong cùng phiên.
- Tích hợp danh sách lớp, giảm chuyển động, toàn màn hình, giấy màu và âm báo tùy chọn.

## [V1.7A.3] — Random Wheel

- Mở Vòng quay may mắn từ hub giáo viên. Hỗ trợ tối đa 200 người, đồng xác suất hoặc trọng số hiển thị theo cung, có hoặc không hoàn lại.
- Thêm sân khấu SVG, thời lượng 3–15 giây, ba bảng màu, tùy chọn âm tick và giấy màu, giảm chuyển động và trình chiếu toàn màn hình.
- Thêm giữ, loại, khôi phục, hoàn tác và lịch sử trong phiên. Lượt hủy không ghi kết quả.

## [V1.7A.2] — Classroom Tools Hub & Participant Selector

- Thêm **Công cụ** vào điều hướng và hub giáo viên `/teaching/randomizer`. Năm thẻ có bản xem trước và trạng thái đang phát triển.
- Chọn người từ lớp đang hoạt động hoặc nhập tay, tối đa 200 người. Hỗ trợ sửa tên, tìm, chọn/bỏ chọn, đánh dấu vắng, khôi phục, hoàn tác và đặt lại phiên. Hai người trùng tên giữ ID riêng.
- Thêm sân khấu 16:9, toàn màn hình, cài đặt phiên và giảm chuyển động theo thiết bị. Roster được kiểm tra quyền phía máy chủ và kết quả chỉ gồm ID và tên.
- Thêm kiểm thử trình duyệt với fixture loopback. Xem [kết quả kiểm thử](docs/TEST_RESULTS.md).

## [V1.7A.1] — Shared Classroom Randomizer Engine (`feat/v17a-classroom-randomizer`)

- Thêm Shared Classroom Randomizer Engine trong `lib/randomizer/` (độc lập React/Next.js/Supabase/DOM/animation): participant model (`types.ts`, `participants.ts`), random algorithms không thiên lệch (`random.ts`), chia đội cân bằng (`teams.ts`) và session state bất biến (`session.ts`), re-export qua `index.ts`.
- Participant model hỗ trợ ID ổn định, tên hiển thị, active/inactive, trọng số nguyên dương tùy chọn, chuyển đổi từ roster lớp học (`fromClassroomRoster`), tối đa 200 người; không dùng tên làm khóa và không chứa mã học sinh/secret/dữ liệu phụ huynh.
- Random: `randomInt` (rejection sampling tránh modulo bias), uniform/weighted pick, Fisher–Yates shuffle, sampling không hoàn lại, random permutation cho kết quả đua; nguồn mặc định Web Crypto + dependency injection cho nguồn random.
- Session state: chọn có/không hoàn lại, loại người đã chọn, khôi phục, undo, reset, đếm người còn lại và trạng thái exhausted.
- Chia đội theo số đội (`splitByTeams`) hoặc số thành viên (`splitBySize`), chênh lệch thành viên ≤ 1, không bỏ sót/nhân đôi, loại inactive.
- Bổ sung `tests/randomizer.test.ts` (41 test) và `docs/CLASSROOM_RANDOMIZER.md`. Chưa triển khai UI (V1.7A.2).

## [V1.6D] — Stabilization & AI Handoff (`feat/v16d-stabilization-handoff`)

- Kiểm tra và lập hồ sơ bàn giao chi tiết trong `HANDOFF.md`, đồng bộ `CHANGELOG.md`, `README.md`, `AGENTS.md`, `docs/FEATURE_MATRIX.md`, `docs/UPGRADE_ROADMAP.md`, `docs/LIMITATIONS.md`, `docs/DEPLOYMENT.md` và `docs/TEST_RESULTS.md`.
- Security hardening mã nguồn:
  - Xử lý an toàn `folder` không hợp lệ khi di chuyển hoạt động (`app/activities/actions.ts`) bằng `uuid.safeParse` thay vì throw lỗi chưa bắt.
  - Áp dụng giới hạn tần suất `student-code` (60 yêu cầu/phút theo phòng và IP) khi tham gia phòng trực tiếp gắn với lớp học (`app/live/actions.ts`).
- Bổ sung regression test cho hai hardening server action trên trong `tests/actions-regression.test.ts`: folder UUID không hợp lệ chuyển hướng `?invalid=1` thay vì ném lỗi chưa bắt, và giới hạn `student-code` chỉ áp dụng cho phòng gắn lớp học (nâng tổng bộ test lên 20 file, 103 test).
- Chuẩn bị runbook bảo mật vận hành trong `docs/DEPLOYMENT.md`: xoay `SUPABASE_SECRET_KEY`, thu hồi quyền `EXECUTE` trên `public.rls_auto_enable()`, bật Leaked Password Protection, lịch dọn `private.attempt_rate_limits` và `voice_recordings`, đánh giá 7 cảnh báo `devDependencies` (`minimatch`).
- Cập nhật lộ trình chính thức từ `V1.6D` đến `V1.7A–C`, `V1.8`, `V1.9` và `V2.0`.
- Chạy hồi quy cục bộ đầy đủ (`lint`, `typecheck`, `test`, `vocabulary:check`, `build`, `npm audit --omit=dev` và Playwright chế độ cô lập).

## [V1.6C] — Live Classroom & Smart Teaching Tools (`codex/v16c-live-classroom`, `4cf508d`)

- Phòng học trực tiếp Realtime (`live_rooms`, `live_players`, `live_answers`, migration `20261128011611_live_classroom.sql`) hỗ trợ `quiz`, `gameshow`, `true-false`, `image-quiz`, tối đa 30 người, hết hạn sau 4 giờ, hai nhịp giáo viên/học sinh và chế độ lớp học dùng mã cá nhân.
- Bảng vinh danh phòng học tùy chọn (bí danh, cá nhân hoặc 2 đội, chuỗi 3 câu đúng +1 điểm thưởng) và trang vinh danh bài giao `/assignments/[id]/ranking`.
- Tạo bản nháp hoạt động nhanh theo quy tắc nội bộ tại `/activities/generate` (chủ đề, danh sách từ, đoạn văn, giáo án, văn bản).
- Nhúng iframe công khai cho hoạt động `public` đã xuất bản tại `/embed/[id]` với CSP riêng trong `next.config.ts`.

## [V1.6B] — Classroom & Student Progress (`codex/v16b-classroom-progress`, `d1d41b2`)

- Quản lý lớp học, hồ sơ học sinh, thành viên nhiều lớp, nhập CSV/XLSX (tối đa 200 dòng) và mã tham gia cá nhân 20 ký tự lưu dạng băm (`20261127165941_classroom_roster.sql`).
- Giao bài theo lớp/cá nhân với snapshot người nhận, giới hạn lượt làm 1–20 và xác thực phiên lớp (`20261127165946_classroom_assignments.sql`).
- Dashboard tiến độ lớp và từng học sinh, xuất báo cáo PDF/XLSX riêng cho giáo viên và bản PDF riêng cho phụ huynh.

## [V1.6A] — Teaching Tools (`codex/v16a-teaching-tools`, `9cb7f06`)

- Phiếu bài tập in và PDF (`pdfkit` + font Noto Sans + hình minh họa WebP) cho hoạt động, bài giao, giáo án và Cambridge Starters/Movers/Flyers (`/teaching/print/[source]/[id]`).
- Tạo, tải PNG/SVG, in và trình chiếu mã QR theo origin hiện tại.
- Xuất Excel 3 sheet (`Tổng quan`, `Kết quả`, `Chi tiết trả lời`) theo nhiều bài giao và ngày theo giờ Việt Nam (`/results/export/xlsx`).

## [V1.5C1–V1.5C3] — Cambridge YLE Paper-based (`codex/v15c1-starters`, `a996eda`)

- Hoàn thành 44 Part luyện tập và 9 Mock Test cho Pre A1 Starters (13 Part), A1 Movers (15 Part) và A2 Flyers (16 Part) tại `/samples/cambridge*`.
- Hỗ trợ đồng hồ thi thử, giới hạn 2 lượt phát audio, lưu tạm bản làm trong phiên tab để khôi phục khi tải lại hoặc mất phản hồi mạng, tách điểm tự động và chấm thủ công.

## [V1.5B1–V1.5B3] — English Skills, Lesson Builder & Manual Assessment (`codex/v15b-english-skills`, `8552b30`)

- Luyện nghe (5 chế độ), Phonics (6 chế độ), Reading (6 chế độ với ngữ liệu chung), Grammar (21 chủ điểm) và Speaking/Writing (12 chế độ).
- Lesson Builder đa bước với kéo thả/bàn phím và chế độ trình chiếu (`20261127064352_lesson_builder.sql`).
- Chấm thủ công theo rubric (`20261127071851_manual_assessment.sql`), trang nhận xét cho học sinh và hạ tầng ghi âm riêng tư tắt mặc định (`20261127072702_voice_recording.sql`).
- Lưu trữ và duyệt học liệu từ vựng theo giáo viên (`20261127022933_vocabulary_archive.sql`, `20261127111628_vocabulary_review.sql`).

## [V1.5A] — English Vocabulary & Lesson Library (`codex/v15-english-learning`, `1384acb`)

- Danh mục 440 mục từ vựng 4 cấp độ, kho từ riêng giáo viên, nhập/xuất CSV/XLSX, tạo và tái sử dụng bài học (`20261127021107_english_learning_library.sql`).

## [V1.4A–V1.4D] — Game Engine, 34 Templates & Visual Polish (`codex/v14*`, `b4d275f`)

- Kiến trúc `lib/games/*` và `components/games/*` mở rộng từ 12 lên 34 mẫu: 8 trò từ vựng (`V1.4A`), 7 câu đố tương tác (`V1.4B`), 7 trò arcade với Phaser lazy-load (`V1.4C`).
- Bảo mật phiên Hangman phía server, cấp lại signed URL giới hạn tần suất (`20261126155849_secure_game_sessions.sql`).
- Game Shell toàn màn hình, HUD thống nhất, thumbnail gameplay WebP và cải thiện thao tác cảm ứng/desktop (`V1.4D`).

## [V1.1–V1.3] — Foundation, Single Teacher & Game Experience (`master` → `feat/v12-v13-game-experience`)

- Foundation schema, Auth, RLS, thư mục, version snapshot, giao bài ẩn danh, chấm điểm RPC, giới hạn tần suất (`20261114113207_foundation.sql`, `20261126104943_attempt_rate_limits.sql`).
- Chế độ một giáo viên (`TEACHING_MODE=single`), upload media riêng tư (`20261126113225_teaching_media.sql`), bộ 4 English decks mở đầu và xem lại câu sai (`20261126122018_assignment_answer_review.sql`).
