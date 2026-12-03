# 🗺️ Bản đồ phiêu lưu: vẽ bản đồ bằng chữ, nhân vật đi được, kho hình pixel đầy đủ

Ngày 03/12/2026 · Trạng thái: **HLV duyệt 03/12** (đổi chỗ đặt thành thẻ riêng cùng ngày) · Người viết: AI · Nối tiếp `2026-11-26-studio-trace-and-pictures-design.md`

## 1. Vì sao

HLV (03/12): muốn tận dụng kho hình pixel cho phần vẽ sáng tạo, và mở thêm một phần vẽ để bé dựng được **bản đồ nhìn từ
trên xuống** kiểu game nhập vai: cỏ, đường đất, ao, cây, nhà (ảnh HLV gửi, và video Scratch dựng sân bằng các ô vuông rồi
cho nhân vật đi). Bé **vẽ bằng code / khối**, rồi có **nhân vật di chuyển** trên bản đồ đó. Kèm theo: cho Xưởng vẽ thêm
các nhân vật pixel và các hình pixel khác, mở hết những hình hợp với trẻ đang có trong kho.

## 2. Mục tiêu / không làm / thất bại nếu

- **Mục tiêu:** bé mở thẻ **🗺️ Bản đồ phiêu lưu**, bấm **➕ Bản đồ mới** là có ngay một bản đồ nhỏ và một nhân vật đi được bằng phím mũi tên (hoặc nút
  mũi tên trên iPad). Bé sửa **chữ** trong bản đồ để thêm ao, đường, cây, rồi bấm ▶ là thấy bản đồ mới. Kho hình 🖼️ của
  Xưởng vẽ có nhân vật, quái dễ thương, đồ vật và các ô bản đồ.
- **Không làm đợt này:** màn tô ô bằng chuột; bản đồ to hơn sân (cuộn màn); nhiều tầng; nói chuyện với nhân vật; lưu
  game; ảnh ô do HLV sinh bằng AI (có thể thay vào sau, cùng tên file).
- **Thất bại nếu:** bé phải hiểu danh sách hay `global` mới chạy được bản đồ đầu tiên; ô ghép bị hở hay lệch, nhìn như
  bàn cờ; pixel bị nhòe; trên iPad nhân vật không đi được; trang bị giật khi vẽ 400 ô mỗi khung hình; ô hay nhân vật
  trông giống game có sẵn (AGENTS.md quy tắc 11).

## 3. Ràng buộc (AGENTS.md)

Lệnh mới là Python thật trong `pyquest` (6), tất định (2), có khối và chuyển được Python → khối (ADR 0008). Danh sách
hình và mẫu là dữ liệu trong `content/` (3), qua `content:check` (4). Không thêm dependency (10). Màn vẽ nằm trọn
1280×720, chụp kiểm cả iPad và 1866×966 (§9.10). Nút chạy/dừng/phím là component dùng chung (§9.11). Ảnh giữ cỡ pixel
thật, đo lại gói (§9.6). Thứ chưa xong không để bé thấy (§9.5). Bé lớp 4: một ý mới mỗi lần (§9.15), không thêm cơ chế
khi cái có sẵn đủ dạy.

## 4. Các cách đã cân nhắc (HLV chọn 03/12)

**Bé dựng bản đồ thế nào**
- **Viết bản đồ bằng chữ** ✅: mỗi hàng là một chuỗi, mỗi chữ là một ô; `draw_map(ban_do)` vẽ cả bản đồ. Sửa chữ là thấy
  bản đồ đổi; bé chưa cần biết danh sách.
- Tô ô bằng chuột ở một màn riêng: dễ nhất nhưng gần như không học code.
- Lát từng hình bằng `for` + `draw_image`: không thêm lệnh, nhưng code dài, khó ra được bản đồ đẹp.

**Ô nền và nhân vật lấy từ đâu**
- **AI vẽ bằng script, làm ngay** ✅: tự vẽ pixel cùng một bảng màu, ghép khít, sửa dễ. Kém chi tiết hơn ảnh mẫu.
- HLV sinh ảnh theo prompt: đẹp hơn, nhưng ảnh AI khó ghép khít và phải chờ.
- Cả hai.

