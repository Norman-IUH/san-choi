# Đo hiệu năng V1.9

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
