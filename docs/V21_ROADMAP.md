# V2.1 Intelligent Personal Edition

Nhánh `feat/v21-intelligent-personal-edition` bắt đầu từ `master` tại `cd512a0`. Mỗi checkpoint dùng fixture cô lập và cần bằng chứng trước khi phát hành.

| Mốc | Phạm vi | Nghiệm thu |
|---|---|---|
| A · Hiệu năng | Đo điều hướng có phiên đăng nhập, tách Auth, truy vấn, truyền tải và hiển thị. Tối ưu các điểm nghẽn đo được. | So sánh cùng kịch bản trước/sau, hướng tới warm p95 < 1.000 ms. Giữ kiểm tra phiên, role và owner. |
| B · Audio tiếng Anh | Giáo viên duyệt Kokoro. Tạo lại audio tích hợp với Emma, Heart, Fable và Michael. [Kiểm kê và giấy phép](V21_AUDIO_AUDIT.md) | Giữ URL cũ và chạy kiểm tra Phonics, Cambridge, trình phát và tệp audio. |
| C · Nhập tài liệu | Nhập DOCX, XLSX, CSV, PDF có lớp chữ, TXT và văn bản dán. Chọn bảng hoặc sheet, ghép cột, sửa bản xem trước và mở editor. | Giáo viên duyệt nội dung và lưu bằng luồng hiện có. Tệp gốc được đọc cục bộ trong trình duyệt. |
| D · AI Activity Studio | Gemini 3.5 Flash-Lite trong máy phát triển riêng của giáo viên. Tạo, mở rộng, sửa từng câu, chọn gợi ý rồi mở Editor. Giữ bộ tạo theo quy tắc. | Duyệt nội dung trước khi gửi và trước khi xuất bản. Hạn mức theo dự án, kiểm schema và kiểm riêng quyền truy cập. |
| E · Trải nghiệm giáo viên | Hub Tự soạn, AI, Nhập tài liệu và Thư viện. Có lối tắt chỉnh sửa và trình chiếu, khôi phục nội dung trên tab và tùy chọn Ollama. | Kiểm tạo bài, điều hướng, khôi phục và trình chiếu trên desktop, tablet và mobile. |

Các checkpoint V2.1 chạy cục bộ. Cần phê duyệt riêng trước khi phát sinh chi phí, merge hoặc triển khai Production.

## E · Trải nghiệm giáo viên

- **Tạo hoạt động** gom bốn đường vào một trang. Khi AI tắt, ô AI dẫn thẳng đến bộ tạo theo quy tắc. Trên danh sách hoạt động, thao tác **Chỉnh sửa** mở Editor và **Trình chiếu** mở bản đã lưu. Mục **Quản lý lớp** chứa Lớp học, Trực tiếp và Kết quả.
- Editor giữ nội dung soạn trên cùng tab, theo tài khoản và mẫu. Bài đã lưu liên kết bản nháp với phiên bản đang chỉnh sửa. Nhập tài liệu và AI có nút **Tiếp tục soạn** sau khi tải lại. Lưu thành công sẽ dọn bản trên tab. Dữ liệu trình duyệt bị xóa hoặc tab kết thúc thì bản chưa lưu có thể mất. Đường dẫn media được giữ, URL ký không được lưu trong bản trên tab.

### Quyết định AI cho RC

