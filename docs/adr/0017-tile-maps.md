# 0017. Bản đồ ô vuông: `draw_map` và `map_tile`

03/12/2026 · Chấp nhận (HLV duyệt thiết kế `superpowers/specs/2026-12-03-studio-map-and-pixel-pictures-design.md`)

## Bối cảnh
HLV muốn bé lớp 4 dựng được bản đồ nhìn từ trên xuống (cỏ, đường, ao, cây) và cho nhân vật đi trên đó. Lát từng ô bằng
`for` + `draw_image` thì code dài, mép ao và mép đường không nối được, và 400 lệnh vẽ mỗi khung hình làm game giật. Bé
chưa học danh sách lồng nhau.

## Quyết định
- **`draw_map(rows, x=0, y=0)`**: `rows` là danh sách chuỗi, mỗi chữ là một ô 30 × 30 (sân 600 → 20 × 20 ô). Chữ
  (không phân biệt hoa thường): `C` hoặc `.` cỏ, `D` đường đất, `N` nước, `G` sàn gỗ, `T` cây thông, `X` cây tròn,
  `H` hoa, `B` bụi, `R` hàng rào, `S` đá, dấu cách là ô trống. Chữ lạ là lỗi tiếng Việt kèm danh sách chữ.
  Hàng ngắn thì phần thiếu để trống; phần ra ngoài sân không vẽ.
- **`map_tile(rows, x, y)`**: chữ (in hoa) của ô chứa điểm `(x, y)` khi bản đồ vẽ ở `(0, 0)`; ngoài bản đồ là `" "`.
- **Tự nối trong Python, tất định:** đường, nước và rào chọn hình theo 4 ô bên cạnh cùng loại (mask
  N 1 | E 2 | S 4 | W 8). Nước chạy ra ngoài bản đồ thì không có bờ ở phía đó. Cỏ có 3 kiểu, chọn bằng
  `(cột * 7 + hàng * 13) % 3`.
- **Một sự kiện cho cả bản đồ:** `{ t: 'map', x, y, cols, rows, cells }`; ô `(c, r)` là `cells[2 * (r * cols + c)]` (hình
  nền) và số kế tiếp (hình vật đặt lên trên), `-1` là không có. Một sự kiện tính một lần vào giới hạn 5000.
- **Một tấm hình `map-tiles`** (15 × 15 mỗi ô, vẽ ×2), vẽ bằng `tools/assets/pixel_art.py`. Thứ tự các ô:

  | Ô | Số |
  |---|---|
  | cỏ (3 kiểu) | 0–2 |
  | đường | 3 + mask (3–18) |
  | nước | 19 + mask (19–34) |
  | sàn gỗ | 35 |
  | rào | 36 + mask (36–51) |
  | thông, cây tròn, hoa, bụi, đá (trên nền cỏ) | 52, 53, 54, 55, 56 |

  `pyquest.py.ts` và `pixel_art.py` cùng dùng bảng này; đổi một bên thì đổi cả hai.

## Hệ quả
- Trang vẽ cả bản đồ vào một canvas phụ và dùng lại khi sự kiện không đổi, nên `draw_map` trong `draw()` không giật.
- Bảng lệnh (CallPanel) viết lại sự kiện là `draw_map([…], x, y)`: sự kiện giữ số hình, không giữ chữ.
- Khối mới `pq_draw_map`, `pq_map_tile`; mục mới trong 📘 Thư viện.
- Nhân vật đi được (`hero-boy`, `hero-girl`, `pet-cat`, `pet-dog`) có 8 hình: 0–1 xuống, 2–3 trái, 4–5 phải, 6–7 lên. Khối
  `pq_draw_image_frame` viết `draw_image(ảnh, x, y, frame=…, scale=…)` (đúng thứ tự đó, như ADR 0010 với `scale=`); các
  mẫu bản đồ nhớ hướng trong biến `huong`, mẫu ⭐⭐⭐ thêm bước chân (`buoc`).
- Bản đồ to hơn sân (cuộn màn), nhiều tầng, ô do HLV sinh ảnh: chưa làm. Ảnh mới chỉ cần giữ đúng thứ tự ô ở trên.
