# Đo hiệu năng Sân Chơi

## V2.0 Staging · Singapore

| Kịch bản | Kết quả | p50 / p95 / p99 (ms) |
|---|---|---:|
| 100 học sinh nộp đồng thời, `0feaee8` | 100 yêu cầu đang chờ HTTP thực sự. 100 HTTP 200, 100 lượt riêng, 50 điểm 0 và 50 điểm 1. Một đợt nộp mất 1.722 ms. Server ở `sin1` có p95 thời gian invocation 1.315 ms, p95 byte đầu phía Vercel 974 ms, 0 cold start trong 100 lượt. | 1.373 / **1.485** / 1.509 |
| 100 học sinh nộp đồng thời, `6cf7858` | 100 yêu cầu đã gửi chồng lấp, 100 HTTP 200, 100 lượt hoàn tất riêng và đúng từng học sinh. Một đợt nộp mất 1.386 ms. p95 lúc mở phiên 288 ms, invocation `sin1` 1.017 ms và byte đầu tại Vercel 1.014 ms. Không có cold start. | 1.070 / **1.165** / 1.177 |
| Live 30 học sinh, `c265103` | 30 nhận broadcast, 30 câu trả lời khác nhau, 15 câu đúng, 0 HTTP 429. Một khách hồi phục trạng thái sau 829 ms. | Tham gia 532 / **859** / 872. Nộp 412 / **576** / 895. |
| Poll 50 học sinh, `c265103` lượt đầu | 50 nhận broadcast, 50 phiếu riêng, 25 phiếu cho mỗi lựa chọn, 0 HTTP 429. Một khách hồi phục sau 831 ms. Năm trình khách chờ quá 20 giây ở bước hiển thị kết quả sau công bố. | Tham gia 379 / **574** / 597. Bỏ phiếu 286 / **470** / 533. |
| Live 30 học sinh, `6cf7858` | 30/30 nhận broadcast và lưu câu trả lời, 15 đúng, 0 HTTP 429. Một khách hồi phục sau 814 ms. | Tham gia 458 / **794** / 844. Nộp 395 / **804** / 810. |
| Poll 50 học sinh, `6cf7858` | 50/50 nhận broadcast, lưu phiếu riêng và thấy kết quả, 25 phiếu mỗi lựa chọn, 0 HTTP 429. Một khách hồi phục sau 810 ms. Bước công bố của giáo viên mất 9.917 ms từ yêu cầu bấm đến phản hồi. Log của cả phiên giáo viên có invocation dài nhất 370 ms. | Tham gia 369 / **491** / 565. Bỏ phiếu 309 / **404** / 448. |

Lần đo lại Poll trên cùng SHA tách trình duyệt giáo viên sang tiến trình Chromium riêng trên cùng máy. Cả 50 khách nhận broadcast, lưu đúng phiếu và thấy kết quả. p95 tham gia **662 ms**, bỏ phiếu **446 ms**. Công bố mất **297 ms**, gồm 9 ms trước khi nhận sự kiện bấm và 286 ms TTFB tại trình duyệt. Invocation ghép theo request ID mất **124 ms**. Một khách hồi phục trong **812 ms**. Lượt 9.917 ms chưa tái hiện trong phép đo tách tiến trình. Thiết bị và mạng lớp học vẫn cần xác minh.

Mỗi học sinh nộp với một phiên riêng được mở từ giao diện và một mã hợp lệ. Bài nộp thực dùng đúng request của trình duyệt và xuất phát cùng một đợt trên một đường ra mạng. Bộ đếm tại thời điểm ghi header đo đỉnh **100 request đã gửi chưa nhận phản hồi**. 12 worker chỉ dùng để chuẩn bị phiên. Cổng 1 giây vẫn mở ở tải nộp đồng thời. Ngưỡng 30/50 dành cho một phòng Live/Poll được giữ nguyên.

### Tách lượt giả lập mất phản hồi

p95 **3.879 ms** lịch sử được đo từ khi Playwright gọi `route.fetch()` đến khi lấy phản hồi upstream đầy đủ. Browser bị ngắt sau đó. Logs invocation của mẫu lịch sử nằm ngoài cửa sổ Hobby nên tỷ trọng server, truyền tải và harness của riêng mẫu đó chưa xác định được. Lượt so sánh dùng 24 học sinh, chia đều bình thường và ngắt sau khi máy chủ đã lưu, với 12 worker và cùng Preview `0feaee8`.

| Đo trên cùng request khi ghép được ID | p95 (ms) |
|---|---:|
| Playwright `route.fetch()` đến phản hồi đầy đủ | 1.465 |
| Invocation Vercel ghép đúng 12 request ngắt | 1.259 |
| Phần còn lại từng cặp sau khi trừ invocation, gồm edge, mạng và APIRequestContext | 245 |
| Playwright phát lỗi mạng qua `route.abort()` | 1 |
| Từ báo lỗi mạng đến thấy giao diện cho nộp lại | 506 |
| Lượt retry từ gửi HTTP đến byte đầu | 695 |
| Từ nhận phản hồi retry đến thấy điểm | 13 |
| Nộp bình thường từ gửi HTTP đến byte đầu, 12 lượt so sánh | 2.307 |
| Invocation ghép đúng 12 lượt bình thường | 2.213 |

24/24 kết quả hoàn tất, không trùng và điểm của từng học sinh khớp. Trên `6cf7858`, đo thêm các mốc Node HTTP bên trong Playwright với cùng quy mô 24. Ghép đủ 12 request bị ngắt với invocation tại `sin1`.

| Đo tách pha trên `6cf7858` | p95 (ms) |
|---|---:|
| Toàn bộ `route.fetch()` | 1.431 |
| Từ tạo request Node đến ghi hết request ra transport, gồm chờ socket và kết nối | 1.116 |
| Từ ghi hết request đến nhận header trên Node | 312 |
| Invocation Vercel ghép từng ID | 218 |
| Phần còn lại sau khi gửi request trừ TTFB Vercel của cùng request, gồm edge và truyền tải | 165 |
| Đọc hết response sau header | 1 |
| Overhead Playwright trước và sau Node HTTP | 6 |
| `route.abort()` và giao diện báo thử lại | 4 và 494 |
| Retry HTTP đến byte đầu và từ byte đầu đến thấy điểm | 660 và 19 |
| Nộp bình thường với kết nối browser đã mở | 444 |

Lượt cuối giữ đúng 24/24 điểm. Trong mẫu có chặn, thời gian lớn nhất nằm trước khi Node ghi xong request. Lượt so sánh trước đó cũng có invocation chậm, kể cả khi nộp bình thường. Hai lần đo cho thấy các nguồn chậm thay đổi theo thử nghiệm. Các percentile trong bảng không cộng trực tiếp.

Live làm mới phòng và quyền phiên khách song song sau khi ghi, giữ xác minh chủ sở hữu và kết quả RPC. Poll xác nhận phiếu trực tiếp từ kết quả transaction, tiếp tục dùng Realtime và refresh cho trạng thái/kết quả công bố. Có hàng đợi một lượt làm mới nếu broadcast đến trong khi đang đọc. Các thay đổi dùng cấu trúc DB và chỉ mục hiện có.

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
