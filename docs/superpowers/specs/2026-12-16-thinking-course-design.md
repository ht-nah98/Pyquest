# Khóa "Tư Duy Code": giải bài, xem code của mình chạy thành hình

16/12/2026 · Bản thiết kế, chờ HLV duyệt

## 1. Vì sao

Các bé (3 học sinh lớp 4) đã học xong Vườn Code và Bay Qua Khe: biết biến, `for`, `if`, hàm, list, `while`, `return`.
Các bé **không muốn làm game nữa**. HLV muốn một chuỗi học dài để **đào tạo coder**: tư duy lập trình và tư duy toán,
giải bài toán bằng code, đi từ dễ lên dần tới khó, giống "300 bài code thiếu nhi" hay LeetCode, nhưng cho trẻ em.

Khác những bộ bài đó ở một điểm: cạnh ô code có vùng **phát lại chính code của bé** thành hình, từng bước. Ví dụ bé viết
lời giải sắp xếp A thì thấy lời giải A sắp xếp ra sao.

**Thành công nghĩa là:** bé đọc đề, tự nghĩ cách, viết hàm, nộp. Sai thì xem code chạy từng bước để tìm chỗ sai,
không cần HLV đọc code hộ.

## 2. Mục tiêu, không làm, phải tránh

**Mục tiêu (đợt đầu = Cấp 1, HLV chọn):**
- Khóa mới `tu-duy-code` trong danh sách khóa (HLV chọn cách A). Mỗi **chủ đề** là một bài: Hiểu → Code → Chơi thử.
- Cấp 1 có 4 chủ đề, mỗi chủ đề khoảng 10 bài tập (khoảng 40 bài):
  1. **Tính toán & biến:** chu vi, diện tích, đổi đơn vị, tiền thối lại.
  2. **Nếu… thì:** chẵn/lẻ, số lớn nhất trong 3 số, xếp loại điểm, năm nhuận.
  3. **Vòng lặp đếm:** tổng 1..n, tổng các số chẵn, giai thừa, đếm số chia hết.
  4. **Chữ số của một số:** tổng chữ số, đếm chữ số, đảo số, số đối xứng.
- Màn **giải bài** mới: đề + ví dụ | code | Chạy thử / Nộp | **xem code chạy**.
- Chấm bằng test: mỗi bài có ≥ 5 bộ dữ liệu, trong đó 2 bộ bé nhìn thấy (ví dụ), còn lại ẩn.
- Lộ trình 5 cấp (đã trình bày cho HLV, chưa làm):
  - Cấp 1 · Khởi động
  - Cấp 2 · Danh sách: duyệt list, tìm kiếm, chuỗi
  - Cấp 3 · Toán qua code: ước, bội, số nguyên tố, ƯCLN, Fibonacci, lặp lồng. Từ cấp này thêm kiểu bài "nhập vào, in ra".
  - Cấp 4 · Thuật toán: sắp xếp, tìm kiếm nhị phân, dict, lưới 2 chiều
  - Cấp 5 · Nâng cao: đệ quy, loang trên lưới, quy hoạch động nhập môn

**Không làm (đợt này):**
- Không có khối kéo thả, khay khối hay Blockly trên màn giải bài.
- Không làm kiểu bài "nhập vào, in ra" (`input()`/`print`). Schema chừa chỗ cho kiểu này, cấp 3 mới làm.
- Không làm trang "Phòng luyện" tự chọn bài (cách B), không làm bảng xếp hạng, không có thời gian giới hạn.
- Chưa làm các kiểu hình dãy ô, cột, lưới. Kiến trúc phải thêm được chúng mà không viết lại.

**Phải tránh (dù chạy được vẫn là hỏng):**
- Vùng hình chiếu **lời giải mẫu** thay vì code của bé.
- Một bức tường chữ / log thay cho hình (nguyên tắc "thành hình, không log").
- Bài nhảy độ khó: mỗi bài chỉ thêm **một** ý mới (AGENTS.md §9.15). Đề dài quá hai câu ngắn.
- Bắt bé dùng lệnh lạ không phải Python thật để hình chạy được (quy tắc vàng 6).
- Màn giải bài phải cuộn trang ở 1280×720 (§9.10).

