# Classroom Randomizer — V1.7A.1 đến V1.7A.9

Tài liệu mô tả Shared Classroom Randomizer Engine dùng chung cho các công cụ lớp học V1.7 (Random Wheel, Random Student Picker, Duck Race, Horse Race, Random Team Generator và các công cụ random bổ sung).

> **Trạng thái:** Hub `/teaching/randomizer` mở Vòng quay may mắn, Gọi học sinh ngẫu nhiên, Đua vịt, Đua ngựa và Chia nhóm.

## Sử dụng hub

- Trong **Công cụ → Chuẩn bị phiên**, nhập mỗi tên một dòng hoặc tải lớp. Tải lớp thay thế danh sách phiên. Tên trùng nhau giữ ID riêng.
- **Chọn tất cả** và **Bỏ chọn tất cả** áp dụng cho toàn bộ danh sách. Điều kiện tìm kiếm chỉ giới hạn phần hiển thị. Người đã đánh dấu vắng giữ trạng thái vắng cho đến khi khôi phục, hoàn tác hoặc đặt lại phiên.
- **Đặt lại phiên** giữ danh sách, bật lại lựa chọn và xóa lịch sử vắng mặt. Danh sách nằm trong bộ nhớ tab và mất khi tải lại. Toàn màn hình chỉ hiện tổng số đang tham gia.
- Máy chủ xác thực giáo viên và kiểm tra lớp thuộc quyền sở hữu trước khi đọc roster. Chỉ trả ID và tên của thành viên còn hoạt động, tối đa 200 người. Thiết lập âm thanh và giảm chuyển động dùng chung trong phiên. Sân khấu chuẩn bị hiện tại không phát hiệu ứng.
- Công cụ cụ thể có thể truyền `renderStage` từ Client Component vào `RandomizerLayout` để dùng phiên, thiết lập và sân khấu toàn màn hình. `ParticipantSelector` cũng có thể dùng độc lập với session do công cụ quản lý.
- Chạy `node scripts/randomizer-e2e.mjs` để kiểm tra bằng trình duyệt với Auth/REST fixture và dữ liệu tổng hợp trên loopback.

---

## 1. Nguyên tắc thiết kế

- **Độc lập runtime:** Engine nằm trong `lib/randomizer/`, không phụ thuộc React, Next.js, Supabase, Phaser, DOM hay animation. Chỉ dùng TypeScript + `zod` (validation) + Web Crypto (random).
- **Pure & immutable:** Mọi hàm là pure function; session state là immutable (mỗi thao tác trả về state mới).
- **Không dùng tên làm khóa:** Participant dùng `id` chuỗi ổn định làm khóa duy nhất. Học sinh trùng tên nhưng khác `id` là hợp lệ.
- **Không chứa dữ liệu nhạy cảm:** Participant model không mang mã cá nhân, secret, dữ liệu phụ huynh hay thông tin xác thực.
- **Không âm thầm sửa dữ liệu:** Dữ liệu không hợp lệ (trọng số sai, trùng ID, vượt giới hạn) đều ném lỗi thay vì bị lọc/sửa ngầm làm sai lệch kết quả.
- **Không suy luận giới tính/năng lực:** Chia đội và chọn ngẫu nhiên chỉ dựa trên `id`, `active` và `weight`, không thêm bất kỳ phân loại học sinh nào.

---

## 2. Cấu trúc module

| Tệp | Vai trò |
|---|---|
| `lib/randomizer/types.ts` | Types, zod schemas, hằng số giới hạn, `RandomSource`. |
| `lib/randomizer/participants.ts` | Validation + normalize danh sách, chuyển đổi từ roster lớp học, lọc active. |
| `lib/randomizer/random.ts` | Nguồn random, `randomInt` (rejection sampling), uniform/weighted pick, shuffle, sample, permutation. |
| `lib/randomizer/teams.ts` | Chia đội cân bằng theo số đội hoặc theo số thành viên. |
| `lib/randomizer/session.ts` | Session state (lịch sử, loại/khôi phục/undo/reset, exhausted). |
| `lib/randomizer/index.ts` | Public API (re-export). |

---

## 3. Participant Model

```ts
type Participant = {
  id: string;          // khóa ổn định, không rỗng, tối đa 120 ký tự
  name: string;        // tên hiển thị, không rỗng, tối đa 120 ký tự
  active: boolean;     // mặc định true
  weight?: number;     // trọng số nguyên dương tùy chọn (1..2^31-1)
};
```

- `parseParticipants(rows)` — validate + normalize, ném lỗi nếu rỗng, vượt **200 người**, trùng `id`, trọng số sai.
- `fromClassroomRoster(rows)` — chuyển roster lớp (`{ id, name, removed_at?, archived_at? }`) sang participants; học sinh `removed_at`/`archived_at` thành `active: false`.
- `activeParticipants(participants)` — lọc người hoạt động.
- `participantById(participants, id)` — tìm theo `id`.

