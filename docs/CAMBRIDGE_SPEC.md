# Cambridge Young Learners · Paper-based

Học liệu trên Sân Chơi do dự án biên soạn. Mở **Cambridge Practice** trong **Học liệu mẫu** để chọn Starters, Movers hoặc Flyers. Dashboard dẫn tới 44 Part luyện tập và chín bài thi thử theo kỹ năng. Giáo viên lưu bộ đề thành hoạt động riêng tư, sửa câu hỏi, đáp án hoặc rubric, nhân bản, tạo link giao bài và xuất kết quả. Bản sao được lưu dưới dạng nháp và cần xuất bản trước khi giao. Bài giao giữ snapshot tại thời điểm tạo.

V1.8D thêm **Bộ 2** ở từng cấp độ. Starters luyện với chủ đề *A picnic in the park*, Movers với *The school market*, và Flyers với *Exploring the coast*. Bộ 2 có đủ 44 Part và chín bài thi thử theo kỹ năng, tổng cộng 186 mục gồm 174 câu Listening/Reading & Writing và 12 hoạt động Speaking. Giáo viên có thể chọn bộ trước khi lưu hoạt động hoặc mở phiếu in. Bản nháp trình duyệt và số lượt nghe của hai bộ dùng khóa riêng.

Các bài luyện là học liệu độc lập, dựa trên cấu trúc Paper-based chính thức. Nội dung mới gồm câu hỏi, bài đọc, hội thoại, bốn minh họa truyện Flyers và 26 clip UK tổng hợp từ transcript gốc. Một số tranh gốc của Sân Chơi dùng lại khi phù hợp với dạng bài. Transcript có trong PDF giáo viên và kịch bản giám khảo ở hoạt động riêng. Speaking và câu viết mở dùng rubric nội bộ, điểm tự động và điểm thủ công giữ riêng.

Tạo lại bốn cảnh kể chuyện Flyers bằng `python scripts/cambridge-v18-illustrations.py` với Pillow. Clip Listening được tạo bằng công cụ offline trong [tài liệu Audio](PRONUNCIATION.md).

## Phạm vi đã triển khai

| Cấp độ | Listening | Reading & Writing | Speaking |
|---|---|---|---|
| Pre A1 Starters | 4 Part · 20 câu · 20 phút | 5 Part · 25 câu · 20 phút | 4 Part · thực hiện với giáo viên · tối đa 5 phút trong app |
| A1 Movers | 5 Part · 25 câu · 25 phút | 6 Part · 35 câu · 30 phút | 4 Part · thực hiện với giáo viên · tối đa 7 phút trong app |
| A2 Flyers | 5 Part · 25 câu · 25 phút | 7 Part · 44 câu · 40 phút | 4 Part · thực hiện với giáo viên · tối đa 9 phút trong app |

