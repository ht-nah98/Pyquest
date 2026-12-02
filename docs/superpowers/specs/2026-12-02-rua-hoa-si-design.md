# Khóa "Rùa Họa Sĩ": học biến, lặp, hàm bằng vẽ rùa và câu đố robot

> **Đã bỏ (02/12/2026).** HLV dạy thử bản đợt 1 và đánh giá kém: quá cầu kỳ (rùa, đi từng bước, ô 👣). Thay bằng
> `2026-12-02-vuon-code-design.md`.

**Ngày:** 02/12/2026 · **HLV duyệt:** 02/12/2026 ("Duyệt, làm đợt 1")

## 1. Vì sao

- Các bé học PyQuest là **học sinh lớp 4**. Tài liệu PyQuest đang ghi người học là học sinh cấp 2; cần sửa lại
  cho đúng.
- Các bé đã học **xong thế giới 1–6 của CodeQuest** (tuần tự, lặp, sửa lỗi, điều kiện, chờ đến khi, robot), nhưng
  **chưa học** biến, hàm và góc.
- Khóa "Bay Qua Khe" đòi biến, hàm, phép tính và chuyển động **cùng lúc**, lại phải gõ Python, nên quá sức các bé.
- HLV muốn có những màn **dạy logic của máy tính và toán**, đơn giản, không màu mè: tập trung vào việc **thấy được
  giá trị** của biến và **thấy được hình** mà code tạo ra.

## 2. HLV đã chọn

- **A + C:**
  - A: khóa vẽ bằng rùa cầm bút;
  - C: xen kẽ các bài câu đố logic và số.
- **Đơn giản:** không thêm vật phẩm, sự kiện hay hiệu ứng trang trí. Thêm gì cũng phải dạy được một khái niệm
  lập trình.

## 3. Mục tiêu và giới hạn

**Mục tiêu**

Sau khóa, bé tự viết được và giải thích được:
- vòng `for` vẽ đa giác;
- biến `size` làm hình to, nhỏ;
- `def` có tham số;
- `if` chọn màu.

Bé cũng làm được các phép toán lớp 4 qua code: góc 360 : n, chu vi, nhân, chẵn lẻ.

**Không làm**
- Không vật phẩm, điểm, coin, sự kiện, âm thanh mới.
- Không đổi khóa "Bay Qua Khe", ngoài việc ghi "học sau Rùa Họa Sĩ".

**Không được để xảy ra**
- Bài nào cũng chỉ dạy **một** ý mới.
- Không có bài nào mà bé qua được mà không hiểu, ví dụ nhờ bấm thử bừa các con số.

## 4. Cách làm đã chọn

### 4.1 Chỗ đặt

- **Thẻ khóa thứ ba** ở trang chọn khóa. Khóa có id `rua-hoa-si`, sân 600 × 600, và đứng **đầu** danh sách khóa.
- Thẻ "Bay Qua Khe" ghi thêm: học sau Rùa Họa Sĩ.
- Khóa dùng lại toàn bộ màn bài học hiện có:
  - nhịp 5 bước;
  - khối ⇄ code song song;
  - nhiều bài tập trong một bài;
  - 👀 hình mẫu, "Giống mẫu N%", 🔑 Đáp án.

### 4.2 Lệnh rùa (thư viện `pyquest`, cần ADR 0015)

Tên lệnh lấy theo module `turtle` của Python thật, để sau này bé chuyển sang Python thường không phải học lại:

| Lệnh | Làm gì |
|---|---|
| `forward(n)` / `backward(n)` | đi thẳng n điểm ảnh, vẽ nét nếu bút đang hạ |
| `left(độ)` / `right(độ)` | quay tại chỗ |
| `penup()` / `pendown()` | nhấc bút, hạ bút |
| `pencolor("red")`, `pensize(n)` | màu và độ dày nét |

