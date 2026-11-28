# Công cụ lớp học

Mở **Công cụ** trên thanh điều hướng. Hub có ba danh mục, ô tìm kiếm tiếng Việt có hoặc không dấu và mục yêu thích để truy cập nhanh. Trình duyệt chỉ lưu ID công cụ được đánh dấu. [Năm công cụ chọn ngẫu nhiên](CLASSROOM_RANDOMIZER.md)

## Đồng hồ

Mở **Đồng hồ lớp học** từ hub. Chọn đếm ngược, bấm giờ hoặc Pomodoro trong **Cài đặt đồng hồ**. Dùng thời lượng gợi ý hoặc nhập số phút. **+1 phút** và **−1 phút** áp dụng trên thời gian tại thời điểm bấm. Pomodoro chuẩn bị pha kế tiếp khi hết giờ và chờ giáo viên bắt đầu. Bật **Chuông báo** trước khi nhấn bắt đầu nếu cần âm báo. Phiên là cục bộ và được xóa khi tải lại trang.

## Bảng điểm đội

Thêm đội thủ công hoặc chia nhóm rồi chọn **Chuyển sang bảng điểm**. Bảng điểm nhận tên, màu và biểu tượng đội trong bộ nhớ của tab. Đặt bước điểm, chọn mục tiêu nếu cần, rồi dùng nút cộng và trừ. Điểm sàn là 0. Có thể hoàn tác lần thay đổi điểm gần nhất hoặc đặt lại điểm có xác nhận. Mục tiêu chung vinh danh các đội đồng hạng đầu đã đạt ngưỡng.

## Xúc xắc

Chọn kiểu mặt và số xúc xắc. Kiểu tùy chỉnh dùng một nội dung trên mỗi dòng. Kiểu hình ảnh nhận 2–12 PNG, JPG hoặc WebP, tối đa 2 MB mỗi tệp. Ảnh chỉ ở trong tab. Các kiểu số hiển thị tổng. Lịch sử phản ánh kết quả đã công bố, còn lượt hủy được bỏ qua.

## Sơ đồ lớp học

Tải một lớp hoặc nhập danh sách. Đánh dấu vắng trước khi xếp. Chọn số hàng và cột, rồi chọn **Xếp chỗ ngẫu nhiên**. Có thể xem theo hàng, cột hoặc nhóm bàn bốn chỗ. Kéo một chỗ sang chỗ khác hoặc kích hoạt lần lượt hai nút chỗ bằng bàn phím. Khóa chỗ để giữ vị trí, hoặc dùng hoàn tác, in và xuất CSV.

## Tín hiệu lớp học

Chọn **Im lặng**, **Thảo luận nhóm**, **Làm bài** hoặc **Nghỉ giải lao**. Mở **Cài đặt tín hiệu** để đổi riêng nội dung và màu của trạng thái đang chọn. Chuông mặc định tắt. Chọn một tiếng hoặc hai tiếng rồi bấm tín hiệu để phát âm.

## Màn hình lớp học

Chọn bố cục mẫu hoặc thêm tối đa 12 tiện ích. Dùng **Lên**, **Xuống**, **Mở rộng**, **Thu hẹp** và **Xóa tiện ích** để sắp xếp. Chế độ trình chiếu 16:9 ẩn nút sửa bố cục. **Lưu bố cục** lưu nền, loại và độ rộng tiện ích trên thiết bị. Nội dung văn bản, ảnh, điểm, roster, lịch sử và thời gian chỉ thuộc phiên đang mở.

## Bình chọn trực tiếp

Giáo viên tạo câu hỏi, mở bình chọn và chia sẻ mã, link hoặc QR. Chế độ theo lớp yêu cầu mã cá nhân hợp lệ. Một học sinh của lớp có một phiếu kể cả khi đổi thiết bị. Ẩn danh chống lặp trong cùng phiên trình duyệt và giới hạn tần suất, nên một người dùng nhiều trình duyệt có thể nhận nhiều phiên. Phòng nhận tối đa 50 người và có hạn 4 giờ. Chọn **Đóng bình chọn**, sau đó **Công bố kết quả** để học sinh thấy tổng hợp. Tỷ lệ tính trên số phiếu, có thể cộng trên 100% khi chọn nhiều.

Migration Live Poll được kiểm tra cục bộ bằng PGlite. Kênh Realtime gửi tín hiệu làm mới trống qua chủ đề ngẫu nhiên, còn quyền đọc và ghi được kiểm tra phía server. Khi kết nối trực tiếp gián đoạn, ứng dụng đồng bộ định kỳ. [Supabase Realtime](https://supabase.com/docs/guides/realtime/broadcast)

## Bảng tương tác

Chọn dụng cụ, nền, màu và độ dày. Vẽ trực tiếp bằng chuột, chạm hoặc bút. Khi focus ở bảng, các phím mũi tên di chuyển điểm và phím cách bắt đầu hoặc kết thúc nét. **Xuất PNG** lấy bản vẽ cùng nền. Bảng hỗ trợ 400 nét và tối đa 60 thao tác hoàn tác. Dữ liệu chỉ nằm trong phiên.

## Trình chiếu giáo án tương tác

Mở sửa giáo án, chọn công cụ rồi bấm **Thêm công cụ**. Bình chọn cần chọn một phòng của giáo viên đã tạo. Lưu giáo án và mở **Trình chiếu**. Dùng **Bước trước** và **Bước tiếp theo** để di chuyển. Trạng thái của bước công cụ đã ghé qua được giữ trong phiên. Các bước game hoặc bài giao dùng luồng sẵn có. Bản in hiển thị tên và thời lượng của bước công cụ.

## Khen thưởng lớp học

Nhập tên hiển thị cho cá nhân hoặc đội, đặt số điểm khen rồi chọn **Khen**. Có thể chọn giấy màu, pháo giấy, ngôi sao hoặc huy chương. Chuyển động và âm thanh mặc định tắt. **Chỉ trình chiếu lời khen** ẩn danh sách và điểm. Điểm khen chỉ tăng và thuộc phiên lớp học.
