# Checklist phát hành Sân Chơi

**V1.9.1 RC2 chờ staging. No-Go cho V2.0 Official.** Các mục bên dưới cần nghiệm thu độc lập trước khi phát hành.

## Bằng chứng V1.9

- [x] Đối chiếu tính năng, ancestry và dữ liệu cũ. [Đối chiếu tính năng](RELEASE_AUDIT.md)
- [x] Rà giao diện trên năm profile, lưu ảnh và đo JavaScript, FCP, LCP, CLS, tải SQL cục bộ. [Báo cáo hiệu năng](PERFORMANCE_REPORT.md)
- [x] Rà quyền ứng dụng, kiểm tra 17 migration fresh và upgrade trong PGlite. [Bảo mật](RELEASE_SECURITY.md) · [Migration](DEPLOYMENT.md)
- [x] Kiểm dữ liệu và media tự động, chuẩn bị phiếu duyệt sư phạm. [Duyệt học liệu](TEACHER_CONTENT_REVIEW.md)
- [x] Chốt kết quả sau hồi quy, kiểm tra runtime audit, lint, typecheck, Vitest, vocabulary check và production build cục bộ. [Kết quả kiểm thử](TEST_RESULTS.md)

## Cổng còn chờ để phát hành

RC2 đã qua các cổng cục bộ, bao gồm kiểm tra phục hồi dữ liệu tổng hợp vào PGlite tách biệt. Các kiểm tra staging bên dưới cần bằng chứng trên đích được duyệt. [Kết quả RC2](TEST_RESULTS.md)

- [ ] Chủ dự án phê duyệt môi trường staging cô lập, tập commit và thao tác từ xa. Xác minh mã dự án mục tiêu, changelog, migration, Storage, role, redirect Auth và Vercel Preview.
- [ ] Chủ dự án xử lý hoặc xác nhận tình trạng khóa từng lộ. Dùng cấu hình và khóa riêng cho production. Kiểm tra Security Advisor, tắt signup/Google ở cả app và Auth, xác nhận giáo viên được phép vẫn đăng nhập.
- [ ] Diễn tập backup/restore và chạy luồng đăng nhập, giao bài, sinh viên tổng hợp nộp và retry, chấm thủ công, tiến độ, media, CSV, XLSX, PDF và QR trên staging.
- [ ] Chạy tải HTTP 100 học sinh, socket thật 30 Live Classroom và 50 Live Poll, reconnect và đổi mạng. Kiểm tra 100 lượt nhập mã qua IP NAT chung với limiter RC2. Trên PGlite, 100/100 mã hợp lệ qua trong đợt có nhập sai lặp. [Số đo cục bộ](PERFORMANCE_REPORT.md)
- [ ] Có biên bản duyệt nội dung và biên bản thiết bị thực cho các chức năng sẽ phát hành.
- [ ] Xác nhận giới hạn lưu/xóa dữ liệu, quy trình theo dõi, người chịu trách nhiệm phát hành và đích rollback. Ghi âm giữ tắt ở lần phát hành này.

## Checklist thiết bị của giáo viên

| Thiết bị | Thao tác | Tiêu chí ghi nhận |
|---|---|---|
| iPhone/iPad Safari và Android Chrome | Mở QR, xoay ngang/dọc, chạm kéo thả, gõ IPA, mở game/Mock và chuyển mạng | Thấy đủ controls, câu trả lời và lượt nộp được giữ, màn feedback đọc được. Ghi model và phiên bản OS. |
| Loa phòng học | Phát từ/câu UK và US, Phonics âm rời, Cambridge Listening, thử mức âm lượng thường dùng | Nghe rõ, không có clip câm hoặc clip ngắt khi bị khóa màn, độ lớn phù hợp và chênh lệch chấp nhận được. |
| Máy chiếu 16:9 | Mở fullscreen, chiếu QR, Poll, scoreboard, canvas game; thoát bằng Esc | Đọc được từ hàng cuối, không mất nút, trạng thái không bị xóa khi thoát fullscreen. |
| Máy in | In PDF A4 nhiều trang, IPA, tranh và QR; in đen trắng | Không cắt câu/tranh, ký tự đúng, QR quét được, bản học sinh giữ riêng đáp án và transcript. |
| Microphone | Giữ tắt ghi âm. Với đợt nghiệm thu riêng được phê duyệt, chỉ dùng audio tổng hợp và kiểm tra quyền, tải lại, xóa và hết hạn | Xác nhận hai cờ ghi âm vẫn tắt trước khi phát hành RC. Ghi nhận kiểm thử phần cứng riêng sau cổng bảo mật. |

Mỗi ca ghi ngày, thiết bị, môi trường, commit, kịch bản, kết quả và bằng chứng tổng hợp. [Kế hoạch V2.0](V2_DEPLOYMENT_PLAN.md)
