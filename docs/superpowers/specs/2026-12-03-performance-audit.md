# Audit hiệu năng và độ gọn của PyQuest

Ngày 03/12/2026 · Người viết: AI · Trạng thái: **đề xuất, chờ HLV chọn phạm vi** · Prompt thực hiện:
`2026-12-03-performance-refactor-prompt.md`

## 1. Vì sao

HLV: hệ thống phình to, quy trình rườm rà, code chưa tối ưu; chạy trên production **lag ở máy cấu hình kém**. Cần tinh chỉnh,
chuẩn hóa, làm gọn, refactor để scale vẫn mượt. Tài liệu này là kết quả **đo thật** (không đoán), xếp theo mức ảnh hưởng tới
một bé dùng laptop yếu.

## 2. Số đo gốc (máy dev, 03/12/2026, commit `acb9c0b`)

Script đo: `tools/perf/README.md`. Mọi thay đổi về hiệu năng phải báo số **trước / sau** bằng chính các script này.

### 2.1. Tải lần đầu (bản build production, `apps/web/perf/load.mjs`)

| Điều kiện | Trang đầu | Slide bài học | Màn code sẵn sàng (Python) | Tải về |
|---|---|---|---|---|
| Máy nhanh, mạng LAN | 0,3 s | 0,2 s | 1,6 s | 11,7 MB |
| Laptop yếu (CPU ×4) + 4G | 2,4 s | 1,1 s | **29,9 s** | 11,8 MB |
| Máy yếu (CPU ×6) + 3G chậm | 5,1 s | 1,4 s | **72,4 s** | 11,8 MB |

**Thủ phạm số 1:** Pyodide (`pyodide.asm.wasm` 9,6 MB, GitHub Pages nén gzip còn 3,5 MB; `python_stdlib.zip` 2,5 MB **không
được nén**) chỉ bắt đầu tải khi mở màn code. GitHub Pages để `cache-control: max-age=600` cho mọi tệp: sau 10 phút trình
duyệt phải hỏi lại máy chủ.

### 2.2. Gói JavaScript chính (`index-*.js` 2,37 MB, gzip 727 KB) tải và chạy ở **mọi** trang

