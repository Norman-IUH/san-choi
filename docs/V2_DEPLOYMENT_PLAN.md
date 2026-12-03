# Kế hoạch triển khai V2.0

Chủ dự án đã duyệt V2.0 Staging từ V1.9.1 RC2 `b63504f`, với trần **$0**. **No-Go cho V2.0 Official.** [Checklist](RELEASE_CHECKLIST.md)

Personal Edition ưu tiên trình chiếu từ máy giáo viên cho lớp tối đa 20 học sinh. Bài đo 100 lượt nộp giữ trong báo cáo tham chiếu. Giao bài và Realtime được kiểm hồi quy trong phạm vi lớp. [Đối chiếu Personal Edition](WORDWALL_PERSONAL_EDITION.md)

Hồ sơ này ghi lịch sử staging. Phương án Official hiện tại là đề xuất giữ project SanChoi-Staging cho production và tách Preview khi chủ dự án phê duyệt. [Báo cáo quyết định phát hành](PRODUCTION_RELEASE_DECISION.md)

## Đích, chi phí và phạm vi staging

- Đích Supabase `SanChoi-Staging` đã tạo trong tổ chức `QuizStudy` tại Singapore, ref `wyxdlrozijpftsfhcifo`, trạng thái `ACTIVE_HEALTHY`. QuizStudy hiện hữu nằm ngoài phạm vi ghi. Vercel đã xác minh `norman22/san-choi`, gói Hobby và nhánh production `master`. Preview dành cho `feat/v191-final-release`.
- Supabase báo giá $0/tháng trước khi tạo. Supabase Free công bố 200 kết nối Realtime, 100 lượt join/giây và 100 tin/giây. Tách kịch bản Live/Poll. Vercel Hobby áp dụng cho sử dụng cá nhân hoặc phi thương mại. Dừng trước thao tác có phí. [Supabase billing](https://supabase.com/docs/guides/platform/billing-on-supabase) · [Realtime limits](https://supabase.com/docs/guides/realtime/limits) · [Vercel Hobby](https://vercel.com/docs/plans/hobby)
- Phạm vi một lần duyệt gồm tạo project staging; nhân danh tài khoản QA tổng hợp để cấu hình Auth, Storage và Realtime; áp migration staging; đặt biến Preview chỉ cho nhánh RC2; push nhánh và kiểm tra deployment; chạy Advisor, E2E, load có giới hạn và diễn tập backup/restore/rollback ở đích cô lập. Giữ nguyên production branch, domain, QuizStudy, tài khoản hiện tại và hai cờ ghi âm.

## Tập commit và preview

Baseline V1.8 `a698644` chứa chuỗi tính năng dựng trên `master` `fb3ebda`. Nhánh `feat/v19-release-candidate` bổ sung các checkpoint theo thứ tự A–J. Khi được phép, đọc lại GitHub và `merge-base`, đối chiếu từng PR xếp chồng từ V1.3 đến V1.6C rồi các nhánh V1.6D–V1.9. Review tổng diff cuối với `master`. Chọn một đường tích hợp bảo toàn commit và migration theo thứ tự. Nếu tích hợp theo từng PR, xác minh lại base và diff PR kế tiếp sau mỗi lần merge để tránh nhân đôi thay đổi. Chạy hồi quy trên commit ứng viên cuối. Tạo Preview chỉ với staging cô lập để kiểm thử trước khi gắn domain production.

RC2 lấy `b04d18e` làm tổ tiên trực tiếp. GitHub vẫn có 11 draft PR xếp chồng theo base cũ, `master` remote ở `fb3ebda` trong lần đối chiếu. Check Vercel của PR #11 chỉ xác minh build lịch sử tại `4cf508d`. Khi mở đợt staging, nhánh RC2 chưa có trên remote và chưa có Preview. Vercel xác nhận bảy biến Preview gốc dùng chung với production. Cần override toàn bộ biến Supabase/Auth/ghi âm riêng cho nhánh trước khi push. [PR #11](https://github.com/Norman-IUH/san-choi/pull/11)

## Checkpoint staging · 30/11/2026

Đã áp 18 migration, xác minh RLS/RPC/bucket, kiểm hai Advisor và broadcast thật trên hai nhóm 30 và 50 socket. Auth Settings hiện trả `disable_signup=true` và Google tắt. Site URL của staging là `https://san-choi-git-feat-v191-final-release-norman22.vercel.app`, với một redirect `/auth/callback`. Đây là cấu hình URL dự kiến của nhánh, chưa có deployment xác minh.

Vercel trả HTTP 400 khi cấu hình biến riêng cho nhánh Git chưa tồn tại. Nhánh đã được push với guard `git.deploymentEnabled=false` trong `vercel.json` dành riêng cho RC2. Vercel đã xác nhận tám override của nhánh, gồm URL và publishable key staging, URL ứng dụng, Single Teacher, tắt Google và các cờ ghi âm. Chờ đăng nhập Supabase CLI để tạo hai người dùng QA và đặt secret key riêng cùng ID QA. Giữ guard đến khi đủ override theo nhánh, rồi mới cho build Preview. [Kết quả và các cổng còn mở](TEST_RESULTS.md#v20-staging--30112026)

Một bản xuất JSON dữ liệu tổng hợp thật từ staging đã được phục hồi vào PGlite cô lập, kiểm snapshot bài giao, điểm 0 và quyền của hai giáo viên tổng hợp. Hai định danh fixture không thể đăng nhập. Cổng dump toàn bộ DB, backup object Storage, khôi phục và rollback Preview vẫn mở.

## Checkpoint staging · 02/12/2026

Đã tạo hai tài khoản QA dùng riêng cho staging. Đã xác minh đủ 10 biến Preview của nhánh và bật lại Git deploy. Preview hiện hành `af8e68f` chạy Functions ở Singapore. Cấu hình Single Teacher và cookie Auth đã đối chiếu với ref SanChoi-Staging. [Mở Preview](https://san-choi-git-feat-v191-final-release-norman22.vercel.app)

Diễn tập rollback dùng hai Preview đã build. Alias theo nhánh được chuyển từ `af8e68f` về `d3e0ef8`, thử trang đăng nhập rồi trả lại `af8e68f`. Phục hồi ứng dụng dùng dump PostgreSQL của `public` và `private` cùng bộ khung dịch vụ trong PGlite cô lập. Kiểm riêng quyền Storage, hết hạn URL và phục hồi object bằng SHA-256. [Kết quả](TEST_RESULTS.md)

Tải 100 người từ cùng đường ra mạng hoàn tất trên cả hai Preview. Ở Singapore, p95 lúc mở bài và thử nộp lại dưới 1 giây, p95 lượt nộp đầu 3,879 giây. Live và Poll qua ứng dụng nhận đủ broadcast ở 30 và 50 trình khách. Tiếp tục xử lý những ca browser chưa qua và nhận biên bản thiết bị thật trước khi xét Official. [Cổng phát hành](RELEASE_CHECKLIST.md)

Ứng viên `0188952` sửa QR và trường nhập bài trước hydration, đã qua kiểm thử tải JavaScript chậm. Alias nhánh được gán thủ công trong lần diễn tập rollback, nên cần đối chiếu deployment đích sau mỗi lần build và chỉ chuyển alias Preview sau khi nghiệm thu ứng viên. [Preview của ứng viên](https://san-choi-871ldu2ik-norman22.vercel.app)

Ngày 03/12, alias nhánh đã trỏ vào `0188952`. Lượt đo nộp bình thường đủ 100/100 với p95 mở bài 448 ms và p95 nộp 372 ms. Kết quả đo có chặn mất phản hồi vẫn xem riêng. Ma trận E2E và biên bản thiết bị thật chưa đạt cổng Official. [Kết quả staging](TEST_RESULTS.md)

## Thứ tự nghiệm thu staging

1. Tạo project miễn phí nếu còn quota. Dùng riêng credentials của đích mới, đặt `APP_URL`, Auth redirect chính xác và tắt signup cho bài test Single Teacher. Tạo hai giáo viên QA tổng hợp. Chạy thử quyền hai giáo viên trong app cục bộ trỏ chính xác đến staging với `TEACHING_MODE=development`. Chạy lại Single Teacher trên Preview với allowlist chỉ có một giáo viên QA.
2. Áp 18 migration đúng thứ tự trên staging mới. Kiểm tra lịch sử, role, index, RLS, Storage và hai Advisor. Thử nâng cấp từ bản sao Foundation tổng hợp trên một DB cô lập khác. Push nhánh lần đầu với guard dành riêng cho nhánh để tạo các override Preview. Xác minh đủ biến Supabase, Auth và ghi âm theo nhánh trước khi bỏ guard và cho Vercel build. [Biến môi trường theo nhánh](https://vercel.com/docs/environment-variables/manage-across-environments) · [Guard theo nhánh](https://vercel.com/docs/project-configuration/git-configuration)
3. Chạy các spec hosted đã phân loại trong [TEST_RESULTS](TEST_RESULTS.md) với hai phiên QA. Chạy `classroom-poll.spec.ts` ở Preview đã duyệt, đặt `E2E_STAGING_ORIGIN` bằng đúng origin Preview và `PLAYWRIGHT_BASE_URL` cùng giá trị. Ca này yêu cầu có đăng ký kênh và nhận broadcast thật. Thử Single Teacher, ký URL và hết hạn, replica giáo án/Cambridge, kết quả riêng, export và reload. Tách cache/credentials từng lần chạy.
4. Nghiệm thu cho lớp tối đa 20 học sinh, ưu tiên chơi và trình chiếu trên một máy. Với luồng dùng thiết bị riêng, lấy mẫu tải và reconnect ở quy mô 20, kiểm toàn vẹn điểm và phiếu, ghi p50/p95/p99, HTTP 429 và lỗi ngoài dự kiến. Giữ các đợt 100 lượt nộp, 30 Live, 50 Poll và 200 Randomizer làm bằng chứng lịch sử. [Báo cáo hiệu năng](PERFORMANCE_REPORT.md)
5. Backup DB và object Storage thành hai bộ. Khôi phục vào đích cô lập cục bộ với PostgreSQL/Supabase CLI nếu vẫn còn trong ngân sách $0. Kiểm các ID tổng hợp, số hàng, schema, quyền, hash object, signed URL mới và dữ liệu sau thử lỗi. Lưu hai Preview RC và RC2 để kiểm tương thích schema cùng rollback app, giữ nguyên production alias. [Supabase backup và restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) · [Rollback Vercel](https://vercel.com/docs/instant-rollback)
6. Kiểm Preview trên Chromium và WebKit desktop, tablet và mobile. Giáo viên ghi bằng chứng trên thiết bị thật và duyệt IPA, audio UK/US, Phonics, Cambridge. [Checklist thiết bị](RELEASE_CHECKLIST.md) · [Duyệt học liệu](TEACHER_CONTENT_REVIEW.md)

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

## Vận hành với ngân sách $0

| Việc | Quy trình |
|---|---|
| Sao lưu | Xuất hai schema ứng dụng mỗi ngày có thay đổi và trước khi nâng cấp. Lưu cùng SHA, timestamp, danh sách migration, số hàng, manifest object và checksum. Sao chép object Storage riêng qua API. Ghi tên biến và cấu hình Auth/bucket/Realtime, lưu thông tin đăng nhập trong kho mật khẩu của chủ dự án. Giữ bản sao trên ổ đĩa mã hóa và một bản sao mã hóa tách khỏi máy chạy. Supabase Free cần tự xuất DB, còn dump DB chỉ giữ metadata Storage. [Supabase Database Backups](https://supabase.com/docs/guides/platform/backups) |
| Retention | Đề xuất giữ 7 bản hằng ngày và 4 bản hằng tuần, giữ bản trước migration cho đến khi chốt rollback. Xóa fixture có nhãn QA trong 14 ngày sau nghiệm thu, sau khi kiểm danh sách và xuất bằng chứng cần thiết. Chủ dự án quyết định thời hạn dữ liệu thật và chuẩn sao lưu trước Official. |
| Xóa dữ liệu | Xác minh owner và ID, thu hồi mã và lưu trữ hồ sơ để ngừng truy cập trước. Từ hồ sơ đã lưu trữ, xem tác động đến lớp, lượt làm, đánh giá, tiến độ, báo cáo và những bản xuất đã tải, sau đó dùng thao tác xóa có xác nhận. Làm sạch object liên quan qua Storage API, chạy lại kiểm tra quyền và ghi số lượng đã xóa. Đánh dấu phạm vi xóa trong sổ vận hành để áp lại trước khi phục hồi một bản sao cũ, rồi để bản sao hết vòng retention. |
| Theo dõi | Trước buổi học, thử login, giao một bài tổng hợp, nộp và kiểm kết quả. Trong hoặc sau buổi học, xem tỉ lệ lỗi, 429, p95, số socket và lần ngắt kết nối trên Vercel/Supabase. Xuất số liệu tổng hợp trong cùng 30 phút để giữ bằng chứng invocation trên Hobby. Điều tra khi lỗi ngoài dự kiến từ 1%, p95 từ 1 giây, hoặc dưới 95% trình khách reconnect trong 5 giây. Dừng bài kiểm tải khi chạm giới hạn miễn phí. [Vercel runtime logs](https://vercel.com/docs/logs/runtime) · [Supabase Realtime reports](https://supabase.com/docs/guides/realtime/reports) |
| Phục hồi | Dùng bản sao xác thực checksum trong đích cô lập. Kiểm ID Auth, chủ sở hữu, hàng DB và ACL; phục hồi object theo manifest rồi kiểm hash và ký URL mới. Diễn tập Auth trên một đích chạy Supabase đủ dịch vụ, lấy lại quyền giáo viên và đăng nhập mới. Tái cấp phiên sau sự cố. Mục tiêu đề xuất là RPO 24 giờ, RTO chỉ chốt sau diễn tập đủ dịch vụ. |
| Rollback ứng dụng | Ghi lại Git SHA và immutable deployment đang chạy. Nếu có lỗi dữ liệu thì chặn ghi ở môi trường bị ảnh hưởng trước, sao lưu trạng thái hiện tại và giữ schema additive. Đưa alias đúng môi trường về build tương thích đã xác minh, kiểm đăng nhập, đường dẫn QR và một lượt nộp. Bàn giao kết quả cho chủ dự án. |

Ngày 03/12/2026 đã phục hồi archive ứng dụng trên PostgreSQL 17 cô lập và kiểm quyền hai chủ sở hữu trên dữ liệu đã phục hồi. Đã tải lại 22 object vào một prefix thử riêng của bucket `teaching-media` trên staging, kiểm chữ ký và quyền thực rồi dọn đúng prefix thử. Diễn tập Auth/phiên đăng nhập sau restore trên một Supabase độc lập vẫn mở. [Kết quả nghiệm thu](TEST_RESULTS.md)

## Kế hoạch tích hợp khi được phê duyệt

1. Chốt SHA ứng viên và tích hợp toàn bộ nhánh bằng một PR vào `master` để giữ chuỗi commit. Tại `6cf7858`, `origin/master` là tổ tiên với chênh lệch 0/110 commit. Trước khi merge, xác minh lại base và đánh dấu các PR xếp chồng là đã được bao phủ theo từng diff. Nếu base đổi, giải quyết trên nhánh tích hợp và kiểm lại ứng viên.
2. Chốt đích Supabase production riêng và ngân sách trước khi tạo. Hai project Free hiện dùng toàn bộ quota đã xác minh. Việc tạo project mới cần quota khả dụng trong phạm vi $0. Thiết lập key mới chỉ cho production, allowlist giáo viên, chặn signup và Google nếu chưa duyệt, cấu hình Auth redirect và bucket riêng, giữ hai cờ ghi âm bằng `0`.
3. Trên đích được duyệt, sao lưu rồi đối chiếu lịch sử hiện có với 18 migration. Chạy dry run và thử trên dữ liệu tổng hợp trước, áp theo timestamp. Xác minh RLS, quyền RPC, private Storage, Realtime và Advisor. Chỉ chuyển lưu lượng sau khi smoke test qua với đúng cấu hình production riêng.
4. Cố định deployment và ảnh chụp dữ liệu ngay trước khi chuyển. Chỉ đổi alias/domain production sau phê duyệt riêng. Với lỗi ứng dụng, rollback sang build tương thích đã kiểm và thử một lượt giao/nộp. Với lỗi dữ liệu, giữ nguyên bản nguồn, phục hồi ở đích cô lập và yêu cầu duyệt trước khi đổi nơi phục vụ.

### Những quyết định cần chủ dự án

1. Nghiệm thu giáo án, máy chiếu/TV, Race 20 tên, loa và giấy in theo checklist của giáo viên.
2. Chọn đích Supabase production riêng có quota $0, bố trí quyền vận hành và thời hạn giữ dữ liệu. Cấu hình tài khoản giáo viên, khóa riêng, Auth/SMTP, thử recovery và restore độc lập trước khi cấp dữ liệu lớp. Xác nhận cách xử lý khóa từng lộ ở QuizStudy theo phạm vi riêng.
3. Duyệt SHA tích hợp vào `master` và lần lượt phê duyệt migration, triển khai production, chuyển traffic cho `san-choi.vercel.app` và đích rollback. Khi chờ quyết định, tiếp tục dùng Preview branch.
