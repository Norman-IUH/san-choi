# V2.1B · Audio tiếng Anh

**Phê duyệt ngày 04/12/2026:** Emma đọc Anh–Anh, Heart đọc Anh–Mỹ. Các vai nam dùng Fable và Michael tương ứng. Bộ mẫu eSpeak được giữ để so sánh. [Trang so sánh](/samples/pronunciation/voice-lab)

## Tạo lại audio tích hợp

- Đã tạo **1.984 tệp, 59.432.756 byte, khoảng 4.072 giây** từ từ vựng, hội thoại, đề Cambridge, Phonics và English Practice. Manifest dừng nếu thiếu một tệp hoặc trùng đường dẫn. Model và công cụ mã hoá chạy cục bộ, chi phí API $0.
- Giữ nguyên URL, loại media, định dạng PCM và header 44 byte của 147 tệp WAV. Snapshot, đáp án, cách tính điểm, quyền cấp URL ký và audio giáo viên giữ nguyên. Snapshot trỏ đến audio tích hợp sẽ nghe giọng mới tại cùng URL. Có thể khôi phục byte cũ bằng commit `6ce64b2`. Cache trình duyệt có thể giữ clip từ vựng cũ tối đa một ngày sau lần phát hành tương lai.
- Dùng phiên âm theo ngữ cảnh cho `read` quá khứ, `close` và `use` dạng động từ, và đặt trọng âm cuối cho `thirteen` đến `sixteen`. Clip âm vị dùng nguyên âm IPA hoặc đoạn phụ âm đầu từ trước khi có nguyên âm. Bộ kiểm xác nhận phụ âm vô thanh không có đoạn tuần hoàn giống nguyên âm trong các âm mẫu.
- Giữ khoảng chờ gốc của Cambridge bộ 1 theo từng nhóm câu. Bộ 2 có ngắt lượt nói và nhịp chờ cuối câu. Bộ kiểm đối chiếu khoảng lặng trong tệp giải mã và tổng thời lượng hai lượt phát với giờ làm bài của từng bộ. Hai lượt phát cần 237–262 giây ở Starters, 303–658 giây ở Movers và 303–670 giây ở Flyers, trong các phiên 1.200, 1.200 và 1.500 giây tương ứng. Chấm điểm và giới hạn số lượt nghe chạy qua engine hiện tại.

```text
python scripts/bundled-audio-render.py --assets <model-folder> --output output/kokoro-bundled
python scripts/bundled-audio-check.py output/kokoro-bundled
```

Chỉ sao chép kết quả đã kiểm vào `public/audio`. Lệnh tạo lại hỗ trợ `--match` để chọn nhóm đường dẫn. Kết quả máy kiểm xác nhận tín hiệu và thời lượng. Cần đánh giá sư phạm khi nghe ở lớp để xác nhận độ tự nhiên và phát âm tên riêng.

## Kiểm kê nguồn nói

Kiểm kê ngày 04/12/2026 từ các tệp theo dõi dưới `public/audio` trước khi thêm bộ mẫu. Đếm tệp vật lý, gồm cả MP3 và WAV của cùng nội dung nếu cùng tồn tại. Dung lượng và thời lượng lấy từ tệp thật.

