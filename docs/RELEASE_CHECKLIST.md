# Checklist phát hành Sân Chơi

**No-Go cho V2.0 Official.** Ứng viên staging `6cf7858` ở Singapore dùng riêng dữ liệu tổng hợp. [Mở Preview](https://san-choi-git-feat-v191-final-release-norman22.vercel.app)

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
- [x] Xác minh 10 override Preview theo nhánh, secret chỉ dùng phía server, Single Teacher cho phép QA chính và từ chối QA thứ hai. Cookie Auth Preview mang ref staging, hai cờ ghi âm đặt `0`. [Preview](https://san-choi-git-feat-v191-final-release-norman22.vercel.app)
- [ ] Chủ dự án xử lý hoặc xác nhận tình trạng khóa từng lộ. Dùng cấu hình và khóa riêng cho production. Kiểm tra Security Advisor, tắt signup/Google ở cả app và Auth, xác nhận giáo viên được phép vẫn đăng nhập.
- [x] Xuất một bộ dữ liệu tổng hợp từ staging, khôi phục vào PGlite cô lập và kiểm snapshot, điểm 0 và quyền đọc theo chủ sở hữu.
- [x] Phục hồi dump PostgreSQL của hai schema ứng dụng vào PGlite cô lập và phục hồi riêng 22 object bằng checksum. Diễn tập chuyển alias Preview về bản trước và trả lại bản Singapore.
- [x] Đã phục hồi archive PostgreSQL vào PostgreSQL 17 cô lập, xác minh điểm, RLS và ACL. Đã phục hồi 22 object vào prefix thử của Storage staging, kiểm hash, ký URL, cách ly hai QA và quyền khách, sau đó dọn prefix thử.
- [ ] Diễn tập phục hồi Auth và đăng nhập mới trên một đích Supabase độc lập. PostgreSQL và PGlite dùng bộ khung dịch vụ cục bộ.
- [ ] Đóng kiểm tra phát audio Dictation trên Safari/iPhone thật. Playwright WebKit Windows trả lỗi media 4 với cả WAV và MP3 HTTP 200, trong khi Chromium phát cả hai. [Báo cáo staging theo test ID](TEST_RESULTS.md)
- [x] Kiểm tra broadcast thật trên staging với hai nhóm 30 và 50 socket. Nhóm 50 đo resubscribe sau khi mở lại kết nối. Kiểm tra 100 lượt và retry ở tầng SQL staging. [Kết quả staging](TEST_RESULTS.md#v20-staging--30112026)
- [x] Qua Preview, 30/30 người chơi Live và 50/50 người bỏ phiếu nhận broadcast thật, lưu đúng một bản ghi mỗi người. Mỗi phòng kiểm một trình khách bật lại mạng. Randomizer chia đủ 200 người vào 8 đội.
- [x] Tải 100 lượt nộp bình thường qua cùng đường ra mạng trên `0188952` đạt đủ 100, giữ điểm và không trùng. p95 mở bài 448 ms và p95 nộp 372 ms.
- [ ] Nộp đồng thời 100 học sinh. Đã quan sát 100 yêu cầu HTTP gửi chồng lấp và 100/100 điểm đúng. p95 của `6cf7858` là 1.165 ms, vượt ngưỡng 1 giây. Kịch bản ngắt phản hồi đã xác minh lại tính toàn vẹn và tách đồng hồ server, HTTP và giao diện. [Báo cáo hiệu năng](PERFORMANCE_REPORT.md)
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
| Máy chiếu 16:9 | Mở fullscreen, chiếu QR, Poll, scoreboard, canvas game; thoát bằng Esc | Đọc được từ hàng cuối, không mất nút, trạng thái không bị xóa khi thoát fullscreen. |
| Máy in | In PDF A4 nhiều trang, IPA, tranh và QR; in đen trắng | Không cắt câu/tranh, ký tự đúng, QR quét được, bản học sinh giữ riêng đáp án và transcript. |
| Học liệu | Duyệt một bài mỗi cấp, chạy Dictation trên Safari, đối chiếu Cambridge Listening và thử một bài Writing | Tranh, audio, hướng dẫn và đáp án đúng, đủ thời gian và đúng trình độ. Điểm tự động và thủ công hiển thị riêng. |
| Microphone | Giữ tắt ghi âm. Với đợt nghiệm thu riêng được phê duyệt, chỉ dùng audio tổng hợp và kiểm tra quyền, tải lại, xóa và hết hạn | Xác nhận hai cờ ghi âm vẫn tắt trước khi phát hành RC. Ghi nhận kiểm thử phần cứng riêng sau cổng bảo mật. |

Mỗi ca ghi ngày, thiết bị, môi trường, commit, kịch bản, kết quả và bằng chứng tổng hợp. [Kế hoạch V2.0](V2_DEPLOYMENT_PLAN.md)

### Đăng nhập QA

Trên thiết bị đã đăng nhập Vercel bằng tài khoản có quyền với dự án, mở Preview rồi vào **Đăng nhập**. Dùng tài khoản giáo viên staging chính. Trên máy Windows đã cấp tài khoản QA, có thể lấy từng trường từ tệp DPAPI bằng PowerShell và dán trực tiếp vào form. Tắt lịch sử và đồng bộ clipboard trước khi dùng. Thực hiện từng lệnh clipboard riêng, sau khi dán xong trường trước.

```powershell
$qa = Import-Clixml -LiteralPath (Join-Path $env:LOCALAPPDATA 'SanChoi/V20Staging/teacher.clixml')
Set-Clipboard -Value $qa.UserName
Set-Clipboard -Value ($qa.GetNetworkCredential().Password)
Set-Clipboard -Value ''
Remove-Variable qa
```

Dùng trình quản lý mật khẩu riêng để chuyển thông tin đăng nhập đến thiết bị của chủ dự án. Trên thiết bị chưa đăng nhập Vercel, chủ dự án có thể cấp riêng **Sharable Link** cho Preview trong Vercel. Giữ đường dẫn có mã truy cập trong kênh riêng và thu hồi sau nghiệm thu. Hobby giới hạn một link cho mỗi tài khoản. [Vercel Sharable Links](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links)
