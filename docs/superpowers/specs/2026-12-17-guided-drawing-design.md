# 🪜 Vẽ từng bước trong Xưởng vẽ

17/12/2026 · HLV duyệt hướng A và bản thiết kế ngắn trong chat.

## 1. Vì sao

Xưởng vẽ là phần các bé thích nhất. Bé đang có đề (💡 Thử thách, chỉ một câu) và tranh mẫu mờ (📐 Vẽ theo mẫu), nhưng
chưa có chỗ nào **dạy cách nghĩ**: nhìn một vật, tách nó thành hình khối, chọn hình nào vẽ trước, đặt tọa độ, thấy chỗ
lặp lại và đối xứng. HLV muốn bé học cách nghĩ đó ngay trong màn vẽ bé đang thích.

## 2. Mục tiêu / không làm / thất bại nếu

- Mục tiêu: mỗi tranh hướng dẫn là 4–8 bước ngắn. Bước đầu là "Nhìn và tách hình", bước cuối là "Đổi theo ý em". Mỗi
  tranh dạy **một cách nghĩ**.
- Không làm: chấm điểm, khóa bước, khóa học mới, lệnh vẽ mới, màn mới.
- Thất bại nếu: bé phải cuộn trang mới thấy thẻ bước; bước nào cũng chỉ là "chép code"; HLV phải sửa React để thêm
  tranh.

## 3. Ràng buộc

AGENTS.md: nội dung là JSON, kiểm bằng `content:check`; không cuộn trang ở 1280×720, 1866×966, iPad; chữ ≤ 280 ký tự,
giọng lớp 4; không thêm dependency; §9.15: không thêm cơ chế mới khi màn sẵn có đủ dạy ý đó.

## 4. Các cách đã cân nhắc (HLV chọn A, 17/12)

- **A. Vẽ từng bước trong Xưởng vẽ** (chọn): dùng lại màn vẽ, tranh mẫu mờ và điểm "giống mẫu".
- B. Khóa ngắn "Họa sĩ Code": bài bản nhưng nặng, giống các khóa vừa gỡ (AGENTS.md §9.16).
- C. Chỉ thêm lệnh và đề: không dạy cách nghĩ.

## 5. Thiết kế

### 5.1. Nội dung (`content/studio/studio.json`, mảng `guides`)

```
{ id, title ≤40, level 1–3, idea ≤60 (cách nghĩ, hiện trên thẻ chọn),
  start (code bé bắt đầu), look ≤200 (chữ của bước "Nhìn và tách hình"),
  steps: [ { text ≤200, hint ≤120 (một dòng code mẫu), code (cả tranh tới hết bước này) } ] 2–6 bước,
  finale ≤200 (chữ của bước "Đổi theo ý em"), draft? (chỉ HLV thấy, AGENTS.md §9.5) }
```

Tám tranh đầu: HLV cho mở ngay để dạy tối 17/12 (chưa qua dạy thử, sửa sau buổi học nếu cần).

`content:check` (luật 16):
- `start` và mọi `code` chạy được trên sân của Xưởng vẽ, qua được khối ⇄ code (như 📐).
- Hình của `start` là phần đầu của bước 1, hình của bước k là phần đầu của bước k+1, và mỗi bước thêm ≥ 1 hình.
- `start` của tranh nào cũng chưa giống bước 1 (bước 1 phải thêm hình).
- Id không trùng nhau và không trùng id 📐.

### 5.2. Bé thấy gì

- Trang Xưởng vẽ: nút **🪜 Vẽ từng bước** cạnh 📐. Bấm thì hiện các thẻ tranh (hình nhỏ, tên, ⭐, cách nghĩ). Chọn một
  thẻ thì tạo một tranh mới, đặt tên theo tranh hướng dẫn, code là `start`.
- Màn vẽ: ô 💡 Thử thách đổi thành **thẻ bước** "🪜 Con mèo · Bước 2/5": chữ của bước, nút 💡 Gợi ý (hiện `hint`),
  ← Bước trước, Bước sau →.
  - **Bước Nhìn:** cả tranh hiện mờ trên sân, mỗi hình có viền màu và tên ("tròn", "tam giác"…). Quá 32 hình thì
    chỉ có viền, không có tên.
  - **Bước giữa:** hình của các bước trước hiện mờ; hình của bước này có viền vàng nét đứt. Bấm ▶: "Giống bước này
    N%". Từ 70% hiện ✓. Bước sau luôn bấm được.
  - **Bước cuối:** tắt mẫu mờ, chữ `finale`, không có %.
- Bước đang làm được lưu theo tranh (`studio.guide`, `studio.step`), mở lại thì về đúng bước.
- Trang 🧪 Dạy thử của HLV có nhóm "🪜 Vẽ từng bước", mỗi tranh một dòng.

### 5.5. 🖼️ Ảnh gốc / 🧩 Hướng dẫn (17/12, HLV yêu cầu)

Thẻ bước có 2 tab. 🖼️ Ảnh gốc: cả tranh mẫu như thật, có nền, không viền, không tên. 🧩 Hướng dẫn: như §5.2. Bước
Nhìn mở ở Ảnh gốc (bé nhìn tranh trước rồi mới xem tách hình), các bước khác mở ở Hướng dẫn; bé đổi tab lúc nào cũng
được, kể cả ở bước cuối.

### 5.4. 🧰 Cách dùng (17/12, HLV yêu cầu)

- Mục `params` trong `content/reference/pyquest.json`: mỗi lệnh vẽ ghi từng số trong ngoặc là gì (x, y, rộng, cao,
  bán kính, góc, màu…). 📘 Thư viện hiện phần này dưới mỗi lệnh.
- Thẻ bước có nút **🧰 Cách dùng**: lấy lệnh trong 💡 gợi ý, đặt từng số cạnh ý nghĩa của nó
  (`300 → x: TÂM hình tròn cách mép trái bao nhiêu`). Trên sân, hình đầu tiên cùng loại của bước được đánh dấu: chấm
  ở (x, y), mũi tên rộng / cao / bán kính, chấm số 1 2 3 ở các góc tam giác.
- Unit test: mọi gợi ý gọi lệnh vẽ đều có đủ giải thích cho từng số. 2 gợi ý của đèn lồng là lệnh bé tự đặt
  (`def den_long`), không có 🧰.
- Đủ công cụ: `content:check` luật 16 bắt mọi dòng code của mọi bước chỉ dùng khối có trong hộp khối của Xưởng vẽ.

### 5.3. Tám tranh đầu

| Tranh | Cách nghĩ |
|---|---|
| Ngôi nhà | tách vật thành hình khối |
| Mặt trời và mây | ghép nhiều hình chồng lên nhau |
| Con mèo | vẽ sau thì nằm trên |
| Cái cây | đối xứng hai bên |
| Con cá | phần giống nhau thì chép rồi đổi số |
| Hàng rào | lặp bằng `for` |
| Bầu trời sao | ngẫu nhiên |
| Đèn lồng | tự đặt lệnh (`def`) cho vật vẽ nhiều lần |
| 🐶 Chó ngồi (17/12, theo tranh HLV gửi) | hình to trước, chi tiết sau |
| 🐕 Chó đứng | con vật đứng = thân + 4 chân + đầu; chân vẽ trước thân |
| 🌭 Chó lạp xưởng | hình dài: tròn ở hai đầu, chữ nhật ở giữa |

## 6. Để người làm tự quyết

Màu viền và chữ trên sân, chữ từng bước (HLV đọc lại sau), cách lưu `step` khi gộp hai máy (lấy bản đổi sau).