| Nguồn | Tệp | Cách dùng và xử lý |
|---|---:|---|
| Từ vựng và câu ví dụ V1.8 | 1.776 MP3 | 444 mục × từ và câu × UK và US. Kho từ, ôn tập, trang phát âm và học liệu gắn clip theo ID. eSpeak NG, có nghe chậm. |
| Hội thoại V1.8 | 8 MP3 | Bốn hội thoại × hai giọng vùng trên trang phát âm. Bản hiện có đọc cả hội thoại bằng cùng một giọng. |
| Từ vựng cũ và game | 116 WAV | Dùng trong học liệu cũ, demo và renderer game qua `english.uk/us`. Game cũng dùng lại media bài, phương án và luyện nghe từ snapshot. |
| Cambridge Listening | 53 tệp | Starters 8 WAV + 8 MP3, Movers 9 WAV + 9 MP3, Flyers 9 WAV + 10 MP3. Bộ đề gốc và bộ bổ sung dùng các tham chiếu audio hiện có. Alias `/audio/flyers/l1.wav` tiếp tục trỏ đến MP3. Chấm điểm, lượt nghe, transcript cho giáo viên và snapshot thuộc luồng hiện tại. |
| English Practice | 5 WAV | Clip tĩnh trong `practice-samples.ts` cho nghe, điền và ghép. Dạng có media do giáo viên tạo dùng nguồn đã chọn. |
| Phonics | 26 MP3 | 13 bài × hai câu. Có âm vị rời, ghép âm, từ và cặp tối thiểu. Đầu vào âm rời của eSpeak dùng ký hiệu trực tiếp. |
| Audio giáo viên tải lên | Ngoài kho tĩnh | Tệp bài học, từng phương án và phát âm UK/US lưu ở `teaching-media`, giới hạn upload và signed URL theo owner. Chỉ rà luồng mã nguồn. Không đọc tệp hoặc dữ liệu giáo viên từ dự án từ xa. |
| Trình duyệt, trò chơi và bài nói | 0 nguồn TTS trình duyệt | Không tìm thấy `speechSynthesis` hoặc `SpeechSynthesisUtterance` trong app. Trình duyệt phát tệp qua HTML Audio. Web Audio của game và công cụ lớp học tạo âm báo. Thu âm học sinh là luồng riêng và mặc định tắt. |

Tổng trước checkpoint là **1.984 tệp, 66.548.093 byte, khoảng 4.796 giây**. [Luồng phát âm hiện tại](PRONUNCIATION.md) · [Đặc tả Cambridge](CAMBRIDGE_SPEC.md)

## Đề xuất Kokoro v1.0 tại máy cục bộ

