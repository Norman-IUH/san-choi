# Checklist phát hành Sân Chơi

**No-Go cho V2.0 Official.** Personal Edition trên staging ưu tiên một máy giáo viên và lớp tối đa 20 học sinh. [Mở Preview](https://san-choi-git-feat-v191-final-release-norman22.vercel.app) · [Ma trận Personal Edition](WORDWALL_PERSONAL_EDITION.md)

## Bằng chứng V1.9

- [x] Đối chiếu tính năng, ancestry và dữ liệu cũ. [Đối chiếu tính năng](RELEASE_AUDIT.md)
- [x] Rà giao diện trên năm profile, lưu ảnh và đo JavaScript, FCP, LCP, CLS, tải SQL cục bộ. [Báo cáo hiệu năng](PERFORMANCE_REPORT.md)
- [x] Rà quyền ứng dụng, kiểm tra 17 migration fresh và upgrade trong PGlite. [Bảo mật](RELEASE_SECURITY.md) · [Migration](DEPLOYMENT.md)
- [x] Kiểm dữ liệu và media tự động, chuẩn bị phiếu duyệt sư phạm. [Duyệt học liệu](TEACHER_CONTENT_REVIEW.md)
- [x] Chốt kết quả sau hồi quy, kiểm tra runtime audit, lint, typecheck, Vitest, vocabulary check và production build cục bộ. [Kết quả kiểm thử](TEST_RESULTS.md)

## Cổng còn chờ để phát hành

RC2 đã qua các cổng cục bộ, bao gồm kiểm tra phục hồi dữ liệu tổng hợp vào PGlite tách biệt. Các kiểm tra staging bên dưới cần bằng chứng trên đích được duyệt. [Kết quả RC2](TEST_RESULTS.md)

- [x] Chủ dự án phê duyệt staging $0 từ `b63504f`. Đã xác minh `SanChoi-Staging` ở Singapore, đủ 18 migration, RLS, quyền RPC, hai bucket riêng tư và kết quả Advisor sau migration. [Kết quả staging](TEST_RESULTS.md#v20-staging--30112026)
- [x] Tắt signup ở Supabase Auth staging, xác minh Google tắt và lưu Site URL cùng callback riêng. Đã push nhánh RC2 với guard deploy riêng để Vercel chấp nhận override cho nhánh.
- [x] Xác minh 10 override Preview theo nhánh, secret chỉ dùng phía server. Staging đã chuyển Single Teacher sang tài khoản giáo viên cá nhân. Lượt đổi UID đã kiểm tra QA cũ bị từ chối và giữ nguyên quyền sở hữu. Hai cờ ghi âm đặt `0`. [Preview](https://san-choi-git-feat-v191-final-release-norman22.vercel.app)
- [ ] Chủ dự án xử lý hoặc xác nhận tình trạng khóa từng lộ. Dùng cấu hình và khóa riêng cho production. Kiểm tra Security Advisor, tắt signup/Google ở cả app và Auth, xác nhận giáo viên được phép vẫn đăng nhập.
- [ ] Chốt xử lý cảnh báo Leaked Password Protection của staging trong phạm vi $0. Dashboard vẫn báo WARN. Kiểm mật khẩu bị lộ của Supabase cần gói Pro trở lên. [Supabase Password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
- [x] Xuất một bộ dữ liệu tổng hợp từ staging, khôi phục vào PGlite cô lập và kiểm snapshot, điểm 0 và quyền đọc theo chủ sở hữu.
- [x] Phục hồi dump PostgreSQL của hai schema ứng dụng vào PGlite cô lập và phục hồi riêng 22 object bằng checksum. Diễn tập chuyển alias Preview về bản trước và trả lại bản Singapore.
- [x] Đã phục hồi archive PostgreSQL vào PostgreSQL 17 cô lập, xác minh điểm, RLS và ACL. Đã phục hồi 22 object vào prefix thử của Storage staging, kiểm hash, ký URL, cách ly hai QA và quyền khách, sau đó dọn prefix thử.
- [ ] Diễn tập phục hồi Auth và đăng nhập mới trên một đích Supabase độc lập. PostgreSQL và PGlite dùng bộ khung dịch vụ cục bộ.
- [x] Xác minh luồng cấp link recovery, đổi lấy phiên đúng UID và vai trò và thu hồi phiên thử trên tài khoản staging tổng hợp. Thư khôi phục qua SMTP và khôi phục toàn project ở đích khác có quy trình riêng.
- [ ] Nếu dùng Safari/iPhone khi dạy, kiểm audio Dictation trên Safari thật. Playwright WebKit Windows trả lỗi media 4 trong lần đo trước. Chính sách Official ưu tiên dạy bằng máy giáo viên, kiểm audio trên trình duyệt lớp thực sự dùng. [Báo cáo staging theo test ID](TEST_RESULTS.md)
- [x] Kiểm tra broadcast thật trên staging với hai nhóm 30 và 50 socket. Nhóm 50 đo resubscribe sau khi mở lại kết nối. Kiểm tra 100 lượt và retry ở tầng SQL staging. [Kết quả staging](TEST_RESULTS.md#v20-staging--30112026)
- [x] Qua Preview, 30/30 người chơi Live và 50/50 người bỏ phiếu nhận broadcast thật, lưu đúng một bản ghi mỗi người. Mỗi phòng kiểm một trình khách bật lại mạng. Randomizer chia đủ 200 người vào 8 đội.
- [x] Tải 100 lượt nộp bình thường qua cùng đường ra mạng trên `0188952` đạt đủ 100, giữ điểm và không trùng. p95 mở bài 448 ms và p95 nộp 372 ms.
- [x] Giữ báo cáo tải 100 học sinh làm bằng chứng lịch sử. Personal Edition đặt quy mô điển hình tối đa **20 học sinh**, chủ yếu dùng chung máy giáo viên. Ngưỡng p95 của đợt 100 lượt đồng thời không còn là cổng Official. [Báo cáo hiệu năng](PERFORMANCE_REPORT.md)
- [x] Ứng viên cuối công bố kết quả đủ cho 50 khách Poll, nhận broadcast cho 30 khách Live và 50 khách Poll. p95 tham gia và gửi dưới 1 giây. Một khách mỗi phòng hồi phục sau khi mở lại mạng trong dưới 1 giây.
- [x] Công bố Poll trên cùng ứng viên mất 297 ms khi giáo viên chạy ở tiến trình Chromium riêng, invocation Vercel ghép theo request ID là 124 ms. Giữ kết quả lịch sử 9.917 ms trong báo cáo và kiểm lại trên thiết bị của giáo viên.
- [ ] Xác nhận thiết bị ngoài phiên Vercel có quyền vào đúng Preview. Phiên mới nhận HTTP 302 sang Vercel Authentication trên cả alias và immutable Preview.
- [ ] Có biên bản duyệt nội dung và biên bản thiết bị thực cho các chức năng sẽ phát hành.
- [x] Viết quy trình sao lưu, giữ và xóa dữ liệu, theo dõi, khôi phục và rollback. [Kế hoạch vận hành](V2_DEPLOYMENT_PLAN.md#vận-hành-với-ngân-sách-0)
- [ ] Chủ dự án chốt thời hạn lưu dữ liệu thật, người chịu trách nhiệm vận hành, đích production riêng và đích rollback. Ghi âm giữ tắt ở lần phát hành này.

## Checklist thiết bị của giáo viên

| Thiết bị | Thao tác | Tiêu chí ghi nhận |
|---|---|---|
| iPhone/iPad Safari và Android Chrome | Mở QR, xoay ngang/dọc, chạm kéo thả, gõ IPA, mở game/Mock và chuyển mạng | Thấy đủ controls, câu trả lời và lượt nộp được giữ, màn feedback đọc được. Ghi model và phiên bản OS. |
| Loa phòng học | Phát từ/câu UK và US, Phonics âm rời, Cambridge Listening, thử mức âm lượng thường dùng | Nghe rõ, không có clip câm hoặc clip ngắt khi bị khóa màn, độ lớn phù hợp và chênh lệch chấp nhận được. |
| Máy chiếu 16:9 | Mở hai hoạt động liên tiếp từ giáo án, thử đổi theme, tạm dừng và thoát. Chạy Duck Race và Horse Race với 20 tên. | Đọc được gợi ý và tên làn từ hàng cuối ở 1366×768 hoặc 1920×1080. Chơi trực tiếp trên máy giáo viên, dùng chuột, bàn phím hoặc chạm. |
| Máy in | In PDF A4 nhiều trang, IPA, tranh và QR; in đen trắng | Không cắt câu/tranh, ký tự đúng, QR quét được, bản học sinh giữ riêng đáp án và transcript. |
| Học liệu | Duyệt một bài mỗi cấp, chạy Dictation trên Safari, đối chiếu Cambridge Listening và thử một bài Writing | Tranh, audio, hướng dẫn và đáp án đúng, đủ thời gian và đúng trình độ. Điểm tự động và thủ công hiển thị riêng. |
| Microphone | Giữ tắt ghi âm. Với đợt nghiệm thu riêng được phê duyệt, chỉ dùng audio tổng hợp và kiểm tra quyền, tải lại, xóa và hết hạn | Xác nhận hai cờ ghi âm vẫn tắt trước khi phát hành RC. Ghi nhận kiểm thử phần cứng riêng sau cổng bảo mật. |

Mỗi ca ghi ngày, thiết bị, môi trường, commit, kịch bản, kết quả và bằng chứng tổng hợp. [Kế hoạch V2.0](V2_DEPLOYMENT_PLAN.md)

### Đăng nhập Preview

Qua xác thực Vercel bằng tài khoản được cấp quyền, sau đó đăng nhập tài khoản giáo viên cá nhân đã cấu hình trên SanChoi-Staging. Chủ dự án có thể cấp riêng **Sharable Link** trên thiết bị chưa đăng nhập Vercel. Giữ đường dẫn trong kênh riêng và thu hồi sau nghiệm thu. Hobby giới hạn một link cho mỗi tài khoản. [Vercel Sharable Links](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links)
