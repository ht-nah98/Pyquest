# Tư Duy Code · Cấp 2 · Danh sách

21/12/2026 · Bản thiết kế ngắn, HLV đã duyệt. Tiếp nối `2026-12-16-thinking-course-design.md`.

## 1. Vì sao, và việc cần làm

Cấp 1 đã mở cho bé (21/12/2026). HLV muốn soạn tiếp Cấp 2 · Danh sách. Cùng ngày HLV quyết mở luôn cho bé, không chờ dạy thử.

Bé đã gặp list ở Bay Qua Khe: bài l11 và l19 có `for x in xs`, `len`, `xs[i]`, `append`. Bé chưa học chuỗi theo
từng chữ.

## 2. Các cách đã cân nhắc (HLV chọn)

Ở phần 👀 Xem code chạy, list nên hiện ra sao:

- **A. Dãy ô có chỉ số** ✅ HLV chọn. Mỗi phần tử là một ô, dưới ô ghi 0, 1, 2…; ô mà vòng lặp đang xét được tô vàng.
  Bé thấy vòng lặp đi qua từng ô.
- B. Giữ như cũ, list là một dòng chữ `[3, 1, 4]`: soạn được ngay, nhưng bé khó thấy phần tử đang xét.

## 3. Thiết kế

**Nội dung:** 4 bài (chủ đề) `t05`…`t08`, mỗi bài khoảng 10 bài tập, cùng nhịp Hiểu → Code → Chơi thử như Cấp 1.
Thêm phần "Cấp 2 · Danh sách" vào lộ trình. Mỗi bài để `draft: true`: khóa vẫn mở, nhưng bé chưa vào được Cấp 2, còn
HLV thấy cả 4 bài trong 🧪 Dạy thử.

1. **Duyệt danh sách** (`for x in xs`): tổng, đếm, trung bình, lớn nhất, nhỏ nhất, đếm số chẵn, đếm số lớn hơn k…
   Cấm `sum`, `max`, `min` để bé tự viết vòng lặp.
2. **Chỉ số và tìm kiếm** (`xs[i]`, `range(len(xs))`): phần tử cuối, có trong list không, vị trí đầu tiên (không có
   thì trả về -1), đếm số lần xuất hiện, vị trí số lớn nhất, list có tăng dần không…
3. **Tạo list mới** (`append`): nhân đôi, lọc số chẵn, các số từ 1 tới n, đảo ngược, cộng hai list theo từng cặp…
   Cấm `reversed`, `sorted`.
4. **Chuỗi** (`for ch in s`, `s[i]`): đếm chữ, đếm một chữ cái, đảo chuỗi, đối xứng, đếm nguyên âm…

Bài 3 sao vẫn là 🏆 thử thách thêm.

**Hình dãy ô** (kiểu hình mới `view: "cells"`, Cấp 1 giữ `boxes`):

- Biến là list hoặc chuỗi (≤ 30 phần tử) hiện thành một dãy ô có chỉ số.
- Các biến khác vẫn là hộp như cũ.
- **Mũi tên chỉ ô** do máy ghi lúc chạy, lưu trong mỗi bước dưới dạng `at: { xs: [{ name: "i", index: 2 }] }`:
  - Code có `xs[i]` và `i` là số nằm trong list: ô `i` có tên `i` bên dưới.
  - Đang ở trong vòng `for x in xs`: ô của lượt hiện tại có tên `x`. Máy đếm số lần dòng `for` chạy lại.
- Ô có mũi tên thì tô vàng. Ô vừa đổi giá trị thì nhấp nháy như hộp. Hai mũi tên được trên một list (`i`, `j`).
- Slide 🎞️ đoán bước tiếp theo dùng chung dữ liệu này. Các bước ghi sẵn của Cấp 1 không đổi, vì `at` chỉ có khi có
  mũi tên.

**Kiểm:** unit test cho phần ghi `at` (runtime) và phần dựng ô (web). Thêm e2e cho dãy ô và chụp ảnh ở 1280×720,
1866×966 và iPad. `content:check` xanh.

## 4. Không làm

- Không làm "nhập vào, in ra".
- Không có kiểu hình cột hay lưới.
- Không mở Cấp 2 cho bé khi HLV chưa dạy thử.

## 5. Để người làm tự quyết

Thứ tự và câu chữ từng bài tập (mỗi bài một ý mới); cỡ và màu ô; tên component.
