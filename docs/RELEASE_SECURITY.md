# Bảo mật và quyền riêng tư V1.9.1 RC2

| Phạm vi | Bằng chứng cục bộ |
|---|---|
| Auth | `account(true)` kiểm tra người dùng qua Auth, allowlist ở chế độ Single Teacher và vai trò profile. `authenticate` chặn đăng ký và Google trong chế độ này. Callback chỉ dùng đích cố định. Phản hồi cả thành công và thất bại của callback đều đặt `private, no-store`. |
| Activity, Classroom, Results | `tests/database.test.ts` kiểm tra chủ sở hữu, người dạy khác, vai trò học sinh và `anon`. Trang kết quả yêu cầu đăng nhập và trả chính sách chặn iframe trong Playwright. Các route CSV/XLSX/PDF riêng kiểm tra phiên và trả `private, no-store`. |
| Media và Storage | Tải tệp yêu cầu giáo viên, kiểm tra origin, kích thước và loại tệp từ nội dung. Phản hồi có signed URL đặt `private, no-store`. Xin lại URL của activity yêu cầu giáo viên và cùng chủ sở hữu. Bài giao kiểm tra phiên, hạn, trạng thái hoàn thành và quyền học sinh, trước và sau khi ký. URL đã phát vẫn còn hiệu lực đến TTL. |
| Nộp bài, Poll và Live | Server kiểm tra snapshot, mã và phiên trước thao tác. Admission của lớp dùng scope HMAC theo mạng tin cậy, lớp, bài/phòng và mã. Nộp bài và bỏ phiếu áp dụng scope theo phiên hoặc người bỏ phiếu đã xác minh. Cookie giả không tạo bucket hoặc phiếu. Đọc phòng Poll kiểm tra allowlist giống Live Classroom. Realtime broadcast chỉ mang tín hiệu refresh, dữ liệu trả qua server sau kiểm quyền. |
| Dữ liệu gửi trình duyệt | Các trình chơi được chấm dùng projection riêng, và bài Cambridge riêng tư bị từ chối ở resource/embed. Transcript luyện hội thoại chỉ hiện theo thiết lập explicit của giáo viên. Demo công khai có thể chấm tại trình duyệt. |
| XSS, injection và xuất file | Các bề mặt đã xem render văn bản qua React và dùng truy vấn tham số hoặc UUID/schema. Soát chính sách `nosniff`, `frame-ancestors` và `no-referrer`. CSV thoát dấu nháy và tiền tố công thức, XLSX dùng kiểu cell riêng. Kiểm thử này không tương đương pentest toàn hệ thống. |
| Dependency | Cập nhật `typescript-eslint` lên 8.74.0 trong phạm vi tương thích của ESLint config, kéo `minimatch` 11.0.9. Audit runtime và toàn bộ dev tree đều báo 0 tại thời điểm kiểm tra. Không dùng `audit fix --force`. |

## Điều kiện phát hành

PGlite xác minh `anon` không có quyền gọi RPC công khai của ứng dụng. Role `authenticated` có đúng ba RPC roster cần dùng, vẫn qua kiểm tra chủ sở hữu. RPC dịch vụ chỉ cho `service_role`. Trong QuizStudy, truy vấn catalog chỉ đọc xác nhận event trigger `public.rls_auto_enable()` vẫn cấp `EXECUTE` cho `anon` và `authenticated`. Advisor cũng báo Leaked Password Protection và một bảng RLS chưa có policy (`INFO`). Kết quả của QuizStudy không thay thế Advisor của staging. Cấu hình, khóa và tài khoản QuizStudy được giữ nguyên. [Advisor 0028](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable) · [Advisor 0029](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable) · [Bảo vệ mật khẩu](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)

Secret Key từng lộ là rủi ro còn mở. Staging và production cần thông tin xác thực riêng. Auth signup, Storage, signed URL và socket thật cần nghiệm thu trên staging. Hai cờ ghi âm giữ tắt.

## Vòng đời dữ liệu học sinh

1. Giáo viên chọn thời hạn lưu cho bảng điểm, báo cáo xuất, file backup và media, rồi ghi ngày rà lại. Dùng workspace giáo viên, mã cá nhân và dữ liệu lớp tối thiểu. Báo cáo PDF/XLSX được tạo theo phạm vi lớp hoặc học sinh qua tài khoản chủ sở hữu. Khi cần gửi phụ huynh, xuất từng học sinh và chia sẻ riêng.
2. Cuối kỳ, lưu trữ lớp/học sinh để chặn truy cập cũ. Lưu trữ học sinh thu hồi mã và phiên, giữ lịch sử để giáo viên còn xuất được báo cáo trước khi xác nhận xóa.
3. Khi đến hạn xóa, rà quyền chủ sở hữu, xuất phần cần giữ theo chính sách, rồi dùng xác nhận `XÓA` đối với học sinh đã lưu trữ. Xóa kéo theo thành viên lớp, người nhận, lượt làm định danh, chấm thủ công, người chơi Live và phiếu theo lớp. Bài làm ẩn danh cũ không tự gắn với học sinh; tìm riêng bằng bài giao nếu có yêu cầu.
4. Dữ liệu từng có ghi âm có hai nơi lưu. Xóa clip của học sinh ở trang kết quả trước khi xóa hồ sơ. Công cụ dọn ghi âm trên trang kết quả kiểm tra clip hết hạn và object mồ côi cũ. Xóa bản xuất độc lập và để backup hết hạn theo lịch riêng. Nhật ký thao tác chỉ ghi số lượng, ngày và người duyệt.

Tham chiếu chính sách [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) và [Storage Access Control](https://supabase.com/docs/guides/storage/security/access-control).