| Lựa chọn | Chi phí và quyền sử dụng | Quyết định |
|---|---|---|
| Kokoro-82M v1.0, ONNX INT8 | Không có phí API hoặc tài khoản. Model card ghi trọng số Apache 2.0 và ghi nhận dữ liệu huấn luyện CC BY. Bộ mẫu được tổng hợp cục bộ từ lời thoại mới. Repo lưu MP3 và ghi công, giữ trọng số và bản ghi huấn luyện bên ngoài. | Đề xuất Emma và Fable (UK), Heart và Michael (US) để giáo viên duyệt. [Model card, giấy phép và attribution](https://huggingface.co/hexgrad/Kokoro-82M) · [Danh sách giọng](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) · [Bản ONNX](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) |
| Piper | Chạy cục bộ. Quyền theo từng voice card. Bản Cori UK medium hiện ghi dữ liệu CC BY 4.0 và huấn luyện từ Hi-Fi TTS. Lessac US dẫn tới điều khoản riêng của corpus. | Để làm phương án dự phòng nếu duyệt được đầy đủ quyền của từng voice và bản phát hành. Chưa tạo clip. [Cori](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_GB/cori/medium/MODEL_CARD) · [Lessac](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/lessac/medium/MODEL_CARD) · [Điều khoản corpus Lessac](https://www.cstr.ed.ac.uk/projects/blizzard/2013/lessac_blizzard2013/license.html) |
| Google Cloud Neural2 | Trang giá niêm yết 1 triệu ký tự miễn phí/tháng và $16 mỗi triệu sau ngưỡng. File đầu ra được dùng cho ứng dụng và media theo điều khoản Google Cloud. API yêu cầu bật billing. | Không tạo project hay gọi API. [Giá](https://cloud.google.com/text-to-speech/pricing) · [Sử dụng đầu ra](https://docs.cloud.google.com/text-to-speech/docs/basics) · [Billing](https://docs.cloud.google.com/text-to-speech/docs/get-started) |
| Azure Speech F0 | Điều khoản Microsoft chỉ cấp quyền dùng đầu ra của giọng neural dựng sẵn theo điều khoản đó cho khách hàng gói trả phí. | Không dùng F0 để tạo kho MP3 phát lại. [Microsoft Product Terms](https://www.microsoft.com/licensing/terms/product/MicrosoftAzure/all) |

Kokoro ghi công Koniwa `tnc` (CC BY 3.0) và SIWIS (CC BY 4.0) trong model card. eSpeak NG dùng lại đúng công cụ WASM 1.0.2 của bộ từ vựng để tạo baseline cùng văn bản. Bản nhị phân model, voice pack, eSpeak và FFmpeg nằm ngoài Git. Các clip dùng lời thoại gốc của dự án. Piper, Google và Azure được đối chiếu theo tài liệu để đánh giá điều khoản và chi phí. [eSpeak NG](https://github.com/espeak-ng/espeak-ng)

## Nghe duyệt và tái tạo mẫu

- Mở **Học liệu mẫu → Luyện phát âm và hội thoại → So sánh giọng tiếng Anh**. Chọn UK/US, người nói nam/nữ và tốc độ 0,75×, 0,9×, 1× hoặc 1,15×. Hội thoại Kokoro luân phiên hai người nói cùng giọng vùng. Baseline eSpeak đọc bằng một giọng.
- Sáu nhóm gồm từ, câu, hội thoại, từ viết giống nhau nhưng đọc khác, số và âm vị. Kiểm nguyên âm UK/US, trọng âm, ngữ điệu câu hỏi, ranh giới lượt thoại và đánh giá âm rời có thêm schwa hay không.
- Kiểm đầu vào G2P cho thấy cấu hình mặc định đọc cùng một dạng cho cả hai từ `read` và đặt trọng âm danh từ cho động từ `record`. Bộ mẫu Kokoro dùng các phiên âm riêng cho hai trường hợp này và cho `fourteen`. Bốn âm rời vào model trực tiếp dưới dạng IPA. Kết quả kiểm tra đầu vào và giải mã audio không thay cho xác nhận phát âm khi nghe.
- 36 MP3 tải khi bấm, mono 24 kHz, 48 kb/s. Ghép đoạn với 350 ms nghỉ và đặt mục tiêu loudness −23 LUFS, đỉnh −3,5 dBTP trước mã hoá cho hai engine. Sau giải mã, mức tích hợp đo được từ −27,0 đến −21,6 LUFS, đỉnh từ −7,7 đến −3,2 dBTP. Các tệp mẫu nằm riêng trong `public/audio/voice-lab/v21b`. [Kết quả kiểm thử](TEST_RESULTS.md#v21-b--duyệt-giọng-tiếng-anh--04122026)

Tái tạo đúng bộ mẫu, giới hạn sáu nhóm trong manifest. Dùng Python 3.12, `kokoro-onnx==0.4.9`, `soundfile==0.13.1`, `imageio-ffmpeg==0.6.0` và Node. Dùng bản eSpeak WASM `espeak-ng@1.0.2` cùng các tệp `kokoro-v1.0.int8.onnx` và `voices-v1.0.bin` từ bản ONNX ở trên. Script đối chiếu SHA-256 cho hai tệp Kokoro trước khi render.

```text
python scripts/voice-lab-render.py --assets <model-folder> --espeak <espeak-ng-1.0.2/dist/espeak-ng.js>
```

## Ước tính sau khi duyệt

- Mỗi giây MP3 48 kb/s chiếm khoảng 6 KB. Nếu tạo một bản mới cho 4.796 giây kiểm kê thì khoảng **29 MB** audio mới trước phần đệm và metadata. Giữ tệp cũ để hỗ trợ snapshot đưa tổng lên khoảng **96 MB**. Giữ hai người nói cho mọi clip cùng giọng vùng sẽ cần khoảng **58 MB** mới, trước dedup các định dạng trùng.
- Tải theo thao tác nghe. Một buổi nghe tổng cộng 10 phút dùng khoảng **3,6 MB** trước cache và chi phí giao thức. 1.000 buổi như vậy tương đương **3,6 GB** tải xuống.
- Phí suy luận ngoại tuyến là **$0**. Trên Core i5-12450H, 24 clip Kokoro dài 105 giây tốn khoảng 58 giây xử lý và mã hoá. Ngoại suy toàn bộ 4.796 giây là khoảng **44 phút** máy chạy, phụ thuộc độ dài từng clip và tải máy. Cần thời gian duyệt riêng cho âm rời, tên riêng, số, trọng âm và nhịp giữa các lượt Cambridge.

Các số ở trên là dự toán của checkpoint duyệt giọng. Danh mục thực tế giữ WAV tương thích và khoảng chờ Cambridge, nên dung lượng sau tạo lại khác dự toán MP3 thuần.