## 3. Ràng buộc

- Quy tắc vàng của AGENTS.md §3, nhất là:
  - Package headless không đụng DOM.
  - Chạy tất định.
  - Nội dung là JSON và phải qua `content:check`.
  - Code tiếng Anh, chữ cho bé tiếng Việt.
  - Font VT323.
  - Không thêm dependency khi chưa có ADR.
- Tên hàm trong đề viết **tiếng Anh**, như các khóa trước (`draw_apple`): `perimeter`, `is_even`, `sum_to`, `digit_sum`.
- Bé gõ code trên laptop. iPad (1080×730) vẫn phải mở được màn này và xem hình chạy được, nhưng không cần tối ưu cho
  việc gõ trên iPad.
- Khóa để `draft: true` (chỉ HLV thấy) cho tới khi HLV đọc lại và dạy thử (§9.5, §9.7).

## 4. Các cách đã cân nhắc

**Đặt khóa ở đâu:**
- **A. Khóa mới trong danh sách khóa** ✅ HLV chọn. Dùng lại lộ trình, tiến độ, đồng bộ Supabase, bảng tiến độ của HLV
  và `content:check`. Khớp với một chuỗi học **theo thứ tự**.
- B. Khu "Phòng luyện" riêng giống Xưởng vẽ: giống LeetCode hơn, nhưng phải làm lại phần lưu tiến độ, phần HLV xem và
  phần kiểm nội dung, và bài Hiểu không có chỗ đặt. Để sau, có thể dùng chung dữ liệu với A.

**Bước Hiểu ở đâu:** HLV chọn **mỗi chủ đề mở đầu bằng một bài Hiểu**. Không chọn "bài nào cũng có Hiểu" (chậm, tốn công
soạn), cũng không bỏ quy tắc.

**Dạng bài:** HLV chọn **cả hai, theo cấp độ**: "viết hàm" từ cấp 1, "nhập vào, in ra" từ cấp 3.

**Làm hình từ code của bé (chỉ có một cách hợp lý):** chạy code của bé trong Pyodide, ghi lại từng bước gồm dòng đang
chạy và giá trị các biến, rồi web phát lại. Hai cách bị loại:
- Bắt bé gọi lệnh riêng như `a.swap(i, j)`: phá quy tắc vàng 6.
- Chiếu hình dựng sẵn của lời giải mẫu: phá mục đích của khóa.

## 5. Thiết kế

### 5.1 Nội dung (JSON)
- `content/courses/tu-duy-code/course.json`: các bài `t01`…`t04`. HLV mở Cấp 1 cho bé ngày 21/12/2026 (bỏ `draft`).
- Mỗi bài có ba bước:
  - **Hiểu** (`understand`): slide, có một slide xem lời giải mẫu chạy thành hình và bé **đoán** giá trị ở bước tiếp
    theo.
  - **Code** (`code`): các bài tập kiểu mới.
  - **Chơi thử** (`playtest`): xem mục 5.7.
- **Bài tập kiểu mới** (`kind: "problem"`), là một biến thể của `ExerciseSchema` bên cạnh bài tập có khối hiện có:
  - `function`: tên hàm, ví dụ `sum_to`.
  - `statement`: đề, ≤ 280 ký tự.
  - `starter`: `def sum_to(n):\n    ...`
  - `solution`
  - `tests`: mỗi test gồm `args` (JSON) và `expect` (JSON); `shown: true` cho 2 bộ ví dụ.
  - `view: "boxes"`: kiểu hình, cấp 1 chỉ có kiểu này.
  - `traceTest`: chỉ số của test được chiếu mặc định.
  - `level`: 1–3 sao. Bài 3 sao là **thử thách thêm** (mục 5.6).
  - `forbid` (tùy chọn): các lệnh không được dùng, ví dụ `["str"]` ở chủ đề 4 (mục 5.6).