| Lựa chọn | Đánh giá cho lớp học |
|---|---|
| Gemini Free | Mô hình có lượt miễn phí theo dự án. Giữ adapter cục bộ cho giáo viên trưởng thành. Điều khoản hạn chế tích hợp vào ứng dụng dành cho người dưới 18 tuổi, và dữ liệu Free tier có thể được dùng để cải thiện dịch vụ. Gemini tắt trên hosted. [Điều khoản](https://ai.google.dev/gemini-api/terms) · [Giá](https://ai.google.dev/gemini-api/docs/pricing) |
| Ollama + Qwen3 4B | Qwen3 4B dùng Apache 2.0, không thu phí API khi chạy bằng máy giáo viên. Bản Q4 của Ollama khoảng 2,5 GB tải xuống, cần thêm RAM và tài nguyên tính toán. Adapter chỉ gọi địa chỉ loopback cố định. Giữ mặc định tắt, chưa đo chất lượng và tốc độ suy luận thật trên thiết bị lớp. [Giấy phép Qwen](https://huggingface.co/Qwen/Qwen3-4B/blob/main/LICENSE) · [Mô hình Ollama](https://ollama.com/library/qwen3:4b) · [Chạy cục bộ](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features) |
| GroqCloud Free | Có hạn mức miễn phí và JSON Schema cho GPT-OSS 20B (Apache 2.0). Điều khoản yêu cầu người dùng dịch vụ từ 18 tuổi và dự liệu việc ứng dụng khách có người dùng nhỏ tuổi, với nghĩa vụ tuân thủ do chủ ứng dụng chịu. Có thể xem xét API chỉ dành cho giáo viên trưởng thành và học liệu tổng hợp. Cần xác nhận tài khoản Free, cấu hình lưu giữ và nghĩa vụ dữ liệu trước khi kết nối. [Điều khoản mục 2 và 6](https://console.groq.com/docs/legal/services-agreement) · [Hạn mức](https://console.groq.com/docs/rate-limits) · [Structured outputs](https://console.groq.com/docs/structured-outputs) · [Dữ liệu](https://console.groq.com/docs/your-data) · [Giấy phép GPT-OSS](https://huggingface.co/openai/gpt-oss-20b/blob/main/LICENSE) |
| Cloudflare Workers AI Free | Có 10.000 Neurons/ngày trên Workers Free, vượt ngưỡng thì yêu cầu thất bại. Workers AI có GPT-OSS 20B và cam kết không lưu nội dung suy luận phi trạng thái theo điều kiện dịch vụ. Điều khoản yêu cầu chủ ứng dụng có quyền gửi nội dung và tự xác nhận nghĩa vụ tuân thủ. Có thể xem xét cho giáo viên dùng học liệu tổng hợp sau khi xác nhận tài khoản Free và cấu hình dịch vụ. [Giá](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Model](https://developers.cloudflare.com/workers-ai/models/gpt-oss-20b/) · [Dữ liệu](https://developers.cloudflare.com/workers-ai/platform/data-usage/) · [Điều khoản mục 2 và 7](https://www.cloudflare.com/terms/) |

Để thử Ollama, cấu hình cả tiến trình Ollama và app với `OLLAMA_NO_CLOUD=1`, giữ Ollama tại `127.0.0.1:11434` và cài model `qwen3:4b`. Đặt `AI_STUDIO_LOCAL_PROVIDER=ollama` trong app phát triển riêng dành cho giáo viên và dùng cấu hình Supabase loopback ở mục D. Kiểm tra log Ollama báo cloud đã tắt. Adapter dùng schema và quota hiện có, timeout 60 giây. Khi máy không sẵn sàng, dùng **Tạo hoạt động nhanh**. [Ollama FAQ](https://docs.ollama.com/faq) · [Structured outputs](https://docs.ollama.com/capabilities/structured-outputs)

### Cổng phát hành V2.1

- **Chuẩn bị production, chờ phê duyệt.** Groq Console xác nhận Free là gói hiện tại và Global ZDR bật, bao gồm Inference APIs. Production dùng SanChoi-Staging đang phục vụ, với đúng UID giáo viên, `APP_URL` chính thức và một secret Groq chỉ trong scope Production. Preview thường giữ nguyên cách ly và từ chối backend production trong AI Studio. [Groq Data Controls](https://console.groq.com/settings/data-controls)

1. **Xác nhận đích và backup.** Production hiện là `dpl_FXcibrfoDptiMJuDjwQcdsSreUYM` tại commit `cd512a0`. Chụp lại alias, backup DB/Auth/Storage đã mã hóa và ghi nhận cách phục hồi. Đã đối chiếu chỉ đọc 18 migration trên SanChoi-Staging với repo. Schema `private` và quyền `USAGE` của `service_role` có sẵn, bảng và RPC quota chưa tồn tại. Giữ nguyên tài khoản giáo viên, dữ liệu hiện có và toàn bộ QuizStudy.
2. **Áp đúng một migration sau phê duyệt.** Dùng CLI v3 `supabase db push --remote=wyxdlrozijpftsfhcifo --dry-run --skip-vault`. Chỉ tiếp tục nếu dry run liệt kê duy nhất `20261204090000_ai_studio_quota.sql`. Áp cùng lệnh bỏ `--dry-run`. Kiểm tra bảng có RLS, `service_role` được gọi RPC và `anon`/`authenticated` bị từ chối. Không seed, đổi khóa hoặc chạy migration khác.
3. **Tạo ứng viên chưa nhận traffic.** Chọn đúng commit đã duyệt, triển khai Production ở `sin1` với `vercel deploy --prod --skip-domain`. Dùng `GROQ_API_KEY` loại Sensitive chỉ trong Production. Sau khi quota và tài khoản đạt, bật `AI_STUDIO_GROQ_FREE_ZDR_CONFIRMED=1` và `AI_STUDIO_GROQ_PRODUCTION_ENABLED=1` cho cấu hình ứng viên. Giữ `APP_URL` chính thức để link và Auth callback giữ nguyên. Xác minh URL bất biến được Vercel Authentication bảo vệ và domain chính vẫn phục vụ deployment cũ. [Staged deployment](https://vercel.com/changelog/stage-and-manually-promote-deployments-to-production) · [Deployment Protection](https://vercel.com/docs/deployment-protection)
4. **Smoke test có kiểm soát.** Chủ dự án đăng nhập tài khoản giáo viên hiện tại bằng mật khẩu trên URL ứng viên. Kiểm chặn khách, quyền giáo viên, tạo một lượt gợi ý từ học liệu tổng hợp, duyệt câu hỏi và trình chiếu. Lần gọi AI chỉ ghi vào bộ đếm quota. Nếu đã duyệt thử lưu, dùng một bản nháp riêng tổng hợp có nhãn QA, giữ nguyên bài cũ và ghi lại ID. Chỉ dùng dữ liệu tổng hợp, giữ ghi âm tắt. Đo warm p95 theo tuyến với phiên giáo viên và đối chiếu ngưỡng 1.000 ms. Không nới Auth allowlist, dùng và chia sẻ bypass, hoặc chạy browser suite có ghi dữ liệu production ngoài phạm vi đã duyệt.
5. **Promote và rollback.** Chỉ chuyển domain đến đúng deployment đã qua smoke test theo phạm vi chủ dự án duyệt. Nếu cổng nào lỗi thì giữ domain trên bản hiện tại. Nếu lỗi sau chuyển traffic, rollback về deployment tương thích vừa ghi nhận, giữ nguyên backend và migration additive. Có thể tắt riêng Groq bằng cấu hình Production và redeploy có kiểm soát. Kiểm lại đăng nhập, URL chia sẻ và phiên bản audio sau rollback. Không đảo SQL hoặc khôi phục đè dữ liệu đang phục vụ. [Vercel rollback](https://vercel.com/docs/deployments/promoting-a-deployment#instant-rollback)

- **Preview đã xác minh.** Runtime `86b6660` trên `feat/v21-intelligent-personal-edition` chạy ở `sin1`, có Vercel Authentication và không có cấu hình DB hoặc AI. Vercel yêu cầu lần deploy đầu tiên của project mới là Production, nên `san-choi-v21-qa` được để trống và Preview dùng project hiện có. Cả hai dự án Supabase Free đang hoạt động. Preview thường cần DB QA khác để chạy luồng có đăng nhập. Kế hoạch đo có backend hiện hành chỉ áp dụng cho ứng viên Production được duyệt. [Preview](https://san-choi-git-feat-v21-intelligent-personal-edition-norman22.vercel.app/) · [Kết quả kiểm thử](TEST_RESULTS.md#v21-rc--groq-và-tương-thích-phát-hành--04122026)
- **Groq trước, Cloudflare dự phòng.** Dashboard Groq xác nhận Free và GPT-OSS 20B có 30 yêu cầu/phút, 1.000/ngày, 8.000 token/phút, 200.000/ngày. Đợt Preview đầu xác minh Free và thử bằng dữ liệu tổng hợp. ZDR đã được xác minh lại ở đợt chuẩn bị Production. Cloudflare Workers Free có 10.000 Neurons/ngày và suy luận phi trạng thái theo cam kết lưu giữ, đủ điều kiện để xem xét riêng nếu Groq không còn phù hợp. [Groq Data Controls](https://console.groq.com/settings/data-controls) · [Groq hạn mức](https://console.groq.com/docs/rate-limits) · [Cloudflare giá](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Cloudflare dữ liệu](https://developers.cloudflare.com/workers-ai/platform/data-usage/)
- **Cấu hình QA.** Dùng project Vercel riêng, Preview ở `sin1` có Vercel Authentication, Supabase QA riêng, tài khoản tổng hợp và `TEACHING_MODE=single`. Đặt `APP_URL` đúng URL deployment hoặc branch do Vercel cấp. Sau khi xác minh quota, chuyển khóa Groq mới bằng kho secret Preview, đặt `AI_STUDIO_PREVIEW_SUPABASE_REF` đúng project QA và `AI_STUDIO_GROQ_FREE_ZDR_CONFIRMED=1`. Giáo viên duyệt đoạn trích trước khi gửi và câu hỏi trước khi tạo bài. Adapter từ chối hai project Supabase hiện có, môi trường ngoài Preview, origin khác và UID khác. Gemini hosted giữ tắt. Khi thiếu điều kiện, dùng **Tạo hoạt động nhanh**.
- **Migration.** `20261204090000_ai_studio_quota.sql` thêm một bảng private và một RPC chỉ dành cho `service_role`. Cần áp dụng đúng thứ tự trên QA trước khi bật AI. Luồng AI tắt không gọi RPC. Local xác minh RLS, hạn mức và chu kỳ quota. Chỉ dry run và áp lên đích đã được phê duyệt, sau khi đối chiếu lịch sử và backup.
- **Audio và rollback.** URL phát audio tích hợp thêm `?v=v21-kokoro-1` để trình duyệt lấy bản Kokoro mới dù cache đường dẫn cũ. Path gốc trong dữ liệu, snapshot, upload và MIME giữ tương thích. Tắt AI bằng cấu hình Preview và redeploy; rollback app về deployment trước đó trên đúng môi trường, giữ migration additive tại chỗ. Kiểm phiên QA, snapshot cũ và audio legacy sau rollback. Không đảo SQL hoặc ghi đè dữ liệu.
- Còn cần nghiệm thu có DB QA cô lập. Kiểm đăng nhập, tạo/sửa/lưu/trình chiếu, phục hồi bản nháp, import, audio, AI và fallback bằng dữ liệu tổng hợp. Giữ cờ ghi âm tắt.
- Lặp benchmark warm navigation ở Singapore qua phiên giáo viên trên Preview. Báo p95 và số mẫu theo tuyến, tách lượt cold. Dùng cùng kịch bản checkpoint A, bổ sung hub tạo bài, chỉnh sửa và trình chiếu với thư viện tổng hợp có dữ liệu. Điều tra Auth, DB và RSC khi warm p95 vượt 1.000 ms. Số đo loopback chưa xác nhận p95 hosted.

## D · AI Activity Studio

- Mở **Tạo hoạt động → AI Activity Studio**. Chọn yêu cầu, tài liệu, danh sách từ hoặc giáo án. Duyệt trích đoạn, chọn CEFR, kỹ năng, mẫu, độ khó, ngôn ngữ và 1–12 câu. Có thể đưa câu tương thích từ giáo án vào bản duyệt để sửa. Chấp nhận hoặc bỏ từng gợi ý, sau đó mở Editor với mặc định riêng tư. Bản gốc trong giáo án giữ nguyên.
- Gemini 3.5 Flash-Lite có giá đầu vào và đầu ra $0 trong Free tier với dự án đủ điều kiện, và Việt Nam nằm trong danh sách khu vực hỗ trợ. Hạn mức thực tế theo dự án trong AI Studio. Google có thể dùng dữ liệu Free tier để cải thiện sản phẩm và có thể cho người đánh giá xem dữ liệu. Chỉ dùng nội dung công khai hoặc tổng hợp đã rà soát. [Giá Gemini](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite) · [Khu vực](https://ai.google.dev/gemini-api/docs/available-regions) · [Điều khoản](https://ai.google.dev/gemini-api/terms) · [Hạn mức](https://ai.google.dev/gemini-api/docs/rate-limits)
- Điều khoản Gemini giới hạn ứng dụng có người dùng dưới 18 tuổi. Adapter Gemini chỉ bật cho phiên phát triển cục bộ dành riêng cho giáo viên trưởng thành. Cấu hình `TEACHING_MODE=single`, `APP_URL` và Supabase đều dùng loopback, có migration `20261204090000_ai_studio_quota.sql` trên DB cô lập. Xác nhận dự án Gemini Free không gắn billing trước khi đặt `AI_STUDIO_GEMINI_FREE_CONFIRMED=1`. Đưa `GEMINI_API_KEY` vào môi trường riêng của tiến trình và chạy `npm run dev -- --hostname 127.0.0.1`. [Điều khoản về độ tuổi](https://ai.google.dev/gemini-api/terms#age-requirements)
- Mỗi DB AI Studio giới hạn 2 yêu cầu/phút, 12 yêu cầu và 72.000 đơn vị token dự trù mỗi ngày theo giờ Pacific. Mỗi lần tối đa 12.000 đơn vị dự trù, dựa trên byte UTF-8, overhead và giới hạn output của adapter. Model timeout 18 giây. Yêu cầu hết hạn, nội dung thiếu hoặc lỗi hoặc 429 quay về trạng thái để giáo viên có thể dùng **Tạo hoạt động nhanh**.Tệp, ghi chú riêng, kết quả và media học sinh không được gửi. [Kết quả kiểm thử](TEST_RESULTS.md#v21-d--ai-activity-studio--04122026)

## C · Nhập tài liệu

- Mở **Tạo hoạt động → Nhập tài liệu**, chọn mẫu, ghép cột và bấm **Xem trước nội dung**. Sửa hoặc bỏ các dòng lỗi trước khi chuyển vào trình soạn. Hỗ trợ Flashcards, Match Up, Quiz, Type the Answer và Reading trắc nghiệm. Hoạt động mới mặc định riêng tư.
- Bảng từ vựng có thể dùng cột `word`, `meaning`, `example`, `ipa`. Trắc nghiệm có thể dùng `question`, `answer`, `options` hoặc cột `A`–`D`. Văn bản dán/TXT hỗ trợ cặp cách bằng `|`, hoặc các khối có `Question:`, `A.`, `B.` và `Answer:`. Có thể thêm `Passage:` trước các câu hỏi.
- Tệp tối đa 4 MiB. Mỗi hoạt động nhận tối đa 60 dòng và 26 cột. PDF tối đa 30 trang, cần lớp chữ. Với bố cục nhiều cột, rà lại thứ tự câu khi xem trước. Đoạn đọc dài tối đa 3.000 ký tự theo schema Editor. [Kết quả kiểm thử](TEST_RESULTS.md#v21-c--nhập-tài-liệu--04122026)

## A · Điều hướng

Đo bằng hai bản `next build` + `next start`, cùng fixture loopback và Chromium desktop 1366×768. Mỗi tuyến có một lượt làm nóng và 20 lượt đo. Chrome mô phỏng 70 ms độ trễ client, 2 MB/s tải xuống và 750 KB/s tải lên. Fixture mô phỏng 180 ms mỗi lần Auth, 120 ms mỗi lần đọc hồ sơ và 150 ms mỗi truy vấn khác. Timestamp bắt đầu tại sự kiện bấm và dừng ở frame đầu tiên thấy tiêu đề đúng tuyến. RSC TTFB gồm độ trễ truyền tải cùng thời gian máy chủ đến byte đầu. Tổng thời lượng của các lời gọi fixture có thể chồng lấp.

```powershell
$env:SANCHOI_NAVIGATION_REPORT = 'output/navigation-v21/after.json'
node scripts/randomizer-e2e.mjs --single-teacher
Remove-Item Env:SANCHOI_NAVIGATION_REPORT
```

Chạy cùng lệnh trên `cd512a0` với hai script đo của checkpoint A để tái tạo baseline. Dùng checkout riêng, các cổng loopback 3052 và 3054, cùng môi trường trình duyệt. Số đo này đại diện fixture cục bộ. Cần đo riêng trên một môi trường hosted được phê duyệt trước khi xác nhận p95 Production.

### Kết quả trước và sau

| Tuyến warm | p50 trước → sau | p95 trước → sau | Số lượt Auth p95 trong khoảng đo |
|---|---:|---:|---:|
| Hoạt động | 681 → 681 ms | 697 → 698 ms | 2 → 2 |
| Công cụ lớp học | 680 → 530 ms | 700 → 546 ms | 2 → 2 |
| Màn hình lớp học | 485 → 488 ms | 497 → 505 ms | 2 → 1 |
| Sơ đồ lớp học | 484 → 484 ms | 497 → 496 ms | 2 → 1 |

- Danh mục công cụ hiển thị sớm hơn 154 ms ở p95 nhờ tải danh sách lớp qua Suspense sau cổng giáo viên. Next prefetch phần khung loading cho tuyến này. Danh mục nhiều link dùng điều hướng khi bấm để tránh đợt prefetch các trang giáo viên.
- Hai màn công cụ gọi `account(true)` từ layout và page. React.cache chia sẻ kết quả đã xác thực trong một lần render. Giữ `getClaims` ở proxy, `getUser` và kiểm role ở server, owner filter và RLS. Không dùng cache chung cho dữ liệu riêng tư.
- Hoạt động lọc theo owner và chỉ lấy bốn cột thư mục cần thiết. Hai truy vấn danh sách vẫn song song và giữ số đếm chính xác. Fixture có danh sách rỗng nên chưa đo được lợi ích khi thư viện lớn.
- Màn hình lớp học tải bộ đếm, bảng điểm, gọi tên và xúc xắc khi dùng. Tổng dung lượng JS entry của tuyến trong manifest Turbopack giảm **192.340 → 163.226 byte** (15,1%). Đây là dung lượng trước nén. P95 điều hướng của tuyến tăng 8 ms trong lượt đo này.
- Trên baseline, RSC TTFB p95 nằm trong khoảng 71–203 ms và khoảng từ byte đầu đến khi stream kết thúc là 408–482 ms. Khoảng này chứa cả thời gian server đợi Auth và DB. Phần từ khi nhận xong RSC đến khi thấy tiêu đề là 17–25 ms. Sau tối ưu, ba tuyến có mẫu RSC đầy đủ ghi TTFB 71–204 ms, thời gian stream 408–490 ms và phần sau khi nhận RSC 17–19 ms. Công cụ lớp học đã hiển thị tiêu đề trước khi ghi nhận response RSC hoàn tất trong phép đo mới.

Không áp migration hay index. Bốn p95 sau tối ưu đều dưới 1.000 ms trên fixture. Số đo hosted, query plan trên dữ liệu thực và độ trễ lớp học chưa được xác minh.
