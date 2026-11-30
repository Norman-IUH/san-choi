# Đo hiệu năng V1.9

## RC2 · Từ điển tranh và chẩn đoán cục bộ

Cùng cấu hình Chromium 390 × 844, CPU 4× chậm hơn và tải xuống 1,6 Mbps. Chỉ ảnh đầu tiên của mỗi cấp được tải sớm. Ba mẫu trước và sau cho LCP trung vị **940 → 756 ms**, FCP **784 → 756 ms**, tổng thời gian load **1.364 → 1.355 ms**. CLS bằng 0, JavaScript nén giữ 153.518 byte trên trang từ điển và 147.271 byte trên trang chủ khi tắt chẩn đoán. Clip đầu của Flyers Bộ 1 giảm từ 3.319.790 byte xuống 452.023 byte; giữ WAV cho đường dẫn cũ. Các số này là mẫu trong phòng thử. [Trước](../output/playwright/v191-perf-before.json) · [Sau](../output/playwright/v191-perf-final.json)

`NEXT_PUBLIC_RELEASE_DIAGNOSTICS=1` bật chẩn đoán theo đích build. Trong DevTools có thể đọc các mark `sanchoi:LCP`, `sanchoi:INP`, `sanchoi:CLS`, `sanchoi:api-error-count`, `sanchoi:api-recovery-ms`, `sanchoi:socket-disconnect-count` và `sanchoi:socket-reconnect-ms`. Mỗi mark giữ một con số trong tab. Không có endpoint telemetry, ID người dùng, URL, mã, đáp án hay lưu trữ dài hạn. Harness Playwright đếm lỗi HTTP, 429 và lỗi mạng cùng origin cho fetch/XHR. Playwright đã xác nhận ba Web Vitals bằng thao tác tổng hợp và phân biệt khôi phục HTTP cục bộ với socket thật. [Log Web Vitals](../output/playwright/v191-diagnostics-stable.log) · [Log fallback](../output/playwright/v191-diagnostics.log)

## RC2 · Mạng trường dùng chung IP

`node scripts/release-load.mjs` chạy RPC và logic tính scope cục bộ. Cả **100/100** lượt mở bài dùng chung scope mạng, lớp và bài giao đạt ngay cả khi có 20 lượt nhập sai cùng một mã trong đợt. 12 lượt nhập sai bị chặn theo scope mã. Một đợt 181 mã khác nhau bị chặn ở lượt thứ 181. Nộp đồng thời cùng phiên và retry giữ đúng 100 kết quả ban đầu. Phiên giả bị từ chối và một mã khác không nhận được phiên đang làm của bạn học.

| Kịch bản SQL | p50 / p95 / p99 (ms) | Thao tác/giây |
|---|---|---:|
| Mở bài cùng mạng | 138,39 / 169,83 / 171,93 | 568,40 |
| Hai lượt nộp đồng thời mỗi phiên | 55,30 / 97,13 / 99,76 | 993,00 |
| Retry sau khi nộp | 19,96 / 33,15 / 33,92 | 2.922,61 |

PGlite dùng hàng đợi SQL cục bộ. Tải HTTP, WebSocket và ngưỡng theo IP/NAT của Vercel vẫn chờ staging. [Dữ liệu tải RC2](../output/playwright/v191-load.json)

## Cách đo

Hai bản Next.js production chạy trên loopback với cấu hình Supabase trống. Chromium dùng khung 390 × 844, CPU 4× chậm hơn, độ trễ 100 ms, tải xuống 1,6 Mbps và tải lên 750 Kbps. Mỗi tuyến chạy ba lần với browser context mới. Bảng dùng trung vị từ `scripts/release-perf.mjs`. Đây là dữ liệu trong phòng thử.

| Tuyến | JS nén trước → sau (byte) | Số request JS | FCP (ms) | LCP (ms) | Load (ms) |
|---|---:|---:|---:|---:|---:|
| Trang chủ | 187.980 → 147.271 | 10 → 9 | 980 → 1.112 | 980 → 1.112 | 1.484 → 1.359 |
| Quiz | 208.239 → 199.245 | 12 → 12 | 692 → 700 | 3.068 → 3.020 | 3.057 → 3.009 |
| Maze Chase | 208.239 → 199.245 | 12 → 12 | 700 → 712 | 1.800 → 1.788 | 1.789 → 1.768 |
| Phát âm | 157.099 → 148.105 | 10 → 10 | 800 → 900 | 800 → 900 | 1.270 → 1.277 |

