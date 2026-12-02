# 0016. Bài ôn: luôn mở, không chặn bài sau

02/12/2026 · Chấp nhận (HLV duyệt 02/12: "Duyệt, làm đi")

## Bối cảnh

Khóa "Vườn Code" dạy phần nền cho lớp 4: lệnh, `for`, biến, lưới, `if`, hàm, `while`, danh sách, `return`
(`superpowers/specs/2026-12-02-vuon-code-design.md`). Bài 1–12 của "Bay Qua Khe" dạy lại phần lớn những thứ đó.
Trước đây bé phải xong bài trước mới mở được bài sau, nên bé đã học Vườn Code vẫn phải học lại 12 bài.

## Quyết định

- Thêm ô tùy chọn `review: true` vào bài học (`OpenLessonSchema`, `LessonHeadSchema`, `headOf`).
- Bài ôn **luôn mở** với bé, và **không chặn**: bài sau chỉ chờ bài gần nhất trước nó mà không phải bài ôn
  (`lessonStatus`).
- Bản đồ khóa ghi nhãn "Ôn · học hay bỏ qua đều được".
- Bay Qua Khe: bài 1–7, 10, 12 là bài ôn.
- Bài 8 (`elif`), 9 (`and`, `or`, `not`) và 11 (danh sách: `[i]`, `append`, `len`) vẫn bắt buộc, vì Vườn Code chưa dạy
  và phần game cần đến.
- Lộ trình bắt buộc của Bay Qua Khe thành: Bài 0 → 8 → 9 → 11 → 13 → … → 25.

## Hệ quả

- Bé chưa học Vườn Code cũng bỏ qua được bài ôn. HLV muốn bé học nền trước thì nhắc bé học Vườn Code trước (khóa
  đứng đầu danh sách).
- Số bài "0/26" trên thẻ khóa vẫn đếm cả bài ôn.
- Bài ẩn và bài nháp vẫn chặn bài sau như cũ; chỉ bài ôn được bỏ qua.
