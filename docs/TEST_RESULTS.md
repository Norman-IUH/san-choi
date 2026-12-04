# Kết quả kiểm thử

## V2.1.1 · AI Studio và luồng tạo bài

- AI Studio dùng ô yêu cầu làm điểm bắt đầu. Tùy chọn CEFR, kỹ năng, mẫu, nguồn học liệu và số câu vẫn có thể mở khi cần. Thiết lập một lần tạo cookie HttpOnly ký phía máy chủ. Server Action kiểm phiên giáo viên, origin, biên nhận thiết lập, dữ liệu nhạy cảm, schema và quota trước khi gọi model.
- Bộ đo so với `b5e4ddd` bằng production build và fixture cùng độ trễ upstream. Đo riêng từ lúc chọn mẫu ở hub đến ô tiêu đề Editor đã tương tác được. Luồng đầy đủ bắt đầu từ click **Tạo hoạt động** ở danh sách và kết thúc sau khi chọn mẫu và Editor sẵn sàng. Mỗi tuyến có một lượt cold và 12 lượt warm trên mỗi bản.

| Luồng | Cold, ms | Warm p95, ms | Cold sau click, request / byte |
| --- | ---: | ---: | ---: |
| Hoạt động → hub tạo bài | 903 → 881 | 917 → 924 | 12 / 80.582 → 11 / 72.155 |
| Hub → Editor | 877 → 576 | 580 → 577 | 6 / 70.877 → 5 / 68.647 |
| Hoạt động → hub → Editor | 1.744 → 1.407 | 1.413 → 1.436 | 20 / 153.659 → 18 / 143.003 |

- Mở Editor lần đầu giảm 301 ms khi thay fallback Suspense bằng trạng thái tải có thể thử lại và làm nóng chunk theo thao tác chọn mẫu. Warm p95 của hai chặng riêng lẻ dưới một giây. Luồng hai chặng vẫn trên một giây. Không có lỗi kết nối trong cả hai lượt đo.
- Playwright desktop và mobile đạt 20 ca theo ID, gồm 18 ca ở lượt hồi quy và 2 ca tạo bài sau khi sửa thao tác mở lại Editor trong test. Kiểm nhập yêu cầu 10 câu, duyệt tất cả, chặn đáp án ngoài lựa chọn, sửa trực tiếp, lưu riêng tư và mở lại đủ câu. Luồng hub → AI → duyệt và sửa → Editor đo 1.302 ms desktop và 1.090 ms mobile trong một lượt tự động sau thiết lập. Số đo gồm thao tác tự động và thời gian model mock.
- Lint, typecheck, 204 Vitest, kiểm 444 mục từ và production build đạt.
- QA dùng tài khoản và học liệu tổng hợp, model phản hồi theo fixture. Ứng viên dùng môi trường Preview có Vercel Authentication và không mang credentials Supabase hoặc Groq. Nghiệm thu model thật và độ trễ hosted của giáo viên cần backend QA cô lập hoặc phạm vi production được duyệt.

## V2.1.1 · Điều hướng production

### Chẩn đoán chỉ đọc trên domain chính

