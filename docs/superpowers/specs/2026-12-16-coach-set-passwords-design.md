# Mật khẩu do HLV đặt (thay PIN ngẫu nhiên)

16/12/2026 · HLV duyệt trong chat

## Vì sao
PIN 6 số ngẫu nhiên: bé không nhớ, HLV cũng không nhớ. Ô PIN ở trang của bé tự điền một số ngẫu nhiên **chưa lưu**, nên HLV
tưởng đó là PIN mới, đưa cho bé, bé không vào được (đoán từ code, chưa tái hiện trên project thật). Supabase chỉ giữ bản
băm, nên không ai xem lại được PIN cũ.

## Mục tiêu
- HLV tự gõ mật khẩu cho bé: 6–20 ký tự, chữ thường không dấu và số (ví dụ `minh2015`). 6 là mức tối thiểu của Supabase.
- HLV **xem lại được** mật khẩu của từng bé ở `/coach/s/<id>` (ẩn mặc định, bấm 👁 để hiện).
- Đổi mật khẩu: ô trống, bấm Lưu mới đổi, báo rõ đã lưu.
- Bé đăng nhập bằng tên + "Mật khẩu" (chữ và số).

## Không làm
- Bé tự đổi mật khẩu.
- Nút / số ngẫu nhiên ở bất kỳ đâu.
- Đổi kiểu đăng nhập của HLV, hay PIN HLV ở chế độ trên máy (`VITE_COACH_PIN`).

## Cách làm (đã chọn A)
- **A. Bảng `public.student_passwords` chỉ HLV đọc được.** ✅ Supabase Auth vẫn giữ mật khẩu đăng nhập; Edge Function
  `students` (service role) ghi thêm bản đọc được vào bảng này. RLS: chỉ `private.is_coach()` được `select`; không ai
  ghi qua REST.
- B. Cột trong `profiles`: loại, vì bé đọc được dòng `profiles` của mình.
- C. Mã hóa bằng khóa riêng: rườm rà, gần như không an toàn hơn A cho 3 bé.

Đổi lại: ai có tài khoản HLV thì đọc được mật khẩu của các bé. Mật khẩu bé không phải dữ liệu cá nhân mới (không phải tên
thật), vẫn đúng quy tắc vàng 8.

## Chi tiết
- Luật mật khẩu `^[a-z0-9]{6,20}$`, một chỗ trong web (`apps/web/src/cloud/password.ts`, có unit test), một bản chép
  trong Edge Function (Deno, không import được từ web) và trong `check` của SQL.
- Edge Function: `create` nhận `password`; `setPin` đổi thành `setPassword`. Cả hai ghi Auth rồi `upsert` vào
  `student_passwords`.
- Tài khoản bé có sẵn: mật khẩu cũ (6 số) vẫn đăng nhập được (khớp luật mới). Trang của bé báo "Chưa lưu mật khẩu. Đặt
  mật khẩu mới để xem lại được."
- Màn đăng nhập: chữ gõ vào tự về chữ thường, bỏ ký tự lạ; không còn bàn phím số.
- **Thứ tự lên mạng:** chạy migration + deploy function **trước** khi merge web (web mới gửi `password`, function cũ chỉ
  hiểu `pin`).

## Để người làm tự quyết
Câu chữ giao diện, chỗ đặt nút trong trang, tên test id.
