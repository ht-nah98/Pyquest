# 0020. 🪜 Vẽ từng bước: tranh hướng dẫn trong Xưởng vẽ

17/12/2026 · Chấp nhận (HLV duyệt hướng A và thiết kế ngắn, spec `superpowers/specs/2026-12-17-guided-drawing-design.md`)

## Bối cảnh
Xưởng vẽ là phần các bé thích nhất, nhưng chỉ có đề một câu (💡) và tranh mẫu mờ (📐). HLV muốn dạy **cách nghĩ khi
vẽ**: tách vật thành hình khối, thứ tự lớp, đối xứng, lặp, ngẫu nhiên, tự đặt lệnh. Khóa rùa và các khóa nháp khác đã
bị gỡ vì nặng (ADR 0015, AGENTS.md §9.16), nên không làm khóa mới.

## Quyết định
- Nội dung: mảng `guides` trong `studio.json`. Mỗi bước có `code` là **cả tranh tới hết bước đó**; `content:check`
  luật 16 đòi mỗi bước vẽ lại đúng mọi hình của bước trước rồi thêm hình. Nhờ vậy app tách được "hình đã xong" và "hình
  của bước này" chỉ bằng cách đếm hình, không cần đánh dấu tay.
- Lưu: tranh nhớ `studio.guide` (không đổi, giữ khi gộp hai máy như `template`) và `studio.step` (theo bản đổi sau).
- Sân vẽ: thêm `StageHandle.parts()` (`stage/parts.ts`), tách khỏi `ghost()` của 📐. Ảnh ⬇️ Tải tranh không có lớp này.
- Chấm: "Giống bước này" dùng `likeness()` sẵn có với code của bước; ✓ từ 70%. Không khóa bước.

## Hệ quả
- Thêm tranh mới chỉ cần sửa JSON. Bước sau không được đổi hình của bước trước; muốn "sửa" thì đổi ở bước đầu tiên có
  hình đó.
- Bước có `random_int` vẫn chạy tất định nhờ seed cố định, miễn là lệnh ngẫu nhiên của bước sau nằm sau các lệnh cũ.