- Edge và Google Chrome for Testing 158.0.8127.107 chạy mỗi browser một lượt cold và sáu lượt warm trên các luồng công khai. Từ `/#mau`, nút **Tạo hoạt động** điều hướng đến `/activities/new` và chuyển khách đến form đăng nhập. **Khám phá mẫu** mới là link `#mau`. Không gặp `ERR_CONNECTION_RESET` trong các lượt kiểm. P95 warm cho luồng tạo bài của khách là **763 ms trên Edge**, **5.115 ms trên Chrome**. Với sáu mẫu, p95 nearest-rank là mẫu chậm nhất. Các phép thử này dùng phiên khách.
- DNS trả về `216.198.79.195` và `64.29.17.195`. Bốn lần HTTPS GET mới đều HTTP 200. Mốc cộng dồn từ đầu yêu cầu gồm DNS 4–12 ms, TCP 33–1.028 ms, TLS 181–1.408 ms và byte đầu 246–1.712 ms. CDN trả `PRERENDER` cho Samples và quiz demo qua `hkg1`, và `HIT` cho một clip Kokoro. Trong mẫu 400 bản ghi CDN trên domain chính, có 140 HTTP 200 và 260 HTTP 304. Chưa có trace từ thời điểm Edge báo reset để xác định điểm ngắt kết nối.
- Vercel Functions tại `sin1` ghi p95 **75 ms** cho `/activities` (138 invocation), **25 ms** cho `/activities/new` (146) và **43 ms** cho `/login` (31). Không có lỗi function ở ba nhóm này. Đây là số tổng hợp các loại request, gồm RSC được prefetch. Không thể dùng chúng làm số đo từ click tới khi giáo viên thao tác được hoặc tách thời gian từng truy vấn Supabase. [Runtime logs](https://vercel.com/docs/logs/runtime)

### Nguyên nhân và phạm vi hotfix

- Trên production, trang chủ tải trước 20 resource RSC. Trang chủ có fragment gallery tải trước 26. Các link danh mục, mẫu và bộ lọc kích hoạt prefetch dù giáo viên chỉ chọn một đích. Hotfix tắt prefetch theo lô và giữ link chính. Editor dùng chunk riêng, tải khi mở hoặc làm nóng khi trỏ tới và khi focus mẫu. [Next.js prefetching](https://nextjs.org/docs/app/guides/prefetching)
- Trong fixture có cùng độ trễ upstream cho hai build, Activities đợi hai bước Auth mô phỏng, một lần đọc profile rồi truy vấn danh sách và thư mục song song. Auth, RLS và dữ liệu giữ nguyên. Engine nặng đã dùng dynamic import. Thumbnail WebP tải theo vùng nhìn, tổng 451 KB cho 34 tệp, tệp lớn nhất 44 KB. Audio phát theo thao tác. Không thay đường dẫn audio hoặc tải thêm engine.
- So sánh source `cd512a0` (V2.0) và `39c2091` (V2.1) cho thấy gallery speculative prefetch và Game Player đã có từ V2.0. Import Editor trực tiếp cũng đã có trên route tạo bài. V2.1 thêm hub, phục hồi bản soạn sau hydration và thay bộ audio sẵn có. Mẫu log hiện tại không có invocation V2.0, nên chưa có cặp đo hosted tương đương để quy lỗi reset hoặc độ trễ về đợt phát hành.

### Đo bản gốc và hotfix bằng fixture cô lập

Chromium chạy production build, một lượt cold và 12 lượt warm cho mỗi tuyến, mỗi build. Bắt đầu ở thao tác click và kết thúc khi form, thanh lọc hoặc game dùng được. Game còn nhấn Start và đợi các lựa chọn hiện ra. Tạo hoạt động kiểm tra bộ lọc thực sự phản hồi. Số request và byte lấy từ Resource Timing đến thời điểm đó, không tính document và request chưa kết thúc.

| Luồng | Cold, ms | Warm p95, ms | Cold sau click, request / byte |
| --- | ---: | ---: | ---: |
| Hoạt động | 905 → 882 | 901 → 902 | 2 / 10.540 → 2 / 10.650 |
| Học liệu mẫu | 549 → 555 | 70 → 70 | 9 / 371.427 → 9 / 371.460 |
| Tạo hoạt động | 885 → 911 | 924 → 922 | 17 / 147.857 → 12 / 80.587 |
| Trình soạn | 587 → 887 | 567 → 579 | 1 / 1.764 → 6 / 70.881 |
| Mở quiz và bắt đầu | 124 → 111 | 112 → 170 | 1 / 312.776 → 1 / 312.776 |

- Trước click, trang chủ ở luồng Hoạt động giảm từ 42 xuống 36 resource và từ 20 xuống 14 RSC. Trước khi mở trình soạn lần đầu, hub giảm từ 51 xuống 40 resource và từ 341.692 xuống 268.011 byte. Tách bundle giúp người chỉ vào hub tải ít hơn, đồng thời chuyển chi phí tải lần đầu sang lúc mở trình soạn. Click ngay có thể khiến trình soạn mở chậm hơn.
- Warm p95 ở cả năm tuyến dưới 1 giây trong fixture. Hai build đều có 0 lỗi kết nối trong 65 lần điều hướng mỗi build. Chưa xác minh ngưỡng p95 bằng tài khoản giáo viên trên bản hotfix hosted.
- Playwright chạy lại 4 ca trên desktop và mobile với mã cuối. Link Tạo hoạt động và redirect khách đúng. Bản soạn giữ nguyên khi quay lại qua hub, khi tải lại và khi xuất bản bị từ chối, rồi được dọn sau khi lưu. Tất cả thao tác ghi dùng dữ liệu tổng hợp trong fixture.
- Lint, typecheck, 203 Vitest, kiểm 444 mục từ và production build đều đạt.

## V2.1 RC · Cổng Groq Production · 04/12/2026

- Groq Console hiển thị Free là gói hiện tại, Global ZDR bật và Inference APIs ZDR có hiệu lực. Vercel CLI chỉ kiểm tên/phạm vi biến. Production và Preview có scope riêng, Preview thường không có biến DB hoặc Groq.
- Đối chiếu chỉ đọc backend SanChoi-Staging với repo. Khớp đúng 18 migration đã có. Chỉ còn `20261204090000_ai_studio_quota.sql`. Schema private và quyền dùng schema cho `service_role` tồn tại. Bảng và RPC quota chưa tồn tại.
- **203 Vitest** trên 40 file, gồm cổng bật Production, UID, backend đúng, origin chính thức và URL ứng viên bất biến. Kiểm từ chối origin chéo, alias nhánh, QuizStudy và backend production trong Preview. Lint, typecheck, kiểm 444 mục từ và build đạt. Chưa áp migration, deploy ứng viên, gọi AI với khóa mới hay kiểm đo hosted với DB thật trong lượt này. [Kế hoạch thử và rollback](V21_ROADMAP.md#cổng-phát-hành-v21)

## V2.1 RC · Groq và tương thích phát hành · 04/12/2026

- Dashboard Groq xác nhận Free và Inference ZDR tắt. Một lần gọi thật qua adapter GPT-OSS 20B dùng đoạn đọc A1 tổng hợp. HTTP 200 trong khoảng 1,15 giây từ máy kiểm thử. Ba câu có đáp án đúng theo nguồn, lựa chọn phân biệt và văn cảnh đủ để trả lời. Header xác nhận 1.000 yêu cầu/ngày và 8.000 token/phút. Chưa bật hosted AI.
- **202 Vitest** trên 40 file. Kiểm quota migration ở PGlite, chặn cấp quyền sai UID/origin/môi trường, giữ upload có chữ ký và xác thực JSON Groq. Lint, typecheck, kiểm 444 mục từ và build Next.js có fixture đạt.
- Playwright Chromium **14/14** trên desktop và mobile. Kiểm nguồn và duyệt AI với mock, fallback khi hết quota, Cambridge Listening và timer, phát UK/US Kokoro và đường dẫn WAV cũ.
- Preview **`86b6660`**, deployment `dpl_7ZFW4QTxuPJF9az8X6qTTcfe7aky`, **READY** ở `sin1`. Phiên sạch nhận HTTP 302 sang Vercel Authentication ở trang chủ, Tạo hoạt động, AI Studio và tệp audio. Phiên Vercel đã xác thực mở được trang chủ. Tạo hoạt động và AI Studio chuyển về `/login?setup=1` với đăng nhập bị tắt vì thiếu Supabase. Hội thoại UK phát hết 5,54 giây với URL có `?v=v21-kokoro-1` và không báo lỗi media. [Preview đã kiểm](https://san-choi-1qdvxn8tn-norman22.vercel.app/)
- Chưa đo p95 điều hướng giáo viên trên hosted và chưa chạy các luồng ghi có DB QA. Hai slot Free đang có QuizStudy và SanChoi-Staging; cả hai nằm ngoài phạm vi QA của lượt này. Không áp migration từ xa.

## V2.1 E · Trải nghiệm giáo viên và RC · 04/12/2026

- Playwright Chromium **9/9 ca duy nhất** trên desktop 1920×1080, mobile 390×844 và tablet 820×1180. Kiểm bốn lối tạo bài, điều hướng bằng bàn phím, không tràn chiều ngang, AI tắt và đường tạo nhanh, mở sửa và trình chiếu từ danh sách. Bản soạn giữ qua lần chuyển trang, tải lại và xuất bản bị từ chối, rồi dọn sau khi lưu thành công. Bản trình chiếu dùng nội dung đã lưu riêng với bản soạn.
- Hồi quy Chromium desktop và mobile **24 ca đạt, 2 ca tùy chọn chẩn đoán không chạy**. Gồm AI Studio và Nhập tài liệu (mở lại Editor sau reload), trình chiếu và PDF riêng tư, lọc mẫu, điều hướng, quyền giáo viên và Auth callback. Hai ca CSV đạt khi chạy lại sau khi sửa locator theo tên truy cập của thẻ mới.
- Vitest **199/199** trên 40 file. Kiểm hợp đồng Ollama với phản hồi mock, địa chỉ loopback cố định, JSON schema, chặn chuyển hướng và cổng từ chối Gemini/Ollama trên hosted. Ollama và Qwen chưa chạy suy luận thật trong lượt này.
- Benchmark RC với kịch bản checkpoint A, 20 lượt warm mỗi tuyến và client mô phỏng độ trễ 70 ms. P95 Hoạt động **684 ms**, Công cụ **549 ms**, Màn hình lớp học **496 ms**, Sơ đồ lớp học **495 ms**. Chưa đo với Supabase và Vercel thật. [Phương pháp](V21_ROADMAP.md#a--điều-hướng)
- Lint, typecheck, kiểm 444 mục từ và production build cục bộ đạt. Các ca dùng dữ liệu tổng hợp trong fixture loopback. Chưa phát hành hoặc áp migration từ xa. [Cổng phát hành](V21_ROADMAP.md#cổng-phát-hành-v21)

## V2.1 D · AI Activity Studio · 04/12/2026

- Một yêu cầu Gemini 3.5 Flash-Lite thật từ adapter, với đoạn mẫu tự tạo về diều và sách. Nhận **2/2 câu hợp lệ** theo schema và kiểm đáp án của Studio. Khóa chỉ dùng trong tiến trình kiểm thử riêng và không lưu vào repo hay cấu hình ứng dụng.
- Playwright Chromium desktop và mobile **12/12** trên production build cục bộ, gồm sáu ca Studio mock và sáu ca hồi quy nhập tài liệu. Kiểm tạo, mở rộng, tạo lại và duyệt từng câu, mở Editor, từ chối khách, lọc chỉ dẫn nhúng, loại ghi chú riêng của giáo án và xử lý quota provider. Mock không gọi Gemini.
- PGlite áp migration cùng chuỗi migration hiện có. Kiểm `anon` và `authenticated` bị từ chối RPC, `service_role` có quyền, chặn vượt giới hạn phút, ngày và token, và tạo cửa sổ ngày mới. Không áp migration lên DB từ xa. [Thiết lập và điều khoản](V21_ROADMAP.md#d--ai-activity-studio)
- Vitest **198/198** trên 40 file. Kiểm structured output, đáp án, trùng câu, nội dung nhạy cảm, timeout, quota và tắt provider bên ngoài phiên loopback được phép. Lint, typecheck, kiểm 444 mục từ và production build cục bộ đạt.

```powershell
node scripts/randomizer-e2e.mjs --single-teacher --built ai-studio.spec.ts document-import.spec.ts --project=desktop --project=mobile
```

## V2.1 C · Nhập tài liệu · 04/12/2026

- Playwright Chromium desktop và mobile **6/6 ca duy nhất** trên production build cục bộ với giáo viên loopback. Kiểm link từ trang Tạo hoạt động, chuyển khách về đăng nhập, ghép cột CSV thủ công, sửa dòng lỗi và lưu qua Editor. Kiểm chọn sheet XLSX, bảng DOCX, PDF có lớp chữ, PDF không có lớp chữ, DOCX sai định dạng, tệp quá 4 MiB, TXT và văn bản dán.
- Vitest **193/193** trên 39 file, gồm kiểm trích đoạn đọc, đáp án theo nhãn phương án, cột tiếng Việt, phương án trùng và giới hạn dòng. Lint, typecheck, kiểm 444 mục từ, production build và `npm audit --omit=dev` đạt. Chạy bằng fixture tổng hợp, không gọi backend production.
- Kiểm npm bao gồm dev dependencies vẫn báo một advisory của `cross-spawn` 7.0.6 đã có trong lockfile trước khi thêm thư viện tài liệu.

```powershell
node scripts/randomizer-e2e.mjs --single-teacher --built document-import.spec.ts --project=desktop --project=mobile
```

## V2.1 B · Tạo lại audio tích hợp · 04/12/2026

- Playwright Chromium desktop và mobile **20/20** trên fixture cô lập. Đã kiểm phát mẫu và âm UK/US, WAV tương thích, Blending, Cambridge cả ba cấp, giới hạn hai lượt nghe, reload, timer và quyền tải transcript PDF.
- Bộ kiểm audio kiểm kê 1.984 đường dẫn, giải mã tệp, kiểm format và PCM WAV, phát hiện tín hiệu rỗng và đỉnh quá cao, đối chiếu khoảng chờ Cambridge và kiểm tính tuần hoàn của các phụ âm vô thanh trong bộ âm rời. Đã kiểm phiên âm theo ngữ cảnh và dùng nhận dạng tiếng nói offline để đối chiếu năm clip English Practice. Các kiểm tra này chưa thay nghiệm thu độ tự nhiên và phát âm tên riêng tại lớp. [Quy trình và phạm vi](V21_AUDIO_AUDIT.md)
- Lint, typecheck, kiểm 444 mục từ và production build đạt cục bộ. Khi chạy lại toàn bộ Vitest sau khi thay tệp, ca Starters phát hiện metadata WAV dời offset dữ liệu. Đã bỏ metadata khỏi cả 147 WAV, giữ nguyên PCM và kiểm lại 18/18 ca Starters, media, Practice và phiếu in.

## V2.1 B · Duyệt giọng tiếng Anh · 04/12/2026

- Playwright Chromium desktop và mobile **16/16** ca duy nhất. Lượt ẩn danh đạt 14 ca về trang so sánh, hai giọng vùng, người nói, tốc độ, 36 MP3, Phonics, bài nghe Cambridge và WAV cũ. Hai ca quyền PDF transcript chạy riêng trên fixture giáo viên loopback và đạt cả hai.
- FFmpeg giải mã đủ 36 MP3 mono 24 kHz, tổng 1.024.626 byte, không clip nào vượt 0 dBTP. Kiểm phiên âm đầu vào và khả năng phát. Giáo viên còn duyệt độ tự nhiên, phát âm và âm vị khi nghe. [Kiểm kê và bộ mẫu](V21_AUDIO_AUDIT.md)
- Lint, typecheck, Vitest 191/191 trên 38 file, kiểm 444 mục từ và production build đạt cục bộ.

## V2.1 A · Hiệu năng điều hướng · 03/12/2026

- Hai production build chạy với fixture loopback. P95 Công cụ lớp học giảm 700 → 546 ms và p95 cao nhất sau tối ưu là 698 ms. [Bảng trước/sau và phương pháp](V21_ROADMAP.md#a--điều-hướng)
- Playwright desktop và tablet có 21 ca đạt sau khi sửa locator trùng trong ca mới và chỉ chạy lại hai ca bị ảnh hưởng. Một ca roster vốn chỉ chạy trên desktop. Kiểm lại định tuyến khách, phạm vi roster, fullscreen, xúc xắc, sơ đồ chỗ ngồi, trình chiếu và PDF.
- Lint, typecheck, Vitest 191/191 trên 38 file, kiểm 444 mục từ và production build đạt cục bộ.

## V2.0 Personal Edition · 03/12/2026

| Phạm vi | Kết quả |
|---|---|
| Preview Singapore `a05427a` | **45 đạt** trên Chromium desktop, cộng **4 đạt** trên mobile/tablet cho chạm kéo Rank Order và đổi theme. 34/34 mẫu đi qua tương tác và kết quả theo luật demo. Các ca bổ sung kiểm đổi theme qua hoạt động, quay thưởng, fullscreen, tạm dừng và hồi quy HUD. Branch alias đã trỏ đúng deployment. |
| Race và máy chiếu | **12/12** Playwright trên Chromium desktop, mobile và tablet cục bộ. Hai game cùng đạt kiểm 20 ID/làn qua countdown, đua, kết thúc và replay. Ảnh fullscreen 1366×768, 1920×1080 cho thấy đủ làn. Browser dùng dữ liệu tổng hợp và mô phỏng kích thước. |
| Công cụ lớp học | **23/23** ca trên Chromium desktop qua bộ fixture cô lập của 15 công cụ và trình chiếu giáo án. Một số ca Race nằm trong cả bộ này và lượt kiểm đa thiết bị, giữ riêng hai kết quả. |
| Hoạt động riêng và PDF | Fixture giáo viên mở Trình chiếu từ hoạt động Airplane, chơi bằng Enter và thoát trở lại. Playwright dùng nút xem trước PDF và tải đáp án, xác minh cả hai phản hồi là PDF với `private, no-store`. Vitest tạo phiếu và đáp án cho 34 mẫu. Đã render và xem trang A4 Airplane. |
| Auth Recovery | Admin API staging tạo link recovery thử cho một tài khoản QA tổng hợp. `verifyOtp` tạo phiên đúng UID và hồ sơ `teacher`, sau đó phiên thử được thu hồi. Mật khẩu và quyền sở hữu giữ nguyên. Còn kiểm giao thư SMTP, quy trình qua UI cho tài khoản cá nhân và restore Auth vào một đích Supabase độc lập. |
| Security Advisor | Staging báo **8 INFO** cho các bảng nội bộ bật RLS và chủ đích đóng truy cập trực tiếp, **1 WARN** cho Leaked Password Protection đang tắt và **0 ERROR**. Tính năng kiểm mật khẩu từng lộ của Supabase yêu cầu từ gói Pro. Cần chốt cách xử lý dưới ngân sách $0 trước Official. [Supabase Password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) |
| Cổng mã nguồn | Typecheck, lint, **191/191 Vitest**, kiểm 444 mục từ, production build. Build và các luồng có tài khoản fixture chạy từ bản sao cô lập. |

Các luồng hosted cần phiên giáo viên cá nhân giữ bằng chứng từ các checkpoint trước khi đổi account. Lượt này mới có bằng chứng live Preview cho demo công khai và hồi quy màn game. Số liệu tải 100 học sinh bên dưới là kết quả lịch sử, mục tiêu Personal Edition là 20 học sinh và chủ yếu trình chiếu từ máy giáo viên. [Phạm vi nghiệm thu](RELEASE_CHECKLIST.md)

## V2.0 Staging Final Acceptance · 03/12/2026

Ứng viên `6cf7858` trên nhánh `feat/v191-final-release` được triển khai ở `sin1`. Alias nhánh trỏ đến `dpl_HmCyNuBpgcjsgDM5gtZaUQxcBkWQ`. Cookie phiên của giáo viên QA mang ref SanChoi-Staging. Production vẫn trỏ vào deployment đã ghi nhận trước đợt này. [Preview nhánh](https://san-choi-git-feat-v191-final-release-norman22.vercel.app) · [Immutable Preview](https://san-choi-k73zkjzru-norman22.vercel.app)

| Cổng | Bằng chứng |
|---|---|
| Quality gates | Lint, typecheck, Vitest **189/189** trên 38 file, kiểm từ vựng **444** mục và production build sạch trên workspace cô lập. |
| E2E | Đối chiếu từng cặp test ID, browser profile và chế độ ứng dụng. Giữ 8 ca đã có bằng chứng đạt trước checkpoint và chỉ chạy lại 26 ca còn mở cùng hồi quy trực tiếp của Live/Poll. Các bài hai giáo viên chạy app production loopback từ cùng nguồn ứng viên với SanChoi-Staging thật. Preview giữ Single Teacher. |
| Lỗi ứng dụng và fixture | Live giữ yêu cầu làm mới khi có broadcast trong lúc đọc lần trước. Duyệt từ vựng xác minh nhãn IPA UK, đợi form sửa và xác nhận đã lưu trước khi lọc lại. Media tạo lỗi ảnh thật, đối chiếu cùng phiên ở hai tab, chờ server xác nhận hết hạn rồi thử yêu cầu cấp lại. Các lỗi trước hydration của mã cá nhân, biệt danh và QR đã có bằng chứng riêng từ checkpoint cũ. Những timeout chỉ hết sau khi chạy lại được ghi đạt theo test ID, nguyên nhân riêng vẫn chưa xác định. |
| Trình duyệt | Dictation trên WebKit Windows dừng ở kiểm tra phát audio thật. Probe độc lập cũng trả media error 4 với WAV và MP3 HTTP 200 ở hai tốc độ. Chromium phát cả hai nguồn, gồm tốc độ 0,75. Kiểm tra trên Safari/iPhone thật vẫn mở. [Playwright browsers](https://playwright.dev/docs/browsers#webkit) |
| Bảo mật | Bằng chứng Advisor, RLS và 18 migration của các đợt trước được giữ. Không áp migration mới. Phiên sạch trên cả hai URL staging nhận HTTP 302 sang Vercel. Đăng nhập QA đi qua đúng backend staging khi được Vercel cho truy cập. |
| Phục hồi DB | Restore archive ứng dụng vào PostgreSQL 17 cô lập, tái kiểm **23 bảng**, **21 bảng public bật RLS**, 4 profile QA, 168 lượt nộp lịch sử và mẫu điểm **0/1**. Chủ sở hữu đọc 1 hàng, người khác đọc 0. ACL RPC limiter chặn anon. Các schema Auth/Storage/Realtime trong PostgreSQL cô lập là bộ khung để khôi phục phụ thuộc. |
| Phục hồi Storage | Đã tải lại **22/22 object** từ bản sao checksum lên prefix phục hồi riêng trên bucket private staging. QA chủ sở hữu ký được, QA thứ hai và anon bị từ chối. Tất cả lượt tải lại khớp SHA-256. Đã dọn riêng các object vừa phục hồi. Auth người dùng và các phiên do Supabase quản lý chưa được phục hồi trên đích độc lập. |
| Tải và Realtime | Kết quả HTTP đồng thời, đối chiếu invocation và kết quả 30 Live / 50 Poll được ghi theo từng deployment. [Báo cáo hiệu năng](PERFORMANCE_REPORT.md) |

### Đối chiếu 34 lỗi theo ID

Hai nhóm gồm 25 ID của Preview và 9 ID hai QA. Cùng một spec có thể xuất hiện ở hai chế độ hoặc hai browser vì mỗi tổ hợp có bằng chứng riêng. Lượt chạy lại thay thế trạng thái trước của đúng tổ hợp.

**33/34 ca đã đóng.** Trong 8 ca hai QA chạy trên nguồn ứng viên cuối, cả 8 đạt. Trên Preview cùng SHA, 7 ca đạt và Dictation WebKit còn mở. Các profile ngoài phạm vi của từng spec giữ nguyên điều kiện chạy. Không cộng lại lượt retry. Đọc `safari` là profile WebKit trên Windows.

| Nhóm / profile | Test ID ban đầu | Ca kiểm thử | Kết quả mới nhất | Git của lượt có bằng chứng |
|---|---|---|---|---|
| Preview / desktop | `b1a96bc253cc4ddbd5a5-0ab3b87e67166cc35d15` | airplane creates a timed option and stores the server graded result on QuizStudy | Đạt | `0188952` |
| Preview / desktop | `6ca94379301bc9b3c96c-022e2245e6e732ecc174` | a Speaking and Writing sample presents while draft and assigns only when ready | Đạt | `156b1a6` |
| Preview / safari | `0b3a634363bdecc5556b-c1806fbf0dac7ecc03d1` | Grammar saves a valid alternative and only reveals a wrong answer with opted-in review | Đạt | `156b1a6` |
| Preview / desktop | `960d9535a262b961d291-386ff5cbe20f204d6ea6` | quiz options and both pronunciations survive assignment snapshot with opt-in review | Đạt | `6cf7858` |
| Preview / desktop | `2bb27085c6cf44f3ef86-487696f808a0ed97302d` | dictation audio practice saves a server result on QuizStudy | Đạt | `6cf7858` |
| Preview / safari | `2bb27085c6cf44f3ef86-487696f808a0ed97302d` | dictation audio practice saves a server result on QuizStudy | Mở | `6cf7858` |
| Preview / desktop | `2bb27085c6cf44f3ef86-6ac97d9afb95506c4e51` | blending audio practice saves a server result on QuizStudy | Đạt | `156b1a6` |
| Preview / desktop | `2bb27085c6cf44f3ef86-22ea5d4c00f7a69929a7` | segmenting audio practice saves a server result on QuizStudy | Đạt | `156b1a6` |
| Preview / desktop | `2bb27085c6cf44f3ef86-cb5adcf147f02319b778` | rhymes audio practice saves a server result on QuizStudy | Đạt | `156b1a6` |
| Preview / desktop | `2bb27085c6cf44f3ef86-da71e9d754e5b3fb86dd` | word-families audio practice saves a server result on QuizStudy | Đạt | `156b1a6` |
| Preview / desktop | `f155a0a11cd0543ddcc7-3c4869448c5b5f863ced` | rank-order uses real teacher editor and persists the student's result | Đạt | `6cf7858` |
| Preview / desktop | `f155a0a11cd0543ddcc7-85a07195dd81b1d7ccd1` | image-quiz uses real teacher editor and persists the student's result | Đạt | `6cf7858` |
| Preview / desktop | `f155a0a11cd0543ddcc7-6f87009ece14171d8ea9` | maths-generator uses real teacher editor and persists the student's result | Đạt | `6cf7858` |
| Preview / desktop | `d1d2cfb5ccf975b0cb91-be1a810e4fe31545af40` | assignment retries a lost submission without duplicating or changing the wrong score | Đạt | `0188952` |
| Preview / desktop | `750c966d87dab3adc23e-6983d8ecebd135854f99` | teacher imports and uploads vocabulary, then the student receives the saved snapshot | Đạt | `156b1a6` |
| Preview / desktop | `a7fcff73de36ecc9174a-e12bd5627f8d692ff4a4` | Kids reuses a lesson in two templates and saves a real assignment score | Đạt | `156b1a6` |
| Preview / desktop | `a7fcff73de36ecc9174a-f309a49c5c3944381945` | Pre A1 Starters reuses a lesson in two templates and saves a real assignment score | Đạt | `156b1a6` |
| Preview / desktop | `a7fcff73de36ecc9174a-ccf76fbfb2c5f5157ada` | A2 Flyers reuses a lesson in two templates and saves a real assignment score | Đạt | `156b1a6` |
| Preview / desktop | `a7fcff73de36ecc9174a-3e762b81888c33234e5c` | teacher imports CSV/XLSX, edits media, updates a selection and exports the real vocabulary bank | Đạt | `156b1a6` |
| Preview / desktop | `0a409e3475620fb9f133-a62d2a551f5dbd21e87f` | matching-pairs publishes, previews, assigns and persists its score | Đạt | `0188952` |
| Preview / desktop | `0a409e3475620fb9f133-39b1ba59fb1408852a0c` | spell-word publishes, previews, assigns and persists its score | Đạt | `0188952` |
| Preview / desktop | `0a409e3475620fb9f133-5046886c080af9e1bb40` | wordsearch publishes, previews, assigns and persists its score | Đạt | `0188952` |
| Preview / desktop | `0a409e3475620fb9f133-cfb7fa0083494b3ceacf` | hangman publishes, previews, assigns and persists its score | Đạt | `0188952` |
| Preview / desktop | `0a409e3475620fb9f133-c4ea79ccc34bcf4d60f7` | crossword publishes, previews, assigns and persists its score | Đạt | `0188952` |
| Preview / desktop | `0a409e3475620fb9f133-2594fa6b4550697d1d09` | word-magnets publishes, previews, assigns and persists its score | Đạt | `0188952` |
| 2 QA / desktop | `6ca94379301bc9b3c96c-1bd1a15a11d60d52eb27` | Writing on QuizStudy preserves the rubric, responses and session access | Đạt | `6cf7858` |
| 2 QA / safari | `6ca94379301bc9b3c96c-1bd1a15a11d60d52eb27` | Writing on QuizStudy preserves the rubric, responses and session access | Đạt | `6cf7858` |
| 2 QA / desktop | `6ca94379301bc9b3c96c-8d6475b4a1b967ea2ae3` | objective Writing scores the accepted variant, a wrong answer and a blank | Đạt | `156b1a6` |
| 2 QA / desktop | `6ca94379301bc9b3c96c-54d4318bff192a62dcdb` | vocabulary review stays private and editing an approved word invalidates it | Đạt | `6cf7858` |
| 2 QA / desktop | `6ca94379301bc9b3c96c-022e2245e6e732ecc174` | a Speaking and Writing sample presents while draft and assigns only when ready | Đạt | `156b1a6` |
| 2 QA / desktop | `978e08c1a004c27d7e2e-acb7cd443b9e6a39cede` | QuizStudy classroom roster, personal attempts, rubric and private reports | Đạt | `6cf7858` |
| 2 QA / safari | `0b3a634363bdecc5556b-9aabbcb8487bcc144880` | lesson plan saves, reorders, presents and grades a Reading snapshot | Đạt | `6cf7858` |
| 2 QA / desktop | `8adcb44f6d71825c9f37-7615e9ae3aadeb3681b9` | QuizStudy class-only student pace keeps team play separate from academic results | Đạt | `6cf7858` |
| 2 QA / desktop | `1c42086bd650f90bc7b5-b86864304342b36216e5` | teacher saves Quiz, assigns an immutable copy and reads an anonymous submission | Đạt | `156b1a6` |

Grammar WebKit giữ cùng file và tiêu đề. Báo cáo lượt chạy lại phát sinh ID `0b3a634363bdecc5556b-d1ae0821b38410e41d1a`, được đối chiếu với ID ban đầu trong bảng.

**No-Go V2.0 Official.** Còn tải đồng thời trên ngưỡng, phát audio trên Safari thật, phục hồi Auth độc lập và biên bản thiết bị, học liệu của chủ dự án. Công bố Poll đã được đo lại trong 297 ms khi tách trình duyệt giáo viên sang tiến trình riêng. [Checklist](RELEASE_CHECKLIST.md)

## V2.0 Staging tiếp tục · 02/12/2026

| Cổng | Kết quả |
|---|---|
| Preview và Auth | Preview `d3e0ef8` Ready ở `iad1`, sau đó `af8e68f` Ready ở `sin1`. Đã tạo hai tài khoản QA riêng và xác minh quyền teacher trong SanChoi-Staging. Single Teacher trên Preview cho phép tài khoản chính, từ chối tài khoản QA thứ hai. Phiên đăng nhập ứng dụng trên Vercel có cookie mang ref staging. Dry run CLI xác nhận 18 migration đã đồng bộ. [Preview nhánh](https://san-choi-git-feat-v191-final-release-norman22.vercel.app) |
| Phân quyền qua app hai giáo viên | Cả hai QA đăng nhập qua loopback Development với cookie đúng ref staging. Chủ sở hữu mở chi tiết bài giao QA qua HTTP 200. QA thứ hai nhận HTTP 404 và không thấy nội dung bài giao. |
| Hosted E2E với hai QA | Bản production chạy trên loopback, dùng backend SanChoi-Staging thật: **16 đạt, 9 lỗi, 17 bỏ qua** theo profile hoặc điều kiện fixture. Đạt cả ba thành phần Flyers và cả ba Movers, Live Teacher-paced/reconnect/ranking, embed công khai, Grammar và xuất PDF/QR/XLSX. Một số ca Classroom, Writing, duyệt từ vựng, Lesson WebKit và Live Student-paced vẫn lỗi. [Kết quả Playwright](../output/staging/e2e-two-teacher-build.json) |
| Hosted E2E trên Preview Singapore | Ma trận 130 lượt trên Chromium và WebKit ở `af8e68f` có **39 đạt, 25 lỗi, 66 bỏ qua** theo profile hoặc yêu cầu fixture. Đạt ba bài thi thử Starters, 6/7 ca arcade, 4/7 ca puzzle, 2/8 ca word game và 13 ca luyện nghe/ngữ âm. Một số ca timeout ở tải trang hoặc chuyển trạng thái sau thao tác. Báo cáo chi tiết giữ riêng từng ca, không tính lần đo tải API như một ca Playwright đã đạt. [Kết quả Playwright](../output/staging/e2e-preview-singapore.json) |
| Tải HTTP/NAT ở `iad1` | Một máy khách, 12 worker Chromium, 100 danh tính tổng hợp. Sau khi đồng bộ thao tác điền mã với hydration, **100/100 mở, nộp và retry**, 100 bản ghi riêng, 50 điểm 0 và 50 điểm 1, 0 HTTP 429. p50/p95/p99 lần lượt là **1.190/1.773/1.931 ms** lúc mở, **1.564/2.494/3.110 ms** khi nộp và **1.437/2.103/2.397 ms** khi retry. Thời lượng 57 giây, 1,76 lượt hoàn tất/giây, RSS tiến trình đo 238 MiB. p95 chưa đạt ngưỡng 1 giây. |
| Tải HTTP/NAT ở `sin1` | **100/100 mở, nộp và retry**, đúng 100 bản ghi, giữ 50 điểm 0 và 50 điểm 1, 0 HTTP 429 và 0 lỗi ngoài dự kiến. p50/p95/p99 là **470/865/2.432 ms** lúc mở, **758/3.879/6.412 ms** khi nộp đầu (đo cả request dùng để mô phỏng mất phản hồi) và **322/871/3.731 ms** khi retry. Thời lượng 48 giây, 2,07 lượt hoàn tất/giây, RSS tiến trình đo 250 MiB. **Chưa đạt cổng p95 dưới 1 giây cho lượt nộp đầu.** |
| Nộp bình thường trên `0188952` · 03/12 | Lần đo riêng trên alias Preview Singapore, 12 worker Chromium từ cùng đường ra mạng. **100/100 nộp thành công**, 100 bản ghi duy nhất, 50 điểm 0 và 50 điểm 1, 0 HTTP 429. p50/p95/p99 lúc mở là **312/448/535 ms**. Của lượt nộp, từ lúc request bắt đầu đến byte phản hồi đầu tiên, là **259/372/396 ms**. Hoàn tất trong 15 giây, 6,47 lượt/giây và RSS 248 MiB. Lần đo này đạt ngưỡng 1 giây. Kịch bản mất phản hồi ở hàng trên dùng phép đo qua lớp chặn request của Playwright và được giữ riêng. |
| Tải Live và Poll qua Preview | Live **30/30** tham gia và lưu câu trả lời, đúng 15 câu. Poll **50/50** tham gia và lưu phiếu, 25 phiếu cho mỗi lựa chọn. Mỗi người có một bản ghi và không có HTTP 429. p95 tham gia/gửi là **993/1.750 ms** cho Live và **1.663/1.651 ms** cho Poll. Một trình khách mỗi phòng nhận lại trạng thái UI trong **785/1.317 ms** sau khi bật mạng. Đã xác minh cả hai nhóm kết nối WebSocket trực tiếp đến SanChoi-Staging. Bộ đếm frame ở lần đo đầu chưa nhận dạng khung Phoenix v2. |
| Broadcast và công cụ lớp | Sau khi sửa bộ đếm khung Phoenix v2, lần chạy lại xác nhận **30/30 Live** và **50/50 Poll** nhận broadcast thật từ WebSocket staging. Cả hai nhóm lưu đúng 30 câu trả lời và 50 phiếu riêng, 0 HTTP 429. Trình khách thử ngắt mạng ở mỗi nhóm nhận lại trạng thái sau **781/785 ms**. Randomizer trên Preview chia **200 người thành 8 đội × 25**, đủ 200 ID riêng, từ bấm chia đến hiển thị đủ danh sách mất 82 ms trong lần đo. |
| Khôi phục DB | Dump `pg_dump` của schema ứng dụng `public` và `private` từ staging được phục hồi vào PGlite cô lập. Đối chiếu **23 bảng**, **21 bảng công khai bật RLS**, 4 hồ sơ tổng hợp và 168 lượt nộp đã hoàn tất trong snapshot. Giữ snapshot bài giao, điểm `0/1` và ACL của limiter. Chủ sở hữu đọc được lượt nộp fixture, tài khoản khác không đọc được. Auth và Storage do Supabase quản lý được kiểm qua các cổng riêng. |
| Storage | Giáo viên sở hữu tải và ký URL được, khách và QA thứ hai bị từ chối; signed URL trả HTTP 400 khi hết hạn. Đã sao lưu và phục hồi tách biệt **22 object, 544.968 byte**, đối chiếu SHA-256 từng object. Bucket ghi âm có 0 object tại lần đo. |
| Báo cáo trên Preview | Tệp CSV và XLSX của bài kiểm tải đều có đủ 100 kết quả. CSV giữ 50 điểm 0 và 50 điểm 1. Excel có đủ ba sheet. Đã render hai PDF A4 và đối chiếu dấu tiếng Việt, IPA, câu hỏi và phần đáp án riêng. [Phiếu học sinh](../output/staging/preview-export-smoke/worksheet.pdf) · [Đáp án QA](../output/staging/preview-export-smoke/answer-key.pdf) |
| Trạng thái trước hydration | Đã tái hiện lần bấm QR bị bỏ qua và thao tác điền mã trước khi trình chơi sẵn sàng. Trên Preview `0188952`, giữ lại request tải JavaScript để xác minh nút QR, ô mã cá nhân và ô biệt danh đều bị vô hiệu trước hydration rồi tự bật. Sau khi tải xong, QR mở ngay ở lần bấm đầu và giải mã đúng origin của ứng viên. [Kết quả Playwright](../output/staging/v20-hydration.json) |
| Rollback Preview | Chuyển alias nhánh từ `af8e68f` về `d3e0ef8`, rồi trả lại `af8e68f`. Cả hai lần xác minh đúng deployment và trang đăng nhập được bảo vệ trả HTTP 200. |
| Playwright và cổng nguồn | Ca hai khách bỏ phiếu, nhận broadcast và khôi phục sau offline qua đủ năm profile khi gộp hai lần kiểm trên Singapore. Desktop và tablet qua khi kiểm lại sau chỉnh thời gian chờ QR và xác nhận phiếu. Lint, typecheck, Vitest **189/189** và kiểm học liệu đã qua lượt hồi quy. |
| Kiểm thử trên ứng viên `0188952` | Kiểm thử hydration có 3/3 điều khiển đạt. Lượt chạy Poll tại URL bất biến của ứng viên dừng ở trạng thái đồng bộ định kỳ. Ca nộp lại đã xác nhận điểm giữ nguyên và một bản ghi, sau đó thất bại ở bước đóng bài. Hai ca này vẫn được ghi là lỗi E2E. [Kết quả Playwright](../output/staging/e2e-hydration-preview.json) |
| Chạy lại game trên ứng viên | Hangman, Crossword, True/False và Word Magnets đạt 4/4. Matching Pairs, Spell the Word và Wordsearch đạt 3/3 ở lượt tiếp theo. Type the Answer đã đạt ở ma trận Preview, nâng độ phủ gộp lên **8/8 word game**. Airplane vẫn lỗi ở bước chờ canvas trong lượt chạy này. [Nhóm 4 ca](../output/staging/e2e-word-final.json) · [Nhóm còn lại](../output/staging/e2e-games-candidate-retest.json) |
| Kiểm lại trên alias nhánh · 03/12 | **2/2 đạt** cho Airplane và Live Poll. Airplane nâng độ phủ gộp lên **7/7 arcade game**. Live Poll nhận broadcast, công bố đủ phiếu và phục hồi sau offline trên alias đang phục vụ ứng viên. [Kết quả Playwright](../output/staging/e2e-staging-final-followup.json) |
| Nộp lại và đóng bài · 03/12 | **1/1 đạt** trên alias nhánh sau khi đồng bộ với trạng thái tải trang. Lần nộp đầu ghi một lượt điểm `0/1`, phản hồi bị ngắt. Nộp lại giữ đúng điểm và một bản ghi. Giáo viên đóng bài thành công. [Kết quả Playwright](../output/staging/e2e-retry-release.json) |

**No-Go V2.0 Official.** Lượt nộp bình thường đạt p95 dưới 1 giây. Lượt đo mô phỏng mất phản hồi có p95 cao hơn ngưỡng, ma trận E2E còn ca thất bại và nghiệm thu thiết bị thật đang chờ. [Checklist](RELEASE_CHECKLIST.md)

## V2.0 Staging · 30/11/2026

| Cổng | Bằng chứng |
|---|---|
| Môi trường | Supabase Free báo giá $0/tháng và tạo `SanChoi-Staging` tại Singapore, ref `wyxdlrozijpftsfhcifo`, trạng thái `ACTIVE_HEALTHY`. Trước khi áp, lịch sử trống, không có bảng ứng dụng và đã có các phụ thuộc Auth, Storage và Realtime. |
| Migration và quyền | Áp đủ **18/18** theo thứ tự. MCP sinh timestamp lúc áp. Sau mỗi file, đối chiếu đúng tên và đồng bộ timestamp của bản ghi đó với Git trước khi áp file kế tiếp. Sau cùng, lịch sử khớp 18 file. Có **21/21 bảng `public` bật RLS**, 17 policy và 55 index. Sáu RPC kiểm tra cho phiên bài giao, limiter, Live và Poll chỉ cấp `EXECUTE` cho `service_role` trong ba vai trò API. REST dùng trình khách chưa đăng nhập bị từ chối đọc `activities` và `attempts` với HTTP 401 / `42501`, khớp quyền đã cấp. |
| Storage | `teaching-media` và `practice-voice` đều riêng tư. Chưa kiểm tải object, cấp signed URL hoặc hết hạn. |
| Security Advisor | 8 finding mức INFO cùng loại `rls_enabled_no_policy`, gồm các bảng nội bộ để đóng truy cập trực tiếp và dùng phía server. Không có WARN/ERROR trong lần đo sau migration. Kiểm tra quyền app và cấu hình Auth còn mở. [Supabase linter](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy) |
| Performance Advisor | INFO cho 10 khóa ngoại thiếu index bao phủ và 19 index chưa được dùng trên staging mới. Health Advisor không có finding. Chờ số đo tải ứng dụng trước khi quyết định chỉnh index. [Khóa ngoại](https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys) · [Index chưa dùng](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index) |
| SQL chức năng trên Supabase thật | Trong giao dịch tổng hợp, 100/100 mã hợp lệ đi qua limiter, mở bài, nộp và retry giữ điểm ban đầu. 8/20 lượt lặp cùng mã đi qua limiter. Có đúng 100 lượt đã nộp trong giao dịch. Sau rollback kiểm tra còn 0 tài khoản, lớp, lượt làm và object. Đây là kiểm tra SQL tuần tự trên stage. |
| Realtime tầng vận chuyển | Topic tổng hợp qua `realtime.send`. Nhóm 30 kết nối có một lần timeout ban đầu, sau đó đủ 30/30 nhận đúng một broadcast. Nhóm 50 có 50/50 kết nối ngay, p50/p95/p99 **619/1.221/1.273 ms**. Sau khi đóng và mở lại socket từ trình kiểm thử, 50/50 đăng ký lại trong 5 giây, p50/p95/p99 **811/2.244/2.798 ms**. Cả 50 nhận đúng một broadcast sau kết nối lại. Chưa đo độ trễ gửi–nhận đồng hồ khác máy, hay chạy Live/Poll qua UI Preview. |
| Auth | Dashboard xác nhận đã tắt signup, Site URL và callback riêng theo nhánh Preview. Auth Settings API trả HTTP 200, `disable_signup=true`, Google tắt. Chưa tạo và nghiệm thu hai tài khoản QA. |
| Vercel và GitHub | Đã xác thực CLI và xác minh gói Hobby, repo và nhánh production `master`. Vercel yêu cầu có nhánh từ xa trước khi cho lưu override. Đã push RC2 với guard ngăn deploy chỉ cho nhánh này và xác minh tám override Preview theo nhánh đã lưu, gồm publishable key staging. Còn thiếu secret key staging và ID giáo viên QA. |
| Diễn tập phục hồi dữ liệu | Xuất từ SanChoi-Staging một fixture gồm hai định danh tổng hợp không có email hoặc mật khẩu, một hoạt động, một bài giao đã đóng và một lượt nộp, cùng lịch sử migration và metadata bucket. Khôi phục sang PGlite tách biệt với 18 migration từ Git. Snapshot, điểm `0/1`, ID và metadata hai bucket khớp. Chủ sở hữu đọc được một lượt nộp, người thứ hai đọc được 0. Bản xuất JSON chỉ chứa fixture, lưu tại `output/staging/v20-recovery-fixture.json` ngoài Git. |
| Cổng còn mở | Tài khoản QA, Preview cô lập, hosted Playwright, tải HTTP/NAT, Live/Poll qua app, backup DB đầy đủ và object Storage, restore đầy đủ và rollback Preview, thiết bị thật. |

## V1.9.1 RC2

### Ổn định Playwright

Đọc ba trace từ lượt V1.9. Flyers Listening dừng ở request WAV 3.319.790 byte chưa hoàn tất. Clip phát hiện tại dùng MP3 452.023 byte, vẫn giữ WAV, nội dung snapshot và khóa đếm lượt nghe cũ. Dashboard đợi đúng URL trước khi đếm liên kết Part; trace cũ cho thấy request điều hướng mất 4,9 giây. Movers Speaking kiểm tra nộp bằng Enter sau chuỗi thao tác bàn phím; trace cũ dừng ở bước WebKit đợi vị trí nút ổn định. Không tăng timeout. Ba ca chạy 5 lần trên từng profile Chromium desktop, WebKit desktop và iPhone mô phỏng. **45 đạt, 0 lỗi, 0 bỏ qua.** [Log](../output/playwright/v191-stability.log)

Trong 375 lượt bỏ qua của V1.9, 15 do profile thiết bị không áp dụng (12 giới hạn theo profile và 3 giới hạn CDP). 360 lượt còn lại thuộc nhóm spec cần tài khoản/backend; trong nhóm này, chỉ chạy tổ hợp thiết bị mà điều kiện trong spec cho phép. Cổng staging bắt buộc gồm teacher/session security, media và từ vựng, 34 mẫu giao/nộp, Cambridge các cấp, chấm thủ công, Lesson Builder, Classroom, xuất báo cáo và Live Classroom. Bổ sung Live Poll qua socket thật vì ca Poll cũ dùng fixture HTTP. Ca ghi âm chỉ áp dụng cho phiên tổng hợp có phê duyệt riêng và vẫn bỏ qua cho đợt này. [Kế hoạch staging](V2_DEPLOYMENT_PLAN.md)

### Mạng trường

Migration thứ 18 qua cả cài mới và nâng cấp có snapshot cũ trong PGlite. Chỉ `service_role` được gọi RPC mới. Kịch bản tải cùng NAT đạt 100/100, giới hạn mã lặp, phiên giả, bỏ phiếu và điểm trùng có kiểm tra. Poll và Lesson Builder qua 7 ca Playwright cục bộ, 2 ca bỏ theo profile. [Số đo tải](PERFORMANCE_REPORT.md) · [Log Poll và giáo án](../output/playwright/v191-classroom.log)

### PDF A4

Phiếu Flyers Bộ 2 có 44 câu, tranh kể chuyện, IPA, hướng dẫn tiếng Việt và một QR mẫu, giảm từ 7 xuống 6 trang. Đáp án giảm từ 6 xuống 5 trang. Fixture 32 câu giảm từ 5 xuống 4 trang cho bản học sinh và vẫn tách chuỗi đáp án kiểm thử. Transcript dài được chia thành 2 trang theo ranh giới từ. Đã render bằng Poppler, xem ảnh các trang, trích văn bản để xác nhận số câu, glyph, quyền tách đáp án/transcript và giải mã QR từ raster trang A4. QR kiểm thử trỏ đến miền `example.test`. [Bản in và ảnh](../output/pdf/v191/)

### Bảo mật

Đối chiếu quyền EXECUTE bằng PGlite, kiểm tra Poll cho chủ sở hữu hợp lệ và từ chối giáo viên ngoài allowlist. Hồi quy Playwright Poll và Lesson Builder đạt 5 ca, bỏ qua 1 theo profile. Đọc Security Advisor và metadata quyền EXECUTE trên QuizStudy. Sau cập nhật TypeScript ESLint, `npm audit` và `npm audit --omit=dev` đều báo 0. [Bảo mật và quy trình dữ liệu](RELEASE_SECURITY.md) · [Log](../output/playwright/v191-privacy.log)

### Cổng cuối RC2

| Cổng | Kết quả |
|---|---|
| Lint, typecheck, học liệu, build | Đạt. Production build 71 trang, tích hợp Supabase từ xa và ghi âm tắt trong bản kiểm cục bộ. [Log build](../output/playwright/v191-build-final.log) |
| Vitest | **189 đạt trên 38 file**. Kiểm thử mới xác minh cookie Poll giả bị từ chối trước khi dùng bucket theo phiên. [Log](../output/playwright/v191-final-vitest.log) |
| Playwright hồi quy chọn lọc | **44 đạt, 6 bỏ qua theo profile** sau đối chiếu. Lượt đầu có một ca đo INP không nhận được mẫu. Đã chờ ứng viên LCP và dùng thao tác thật có thời lượng đủ để Chromium ghi Event Timing. Ba profile Chromium lặp 4 lần, **12/12 đạt**. Poll và giáo án sau sửa phiên cuối **11 đạt, 4 bỏ qua theo profile**, trên 5 profile. [Hồi quy](../output/playwright/v191-final.log) · [Chẩn đoán](../output/playwright/v191-diagnostics-stable.log) · [Poll và giáo án](../output/playwright/v191-poll-final.log) |
| Backup/restore cục bộ | Snapshot nén PGlite tổng hợp phục hồi vào DB nhúng khác. Snapshot bài giao, điểm 0, RPC cũ và quyền từ chối `anon` được xác nhận sau restore. Đây là kiểm thử cục bộ. |
| Staging | Chủ dự án đã phê duyệt sau khi nghiệm thu commit `b63504f`. Theo dõi kết quả ở mục V2.0 Staging phía trên. [Kế hoạch](V2_DEPLOYMENT_PLAN.md) |

## V1.9 Release Candidate · 30/11/2026

| Phạm vi | Kết quả đã xác minh |
|---|---|
| Vitest và PGlite | 186 bài đạt trên 38 file. Kiểm tra 17 migration fresh/upgrade, giữ snapshot/dữ liệu ẩn danh cũ, role/RLS/RPC, điểm đúng/sai, chống nộp trùng, CSV/XLSX, QR và tài liệu PDF. |
| Playwright, ma trận ban đầu | 1.045 ca theo profile, **648 đạt, 385 bỏ qua, 12 thất bại**. Chromium desktop/mobile/tablet, WebKit desktop/iPhone mô phỏng. Các lượt chạy sau rà lại ca lỗi và toàn bộ nhóm vừa chỉnh. [Log](../output/playwright/v19-browser.log) · [JSON](../output/playwright/v19-browser-summary.json) |
| Playwright, chạy lại sau sửa | **61 đạt, 4 bỏ qua theo profile, 0 thất bại** trong nhóm Randomizer/Scoreboard/Seating và giao diện trên cả năm profile. Chín ca danh sách tham gia trước đó qua sau khi sửa hydration và dùng thao tác chạm ở test iPhone. Hai ca Flyers desktop và một ca Movers WebKit bị timeout lần đầu và đạt khi chạy riêng. [Nhóm sửa](../output/playwright/v19-focused.log) · [Flyers](../output/playwright/v19-initial-rerun.log) · [Movers](../output/playwright/v19-movers-rerun.log) |
| Playwright, kết quả gộp | **670 đạt, 375 bỏ qua, 0 lỗi còn mở** trên 1.045 tổ hợp ban đầu sau khi đối chiếu các lượt chạy. Có 3 ca không ổn định lần đầu. Cấu hình Single Teacher và chưa nối Supabase bổ sung 10 ca đạt. 375 ca còn bỏ qua gồm 360 phụ thuộc Auth/backend hoặc fixture hosted, và 15 theo điều kiện profile. [Single Teacher](../output/playwright/v19-single-teacher.log) · [Chưa cấu hình](../output/playwright/v19-unconfigured.log) |
| PDF và mẫu in | Tạo PDF A4 với 32 câu tổng hợp. Bản học sinh 5 trang, đáp án 3 trang. Render bằng Poppler, kiểm tra dấu Việt, hai chuỗi IPA, vị trí câu đầu/cuối và việc tách đáp án. [Bản PDF và ảnh](../output/pdf/v19/) |
| Nội dung | `npm run vocabulary:check` đạt 444 mục, 1.784 MP3 từ/ví dụ/hội thoại. Kiểm đủ 13 Phonics, 10 English Activities, 88 Parts và 18 Mock Tests. [Checklist giáo viên](TEACHER_CONTENT_REVIEW.md) |
| Tải và kết nối cục bộ | PGlite đạt 100 lượt mở với bucket riêng, 100 nộp, 100 retry, 30 Live, 50 Poll và chia đội 200 người. Chromium/WebKit iPhone đạt Poll offline, reconnect và reload qua HTTP fallback. [Báo cáo](PERFORMANCE_REPORT.md) |
| Audit gói | Runtime 0, cả cây có 7 moderate ở dev. [Bảo mật](RELEASE_SECURITY.md) |
| Cổng mã nguồn | `npm run lint`, `npm run typecheck`, `npm test`, `npm run vocabulary:check` và `npm run build` đã chạy thành công. Build Next.js 16.4.6 tạo 71 trang với tích hợp Supabase và ghi âm bị tắt trong lần chạy cục bộ. [Build](../output/playwright/v19-build-final.log) |
| Cổng còn chờ | E2E Supabase staging thật, tải HTTP/Realtime, backup/restore, signing/project config hiện hành và thiết bị vật lý. [Checklist](RELEASE_CHECKLIST.md) |

35 ảnh của bảy màn chính trên năm profile được chụp lại sau khi ảnh gallery tải. Các spec khác lưu ảnh gameplay, Cambridge, Randomizer và Poll. Trình duyệt dev vẫn báo đề xuất lazy-load/LCP cho ảnh quyển sách trong từ điển tranh. [Ảnh giao diện](../output/playwright/v19-focused/) · [Ảnh hồi quy diện rộng](../output/playwright/v19-full/)

## V1.8G Tích hợp và hồi quy · 29/11/2026

| Hạng mục | Kết quả |
|---|---|
| Vitest | **182 đạt, 0 bỏ qua, 0 thất bại** trên 37 file. Bao gồm 34 mẫu game, migration/RLS/RPC trên PGlite, và snapshot Bộ 2 Cambridge giao từ giáo án đến lớp. Sửa nội dung hoạt động nguồn giữ nguyên đáp án đã giao. |
| Playwright hồi quy | 384 cấu hình kiểm tra trên Chromium desktop/mobile và WebKit desktop. Lượt đầu đạt 369, bỏ qua 11 và có bốn lỗi. Ba lỗi giáo án do nhánh fixture kho từ chặn truy vấn fixture giáo án. Một lỗi test điều hướng Flyers do điều hướng tiếp trước khi trang đích tải xong. |
| Playwright chạy lại | **30 đạt, 0 bỏ qua, 0 thất bại** trên Chromium desktop/mobile/tablet và WebKit desktop/iPhone mô phỏng. Cả bốn ca lỗi của lượt hồi quy đều qua khi chạy lại. Tổng kết phạm vi 384 cấu hình là **373 đạt sau chạy lại, 11 bỏ qua theo điều kiện, 0 lỗi còn mở**. |
| Học liệu và media | So sánh trực tiếp với commit `4630b87` giữ đủ 440 ID. Danh mục hiện có 444 mục, 27 tranh và 59 mục có từ liên quan. Khôi phục bốn WAV cũ của `bag` và `garden`. Xác minh 1.840 tệp audio mới hoặc phục hồi và các media của 34 mẫu game. |
| Audit gói runtime | `npm audit --omit=dev` báo 0 lỗ hổng. |
| Cổng chất lượng | Lint, typecheck, vocabulary check và production build đạt. Build Next.js tạo 71 trang khi các kết nối Supabase và ghi âm được tắt. |

Phạm vi hồi quy gồm 34 mẫu game, 15 Classroom Tools, hai bộ Cambridge, phân quyền transcript PDF, một phần quy trình giáo viên với fixture cục bộ và snapshot ở PostgreSQL cục bộ. Kiểm tra giao diện và tương tác trên trình duyệt mô phỏng, gồm bàn phím, cảm ứng, fullscreen và reduced motion. Bài hosted và socket Supabase trên môi trường thật nằm ngoài phạm vi V1.8.

[Ảnh QA cập nhật](../output/playwright/v18-final) · [Cambridge](../output/playwright/v18-cambridge) · [Phonics](../output/playwright/v18-phonics) · [Kết quả hồi quy](../output/playwright/v18-regression.log) · [Kết quả chạy lại](../output/playwright/v18-final-e2e.log)

## V1.8F Teacher Content Management

Vitest đạt 182/182 trên 37 file. PGlite áp dụng migration thứ 17 lên dữ liệu fixture có sẵn, kiểm tra giữ từ cũ, giới hạn đường dẫn media và quyền chỉnh sửa. Đổi IPA US hoặc bản dịch đưa mục về chờ duyệt. Kiểm tra đọc lại XLSX và ô nhập giống công thức được ghi dưới dạng văn bản. Playwright fixture đạt 2/2 trên Chromium và WebKit cho nhập XLSX, tìm kiếm, chuyển trạng thái duyệt, xuất CSV/XLSX, chặn khách tải tệp và mở Editor từ bài mẫu. [Ảnh kiểm thử](../output/playwright/v18-teacher)

## V1.8E English Learning Activities

Lint, typecheck và vocabulary check đạt. Hai bài Vitest kiểm tra cấu hình và chấm điểm 10 bài, độ phủ 27 tranh và quy tắc lịch ôn. Playwright loopback đạt 15/15 trên Chromium desktop/mobile/tablet và WebKit desktop/iPhone mô phỏng. Kiểm thử tải ảnh và audio, đổi cấp độ, nhớ thẻ qua reload, bàn phím, toàn màn hình, reduced motion và xem lại câu sai trong dictation. [Ảnh kiểm thử](../output/playwright/v18-learning)

## V1.8D Cambridge YLE Content

Lint và typecheck đạt. Vitest đạt 179/179 trên 36 file, gồm chín bài mới kiểm tra đủ 44 Part và chín Mock của Bộ 2, số câu, chấm đúng/sai, rubric, asset và nội dung riêng phía giáo viên. Playwright loopback đạt 15/15 trên năm profile Chromium/WebKit. Bài kiểm tra đổi bộ, nghe MP3, đồng hồ và tự nộp sau reload, ảnh đề viết Flyers, và PDF transcript từ phiên giáo viên tổng hợp. Khách ẩn danh được chuyển tới đăng nhập. Có [ảnh kiểm thử](../output/playwright/v18-cambridge) và [nguồn học liệu](CAMBRIDGE_SPEC.md).

## V1.8C Phonics Expansion

Lint, typecheck và vocabulary check đạt. Vitest đạt 170/170 trên 35 file. Kiểm tra 13 dạng và 26 tệp, chấm đúng/sai, xáo thứ tự nhóm chữ trong payload học sinh và cổng xác nhận của giáo viên. Playwright loopback đạt 5/5 cho danh sách bài, tải audio, ghép chữ bằng bàn phím/cảm ứng, sửa câu trả lời và kết quả 1/2 trên Chromium desktop/mobile/tablet và WebKit desktop/iPhone mô phỏng. Bài hosted trên QuizStudy nằm ngoài phạm vi V1.8.

## V1.8B Audio & Pronunciation

Vitest đạt 170/170 trên 35 file. Vocabulary check xác minh 1.784 clip MP3 trong danh mục, gồm 888 clip từ, 888 clip ví dụ và tám clip hội thoại. Playwright loopback đạt 5/5 trên desktop, mobile, tablet Chromium và WebKit desktop/iPhone mô phỏng. Bài kiểm tra phát hai giọng, tốc độ 0,75×, dừng, phát lại, tải clip từ và ví dụ, và hiển thị bản dịch. Audit runtime báo 0 cảnh báo. Quy trình sinh file và nguồn giọng ở [Audio](PRONUNCIATION.md).

## V1.8A Vocabulary Enrichment

Typecheck đạt. Vitest nhóm từ vựng và practice đạt 9/9 trên hai file. Báo cáo độ phủ chạy thành công và xác minh 444 mục từ, 194 mục lô B2, IPA, bản dịch và đường dẫn media. Rà soát cách phát âm và tính phù hợp sư phạm thuộc quy trình duyệt giáo viên.

## V1.7C.5 Final Integration & Polish · 28/11/2026

| Hạng mục | Kết quả |
|---|---|
| Vitest | **170/170 trên 35 file**. Có kiểm thử RLS/RPC của bình chọn, lớp ngoài quyền, tín hiệu làm mới không mang phiếu, trigger bước giáo án, lưu cấu hình màn hình và tìm kiếm tiếng Việt. |
| Playwright với fixture | **75 đạt, 9 bỏ qua** theo điều kiện dự án. Chromium desktop 1920×1080, tablet 820×1180, mobile 390×844 và WebKit desktop. Kiểm tra toàn bộ hub, chuyển đội sang bảng điểm, bình chọn nhiều khách và giáo án trình chiếu. |
| Hồi quy web công khai | **302 đạt, 262 bỏ qua** theo cấu hình trên tổng 564 lượt. Máy chủ loopback chạy với Supabase và ghi âm tắt. |
| Ảnh | 88 ảnh trên ba kích thước Chromium và WebKit desktop. [Ảnh V1.7](../output/playwright/v17) |
| Cổng chất lượng | Lint, typecheck và production build đạt. Vocabulary check xác minh 440 mục từ, 194 mục lô B2. Audit dependency runtime báo 0 lỗ hổng. |

Chạy lại bằng `node scripts/randomizer-e2e.mjs`. Bật `E2E_WEBKIT=1` và thêm `--project=safari` để kiểm tra WebKit desktop. SQL và HTTP loopback kiểm tra luồng bình chọn và dự phòng đồng bộ. Bài PostgreSQL xác minh trần 50 người, phòng hết hạn, lớp ngoài quyền và payload Realtime rỗng. Kiểm thử socket Realtime trên Supabase thật và thiết bị lớp học vật lý còn chờ.

## V1.7C.4 Classroom Rewards & Effects · 28/11/2026

Unit test điểm dương và trần điểm đạt. Chromium **3/3** kiểm tra thêm đội, chặn điểm âm, cộng điểm, huy chương, reduced motion và chế độ ẩn bảng điểm. [Ảnh cục bộ](../output/playwright/classroom-rewards).

## V1.7C.3 Interactive Presentation · 28/11/2026

PGlite kiểm tra trigger nhận công cụ hợp lệ và từ chối công cụ ngoài danh mục. Chromium **3/3** cho tạo giáo án, ghi bước Timer và Dice vào cơ sở dữ liệu local, trình chiếu, chuyển bước, giữ kết quả xúc xắc và fullscreen. Lint và typecheck đạt. [Ảnh cục bộ](../output/playwright/classroom-lesson).

## V1.7C.2 Interactive Whiteboard · 28/11/2026

Unit test tọa độ, hoàn tác, làm lại và nhánh lịch sử đạt. Chromium **3/3** kiểm tra chuột, chạm mobile, bàn phím, canvas nhiều nét và chữ ký tệp PNG xuất ra. [Ảnh cục bộ](../output/playwright/classroom-whiteboard).

## V1.7C.1 Live Poll · 28/11/2026

Migration chạy cục bộ trong suite PGlite. Kiểm tra quyền RPC và bảng, chặn phiếu trùng, chỉ số sai, phiếu lúc đóng. Playwright chạy hai phiên khách, ẩn trước công bố, kiểm tra QR và hiển thị tổng qua đồng bộ dự phòng trên ba viewport. Bài desktop bổ sung xác nhận mã lớp sai bị từ chối và đổi trình duyệt vẫn giữ một phiếu. Fixture chạy RPC thật trên PGlite, mô phỏng HTTP REST và không có socket Realtime Supabase. [Ảnh cục bộ](../output/playwright/classroom-poll).

## V1.7B.6 Classroom Screen · 28/11/2026

Unit test chặn bố cục sai và chỉ lưu cấu hình đạt. Chromium **3/3** kiểm tra thêm xúc xắc thật, đổi thứ tự, độ rộng, nội dung văn bản, kiểm tra localStorage, fullscreen native/fallback và giữ trạng thái khi chuyển sân khấu. [Ảnh cục bộ](../output/playwright/classroom-screen).

## V1.7B.5 Classroom Signals · 28/11/2026

Unit test preset và thiết bị thiếu Web Audio đạt. Chromium **3/3** kiểm tra đồng hồ, tùy chỉnh thông điệp theo preset, bàn phím, âm mặc định tắt và trình chiếu. [Ảnh cục bộ](../output/playwright/classroom-signals).

## V1.7B.4 Seating Planner · 28/11/2026

Unit test 200 ID, chỗ khóa và học sinh vắng đạt. Chromium **3/3** kiểm tra bỏ qua người vắng, tên trùng, hoán đổi bằng bàn phím, kéo thả desktop, khóa khi chia lại, hoàn tác, nhóm bàn và tải CSV. [Ảnh cục bộ](../output/playwright/classroom-seating).

## V1.7B.3 Virtual Dice · 28/11/2026

Unit test dải mặt số và đầu vào đạt. Chromium **3/3** cho D20, tổng nhiều xúc xắc, nội dung Unicode, ảnh bằng file tổng hợp, lịch sử và reduced motion. [Ảnh cục bộ](../output/playwright/classroom-dice).

## V1.7B.2 Team Scoreboard · 28/11/2026

Unit test điểm đạt. Chromium **3/3** trên ba viewport với chuyển đội từ Team Generator, kiểm tra tên học sinh không có trên bảng, nhập đội thủ công, mục tiêu điểm, xếp hạng, cộng/trừ, hoàn tác và đặt lại. [Ảnh cục bộ](../output/playwright/classroom-scoreboard).

## V1.7B.1 Classroom Timer · 28/11/2026

Hai test đồng hồ đạt. Chromium **3/3** với fixture local trên desktop, tablet và mobile. Kiểm tra trang cần đăng nhập, đếm theo clock khi nhảy thời gian, tạm dừng, cộng giờ, bấm giờ, chuyển pha Pomodoro và focus khi trình chiếu. [Ảnh cục bộ](../output/playwright/v17-tools).

## V1.7A.9 Randomizer Polish · 28/11/2026

Playwright **23 đạt, 4 bỏ qua theo cấu hình desktop-only**. Đã chạy lại luồng Hub → Horse → tải roster sau khi dùng cùng layout CSS. Hồi quy Hub, phân quyền roster, cả năm công cụ, fullscreen gốc và dự phòng, bàn phím và reduced motion trên ba viewport. Vitest **160/160**, lint, từ vựng và audit runtime đạt. [Ảnh cục bộ](../output/playwright/v17).

## V1.7A.8 Random Team Generator · 28/11/2026

Vitest **160/160 trên 26 file**. Playwright **3/3** kiểm tra chia nhóm, đổi người, giữ nguyên đội khóa khi chia lại, tải và đọc nội dung CSV tiếng Việt trên Chromium desktop, tablet và mobile. Lint và typecheck đạt. [Ảnh cục bộ](../output/playwright/v17).

## V1.7A.7 Horse Race · 28/11/2026

Bốn test logic đua đạt, gồm chọn đại diện duy nhất theo ID và bỏ qua người vắng. Playwright Duck/Horse Race **6/6** trên ba viewport. Horse Race kiểm tra tải roster, nhập bổ sung, giới hạn số đội, đua theo đội và cá nhân. Lượt này đi thẳng vào route Horse và kiểm tra đích link Hub riêng. Trong lượt chuẩn bị ở Next dev, tương tác ngay sau khi chuyển route từ Hub có lần mất trạng thái danh sách. Cần kiểm tra lại luồng điều hướng trong checkpoint A.9. [Ảnh cục bộ](../output/playwright/v17).

## V1.7A.6 Duck Race · 28/11/2026

Vitest đạt **157/157 trên 25 file**. Playwright Duck Race **3/3** trên Chromium desktop, tablet và mobile. Kiểm tra đếm ngược, bấm đúp, đồng hồ tạm dừng, nhảy thời gian khi tab bị chậm, chơi lại cùng thứ tự, loại người thắng và hủy. [Ảnh cục bộ](../output/playwright/v17).

## V1.7A.5 Shared Race Engine · 28/11/2026

Ba test engine đua đạt. Kiểm tra hoán vị 200 ID, thứ tự cuối giống nhau khi cập nhật nhiều khung hình hoặc nhảy thẳng tới cuối, đồng hồ đếm ngược và thời gian chạy khi tạm dừng, hủy và các đầu vào sai. Kiểm tra trình duyệt thuộc các checkpoint tích hợp Duck Race và Horse Race.

## V1.7A.4 Random Student Picker · 28/11/2026

Vitest đạt **154/154 trên 24 file**. Hai test mới bao phủ biên 200 người, tên trùng, học sinh vắng, chọn có hoàn lại, hoàn tác, khôi phục và giới hạn số lượt. Lint và typecheck đạt. Playwright fixture kiểm tra Hub, hủy lượt, hai ID riêng, đổi kiểu, giảm chuyển động, hoàn tác và reset trên ba viewport. [Ảnh cục bộ](../output/playwright/v17).

## V1.7A.3 Random Wheel · 28/11/2026

| Hạng mục | Kết quả |
|---|---|
| Vitest | **152/152 test, 23/23 file**. Sáu test mới kiểm tra biên cung, 1–200 người, ID trùng tên, trọng số và giới hạn, góc dừng, thời gian, hủy, ghi một lần, giảm chuyển động, không hoàn lại, hoàn tác và khôi phục. |
| Playwright | **11 đạt, 4 bỏ qua theo cấu hình chỉ chạy desktop**. Chromium 1920×1080, 820×1180, 390×844 với fixture Auth/REST loopback. Kiểm tra Hub → Wheel, roster, nhập tay, xác suất, bấm đúp, kim dừng đúng ID, khóa chỉnh sửa, loại/giữ/khôi phục/hoàn tác, hết ứng viên, xác nhận đặt lại, bàn phím, giảm chuyển động và fullscreen nguyên bản/dự phòng. |
| Bằng chứng | Ảnh ở ba trạng thái trước quay, đang quay và công bố kết quả cho mỗi kích thước. [Ảnh cục bộ](../output/playwright/v17a3). |
| Cổng chất lượng | Lint, typecheck và production build đạt. Build tạo 65 trang tĩnh và route Wheel động với kết nối Supabase vô hiệu cho tiến trình build. Vocabulary check xác minh 440 mục từ, gồm 194 mục của lô B2. `npm audit --omit=dev` báo 0 lỗ hổng. |

Chạy lại E2E bằng `node scripts/randomizer-e2e.mjs` với tên tổng hợp. Chưa kiểm tra trình duyệt Safari/WebKit, âm thanh trên loa hoặc máy chiếu vật lý. Kiểm thử không kết nối QuizStudy.

## V1.7A.2 Classroom Tools Hub · 28/11/2026

| Hạng mục | Kết quả |
|---|---|
| Cổng chất lượng | Lint, typecheck và production build đạt. Vitest **22 file, 146 bài**. Vocabulary check xác minh 440 mục và 194 mục lô B2. Audit dependency runtime báo 0 lỗ hổng. |
| Hub và danh sách | 4 lượt Playwright đạt. Chạy Chromium desktop 1920 px, mobile 390 px và tablet 820 px. Hai bản sao của bài kiểm thử quyền chỉ chạy trên desktop. Xác nhận đủ năm thẻ đang phát triển, nhập/sửa/tìm/xóa tên, tên trùng có dòng riêng, chọn/bỏ chọn, vắng mặt, khôi phục, hoàn tác và đặt lại phiên. |
| Roster và quyền | Fixture Auth/REST dùng HTTP loopback. Không có phiên nhận chuyển hướng đăng nhập. Lớp ngoài quyền nhận 404 trước khi đọc thành viên. Lớp của giáo viên loại người đã rời/lưu trữ, chỉ trả ID và tên, dùng cache riêng tư/no-store. Xác nhận trạng thái đang tải, biên 200 người và tải lại xóa danh sách phiên. |
| Accessibility và trình chiếu | Kiểm tra nhãn, thao tác Enter, trả focus sau khi xóa/thoát toàn màn hình, không tràn ngang ở ba kích thước, giảm chuyển động theo thiết bị và hộp thoại dự phòng khi thiếu Fullscreen API. |

Chạy lại bằng `node scripts/randomizer-e2e.mjs`. [Ảnh kiểm thử cục bộ](../output/playwright/v17a2). Chưa chạy trên Supabase hosted hoặc máy chiếu vật lý.

## V1.7A.1 Shared Randomizer Engine · 28/11/2026

| Hạng mục | Kết quả |
|---|---|
| Mã nguồn | Thêm `lib/randomizer/` (6 tệp) + `tests/randomizer.test.ts`. Không thay đổi app, kiến trúc hay framework hiện tại. |
| Lint & Typecheck | `npm run lint` và `npm run typecheck` đạt (0 warning). |
| Unit & DB Integration | `npm test` đạt **21/21 file, 144/144 test** (103 test cũ + 41 test randomizer mới). |
| Vocabulary | `npm run vocabulary:check` đạt (440 mục từ, 194 mục lô B2). |
| Build | `npm run build` đạt (Next.js 16.4.6 Turbopack, 65 trang static/SSG). |
| Security Audit | `npm audit --omit=dev` báo **0 advisory**. |

Phạm vi test randomizer: empty/single/trùng tên/trùng ID/inactive/trọng số sai, biên random integer, rejection sampling, weighted boundaries, Fisher–Yates, sampling không hoàn lại, chọn nhiều, session history/exhausted/restore/undo/reset, chia đội cân bằng, kích thước đội sai, xếp hạng đua, 200 người và nguồn random injected xác định.

## V1.6D Stabilization & AI Handoff · 28/11/2026

| Hạng mục | Kết quả |
|---|---|
| Kiểm tra tĩnh & Build | `npm run lint`, `npm run typecheck`, `npm run vocabulary:check` (440 mục từ, 194 mục lô B2) và `npm run build` (Next.js 16.4.6 Turbopack, 65 trang static/SSG) đều đạt sau chỉnh sửa cuối cùng. |
| Unit & DB Integration | `npm test` đạt **20/20 file, 103/103 test** (Vitest + PGlite kiểm tra toàn bộ 14 migration, RLS, RPC, logic game/PDF/XLSX/Live và regression test cho folder UUID validation + student-code rate limiting trong `tests/actions-regression.test.ts`). |
| Security Audit | `npm audit --omit=dev` báo **0 advisory**. `npm audit` toàn bộ giữ 7 cảnh báo `moderate` thuộc devDependencies (`minimatch` qua `@typescript-eslint/*` và `eslint-config-next`). |
| Playwright cục bộ (501 test / 28 file, 3 viewport Chromium) | **302 ca công khai/cục bộ đạt** sau khi tách riêng kiểm tra chế độ chưa cấu hình Supabase. Cụ thể: lượt chạy toàn bộ đạt **299 passed, 199 skipped, 3 failed** (3 ca `foundation.spec.ts:46` thất bại do PowerShell `$env:VAR=""` xóa biến khiến `@next/env` đọc `.env.local`); khi chạy lại `foundation.spec.ts` qua Node `spawnSync` truyền chuỗi rỗng `""` thực sự (`E2E_EXPECT_UNCONFIGURED=1`), **9/9 ca đạt** (desktop, mobile, tablet). |
| Phân loại 199 ca Skipped / Blocked | **195 ca hosted** yêu cầu tài khoản `E2E_TEACHER_EMAIL` / `E2E_OTHER_EMAIL` cố ý không chạy để bảo vệ QuizStudy remote; **3 ca** `english.spec.ts:38` yêu cầu `E2E_SINGLE_TEACHER=1`; **1 ca** `game-shell.spec.ts:68` trên `desktop` chỉ chạy touch CDP trên `mobile`/`tablet`. WebKit (`E2E_WEBKIT=1`) chưa chạy trong đợt này. |

## V1.6C Live Classroom · 28/11/2026

| Hạng mục | Kết quả |
|---|---|
| Mã nguồn và migration | Lint, typecheck, production build và 97 bài Vitest đạt. Audit dependency runtime báo 0 advisory. Migration `20261128011611_live_classroom.sql` đã áp dụng trên QuizStudy. Ba bảng phòng bật RLS, các role trình duyệt không có quyền đọc trực tiếp. |
| Realtime | Hai học sinh tổng hợp vào cùng phòng, bật sẵn sàng và nhận tín hiệu chuyển trạng thái từ Supabase. Đã kiểm tra tạm dừng, khôi phục kết nối, tải lại sau khi gửi và quyền điều khiển của chủ phòng. PostgreSQL cục bộ xác nhận ràng buộc chống nộp trùng và từ chối khách thứ 31. |
| Nhịp học sinh và vinh danh | Phòng theo lớp kiểm tra mã cá nhân. Học sinh tự chuyển câu và đội nhận 4 điểm từ 3 câu đúng liên tiếp. Lượt chơi xuất hiện trong hồ sơ riêng, tách khỏi kết quả bài giao. Bảng phòng mặc định tắt và chỉ vinh danh điểm dương khi giáo viên bật. |
| Tạo hoạt động và nhúng | Tạo bản nháp từ danh sách từ, sửa câu hỏi và xuất bản. Iframe chạy trong trang HTTP ngoài nguồn ở cửa sổ 390 px, kiểm tra chính sách chặn nhúng ở trang lớp và 404 của iframe khi chuyển hoạt động sang Có link. |
| Hồi quy | 24 lượt Playwright desktop đạt, gồm Lesson Builder, Cambridge Flyers, kết quả Classroom và các công cụ PDF/QR/XLSX. |

Vercel theo dõi bản preview qua [draft PR #11](https://github.com/Norman-IUH/san-choi/pull/11). E2E dùng production build cục bộ kết nối QuizStudy với dữ liệu tổng hợp. Chưa chạy kiểm thử tải Realtime với 30 thiết bị đồng thời. [Hướng dẫn lớp trực tiếp](LIVE_CLASSROOM.md).

## V1.6B Classroom và Student Progress · 28/11/2026

| Hạng mục | Kết quả |
|---|---|
| Kiểm tra mã nguồn | Lint, typecheck, production build và 93 bài Vitest đạt. Audit dependency runtime báo 0 advisory. |
| Migration | Kiểm thử PostgreSQL cục bộ đạt trước khi áp dụng vào QuizStudy. Lịch sử hosted có `20261127165941_classroom_roster.sql` và `20261127165946_classroom_assignments.sql`. Bốn bảng mới bật RLS và role ẩn danh không có quyền SELECT. |
| Lớp và hồ sơ | Playwright dùng giáo viên tổng hợp để tạo lớp, nhập CSV và XLSX, phân biệt hai hồ sơ cùng tên, nhân bản lớp với cùng hồ sơ và cấp mã riêng. |
| Giao bài và tiến độ | Giao Listening cả lớp, Speaking cho một học sinh, mở QR, phân biệt chưa làm/đang làm và giữ hai lượt đã nộp của cùng hồ sơ. Mã sai, mã của người ngoài danh sách, mã đã thu hồi và lượt vượt giới hạn đều bị từ chối. Kết quả tự động 0/5 giữ nguyên điểm 0. Speaking đi từ chờ chấm tới công bố 10/20. Hồ sơ hiển thị Part Cambridge và lịch sử từng lượt. |
| Quyền và báo cáo | Giáo viên khác nhận 404 với hồ sơ và tệp PDF/XLSX riêng. Đã mở lại Excel ba sheet để kiểm tra lọc ngày và kỹ năng, chấm tự động và rubric, ô điểm chờ chấm và XML không có công thức. Đã mở ba PDF A4, kiểm tra tiếng Việt và xác nhận ghi chú riêng chỉ có trong bản giáo viên. |
| Hồi quy | 23 lượt Playwright desktop đạt, gồm Flyers, giao bài ẩn danh từ Lesson Builder, điểm và đáp án, PDF, QR, CSV/XLSX V1.6A. |

Security Advisor vẫn liệt kê các cảnh báo cũ của `public.rls_auto_enable()`. Nghiệm thu dùng hồ sơ và bài làm tổng hợp trên QuizStudy. [Cảnh báo Advisor](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) · [Hướng dẫn lớp học](CLASSROOMS.md).

## V1.6A Teaching Tools · 27/11/2026

| Hạng mục | Kết quả |
|---|---|
| Lint, typecheck, Vitest và production build | Đạt. 90 bài Vitest. Audit dependency runtime báo 0 advisory. |
| Hồi quy Playwright | 163 lượt đạt, 5 lượt bỏ qua theo điều kiện của kịch bản. Chạy English Practice, Starters, Movers, Flyers và Teaching Tools trên Chromium desktop, mobile và tablet mô phỏng. |
| QuizStudy và phân quyền | Hai giáo viên thử nghiệm tổng hợp qua Auth. Kịch bản tạo bài giao Listening và Speaking, học sinh nộp, điểm tự động lưu 1/25, điểm Speaking đi từ chờ chấm đến công bố 10/20. Phiên ẩn danh được yêu cầu đăng nhập. Giáo viên khác nhận 404 khi truy cập PDF riêng của hoạt động, giáo án, bài giao và dữ liệu XLSX của chủ bài. |
| A1 · PDF | Từ Activity Editor, bài giao, giáo án đã lưu và mẫu cả ba cấp Cambridge. Tệp Flyers Listening A4 có 6 trang, đủ 25 câu và 30 đối tượng ảnh. Đã mở PDF và trích văn bản kiểm tra tiếng Việt, IPA, ngắt trang, đáp án và transcript tách riêng. Giáo án mẫu xuất 2 trang và giữ ghi chú của giáo viên trong bản PDF riêng. |
| A2 · QR | Trình duyệt sao chép link, tải PNG/SVG, trình chiếu và in. Giải mã riêng cả hai tệp và mở URL đã giải mã. Bản in A4 một trang có mã và URL. Cùng URL trả trạng thái đóng bài sau khi giáo viên đóng bài. |
| A3 · Excel | Tải tệp từ bộ lọc hai bài giao và một ngày. Đọc lại ba sheet, xác nhận khoảng ngày loại trừ dữ liệu, điểm tự động, điểm rubric, ô trống chờ chấm, trạng thái công bố và chi tiết đúng/sai. Biệt danh dạng `=1+1` giữ kiểu chữ. Kiểm tra XML của workbook xuất thật không có ô công thức. CSV chạy hồi quy. |
| Vercel | [Draft PR #9](https://github.com/Norman-IUH/san-choi/pull/9) dựa trên nhánh của PR #8. [Preview](https://san-choi-git-codex-v16a-teaching-tools-norman22.vercel.app) có kiểm tra Vercel thành công và yêu cầu xác thực Vercel với phiên ẩn danh. E2E dùng production build chạy cục bộ kết nối QuizStudy. |

Chưa kiểm tra máy in và camera vật lý. [Tệp QA cục bộ](../output/playwright/v16a-hosted) · [Hướng dẫn giáo viên](TEACHING_TOOLS.md).

## Kiểm thử ban đầu

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | Đạt |
| `npm run typecheck` | Đạt |
| `npm test` | 18 đạt, gồm 12 luật mẫu, chuyển mẫu, điểm, CSV và migration/RLS |
| `npm run e2e` | 26 đạt trên Chromium desktop và Pixel 7 mô phỏng. Hai lượt kiểm thử có tài khoản bị bỏ qua |
| `npm run build` | Đạt |
| `npm audit --omit=dev` | 0 advisory tại thời điểm chạy |

PostgreSQL nhúng đã chạy migration và kiểm tra cấp workspace, cách ly hai giáo viên, chặn Student tạo hoạt động, quyền RPC, giữ nguyên điểm khi nộp trùng, từ chối nộp hết hạn, giữ snapshot và toàn vẹn thư mục. Kiểm thử này dùng mô hình role PostgreSQL tương ứng và hàm auth mô phỏng.

Kiểm thử Playwright với Supabase cần hai giáo viên trên một project hoạt động. Project hiện thấy đang INACTIVE. Supabase CLI trên máy Windows không khởi động được vì không tìm thấy Docker hoặc Podman. Chưa có bằng chứng chạy Auth/REST thực tế, email hoặc Google OAuth. Chưa chạy tải 100 học sinh hoặc triển khai production.

## V1.1 ngày 26/11/2026

| Kiểm thử | Kết quả |
|---|---|
| Lint, typecheck, production build | Đạt |
| Vitest | 18 đạt. Có schema, snapshot sau sửa hoạt động, cách ly RLS, điểm nộp trùng, từ chối sau hạn và các ngưỡng giới hạn lượt bắt đầu/nộp trên PostgreSQL nhúng |
| Playwright Chromium desktop và Pixel 7 mô phỏng | 32 đạt. Có 12 demo, focus, nhãn tiến độ, phản hồi Quiz, 44 px điều hướng mobile, favicon, metadata, trạng thái Cộng đồng thiếu backend và mã HTTP công khai |
| E2E Supabase hai giáo viên | Bỏ qua lượt desktop vì thiếu backend và thông tin tài khoản thử. Bản sao mobile của kịch bản này được thiết lập chỉ chạy desktop |

Production build trả 404 cho URL không khớp route, mẫu demo không tồn tại và các ID sai định dạng ở `/play` và `/resource`. Đã bỏ loading boundary cấp gốc để phản hồi 404 có thể được gửi trước khi stream. Chưa kiểm tra UUID tồn tại hoặc không tồn tại trên Supabase. Ảnh sau thay đổi tại [output/playwright/v1.1](../output/playwright/v1.1).

Project QuizStudy đang INACTIVE. Auth, PostgREST, RPC, RLS và việc áp dụng migration trên Supabase development vẫn chờ. [Các bước kết nối và nghiệm thu](UPGRADE_ROADMAP.md).

## Nghiệm thu QuizStudy ngày 26/11/2026

Mục này cập nhật trạng thái Supabase của lần kiểm tra V1.1 phía trên.

| Hạng mục | Kết quả thực tế |
|---|---|
| Project và biến môi trường | QuizStudy `ACTIVE_HEALTHY`. URL đúng project ref. Hai giá trị mẫu trong `.env.local` trả 401. Sau khi thay, Auth settings với publishable key và Auth Admin với server secret đều trả 200 |
| Dry run và migration | Schema ban đầu có bảng `public.quizzes` với 1 bản ghi, 0 tài khoản Auth và lịch sử migration trống. Chạy cả hai migration trong transaction, rollback và xác minh bảng mới chưa tồn tại. Sau khi áp dụng, đồng bộ metadata version của hai entry do connector tạo với tên file repo. Migration history khớp `20261114113207` và `20261126104943`. Bảng cũ vẫn có 1 bản ghi |
| Auth và mã lỗi | Auth logs ghi `/token` HTTP 400 `invalid_credentials` cho email thử chưa tồn tại và `/signup` HTTP 400 `email_address_invalid` cho địa chỉ ví dụ. Hai tài khoản thử tạo qua Auth Admin, mật khẩu ngẫu nhiên riêng và đã được xác nhận cho mục đích kiểm thử. Đăng nhập qua Auth API và qua UI đều đạt. Chưa xác nhận phát thư hoặc hoàn tất signup bằng hộp thư thực |
| PostgREST và RLS | RLS bật trên `profiles`, `workspaces`, `activities`, `assignments` và `attempts`, cùng các bảng mới khác. Hai giáo viên đọc đúng hồ sơ và workspace riêng. Anon đọc attempts bị từ chối với `42501`. Giáo viên thứ hai không mở được hoạt động và bài giao của giáo viên thứ nhất |
| Playwright với Supabase thật | 1/1 kịch bản desktop đạt. Tạo Quiz 10 câu, reload, giao bài, sửa nội dung gốc, học sinh ẩn danh làm đúng snapshot, lưu 10/10, giáo viên xem kết quả, tải CSV và đóng bài |
| RPC hosted | Transaction kiểm tra giữ nguyên điểm và bài làm khi nộp lại, từ chối sau hạn và chặn tại ngưỡng 180/240 lượt. Dữ liệu tạm trong transaction được rollback. Tài khoản và dữ liệu E2E được giữ lại trên development |
| Hồi quy sau sửa thông báo Auth | Hai lượt Playwright nhận đúng thông báo cho `invalid_credentials` và `email_address_invalid`. Lint, typecheck, 18 bài Vitest và production build với cấu hình thực đều đạt |

Advisor báo bảng rate-limit trong schema `private` bật RLS và không có policy cho người dùng thông thường, đúng với thiết kế chỉ server. Các cảnh báo khác liên quan hàm `public.rls_auto_enable()` có sẵn và thiết lập kiểm tra mật khẩu rò rỉ. Không thay đổi các cài đặt này trong đợt nghiệm thu. [Database linter](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) · [Password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

## V1.2 cá nhân ngày 26/11/2026

- Lint, typecheck, production build và audit phụ thuộc runtime đạt. Vitest **25 bài**, gồm 12 luật mẫu cũ và schema, import, đáp án thay thế và quyền tham chiếu đường dẫn ảnh.
- Playwright public đạt **28 lượt** trên desktop và Pixel 7 mô phỏng, gồm bốn bộ tiếng Anh đổi giữa Flashcards/Match Up và 12 mẫu hiện hữu. Hai lượt riêng yêu cầu chế độ một giáo viên bị skip ở server development của lần chạy này.
- Một kịch bản Playwright editor đạt trên QuizStudy. Nhập XLSX và CSV, xem IPA, từ chối tệp giả PNG, tải PNG thật, lưu/xuất bản, reload, giao bài và xác nhận ảnh tải ở phía học sinh. URL không ký tới tệp riêng bị từ chối.
- Production build chạy với UUID của một giáo viên cho phép đúng tài khoản, chặn tài khoản development còn lại và ẩn nút đăng ký/Google OAuth. Hai tài khoản development được giữ lại. Chưa có project production riêng để kiểm tra chính sách signup của Supabase Auth ở môi trường đó.
- Dry run rollback và migration `20261126113225_teaching_media.sql` trên QuizStudy đạt. Bucket riêng tư, có hai policy Storage. Bản ghi trong bảng `quizzes` cũ vẫn còn.
- Ảnh màn hình nằm tại [output/playwright/v1.2](../output/playwright/v1.2). Kiểm tra 4G/5G còn chờ URL preview qua tài khoản hosting. Vercel CLI chưa đăng nhập, luồng preview tạm và fallback không cấp URL.
- V1.2 trên Vercel: phiên giáo viên tạo và xuất bản Quiz, giao qua link HTTPS. Một trình duyệt riêng, không đăng nhập, nộp bài 1/1. Giáo viên tải lại trang và thấy điểm, sau đó đóng bài giao kiểm thử.
- QuizStudy: Storage riêng tư, GET không ký trả 400, URL ký ngắn hạn tải được trước khi hết hạn và trả 400 sau khi hết hạn. Cấu hình Auth API ghi nhận Google tắt, đăng ký công khai vẫn bật. Cần tắt signup ở Supabase trước khi nghiệm thu production. HTTP production có HSTS và trang đăng nhập báo cache riêng tư/no-store.
- Thư viện mở rộng lên 20 từ và 40 clip tổng hợp offline bằng eSpeak NG (`en-gb`/`en-us`), phát trực tiếp từ bộ học liệu. Audio do giáo viên tải lên vẫn đi qua Storage riêng tư.
- Commit `2bd0671` được GitHub ghi nhận Vercel build thành công. [Vercel Preview V1.2](https://vercel.com/norman22/san-choi/HbvCA8DkvtCw1CiJUMxwPvgw8gk9).

## V1.3 Trải nghiệm trò chơi ngày 26/11/2026

| Kiểm thử | Kết quả |
|---|---|
| Lint, typecheck, Vitest, production build | Đạt. 25 bài Vitest, bao gồm các luật chấm điểm cũ và xác định mục sai từ kết quả đã lưu |
| `npm audit --omit=dev` | Không có advisory runtime tại thời điểm chạy |
| Playwright công khai | 57 đạt, 6 bỏ qua vì cần máy chủ chế độ một giáo viên hoặc không cấu hình Supabase. Kiểm thử 12 trò đến khi hoàn thành trên cả Chromium desktop 1920 × 1080, điện thoại 390 × 844 và tablet 820 × 1180. Có kiểm tra tràn ngang, phản hồi, bàn phím, kéo thả chuột/chạm, vòng quay, reduced motion và hai chế độ toàn màn hình |
| Migration QuizStudy | Chạy thử trong transaction và rollback. Sau khi áp dụng `20261126122018_assignment_answer_review.sql`, cả ba bài giao có sẵn giữ `show_review = false` |
| Playwright với QuizStudy | 1 kịch bản đạt. Tải lên hai âm UK/US, một ảnh và một âm phương án. Trình duyệt học sinh tải đủ ba tệp WAV riêng, thấy ảnh và tiếp tục đúng mục sau khi tải lại tab. Hai bài giao lưu 1/2. Chỉ bài bật tùy chọn cho phép xem đáp án, giáo viên thấy kết quả sau khi tải lại và đóng cả hai bài |
| Vercel Preview | Commit `0938fe8` báo deployment thành công. Mở bản preview trong phiên Edge có quyền, quay vòng ra chủ đề thật, thấy đủ bốn cấp độ và chạy được cả hai trình phát UK/US của bộ Kids. Phiên ẩn danh được chuyển tới đăng nhập Vercel. [Deployment](https://vercel.com/norman22/san-choi/EitUsuNKoG3DW99noyWQt9ta5DuG) · [PR #1](https://github.com/Norman-IUH/san-choi/pull/1) |

108 ảnh ứng với 12 trò, mỗi trò có ba trạng thái ở ba kích thước. [Ảnh Playwright](../output/playwright/v1.3).

Giới hạn nghiệm thu gồm thiết bị Apple và Android thật, loa và máy chiếu tại lớp, mạng di động và kiểm thử tải đồng thời. Do QuizStudy vẫn mở đăng ký trực tiếp qua Auth API, kết quả preview chưa được dùng để xác nhận toàn bộ cấu hình production.

## Kiểm tra phát hành V1.3 trước V1.4A

| Hạng mục | Kết quả |
|---|---|
| Đăng ký và khóa QuizStudy | Auth settings trả `disable_signup: false`. Auth Admin trả HTTP 200 cho khóa development khớp với khóa cũ từng chia sẻ. Hai điều kiện phát hành chưa đạt |
| Tài khoản giáo viên production | Phiên Edge đã đăng nhập vẫn mở được trang kết quả bài thử và thấy 1/1 sau khi tải lại. Chưa thực hiện đăng nhập mới bằng tài khoản production |
| Security Advisor | Cảnh báo quyền `EXECUTE` cho `anon` và `authenticated` trên `public.rls_auto_enable()` và bảo vệ mật khẩu rò rỉ đang tắt. `private.attempt_rate_limits` bật RLS, không có policy người dùng vì chỉ backend truy cập. [Database linter](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) · [Bảo vệ mật khẩu](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) |
| GitHub và Vercel | PR #1 vẫn là draft, preview thành công, production hiện tại vẫn tải được. Chưa có deployment V1.3 trên production |

Đối chiếu PostgreSQL catalog xác nhận `public.rls_auto_enable()` trả kiểu `event_trigger`, đang được event trigger sử dụng và hai role trên vẫn có quyền `EXECUTE`.

## Nền tảng và V1.4A

| Hạng mục | Kết quả |
|---|---|
| Lint, typecheck, build | Đạt. Production build sinh 20 trang demo |
| Vitest | 37 đạt, gồm 20 mẫu, cấu trúc ô chữ, dò từ theo hai hướng, Hangman và tương thích khi đổi mẫu |
| Playwright Chromium | 81 đạt. Kiểm tra 20 demo từ bắt đầu đến kết quả trên desktop, điện thoại và tablet mô phỏng. Sáu lượt yêu cầu chế độ một giáo viên hoặc backend không cấu hình được bỏ qua trong lần chạy này |
| Playwright với QuizStudy thật | 8/8 mẫu mới đi qua editor, xuất bản, preview, giao bài, nộp và hiển thị điểm cho giáo viên. Truy vấn riêng các bài thử xác nhận đủ tám mẫu có điểm tối đa, và các link giao bài đã đóng |
| Gia hạn media | Kịch bản riêng với Storage thật đạt. Playwright buộc yêu cầu ảnh đầu tiên trả 400 để mô phỏng URL hết hạn. Player xin URL ký mới và tải thành công tệp thật trong cùng lượt làm bài |
| Audit npm runtime | Không có advisory tại thời điểm chạy |

Các giới hạn còn lại gồm WebKit và thiết bị thật, máy chiếu lớp học, và kiểm thử nhiều học sinh đồng thời. Hai nhóm V1.4B và V1.4C nằm ngoài đợt này.

## Rà soát bảo mật trước khi phát hành 20 mẫu

- Dashboard và Auth API của QuizStudy xác nhận đăng ký công khai đã tắt (`disable_signup: true`), Google vẫn tắt. Khóa từng được chia sẻ vẫn là rủi ro chưa xử lý. Việc thay hoặc thu hồi khóa cần quyết định riêng của chủ dự án. [Supabase Auth](https://supabase.com/docs/guides/auth/general-configuration).
- Migration `20261126155849_secure_game_sessions.sql` đã chạy thử và rollback trước khi áp dụng trên QuizStudy. Hangman lưu lượt đoán cho từng mục và lượt làm, dừng ở sáu lỗi. Việc chấm điểm dùng lịch sử từ máy chủ. Cấp lại signed URL có ngân sách riêng 30 lượt/phút và xác minh bài còn mở, chưa hết hạn, lượt làm chưa hoàn thành. URL mới có thời hạn 15 phút.
- Kiểm thử PostgreSQL nhúng đạt cho tải lại trạng thái lượt đoán, lọc dữ liệu sai, đoán trùng, khóa lượt đoán sau giới hạn hoặc sau khi đóng bài, và giữ điểm gốc khi yêu cầu nộp lặp.

## V1.4B — 27 mẫu trên nhánh review

| Hạng mục | Kết quả |
|---|---|
| Lint, typecheck, Vitest, build, audit | Đạt. 47 Vitest gồm từng mẫu. Production build sinh 27 demo. `npm audit --omit=dev` trả 0 advisory |
| E2E QuizStudy | 17 lượt đạt, gồm 7 mẫu mới, 8 mẫu V1.4A, kiểm thử media và thử lại khi mất phản hồi nộp. Sáu mẫu mới có điểm lưu `1/2`. Flip Tiles lưu một lượt hoàn thành. Bảy bài giao mới đã đóng |
| Hồi quy Chromium | 102 lượt đạt trên production build ở kích thước desktop, điện thoại và tablet. Sáu lượt dành riêng cho cấu hình một giáo viên hoặc thiếu Supabase được bỏ qua trong lượt chạy này |
| Hồi quy WebKit | 56 lượt đạt trên hai cấu hình Desktop Safari và iPhone 13 mô phỏng, gồm các demo cũ, các mẫu từ vựng và bảy câu đố mới |
| Lỗi mạng, nộp lại và kết quả | Playwright cắt phản hồi sau khi máy chủ nhận bài sai, rồi gửi lại đáp án khác qua UI. Giáo viên vẫn thấy đúng một kết quả `0/1` đã lưu ban đầu |
| Quyền cấp lại signed URL | Đạt khi kiểm tra trên QuizStudy với bài đã đóng, đã hết hạn và lượt đã nộp. Player từ chối yêu cầu cấp URL mới trong cả ba trường hợp. URL đã cấp trước đó hết hiệu lực theo TTL của Storage |
| Vercel Preview | Commit `6de8207` lên Preview thành công. Thử Image Quiz có một câu đúng, một câu sai, và xác nhận kết quả `1/2` cùng phần xem lại. [Draft PR #3](https://github.com/Norman-IUH/san-choi/pull/3) · [Vercel Preview](https://san-choi-git-codex-v14b-puzzle-games-norman22.vercel.app/demo/image-quiz) |

Ảnh dùng trong thư viện được tạo từ gameplay Playwright. [Ảnh kiểm thử V1.4B](../output/playwright/v14b-gameplay). Phần WebKit là browser engine và profile mô phỏng. Thiết bị iOS, Android và máy chiếu thật vẫn chờ kiểm tra.

## V1.4C — 34 mẫu trên nhánh review

| Hạng mục | Kết quả |
|---|---|
| Lint, typecheck, Vitest và build | Đạt. 59 Vitest. Production build render sẵn 34 trang demo |
| Playwright Chromium | 126 lượt đạt trên desktop 1920 × 1080, điện thoại 390 × 844 và tablet 820 × 1180. Hồi quy 27 mẫu hiện có và bảy mẫu arcade. Sáu lượt dành cho cấu hình riêng được bỏ qua trong lần chạy này |
| Playwright WebKit | 72 lượt đạt trên Desktop Safari và iPhone 13 mô phỏng. Các arcade đã chơi qua câu sai và câu đúng, pause/resume khi mất focus, fullscreen, reduced motion và replay |
| Luật arcade | Unit test kiểm tra tường mê cung, va chạm máy bay ở nhịp khung hình thấp, vùng chạm bóng, chuột chũi đang ẩn, countdown, pause và cách tính điểm thử sức |
| Lazy loading | Chromium theo dõi request của production build. Cả tám trang thử chỉ tải Phaser sau nút Bắt đầu ở năm game canvas. Quiz, Speed Sorting và Win or Lose Quiz không gửi request Phaser |
| Supabase QuizStudy | 7/7 mẫu qua editor, xuất bản, preview, tạo bài giao có hạn nộp, nộp đúng/sai và tải lại bảng kết quả. Sáu mẫu lưu `1/2`. Win or Lose Quiz lưu `2/3`. Các bài giao thử đã đóng |
| Ảnh riêng tư trong canvas | Maze Chase tự tải lại ảnh đáp án từ Storage sau khi yêu cầu signed URL đầu tiên được mô phỏng hết hạn. Học sinh tiếp tục và nộp bài trong cùng lượt |
| Khôi phục và nộp lại | Speed Sorting giữ câu đã làm qua một lần tải lại. Với Win or Lose Quiz, Playwright chặn phản hồi sau khi Supabase nhận bài. Lượt nộp lại giữ nguyên một kết quả `2/3` |
| Audit npm | Runtime có 0 advisory. Audit đầy đủ báo 7 mục mức vừa từ chuỗi phụ thuộc `typescript-eslint` và `minimatch` đã có trên nhánh V1.4B. [Advisory minimatch](https://github.com/advisories/GHSA-g3hv-75wg-m249) |

105 ảnh toàn trang lưu Start, Playing và Result của bảy mẫu trên năm cấu hình trình duyệt. Thiết bị thật và máy chiếu lớp học vẫn chờ kiểm tra. [Ảnh kiểm thử V1.4C](../output/playwright/v14c-gameplay).

Đăng ký công khai của QuizStudy đã tắt theo lần xác minh ở đợt phát hành trước. Khóa bí mật từng được chia sẻ vẫn là rủi ro bảo mật chưa xử lý. Đợt này giữ nguyên khóa và tài khoản giáo viên hiện tại. V1.4C dành cho review trên nhánh riêng.

## V1.4D — Premium Visual Polish

| Hạng mục | Kết quả |
|---|---|
| Baseline V1.4C | Commit `98ae902`, 108 lượt Playwright qua 34 trò trên desktop, tablet và mobile. Lưu 306 ảnh Start, Playing và Result |
| Lint, typecheck, unit test và production build | Đạt. 59 Vitest và 34 trang demo render sẵn |
| Playwright Chromium | 143 lượt đạt. Bảy lượt theo cấu hình riêng hoặc chỉ dành cho thiết bị chạm được bỏ qua theo profile. So sánh chín ảnh chuẩn HUD của Quiz, Flip Tiles và Maze Chase. Kiểm tra thêm thư viện tải ảnh theo vùng nhìn, kéo Rank Order bằng chạm và chế độ trình chiếu thẻ ghi nhớ |
| Playwright WebKit | 82 lượt đạt trên Desktop Safari và iPhone 13 mô phỏng. Hai lượt dùng CDP để kéo thả cảm ứng được chạy trong bộ Chromium |
| E2E QuizStudy | 23 lượt đạt. Ba nhóm editor, preview, giao và lưu kết quả V1.4A/B/C cùng luồng ảnh, audio UK/US và quyền xem câu sai của Quiz. Dùng tài khoản và bài thử riêng |
| Lỗi mạng | Kiểm tra lại nộp lặp sau khi mất phản hồi và cấp lại signed URL trong cùng lượt, kể cả ảnh trong canvas |
| Audit npm | Runtime 0 cảnh báo. Audit đầy đủ còn 7 mục mức vừa thuộc chuỗi phụ thuộc phát triển TypeScript ESLint và minimatch. [Advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249) |

612 ảnh Before và After dùng cùng ba viewport desktop 1920 × 1080, tablet 820 × 1180 và mobile 390 × 844. Mỗi mẫu có ảnh Start, Playing và Result. Ma trận ảnh dùng dữ liệu demo. Thiết bị thật và máy chiếu lớp học vẫn chờ xác minh.

Đợt này giữ nguyên cấu hình API và tài khoản giáo viên. Khóa bí mật từng lộ vẫn là rủi ro bảo mật chưa xử lý.

## V1.5A — Thư viện học liệu tiếng Anh

| Hạng mục | Kết quả |
|---|---|
| Danh mục và chuyển đổi | 440 mục, 110 ở mỗi nhóm. Unit test kiểm tra ID duy nhất, bốn bài mở đầu, chuyển đổi và chấm điểm, quy tắc tương thích và CSV |
| Kiểm tra mã và hồi quy Chromium | Lint, typecheck, build và 62 Vitest đạt. 143 Playwright Chromium đạt. Bảy lượt cần cấu hình hoặc profile riêng được bỏ qua |
| Hồi quy WebKit | 84 lượt đạt trên Desktop Safari và iPhone mô phỏng. Bốn lượt dành cho cấu hình hoặc trình duyệt khác được bỏ qua |
| Hồi quy editor cũ | Một lượt hosted đạt cho nhập XLSX/CSV trực tiếp trong Flashcards, tải ảnh thật, mở bài giao và xác nhận học sinh nhận bản chụp có câu ví dụ |
| Bộ kiểm thử hosted mới | 10 lượt đạt, gồm bốn bài giao, một luồng import/export và media, năm lượt tìm/lọc trên desktop Chromium, mobile, tablet, Desktop Safari và iPhone mô phỏng |
| Migration | `20261127021107_english_learning_library.sql` chạy thử trên PostgreSQL nhúng trước khi áp dụng trên QuizStudy. Hoạt động có từ trước vẫn đọc được. Hai bảng mới bật RLS. Vai trò ẩn danh không có quyền đọc. Khóa ngoại theo chủ sở hữu ngăn gắn lesson của workspace khác. [Nguyên tắc cấp quyền Data API của Supabase](https://supabase.com/docs/guides/api/securing-your-api) |
| Bài giao thử | Kids, Pre A1 Starters, A1 Movers và A2 Flyers đều xem trước được Flashcards và dùng cùng bài học để soạn Quiz. Bốn bài giao đều lưu `4/5` với một câu sai. Sửa nguồn Kids sau khi giao vẫn để học sinh làm đủ năm mục. Chế độ ẩn câu sai của bài giao được giữ. Bốn bài thử đã đóng |
| Import và media | CSV, XLSX, cập nhật chủ đề cho nhóm từ và xuất CSV đạt trên dữ liệu thử. Tệp ảnh và phát âm tải lên đi qua Storage. Ảnh tải được bằng signed URL. URL không ký bị từ chối. CSV không chứa signed URL |

20 từ trong bốn bài mở đầu có IPA, câu ví dụ và audio Anh–Anh, Anh–Mỹ tổng hợp có sẵn. Từ còn lại có từ, nghĩa tiếng Việt, từ loại và chủ đề. Phân cấp phục vụ nội bộ. Đánh giá lớp học trên thiết bị thật, nội dung luyện theo phần thi và chấm thủ công thuộc công việc sau V1.5A.

## V1.5B1 — Luyện nghe và ngữ âm

| Hạng mục | Kết quả |
|---|---|
| Lint, typecheck, build và Vitest | Đạt. 65 Vitest, gồm schema Practice v1, chấm đúng, sai, bỏ trống, đáp án thay thế, giữ transcript ngoài payload mặc định và kiểm tra sự tồn tại của tệp audio |
| Chromium và WebKit | Hồi quy 34 mẫu đạt 143 lượt Chromium và 84 lượt WebKit. Bảy lượt Chromium và bốn lượt WebKit dành cho profile hoặc cấu hình khác được bỏ qua |
| QuizStudy thật | Sáu lượt Chromium và một lượt WebKit đạt. Năm dạng Listening cùng Rhyming Words đi qua editor, giao bài, phát clip chậm, giới hạn nghe và lưu điểm. Dictation chấp nhận biến thể bỏ dấu chấm. Dialogue lưu câu sai 0/1 |
| Đáp án và media | Playwright kiểm tra phản hồi bắt đầu trong Chromium. Payload không có trường đáp án, câu dictation và transcript chưa bật. URL ký lỗi mô phỏng trong Rhyming Words được cấp lại và audio thật phát được |
| Thư viện và migration | Một lượt QuizStudy đạt cho CSV/XLSX, ảnh riêng tư, xuất CSV, lưu trữ từ và xác nhận lesson cũ vẫn đọc được. Migration `20261127022933_vocabulary_archive.sql` được chạy thử trong PostgreSQL nhúng rồi áp dụng trên QuizStudy |

B1 thêm 16 mục có IPA, ví dụ và audio cả hai giọng, nâng tổng lên 36/440. Năm clip Listening dùng nội dung gốc và eSpeak NG offline. Sáu dạng phonics có mẫu soạn, yêu cầu giáo viên kiểm tra bản ghi trước khi xuất bản. Lượt Rhyming Words dùng clip thử tổng hợp và không phải đánh giá ngữ âm ngoài lớp. [Báo cáo độ phủ](VOCABULARY_COVERAGE.md)

Kiểm thử dùng tài khoản và dữ liệu riêng. Giới hạn nghe vận hành trong trình duyệt. Đánh giá thiết bị thật và chất lượng bản ghi ngữ âm trong lớp vẫn chờ.

## V1.5B2 — Reading, Grammar và Lesson Builder · 27/11/2026

| Hạng mục | Kết quả |
|---|---|
| Kiểm tra mã | Lint, typecheck, production build và 70 Vitest đạt. `npm audit --omit=dev` báo 0 advisory. `npm run vocabulary:check` xác nhận báo cáo khớp 440 mục và 194 mục bổ sung. |
| Hồi quy 34 mẫu game | 180 lượt đạt trên Chromium desktop, mobile, tablet và WebKit desktop, iPhone mô phỏng. Bộ chạy tập trung gồm demo, vòng chơi word, puzzle và arcade. |
| Hồi quy điều khiển | 25 lượt đạt sau khi chạy lại focus, tiến độ, chọn thẻ, giảm chuyển động, toàn màn hình và xem lại câu sai. Năm lượt cộng đồng yêu cầu server chưa cấu hình Supabase được bỏ qua. |
| Listening và Phonics trên QuizStudy | Kiểm tra đủ năm Listening và sáu Phonics trên Chromium bằng clip thử. Có ảnh lựa chọn tải lên, xóa EXIF, nhãn trung tính, bảng ghép, vùng tô và cấp lại URL clip. Dictation chạy lại trên WebKit đạt. Bản ghi thử Phonics phục vụ kiểm tra luồng kỹ thuật. |
| Reading trên QuizStudy | Chromium và WebKit đạt. Cả hai câu dùng cùng đoạn văn. Học sinh mở lại đoạn văn ở khung 390 × 844 và nộp 1/2. Sửa đoạn văn nguồn sau khi giao không ảnh hưởng bài làm. HTML và phản hồi bắt đầu không có ghi chú riêng hoặc lời giải. |
| Grammar trên QuizStudy | Chromium và WebKit đạt. Dạng Have got ghi đúng 1/1 cho dạng rút gọn, 0/1 cho dạng sai và chỉ hiện giải thích sau nộp khi bật xem lại. Kiểm tra trên khung 820 × 1180. |
| Giáo án trên QuizStudy | Tạo từ mẫu, thêm/bỏ bước, đổi thứ tự bằng bàn phím và kéo thả Chromium, lưu nháp, reload, nhân bản, trình chiếu, vào/thoát fullscreen và tạo bài giao riêng cho một hoạt động. Kết quả gắn với đúng bước. Giáo viên thứ hai nhận 404. |
| Hồi quy thư viện trên QuizStudy | Sáu lượt Chromium đạt, gồm bốn cấp độ, dùng lại Vocabulary Lesson để tạo bài giao, CSV/XLSX, lưu trữ, media và bộ lọc. |
| Migration | `20261127064352_lesson_builder.sql` qua kiểm tra trên PostgreSQL nhúng với schema và dữ liệu fixture cũ. Kiểm tra schema QuizStudy trước khi áp dụng cho thấy không có dòng lesson xung đột. Sau khi áp dụng, xác nhận migration có trong lịch sử, index mới tồn tại và RLS vẫn bật trên lesson và assignments. |
| Vercel Preview | GitHub checks của PR #7 báo deployment hoàn thành. Khi kiểm tra bằng phiên khách, đường dẫn giáo án yêu cầu đăng nhập Vercel. E2E có đăng nhập chạy trên app cục bộ nối QuizStudy. |

Hai tài khoản QA dùng biệt danh và bài giao tổng hợp. Ảnh Playwright của màn Reading và Presentation nằm trong `output/playwright/v15b2-lesson-final`. Giáo án mẫu kiểm tra đủ năm hoạt động và liên kết từ vựng ở cả bốn cấp độ bằng Vitest.

Trong lượt chạy tổng hợp ban đầu, một số kiểm thử bắt được thay đổi cấu trúc DOM của Player và lỗi focus khi nạp renderer. Bộ hồi quy trên đã chạy lại sau khi sửa cấu trúc. WebKit trên máy Windows thử nghiệm thiếu `AudioContext`, nên nút âm hiệu được vô hiệu hóa. Audio bài nghe qua trình phát HTML đã phát được trong Dictation. Bảng ghép trên WebKit được kiểm tra bằng chọn thẻ, chạm và bàn phím.

Chất lượng IPA, ví dụ, clip tổng hợp và phát âm Phonics cần lượt duyệt của giáo viên. Đánh giá trên phần cứng lớp học và thiết bị thật chưa chạy. Rủi ro khóa bí mật đã lộ tiếp tục là cổng phát hành.

## V1.5B3 — Speaking, Writing và chấm thủ công · 27/11/2026

| Hạng mục | Kết quả |
|---|---|
| Kiểm tra mã | 75 Vitest, lint, typecheck, production build và kiểm tra độ phủ đều đạt. `npm audit --omit=dev` ghi nhận 0 cảnh báo. Audit toàn bộ báo 7 mục moderate trên chuỗi `minimatch` của ESLint. Cùng kết quả xuất hiện khi audit lockfile tại baseline `31831db`. |
| Hồi quy game | 180 lượt đạt cho 34 mẫu trên Chromium desktop, mobile, tablet, WebKit desktop và iPhone mô phỏng. |
| Writing và chấm thủ công | Chromium và WebKit đạt luồng tự lưu nháp, nộp bài, giữ rubric gốc sau sửa nguồn, lưu riêng nhận xét, công bố, sửa điểm từ 20/20 xuống 18/20 và kiểm tra quyền giáo viên thứ hai. Chromium chấm đúng biến thể, câu sai và câu trống. PostgreSQL nhúng xác nhận nộp trùng giữ câu trả lời gốc. |
| Speaking và Storage | Chromium và WebKit đạt upload fixture WAV, chặn tệp giả MIME và quá 2 MB, loại phiên không hợp lệ, tải lại, xóa và chấm trực tiếp. Endpoint phát được kiểm tra với yêu cầu Range và chặn yêu cầu mới sau khi xóa. Fixture WebM Opus, MP4 AAC và MP4 Opus được tạo từ tín hiệu tổng hợp bằng Chromium và qua parser trong Vitest. |
| Duyệt từ vựng | Chromium đạt tạo mục riêng, ghi nhận xét, đổi trạng thái, lọc và hủy trạng thái duyệt sau khi sửa ví dụ. Giáo viên thứ hai không đọc được mục riêng. Báo cáo repo giữ số liệu độ phủ kỹ thuật. |
| Giáo án | Vitest kiểm tra tám bộ mẫu, gồm bốn mẫu Speaking và Writing. Chromium kiểm tra trình chiếu đề hai ảnh, đồng hồ chuẩn bị, chặn giao bài ở bản nháp và tạo assignment khi giáo án đã sẵn sàng. |
| QuizStudy | Ba migration `20261127071851`, `20261127072702` và `20261127111628` đã vào lịch sử. Kiểm tra xác nhận ba bảng mới bật RLS, bucket `practice-voice` ở chế độ riêng tư, và guest và giáo viên bị giới hạn theo quyền trực tiếp đã thiết kế. |

Tổng cộng bảy lượt E2E QuizStudy đạt qua lần chạy lại và ca giáo án kiểm tra riêng. Ba lượt WebKit được skip vì các ca Writing khách quan, duyệt từ vựng và tích hợp giáo án chạy theo profile Chromium. Tất cả dữ liệu kiểm thử là tổng hợp. Kiểm thử microphone vật lý và xác nhận sau đăng nhập trên Vercel Preview vẫn chờ. Ghi âm cho học sinh thật mặc định tắt.

## V1.5C1 — Cambridge Pre A1 Starters · 27/11/2026

| Hạng mục | Kết quả |
|---|---|
| Mã và học liệu | 79 Vitest, lint, typecheck và production build đạt. Vitest kiểm tra cấu trúc, điểm đúng/sai/trống, media đi kèm và dữ liệu gửi tới người làm bài. |
| Practice Mode | Playwright chạy đủ 13 Part với Chromium desktop, mobile, tablet, WebKit desktop và iPhone mô phỏng. Các bài nghe kiểm tra phát media thật. Các Part Speaking kiểm tra thao tác và xác nhận giao diện không yêu cầu microphone. |
| Mock Test Mode | Playwright kiểm tra ba kỹ năng, giữ giới hạn hai lượt nghe khi đổi câu, quay lại câu trước, nộp khi hết giờ, giấu phản hồi đúng/sai trong lượt làm và chạy đủ bốn Part Speaking. |
| Hồi quy và giao diện | Chạy bộ 34 mẫu game và bốn bộ từ vựng. Lượt đầu phát hiện đường dẫn Cambridge mới trùng bộ từ vựng Starters. Bộ Cambridge dùng `/samples/cambridge-starters` sau khi sửa. Ảnh 1920 × 1080 và 390 × 844 của thư viện và các màn tiêu biểu nằm trong `output/playwright/v15c1-screens`. Lượt kiểm tra bàn phím xác nhận Space chọn ghim, Enter sang câu và focus chuyển sang câu hỏi mới. |
| QuizStudy thật | 3 E2E desktop đạt từ bản build chạy localhost. Kiểm tra nhập hoạt động, giao cả ba bài thi thử, lưu 1/20 Listening và 1/25 Reading & Writing, nhận bài Speaking, công bố nhận xét cho đúng phiên học sinh và xuất CSV. Chỉ dùng tài khoản và biệt danh tổng hợp. Đã đóng các bài giao QA. |
| Vercel Preview | [PR #8 dạng draft](https://github.com/Norman-IUH/san-choi/pull/8) dựa trên nhánh V1.5B3. GitHub ghi nhận Vercel Preview Ready cho commit triển khai. Playwright phiên khách được chuyển đến màn đăng nhập Vercel. Kiểm tra giao diện sau xác thực chưa thực hiện. |

Tổng lượt Playwright công khai và hồi quy đạt 265 ca. Năm lượt kiểm tra cấu hình single-teacher bỏ qua vì máy chủ localhost dùng cấu hình QA. Chạy riêng ba ca QuizStudy cũng đạt. Phiên bản này giữ cấu hình và schema QuizStudy hiện tại. Lượt QA tắt ghi âm. Phần Speaking cần giáo viên tham gia. [Đặc tả và giới hạn mô phỏng](STARTERS.md).

## V1.5C2 — Cambridge A1 Movers · 27/11/2026

| Hạng mục | Kết quả |
|---|---|
| Mã và học liệu | 82 Vitest. Lint, typecheck và production build đạt. Các ca mới kiểm tra cấu trúc, điểm đúng/sai/trống, đáp án số tương đương, tệp hình và audio, câu viết chấm tay và việc loại kịch bản giám khảo khỏi dữ liệu công khai. |
| 15 Part và hồi quy | 235 ca Playwright công khai đạt trên Chromium desktop, mobile, tablet, WebKit desktop và iPhone mô phỏng. Phạm vi gồm toàn bộ Movers và Starters, bốn bộ từ vựng và game cơ bản. Năm ca kiểm tra cấu hình single-teacher bỏ qua trong môi trường QA nhiều giáo viên. |
| Mock Test | Xác minh giới hạn hai lượt bắt đầu phát, audio phát thật, lưu lựa chọn khi quay lại, các mốc 25/30/7 phút và tự nộp khi hết giờ trong Playwright. Một lần tự nộp trên QuizStudy trong lượt tua đồng hồ trả lỗi. Player cho nộp lại khi hết giờ và giữ nguyên câu trả lời. |
| QuizStudy · Listening | Nhập và giao bộ đề. Sau khi sửa nguồn, bài giao vẫn lấy câu đầu từ snapshot. Tải lại giữ ghim và lượt nghe. Nộp và lưu 1/25 điểm. |
| QuizStudy · Reading & Writing | Bài giao giữ rubric gốc sau khi sửa nguồn. Lưu 1/33 câu tự động và hai câu viết. Giáo viên chấm 1/2 câu mở, công bố tổng 2/35 và xuất CSV có điểm tự động, thủ công và trạng thái. |
| QuizStudy · Speaking | Làm đủ bốn Part qua link với ghi âm tắt. Giáo viên thấy hướng dẫn riêng, chấm và công bố 15/20 kèm nhận xét. Đã kiểm tra CSV và việc phiên khác không mở được nhận xét. |
| Quyền và giao diện | Giáo viên thứ hai bị chặn ở kết quả và CSV. Ảnh tại `output/playwright/v15c2-screens` ghi nhận sáu màn ở 1920 × 1080 và 390 × 844, không tràn ngang ở các màn đã chụp. |
| Vercel Preview | [Draft PR #8](https://github.com/Norman-IUH/san-choi/pull/8) giữ nhánh và base hiện có. Vercel báo Preview Ready. Phiên Playwright khách được chuyển tới đăng nhập Vercel, nên chưa kiểm tra giao diện sau xác thực trên Preview. E2E chạy ở localhost với QuizStudy thật. |

Tất cả lượt kiểm tra dùng tài khoản và biệt danh tổng hợp. Cấu hình API, schema QuizStudy và thiết lập ghi âm production giữ nguyên. [Ánh xạ Paper-based](CAMBRIDGE_SPEC.md).

## V1.5C3 — Cambridge A2 Flyers · 27/11/2026

| Hạng mục | Kết quả |
|---|---|
| Kiểm tra mã | 85 Vitest, lint, typecheck, production build đạt. Unit test kiểm tra cấu trúc, số câu, audio và tranh, chấm tự động đúng/sai/trống, bài viết tay và quyền truy cập kịch bản giám khảo. |
| Playwright | 260 ca Cambridge và từ vựng đạt trên Chromium desktop, mobile, tablet, WebKit desktop và iPhone mô phỏng sau khi chạy lại ca đồng hồ Safari với mốc hết giờ được so sánh trực tiếp. Năm ca chỉ dành cho cấu hình single-teacher được bỏ qua trên máy chủ QA. Thêm 13 ca demo cơ bản đạt trên desktop. |
| Dashboard, thiết bị và thời gian | Kiểm tra 44 link Part, chín bài thi thử, ba mốc Flyers 25/40/9 phút, hai lượt phát và khôi phục đồng hồ, đáp án, lượt nghe sau tải lại. Tám ảnh desktop và mobile trong `output/playwright/v15c3-screens`; các màn chụp không tràn ngang. |
| QuizStudy · Listening | Nhân bản bộ đề, xuất bản bản nháp rồi giao. Bài giao giữ đề cũ sau khi sửa nguồn. Chặn yêu cầu tự nộp lúc hết giờ trước khi máy chủ nhận. Khi có mạng, tải lại cùng tab giữ bản làm và lưu đúng một lượt với 1/25 điểm. Đã kiểm tra xuất CSV và quyền giáo viên thứ hai. |
| QuizStudy · Reading & Writing | Sửa rubric nguồn sau khi giao. Giữ nguyên rubric snapshot và nội dung truyện qua một phản hồi nộp bài bị ngắt sau khi máy chủ lưu. Tải lại nhận đúng một lượt, hiển thị 1/43 tự động. Giáo viên công bố 3/5 thủ công, tổng 4/48, rồi xuất CSV. |
| QuizStudy · Speaking | Làm đủ bốn Part, kiểm tra hai vai Information Exchange. Kịch bản và đáp án giám khảo thuộc bản riêng của giáo viên. Công bố 15/20 và kiểm tra CSV, quyền chủ bài và quyền nhận xét theo cookie. |
| Preview | [Draft PR #8](https://github.com/Norman-IUH/san-choi/pull/8) giữ nhánh review. GitHub ghi nhận Vercel Preview Ready. Trình duyệt khách được chuyển tới đăng nhập Vercel. Các E2E ứng dụng chạy trên bản build localhost nối QuizStudy thật. |

Bốn E2E QuizStudy đạt qua các lượt chạy xác nhận, gồm ba thành phần Flyers và hồi quy Listening Movers. Lượt QA chỉ dùng dữ liệu tổng hợp và tắt ghi âm. Phiên bản này dùng schema hiện có. [Đặc tả và giới hạn mô phỏng](CAMBRIDGE_SPEC.md).
