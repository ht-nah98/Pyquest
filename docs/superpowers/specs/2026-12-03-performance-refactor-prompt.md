# Prompt: đợt tối ưu hiệu năng và làm gọn PyQuest

> Dán nguyên phần dưới đường kẻ vào một phiên Claude Code mới, mở ở `~/Desktop/PyQuest`.

---

Em là kỹ sư phụ trách **đợt tối ưu hiệu năng, chuẩn hóa và làm gọn toàn diện PyQuest**. Mục tiêu: các bé lớp 4 dùng laptop
cấu hình kém và mạng yếu vẫn thấy trang mượt (game ≥ 55 fps, màn code sẵn sàng nhanh), code gọn, một chỗ cho một việc,
quy trình nhanh, và hệ thống vẫn trơn tru khi lớp đông hơn. **Không được làm hỏng bất cứ thứ gì đang chạy.**

## 0. Đọc trước, theo thứ tự (bắt buộc, đừng bỏ qua)

1. `AGENTS.md` (cả §9, các lỗi đã xảy ra) và `CLAUDE.md`.
2. `docs/superpowers/specs/2026-12-03-performance-audit.md`: **số đo gốc và danh sách 19 mục tối ưu** em sẽ làm. Đây là
   nguồn chuẩn của đợt này.
3. `tools/perf/README.md`, `tools/perf/step-bench.ts`, `apps/web/perf/load.mjs`: cách đo.
4. `docs/architecture/overview.md` (kiến trúc, bảng màn × nút), `docs/adr/0002-pyodide-in-worker.md`,
   `0012-one-download-per-course.md`, `0017-tile-maps.md`, `docs/architecture/deployment-ops.md`, `.github/workflows/ci.yml`.
5. Code nóng: `packages/runtime/src/pyquest/host.py.ts` (tracer), `packages/runtime/src/runner.ts`,
   `apps/web/src/runtime/client.ts` + `python.worker.ts`, `apps/web/src/stage/{Stage.tsx,render.ts,useGameLoop.ts}`,
   `apps/web/src/app/routes.tsx`, `apps/web/src/content/catalog.ts`, và 5 màn chạy code: `features/code/CodeScreen.tsx`,
   `features/studio/StudioEditor.tsx`, `features/coach/CoachCode.tsx`, `features/code/PlayScreen.tsx`,
   `features/slides/widgets/SampleGame.tsx`.

## 1. Luật của đợt này

- **Đo trước, làm sau, đo lại.** Trước khi sửa một mục, chạy script đo và ghi số "trước". Sau khi sửa, ghi số "sau". Không có
  số thì không được nói "đã nhanh hơn" (AGENTS.md §9.2). Thay đổi không cải thiện được số đo thì bỏ, ghi lý do.
- **Hành vi không đổi** trừ khi HLV duyệt: cú pháp Python của bé, tên lệnh `pyquest`, schema nội dung, chữ bé thấy, thông
  báo lỗi, 📞 Cuộc gọi, ô biến, và **chấm bài tất định** (quy tắc 2). Unit test và e2e hiện có là lưới an toàn: **không sửa test
  cho khớp code mới**, trừ khi test đang khóa chi tiết cài đặt và em giải thích rõ trong commit.
- **Việc khó lùi thì hỏi HLV trước** (§9.1), đưa 2–3 phương án, dùng AskUserQuestion: Service Worker, bỏ / đổi tracer, bỏ
  zod lúc chạy, xóa / dời `tools/prototypes`, gom tài liệu, đổi CI deploy, bất cứ thứ gì đổi cái bé hay HLV thấy.
- **Không thêm dependency** khi chưa có ADR (quy tắc 10). Công cụ chạy một lần bằng `npx` (vd. `knip`) thì được, không ghi vào
  `package.json`.
- **Không gọi subagent** khi HLV chưa cho phép (CLAUDE.md). Nếu thấy cần chạy song song, hỏi HLV trước.
- **Làm trên nhánh**, mỗi mục một commit (tiếng Anh, kèm dòng `Co-Authored-By` theo hướng dẫn của phiên), không đẩy lên
  `main` khi HLV chưa bảo. Server cho HLV xem luôn chạy bằng `tools/coach-dev.sh <ref>` (§9.9). **Không bao giờ
  `pkill -f vite`.**
- Unit test và e2e chạy **lần lượt**, đổi thứ dùng chung thì chạy **cả bộ** (§9.4). Test đỏ vì timeout: xem `uptime`, mở ảnh
  lúc hỏng, chạy lại riêng tệp đó, báo cả hai con số.
- Chỉ định dạng tệp mình sửa (`prettier` trên `git diff --name-only`), không `cd` vào `content/` (§9.13).
- Trả lời HLV bằng **tiếng Việt**, ngắn, có bảng số trước / sau.