Hằng số: `MAX_PARTICIPANTS = 200`, `MAX_WEIGHT = 2^31-1`, `MAX_TOTAL_WEIGHT = 2^32-1`.

---

## 4. Random Algorithms

`RandomSource = () => number` trả về số ngẫu nhiên đều trong `[0, 1)`, cho phép **dependency injection** để test xác định (deterministic). Nguồn mặc định `defaultRandomSource()` dùng Web Crypto (`crypto.getRandomValues`).

| Hàm | Mô tả |
|---|---|
| `randomInt(source, min, max)` | Số nguyên đều trong `[min, max]`, dùng **rejection sampling** để tránh modulo bias (không bao giờ dùng `value % range` trực tiếp để chọn). |
| `uniformPick(source, items)` | Chọn đều một phần tử. |
| `weightedPick(source, items)` | Chọn theo trọng số (phần tử thiếu `weight` mặc định 1). Kiểm tra trọng số và tổng trọng số. |
| `shuffle(source, items)` | Fisher–Yates (không dùng `array.sort` với comparator random). |
| `sample(source, items, count)` | Lấy mẫu `count` phần tử phân biệt không hoàn lại. |
| `weightedSample(source, items, count)` | Lấy mẫu theo trọng số không hoàn lại (lặp weighted pick trên pool còn lại). |
| `randomPermutation(source, items)` | Hoán vị ngẫu nhiên, dùng cho xếp hạng kết quả đua. |

### Đảm bảo tính công bằng

- `randomInt` loại bỏ modulo bias: với nguồn `[0,1)`, ánh xạ sang số nguyên 32-bit rồi bỏ các giá trị ở đuôi không chia hết cho `range` (rejection), nên mọi kết quả có xác suất bằng nhau.
- Fisher–Yates tạo mọi hoán vị với xác suất đều; không dùng `sort(() => Math.random() - 0.5)` vốn thiên lệch.
- Trọng số nguyên dương được cộng dồn chính xác (tổng ≤ 2^32-1) rồi chọn theo bucket tích lũy.

---

## 5. Session State

`RandomizerSession` là immutable:

```ts
type RandomizerSession = {
  participants: readonly Participant[]; // roster đầy đủ
  history: readonly SessionEvent[];     // nhật ký thao tác
  excluded: ReadonlySet<string>;        // id bị loại khỏi lượt chọn sau
};
```

Public API:

- `createSession(participants)` — khởi tạo.
- `pick(source, session, { count?, replacement?, weighted? })` — chọn 1 hoặc nhiều; `replacement: false` (mặc định) sẽ loại người đã chọn.
- `exclude(session, id)` — loại một người.
- `restore(session, id)` — khôi phục người đã loại.
- `undo(session)` — hoàn tác thao tác loại/khôi phục/chọn gần nhất.
- `reset(session)` — xóa lịch sử và mọi loại trừ.
- `available(session)` / `remaining(session)` / `isExhausted(session)` — danh sách còn lại, số còn lại, trạng thái hết danh sách.

Không lưu session vào database, localStorage hay remote API trong phiên bản này.

---

## 6. Team Grouping

- `splitByTeams(source, participants, teamCount)` — chia đều vào đúng `teamCount` đội (round-robin sau khi shuffle); chênh lệch số thành viên ≤ 1; số đội vượt số người thì đội thừa để trống.
- `splitBySize(source, participants, size)` — chia thành các đội tối đa `size` thành viên; đội cuối có thể ít hơn.

Cả hai đều loại người `inactive`, không bỏ sót/nhân đôi người hoạt động, không suy luận giới tính/năng lực.

---

## 7. Ví dụ sử dụng (cho các giai đoạn sau)

```ts
import { activeParticipants, createSession, defaultRandomSource, fromClassroomRoster, pick,
  randomPermutation, splitBySize, splitByTeams } from "@/lib/randomizer";

// 1. Từ roster lớp học
const participants = fromClassroomRoster(studentsWithMembership);

// 2. Random Wheel / Picker (không hoàn lại, có trọng số)
const session = createSession(participants);
const { picked, session: next } = pick(defaultRandomSource, session, { weighted: true });

// 3. Random Student Picker (không trùng)
const chosen = pick(defaultRandomSource, session, { count: 3 }).picked;

// 4. Duck/Horse Race (xếp hạng)
const ranking = randomPermutation(defaultRandomSource, activeParticipants(participants));

// 5. Random Team Generator
const teams = splitByTeams(defaultRandomSource, participants, 4);
const sizedTeams = splitBySize(defaultRandomSource, participants, 5);
```

> Tầng UI truyền `defaultRandomSource`. Test có thể truyền một nguồn xác định.

---

## 8. Lộ trình tích hợp (V1.7A.2+)

