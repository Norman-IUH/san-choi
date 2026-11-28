# Classroom Randomizer Engine — V1.7A.1

Tài liệu mô tả Shared Classroom Randomizer Engine dùng chung cho các công cụ lớp học V1.7 (Random Wheel, Random Student Picker, Duck Race, Horse Race, Random Team Generator và các công cụ random bổ sung).

> **Trạng thái:** V1.7A.1 chỉ hoàn thành **core engine + unit tests**. Chưa có UI, Tools Hub, hay bất kỳ công cụ randomizer cụ thể nào. V1.7A chỉ hoàn tất khi các công cụ UI được xây dựng trên engine này (xem mục "Lộ trình tích hợp").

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
import { parseParticipants, createSession, pick, splitByTeams, splitBySize, fromClassroomRoster } from "@/lib/randomizer";

// 1. Từ roster lớp học
const participants = fromClassroomRoster(studentsWithMembership);

// 2. Random Wheel / Picker (không hoàn lại, có trọng số)
const session = createSession(participants);
const { picked, session: next } = pick(undefined, session, { weighted: true });

// 3. Random Student Picker (không trùng)
const chosen = pick(undefined, session, { count: 3 }).picked;

// 4. Duck/Horse Race (xếp hạng)
const ranking = randomPermutation(undefined, activeParticipants(participants));

// 5. Random Team Generator
const teams = splitByTeams(undefined, participants, 4);
const sizedTeams = splitBySize(undefined, participants, 5);
```

> Ghi chú: `undefined` ở vị trí `source` nghĩa là dùng nguồn mặc định; tầng UI sẽ truyền `defaultRandomSource` (hoặc một nguồn test) tường minh.

---

## 8. Lộ trình tích hợp (V1.7A.2+)

1. **Tools Hub / UI** — xây giao diện cho từng công cụ, gọi các hàm engine trên với `defaultRandomSource`.
2. **Random Wheel** — `weightedPick` + `pick({ replacement })` cho vòng quay; kết quả lưu vào `session.history`.
3. **Random Student Picker** — `pick({ count, replacement: false })` + `exclude`/`undo`/`reset`.
4. **Duck Race / Horse Race** — `randomPermutation` để xếp hạng; `splitByTeams` cho chế độ đội.
5. **Random Team Generator** — `splitByTeams` / `splitBySize`.
6. **Kết nối lớp học** — `fromClassroomRoster` từ dữ liệu `classrooms`/`students`/`classroom_members` hiện có.