| Thư viện | Mã nguồn trong gói | Cần ở đâu |
|---|---|---|
| blockly | 729 KB | chỉ màn code / Xưởng vẽ / Bản đồ |
| react-dom | 620 KB | mọi nơi |
| @codemirror/* (view, state, language, autocomplete…) | ≈ 810 KB | chỉ màn code |
| @supabase/* (auth, storage, postgrest, realtime) | ≈ 740 KB | chỉ khi có mây; storage/realtime có thể không dùng |
| react-router | 368 KB | mọi nơi |
| zod | 361 KB | kiểm nội dung lúc chạy (đã kiểm lúc build bằng `content:check`) |
| dexie | 269 KB | lưu trên máy |
| ảnh nhỏ nhúng thẳng (data URL) | 95 KB | |

Khóa Hầm Ngọc đã tách riêng (816 KB). Các khóa khác cũng tách.

### 2.3. Một bước game (Python, `npx tsx tools/perf/step-bench.ts`)

| Game | ms / bước | KB gửi về / bước |
|---|---|---|
| Hầm Ngọc (1600 × 900, nặng nhất) | 3,46 | 35,7 |
| Hầm Ngọc khi **tắt** `sys.settrace` | **1,01** | **13,2** |
| Bản đồ nông trại | 0,82 | 2,7 |
| Bay Qua Khe | 0,16 | 1,5 |

`sys.settrace` bắt **từng dòng** Python ở mọi bước (để chặn vòng lặp vô hạn và ghi 📞 cuộc gọi): làm chậm **×3,4** và gửi
gấp 2,7 lần dữ liệu (`calls`, `vars` mỗi khung).

### 2.4. Khung hình / giây khi CPU chậm ×6 (Chrome DevTools throttling)

| Game | CPU thường | CPU ×6 |
|---|---|---|
| Hầm Ngọc mẫu | 59 fps | **42 fps** |
| Bản đồ nông trại | 60 fps | 61 fps |

Cách đo: Playwright, `Emulation.setCPUThrottlingRate`, đọc `data-frames` của sân trước / sau 4 giây giữ phím (mã mẫu ở
phần phụ lục).

### 2.5. Quy trình

- CI (`.github/workflows/ci.yml`) mất **~14 phút** mỗi lần đẩy: `npm ci` hai lần, `build` hai lần (job check và job deploy),
  tải lại Chromium mỗi lần, mọi bước chạy nối tiếp, e2e (72 test) chạy trên **dev server** chứ không trên bản build.
- Màn chạy code bị nhân bản: `CodeScreen.tsx` (491 dòng), `StudioEditor.tsx` (395), `CoachCode.tsx` (169), `PlayScreen.tsx`,
  `widgets/SampleGame.tsx` đều tự viết chạy / dừng / game / lỗi / khởi động lại Python / token. Trái AGENTS.md §9.11.
- Tệp lớn: `packages/blocks/src/defs.ts` 1111 dòng, `tools/content-check/src/rules.ts` 554 dòng.
- `tools/prototypes/` 4,4 MB nguyên mẫu Hầm Ngọc nằm trong repo (không vào bản build). `docs/` 50 tệp, 23 spec / plan.

## 3. Danh sách tối ưu (xếp theo mức ảnh hưởng tới bé)

Mỗi mục: vấn đề → bằng chứng → cách làm → lợi ích dự kiến → rủi ro → cách kiểm. **(HLV)** = việc khó lùi, phải hỏi HLV
trước (AGENTS.md §9.1). **(ADR)** = cần ghi quyết định kiến trúc.

### P0 · Màn code chờ Python 30–72 giây ở máy yếu

1. **Tải Python sớm.** Bắt đầu tải Pyodide khi bé đã đăng nhập và trình duyệt rảnh (`requestIdleCallback` ở trang khóa /
   slide), không đợi tới màn code. Bé đọc slide 1–3 phút là đủ thời gian. *Lợi ích:* màn code gần như sẵn ngay. *Rủi ro:* tốn
   mạng của bé chỉ xem slide; chỉ tải khi đã đăng nhập và không ở chế độ tiết kiệm dữ liệu. *Kiểm:* `perf/load.mjs` thêm kịch
   bản "xem slide 60 giây rồi mở code".
2. **Giữ Pyodide và gói JS lâu dài trên máy** bằng Service Worker tự viết (không thêm thư viện), cache-first cho
   `pyodide/*` và `assets/*` có hash, có số phiên bản để làm mới. **(ADR)** **(HLV:** thay đổi cách trang được phục vụ). *Lợi
   ích:* lần thứ hai mở là tức thì kể cả sau 10 phút, chạy được khi mạng lớp chập chờn. *Rủi ro:* bản cũ bị giữ lại; phải có
   cơ chế cập nhật rõ ràng. *Kiểm:* e2e trên bản build: lần hai tải ~0 MB.
3. **`python_stdlib.zip` 2,5 MB không nén.** Tìm cách giảm: bỏ module không dùng (Pyodide cho dựng stdlib riêng) hoặc đổi
   đuôi / gói để Pages nén. *Rủi ro:* thiếu module làm hỏng code của bé; `content:check` và cả bộ test phải xanh. Điều tra
   trước, báo HLV.

### P0 · Gói JS 2,37 MB ở mọi trang

4. **Tách theo route** (`React.lazy` + `Suspense`): Blockly + CodeMirror chỉ tải ở màn code / Xưởng vẽ / Bản đồ; trang khóa,
   slide, lộ trình, HLV không cần chúng. *Lợi ích dự kiến:* gói đầu giảm > 1 MB. *Kiểm:* đọc kích thước gói sau `build`
   (§9.6), `perf/load.mjs`.
5. **Supabase:** chỉ nhập phần dùng (auth + postgrest + functions), tải sau khi biết có cấu hình mây. *Kiểm:* đăng nhập mây
   e2e (`cloud.spec.ts`).
6. **zod lúc chạy:** nội dung đã được `content:check` kiểm lúc build. Cân nhắc bỏ parse zod khi nạp nội dung ở trình duyệt
   (hoặc chỉ ở dev), giữ zod cho công cụ. *Rủi ro:* nội dung hỏng lọt qua; CI vẫn chặn bằng `content:check`.
7. **Ảnh:** 4 ảnh nền 400 × 600 ≈ 200 KB mỗi ảnh, 4 ảnh đất ≈ 100 KB; `preloadSprites` tải **toàn bộ** ~130 hình (≈ 2 MB)
   ngay khi sân đầu tiên hiện. Tải theo khóa / theo màn (ý của ADR 0012), nén lại ảnh lớn (PNG lượng tử hóa hoặc WebP; giữ
   pixel art dạng PNG). Chỉnh `assetsInlineLimit` để ảnh không phình gói JS.

### P1 · Game giật ở máy yếu (Hầm Ngọc 42 fps khi CPU ×6)

8. **Bỏ `sys.settrace` theo dòng ở mỗi bước game.** Chặn vòng lặp vô hạn bằng cách rẻ hơn: hạn thời gian ở worker (bước quá
   N ms thì dừng và khởi động lại Python, đã có `python.stop()`), hoặc chỉ bật tracer khi cần (📞 Cuộc gọi đang mở, chấm bài,
   bước đầu). *Lợi ích đo được:* ×3,4 nhanh hơn, dữ liệu −63 %. *Rủi ro:* thông báo "code chạy mãi" và 📞 phải giữ nguyên hành
   vi; **chấm bài phải tất định như cũ** (quy tắc 2). **(HLV)** nếu đổi hành vi bé thấy. **(ADR)**.
9. **Gửi ít hơn mỗi khung:** `vars` và `calls` chỉ khi có màn đang cần (ô biến, 📞, chấm); sự kiện vẽ gửi dạng gọn; tránh
   JSON hai lần (Python `json.dumps` → worker `JSON.parse` → structured clone sang trang).
10. **Vẽ mỗi khung trên trang:** chỉ `setBubbles` khi chữ thật sự đổi (hiện tại game in chữ mỗi khung là React render lại mỗi
    khung); bỏ copy `[...events]`; dùng lại font / tra asset. Đo bằng Performance panel và fps ×6.

### P1 · Gọn code, một chỗ cho một việc

11. **Một hook chạy code dùng chung** (`useRunner`: chạy kịch bản, game, replay, dừng, lỗi, khởi động lại Python, token) thay
    cho 5 bản sao ở `CodeScreen`, `StudioEditor`, `CoachCode`, `PlayScreen`, `SampleGame`. Không đổi hành vi; e2e cả bộ là
    lưới an toàn. Cập nhật bảng màn × nút (§9.11).
12. **Tách tệp lớn theo nhóm:** `blocks/src/defs.ts` (theo nhóm khối), `content-check/src/rules.ts` (theo loại nội dung).
    Không đổi hành vi, test giữ nguyên.
13. **Dọn chết:** tìm export không ai dùng, CSS / testid thừa, nhánh code cũ (vd. đường cũ của Rùa Họa Sĩ đã gỡ, ADR 0015).
    Dùng `tsc --noUnusedLocals`, `knip` *(chỉ chạy bằng npx, không thêm dependency)*.

### P2 · Quy trình và repo

14. **CI nhanh hơn:** build một lần, đưa `dist` sang job deploy bằng artifact; cache trình duyệt Playwright; chạy song song
    (lint + typecheck + unit + content:check ‖ e2e chia 2 mảnh); cân nhắc chạy e2e trên **bản build** (`vite preview`) để
    bắt lỗi chỉ có ở production. *Mục tiêu:* < 7 phút.
15. **Repo gọn:** chuyển `tools/prototypes/` (4,4 MB) ra ngoài hoặc nén lưu **(HLV)**; gom `docs/superpowers/plans` đã xong vào
    một mục lưu trữ, cập nhật `docs/README.md` (nguồn chuẩn). Không xóa tài liệu khi HLV chưa đồng ý (§9.1).

### P2 · Khi lớp đông hơn (scale)

16. **Trang HLV:** `/coach` và trang từng bé đọc mọi dòng tiến độ; kiểm truy vấn Supabase có chỉ mục, chỉ lấy cột cần, có
    phân trang khi > 30 bé. Đo bằng dữ liệu giả 30 bé × 60 bài.
17. **Đồng bộ:** gom lần đẩy (đang 1,5 s), tránh đẩy lại dòng không đổi.

### P3 · Nhỏ

18. Font: kiểm `preload` trên đường `/Pyquest/`; chỉ tải bộ chữ dùng thật.
19. Canvas độ phân giải cao: giới hạn `devicePixelRatio` (vd. ≤ 2) cho sân lớn để máy yếu vẽ nhẹ hơn.

## 4. Không làm / thất bại nếu

- **Không** đổi cú pháp Python của bé, tên lệnh `pyquest`, schema nội dung, hay cách chấm (trừ khi HLV duyệt).
- **Không** thêm dependency khi chưa có ADR (quy tắc 10).
- **Thất bại nếu:** chấm bài không còn tất định; một e2e đang xanh thành đỏ; bé thấy hành vi khác (thông báo lỗi, 📞, ô biến)
  mà HLV chưa duyệt; số đo sau không tốt hơn trước mà vẫn báo "đã tối ưu".

## Phụ lục · Đo fps với CPU chậm

```ts
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
const a = await framesOf(page, 'sample-stage');   // e2e/helpers.ts
await page.waitForTimeout(4000);
const fps = ((await framesOf(page, 'sample-stage')) - a) / 4;
```
Hầm Ngọc mẫu ở `/l/h00` (bấm vào sân rồi giữ ➡️); bản đồ ở `/maps` → mẫu ⭐⭐⭐ → ▶.