**Chỗ đặt**
- **Thẻ riêng ở trang chính** ✅ (HLV chọn 03/12, sau khi duyệt bản đầu): thẻ **🗺️ Bản đồ phiêu lưu** cạnh 🎨 Xưởng vẽ,
  trang `/maps` với danh sách bản đồ riêng, không lẫn với tranh.
- Nút thứ 3 trong Xưởng vẽ: ít việc hơn, nhưng bản đồ lẫn với tranh (HLV chọn lúc đầu rồi đổi).
- Ngăn Tranh / Bản đồ trong Xưởng vẽ.

## 5. Thiết kế

### 5.1. Lệnh mới (ADR 0017)

| Lệnh | Làm gì |
|---|---|
| `draw_map(rows, x=0, y=0)` | `rows` là danh sách chuỗi, mỗi chữ một ô **30×30** (sân 600 → 20×20 ô). Góc trên bên trái ở `(x, y)`. Hàng ngắn hơn thì phần thiếu để trống; hàng dài quá sân thì phần ra ngoài không vẽ. |
| `map_tile(rows, x, y)` | Trả về **chữ** của ô chứa điểm `(x, y)` trên sân (ngoài bản đồ: `" "`). Dùng để chặn nhân vật đi xuống nước: `if map_tile(ban_do, x, y) != "N":`. |

**Bảng chữ (không dấu, gõ không cần bộ gõ tiếng Việt):**

| Chữ | Ô | Ghi chú |
|---|---|---|
| `C` hoặc `.` | cỏ | 2–3 biến thể (có hoa nhỏ, cỏ lún), chọn theo vị trí ô, **tất định** |
| `D` | đường đất | tự nối: mép đường bo theo ô bên cạnh |
| `N` | nước | tự nối: bờ ao theo ô bên cạnh (ao vuông vẫn có bờ đẹp) |
| `G` | sàn gỗ / cầu | |
| `T` | cây thông | vẽ trên nền cỏ |
| `X` | cây tròn | vẽ trên nền cỏ |
| `H` | hoa | vẽ trên nền cỏ |
| `B` | bụi cây | vẽ trên nền cỏ |
| `R` | hàng rào | tự nối ngang / dọc |
| `S` | đá | vẽ trên nền cỏ |
| ` ` (dấu cách) | trống | không vẽ gì |

- Chữ lạ là **lỗi tiếng Việt** ngắn: `Bản đồ không có ô "Q". Các ô có: C D N G T X H B R S`. Chữ thường được đổi thành chữ
  hoa (`n` = `N`).
- **Tự nối** (chọn hình mép ao, mép đường, hàng rào theo 4 ô bên cạnh) làm trong Python của `pyquest`, tất định. Bé chỉ
  viết `N`, máy tự chọn hình bờ.
- **Nhật ký lệnh vẽ:** `draw_map` ra **một** sự kiện `map` (`{t:"map", x, y, rows, tiles}` với `tiles` là id hình đã chọn
  cho từng ô), không phải 400 sự kiện `sprite`. Trang vẽ cả bản đồ vào một canvas phụ và **giữ lại** khi `rows` không đổi
  giữa hai khung hình, nên chạy `update()` không giật. Lệnh `draw_map` không tính vào giới hạn 5000 sự kiện như 400 lệnh.
- Chấm (`matches`, `shifts`, likeness) coi sự kiện `map` như các ô hình tương ứng, để sau này bài học dùng được.
- **Khối:** `pq_draw_map` (ô nhận biến hoặc danh sách), `pq_map_tile` (nhóm Điều kiện). Mục mới trong
  `content/reference/pyquest.json` (📘 Thư viện) có bảng chữ kèm hình từng ô.

### 5.2. Màn code chạy được game

- Màn bản đồ dùng lại màn vẽ của Xưởng vẽ (cùng component, §9.11), chỉ khác nội dung. Code có `def update():` thì **▶ chạy liên tục** (như Bay Qua Khe: `update()` rồi `draw()` mỗi khung),
  ⏹ dừng. Không có `update()` thì như cũ: vẽ một lần. Dùng lại vòng lặp game và `useGameKeys` có sẵn (ADR 0010); không
  viết vòng lặp mới.