- Bài nào cũng thêm được `hint` (gợi ý) cho bé bấm xem.
- **ADR mới:** bài tập `problem` không có khối. Đây là ngoại lệ của ADR 0008, chỉ áp cho kiểu bài này.

### 5.2 Chạy và chấm (`packages/runtime`, `packages/checker`, headless)
- **Chạy một test:** nạp code của bé, gọi `function(*args)` với bản sao dữ liệu, so kết quả với `expect` bằng `==`
  (số thực: sai số 1e-9). Có giới hạn số dòng như hiện tại (dừng vòng lặp vô tận). Lỗi Python thì báo bằng tiếng Việt
  như hiện tại.
- **Chạy thử:** chỉ chạy các test `shown`. **Nộp:** chạy tất cả test. Bài tính là xong (`exercisesDone`) khi qua hết.
  Sai một test ẩn thì cho bé thấy **bộ dữ liệu đó**, kết quả mong đợi và kết quả của bé (như LeetCode), rồi bấm "Xem
  code chạy với bộ này".
- **Ghi từng bước:** mở rộng `_tracer` trong `host.py.ts`. Với mỗi sự kiện `line`/`return` bên trong hàm của bé, ghi
  `{ line, vars: {tên: giá trị đã rút gọn}, changed: [tên], ret? }`.
  - Giới hạn 500 bước. Quá giới hạn thì báo "code chạy quá nhiều bước, hình chỉ chiếu 500 bước đầu".
  - Giá trị là số, chuỗi, bool, list ngắn; giá trị khác thì ghi bằng `repr` rút gọn như `_arg()` đang làm.
- Tất định: cùng code, cùng test thì cùng chuỗi bước. Có unit test.

### 5.2b Slide "đoán bước tiếp theo" ở bước Hiểu *(quyết định của người viết)*
- Kiểu slide mới. Chiếu lời giải mẫu chạy trên một bộ dữ liệu, dừng ở một bước, rồi hỏi "biến `s` sẽ bằng mấy?" với
  3–4 đáp án để chọn.
- **Tự học:** phải chọn đúng mới qua, giống câu hỏi slide hiện có. **Trình chiếu:** không chặn, HLV hỏi cả lớp.
- Các bước được **ghi sẵn lúc soạn bài** và lưu trong JSON của bài, nên slide không cần tải Pyodide.
  `content:check` chạy lại lời giải và báo lỗi nếu dữ liệu ghi sẵn không còn khớp.

### 5.3 Màn giải bài (`apps/web`)
```
┌ ← Bài 3.4 · Tổng các số chẵn ★★ ──────────────┬─ 👀 Xem code chạy · bộ: n = 6 ▾ ─┐
│ Đề + 2 ví dụ  (💡 Gợi ý)                       │  ┌───┐ ┌────┐ ┌───┐ ┌────┐      │
│ ┌ code ───────────────────────────────────┐   │  │n 6│ │i  4│ │   │ │s  6│ ← vàng│
│ │ def sum_even(n):                         │   │  └───┘ └────┘ └───┘ └────┘      │
│ │     s = 0                                │   │  dòng 4 đang chạy (tô trong code)│
│ │ ▶   for i in range(...)                  │   │  ⏮ ◀ ▶ ⏭  ▶ Phát  ━━━●━━ 7/19   │
│ └──────────────────────────────────────────┘   │  trả về: 12 ✓                   │
│ [▶ Chạy thử] [✓ Nộp]   ✓ ✓ ✗ ? ? ?             │                                 │
└────────────────────────────────────────────────┴─────────────────────────────────┘
```
- Toàn bộ nằm trong 1280×720, không cuộn trang. Kiểm thêm ở 1866×966 và iPad 1080×730.
- **Hộp biến:** mỗi biến của hàm là một hộp. Biến vừa đổi giá trị thì nhấp nháy vàng. Dòng code đang chạy được tô
  ngay trong trình soạn code.
