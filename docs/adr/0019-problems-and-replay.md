# 0019. Khóa Tư Duy Code: bài "viết hàm" chấm bằng test, xem code của bé chạy từng bước

16/12/2026 · Chấp nhận (HLV duyệt spec `superpowers/specs/2026-12-16-thinking-course-design.md`) · Ngoại lệ của ADR 0008

## Bối cảnh
Các bé đã xong Vườn Code và Bay Qua Khe, không muốn làm game nữa. HLV muốn một chuỗi bài luyện tư duy lập trình và tư
duy toán, kiểu "300 bài code thiếu nhi" / LeetCode, chỉ gõ code, và có chỗ cho bé **xem chính code của mình chạy** thành
hình (ví dụ sắp xếp: thấy lời giải của em đổi chỗ thế nào).

## Quyết định
- Bài học có thêm `problems` (thay cho `exercises`, không có cả hai). Mỗi bài toán gồm: tên hàm, đề, code khởi đầu, lời
  giải, ≥ 5 test (`args` → `expect`, đúng 2 test `shown`), `level` 1–3, `view: "boxes"`, `traceTest`, `hints`, `forbid`.
  Bài toán **không có khối**: đây là ngoại lệ của ADR 0008, chỉ cho `problems`.
- `@pyquest/runtime` có `runProblem`: chạy file, gọi hàm một lần cho mỗi test (args là bản sao mới), so bằng `==`
  (True/False không bằng 1/0, số thực sai số 1e-9, tuple tính như list), có giới hạn dòng cho từng lần gọi. Một lần gọi
  được **ghi lại từng bước** bằng `sys.settrace`: dòng sắp chạy và các biến của hàm, tối đa 500 bước. `forbid` tìm tên
  bị cấm bằng `ast` (chủ đề chữ số cấm `str`, HLV quyết).
- Màn `/l/:id/code` của bài có `problems` là màn giải bài riêng (`features/problem`): đề, ví dụ, code, ▶ Chạy thử (chỉ
  ví dụ), ✓ Nộp (mọi test), chấm từng bộ, 👀 Xem code chạy (hộp biến sáng vàng khi đổi, tô dòng trong code, tiến/lùi,
  phát, tua). Trượt một bộ ẩn thì bé được thấy bộ đó và xem code chạy với nó.
- Bài 1–2 ★ mở lần lượt và phải xong mới qua bài; bài 3 ★ là 🏆 thử thách, không chặn (HLV quyết).
- Hai widget slide: 🎞️ `traceQuiz` (lời giải mẫu chạy tới một bước rồi hỏi bước sau; các bước được ghi sẵn bằng
  `npm run content:traces`, `content:check` chạy lại để so) và 🧪 `tryOwn` (bé gõ dữ liệu, đoán, xem hàm của mình chạy;
  3 lần thử là xong bước Chơi thử; số lần lưu ở `quizAnswers["try:<slide>"]`).
- Luật 15 của `content:check`: lời giải qua mọi test và không dùng thứ bị cấm, code khởi đầu trượt ít nhất một test, lần
  chạy được chiếu ≤ 500 bước; slide `traceQuiz` có quiz và các bước không cũ.

## Hệ quả
- Không đổi code khối, không thêm dependency. Dữ liệu tiến độ dùng lại `exercises` / `exercisesDone`, nên bảng tiến độ
  và trang bé của HLV chạy như cũ; HLV xem code bài toán và chạy mọi test ở `/coach/s/:id/l/:lesson`.
- Kiểu hình mới (dãy ô, cột, lưới cho sắp xếp, tìm kiếm…) chỉ cần thêm giá trị `view` và một component vẽ; dữ liệu
  từng bước đã có đủ (giá trị list giữ nguyên dạng list, tối đa 50 phần tử).
- Kiểu bài "nhập vào, in ra" (cấp 3) sẽ cần thêm vào `runProblem` (stdin, so chữ in ra).

## Bổ sung 21/12/2026: kiểu hình dãy ô (Cấp 2 · Danh sách)
- `view: "cells"`: biến là list hoặc chuỗi (≤ 30 phần tử) hiện thành dãy ô có chỉ số; biến khác vẫn là hộp. Cấp 1
  giữ `view: "boxes"`. Thiết kế: `docs/superpowers/specs/2026-12-21-thinking-level2-design.md`.
- Máy ghi mũi tên ngay lúc chạy, trong mỗi bước: `at: { xs: [{ name, index }] }` (tối đa 2 mũi tên một list).
  - `xs[i]` với `i` là một tên: mũi tên `i`, khi `i` nằm trong list.
  - `for x in xs`: mũi tên `x` luôn nằm dưới ô mà `x` đang giữ. Máy đếm số lần dòng `for` chạy lại từ thân vòng lặp.
- Bước có `return` không có mũi tên. Các bước ghi sẵn của slide 🎞️ lưu luôn `at`; bài Cấp 1 không có `at` nên không
  đổi.