Tách dữ liệu demo sang Server Component giảm 40.709 byte JavaScript trên trang chủ, khoảng 21,7%. FCP/LCP của trang chủ và trang phát âm tăng trong mẫu đo. Cả bốn tuyến có CLS 0 và không tải audio trong lần mở đầu. Chưa có số INP hoặc Core Web Vitals ngoài thực tế. Bộ đếm heap của trình duyệt trả cùng một giá trị làm tròn ở mọi mẫu, vì vậy chưa đủ để kết luận mức dùng RAM.

1.784 clip từ vựng MP3 chiếm 17.015.436 byte. Giữ nguyên mã hóa và dùng `Cache-Control: public, max-age=86400` cho URL công khai có phiên bản V1.8, từ `max-age=0` trước đó. Thay đổi chỉ áp dụng cho thư mục này. Phaser đã tải động theo trò, ảnh gallery tải theo vùng nhìn, và font Noto Sans phục vụ PDF phía server. Kiểm tra mã cho thấy bộ làm mới phòng dọn timer, listener và subscription khi huỷ; kiểm tra socket Supabase thật vẫn chờ.

[Dữ liệu trước](../output/playwright/v19-perf-before.json) · [Dữ liệu sau](../output/playwright/v19-perf-after.json)

Đo lại bản RC cuối cùng với cùng cấu hình. Số byte JavaScript vẫn là 147.271 trên trang chủ, 199.245 trên Quiz và Maze Chase, 148.105 trên Phát âm. LCP trung vị lần đo cuối lần lượt là 992, 3.028, 1.796 và 844 ms. Trang chủ dao động từ 932 đến 1.124 ms ở ba lần chạy RC, nên chưa có bằng chứng LCP cải thiện bền vững. Cả bốn tuyến vẫn có CLS 0. [Dữ liệu RC](../output/playwright/v19-perf-rc.json)

## Tải tổng hợp cục bộ

`node scripts/release-load.mjs` tạo DB tạm bằng PGlite và phát một đợt thao tác cho mỗi kịch bản. Một kết nối SQL cục bộ xử lý hàng đợi, vì vậy các số dưới đây gồm thời gian chờ và thiếu chi phí HTTP, WebSocket, API và nhiều worker. RSS là mức tiến trình Node/PGlite lấy mẫu, từ 342,9 MiB đầu đợt đến đỉnh quan sát 351,9 MiB. Randomizer đo 30 lần tạo tám đội từ danh sách 200 người.

| Kịch bản | Thao tác | p50 / p95 / p99 (ms) | Thao tác/giây | Lỗi ngoài dự kiến |
|---|---:|---|---:|---:|
| Mở bài, bucket riêng | 100 | 139,14 / 179,68 / 184,30 | 539,95 | 0 |
| Nộp bài | 100 | 36,34 / 63,34 / 66,51 | 1.486,70 | 0 |
| Retry bài đã nộp | 100 | 17,16 / 29,28 / 30,09 | 3.281,71 | 0 |
| Kiểm tra mã, một bucket | 100 | 14,19 / 29,22 / 30,36 | 3.183,49 | 0 |
| Vào Live Classroom | 30 | 15,11 / 24,17 / 24,56 | 1.214,88 | 0 |
| Trả lời Live Classroom | 30 | 19,85 / 25,67 / 25,97 | 1.145,75 | 0 |
| Vào Live Poll | 50 | 10,21 / 21,97 / 22,52 | 2.210,48 | 0 |
| Gửi phiếu | 50 | 26,61 / 52,36 / 53,69 | 929,12 | 0 |
| Chia đội từ 200 người | 30 | 9,98 / 20,22 / 27,21 | 1.100,66 | 0 |

Retry giữ nguyên điểm và số bản ghi. Người thứ 31 ở Live và thứ 51 ở Poll bị từ chối đúng giới hạn. Trong thử nghiệm một bucket, 60/100 yêu cầu kiểm tra mã được chấp nhận, 40/100 bị giới hạn trong cùng phút. Đây là điều kiện cần kiểm tra ở mạng trường hoặc NAT chung trước khi phát hành; quy mô 100 ở bảng áp dụng cho bucket riêng. Live Poll giữ phiếu sau reload và cập nhật kết quả sau khi offline/online qua HTTP fallback trên Chromium desktop và WebKit iPhone mô phỏng. Cần staging được phê duyệt để đo tải và reconnect qua socket Supabase thật.

[Dữ liệu tải](../output/playwright/v19-load.json) · [Ảnh Playwright](../output/playwright/v19-reconnect/)