1. **Tools Hub / UI** — hub và giao diện phiên dùng chung đã có. Các công cụ cụ thể dùng `defaultRandomSource` khi thực hiện lượt chọn.
2. **Random Wheel** — đã tích hợp. Khi nhấn quay, `planWheelSpin` chụp danh sách khả dụng và gọi `pick` một lần. Góc dừng đưa tâm cung của ID đã chọn tới kim sau tối thiểu năm vòng. Chỉ khi kết thúc mới ghi phiên. Hủy hoặc rời trang bỏ lượt đang chờ.
3. **Random Student Picker** — đã tích hợp. Chọn máy quay tên, thẻ may mắn hoặc gọi ngay. Trong **Cài đặt phiên**, đặt số lượt gọi và chọn có hoàn lại nếu muốn cho phép lặp. **Lịch sử phiên** hiển thị số lần gọi theo ID và nút khôi phục. Đổi kiểu gọi giữ nguyên phiên.
4. **Shared Race Engine** — `race.ts` chốt thứ tự từ `randomPermutation`, lên lịch cán đích và dùng đồng hồ elapsed độc lập với trình vẽ. Tạm dừng giữ nguyên thời gian, chơi lại giữ nguyên kế hoạch. Duck Race và Horse Race dùng chung engine.
5. **Random Team Generator** — `splitByTeams` / `splitBySize`.
6. **Kết nối lớp học** — `fromClassroomRoster` từ dữ liệu `classrooms`/`students`/`classroom_members` hiện có.

**Đua vịt:** Chọn thời lượng 5–120 giây rồi bắt đầu. Đường đua theo dõi tối đa tám vị trí đầu. Bảng xếp hạng giữ tất cả người tham gia. Nút chơi lại giữ kế hoạch về đích, còn bắt đầu cuộc đua mới tạo một hoán vị mới. Giáo viên có thể loại người thắng khỏi lượt kế tiếp và hoàn tác trong cài đặt phiên.

**Đua ngựa:** Điều khiển như Đua vịt. **Đại diện đội** chia ngẫu nhiên danh sách sẵn sàng thành số đội đã nhập và dùng một ID đại diện cho mỗi đội. Chơi lại giữ nguyên cả đại diện lẫn thứ tự về đích.

**Chia nhóm:** Chọn số đội hoặc số người tối đa mỗi đội. Mỗi ID được xếp một lần và chênh lệch quy mô tối đa một người. Dùng hai ô chọn để đổi chỗ bằng bàn phím. Khóa đội hoặc thành viên để giữ vị trí khi chia lại. Nếu khóa làm mất cân bằng, mở bớt khóa theo thông báo. Có thể sao chép, tải CSV hoặc in riêng các đội. **Chuyển sang bảng điểm** chuyển tên, màu và biểu tượng đội trong bộ nhớ của tab.

### Sử dụng vòng quay

1. Mở **Vòng quay may mắn** từ hub. Nhập tên, mỗi dòng một người, hoặc tải một lớp mình quản lý. Danh sách thu gọn mặc định trên màn hình nhỏ.
2. Mở **Cài đặt phiên** để chọn màu, thời lượng, âm thanh, giấy màu, giảm chuyển động và cách chọn. Ở chế độ trọng số, nhập số nguyên dương theo giới hạn engine. Cung có góc theo tỷ lệ trọng số. Cung dưới 12° ẩn nhãn để tránh chồng chữ. Tên đầy đủ còn trong danh sách và hộp thoại kết quả.
3. Chọn **Quay vòng**. Phiên khóa các thao tác thay đổi trong khi quay và trong hộp thoại kết quả. Chế độ giảm chuyển động công bố ngay cùng kết quả. Âm thanh chỉ bắt đầu khi giáo viên nhấn quay và đã bật âm.
4. Lượt không hoàn lại tự loại người được chọn. **Giữ lại** khôi phục người đó. **Loại khỏi lượt sau** giữ trạng thái đã loại hoặc loại người đó trong chế độ có hoàn lại. **Hoàn tác lượt quay** tháo lượt vừa ghi. Đóng bằng Escape giữ kết quả hiện tại.
5. Mở **Lịch sử phiên** để xem thứ tự và số người còn lại ở từng lượt, hoặc khôi phục người đã loại. Khi hết người, cần khôi phục hoặc đặt lại. Đặt lại có xác nhận khi đã có lịch sử. Tải lại trang xóa phiên, danh sách, trọng số và lịch sử.

Trình chiếu dùng Fullscreen API hoặc hộp thoại toàn màn hình khi trình duyệt thiếu API. Lượt đang chạy tính theo thời gian thực và kết thúc khi trang có thể vẽ lại. Phiên và tên chỉ nằm trong bộ nhớ trình duyệt.

A.9 gom CSS của các công cụ trong layout Randomizer và dùng chung `PresentationStage` cho sân khấu, đóng bằng bàn phím và trả focus. Khi tải hoặc Chọn tất cả, công cụ vẫn tôn trọng danh sách loại của phiên.

Hub V1.7C.5 có ô tìm kiếm không phân biệt dấu, bộ lọc danh mục và mục yêu thích. [Hướng dẫn toàn bộ công cụ](CLASSROOM_TOOLS.md)