- Rùa bắt đầu ở **giữa sân, quay sang phải** (như Python), bút đen dày 3.
- Nét vẽ là sự kiện `line` đã có, nên cách chấm `matches` dùng được ngay.
- Thêm một sự kiện `turtle` để sân vẽ con rùa ở chỗ và hướng cuối cùng.

### 4.3 Câu đố robot (C)

- Lệnh: `move()`, `turn_left()`, `turn_right()`, `pick()`. Đây là robot trên lưới ô **giống thế giới 6 của
  CodeQuest** mà bé đã quen.
- Bài tập khai báo bản đồ trong JSON: số ô, chỗ xuất phát, ⭐ cần nhặt, 🧱 tường, 🏁 đích.
- Đâm vào tường thì báo lỗi tiếng Việt ở đúng dòng code.
- Mục tiêu chấm mới: `reached` (tới 🏁) và `pickedAll` (nhặt hết ⭐).
- Câu đố số dùng các mục tiêu đã có: `varEquals` (biến có giá trị đúng) và `printed` (in ra đúng chữ).

### 4.4 Thấy được giá trị

Đây là thứ duy nhất được thêm vào giao diện.
- Bấm ▶ thì rùa hoặc robot **đi chậm từng bước**.
- Bảng giá trị (`VarWatch`) hiện giá trị biến **tại bước đang vẽ**, chứ không chỉ giá trị cuối.

Ví dụ, khi rùa vẽ cạnh thứ 3 của hình vuông, bảng ghi `i = 2   size = 80`. Bé thấy `i` tăng dần theo từng vòng
lặp. Muốn vậy, runtime phải ghi lại giá trị biến kèm mỗi bước vẽ.

### 4.5 Xưởng vẽ

Thêm khối và lệnh rùa vào hộp khối của Xưởng, và thêm 2 mẫu vẽ bằng rùa: ngôi sao và bông hoa. Không thêm gì khác.

### 4.6 Lộ trình (6 chặng, khoảng 18 bài)

| Chặng | Ý mới | Vẽ (A) | Câu đố (C) |
|---|---|---|---|
| 1 · Đi và quay | lệnh nối nhau, góc vuông | chữ L, cầu thang | robot nhặt ⭐ |
| 2 · Lặp | `for i in range(n)` | hình vuông, hàng rào | đọc code, đoán robot dừng ở đâu |
| 3 · Biến | biến là hộp có tên, đổi một chỗ là đổi cả hình | hình vuông to nhỏ bằng `size` | hộp số: cộng, đếm |
| 4 · Góc và đa giác | 360 : n, chu vi | tam giác, lục giác, ngôi sao | tính góc, tính chu vi bằng code |
| 5 · Hàm | `def` có tham số | `def flower(size)`, vẽ cả vườn | robot dùng hàm tự đặt |
| 6 · Điều kiện và hoa văn | `if`, lặp lồng nhau | xoắn ốc, đối xứng, tô màu chẵn lẻ | chẵn lẻ, so sánh |

- Cuối khóa: một tranh tự do trong Xưởng vẽ.
- Chữ trên slide ngắn, mỗi slide một ý, giọng hợp **lớp 4**.

## 5. Phần để người làm tự quyết

Thứ tự viết code, tên file, chi tiết bản đồ JSON, tốc độ rùa đi.

**Em tự quyết** (HLV có thể sửa):
- tên khóa "Rùa Họa Sĩ";
- rùa bắt đầu quay sang phải;
- lệnh `penup` viết liền, không có dấu gạch dưới, giống Python.

## 6. Làm theo đợt

1. **Đợt 1:** lệnh rùa, bảng giá trị theo từng bước, khung khóa, chặng 1–2 (6 bài). HLV dạy thử.
2. **Đợt 2:** robot lưới và chặng 3–4.
3. **Đợt 3:** chặng 5–6 và phần thêm vào Xưởng vẽ.

Bài nào chưa được HLV đọc lại thì để `hidden: true` (§9.5).
