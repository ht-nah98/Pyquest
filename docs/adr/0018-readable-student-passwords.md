# 0018. Mật khẩu của bé do HLV đặt và HLV xem lại được

16/12/2026 · Chấp nhận (HLV duyệt spec `superpowers/specs/2026-12-16-coach-set-passwords-design.md`)

## Bối cảnh
ADR 0006 cho bé đăng nhập bằng PIN 6 số, trang `/coach` tự điền số ngẫu nhiên. Bé và HLV đều không nhớ được. Ô PIN ở
trang của bé tự điền một số chưa lưu, nên HLV tưởng đó là PIN mới và bé không vào được. Supabase Auth chỉ giữ bản băm,
không ai xem lại được.

## Quyết định
- Mật khẩu của bé do HLV gõ: `^[a-z0-9]{6,20}$` (6 là mức tối thiểu của Supabase). Không còn số ngẫu nhiên.
- Bảng mới `public.student_passwords` (migration `20261216000000`) giữ bản đọc được. RLS: chỉ `private.is_coach()` được
  `select`; không ai ghi qua REST. Edge Function `students` (`create`, `setPassword`) đặt mật khẩu Auth rồi ghi bảng này.
- Luật mật khẩu chép ở ba chỗ: `apps/web/src/cloud/password.ts`, Edge Function, `check` của SQL. Đổi một chỗ thì đổi cả ba.

## Hệ quả
- Ai có tài khoản HLV thì đọc được mật khẩu của các bé: giữ mật khẩu HLV kỹ. Mật khẩu ẩn mặc định (bấm 👁), vì trang có
  thể đang chiếu lên màn lớp.
- Tài khoản bé có trước 16/12 vẫn đăng nhập bằng PIN cũ, nhưng trang của bé báo "Chưa lưu" tới khi HLV đặt mật khẩu mới.
- Lên mạng: `db push` và deploy function **trước** khi web mới lên Pages (web mới gửi `password`, function cũ chỉ hiểu `pin`).
