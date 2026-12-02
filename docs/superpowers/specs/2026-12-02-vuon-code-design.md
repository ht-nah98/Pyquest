# Khóa "Vườn Code": mỗi bài một ý, một hình

**Ngày:** 02/12/2026 · **HLV duyệt:** 02/12/2026 ("Đúng, làm cả lộ trình"; "Gỡ hết" phần rùa)
**Thay cho:** `2026-12-02-rua-hoa-si-design.md` (đã bỏ)

## 1. Vì sao

HLV dạy thử khóa Rùa Họa Sĩ và đánh giá **kém**: quá cầu kỳ (rùa, đi từng bước, ô 👣). HLV muốn:

- **Đơn giản:** mỗi bài giải thích một kiến thức lập trình rồi cho bé thấy ngay bằng hình. Ví dụ: dùng vòng `for` để
  tăng từ 1 quả táo lên 10 quả, hoặc xếp các ô vuông bằng vòng lặp.
- **Chỉ một hình trực quan** cho mỗi ý, vẽ bằng các lệnh sẵn có: `draw_circle` (quả táo) và `draw_rect` (ô
  vuông).

Người học: học sinh **lớp 4** đã xong CodeQuest thế giới 1–6, chưa học biến, hàm, góc.

## 2. Cách dạy, theo nghiên cứu

Mỗi bài theo **PRIMM** (Sentance và cộng sự 2019; Raspberry Pi Foundation): Đoán → Chạy → Hiểu → Sửa → Tự làm. Hai
nguyên tắc đi kèm:
- **Đọc code chạy được trước khi viết.**
- **Mỗi bài thật nhỏ**: nghiên cứu sau đó thấy bước "Tự làm" quá khó khi bài có nhiều câu lệnh.

Thứ tự Dùng → Sửa → Tạo lấy theo Lee và cộng sự (2011).

Gắn 5 bước PRIMM vào 4 bước sẵn có của một bài:

| Bước của bài | PRIMM | Có gì |
|---|---|---|
| Hiểu (`understand`) | Đoán | một slide nói ý mới kèm code mẫu, một câu đố "code này vẽ gì?" |
| Thiết kế (`design`) | Hiểu | một slide giải thích từng dòng, một câu đố về một chi tiết (i bằng mấy…) |
| Code (`code`) | Chạy, Sửa, Tự làm | bài tập 1 **Sửa** (code khởi đầu chính là code mẫu, đổi một chỗ); bài tập 2 **Tự làm** (hình mới, cùng ý) |
| Chơi thử (`playtest`) | Sửa thêm | một slide gợi ý đổi số để xem hình thay đổi |

## 3. Không làm

- Không có lệnh mới, không có cơ chế mới trên màn hình.
- Dùng đúng màn code đang có: khối ⇄ code, ▶ Chạy ra hình, 👀 hình mẫu, chấm "Giống mẫu ≥ 90%", 🔑 Đáp án.

## 4. Lộ trình (7 bài, sân 600 × 600)

| Bài | Ý mới | Hình mẫu (Đoán, Chạy) | Sửa | Tự làm |
|---|---|---|---|---|
| 0 · Lệnh chạy lần lượt | mỗi dòng một việc, từ trên xuống | 2 quả táo | thêm quả thứ 3 | 3 ô vuông xanh |
| 1 · Vòng lặp for | `for i in range(n)` lặp n lần | 3 quả táo | 3 quả thành 10 quả | 5 ô vuông |
| 2 · Dùng i | i đổi chỗ, đổi cỡ | cột táo | táo to dần | cầu thang ô vuông |
| 3 · Biến | hộp có tên, sửa một chỗ | `count = 4` quả | 8 quả màu vàng | ô vuông cạnh `size` |
| 4 · Lặp lồng nhau | hàng × cột (phép nhân) | lưới 2 × 3 ô | lưới 4 × 5 | vườn táo 3 × 4 |
| 5 · Nếu… không thì… | `if i < 3` | táo đỏ, táo xanh | 2 quả đầu đỏ | ô chẵn vàng, ô lẻ cam (`%`) |
| 6 · Hàm | `def draw_apple(x, y)` | 2 quả có cuống | thêm 1 quả | 5 quả bằng vòng lặp |

- Tên biến và tên hàm bé viết bằng tiếng Anh (Python thật). Chữ giải thích bằng tiếng Việt, giọng lớp 4, mỗi slide
  một ý.
- Cách chấm: `noError` và `matches`; thêm `varEquals` cho bài biến và `called` cho bài hàm.

## 5. Chỗ đặt

- Khóa có id `vuon-code`, **bản nháp** (chỉ HLV thấy) cho tới khi HLV đọc lại.
- Khóa đứng đầu danh sách. "Bay Qua Khe" ghi `after: "vuon-code"`.
- Tên "Vườn Code" là em tự đặt, HLV có thể đổi.
