# Sân Chơi V2.0 Personal Edition

Sân Chơi phục vụ một giáo viên tiếng Anh, chủ yếu chơi và trình chiếu trên máy giáo viên cho lớp tối đa 20 học sinh. Giao bài bằng link, Live, Poll, Classroom và tiến độ tiếp tục phục vụ các buổi cần thiết bị riêng.

Đối chiếu theo danh mục Standard và Pro hiện hành của Wordwall. Sân Chơi dùng giao diện, hình minh họa và học liệu của dự án. [Wordwall Price Plans](https://wordwall.net/price-plans) · [Wordwall Print Activities](https://content.wordwall.net/hc/en-us/articles/360015675877--How-to-Print-Your-Activities)

## Ma trận tính năng

| Tính năng | Mức độ | Cách kiểm và giới hạn |
|---|---|---|
| Tạo và chỉnh sửa hoạt động | Đầy đủ | Editor và server actions cho tạo, lưu nháp, xuất bản, sửa, phiên bản. Không thấy giới hạn tổng số ở tầng ứng dụng. Thư viện phân trang 12 mục, còn quota hạ tầng áp dụng. Kế thừa các lượt hosted đã lưu hoạt động và dùng snapshot trong báo cáo staging. |
| 12 mẫu tiêu chuẩn, 22 mẫu bổ sung | Đầy đủ | Registry có 34 ID riêng theo danh mục chính thức, mỗi mẫu có demo. Các bài kiểm thử tương tác bao phủ chọn đáp án, sắp xếp, ghép cặp, câu trả lời gõ và arcade. |
| Chuyển mẫu tương thích | Đầy đủ trong phạm vi tương thích | Xem trước tại hoạt động đã lưu, chơi thử bằng cấu trúc mới rồi lưu bản sao. Schema và kiểm tra tương thích từ chối nội dung không chuyển được. Nút Trình chiếu dùng đúng mẫu đang xem trước. |
| Theme và phong cách trực quan | Một phần | Tám bảng màu dùng chung gồm Cổ điển, Lớp học, Bảng phấn, Rừng xanh, Đại dương, Không gian, Kẹo ngọt và Lễ hội. Sở thích lưu theo trình duyệt giáo viên, tiếp tục khi mở trò khác. Phong cách riêng của renderer và ảnh minh họa vẫn được dùng. Chưa có nhiều bộ hình, font hay theme lưu riêng cho từng hoạt động đồng bộ qua thiết bị. |
| Luật chơi, thời gian, độ khó, điểm, hiệu ứng và âm thanh | Một phần | Các bộ điều khiển theo trò gồm lựa chọn thời gian và độ khó arcade, lượt nghe, điểm server, feedback, nút tắt âm và âm lượng hiệu ứng ở màn bắt đầu chế độ chơi tại chỗ. Tùy chỉnh âm lượng theo lượt chơi. Âm lượng clip phát âm vẫn dùng điều khiển audio của trình duyệt. |
| Tạo nhanh theo chủ đề, văn bản và từ vựng | Đầy đủ trong phạm vi generator theo quy tắc | Chọn nguồn, mẫu tương thích và số câu, tạo bản nháp để giáo viên duyệt. Giáo án và kho từ là nguồn có sẵn. Bằng chứng hosted cũ đã đưa một bài Quiz từ generator vào phòng Live và lưu câu trả lời. |
| Tạo nội dung bằng AI thật | Còn thiếu | Generator dùng quy tắc nội bộ. AI tùy chọn là hạng mục sau Official, cần duyệt nhà cung cấp và dữ liệu gửi. |
| Tìm kiếm, nhân bản, chỉnh sửa, tái sử dụng học liệu | Đầy đủ | Thư viện có tìm kiếm, bộ lọc, thùng rác, thư mục, bản sao, kho từ và giáo án. Các ca hosted hiện có kiểm thử nhập từ, lưu media, phát lại snapshot và tái sử dụng bài học ở hai mẫu. |
| Giao bài bằng link | Đầy đủ | Kiểm thử hosted đã mở bài qua link, gửi và gửi lại, lưu điểm theo snapshot, kiểm hạn, đóng bài và quyền đọc kết quả. Đây là chức năng bổ trợ sau trình chiếu trực tiếp. |
| Nhúng vào website | Một phần | Hoạt động đã xuất bản và công khai có iframe, kiểm thử hosted trước đã mở iframe và chặn màn riêng. Học liệu có dữ liệu luyện tập nhạy cảm chỉ chạy trong luồng được cấp quyền. |
| In hoạt động và tải PDF | Đầy đủ về độ phủ; một phần về kiểu bố cục | Có bản giấy cho 34 mẫu, gồm chuyển arcade sang trắc nghiệm. Dùng chung A4/Letter, tuỳ cỡ chữ và màu, ảnh, IPA và bản đáp án riêng. Chọn định dạng theo mẫu đã lưu. Bộ chọn nhiều bố cục cho cùng nội dung và xoay hướng trang là cải tiến sau Official. |

Các quyền và thao tác đã có bằng chứng hosted được ghi trong báo cáo. Ở lượt Personal Edition, các ca mới có đăng nhập giáo viên chạy trên fixture cô lập, với kiểm tra phân quyền và PDF thật do ứng dụng tạo. [Báo cáo kiểm thử](TEST_RESULTS.md)

## Bản giấy của 34 mẫu

| Mẫu | Bố cục |
|---|---|
| Quiz, Gameshow Quiz, True or False, Image Quiz | Trắc nghiệm và phương án bằng ảnh khi có dữ liệu. |
| Match Up, Find the Match, Matching Pairs, Flip Tiles | Ghép gợi ý với ngân hàng đáp án xáo trộn; dùng tranh nếu có. |
| Group Sort | Danh sách nhóm và chỗ điền cho từng mục. |
| Flash Cards | Phiếu thẻ, kèm bản đáp án dành cho giáo viên. |
| Speaking Cards, Spin the Wheel, Open the Box | Câu gợi ý thảo luận, có dòng để ghi câu trả lời. |
| Complete the Sentence, Type the Answer | Câu điền từ hoặc câu trả lời ngắn. |
| Unjumble, Word Magnets, Rank Order | Ngân hàng từ/thẻ xáo trộn, ghi lại đúng trật tự. |
| Watch and Memorize | Giáo viên đọc chuỗi từ bản đáp án, học sinh ghi lại thứ tự. |
| Anagram, Spell the Word, Hangman | Xếp chữ hoặc đoán từ theo gợi ý. |
| Wordsearch, Crossword | Lưới tìm chữ hoặc ô chữ, có bản chấm riêng. |
| Labelled Diagram | Hình và ghim được đánh số, kèm lựa chọn nhãn. |
| Pair or No Pair | Cặp nội dung đối chiếu và lựa chọn phù hợp/không phù hợp. |
| Maths Generator | Phép tính tạo bằng cấu hình gốc, đề và đáp án dùng cùng phép sinh. |
| Maze Chase, Flying Fruit, Balloon Pop, Whack-a-Mole, Airplane, Speed Sorting, Win or Lose Quiz | Bài khoanh đáp án dùng câu hỏi và lựa chọn từ game. |

## Nghiệm thu Official

- Bắt buộc hoàn thành quy trình giáo viên soạn bài, trình chiếu liên tiếp, Race tối đa 20 làn, kiểm loa và in thật. Máy chiếu/TV cần xác nhận đọc được tên từ cuối lớp. Mục tiêu tải là 20 người, kết quả 100 người vẫn giữ trong hồ sơ đo lịch sử.
- Bắt buộc cấu hình production riêng, quyết định về khóa đã lộ, kiểm quyền và kế hoạch khôi phục Auth và dữ liệu. Nghiệm thu nhánh Preview trước khi duyệt merge, production và domain.
- Sau Official có thể thêm AI thật, bố cục in linh hoạt, bộ hình/theme riêng và cấu hình theme theo hoạt động.

[Danh sách quyết định và cổng nghiệm thu](RELEASE_CHECKLIST.md) · [Kế hoạch triển khai và rollback](V2_DEPLOYMENT_PLAN.md)