- **iPad:** khi tranh đang chạy game, dưới sân hiện một bàn phím **⬅️ ⬆️ ⬇️ ➡️** (giữ ngón là giữ phím), là một component
  dùng chung để màn game khác cũng dùng được. Thêm dòng vào bảng màn × nút.
- **⬇️ Tải tranh** khi đang chạy: lưu khung hình đang thấy. 👀 Mẫu và % giống không áp dụng cho tranh bản đồ.

### 5.3. 🗺️ Bản đồ phiêu lưu (thẻ riêng)

```
┌ 🏠 Trang chính ─────────────────────────┐
│ [Khóa: Vườn Code] [Khóa: Bay Qua Khe]    │
│ [🎨 Xưởng vẽ]  [🗺️ Bản đồ phiêu lưu]     │
└──────────────────────────────────────────┘
🗺️ → /maps: Bản đồ của em (tối đa 30) + [➕ Bản đồ mới] → chọn mẫu → /maps/:mapId
```

- **Nội dung:** `content/maps/maps.json` (schema zod riêng `MapsSchema`): `stage` (600×600), `toolbox`, `starters:
  [{ id, title, level, code, hint }]`, `challenges`, `pictureGroups`. Thẻ chỉ hiện khi có tệp này, như `studio.json`.
- **Route:** `/maps` (danh sách), `/maps/:mapId` (màn code), `/coach/s/:userId/maps/:mapId` (HLV xem). Danh sách dùng lại
  phần chung với `StudioList` (đổi tên, xóa, tải PNG); tách phần chung ra trước, không chép code.
- **Lưu:** như tranh, trong bảng tiến độ (không bảng mới, ADR 0006): dòng `map:<id>`, code ở `files['main.py']`, tên và
  giờ ở `state.studio` (dùng lại kiểu `StudioMeta`). `drawingsOf` lọc theo tiền tố nên tranh và bản đồ không lẫn. HLV
  thấy bản đồ của bé ở trang bé, mục riêng.
- **➕ Bản đồ mới:** lưới thẻ mẫu (ảnh nhỏ + tên + ⭐), bấm một thẻ là tạo bản đồ mới với code của mẫu đó.
- **Ẩn khi chưa xong (§9.5):** thẻ chỉ hiện cho HLV (hoặc ở dev) cho tới khi HLV đọc lại 3 mẫu và mở cho bé.
- Code mẫu ngắn và **chạy được ngay**: bé bấm ▶ chơi thử trước (bước Chơi thử), rồi mới sửa. Ví dụ mẫu ⭐:

  ```python
  from pyquest import *

  ban_do = [
      "TTTTTTTTTTTTTTTTTTTT",
      "TCCCCCCCCCCCCCCCCCCT",
      "TCCDDDDDDDDDDCCCCCCT",
      "TCCDCCCCCCCCDCCNNNCT",
      ...
  ]

  x = 300
  y = 300

  def update():
      global x, y
      if key_pressed("right"):
          x = x + 3
      if key_pressed("left"):
          x = x - 3
      ...

  def draw():
      draw_map(ban_do)
      draw_image("images/hero-boy.png", x, y, scale=2)
  ```

- Mẫu đợt đầu (HLV đọc lại trước khi cho bé thấy): ⭐ 🌳 Khu vườn nhỏ (đi tự do) · ⭐⭐ 🏞️ Ao cá (không lội xuống nước, dùng
  `map_tile`) · ⭐⭐⭐ 🏡 Nông trại (đường, cầu gỗ, hàng rào, nhà là một `draw_image` to, có rương để nhặt).
- 💡 Thử thách cho bản đồ (`challenges` của `maps.json`): vẽ thêm một cái ao; làm con đường từ nhà ra ao;
  đổi nhân vật; nhân vật không đi ra ngoài sân; nhặt rương thì hiện chữ "Giỏi lắm!".
- `content:check` chạy từng mẫu: chạy được, có `update()`, chỉ dùng lệnh trong hộp khối, chuyển được sang khối.

### 5.4. Hình mới (vẽ bằng script)

