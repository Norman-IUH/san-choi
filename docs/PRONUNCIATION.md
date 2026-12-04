# Audio từ vựng và hội thoại

Kho tích hợp có hai giọng cho mỗi từ và ví dụ. Mở **Ví dụ và phát âm** tại [Thư viện](/library) hoặc vào [Luyện phát âm và hội thoại](/samples/pronunciation). Chọn giọng UK/US, bấm nút nghe để phát lại hoặc bật **Phát chậm** (0,75×). Trình duyệt tải clip khi người dùng bấm nghe.

Các clip tích hợp do Sân Chơi tổng hợp ngoại tuyến bằng Kokoro v1.0 từ mục từ, ví dụ và lời thoại tự biên soạn. Emma là giọng Anh–Anh, Heart là giọng Anh–Mỹ. Fable và Michael đọc vai nam. [So sánh giọng](/samples/pronunciation/voice-lab)

MP3 dùng mono 24 kHz, 48 kb/s. Đường dẫn và định dạng WAV của bài đã lưu giữ nguyên. URL dùng cho audio giáo viên tải lên vẫn dùng media riêng của bài.

Quy trình tạo lại bằng `scripts/bundled-audio-render.py` ghi tệp vào thư mục kiểm tra trước khi đưa vào `public`. Kiểm đường dẫn và độ phủ bằng `npm run vocabulary:check`. [Dữ liệu giọng, cách chạy và báo cáo](V21_AUDIO_AUDIT.md)

## Phonics

[Bộ Phonics](/samples/phonics) có 13 bài, mỗi bài hai câu. Phần âm rời lấy đoạn đầu của từ có phụ âm cần dạy, hoặc đưa nguyên âm IPA trực tiếp vào model. Bài Blending dành nửa giây giữa các âm. Giáo viên có thể dùng mẫu trong Editor, thay clip và xác nhận từng câu trước khi xuất bản.
