# Ma trận tính năng

## V2.1 · Hiệu năng, audio, nhập tài liệu, AI và trải nghiệm giáo viên

- AI Studio V2.1.1 ưu tiên yêu cầu tự nhiên và hỗ trợ duyệt hàng loạt, sửa tại chỗ, mở Editor và lưu bài riêng tư. Thiết lập quyền gửi tách khỏi màn hình soạn. [Kiểm thử](TEST_RESULTS.md#v211--ai-studio-và-luồng-tạo-bài)
- Hotfix V2.1.1 giảm prefetch ở thư viện, bộ lọc và gallery. Editor tải theo mẫu đã chọn. [Bằng chứng đo](TEST_RESULTS.md#v211--điều-hướng-production)
- Điều hướng giáo viên đã đo trước/sau bằng fixture cục bộ. Bốn tuyến đều dưới p95 1.000 ms. [Lộ trình V2.1](V21_ROADMAP.md)
- Trang duyệt giọng so sánh 36 clip eSpeak NG và Kokoro UK/US, có hai người nói và chỉnh tốc độ. Audio tích hợp dùng giọng Kokoro đã duyệt, giữ đường dẫn bài đã lưu. [Kiểm kê audio](V21_AUDIO_AUDIT.md)
- Nhập tài liệu đọc sáu loại đầu vào, ghép cột và sửa bản xem trước trước khi mở Editor. Hỗ trợ năm dạng hoạt động và xử lý PDF không có lớp chữ bằng thông báo. [Định dạng và giới hạn](V21_ROADMAP.md#c--nhập-tài-liệu)
- AI Activity Studio tạo, mở rộng và sửa từng câu theo cấu hình giáo viên. Giáo viên chọn gợi ý để chuyển vào Editor. Gemini chỉ khả dụng trong môi trường riêng cục bộ và có bộ tạo theo quy tắc dự phòng. [Thiết lập và giới hạn](V21_ROADMAP.md#d--ai-activity-studio)
- Hub có bốn cách tạo, luồng chỉnh sửa và trình chiếu từ danh sách, phục hồi Editor trên cùng tab. Ollama chạy cục bộ. Groq có cấu hình riêng cho Preview cô lập và Production Single Teacher, cùng kiểm schema, duyệt nội dung và quota. Đã kiểm cổng cấu hình cục bộ. Bật ở Production còn chờ secret, migration, phê duyệt và smoke test. [Phạm vi RC](V21_ROADMAP.md#cổng-phát-hành-v21)

## V2.0 Personal Edition

| Phạm vi | Trạng thái |
|---|---|
| Trình chiếu | Nút Trình chiếu mở sân khấu của hoạt động hoặc bản đổi mẫu đang xem trước. Bắt đầu trên máy giáo viên, dùng fullscreen và nút thoát. Giáo án tiếp tục hỗ trợ các bước liên tiếp. |
| Race | Duck Race và Horse Race dùng đủ 20 làn, giữ ID và thứ tự làn. Bảng xếp hạng tách riêng. |
| Theme và âm thanh | Tám bảng màu dùng chung, lưu trên trình duyệt. Âm lượng hiệu ứng trong lượt chơi, có nút tắt âm. |
| Phiếu in | 34 mẫu có bố cục chuyển đổi, arcade dùng câu hỏi trắc nghiệm. PDF đáp án riêng giữ điều kiện truy cập giáo viên. |
| Gate | Quy mô 20 học sinh, ưu tiên máy chiếu. Những hạng mục cơ sở có bằng chứng giữ trong báo cáo. [Đối chiếu Wordwall](WORDWALL_PERSONAL_EDITION.md) |

## Tổng quan trạng thái tại V1.9 RC

| Nhóm tính năng | Phiên bản | Trạng thái | Bằng chứng & Phạm vi |
|---|---|---|---|
| Nền tảng, Auth, Thư viện, Thư mục, Version, Thùng rác | V1.1–V1.2 | Đã triển khai | CRUD, RLS, version snapshot, đổi mẫu, chế độ một giáo viên, upload media riêng tư |
| 12 mẫu cơ bản & Game Experience | V1.2–V1.3 | Đã triển khai | 12 sân khấu riêng, fullscreen, kéo thả chạm/bàn phím, review câu sai tùy chọn |
| 8 mẫu từ vựng & Phiên an toàn | V1.4A | Đã triển khai | Registry `lib/games/`, Hangman server-side, gia hạn signed URL giới hạn tần suất |
| 7 câu đố tương tác | V1.4B | Đã triển khai | Labelled Diagram, Flip Tiles, Rank Order, Pair or No Pair, Image Quiz, Watch and Memorize, Maths Generator |
| 7 trò Arcade | V1.4C | Đã triển khai | 5 game Phaser lazy-load + 2 game DOM (Speed Sorting, Win or Lose Quiz) |
| Game Shell & Visual Polish | V1.4D | Đã triển khai | HUD thống nhất, màn Start/Result, canvas dọc/ngang, lọc 34 mẫu bằng thumbnail WebP |
| Kho từ vựng & Lesson Library | V1.5A | Đã triển khai | 440 mục từ ở mốc gốc, kho riêng giáo viên, nhập CSV/XLSX, xuất CSV và Lesson Builder cơ bản |
| Listening, Phonics, Reading, Grammar, Speaking, Writing, Manual Review | V1.5B1–B3 | Đã triển khai | 5 Listening, 6 Phonics, 6 Reading, 21 Grammar, 12 Speaking/Writing, Lesson Builder đa bước, rubric & duyệt từ vựng (ghi âm học sinh tắt mặc định chờ security gate) |
| Cambridge YLE Paper-based | V1.5C1–C3 | Đã triển khai | 44 Part luyện tập và 9 Mock Test cho Starters (13), Movers (15), Flyers (16) tại `/samples/cambridge*` |
| Teaching Tools (PDF, QR, Excel) | V1.6A | Đã triển khai | Phiếu in & PDF tiếng Việt/IPA/ảnh, QR PNG/SVG/trình chiếu, Excel 3 sheet nhiều bài giao |
| Lớp học & Tiến độ học sinh | V1.6B | Đã triển khai | Lớp, hồ sơ học sinh, nhập CSV/XLSX, mã cá nhân dạng hash, bài giao lớp, dashboard & PDF/XLSX riêng |
| Phòng trực tiếp, Tạo nhanh & Nhúng iframe | V1.6C | Đã triển khai | Phòng Realtime (4 mẫu, tối đa 30 người), bảng vinh danh tùy chọn, `/activities/generate`, `/embed/[id]` |
| Ổn định hóa & Bàn giao AI | V1.6D | Đang nghiệm thu | `HANDOFF.md`, `CHANGELOG.md`, đồng bộ tài liệu, hardening server actions, runbook bảo mật & E2E cô lập |
| Công cụ lớp học Randomizer | V1.7A.9 | Hub và năm công cụ đã qua hồi quy Chromium | `wheel`, `picker`, `duck`, `horse`, `teams` dưới `/teaching/randomizer`. Team Generator có thể chuyển thông tin đội đến bảng điểm. |
| Đồng hồ lớp học | V1.7B.1 | Đã kiểm thử cục bộ | `/teaching/tools/timer`, ba chế độ, elapsed time, chuông và fullscreen. |
| Bảng điểm đội | V1.7B.2 | Đã kiểm thử cục bộ | `/teaching/tools/scoreboard`, nhập đội, nhận đội, cộng/trừ, mục tiêu và lịch sử. |
| Xúc xắc ảo | V1.7B.3 | Đã kiểm thử cục bộ | `/teaching/tools/dice`, D4–D20, chữ, từ vựng, ảnh trong tab và mặt tùy chỉnh. |
| Sơ đồ lớp học | V1.7B.4 | Đã kiểm thử cục bộ | `/teaching/tools/seating`, kéo thả, bàn phím, khóa, hoàn tác và CSV. |
| Tín hiệu lớp học | V1.7B.5 | Đã kiểm thử cục bộ | `/teaching/tools/signals`, bốn tín hiệu, đồng hồ, thông điệp, màu và chuông. |
| Màn hình lớp học | V1.7B.6 | Đã kiểm thử cục bộ | `/teaching/tools/screen`, tám loại tiện ích, preset, chỉnh bố cục, stage 16:9. |
| Bình chọn trực tiếp | V1.7C.1 | Đã kiểm thử SQL và E2E loopback | `/teaching/tools/poll` và `/poll`. Chọn một/nhiều, có/không, ẩn danh hoặc theo lớp. Socket Supabase thật chưa nghiệm thu. |
| Bảng tương tác | V1.7C.2 | Đã kiểm thử cục bộ | `/teaching/tools/whiteboard`, vẽ, chữ, hình, nền, hoàn tác, làm lại và PNG. |
| Trình chiếu giáo án tương tác | V1.7C.3 | Đã kiểm thử cục bộ | Lesson Builder lưu bước công cụ và trình chiếu giữ trạng thái khi chuyển bước. |
| Khen thưởng lớp học | V1.7C.4 | Đã kiểm thử cục bộ | `/teaching/tools/rewards`, hiệu ứng, soundboard và điểm tích cực trong phiên. |
| Danh mục công cụ lớp học | V1.7C.5 | Đã tích hợp cục bộ | 15 mục ở `/teaching/randomizer`, tìm không dấu và truy cập nhanh. Chỉ lưu ID mục yêu thích. |
| Mở rộng kho từ tích hợp | V1.8A | Đã kiểm thử dữ liệu cục bộ | 444 mục có IPA UK/US và ví dụ Anh–Việt. Trạng thái duyệt do giáo viên quyết định. |
| Audio phát âm | V1.8B | Đã triển khai cục bộ | 444 cặp clip từ, 444 cặp clip ví dụ, bốn cặp hội thoại và điều khiển tốc độ trong kho từ và `/samples/pronunciation`. |
| Phonics | V1.8C | Đã kiểm thử cục bộ | 13 bài, 26 câu và clip tại `/samples/phonics`. Có ghép chữ CVC/Blending và xác nhận clip từ Editor. |
| Bộ 2 Cambridge | V1.8D | Đã triển khai cục bộ | 44 Part và chín bài thi thử mới, 26 clip Listening UK và PDF transcript riêng cho giáo viên. |
| Hoạt động tiếng Anh | V1.8E | Đã kiểm thử cục bộ | `/samples/learning` có 10 bài, từ điển 27 tranh, ôn từ theo lịch trình duyệt và xem lại câu sai. |
| Quản lý học liệu giáo viên | V1.8F | Đã kiểm thử cục bộ | Độ phủ và trạng thái duyệt, CSV/XLSX, biên tập kho riêng, đổi phân loại hàng loạt, đưa bài vào Editor. |
| Hồi quy tổng hợp | V1.8G | Đạt cục bộ | Lint, typecheck, Vitest, kiểm media, production build và hồi quy trên Chromium/WebKit. [Kết quả](TEST_RESULTS.md) |
| Release Candidate | V1.9 | Kiểm thử cục bộ | 17 migration, 34 mẫu game, 15 công cụ, dữ liệu học liệu và browser fixture. Tải SQL và socket thật có phạm vi nghiệm thu riêng. [Kết quả](TEST_RESULTS.md) |
| RC2 | V1.9.1 | Chuẩn bị staging | 18 migration, sửa giới hạn cùng NAT tại lớp SQL, PDF A4, hồi quy có chọn lọc và chẩn đoán trong tab. [Kết quả](TEST_RESULTS.md) |
| Production | V2.0 | Chờ cổng phát hành | Supabase/Vercel, tải qua mạng, thiết bị vật lý, khôi phục và quyền riêng tư. [Checklist](RELEASE_CHECKLIST.md) |

---

## Chi tiết theo từng tính năng

### Cambridge Starters · V1.5C1

| Phạm vi | Luồng thực hiện | Cách chấm |
|---|---|---|
| Listening · 4 Part, 20 câu | Nối tên, nghe viết, chọn hình, tô màu | 1 điểm mỗi câu |
| Reading & Writing · 5 Part, 25 câu | Tick/cross, yes/no, xếp chữ, điền đoạn đọc, viết từ theo truyện | 1 điểm mỗi câu |
| Speaking · 4 Part | Làm trực tiếp với giáo viên, chấm trong lớp hoặc nhận bài qua link | Rubric và nhận xét do giáo viên công bố |
| Practice Mode | Chọn từng Part, xem ví dụ, luyện không giới hạn thời gian | Mẫu công khai phản hồi sau mỗi câu và tổng kết |
| Mock Test Mode | Thi theo từng kỹ năng, đồng hồ, sửa câu trước và tối đa hai lượt bắt đầu phát mỗi clip | Chấm khi nộp. Giáo viên chọn quyền xem trên bài giao |
| Nhập bộ đề và giao bài | Học liệu mẫu → lưu riêng tư → tạo link → xem kết quả và CSV | Snapshot và quyền giáo viên hiện có |

[Đối chiếu từng Part và hướng dẫn sử dụng](STARTERS.md).

### Cambridge Practice · V1.5C3

| Phạm vi | Luồng thực hiện | Cách chấm |
|---|---|---|
| Dashboard Cambridge | 44 Part và chín bài thi thử cho Starters, Movers, Flyers | Điểm theo từng bài |
| Flyers Listening · 5 Part, 25 câu | Nối tên, điền phiếu, ghép ảnh, chọn ảnh, tô màu và viết hai từ | 25 câu tự động |
| Flyers Reading & Writing · 7 Part, 44 câu | Có điền thư không có khung từ và viết truyện ba tranh | 43 câu tự động và một bài viết chấm theo rubric |
| Flyers Speaking · 4 Part | So sánh tranh, trao đổi thông tin, kể tiếp truyện và trả lời cá nhân | Giáo viên chấm trực tiếp hoặc qua bài giao |
| Giao bài và khôi phục | Sửa, nhân bản, giao snapshot, lưu bản nộp trong phiên, xuất CSV | Tách điểm tự động và thủ công, nhận lại kết quả đã lưu khi mất phản hồi |

[Đặc tả đủ ba cấp độ](CAMBRIDGE_SPEC.md).

### V1.4A–V1.4D · Hệ thống 34 trò chơi

| Nhóm | Phạm vi đã triển khai |
|---|---|
| Nền tảng & 8 mẫu V1.4A | Registry trong `lib/games/` và `components/games/`, Type the Answer, Matching Pairs, Spell the Word, Wordsearch, Hangman (server state), Crossword, True or False, Word Magnets |
| 7 câu đố V1.4B | Labelled Diagram, Flip Tiles, Rank Order, Pair or No Pair, Image Quiz, Watch and Memorize, Maths Generator |
| 7 Arcade V1.4C | Maze Chase, Flying Fruit, Airplane, Balloon Pop, Whack-a-Mole (lazy-load Phaser), Speed Sorting, Win or Lose Quiz (DOM) |
| Visual Polish V1.4D | Game Shell toàn trang, HUD thống nhất, canvas dọc/ngang, D-pad, thumbnail gameplay WebP cho thư viện 34 mẫu |

### V1.5A–V1.5B3 · Học liệu tiếng Anh & Kỹ năng

| Tính năng | Phạm vi đã triển khai |
|---|---|
| Ngân hàng từ & Lưu trữ | V1.8 có 444 mục qua bốn cấp độ. Có kho riêng giáo viên, nhập CSV/XLSX (tối đa 1.000 dòng / 512 KiB), xuất CSV/XLSX, sửa nhóm, lưu trữ từ và duyệt học liệu |
| Listening & Phonics (V1.5B1) | 5 dạng Listening, 6 dạng Phonics, tốc độ 0,75×/1×, giới hạn lượt phát phía trình duyệt, vùng tô bầu dục và nhãn ảnh trung tính |
| Reading & Grammar (V1.5B2) | 6 dạng Reading chung ngữ liệu, 21 chủ điểm Grammar với giải thích khi cho phép xem lại |
| Giáo án (V1.5B2–B3) | Lesson Builder đa bước (kéo thả & bàn phím), ghi chú riêng, nhân bản, trình chiếu, 8 bộ giáo án mẫu (4 từ vựng + 4 Speaking/Writing) |
| Speaking, Writing & Rubric (V1.5B3) | 6 dạng Speaking, 6 dạng Writing, chấm thủ công theo rubric snapshot, công bố nhận xét biên nhận; hạ tầng ghi âm riêng tư tắt mặc định (`VOICE_RECORDING_ENABLED=0`) |

### V1.6A–V1.6C · Công cụ giảng dạy, Lớp học & Phòng trực tiếp

| Hạng mục | Phạm vi đã triển khai |
|---|---|
| Phiếu bài tập & PDF (V1.6A) | Xem trước & tải PDF phiếu học sinh, đáp án, transcript và giáo án (Noto Sans, A4/Letter, màu/xám, ảnh) |
| QR & Excel (V1.6A) | QR theo origin hiện tại (PNG/SVG/in/trình chiếu), Excel 3 sheet (`Tổng quan`, `Kết quả`, `Chi tiết trả lời`) + CSV |
| Lớp, hồ sơ & mã cá nhân (V1.6B) | CRUD/nhân bản/lưu trữ lớp, hồ sơ đa lớp, nhập CSV/XLSX tối đa 200 dòng, mã cá nhân 20 ký tự dạng hash |
| Giao bài lớp & Tiến độ (V1.6B) | Giao cả lớp hoặc học sinh chọn lọc, giới hạn 1–20 lượt, dashboard tiến độ, báo cáo PDF giáo viên & phụ huynh, Excel lớp |
| Phòng trực tiếp & Vinh danh (V1.6C) | Quiz, Gameshow, True/False, Image Quiz qua Realtime Broadcast (tối đa 30 người, hết hạn 4 giờ), bảng vinh danh cá nhân/2 đội tùy chọn |
| Tạo nhanh & Nhúng (V1.6C) | `/activities/generate` tạo bản nháp từ quy tắc nội bộ; `/embed/[id]` cung cấp iframe cho hoạt động `public` đã xuất bản |

### V1.7–V2.0 · Trạng thái và lộ trình

| Phiên bản | Công cụ / Hạng mục dự kiến | Ghi chú kiến trúc |
|---|---|---|
| V1.7A | 5 công cụ chọn ngẫu nhiên | Roster theo quyền, engine Web Crypto, trình chiếu và phiên trong bộ nhớ |
| V1.7B | 6 công cụ quản lý lớp | Timer, Scoreboard, Dice, Seating, Signals và Screen. Screen lưu cấu hình khi giáo viên chủ động lưu. |
| V1.7C | 4 công cụ tương tác và hub | Poll, Whiteboard, Presentation, Rewards. SQL và luồng REST của Poll đã qua kiểm thử local, socket thực cần nghiệm thu riêng. |
| V1.8 | English Content Expansion | [Học liệu, độ phủ và quy trình giáo viên](ENGLISH_LEARNING.md) |
| V1.9 | Release Candidate | Kiểm thử tải 100 học sinh / 30 Realtime, thiết bị thật iOS/Android, máy chiếu & hợp nhất nhánh |
| V2.0 | Production Release | Project Supabase production riêng, xoay secret key, backup/rollback & triển khai chính thức |
