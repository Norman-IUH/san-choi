# V2.1 Intelligent Personal Edition

Nhánh `feat/v21-intelligent-personal-edition` bắt đầu từ `master` tại `cd512a0`. Mỗi checkpoint dùng fixture cô lập và cần bằng chứng trước khi phát hành.

| Mốc | Phạm vi | Nghiệm thu |
|---|---|---|
| A · Hiệu năng | Đo điều hướng có phiên đăng nhập, tách Auth, truy vấn, truyền tải và hiển thị. Tối ưu các điểm nghẽn đo được. | So sánh cùng kịch bản trước/sau, hướng tới warm p95 < 1.000 ms. Giữ kiểm tra phiên, role và owner. |
| B · Audio tiếng Anh | Giáo viên duyệt Kokoro. Tạo lại audio tích hợp với Emma, Heart, Fable và Michael. [Kiểm kê và giấy phép](V21_AUDIO_AUDIT.md) | Giữ URL cũ và chạy kiểm tra Phonics, Cambridge, trình phát và tệp audio. |
| C · Nhập tài liệu | Nhập DOCX, XLSX, CSV, PDF có lớp chữ, TXT và văn bản dán. Chọn bảng hoặc sheet, ghép cột, sửa bản xem trước và mở editor. | Giáo viên duyệt nội dung và lưu bằng luồng hiện có. Tệp gốc được đọc cục bộ trong trình duyệt. |
| D · AI Activity Studio | Gemini 3.5 Flash-Lite trong máy phát triển riêng của giáo viên. Tạo, mở rộng, sửa từng câu, chọn gợi ý rồi mở Editor. Giữ bộ tạo theo quy tắc. | Duyệt nội dung trước khi gửi và trước khi xuất bản. Hạn mức theo dự án, kiểm schema và kiểm riêng quyền truy cập. |
| E · Trải nghiệm giáo viên | Bốn đường tạo bài Manual, AI, Import và Library. Rút ngắn đường tới công cụ và trình chiếu. | Kiểm các đường tạo bài, dashboard, công cụ và trình chiếu trên các màn hình chính. |

Các checkpoint V2.1 chạy cục bộ. Cần phê duyệt riêng trước khi phát sinh chi phí, merge hoặc triển khai Production.

## D · AI Activity Studio

- Mở **Tạo hoạt động → AI Activity Studio**. Chọn yêu cầu, tài liệu, danh sách từ hoặc giáo án. Duyệt trích đoạn, chọn CEFR, kỹ năng, mẫu, độ khó, ngôn ngữ và 1–12 câu. Có thể đưa câu tương thích từ giáo án vào bản duyệt để sửa. Chấp nhận hoặc bỏ từng gợi ý, sau đó mở Editor với mặc định riêng tư. Bản gốc trong giáo án giữ nguyên.
- Gemini 3.5 Flash-Lite có giá đầu vào và đầu ra $0 trong Free tier với dự án đủ điều kiện, và Việt Nam nằm trong danh sách khu vực hỗ trợ. Hạn mức thực tế theo dự án trong AI Studio. Google có thể dùng dữ liệu Free tier để cải thiện sản phẩm và có thể cho người đánh giá xem dữ liệu. Chỉ dùng nội dung công khai hoặc tổng hợp đã rà soát. [Giá Gemini](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite) · [Khu vực](https://ai.google.dev/gemini-api/docs/available-regions) · [Điều khoản](https://ai.google.dev/gemini-api/terms) · [Hạn mức](https://ai.google.dev/gemini-api/docs/rate-limits)
- Điều khoản Gemini giới hạn ứng dụng có người dùng dưới 18 tuổi. Adapter Gemini chỉ bật cho phiên phát triển cục bộ dành riêng cho giáo viên trưởng thành. Cấu hình `TEACHING_MODE=single`, `APP_URL` và Supabase đều dùng loopback, có migration `20261204090000_ai_studio_quota.sql` trên DB cô lập. Xác nhận dự án Gemini Free không gắn billing trước khi đặt `AI_STUDIO_GEMINI_FREE_CONFIRMED=1`. Đưa `GEMINI_API_KEY` vào môi trường riêng của tiến trình và chạy `npm run dev -- --hostname 127.0.0.1`. [Điều khoản về độ tuổi](https://ai.google.dev/gemini-api/terms#age-requirements)
- Mỗi DB AI Studio giới hạn 2 yêu cầu/phút, 12 yêu cầu và 72.000 đơn vị token dự trù mỗi ngày theo giờ Pacific. Mỗi lần tối đa 12.000 đơn vị dự trù, dựa trên byte UTF-8, overhead và giới hạn output của adapter. Model timeout 18 giây. Yêu cầu hết hạn, nội dung thiếu hoặc lỗi hoặc 429 quay về trạng thái để giáo viên có thể dùng **Tạo hoạt động nhanh**. Tệp, ghi chú riêng, kết quả và media học sinh không được gửi. [Kết quả kiểm thử](TEST_RESULTS.md#v21-d--ai-activity-studio--04122026)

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
