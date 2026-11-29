# Độ phủ học liệu V1.8

Tệp sinh từ danh mục và tệp media trong repo bằng `npm run vocabulary:coverage`.

| Cấp độ | Tổng | Nghĩa VI | Từ loại | Chủ đề | IPA UK | IPA US | Ví dụ EN | Ví dụ VI | Ảnh theo từ | Audio UK | Audio US | Từ liên quan |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Kids | 111 | 111 | 111 | 111 | 111 | 111 | 111 | 111 | 11 | 111 | 111 | 12 |
| Pre A1 Starters | 111 | 111 | 111 | 111 | 111 | 111 | 111 | 111 | 8 | 111 | 111 | 13 |
| A1 Movers | 111 | 111 | 111 | 111 | 111 | 111 | 111 | 111 | 4 | 111 | 111 | 17 |
| A2 Flyers | 111 | 111 | 111 | 111 | 111 | 111 | 111 | 111 | 4 | 111 | 111 | 17 |
| Tổng | 444 | 444 | 444 | 444 | 444 | 444 | 444 | 444 | 27 | 444 | 444 | 59 |

Mốc V1.7 có 440 mục, 230 IPA và ví dụ, 57 cặp audio và 2 ảnh. V1.8A giữ 440 ID và thêm bốn mục theo chủ đề.

Audio V1.8B gồm 444 cặp từ, 444 cặp ví dụ và 4 cặp hội thoại. Các đường dẫn WAV cũ phục vụ bài đã lưu.

Bộ kiểm tra cũng xác minh 26 clip Phonics, 26 clip Listening Cambridge Bộ 2 và 4 WAV khôi phục cho đường dẫn cũ.

Từ điển tranh V1.8E dùng minh họa gốc của Sân Chơi. Ba hình phương tiện mới cho Movers tạo bằng `scripts/vocabulary-v18-illustrations.py`.

IPA bổ sung sinh bằng eSpeak NG 1.0.2 từ vựng tách riêng. Một số cách đọc đã hiệu chỉnh theo nghĩa, phần còn lại thuộc bản nháp cần giáo viên rà soát cách phát âm, trọng âm và cách đọc cụm từ. Câu ví dụ và bản dịch mới do Sân Chơi biên soạn.

Lô B2 bổ sung 194 mục với IPA và ví dụ. Trạng thái duyệt của từng giáo viên được lưu trong database và hiển thị ở Thư viện → Duyệt học liệu. Bảng này đo độ phủ kỹ thuật của repo.

Nguồn lô B2. Sân Chơi, câu ví dụ biên soạn riêng. IPA và audio tổng hợp từ eSpeak NG 1.0.2. IPA đã được hiệu chỉnh một số quy ước và cách đọc Anh–Anh sau khi tạo. Công cụ kiểm tra định dạng và tệp. Giáo viên xác nhận nghĩa, từ loại, chủ đề, ví dụ và phát âm bằng lượt rà soát riêng. [eSpeak NG](https://github.com/espeak-ng/espeak-ng)

Quyền sử dụng. Học liệu gốc Sân Chơi. Chỉ phát hành clip tổng hợp, giữ dẫn nguồn công cụ. Ba hình nhận diện táo, sách và thước do Sân Chơi vẽ cho Listen and Choose. Hai ảnh liên kết sẵn trong kho thuộc bộ minh họa Sân Chơi. Audio của các bản trước giữ nguồn theo tài liệu dự án.

Đã kiểm tra ID và nghĩa lặp chính xác trong cùng cấp độ. Có 1 nhóm trùng mặt chữ hoặc biến thể chính tả để đối chiếu: `catalog/kids/rabbit` ↔ `catalog/starters/rabbit`.

Trong Duyệt học liệu, kiểm tra nghĩa, từ loại, chủ đề, IPA, câu ví dụ và clip hiện có. Lưu nhận xét cùng trạng thái Chưa duyệt, Cần chỉnh sửa hoặc Đã duyệt. Chỉnh nội dung kho riêng đưa mục về Chưa duyệt. Kiểm tra độ phủ trong repo bằng `npm run vocabulary:check`.