- `tools/assets/pixel-art.py` (Python thuần + Pillow như `clean.py`, không thêm dependency): vẽ từng hình từ **lưới chữ
  và bảng màu** viết trong script, nên xem lại và sửa được. Ra PNG cỡ thật vào `content/assets/library/`, thêm mục
  `pixel: true`, `credit: "drawn-by-script"` vào manifest.
- **Ô bản đồ (15×15, vẽ phóng ×2 = 30):** cỏ ×3, đường ×16 (tự nối), nước ×16 (tự nối), gỗ, rào ×4, thông, cây tròn, hoa,
  bụi, đá. Gộp thành **một tấm** `map-tiles.png` (mỗi ô là một `frame`) để chỉ tải một file.
- **Nhân vật đi 4 hướng (16×16):** bé trai, bé gái, mèo, chó, mỗi con 4 hướng × 2 bước = 8 frame. Hướng nằm trong
  `frame` (`0–1` xuống, `2–3` trái, `4–5` phải, `6–7` lên). Mẫu ⭐ chỉ dùng frame 0; mẫu ⭐⭐⭐ dạy đổi frame theo hướng.
- **Đồ vật thêm cho bản đồ:** nhà gỗ (48×48), giếng, thùng, hộp thư, bù nhìn, ruộng rau, thuyền nhỏ.
- **Kho hình 🖼️ của Bản đồ:** ô bản đồ, nhân vật, đồ vật mới và các hình dưới đây.
- **Mở thêm hình có sẵn cho Xưởng vẽ:** nhóm mới trong `pictureGroups` cho `hero-*`, `mob-*`, `boss-*`, `item-*` và mọi
  `deco-*` chưa mở. Bỏ `skill-*`, `fx-*`, `shot-*`, `pipe-*`, `ground-*` (của game khác, không hợp để vẽ tranh). Mỗi hình
  cần `label` tiếng Việt; tên quái đặt hiền: "Nấm tinh nghịch", "Ma nhỏ"….
- Đo lại gói sau `build` (§9.6). Hình Xưởng vẽ chỉ tải khi mở Xưởng vẽ (ADR 0012).

## 6. Chia đợt

| Đợt | Làm gì | Phụ thuộc HLV |
|---|---|---|
| 1 | Mở thêm hình có sẵn + nhãn tiếng Việt cho Kho hình | đọc lại tên |
| 2 | `pixel-art.py`: ô bản đồ, 4 nhân vật 4 hướng, đồ vật; tấm ảnh xem trước | **xem hình**, chê thì vẽ lại |
| 3 | `draw_map`, `map_tile`, sự kiện `map`, tự nối, khối, 📘, ADR 0017 | — |
| 4 | Màn code chạy `update()`, bàn phím ⬅️⬆️⬇️➡️ cho iPad | — |
| 5 | Thẻ 🗺️, `/maps`, `maps.json`, lưu `map:<id>`, HLV xem, 3 mẫu, thử thách | **đọc lại mẫu, dạy thử** |

Mỗi đợt một commit, đủ "Định nghĩa xong" (e2e + ảnh chụp 1280×720, iPad, 1866×966). Thẻ 🗺️ chỉ hiện cho HLV cho tới khi HLV mở cho bé.

## 7. Để người làm tự quyết (đã ghi là quyết định của AI)

Cỡ ô 30 px (chia hết 600); bảng màu; số biến thể cỏ; thứ tự frame hướng; tốc độ đi trong mẫu; giới hạn 30 bản đồ; hình dáng bàn phím iPad;
tên khối và màu khối; tên nhãn tiếng Việt của quái. Ghi vào commit.

**Rủi ro cần HLV biết:** mẫu có `update()` cần `global x, y`, thứ bé lớp 4 chưa học. Đợt đầu `global` nằm sẵn trong mẫu, bé
chỉ sửa chữ của bản đồ và số trong `update()`. Nếu dạy thử thấy bé vấp, cách gỡ là cho `pyquest` một nhân vật có sẵn
(`hero = Hero(...)`), nhưng đó là thêm cơ chế, nên chưa làm.

## 8. Làm lại hình bản đồ (HLV chọn 03/12, sau khi xem bản đầu)

