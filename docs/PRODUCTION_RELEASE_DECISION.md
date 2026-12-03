# V2.0 Personal Edition · Quyết định phát hành

**No-Go cho Official tại thời điểm bàn giao.** Mã ứng dụng đã chốt ở `a05427ab7b3444089f3623243e482da6bc59319c`; tài liệu mới đi sau SHA này và không thay đổi runtime. PR tích hợp **nháp** đưa toàn bộ `feat/v191-final-release` vào `master`. Khi tạo PR, `fb3ebda9c1015c2e52274719ac0977f9a4871cbe` là tổ tiên trực tiếp của chuỗi lịch sử nhánh và GitHub báo diff có thể tích hợp. [PR #12](https://github.com/Norman-IUH/san-choi/pull/12) · [Preview nghiệm thu](https://san-choi-git-feat-v191-final-release-norman22.vercel.app)

## Các cổng đã đạt

| Cổng | Bằng chứng |
|---|---|
| Chất lượng ứng viên | `a05427a` đã qua lint, typecheck, 191 Vitest, kiểm kho từ và production build. Preview Singapore đã chạy 45 ca Chromium desktop, 4 ca chạm và đủ 34 demo. 23 ca công cụ lớp học dùng fixture cô lập. |
| Trình chiếu, Race, PDF | Đã chơi hai demo liên tiếp ở 1366×768 trong cùng phiên. Ca giáo viên fixture mở hoạt động riêng, trình chiếu, xem PDF và tải đáp án. Duck Race/Horse Race giữ 20 ID và đủ làn ở 1366×768 và 1920×1080, đã qua 12 ca trên ba viewport. |
| Hạ tầng Vercel | Alias Preview được ghim riêng ở `sin1`. Phiên chưa đăng nhập Vercel nhận HTTP 302 trên Preview. Domain production hiện tại trả HTTP 200 trang công khai từ phiên sạch. Sau khi chuyển vẫn cần kiểm link chia sẻ của chính ứng viên V2.0. |
| DB và quyền | SanChoi-Staging khớp **18/18 migration**, **21 bảng public bật RLS**. Năm RPC trọng yếu cho nộp bài, limiter, Live và Poll chỉ cho service role gọi. Hai bucket ở chế độ private, bucket học liệu có hai policy theo chủ sở hữu. |
| Auth staging | Single Teacher dùng UID cá nhân đã cấu hình. Bằng chứng trước ghi nhận tài khoản QA cũ bị từ chối sau khi đổi allowlist. Tài khoản QA tổng hợp đã qua cấp link recovery, lấy phiên đúng UID/role và thu hồi phiên thử. |
| Lịch sử và phạm vi | Branch chứa đầy đủ commit và lịch sử migration. Rà danh sách file thay đổi trong PR cho các mẫu env, archive và log chỉ thấy `.env.example`. Mốc 100 học sinh giữ trong hồ sơ trước, quy mô Personal Edition là tối đa 20. |

## Dữ liệu và phương án backend $0

**Đề xuất dùng SanChoi-Staging làm backend production ngay trên project hiện tại**, giữ UID, mật khẩu và dữ liệu giáo viên. Việc chọn backend chỉ thực hiện sau phê duyệt. Hai project Free đang dùng cho QuizStudy và SanChoi-Staging. Sau chuyển đổi, QA dùng backend Supabase cô lập cục bộ hoặc fixture. Hosted Preview có thể chạy demo qua bản build không gắn backend nếu quota Free chưa cho phép project test độc lập. QuizStudy nằm ngoài luồng chuyển đổi. [Giới hạn dự án miễn phí Supabase](https://supabase.com/docs/guides/platform/billing-on-supabase)

Kiểm kê chỉ đọc theo owner trước nghiệm thu:

| Phân loại | Hồ sơ | Hoạt động | Bài giao | Lượt làm | Lớp | Học sinh | Object |
|---|---:|---:|---:|---:|---:|---:|---:|
| Hai tài khoản có nhãn QA | 2 | 172 | 181 | 762 | 23 | 665 | 86 |
| Fixture phục hồi cũ, không có email đăng nhập | 2 | 1 | 1 | 1 | 0 | 0 | 0 |
| Giáo viên cá nhân | 1 | 0 | 0 | 0 | 0 | 0 | 0 |

QA có 14 phòng Live và 33 Poll. Giữ cách ly theo UID, allowlist một giáo viên, RLS và bucket riêng tư. Không đưa nội dung QA vào bản khôi phục giáo viên. Kịch bản tự động tiếp tục dùng tài khoản/fixture riêng, không lấy UID cá nhân để gieo dữ liệu. Việc lưu trữ hoặc xóa QA cần quyết định riêng, có bản sao và kiểm tra phạm vi trước.

### Sao lưu, phục hồi và giới hạn

Đã lưu bản sao tiền chuyển đổi trong thư mục `%LOCALAPPDATA%/SanChoi/V20Staging/official-preflight-20261203-152057`. Có **90 tệp mã hóa DPAPI**, gồm archive DB `public/private`, bản xuất **5 người dùng và 3 định danh Auth**, **86 object Storage (1.899.448 byte)**, manifest và cấu hình. Bản Auth giữ UID, email xác thực, hash mật khẩu và liên kết định danh. Bản xuất không chứa session, OTP hoặc refresh token. Backup cấu hình ghi lại policy, bucket, lịch sử migration, Site URL/callback staging và xác nhận signup/Google tắt. Mỗi tệp được đọc lại, giải mã và đối chiếu SHA-256 trong bộ nhớ. Receipt cục bộ là `verification.json`.

DPAPI hiện ràng buộc với người dùng/máy Windows nguồn. Bản sao ngoại vi có thể mở độc lập và nơi giữ vật liệu mở khóa cần được chủ dự án chuẩn bị trước chuyển đổi. Bản DB cũ đã được phục hồi thật trên PostgreSQL 17 cô lập, và 22 object của đợt trước đã được đưa lại lên Storage staging ở prefix thử để kiểm SHA-256 và quyền. Máy hiện tại có PostgreSQL nhưng chưa có Docker/Podman hoặc Supabase cục bộ đủ dịch vụ. Diễn tập đăng nhập sau phục hồi Auth độc lập vẫn mở. [Supabase Backup and Restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)

Đối với quên mật khẩu, xác minh đường dẫn phục hồi có email đến hộp thư giáo viên, qua callback đúng domain, rồi vào trang hồ sơ. Kiểm dùng một lần và hướng dẫn chủ dự án thực hiện từ Dashboard nếu SMTP gặp lỗi. Luồng recovery qua email và restore Auth độc lập là hai phép kiểm khác nhau. [Supabase password sign-in và reset](https://supabase.com/docs/guides/auth/passwords)

Security Advisor có WARN Leaked Password Protection. Free không có bộ kiểm mật khẩu rò rỉ của Supabase. Đề xuất chủ dự án xác nhận mật khẩu dài, riêng và lưu trong trình quản lý mật khẩu, bật MFA cho tài khoản quản trị Vercel/Supabase, giữ signup công khai tắt và kiểm SMTP cho một giáo viên. Quyết định chấp nhận WARN và quy trình theo dõi là cổng vận hành trước Official. [Supabase Password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)

## Cấu hình và trình tự sau phê duyệt

1. **Xác nhận Vercel Hobby.** Hobby dành cho sử dụng cá nhân phi thương mại. Một giáo viên hoặc một lớp nhỏ chưa đủ để xác định điều kiện. Chủ dự án cần xác nhận việc dùng website có phục vụ hoạt động giảng dạy hưởng thù lao hoặc mục đích tài chính hay không. Nếu cách dùng thực tế thuộc mục đích thương mại, dừng phương án Hobby $0 cho domain Vercel. [Vercel Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines)
2. **Chụp lại trạng thái ngay trước chuyển đổi.** Giữ bản sao mới, đối chiếu checksum, lưu bản mã hóa ngoài thiết bị nguồn và giữ riêng vật liệu mở khóa. Ghi SHA, lịch sử migration, cấu hình Auth và deployment đang phục vụ domain. Hoàn tất phân loại QA và giữ nguyên các owner.
3. **Tách Preview trước khi đưa dữ liệu lớp vào project.** Các biến Vercel gốc hiện có mục cùng phạm vi Production/Preview. Tách về đúng scope, thay URL/key của nhánh Preview bằng backend test biệt lập hoặc bản demo không cấu hình backend. Kiểm cả alias, immutable deployment cũ và CLI QA. Sau khi production dùng credentials mới, cô lập các Preview cũ còn giữ credential snapshot bằng việc thu hồi các khóa staging cũ được duyệt. Rà riêng các tích hợp dùng khóa cũ và trạng thái legacy của chính SanChoi-Staging. Giữ toàn bộ khóa QuizStudy. [Supabase API Keys](https://supabase.com/docs/guides/getting-started/api-keys)
4. **Cấu hình production.** Đặt `APP_URL=https://san-choi.vercel.app`, `TEACHING_MODE=single`, `TEACHER_ACCOUNT_ID` theo UID cá nhân đã xác minh, `NEXT_PUBLIC_SUPABASE_URL` theo project được duyệt, publishable key và secret server dành riêng cho production. Tắt Google, signup và cả hai cờ ghi âm. Chỉ đưa key server vào Secret của Production. Đặt Auth Site URL là domain chính thức, giới hạn callback vào `/auth/callback` và `/auth/callback?next=profile`; xác minh SMTP, share link/QR phát sinh đúng domain và runtime `sin1`.
5. **Giữ quyền quyết định traffic.** Vercel có thể tự gắn domain khi nhánh production build. Sau phê duyệt, xác minh có thể giữ domain ở deployment cũ trước khi merge. Dùng merge commit hoặc fast-forward để bảo toàn lịch sử. Tạo production build chưa gắn domain bằng cơ chế staging phù hợp với gói đã duyệt, rồi kiểm tài khoản cá nhân, quyền, RLS, bài chia sẻ bằng trình duyệt sạch và PDF. Chỉ promote sau smoke test. [Vercel Promoting Deployments](https://vercel.com/docs/deployments/promoting-a-deployment)
6. **Rollback.** Trước khi nhận lượt ghi mới, đích khẩn cấp hiện là deployment `dpl_8x387t6dyiD11eiCAG9xUZ4UHZCU`. Khi đã ghi dữ liệu trên backend được chuyển đổi, chọn một build tương thích dùng cùng backend mới. Chuyển ngược về backend cũ chỉ sau khi dừng ghi, giữ bản sao và đối soát dữ liệu. Với sự cố Auth hoặc DB, phục hồi ở đích cô lập, kiểm UID/profile, RLS và SHA-256 object, rồi xác nhận đăng nhập mới trước khi mở lại. Không hạ migration tại chỗ.

## Blocker và một lần phê duyệt cuối

- [ ] Giáo viên nghiệm thu trên Preview bằng phiên cá nhân. Tạo một hoạt động tổng hợp, sửa và lưu, chuyển mẫu, trình chiếu, đổi theme, nghe âm phản hồi, tải phiếu và đáp án. Chạy Duck Race/Horse Race với 20 tên, thử tạm dừng và chơi lại. Thử máy chiếu/TV, loa và một trang A4 thật.
- [ ] Xác nhận điều kiện Hobby theo mục đích giảng dạy thực tế. Chốt chấp nhận cảnh báo mật khẩu trong Free và quy trình recovery qua email của giáo viên. Chuẩn bị bản sao mã hóa phục hồi được ngoài máy nguồn và bằng chứng phục hồi Auth trên đích độc lập.
- [ ] Một lần duyệt toàn bộ phạm vi Official gồm dùng SanChoi-Staging làm backend production, giữ riêng QA, tách Preview và thu hồi khóa staging cũ sau xác minh, chuẩn bị env/Auth/SMTP production, giữ quyền kiểm soát domain, merge PR #12, deploy và promote đúng domain sau smoke test. Giữ nguyên QuizStudy. Việc xóa dữ liệu cần quyết định riêng.
