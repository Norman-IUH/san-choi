# Đối chiếu Release Candidate V1.9

Baseline cục bộ `a698644`. `master` tại `fb3ebda` là tổ tiên, với 81 commit trên nhánh tính năng ở baseline. Thư mục có 17 migration. Kho từ có 444 mục và 1.784 MP3 từ, ví dụ và hội thoại. Phonics và Cambridge có clip riêng.

| Phạm vi | Mã và kiểm thử đối chiếu |
|---|---|
| V1.1–V1.2 · Auth, hoạt động, thư mục, bài giao và kết quả | `lib/supabase.ts`, `app/activities`, `app/play`, `app/results`, `tests/database.test.ts`, `foundation.spec.ts`, `teacher.spec.ts`, `session-security.spec.ts` |
| V1.3–V1.4D · 34 mẫu và media | Registry, schema, scoring, Player và 34 ảnh gameplay. `game.test.ts`, `demo.spec.ts`, các spec Word, Puzzle, Arcade và Game Shell |
| V1.5–V1.5C3 · Kho từ, kỹ năng và Cambridge | `app/library`, `app/samples/cambridge*`, các bài test Practice, Assessment và Cambridge |
| V1.6A–V1.6C · PDF, QR, XLSX, lớp và Realtime | `app/teaching/print`, `app/classrooms`, `app/live`, `teaching-tools.spec.ts`, `classroom-hosted.spec.ts`, `live-hosted.spec.ts`, PGlite |
| V1.7 · 15 công cụ lớp | `ClassroomToolsCatalog.tsx`, các spec Randomizer/Classroom, fixture loopback và PGlite |
| V1.8 · Nội dung và quy trình giáo viên | `vocabulary:check`, các test Cambridge Bộ 2, English Learning, Pronunciation, Phonics và Vocabulary Management |

Đối chiếu này xác nhận nơi triển khai và tồn tại ca kiểm thử. Kết quả chạy lại và phạm vi chưa nghiệm thu được cập nhật trong [TEST_RESULTS](TEST_RESULTS.md).

## Lỗi đã sửa

1. Bộ lọc hoạt động và cộng đồng đổi dấu gạch nối và dấu nháy trong tên thành khoảng trắng trước khi truy vấn, nên không tìm được dạng gốc như `T-shirt`. Hai trang dùng chung cách chuẩn hóa NFC và giữ dấu câu cần thiết. PGlite xác minh kết quả `ILIKE` và bộ lọc loại ký hiệu wildcard do người dùng nhập.
2. Thanh điều hướng hẹp từng cắt các mục bên phải trong vùng cuộn. Bố cục ba cột giữ đủ các điểm đến trên màn hẹp.
3. Liên kết bỏ qua điều hướng cần đích nhận focus. Playwright xác nhận Enter chuyển focus đến nội dung chính.
4. Nút cấp độ hiện tại của từ điển có chữ sáng trên nền sáng. Màu mới dùng màu chữ chính và qua kiểm tra tỷ lệ tương phản 4,5:1.
5. Nút thử lại của error boundary dùng `retry` của Next.js để lấy lại nội dung server. Dashboard có trạng thái đang tải và đường dẫn xóa bộ lọc hoặc chọn mẫu khi danh sách trống.
6. Luồng cấp lại URL media của activity từng kiểm tra chủ sở hữu và allowlist mà thiếu bước `account(true)` như các thao tác giáo viên khác. Giờ kiểm tra thêm vai trò và vẫn đối chiếu chủ sở hữu.
7. Phản hồi upload media chứa URL có chữ ký chưa ghi rõ `private, no-store`. Đã đặt chính sách cache cho phản hồi có URL.
8. Callback Auth thất bại chưa ghi rõ `private, no-store`. Đã áp dụng chính sách của nhánh thành công cho cả hai trường hợp.
9. Danh sách tham gia trên màn hẹp có thể bị đóng khi hydrate nếu người dùng chạm sớm. Trình duyệt giữ trạng thái `<details>` vừa chọn. Kiểm thử trì hoãn JavaScript, chạm trước khi hydrate rồi nhập danh sách trên Chromium và WebKit.

V1.9B chạy 25 ca theo profile trên năm cấu hình, 20 đạt và năm ca cần server chưa cấu hình Supabase được bỏ qua trong fixture có Auth. Chụp 35 ảnh ở bảy màn chính. [Ảnh trước](../output/playwright/v19-ui-before) · [Ảnh sau](../output/playwright/v19-ui)
