# 0015. Lệnh rùa: forward, left, right, penup, pendown, pencolor

02/12/2026 · **Đã bỏ** (02/12/2026): HLV đánh giá khóa rùa quá cầu kỳ. Code đã gỡ, thay bằng khóa "Vườn Code"
(`superpowers/specs/2026-12-02-vuon-code-design.md`).

## Bối cảnh

Các bé lớp 4 mới học xong CodeQuest thế giới 1–6, chưa học biến, hàm và góc. Vẽ bằng con rùa cầm bút là cách đã
được dùng nhiều với lứa tuổi này để dạy lặp, góc và đo đạc
(`superpowers/specs/2026-12-02-rua-hoa-si-design.md`).

## Quyết định

**Lệnh trong `pyquest`**
- Tên lệnh lấy theo module `turtle` của Python: `forward(n)`, `backward(n)`, `left(độ)`, `right(độ)`, `penup()`,
  `pendown()`, `pencolor(màu)`.
- Bé chuyển sang Python thật thì vẫn dùng đúng các tên này.

**Vị trí và hướng**
- Rùa bắt đầu ở giữa sân, quay sang phải (hướng 0), bút hạ, màu đen, nét dày 3. Mỗi lần chạy thì đặt lại từ đầu.
- `left` quay ngược chiều kim đồng hồ trên màn hình. Vì trục y hướng xuống, `left(90)` làm rùa quay mặt lên trên.

**Sự kiện gửi cho trang**
- Khi bút hạ, `forward` gửi sự kiện `line` đã có. Nhờ vậy cách chấm `matches`, lệnh `shifts`, 📞 Cuộc gọi và
  ⬇️ Tải tranh đều chạy được mà không phải sửa.
- Sau mỗi lệnh, trừ `pencolor`, rùa gửi thêm một sự kiện `turtle`: chỗ đứng, hướng, trạng thái bút, và **các
  biến của bé lúc đó** (`vars`).
  - `vars` lấy biến riêng của hàm đang chạy (nếu có), rồi tới biến của cả file. Chỉ giữ số, chữ, đúng/sai; tối đa
    20 tên.
  - Trang dùng `vars` để hiện "👣 Bước này": khi rùa đang vẽ, bé thấy `i` tăng dần theo từng vòng lặp.

**Trên sân**
- Sân chỉ vẽ **một** con rùa, ở sự kiện `turtle` cuối cùng đã hiện: một mũi tên xanh.
- Khi chạy lại từng bước, rùa đi 120 ms một bước, cả lượt không quá 8 giây. Lệnh vẽ của chương trình không có rùa
  vẫn hiện nhanh như trước.

**Khối kéo thả**
- Thêm nhóm khối "🐢 Rùa" (`pq_forward` … `pq_pencolor`). Code và khối đổi qua lại được mà không mất gì.

## Hệ quả

- Sự kiện `turtle` không thuộc tranh: bộ chấm `rasterize` và `drawEvent` bỏ qua nó.
- Mỗi bước rùa tốn thêm một sự kiện, nên giới hạn 5000 sự kiện tới sớm hơn khoảng hai lần.
- Lệnh rùa chưa có trong 📘 Thư viện của Xưởng vẽ, chừng nào khóa Rùa Họa Sĩ còn là bản nháp (`lesson` trỏ vào bài
  r01–r03).
