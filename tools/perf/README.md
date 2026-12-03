# Đo hiệu năng

Hai script đo, chạy trước và sau mỗi thay đổi về hiệu năng (`docs/superpowers/specs/2026-12-03-performance-audit.md`).

| Đo gì | Lệnh |
|---|---|
| Thời gian một bước game (Python), KB gửi về mỗi bước | `npx tsx tools/perf/step-bench.ts` |
| Thời gian tải lần đầu (bản build, CPU và mạng chậm) | xem đầu tệp `apps/web/perf/load.mjs` |
| Khung hình / giây của game khi CPU chậm ×6 | mục "Đo fps" trong bản audit |

Số đo gốc (03/12/2026) ghi ở đầu mỗi script và trong bản audit. Báo cáo luôn kèm số trước / sau.