HLV: bản đồ "trông lỏ lỏ", sao không dùng hình pixel có sẵn kết hợp với hình tự vẽ. Bản thử so sánh cho thấy cây, hoa, đá tự vẽ
quá nhỏ và phẳng; hình trong kho chi tiết hơn. HLV chọn:

- **Vật trên ô lấy từ kho**, vẽ to (cây ×3, vật nhỏ ×2), gốc đặt ở đáy ô, tán **chồng lên ô phía trên** như bản đồ RPG. Một tấm
  `map-objects.png`, mỗi hình 48 × 48 đã phóng sẵn (ADR 0017 sửa lại).
- **Chữ mới:** `L` sen (trên nước, tính là nước khi nối bờ), `P` lau sậy, `U` gốc cây, `F` dương xỉ, `K` thùng gỗ, `Y` cỏ cao,
  `O` tảng đá to. Chữ cũ giữ nghĩa: `X` là cây sồi của kho, `H`, `B`, `S` là hoa, bụi, đá của kho, `T` là thông vẽ lại cho đẹp.
- **Cỏ, đường, nước vẽ lại** đậm và nhiều vân hơn, hợp màu với hình kho; vẫn tự nối bờ như cũ.

## 9. Vẽ bản đồ bằng khối (HLV chọn 03/12)

HLV: "ý của tôi là được kéo thả các khối để vẽ lên một cái map". Viết chữ trong danh sách thì ở chế độ khối chỉ có một
khối danh sách dài, không kéo thả được gì. HLV chọn **khối lệnh đặt ô, như Scratch** (không chọn kéo hình thẳng lên sân):

- Lệnh mới (Python thật, `pyquest`): `fill_map(ô)`, `put_tile(ô, cột, hàng)`, `fill_row(ô, hàng, từ_cột, tới_cột)`,
  `fill_column(ô, cột, từ_hàng, tới_hàng)`. Cột, hàng từ 0 tới 19; "tới" tính cả ô cuối; ngoài bản đồ là lỗi tiếng Việt.
- Bản đồ dựng bằng các lệnh này nằm trong thư viện (mỗi lần ▶ bắt đầu trống). `draw_map()` vẽ nó, `map_tile(x, y)` hỏi ô
  trên nó. Cách viết chữ cũ (`draw_map(ban_do)`, `map_tile(ban_do, x, y)`) vẫn chạy.
- Khối nhóm **🗺️ Bản đồ**: "tô cả bản đồ [ô]", "đặt [ô] ở cột … hàng …", "tô hàng [ô] hàng … từ cột … tới …", "tô cột [ô]
  cột … từ hàng … tới …", "vẽ bản đồ", "ô bản đồ tại x … y …". Ô chọn trong danh sách có hình (🌱 cỏ (C), 💧 nước (N)…).
- 3 bản đồ mẫu dựng lại bằng các khối này; ao làm bằng vòng lặp tô hàng.

## 10. Màn hướng dẫn dùng khối (HLV chọn 03/12)

HLV: "cần một vài màn hướng dẫn các bé để dùng các khối này, các khối cách đặt". HLV chọn **nút 📖 trong thẻ 🗺️**:

- Khóa nhỏ `ban-do` ("Tập vẽ bản đồ", `draft` như thẻ 🗺️), bài `b00`. Bước Hiểu: 6 slide, mỗi slide một khối, ảnh là
  **chồng khối thật → bản đồ nó vẽ ra** (`guide-*.png`, chụp bằng `e2e/guide-shots.spec.ts`, ghép bằng
  `tools/guide/compose.py`; không vào manifest nên chỉ tải khi mở slide), cộng một lưới đánh số cột, hàng. Bước Thiết kế:
  2 câu đố (ô 0, 0 ở đâu; khối vẽ bản đồ đặt ở đâu). 5 bài tập, mỗi bài một khối, số khác ví dụ trên slide.
- Chấm mới `sameMap`: bản đồ giống lời giải từng ô (thiếu hay lệch một cây là chưa đạt), có 👀 bản đồ mẫu mờ.
- `maps.json` có `"guide": "b00"`; trang `/maps` có nút **📖 Học cách vẽ bản đồ**.
