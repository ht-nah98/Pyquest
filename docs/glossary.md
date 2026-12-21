# Thuật ngữ

| Tiếng Việt (giao diện) | Code | Nghĩa |
|---|---|---|
| Khóa | `Course` | một chuỗi bài dẫn tới một sản phẩm (vd Bay Qua Khe) |
| Bài | `Lesson` | một bước trên lộ trình, có 5 bước nhỏ |
| Bước | `Step` / `StepKind` | `understand` Hiểu · `design` Thiết kế · `prepare` Chuẩn bị · `code` Code · `playtest` Chơi thử |
| Slide | `Slide` | một màn chữ/hình/câu hỏi trong một bước |
| Hình động | `widget` | phần tương tác trên slide (game mẫu, thanh trượt trọng lực, lưới tọa độ, lộ trình) |
| Câu hỏi nhỏ | `quiz` | chặn nút Tiếp ở chế độ Tự học tới khi trả lời đúng |
| Ghi chú giảng | `coachNotes` | chỉ HLV thấy (cửa sổ ghi chú) |
| Trình chiếu | `mode=present` | HLV chiếu trên lớp |
| Tự học | `mode=self` | bé tự học |
| Lộ trình | `roadmap` | các phần của game, sáng dần theo bài đã xong |
| Mục tiêu | `Goal` | điều kiện chấm tự động của phần code |
| Sân chơi | `Stage` | canvas vẽ kết quả chạy |
| Cỡ sân | `StageSize`, `course.stage` | rộng × cao của sân, đặt theo khóa; mặc định 400 × 600 (ADR 0009) |
| Chạy kịch bản | `mode: 'script'` | code chạy một lần, lệnh vẽ được ghi rồi phát lại |
| Chạy game | `mode: 'game'` | nền tảng gọi `update()` rồi `draw()` mỗi khung hình |
| Nhật ký lệnh vẽ | `DrawEvent[]` | thứ thay cho log |
| Ô biến | `VarWatch` | giá trị biến hiện dưới sân chơi |
| Khối code chữ | `pq_raw` | dòng Python chưa có khối, giữ nguyên |
| Kho hình | `AssetLibrary` | `content/assets/library/` |
| Dự án của bé | `files` | `{ "main.py": "...", "images/...": ... }` |
| HLV | `role: 'coach'` | huấn luyện viên |
| Mảnh gốc | `pyquest` | lệnh thư viện làm sẵn vì Python thường không tự làm được (tô màn hình, đọc phím, mở ảnh) |
| Lệnh tự đặt | `def` / `pq_def` | hàm bé tự viết, ví dụ `draw_bird(x, y)` |
| Tham số | parameter | hộp nhận số mỗi lần gọi (`x`, `y` trong `def draw_bird(x, y)`) |
| Lời gọi | `Call` / `RunResult.calls` | một lần hàm của bé chạy, kèm số nó nhận; hiện ở 📞 Cuộc gọi |
| Khối gọi | `pq_call` | khối gọi một `def` của bé, toolbox tự thêm |
| Bài tập | `Exercise` / `lesson.exercises` | một nhiệm vụ code trong bài; bài sau mở khi bài trước đạt |
| Kéo khối / gõ code | `input: 'blocks' \| 'typing'` | `typing` = gợi ý "✍️ Thử gõ code nhé", khối vẫn kéo được (ADR 0008) |
| Hình mẫu | goal `matches`, nút 👀 | hình của lời giải, hiện mờ trên sân để so |
| Hộp có tên | `dict` / `pq_dict` | `{"x": 300, "hp": 5}`: một hộp có nhiều ngăn, mỗi ngăn một tên |
| Ngăn (có tên) | `mob["x"]` / `pq_key_get`, `pq_key_set`, `pq_key_aug` | lấy, đặt, cộng bớt giá trị của một ngăn |
| Khóa nháp | `course.draft` | cả khóa chỉ HLV thấy và mở được (ADR 0011) |
| Học sau khóa | `course.after` | khóa đứng trước; lệnh của nó tính là đã học trong 📘 Thư viện |
| Bài kiểm tự động | `Exercise.test` / `GameTest` | số khung, lúc chạm, phím giữ, chỗ bấm dùng để chấm bài game |
| Xưởng vẽ | `/studio`, `content/studio/studio.json` | chỗ bé vẽ tự do bằng code / khối, lưu nhiều tranh, tải PNG; không chấm |
| Tranh | dòng tiến độ `studio:<id>`, `state.studio` | một bức vẽ trong Xưởng vẽ: tên, code, khối |
| Bản đồ phiêu lưu | `/maps`, `content/maps/maps.json` | thẻ để bé viết bản đồ bằng chữ và cho nhân vật đi trên đó (ADR 0017) |
| Bản đồ | dòng tiến độ `map:<id>`, `state.studio` | một bản đồ của bé: tên, code, khối |
| Ô (bản đồ) | một chữ trong `draw_map`, 30 × 30 | nền C D N G R; vật T X H B S L P U F K Y O (ADR 0017) |
| Thử thách | `studio.challenges` | 💡 ý tưởng để vẽ trong Xưởng vẽ (đề + gợi ý), không có mục tiêu chấm |
| Vẽ từng bước | `studio.guides`, `state.studio.guide` / `step`, `GuideCard`, `Stage.parts` | 🪜 tranh dạy cách nghĩ: bước Nhìn (tách hình), các bước thêm hình, bước Đổi theo ý em; không khóa bước |
| Cách dùng | `LibraryEntry.params`, `ToolHelp` trong `GuideCard`, `Parts.mark` | 🧰 mỗi số trong lệnh vẽ là gì, đánh dấu chỗ của nó trên hình |
| Bài toán (Tư Duy Code) | `Problem` / `lesson.problems` | bài "viết hàm": đề, ví dụ, test ẩn; không có khối (ADR 0019) |
| Dãy ô (Tư Duy Code Cấp 2) | `view: "cells"`, `TraceStep.at` | list / chuỗi hiện thành ô có chỉ số; ô có mũi tên (`i`, `x`) tô vàng (ADR 0019) |
| Bộ dữ liệu / test | `Problem.tests[]` (`args`, `expect`, `shown`) | một lần máy gọi hàm của bé và chờ một kết quả; `shown` = ví dụ bé thấy |
| Chạy thử / Nộp | `ProblemScreen` | ▶ Chạy thử chỉ chạy ví dụ; ✓ Nộp chạy mọi bộ, qua hết là xong bài |
| Xem code chạy | `TraceView`, `runProblem({ trace })` | phát lại từng bước hàm của bé: hộp biến, dòng sắp chạy, giá trị trả về |
| Thử thách 🏆 | `Problem.level === 3` | bài khó thêm, không chặn bé đi tiếp |
| Lệnh bị cấm | `Problem.forbid` | tên bé không được dùng trong bài, ví dụ `str` ở chủ đề chữ số |
