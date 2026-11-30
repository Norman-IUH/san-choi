# Kế hoạch triển khai V2.0

**Trạng thái V1.9:** chờ phê duyệt phát hành. Chỉ tiếp tục khi các mục bắt buộc trong [Checklist](RELEASE_CHECKLIST.md) có bằng chứng và chủ dự án đồng ý. Tài liệu này là kế hoạch vận hành.

## Tập commit và preview

Baseline V1.8 `a698644` chứa chuỗi tính năng dựng trên `master` `fb3ebda`. Nhánh `feat/v19-release-candidate` bổ sung các checkpoint theo thứ tự A–J. Khi được phép, đọc lại GitHub và `merge-base`, đối chiếu từng PR xếp chồng từ V1.3 đến V1.6C rồi các nhánh V1.6D–V1.9. Review tổng diff cuối với `master`. Chọn một đường tích hợp bảo toàn commit và migration theo thứ tự. Nếu tích hợp theo từng PR, xác minh lại base và diff PR kế tiếp sau mỗi lần merge để tránh nhân đôi thay đổi. Chạy hồi quy trên commit ứng viên cuối. Tạo Preview chỉ với staging cô lập để kiểm thử trước khi gắn domain production.

Ảnh chụp dung lượng tại checkpoint H (`88c5d64`): Git báo 0 commit chỉ có ở `master` và 89 commit chỉ có ở nhánh RC. Git có 2.592 file theo dõi và 44,63 MiB object cục bộ. `public` có 68.794.461 byte (2.152 file), riêng audio 66.096.070 byte (1.983 file). Trong đó 1.784 MP3 của bộ từ/ví dụ/hội thoại chiếm 17.015.436 byte. Các WAV cũ được giữ để bài đã lưu dùng lại. Build cục bộ `.next/server` và `.next/static` có 46.051.611 byte. Kích thước chức năng của Vercel cần kiểm tra từ Preview thật sau khi được phép.

## Chuẩn bị dữ liệu và phát hành

1. Xác định người phê duyệt, đích Supabase staging/production và deployment Vercel có thể quay về. Lưu mã commit, migration đã áp dụng, cấu hình theo môi trường và nơi lưu backup có quyền hạn chế.
2. Backup DB cùng các object Storage. Phục hồi vào đích cô lập và đối chiếu schema, dữ liệu và quyền. Chạy dry run; điều tra lịch sử migration trống hoặc khác repo trước khi ghi. Tiếp tục tuần tự theo timestamp, rồi kiểm tra dữ liệu và chính sách trên staging. [Supabase Database Backups](https://supabase.com/docs/guides/platform/backups)
3. Trên Preview, kiểm thử end-to-end với dữ liệu tổng hợp, test tải, test thiết bị và quyền Auth/Storage/Realtime. Xác minh `APP_URL`, đường dẫn Auth/QR, account giáo viên và hai cờ ghi âm bằng 0. Kiểm tra không có file `.env*` chứa giá trị thật, archive hoặc log trong diff phát hành.
4. Khi đủ cổng và có phê duyệt, áp dụng các migration còn thiếu lên project production riêng theo quy trình đã diễn tập. Sau khi duyệt schema, tích hợp commit và triển khai ứng dụng. Kiểm tra phiên khách/giáo viên, tạo hoạt động, game demo, PDF, link QR, nộp/chấm và xuất kết quả với dữ liệu tổng hợp. Ghi deployment và báo cáo trạng thái.

## Hồi phục và bàn giao

- Nếu ứng dụng lỗi, giữ phiên bản schema tương thích và dùng Vercel Instant Rollback đến build đã xác minh. Kiểm tra trước cấu hình của build cũ và deployment đủ điều kiện. Chạy smoke test sau rollback. [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback)
- Nếu schema hoặc dữ liệu lỗi, dừng ghi, lưu log và backup mới, phục hồi backup vào đích cô lập, kiểm số hàng và quyền. Đổi đích phục vụ sau khi được phê duyệt và chạy smoke test. Chi tiết ở [hướng dẫn triển khai](DEPLOYMENT.md).
- Giáo viên có thể thử demo hoặc tạo bản nháp, chọn **Mẫu học liệu** hay **Cambridge Practice**, xem Preview rồi giao từ Activity hoặc Lesson Builder. Mở **Công cụ lớp học** để trình chiếu, và **Kết quả** để xem hoặc xuất điểm. Duyệt nội dung trước khi dùng với lớp. [Teaching Tools](TEACHING_TOOLS.md) · [Classroom Tools](CLASSROOM_TOOLS.md) · [Duyệt học liệu](TEACHER_CONTENT_REVIEW.md)
