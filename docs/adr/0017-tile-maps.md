# 0017. Bản đồ ô vuông: `draw_map` và `map_tile`

03/12/2026 · Chấp nhận (HLV duyệt thiết kế `superpowers/specs/2026-12-03-studio-map-and-pixel-pictures-design.md`)

## Bối cảnh
HLV muốn bé lớp 4 dựng được bản đồ nhìn từ trên xuống (cỏ, đường, ao, cây) và cho nhân vật đi trên đó. Lát từng ô bằng
`for` + `draw_image` thì code dài, mép ao và mép đường không nối được, và 400 lệnh vẽ mỗi khung hình làm game giật. Bé
chưa học danh sách lồng nhau.

## Quyết định
- **`draw_map(rows, x=0, y=0)`**: `rows` là danh sách chuỗi, mỗi chữ là một ô 30 × 30 (sân 600 → 20 × 20 ô). Chữ
  (không phân biệt hoa thường): nền `C` hoặc `.` cỏ, `D` đường đất, `N` nước, `G` sàn gỗ, `R` hàng rào; vật đặt trên
  nền `T` thông, `X` sồi, `H` hoa, `B` bụi, `S` đá, `L` sen (nền là nước), `P` lau sậy, `U` gốc cây, `F` dương xỉ, `K` thùng,
  `Y` cỏ cao, `O` tảng đá; dấu cách là ô trống. (Bản đầu chỉ có 10 chữ, vật tự vẽ 15 px; HLV chê "lỏ", đổi ngày 03/12.) Chữ lạ là lỗi tiếng Việt kèm danh sách chữ.
  Hàng ngắn thì phần thiếu để trống; phần ra ngoài sân không vẽ.
- **`map_tile(rows, x, y)`**: chữ (in hoa) của ô chứa điểm `(x, y)` khi bản đồ vẽ ở `(0, 0)`; ngoài bản đồ là `" "`.
- **Tự nối trong Python, tất định:** đường, nước và rào chọn hình theo 4 ô bên cạnh cùng loại (mask
  N 1 | E 2 | S 4 | W 8). Nước chạy ra ngoài bản đồ thì không có bờ ở phía đó. Sen (`L`) tính là nước khi nối bờ. Cỏ có 3 kiểu, chọn bằng
  `(cột * 7 + hàng * 13) % 3`.
- **Một sự kiện cho cả bản đồ:** `{ t: 'map', x, y, cols, rows, cells }`; ô `(c, r)` là `cells[2 * (r * cols + c)]` (hình
  nền) và số kế tiếp (hình vật đặt lên trên), `-1` là không có. Một sự kiện tính một lần vào giới hạn 5000.
- **Hai tấm hình**, vẽ bằng `tools/assets/pixel_art.py`:
  - `map-tiles` (15 × 15 mỗi ô, vẽ ×2): cỏ 0–2 (3 kiểu), đường 3 + mask, nước 19 + mask, sàn gỗ 35, rào 36 + mask (52 ô).
  - `map-objects` (48 × 48 mỗi hình, đã phóng sẵn, đứng trên đáy ô, giữa ô): theo thứ tự `T X H B S L P U F K Y O` là
    0–11. Cây (×3) cao một ô rưỡi, **tán chồng lên ô phía trên** như bản đồ RPG; vật nhỏ ×2. Trừ thông (tự vẽ), mọi vật
    là hình **có sẵn trong kho** (`deco-oak`, `deco-flowers`, `deco-bush`, `deco-rock`, `deco-lotus`, `deco-reed`,
    `deco-stump`, `deco-fern`, `deco-barrel`, `deco-grass`, `deco-boulder`).

  `pyquest.py.ts` và `pixel_art.py` (`OBJECTS`) cùng dùng bảng này; đổi một bên thì đổi cả hai.

- **Dựng bản đồ bằng khối** (03/12, spec §9): `fill_map`, `put_tile`, `fill_row`, `fill_column` ghi vào một bản đồ trong
  thư viện (`_state["map"]`, cỡ sân / 30, trống ở đầu mỗi lần chạy); `draw_map()` không tham số vẽ nó, `map_tile(x, y)` hỏi
  nó. Danh sách chữ dùng chung cho Python và ô chọn của khối: `packages/runtime/src/tiles.ts` (`MAP_TILES`).

## Hệ quả
- Trang vẽ cả bản đồ vào một canvas phụ (theo đơn vị sân, chừa lề 9 px hai bên và 18 px phía trên cho tán cây) và dùng
  lại khi sự kiện không đổi, nên `draw_map` trong `draw()` không giật. Nền vẽ hết trước, rồi vật theo từng hàng.
- Bảng lệnh (CallPanel) viết lại sự kiện là `draw_map([…], x, y)`: sự kiện giữ số hình, không giữ chữ.
- Khối `pq_draw_map`, `pq_map_tile` (bản đồ chữ) và nhóm 🗺️ Bản đồ: `pq_fill_map`, `pq_put_tile`, `pq_fill_row`,
  `pq_fill_column`, `pq_draw_built_map`, `pq_map_tile_at`. Chữ ô lạ hay chữ thường thì giữ là code chữ. Mục mới trong 📘.
- Nhân vật đi được (`hero-boy`, `hero-girl`, `pet-cat`, `pet-dog`) có 8 hình: 0–1 xuống, 2–3 trái, 4–5 phải, 6–7 lên. Khối
  `pq_draw_image_frame` viết `draw_image(ảnh, x, y, frame=…, scale=…)` (đúng thứ tự đó, như ADR 0010 với `scale=`); các
  mẫu bản đồ nhớ hướng trong biến `huong`, mẫu ⭐⭐⭐ thêm bước chân (`buoc`).
- Bản đồ to hơn sân (cuộn màn), nhiều tầng, ô do HLV sinh ảnh: chưa làm. Ảnh mới chỉ cần giữ đúng thứ tự ô ở trên.