## 2. Thứ tự làm (mỗi giai đoạn kết thúc bằng báo cáo ngắn cho HLV, rồi mới sang giai đoạn sau)

### Giai đoạn A · Đo gốc và lưới an toàn (không sửa code sản phẩm)

1. Chạy `npm run lint && npm run typecheck && npm run test && npm run content:check`, rồi `npm run e2e`. Ghi số test.
2. Chạy `npx tsx tools/perf/step-bench.ts`, `apps/web/perf/load.mjs` (theo hướng dẫn đầu tệp), đo fps ×6 (phụ lục của
   audit). So với số gốc trong audit; lệch nhiều thì báo.
3. Biến phép đo fps thành script `apps/web/perf/fps.mjs` (cùng kiểu `load.mjs`) để giai đoạn sau đo lại bằng một lệnh.
4. Báo HLV bảng số gốc và **xin chọn phạm vi**: làm hết P0–P2, hay chỉ P0–P1 trước.

### Giai đoạn B · P0: màn code chờ Python, gói JS ở mọi trang (audit mục 1–7)

- Mục 4 (tách route bằng `React.lazy`) và mục 1 (tải Python sớm khi rảnh) trước: lợi ích lớn, rủi ro thấp.
- Mục 2 (Service Worker), 3 (stdlib), 6 (zod lúc chạy): **hỏi HLV trước**, viết ADR nếu làm.
- Mục 7 (ảnh): tải hình theo khóa / theo màn, nén ảnh nền lớn, giữ pixel art sắc nét (ADR 0010).
- Sau giai đoạn: `npm run build`, đọc kích thước từng gói (§9.6), chạy lại `load.mjs`. **Mục tiêu:** gói đầu < 1 MB (gzip
  < 300 KB); laptop yếu + 4G: trang đầu < 1,5 s; màn code sẵn sàng < 10 s lần đầu và < 2 s lần sau.

### Giai đoạn C · P1: game mượt ở máy yếu (mục 8–10)

- Mục 8 (tracer theo dòng): **đề xuất 2–3 cách cho HLV** (hạn thời gian ở worker; tracer chỉ khi cần; tracer theo `call` thay
  vì `line`), nói rõ cái gì bé thấy khác. Chấm bài và `content:check` phải ra kết quả y như cũ. Viết ADR.
- Mục 9 (gửi ít dữ liệu mỗi khung), mục 10 (vẽ mỗi khung, React render mỗi khung).
- **Mục tiêu:** Hầm Ngọc ≥ 55 fps ở CPU ×6; `step-bench` Hầm Ngọc ≤ 1,5 ms / bước, ≤ 15 KB / bước.

### Giai đoạn D · P1: một chỗ cho một việc (mục 11–13)

- `useRunner` dùng chung cho 5 màn chạy code; bảng màn × nút trong `docs/architecture/overview.md` cập nhật.
- Tách `blocks/src/defs.ts`, `content-check/src/rules.ts` theo nhóm; dọn code chết. Hành vi không đổi, test giữ nguyên.

### Giai đoạn E · P2–P3: CI, repo, scale (mục 14–19)

- CI < 7 phút: build một lần, artifact sang deploy, cache Playwright, chạy song song. Đẩy thử trên nhánh / PR, xem CI xanh
  thật (`gh run list`), đừng giả định.
- Repo / tài liệu: **hỏi HLV** trước khi dời hay xóa.
- Trang HLV với 30 bé: dữ liệu giả, đo, sửa truy vấn nếu chậm.

## 3. Định nghĩa xong (cho mỗi giai đoạn)

- [ ] `npm run lint`, `typecheck`, `test`, `content:check`, `e2e` (cả bộ) xanh; nói rõ số test.
- [ ] Bảng số **trước / sau** cho mọi mục đã làm, đo bằng script trong `tools/perf` / `apps/web/perf`.
- [ ] Có thay đổi giao diện: ảnh chụp ở 1280 × 720, iPad 1080 × 730 và 1866 × 966, mở ra xem (§9.10).
- [ ] Đổi kiến trúc thì có ADR; tài liệu liên quan cập nhật (`overview.md`, `deployment-ops.md`, audit: đánh dấu mục xong).
- [ ] Không `any`, `@ts-ignore`, `console.log` thừa; không TODO bỏ dở.
- [ ] Báo cáo cuối: đã làm gì, số trước / sau, mục nào bỏ và vì sao, quyết định nào em tự đưa ra (để HLV xem lại), việc còn chờ
  HLV. Lệnh nào đỏ thì nói đỏ, kèm output.

Bắt đầu từ Giai đoạn A. Đừng sửa code sản phẩm trước khi HLV chọn phạm vi ở cuối Giai đoạn A.