[Định dạng Paper-based Pre A1 Starters](https://www.cambridgeenglish.org/exams-and-tests/qualifications/young-learners/paper/starters/format/) · [Định dạng Paper-based A1 Movers](https://www.cambridgeenglish.org/exams-and-tests/qualifications/young-learners/paper/movers/format/) · [Định dạng Paper-based A2 Flyers](https://www.cambridgeenglish.org/exams-and-tests/qualifications/young-learners/paper/flyers/format/) · [Handbook for teachers](https://www.cambridgeenglish.org/vn/Images/357180-starters-movers-and-flyers-handbook-for-teachers-2024.pdf) · [Ánh xạ từng Part Starters](STARTERS.md).

## Ánh xạ 15 Part A1 Movers

| Paper / Part | Dạng bài | Học liệu và thao tác trên Sân Chơi |
|---|---|---|
| Listening 1 · 5 | Nối tên với người trong tranh | Hội chợ trường học. Nghe đặc điểm của người và chọn ghim dưới hình. |
| Listening 2 · 5 | Điền từ hoặc số vào phiếu | Điền ngày, tên, số người, số phòng và vật cần mang vào phiếu câu lạc bộ. |
| Listening 3 · 5 | Ghép hai bộ hình | Ghép năm người có tên với hình đồ vật A–H dựa vào hội thoại. |
| Listening 4 · 5 | Chọn hình A, B hoặc C | Năm đoạn hội thoại với ba hình lựa chọn cho mỗi câu. |
| Listening 5 · 5 | Tô màu và viết một từ | Tô bốn vật trong tranh gian hàng và viết một từ lên bảng trống. |
| Reading & Writing 1 · 5 | Ghép định nghĩa rồi viết từ | Tám hình có từ và năm định nghĩa ngắn. Chọn để tham chiếu rồi tự viết từ. |
| Reading & Writing 2 · 6 | Hoàn thành hội thoại | Chọn một trong ba câu đáp cho mỗi lượt nói khi chuẩn bị gian hàng. |
| Reading & Writing 3 · 6 | Điền từ và chọn tiêu đề | Năm chỗ trống với khung từ minh họa, sau đó chọn tiêu đề phù hợp nhất cho truyện. |
| Reading & Writing 4 · 5 | Điền từ đúng ngữ pháp | Đoạn thông tin về cầu vồng với ba phương án riêng cho mỗi chỗ trống. |
| Reading & Writing 5 · 7 | Hoàn thành câu theo truyện | Truyện ba đoạn có tranh. Điền từ một đến ba từ vào mỗi câu. |
| Reading & Writing 6 · 6 | Viết dựa trên tranh | Hoàn thành hai câu, trả lời hai câu hỏi và viết hai câu đầy đủ để giáo viên chấm. |
| Speaking 1 | Mô tả bốn điểm khác nhau | So sánh hai tranh gian hàng, nói trực tiếp với giáo viên. |
| Speaking 2 | Kể tiếp truyện bốn tranh | Giáo viên kể khung đầu của truyện Leo. Học sinh kể tiếp ba khung sau. |
| Speaking 3 | Tìm hình khác nhóm và giải thích | Bốn nhóm bốn hình. Học sinh có thể đánh dấu lựa chọn rồi giải thích trực tiếp. |
| Speaking 4 | Trả lời câu hỏi cá nhân | Giáo viên hỏi về trường học, cuối tuần, bạn bè và sở thích. |

## Ánh xạ 16 Part A2 Flyers

| Paper / Part | Dạng bài | Học liệu và thao tác trên Sân Chơi |
|---|---|---|
| Listening 1 · 5 | Nối tên với người trong tranh | Tranh toàn cảnh ở trung tâm khám phá ven biển và năm tên cần nối. |
| Listening 2 · 5 | Điền từ hoặc số vào phiếu | Ghi điểm hẹn, họ hướng dẫn viên, giờ, số nhóm và đồ cần mang. |
| Listening 3 · 5 | Ghép hai bộ hình | Ghép năm người có tên với một vật họ mang theo trong bộ hình A–H. |
| Listening 4 · 5 | Chọn hình đúng | Năm hội thoại về chuyến đi, mỗi câu chọn A, B hoặc C. |
| Listening 5 · 5 | Tô màu và viết từ | Tô ba vật và viết một từ vào mỗi bảng trong hai bảng trên tranh. |
| Reading & Writing 1 · 10 | Ghép định nghĩa rồi viết từ | 15 từ cho 10 định nghĩa. Học sinh tự điền từ đã chọn. |
| Reading & Writing 2 · 5 | Hoàn thành hội thoại | Đọc hội thoại liên tục rồi ghép năm lượt trả lời từ danh sách A–H. |
| Reading & Writing 3 · 6 | Điền từ và chọn tiêu đề | Điền năm danh từ, tính từ hoặc động từ rồi chọn tiêu đề truyện. |
| Reading & Writing 4 · 10 | Điền từ theo ngữ pháp | Bài đọc về thủy triều. Mỗi chỗ trống có ba từ để chọn và chép lại. |
| Reading & Writing 5 · 7 | Hoàn thành câu theo truyện | Đọc toàn bộ truyện về cuốn sổ đỏ và điền một đến bốn từ mỗi câu. |
| Reading & Writing 6 · 5 | Điền từ không có khung từ | Tự điền mỗi chỗ trống trong thư một từ. |
| Reading & Writing 7 · 1 | Viết truyện theo ba tranh | Kể bằng ít nhất 20 từ. Có bộ đếm từ và rubric nội bộ cho giáo viên. |
| Speaking 1 | Mô tả bốn điểm khác nhau | So sánh hai cảnh ở trung tâm khám phá. Có thể phóng to từng tranh. |
| Speaking 2 | Trao đổi thông tin | Trả lời từ phiếu có dữ kiện của mình rồi đổi vai để hỏi về phiếu của giáo viên. |
| Speaking 3 | Kể tiếp truyện bốn tranh | Giáo viên kể khung đầu về Mira, học sinh kể ba khung còn lại. |
| Speaking 4 | Trả lời câu hỏi cá nhân | Trò chuyện trực tiếp về sở thích, kỳ nghỉ hoặc một ngày đáng nhớ. |

## Chấm điểm và giới hạn mô phỏng

- Luyện từng Part không có đồng hồ. Thi thử dùng đồng hồ trên trình duyệt và giấu phản hồi đúng/sai trong lúc làm. Học sinh có thể quay lại câu trước và tiếp tục bài giao đang làm trong cùng tab.
- Học liệu nghe gồm tranh và hội thoại gốc, giọng Anh–Anh tổng hợp bằng eSpeak NG. Thi thử cho khởi phát mỗi clip tối đa hai lần. Học sinh chủ động khởi phát và có thể tạm dừng trong một lượt. Ví dụ nằm trong phần hướng dẫn trên màn hình.
- Điểm Listening là số câu đúng. Reading & Writing Movers có 33 câu tự động và hai câu viết mở. Flyers có 43 câu tự động và một câu viết truyện với rubric nội bộ mặc định 5 điểm. CSV và nhận xét tách điểm tự động với điểm thủ công. Giáo viên kiểm soát việc hiển thị điểm tự động cho học sinh.
- Speaking dùng rubric nội bộ và nhận xét của giáo viên. Giáo viên có thể chấm trực tiếp tại lớp hoặc chấm lượt được gửi qua link. Kịch bản giám khảo nằm trong hoạt động riêng tư. Speaking Cambridge không dùng microphone và không nhập câu trả lời cá nhân lên web. Điểm nội bộ không quy đổi sang Cambridge shields.
- Bộ công khai dùng cùng câu hỏi với bộ mẫu đưa vào thư viện. Đồng hồ và giới hạn lượt nghe là điều khiển trình duyệt. Hạn nộp và chấm tự động của bài giao do máy chủ xử lý.
- Thi thử giữ câu trả lời, lượt nghe và mốc hết giờ khi tải lại cùng tab. Khi nộp, bản làm được giữ đến khi có xác nhận. Nếu mất mạng, có thể nộp lại hoặc tải lại khi đã có mạng. Máy chủ nhận dạng lượt đã nộp để trả lại kết quả cũ. Bản nháp phụ thuộc vào bộ nhớ của tab và cookie của phiên. Hạn do giáo viên đặt vẫn áp dụng.
- Có thể thao tác bằng bàn phím và cảm ứng. Các phần cần nghe hoặc quan sát tranh chưa có bộ học liệu thay thế đầy đủ.
