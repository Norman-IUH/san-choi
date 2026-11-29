# Audio từ vựng và hội thoại

Kho tích hợp có hai giọng cho mỗi từ và ví dụ. Mở **Ví dụ và phát âm** tại [Thư viện](/library) hoặc vào [Luyện phát âm và hội thoại](/samples/pronunciation). Chọn giọng UK/US, bấm nút nghe để phát lại hoặc bật **Phát chậm** (0,75×). Trình duyệt tải clip khi người dùng bấm nghe.

Các clip do Sân Chơi tổng hợp offline bằng gói WASM `espeak-ng@1.0.2`, giọng `en-gb` và `en-us`, từ mục từ, ví dụ và lời thoại tự biên soạn. Audio nghe như máy đọc. Giáo viên kiểm tra âm, trọng âm và ngữ điệu trước khi duyệt. Quy trình này chỉ tạo file audio tĩnh và không dùng microphone. [eSpeak NG](https://github.com/espeak-ng/espeak-ng)

Mỗi clip là MP3 mono 22.050 Hz, 40 kb/s, với mức RMS PCM mục tiêu −18 dBFS và trần đỉnh PCM −3 dBFS trước khi mã hóa. Tên file dùng cấp độ, mục từ dạng slug, loại clip và giọng. ID3 ghi nguồn Sân Chơi/eSpeak và mã tiếng Anh. Các bài đã lưu có thể tiếp tục dùng WAV cũ.

Tạo lại tệp IPA và các clip còn thiếu bằng hai lệnh sau. Cần bản eSpeak NG WASM và FFmpeg có `libmp3lame` đặt bên ngoài repository.

```text
node scripts/vocabulary-ipa.mjs <path-to-espeak-ng.js>
node scripts/vocabulary-audio.mjs <path-to-espeak-ng.js> <path-to-ffmpeg>
npm run vocabulary:check
```

Công cụ sinh audio bỏ qua clip đã tồn tại. Khi sửa lời thoại hoặc cách phát âm, bỏ riêng clip tương ứng và tạo lại. Checker kiểm tra đường dẫn, header MP3/WAV và báo cáo độ phủ. Ôn tập nội dung và nghe thử phát âm vẫn cần giáo viên.

## Phonics

[Bộ Phonics](/samples/phonics) có 13 bài, mỗi bài hai câu. 11 nhóm gồm Letter Sounds, CVC Words, Blending, Segmenting, Rhyming Words, Consonant Blends, Digraphs, Short & Long Vowels, Silent E, Minimal Pairs và Word Families. Beginning Sounds và Ending Sounds giữ từ luồng cũ. Clip Anh–Anh dùng đầu vào âm vị eSpeak cho các câu âm rời và dùng từ gốc cho câu nghe chọn từ. CVC và Blending có thẻ ghép từng chữ hoặc nhóm chữ. Giáo viên có thể dùng mẫu trong Editor, thay clip và xác nhận từng câu trước khi xuất bản.
