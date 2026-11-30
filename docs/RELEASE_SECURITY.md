# Bảo mật và quyền riêng tư V1.9

| Phạm vi | Bằng chứng cục bộ |
|---|---|
| Auth | `account(true)` kiểm tra người dùng qua Auth, allowlist ở chế độ Single Teacher và vai trò profile. `authenticate` chặn đăng ký và Google trong chế độ này. Callback chỉ dùng đích cố định. Phản hồi cả thành công và thất bại của callback đều đặt `private, no-store`. |
| Activity, Classroom, Results | `tests/database.test.ts` kiểm tra chủ sở hữu, người dạy khác, vai trò học sinh và `anon`. Trang kết quả yêu cầu đăng nhập và trả chính sách chặn iframe trong Playwright. Các route CSV/XLSX/PDF riêng kiểm tra phiên và trả `private, no-store`. |
| Media và Storage | Tải tệp yêu cầu giáo viên, kiểm tra origin, kích thước và loại tệp từ nội dung. Phản hồi có signed URL đặt `private, no-store`. Xin lại URL của activity yêu cầu giáo viên và cùng chủ sở hữu. Bài giao kiểm tra phiên, hạn, trạng thái hoàn thành và quyền học sinh, trước và sau khi ký. URL đã phát vẫn còn hiệu lực đến TTL. |
| Nộp bài, Poll và Live | Server kiểm tra dữ liệu đầu vào, lưu điểm từ nội dung snapshot, và giới hạn RPC theo role. Bộ giới hạn dùng cửa sổ DB. Trên host ngoài Vercel, một số thao tác dùng bucket chung theo bài/phòng. Không dùng header IP tùy ý do client cung cấp. |
| Dữ liệu gửi trình duyệt | Các trình chơi được chấm dùng projection riêng, và bài Cambridge riêng tư bị từ chối ở resource/embed. Transcript luyện hội thoại chỉ hiện theo thiết lập explicit của giáo viên. Demo công khai có thể chấm tại trình duyệt. |
| XSS, injection và xuất file | Các bề mặt đã xem render văn bản qua React và dùng truy vấn tham số hoặc UUID/schema. Soát chính sách `nosniff`, `frame-ancestors` và `no-referrer`. CSV thoát dấu nháy và tiền tố công thức, XLSX dùng kiểu cell riêng. Kiểm thử này không tương đương pentest toàn hệ thống. |
| Dependency | `npm audit --omit=dev` báo 0. Audit cả dev tree báo 7 moderate, liên quan cây `minimatch`/TypeScript ESLint. Giữ lockfile và không dùng `audit fix --force`. |

## Điều kiện phát hành

Lần rà này dùng code, fixture và PGlite. Chưa xác minh Auth signup, đăng nhập giáo viên hiện tại, Supabase Advisors, cấu hình Storage thật, hoặc giới hạn Realtime của project triển khai. Qui trình duyệt phải kiểm tra những mục này trên môi trường được chủ dự án phê duyệt. Secret Key từng lộ là rủi ro còn mở. V1.9 giữ nguyên cấu hình và hai cờ ghi âm mặc định tắt.

Tham chiếu chính sách [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) và [Storage Access Control](https://supabase.com/docs/guides/storage/security/access-control).