- **Điều khiển:**
  - Tiến/lùi từng bước, phát tự động với 3 tốc độ.
  - Thanh kéo để tua.
  - Chọn bộ dữ liệu: các bộ ví dụ, bộ vừa làm sai, hoặc bộ bé tự gõ ở bước Chơi thử.
- Các nút Chạy thử, Nộp, Gợi ý đều là component dùng chung (§9.11). Thêm một dòng vào bảng màn × nút.
- Khay khối, bảng thư viện vẽ và khung sân vẽ **không** có trên màn này.

### 5.6 Thứ tự mở bài và lệnh bị cấm (HLV quyết)
- Bài tập trong một chủ đề mở **lần lượt**, như các khóa hiện có. Bài 3 sao không chặn: xong hết bài 1–2 sao là mở
  bước Chơi thử và chủ đề sau. Bài 3 sao vẫn mở để bé làm lúc nào cũng được, và có dấu "🏆 Thử thách".
- Chủ đề 4 (chữ số) **bắt dùng `%` và `//`**: `forbid: ["str"]`. Máy đọc code của bé bằng `ast` (đã có trong runtime).
  Thấy gọi `str(...)` thì báo "Thử không dùng str nhé: dùng % 10 và // 10" và không tính là xong, dù kết quả đúng.
  `content:check`: lời giải không được dùng lệnh bị cấm.

### 5.7 Bước Chơi thử *(quyết định của người viết)*
- Không phải màn riêng: đây là màn giải bài ở **chế độ thử dữ liệu**, trên một bài được chọn sẵn cho mỗi chủ đề
  (`playtestExercise` trong JSON bài).
- Mỗi tham số có một ô để bé gõ. Gõ sai kiểu thì báo bằng lời.
- Bé **đoán kết quả trước** rồi mới chạy. Máy chạy hàm của bé và lời giải mẫu, rồi so: "Em đoán 12, hàm của em trả về
  12, đáp án đúng là 12 ✓".
- Thử 3 bộ là xong bước này. Không bắt bé phải tìm ra lỗi.

### 5.4 Hai chế độ
- **Trình chiếu:** HLV mở bài Hiểu và bước Chơi thử như mọi bài khác. Ở màn giải bài, HLV dùng được vùng xem code chạy
  để giảng trên lớp.
- **Tự học:** như mọi khóa khác.

### 5.5 `content:check` (luật mới cho `problem`)
- Lời giải qua hết test; code khởi đầu **trượt** ít nhất một test.
- Có ≥ 5 test, đúng 2 test `shown`, không có test trùng nhau.
- Chạy lời giải trên `traceTest` không quá 500 bước.
- Tên hàm trong `starter` và `solution` khớp với `function`.
- Đề ≤ 280 ký tự.

## 6. Những điều HLV đã quyết
Khóa mới trong danh sách khóa (A); mỗi chủ đề mở bằng một bài Hiểu; dạng "viết hàm" trước, "nhập vào, in ra" từ cấp 3;
đợt đầu là Cấp 1 với 4 chủ đề; không kéo thả; hình phải là code của chính bé; bài 3 sao là thử thách thêm; chủ đề chữ số
bắt dùng `%` và `//`. AI soạn nháp đủ ~40 bài, HLV đọc lại và dạy thử trước khi bỏ `draft`.

Các mục đánh dấu *quyết định của người viết* (5.2b, 5.7) là đề xuất của Claude, HLV sửa được.

## 7. Để người làm tự quyết
Tên component và file; màu, cỡ của hộp biến (theo hệ màu sẵn có); cách rút gọn giá trị dài; thứ tự cụ thể của các bài
trong một chủ đề (vẫn theo luật mỗi bài một ý mới); câu chữ slide. Tất cả câu chữ phải để HLV đọc lại trước khi bé thấy.
