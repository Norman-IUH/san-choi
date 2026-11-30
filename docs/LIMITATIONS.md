# Phạm vi còn lại và hạn chế của V1.9 RC

## 1. Cổng bảo mật & Hạ tầng (Chặn phát hành Production)

- **Secret Key từng được chia sẻ trên QuizStudy (development):** Vẫn chưa xoay/thu hồi; không được dùng lại project hoặc khóa này cho production.
- **Project Supabase Production chưa khởi tạo:** Mốc `V2.0 Production Release` ở trạng thái *Not Started*. Cần tạo project riêng, bật `TEACHING_MODE=single`, điền `TEACHER_ACCOUNT_ID`, tắt signup công khai và Google OAuth, đồng thời diễn tập backup/rollback.
- **Cảnh báo Supabase Advisor trên QuizStudy:** Tài liệu V1.6D ghi nhận quyền `EXECUTE` của `public.rls_auto_enable()` và Leaked Password Protection. V1.9 chưa xác minh lại trạng thái từ xa.
- **Dọn dữ liệu định kỳ chưa có cron tự động:** Bảng `private.attempt_rate_limits` cần được dọn hằng ngày bằng SQL owner/pg_cron; các bản ghi `voice_recordings` hết hạn hiện phụ thuộc thao tác thủ công của giáo viên trên `/results`.
- **Rate limit cùng IP hoặc ngoài Vercel:** 100 yêu cầu mã cá nhân cùng bucket tại PGlite có 60 lượt được chấp nhận trong phút đầu. Kiểm thử staging cần mô phỏng mạng chung của trường. [Báo cáo tải](PERFORMANCE_REPORT.md)
- **7 cảnh báo bảo mật mức trung bình (devDependencies):** Thuộc chuỗi `minimatch` (`GHSA-g3hv-75wg-m249`) trong `@typescript-eslint/*` và `eslint-config-next`. Kiểm tra runtime (`npm audit --omit=dev`) ghi nhận **0 cảnh báo**.

## 2. Học liệu & Tính năng đang giới hạn

- **Độ phủ học liệu tiếng Anh (`docs/VOCABULARY_COVERAGE.md`):**
  - V1.8 có 444 mục tích hợp với IPA, ví dụ Anh–Việt và audio từ/câu UK/US. Từ điển tranh có 27/444 mục.
  - Lịch ôn từ lưu trên trình duyệt, độc lập với hồ sơ học sinh và điểm đã giao. Khi xóa dữ liệu trang hoặc đổi thiết bị, lịch ôn không đi theo.
  - Hai bộ Cambridge là bài luyện độc lập. Speaking và các câu viết mở cần giáo viên chấm theo rubric. Hoạt động nghe và nhìn tranh chưa có học liệu thay thế mô phỏng tương đương cho mọi dạng.
  - IPA bổ sung và audio dùng eSpeak NG. Cần giáo viên rà soát âm, trọng âm, ngữ điệu và tính phù hợp với lớp trước khi duyệt. [Nguồn audio](PRONUNCIATION.md)
- **Ghi âm học sinh mặc định tắt:** `VOICE_RECORDING_ENABLED=0` và `VOICE_RECORDING_RELEASE_APPROVED=0` chờ kiểm thử microphone thật và vượt qua cổng bảo mật.
- **Tạo hoạt động nhanh không dùng AI ngoài:** `/activities/generate` chạy theo quy tắc nội bộ từ kho từ vựng, giáo án hoặc đoạn văn; không gọi API LLM bên ngoài.
- **Phạm vi sản phẩm cá nhân (`docs/PRD.md`):** Giao diện riêng cho role `student`/`admin`, cộng đồng nhiều giáo viên (like, báo cáo, kiểm duyệt) và SaaS billing nằm ngoài phạm vi cá nhân một giáo viên.
- **Cải tiến Editor nhỏ chưa có:** Kéo thả di chuyển thư mục hàng loạt, autosave, undo/redo trực tiếp trong Editor (hiện dùng version snapshot thủ công).

## 3. Kiểm thử thực tế còn chờ trước production

- **Thiết bị vật lý & Lớp học thật:** Chưa kiểm thử thực tế trên iPhone/iPad/Android vật lý, microphone thật, máy in giấy và máy chiếu tại lớp học (các kiểm thử WebKit/iPhone trước đây chạy trên profile mô phỏng).
- **Kiểm thử tải và mạng thực:** Đã thử 100 lượt làm, 30 người Live và 50 người Poll tại lớp SQL, cùng offline/reconnect Poll qua HTTP fallback. Tải HTTP, WebSocket thật, mạng 4G/5G và restore staging cần nghiệm thu. [Checklist](RELEASE_CHECKLIST.md)
- **Tài liệu và quy trình Git:** Chuỗi tính năng đến RC vẫn ở các nhánh review, `master` tại `fb3ebda` ở lúc kiểm tra. Tệp `SanChoi-Review.zip` nằm ngoài Git. [Kế hoạch V2.0](V2_DEPLOYMENT_PLAN.md)
