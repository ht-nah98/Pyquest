# Vườn Code: kế hoạch triển khai tiếp

**Ngày:** 02/12/2026 · **HLV duyệt:** 02/12/2026, bắt đầu từ Đợt 1 bài 7–9
**Spec:** `../superpowers/specs/2026-12-02-vuon-code-design.md`

Giữ nguyên khuôn đã được HLV duyệt cho mọi bài:
- **mỗi bài một ý, một hình**: táo, ô vuông, chữ số;
- **Đoán → Chạy → Hiểu → Sửa → Tự làm**;
- dùng đúng màn code sẵn có. **Không thêm cơ chế mới** (AGENTS.md §9.15).

Mỗi đợt làm xong để ở **bản nháp**. HLV đọc lại hoặc dạy thử, em sửa theo góp ý, rồi mới mở cho các bé.

## Đợt 0 · Mở 7 bài đầu cho các bé (việc của HLV trước, rồi em)

1. HLV đọc lại hoặc dạy thử bài 0–6.
2. Em sửa câu chữ, độ khó, hình theo góp ý.
3. Em bỏ `draft: true` để các bé thấy khóa. Đẩy lên mạng.

Mỗi bài cần khoảng 1 buổi. Nếu buổi học ngắn, tách thành 2 buổi: phần slide và câu đố, rồi phần bài tập.

## Đợt 1 · Phần D–E: phép tính, lặp đến khi, danh sách, hàm có giá trị (6 bài)

- ✅ 02/12: bài 7–12 (bản nháp). **Chờ HLV đọc lại.** Bài 12 là dự án tự do: chấm "ít nhất 5 quả ở 5 chỗ", không có hình mẫu.

Tất cả bài dưới đây dùng khối sẵn có: `pq_assign`, `pq_aug`, `pq_print`, `pq_while`, `pq_list`, `pq_for_each`,
`pq_def` có `return`. Cách chấm cũng là những mục tiêu sẵn có: `matches`, `varEquals`, `printed`.

| Bài | Ý mới | Hình | Sửa | Tự làm | Toán lớp 4 |
|---|---|---|---|---|---|
| 7 · Đếm và cộng dồn | `total = total + 1`, `print` | táo và số đếm in ra | đếm 10 quả | táo trong 4 giỏ, mỗi giỏ 3 quả | cộng, nhân |
| 8 · Lặp đến khi | `while` | táo tới khi x < 300 sai | táo tới mép sân | hái tới khi đủ 8 quả | so sánh |
| 9 · Danh sách | `colors = ["red", ...]`, `for c in colors` | hàng táo nhiều màu | thêm một màu | tháp ô theo danh sách chiều cao | đọc số liệu |
| 10 · Hàm có nhiều tham số | `def draw_apple(x, y, color)` | táo đủ màu | thêm tham số cỡ | `def draw_box(x, y, size)` | |
| 11 · Hàm tính ra số | `return` | chu vi ô vuông in ra | diện tích | tính tiền táo | chu vi, diện tích |
| 12 · Dự án: Vườn của em | ôn tất cả | bé tự vẽ vườn trong Xưởng vẽ | | tranh tự do | |

## Đợt 2 · Câu đố "đọc code, đoán kết quả" (rải vào các bài có sẵn)

- ✅ 02/12: bài tập 3 "🔮 Đoán số" ở bài 1–11. Bé sửa `guess = 0` thành số em đoán; chấm `varEquals guess`. Đoán sai thì ô
  giá trị dưới sân cho thấy số thật. **Chờ HLV đọc lại.**

- Thêm 1 bài tập dạng câu đố vào mỗi bài 1–11. Bé đọc code ngắn, đoán giá trị của biến, rồi chạy để kiểm.
- Chấm bằng `varEquals` hoặc `printed`. Đây là phần câu đố logic và toán HLV đã chọn (A + C), làm theo cách đơn
  giản, không có robot lưới.

## Đợt 3 · Nối sang "Bay Qua Khe" (cần HLV quyết)

- ✅ 02/12: HLV duyệt. Bài 1–7, 10, 12 của Bay Qua Khe là **bài ôn** (`review: true`, ADR 0016): luôn mở, không chặn.
  Lộ trình bắt buộc: Bài 0 → 8 → 9 → 11 → 13 → … → 25.

- Bài 1–12 của Bay Qua Khe dạy lại phần nền mà Vườn Code đã dạy (biến, for, if, def, list, while).
- Em sẽ đối chiếu từng bài và đề xuất bé học xong Vườn Code thì vào thẳng phần game, từ Bài 13. Phần nền giữ lại
  làm bài ôn.
- Đổi lộ trình là việc khó lùi lại (§9.1), nên đợt này HLV duyệt trước khi em làm.

## Đợt 4 · Xưởng vẽ nối với bài học

- Thêm 3–4 mẫu vẽ dùng vòng lặp và hàm: vườn táo, bàn cờ, hàng rào. Như vậy Xưởng vẽ cũng luyện được ý của bài.
- Việc còn treo, chờ HLV:
  - đọc lại 6 mẫu vẽ cũ;
  - chọn hình từ Pixel Art Atlas;
  - sinh 6 ảnh nền (`assets/prompts/07-studio-backgrounds.md`).

## Thứ tự đề xuất

Đợt 0 → Đợt 1 (bài 7–9 trước, rồi 10–12) → Đợt 2 → Đợt 3 → Đợt 4.

Mỗi đợt em tự làm, không gọi subagent. Mỗi đợt kết thúc bằng: lint, typecheck, test, content:check, cả bộ e2e và
ảnh chụp ở 1280, 1866 và iPad.
