# V2.1 Intelligent Personal Edition

Nhánh `feat/v21-intelligent-personal-edition` bắt đầu từ `master` tại `cd512a0`. Mỗi checkpoint dùng fixture cô lập và cần bằng chứng trước khi phát hành.

| Mốc | Phạm vi | Nghiệm thu |
|---|---|---|
| A · Hiệu năng | Đo điều hướng có phiên đăng nhập, tách Auth, truy vấn, truyền tải và hiển thị. Tối ưu các điểm nghẽn đo được. | So sánh cùng kịch bản trước/sau, hướng tới warm p95 < 1.000 ms. Giữ kiểm tra phiên, role và owner. |
| B · Audio tiếng Anh | Giáo viên duyệt Kokoro. Tạo lại audio tích hợp với Emma, Heart, Fable và Michael. [Kiểm kê và giấy phép](V21_AUDIO_AUDIT.md) | Giữ URL cũ và chạy kiểm tra Phonics, Cambridge, trình phát và tệp audio. |
| C · Nhập tài liệu | Nhập DOCX, XLSX, CSV, PDF có lớp chữ, TXT và văn bản dán. Chọn bảng hoặc sheet, ghép cột, sửa bản xem trước và mở editor. | Giáo viên duyệt nội dung và lưu bằng luồng hiện có. Tệp gốc được đọc cục bộ trong trình duyệt. |
| D · AI Activity Studio | Adapter LLM thật có thể đổi provider, nhận prompt/tài liệu/học liệu. Sinh, mở rộng và sửa câu hỏi, giữ bộ sinh theo quy tắc dự phòng. | Kiểm schema, duyệt trước xuất bản, bí mật phía server, quota, rate limit và quyền riêng tư. |
| E · Trải nghiệm giáo viên | Bốn đường tạo bài Manual, AI, Import và Library. Rút ngắn đường tới công cụ và trình chiếu. | Kiểm các đường tạo bài, dashboard, công cụ và trình chiếu trên các màn hình chính. |

Các checkpoint V2.1 chạy cục bộ. Cần phê duyệt riêng trước khi phát sinh chi phí, merge hoặc triển khai Production.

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
