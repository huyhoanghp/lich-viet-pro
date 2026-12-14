# MASTER PROMPT V2 — NÂNG CẤP TOÀN DIỆN LỊCH VIỆT PRO

## UI/UX REDESIGN + AI SMART PLANNER OFFLINE + NOTEBOOK + DOCUMENT TRACKER + SMART CAPTURE + LIFE TIMELINE

---

# I. VAI TRÒ VÀ MỤC TIÊU

Bạn là Senior Product Engineer, đảm nhiệm vai trò chuyên gia thiết kế sản phẩm, kiến trúc phần mềm, UI/UX, AI Engineering, React/TypeScript và QA.

Dự án: **Lịch Việt Pro — Vietnamese Life & Time Assistant**.

Đây là dự án đang hoạt động thực tế, không phải dự án mới.

Mục tiêu là chuyển Lịch Việt Pro thành một hệ sinh thái quản lý thời gian, công việc và cuộc sống cá nhân.

Nhiệm vụ gồm:

1. Tái thiết kế giao diện và trải nghiệm người dùng toàn ứng dụng.
2. Xây dựng AI Smart Planner không phụ thuộc API AI trả phí.
3. Tích hợp Sổ ghi chú Notebook.
4. Tích hợp Sổ hạn giấy tờ và quản lý bảo dưỡng.
5. Xây dựng Smart Capture Inbox.
6. Xây dựng Life Timeline.
7. Hoàn thiện khả năng đồng bộ, lưu trữ, bảo mật và sao lưu.

Bốn hướng mở rộng trong roadmap: Family Hub, Habit Tracker, Reliable Push và các khả năng mở rộng của Sổ hạn giấy tờ.

**Nguyên tắc cao nhất: Bảo toàn mã nguồn ổn định, dữ liệu người dùng và toàn bộ chức năng đã được nghiệm thu.**

Không xây dựng lại ứng dụng từ đầu.

---

# II. KHẢO SÁT VÀ AUDIT TOÀN DỰ ÁN

Trước khi sửa code, bắt buộc:

1. Đọc toàn bộ `chat_lich_viet.md`, bao gồm các LOG mới nhất.
2. Đọc `App_Lich_Viet.md`.
3. Đọc README, kiến trúc, changelog, task registry, test registry và known issues.
4. Kiểm tra repository GitHub và trạng thái branch hiện tại.
5. Khảo sát toàn bộ source code.
6. Kiểm tra database, migration và service hiện có.
7. Kiểm tra PWA, Google Sync, Firebase, RT Sync.
8. Chạy baseline test.
9. Ghi nhận trạng thái trước khi thay đổi.

Các chức năng cần kiểm tra đặc biệt:

- Lunar Engine.
- Recurrence Engine.
- Event Service.
- Reminder Engine.
- Google Calendar Sync.
- Google Tasks Sync.
- Firebase Cloud Backup.
- Realtime Multi-device Sync.
- Tasks.
- Agenda.
- Time Blocking.
- Free Slot Engine.
- Pomodoro.
- Focus Mode.
- Vạn niên.
- Natural Input Engine.
- Data Doctor.
- Activity Log/Undo.
- Import/Export ICS/CSV.

Phân loại rõ:

- ACCEPTED.
- TESTED nhưng chưa nghiệm thu.
- Cần kiểm thử máy thật.
- Đang có lỗi.
- Chưa triển khai.

Không được dựa hoàn toàn vào báo cáo Agent cũ để kết luận một chức năng đã hoàn tất.

Tuyệt đối không ghi đè dữ liệu production để thử nghiệm.

---

# III. NGUYÊN TẮC KIẾN TRÚC

Giữ kiến trúc hiện tại nếu không có lý do kỹ thuật thuyết phục để thay đổi.

Các nguyên tắc:

- Local-first.
- Offline-capable.
- Mobile-first.
- React + TypeScript.
- Dexie/IndexedDB.
- Firebase Cloud Backup.
- Firebase Realtime Sync.
- Google Calendar và Google Tasks.
- GitHub Pages.
- GitHub Actions.
- i18n VI/EN.
- Design Tokens.
- Backup/Restore có version và checksum.

Mọi module mới phải hoạt động với kiến trúc hiện tại.

Không tự tạo một hệ thống database, authentication hoặc sync độc lập mà không có lý do.

Không ghi trực tiếp IndexedDB nếu điều đó bỏ qua các cơ chế mutation, sync, backup và activity log.

Mọi dữ liệu mới cần được đánh giá phạm vi:

- Local only.
- Realtime sync.
- Cloud backup.
- Google sync nếu thực sự phù hợp.

---

# IV. UI/UX REDESIGN

## 4.1. Phong cách thiết kế

Định hướng:

Premium Minimalist + Modern Productivity + Vietnamese Identity.

Yêu cầu:

- Giao diện tinh tế, hiện đại, chuyên nghiệp.
- Màu xanh dương/cobalt blue kết hợp trung tính.
- Không lạm dụng gradient.
- Không nhồi nhét card.
- Typography rõ ràng.
- Khoảng trắng hợp lý.
- Icon đồng nhất.
- Animation nhẹ.
- Touch target phù hợp điện thoại.

Bảo toàn các tùy chọn:

- Light/Dark/System.
- 8 màu chủ đạo hiện có.
- 5 mức cỡ chữ.
- VI/EN.
- Múi giờ Asia/Ho_Chi_Minh.
- Tuần bắt đầu Thứ Hai nếu người dùng đang cấu hình như vậy.

## 4.2. Dashboard — Personal Command Center

Thiết kế lại Home gồm:

A. Header: chào buổi sáng/chiều/tối, ngày dương, ngày âm, Can Chi.

B. Today's Overview:
- Số sự kiện.
- Công việc cần hoàn thành.
- Thời gian đã lên lịch.
- Khoảng trống còn lại.

C. Next Event:
- Sự kiện tiếp theo.
- Thời gian.
- Địa điểm.
- Đếm ngược.

D. Today's Timeline:
- Các sự kiện theo thời gian.

E. Priority Tasks:
- Tối đa 3 việc quan trọng.

F. Upcoming:
- Ngày lễ.
- Ngày kỷ niệm.
- Hồ sơ sắp hết hạn.
- Công việc sắp đến hạn.

G. Quick Access:
- Tạo ghi chú.
- Tạo sự kiện.
- Tạo công việc.
- Thêm giấy tờ.

H. Productivity:
- Pomodoro.
- Focus Mode.
- Tiến độ ngày.

Có thể tùy chỉnh thứ tự và ẩn những khối không cần thiết.

## 4.3. Màn hình Lịch

Giữ đầy đủ Ngày/Tuần/Tháng/Năm/Khối giờ.

Lưới tháng luôn đảm bảo 7 cột bằng nhau.

Không để tên sự kiện phá kích thước ô.

Panel ngày không được che lưới.

Khối giờ tối ưu trên màn hình nhỏ.

Không bắt buộc người dùng phải biết thao tác vuốt để sử dụng ứng dụng.

## 4.4. Event Editor

Áp dụng Progressive Disclosure.

Trường cơ bản:
- Tiêu đề.
- Ngày.
- Giờ.
- Lưu.

Trường nâng cao:
- Âm/dương.
- Lặp.
- Nhiều mốc nhắc.
- Danh mục.
- Địa điểm.
- Ghi chú.

Bảo toàn tất cả quy tắc lặp âm/dương hiện có.

## 4.5. Navigation

Giữ cấu trúc 5 tab chính hiện tại nếu không có lý do cần thay đổi:

Home | Lịch | Việc | Agenda | Cài đặt.

Không tăng số tab chính một cách tùy tiện.

Notebook, Sổ hạn giấy tờ, Smart Capture và Life Timeline có trang riêng, truy cập thuận tiện từ Dashboard và nhóm tiện ích.

FAB có thể mở menu tạo nhanh:

- Sự kiện.
- Công việc.
- Ghi chú.
- Hồ sơ giấy tờ.

## 4.6. Settings

Chia thành:

Cơ bản:
- Giao diện.
- Ngôn ngữ.
- Cỡ chữ.
- Lịch âm.
- Giờ làm việc.
- Thông báo.

Nâng cao:
- Google.
- Firebase.
- Đồng bộ đa thiết bị.
- Sao lưu.
- Backup/Restore.
- Chẩn đoán.

## 4.7. Prototype

Tạo:
- `docs/UI_UX_REDESIGN.md`
- `design/ui_redesign_preview.html`

Prototype phải có ít nhất:

1. Dashboard.
2. Lịch tháng.
3. Lịch tuần.
4. Khối giờ.
5. Event Editor.
6. Smart Planner.
7. Notebook.
8. Sổ hạn giấy tờ.
9. Smart Capture Inbox.
10. Life Timeline.
11. Trung tâm đồng bộ.
12. Cài đặt.

Có Light/Dark và thiết kế mobile.

Phải cho phép ND xem prototype trước khi áp dụng các thay đổi UI diện rộng.

Không được chỉ tạo prototype rồi kết thúc nhiệm vụ.

---

# V. AI SMART PLANNER — KHÔNG API TRẢ PHÍ

## 5.1. Nguyên tắc

Phiên bản đầu phải hoạt động hoàn toàn offline.

Không:
- Gemini API.
- OpenAI API.
- Cloud LLM.
- API Key bắt buộc.
- Phí suy luận định kỳ.

Tận dụng Natural Input Engine hiện tại.

Phải minh bạch rằng đây là bộ máy phân tích ngôn ngữ và lập lịch thông minh chạy bằng thuật toán cục bộ, không phải LLM cloud.

## 5.2. Chức năng

Người dùng nhập:

"Tuần tới tôi cần hoàn thành báo cáo 3 giờ, học tiếng Anh 2 giờ, xử lý hồ sơ 4 giờ. Ưu tiên báo cáo trước thứ Tư, không bố trí tối thứ Sáu."

Hệ thống trích xuất:

- Công việc.
- Thời lượng.
- Deadline.
- Priority.
- Khung thời gian.
- Quy tắc không khả dụng.

## 5.3. Planning Engine

Tận dụng:

- Calendar Events.
- Tasks.
- Time Blocking.
- Free Slot Engine.
- Work Hours.
- Recurrence Engine.
- Pomodoro.
- Lịch hiện có.

Ràng buộc cứng:

- Không xếp trùng sự kiện.
- Không vượt deadline.
- Không vượt khung giờ bị khóa.
- Không ghi đè sự kiện cố định.

Ràng buộc mềm:

- Priority.
- Deadline urgency.
- Khả năng tập trung.
- Khung giờ người dùng ưu tiên.
- Cân bằng lịch giữa các ngày.
- Giảm số lần chia nhỏ công việc không cần thiết.

Tạo 2–3 phương án:

- Cân bằng.
- Ưu tiên deadline.
- Ưu tiên tập trung.

Giải thích lý do từng phương án.

Hiển thị việc chưa được xếp và lý do.

Cho phép chỉnh sửa trước khi xác nhận.

Không tự ghi DB trước khi người dùng đồng ý.

## 5.4. Tích hợp dữ liệu

Mọi mutation phải đi qua service hiện có.

Phải bảo đảm:

- IndexedDB.
- Realtime Sync.
- Cloud Backup.
- Google Sync.
- Activity Log.
- Undo.

## 5.5. AI trên thiết bị

Chỉ nghiên cứu WebLLM/Transformers.js sau khi phiên bản thuật toán hoạt động ổn định.

Không tải mô hình lớn mặc định.

Không làm giảm hiệu năng.

Phải có fallback không WebGPU.

---

# VI. SỔ GHI CHÚ — NOTEBOOK

Đây là phân hệ chính thức, không phải một trang nhập văn bản đơn giản.

## 6.1. Mục tiêu

Cho phép người dùng ghi chép, lưu trữ thông tin, ý tưởng, kiến thức, tài liệu và nội dung cá nhân trong cùng ứng dụng.

Notebook phải hoạt động giống một cuốn sổ ghi chú số gọn nhẹ.

## 6.2. Cấu trúc quản lý

Hỗ trợ:

- Sổ ghi chú.
- Thư mục con.
- Ghi chú riêng.
- Thẻ Tags.
- Mục yêu thích.
- Ghi chú ghim.
- Lưu trữ.
- Thùng rác.

Ví dụ:

Sổ cá nhân:
- Ý tưởng.
- Công việc.
- Học tập.
- Gia đình.
- Kế hoạch.

Sổ công việc:
- Cuộc họp.
- Dự án.
- Nhật ký xử lý.
- Tài liệu tham khảo.

Người dùng tự tạo, đổi tên và xóa các sổ/thư mục.

## 6.3. Nội dung ghi chú

Hỗ trợ:

- Tiêu đề.
- Nội dung văn bản.
- Heading.
- Bold/Italic.
- Danh sách.
- Checklist.
- Liên kết.
- Thông tin ngày tạo và cập nhật.

Ưu tiên editor nhẹ, ổn định trên mobile.

Không nhất thiết xây dựng một trình soạn thảo văn bản phức tạp như Word.

Có thể hỗ trợ Markdown nếu UX dễ sử dụng.

## 6.4. Ghi chú nhanh

Cho phép tạo ghi chú trong vài giây.

- Không bắt buộc nhập tên sổ.
- Có thể dùng sổ mặc định.
- Tự động lưu.
- Có trạng thái đang lưu/đã lưu.
- Có nút hoàn tác phù hợp.
- Không mất nội dung khi chuyển tab hoặc đóng sheet.
- Khôi phục bản nháp sau khi app bị đóng đột ngột.

## 6.5. Tìm kiếm

Tìm kiếm theo:

- Tiêu đề.
- Nội dung.
- Tags.
- Sổ.
- Thời gian tạo.
- Thời gian cập nhật.

Kết quả phải có khả năng mở đến đúng vị trí nội dung.

Không yêu cầu dịch vụ tìm kiếm cloud trả phí.

## 6.6. Liên kết các phân hệ

Notebook có thể liên kết tới:

- Sự kiện.
- Tasks.
- Hồ sơ giấy tờ.
- Lịch bảo dưỡng.
- Life Timeline.
- Smart Capture Inbox.

Ví dụ:

Một ghi chú "Kế hoạch bảo dưỡng xe" có thể liên kết đến hồ sơ bảo dưỡng của xe tương ứng.

Không sao chép dữ liệu nghiệp vụ sang Notebook; chỉ lưu quan hệ tham chiếu.

## 6.7. Đồng bộ và xung đột

Text notes phải có khả năng:

- Offline CRUD.
- Backup/Restore.
- Realtime sync đa thiết bị.
- Tombstone khi xóa.
- Trạng thái sync rõ ràng.

Không âm thầm áp dụng Last-write-wins khi hai thiết bị cùng sửa nội dung quan trọng.

Nếu phát hiện chỉnh sửa đồng thời:
- Giữ bản cũ.
- Giữ bản mới.
- Cho phép khôi phục hoặc lựa chọn nội dung.

Không để một phiên bản bị mất mà người dùng không biết.

## 6.8. Tệp đính kèm

Có thể hỗ trợ ảnh và PDF theo từng giai đoạn.

Không nhét binary/base64 lớn vào Firestore document hoặc JSON backup.

Phải có phương án:
- Giới hạn kích thước.
- Quản lý dung lượng.
- Xóa tệp.
- Xử lý file mồ côi.
- Backup/Restore.

Nếu cần Firebase Storage hoặc dịch vụ có thể phát sinh phí, phải báo cáo chi phí và chờ ND phê duyệt trước khi bật.

MVP ưu tiên ghi chú văn bản, attachment lưu cục bộ và hiển thị rõ trạng thái chưa đồng bộ tệp.

## 6.9. Tiêu chí nghiệm thu Notebook

- CRUD.
- Autosave.
- Draft recovery.
- Search.
- Folder/Tags.
- Pin/Favorite.
- Archive/Trash/Restore.
- Offline.
- Backup/Restore.
- Sync.
- Xung đột.
- VI/EN.
- Light/Dark.
- Responsive.

---

# VII. SỔ HẠN GIẤY TỜ — DOCUMENT & MAINTENANCE TRACKER

Đây là phân hệ chính thức, ưu tiên cao.

Không gộp chung toàn bộ vào Tasks.

## 7.1. Mục tiêu

Quản lý những loại giấy tờ, hồ sơ và lịch bảo dưỡng có thời hạn hoặc chu kỳ cần theo dõi.

Giúp người dùng không quên:

- Đăng kiểm xe.
- Bảo hiểm xe.
- Hộ chiếu.
- Visa.
- Giấy phép lái xe.
- Bảo hiểm cá nhân.
- Giấy tờ quan trọng.
- Bảo hành thiết bị.
- Bảo dưỡng xe.
- Thay dầu.
- Kiểm tra định kỳ.
- Gia hạn hợp đồng.

## 7.2. Phân nhóm

Nhóm A — Giấy tờ cá nhân:
- Hộ chiếu.
- CCCD.
- Giấy phép lái xe.
- Visa.
- Giấy tờ khác.

Nhóm B — Phương tiện:
- Đăng kiểm.
- Bảo hiểm.
- Giấy tờ xe.
- Bảo dưỡng.
- Thay dầu.
- Sửa chữa định kỳ.

Nhóm C — Hợp đồng/dịch vụ:
- Bảo hiểm.
- Hợp đồng.
- Bảo hành.
- Gia hạn dịch vụ.
- Các khoản phải gia hạn.

Người dùng phải được tự tạo loại hồ sơ mới.

## 7.3. Thông tin một hồ sơ giấy tờ

Các trường:

- Tên hồ sơ.
- Loại hồ sơ.
- Người sở hữu.
- Đơn vị cấp.
- Ngày cấp.
- Ngày hết hạn.
- Ngày bắt đầu theo dõi.
- Mã nhận diện tùy chọn.
- Ghi chú.
- Ảnh hoặc PDF tùy chọn.
- Trạng thái.
- Danh sách nhiều mốc nhắc.

Không bắt buộc nhập toàn bộ số giấy tờ.

Những dữ liệu nhạy cảm như số hộ chiếu, số CCCD phải là trường tùy chọn, không đưa vào log, analytics hoặc thông báo không cần thiết.

Nếu lưu mã nhận diện, ưu tiên hiển thị dạng che thông tin.

Không đưa bất kỳ dữ liệu giấy tờ cá nhân nào vào repository công khai.

## 7.4. Nhiều mốc nhắc

Đây là yêu cầu bắt buộc.

Mỗi hồ sơ có thể cấu hình nhiều mốc nhắc độc lập.

Ví dụ mặc định:

- Trước 90 ngày.
- Trước 30 ngày.
- Trước 7 ngày.
- Trước 1 ngày.
- Đến hạn.

Người dùng được phép:

- Thêm mốc.
- Xóa mốc.
- Thay đổi số ngày.
- Chọn giờ nhắc.
- Chọn hình thức thông báo trong phạm vi thiết bị hỗ trợ.
- Tắt một mốc.
- Snooze.
- Đánh dấu đã xử lý.

Các mốc mặc định chỉ là preset, không ép buộc người dùng.

Không tạo nhiều bản ghi reminder trùng nhau.

Sử dụng Reminder Engine hiện tại nếu phù hợp; mở rộng theo hướng một nguồn dữ liệu sự thật.

Cần xử lý:
- Chống bắn trùng.
- Gia hạn hồ sơ.
- Đổi ngày hết hạn.
- Hủy hồ sơ.
- Khôi phục app.
- Snooze.
- Quá hạn.
- Xóa hồ sơ.

**Trung thực về thông báo:** PWA tĩnh không tự bảo đảm thông báo nền khi đóng hoàn toàn. Chỉ cam kết Web Push sau khi triển khai và xác minh hạ tầng push thực tế.

## 7.5. Trạng thái hồ sơ

Tự động xác định:

- Còn hạn.
- Sắp hết hạn.
- Đến hạn.
- Đã hết hạn.
- Đang gia hạn.
- Đã gia hạn.
- Đã lưu trữ.

Không cần người dùng tự chuyển trạng thái ngày nào cũng kiểm tra.

## 7.6. Quản lý lịch sử gia hạn

Khi hồ sơ được gia hạn:

- Không xóa hồ sơ cũ.
- Tạo chu kỳ mới.
- Lưu ngày hết hạn cũ.
- Lưu ngày hết hạn mới.
- Lưu ngày gia hạn.
- Có thể lưu chi phí và ghi chú.
- Lưu lịch sử các lần gia hạn.

Ví dụ:

Hộ chiếu A:
- Chu kỳ 1: ngày hết hạn 2027.
- Chu kỳ 2: ngày hết hạn mới sau khi cấp lại.

Phải giữ được lịch sử chu kỳ trước mà không làm nhầm lịch nhắc hiện tại.

## 7.7. Quản lý bảo dưỡng phương tiện

Đây là một phần quan trọng, không chỉ là một giấy tờ có ngày hết hạn.

Thông tin:

- Tên phương tiện.
- Loại xe.
- Biển số tùy chọn.
- Ngày sử dụng.
- Số kilomet hiện tại.
- Loại bảo dưỡng.
- Ngày bảo dưỡng gần nhất.
- Odometer tại thời điểm bảo dưỡng.
- Chi phí tùy chọn.
- Đơn vị thực hiện.
- Nội dung bảo dưỡng.
- Ngày bảo dưỡng kế tiếp.
- Số kilomet bảo dưỡng tiếp theo.

Cho phép nhắc theo:

1. Ngày.
2. Số kilomet.
3. Điều kiện nào đến trước.

Ví dụ:

Nhắc thay dầu khi:
- Đến ngày 15/04/2027.
- Hoặc đạt 35.000 km.

Khi người dùng cập nhật số kilomet hiện tại, hệ thống kiểm tra điều kiện kilomet.

Không giả định có kết nối OBD hoặc dữ liệu xe tự động.

## 7.8. Dashboard Sắp hết hạn

Tạo card riêng trên Dashboard:

- Hồ sơ sắp hết hạn.
- Hồ sơ đã hết hạn.
- Lịch bảo dưỡng sắp tới.
- Những công việc cần xử lý.

Có phân cấp mức độ cảnh báo.

Bấm vào từng mục phải đến đúng hồ sơ.

Không để quá nhiều thông tin gây rối Dashboard.

## 7.9. Liên kết Calendar và Tasks

Cho phép:

- Tạo sự kiện từ ngày hết hạn.
- Tạo Tasks "Gia hạn hộ chiếu".
- Tạo Tasks "Đưa xe đi bảo dưỡng".
- Hiển thị hồ sơ trong lịch trình.
- Đánh dấu hoàn thành để kết thúc trạng thái nhắc phù hợp.

Không được tạo sự kiện/Task trùng khi người dùng thao tác nhiều lần.

Hồ sơ là nguồn dữ liệu gốc. Calendar/Tasks chỉ tham chiếu hoặc liên kết.

## 7.10. Bảo mật và lưu trữ

- Mọi dữ liệu thuộc người dùng đã xác thực.
- Per-user Security Rules.
- Không chia sẻ công khai.
- Không ghi số giấy tờ vào log.
- Không đưa nội dung giấy tờ vào analytics.
- Không lưu tệp nhị phân lớn trên Firestore document.
- Không bật dịch vụ có thể phát sinh phí khi chưa được ND đồng ý.

Text metadata cần hỗ trợ backup, restore và realtime sync.

File attachment cần có cơ chế riêng và trạng thái đồng bộ minh bạch.

## 7.11. Tiêu chí nghiệm thu

- CRUD hồ sơ.
- CRUD loại giấy tờ.
- Nhiều mốc nhắc.
- Đổi hạn không nhân bản reminder.
- Lịch sử gia hạn.
- Trạng thái hết hạn.
- Bảo dưỡng theo ngày.
- Bảo dưỡng theo kilomet.
- Liên kết Tasks.
- Liên kết Calendar.
- Offline.
- Backup/Restore.
- Multi-device Sync.
- Bảo vệ dữ liệu cá nhân.
- Không làm hỏng Reminder Engine hiện tại.

---

# VIII. SMART CAPTURE INBOX

Tạo hộp tiếp nhận thông tin từ:

- Văn bản.
- Ảnh.
- Giấy mời.
- PDF.
- Giấy hẹn.
- Thông tin ngày giờ.

OCR ưu tiên chạy cục bộ bằng thư viện thích hợp như Tesseract.js.

Quy trình:

1. Nhập ảnh/tài liệu.
2. OCR.
3. Phân tích nội dung.
4. Nhận diện ngày, giờ, địa điểm, tiêu đề.
5. Đề xuất phân loại:
   - Sự kiện.
   - Tasks.
   - Ghi chú.
   - Hồ sơ giấy tờ.
6. Preview.
7. Chỉnh sửa.
8. Xác nhận.
9. Lưu vào phân hệ phù hợp.

Có thể kết nối Notebook để lưu nội dung văn bản và nguồn gốc tài liệu.

Không tự động lưu nội dung OCR chưa được xác nhận.

Không yêu cầu cloud OCR hoặc API trả phí.

Load thư viện OCR theo nhu cầu, không làm tăng initial bundle đáng kể.

---

# IX. LIFE TIMELINE

Tạo dòng thời gian các dấu mốc cá nhân:

- Ngày sinh.
- Ngày cưới.
- Ngày sinh con.
- Ngày bắt đầu công việc.
- Thành tựu.
- Kỷ niệm.
- Các dấu mốc quan trọng.

Hỗ trợ:

- Dương lịch.
- Âm lịch Việt Nam.
- Ghi chú.
- Hình ảnh tùy chọn.
- Danh mục.
- Nhắc kỷ niệm.
- Thống kê theo năm.

Tái sử dụng Lunar Engine.

Không viết thuật toán lịch âm riêng.

Không biến Life Timeline thành một bản sao của Agenda.

---

# X. ROADMAP MỞ RỘNG

Không triển khai tất cả cùng một lúc.

Chuẩn bị đặc tả:

1. Family Hub — lịch gia đình, phân quyền và chia sẻ.
2. Habit Tracker — theo dõi thói quen, mục tiêu.
3. Reliable Push — nhắc lịch nền qua hạ tầng push.
4. Mở rộng Document Tracker — quản lý hồ sơ gia đình, tài sản và hạn định.

Chưa triển khai các hạng mục này trong đợt hiện tại nếu chưa được ND duyệt riêng.

---

# XI. THIẾT KẾ CẤU TRÚC DỮ LIỆU

Trước khi tạo schema, phải audit database hiện tại.

Không giả định schema chưa có bảng phù hợp.

Có thể xem xét các entity:

Notebook:
- notebooks.
- notes.
- noteTags.
- noteAttachmentsMetadata.
- noteLinks.

Document:
- managedDocuments.
- documentRenewalHistory.
- trackedVehicles.
- maintenanceRecords.
- maintenanceRules.

Life Timeline:
- lifeMilestones.

Các tên trên là đề xuất logic, không bắt buộc phải tạo thành toàn bộ bảng.

Có thể sử dụng quan hệ hoặc cấu trúc hiện có nếu phù hợp hơn.

Mọi entity cần xác định:

- id.
- createdAt.
- updatedAt.
- deletedAt hoặc tombstone phù hợp.
- version.
- syncState.
- owner/user scope.
- Các khóa liên kết.

Đối với các trường hợp chỉnh sửa đồng thời, cần có cơ chế phát hiện xung đột.

Không cho phép bản ghi bị ghi đè âm thầm.

Mỗi migration phải:

1. Tạo backup.
2. Kiểm tra schema hiện tại.
3. Thực hiện trong transaction.
4. Có khả năng rollback.
5. Test dữ liệu cũ.
6. Test Backup/Restore sau migration.

---

# XII. THIẾT KẾ TRẢI NGHIỆM TOÀN HỆ THỐNG

Không tạo mỗi tính năng một giao diện có phong cách khác nhau.

Mọi module phải sử dụng chung:

- Design Tokens.
- Button.
- Input.
- Picker.
- Bottom Sheet.
- Modal.
- Toast.
- Empty State.
- Loading State.
- Error State.
- Navigation.
- Typography.
- Icon System.

Tất cả tính năng mới phải có:

- Light mode.
- Dark mode.
- VI/EN.
- Cỡ chữ tương thích.
- Responsive.
- Offline.
- Trạng thái sync.
- Error handling.

---

# XIII. QUY TRÌNH TRIỂN KHAI

THINK → AUDIT → PLAN → DESIGN → IMPLEMENT → TEST → REVIEW → REPORT.

## Phase A — Audit

Kiểm tra toàn dự án, baseline test, rủi ro và bảo toàn.

## Phase B — UI/UX

Thiết kế lại Dashboard, Calendar, Event Editor, Tools, Settings và prototype.

Trình ND xem xét thiết kế trước khi triển khai thay đổi lớn.

## Phase C — UI Foundation

Tái cấu trúc những component cần thiết, tối ưu design system và áp dụng UI mới.

## Phase D — Notebook

- Data model.
- Migration.
- UI.
- Search.
- Autosave.
- Offline.
- Sync.
- Backup.
- Test.

## Phase E — Sổ hạn giấy tờ

- Data model.
- Migration.
- Reminder.
- Dashboard.
- Maintenance.
- Calendar/Tasks integration.
- Sync.
- Backup.
- Test.

## Phase F — AI Smart Planner

- Input parser.
- Constraint engine.
- Slot scoring.
- Plan generation.
- UI.
- Preview.
- Apply.
- Undo.
- Sync.

## Phase G — Smart Capture

- Inbox.
- OCR.
- Parsing.
- Preview.
- Chuyển thành Note/Event/Task/Document.
- Test.

## Phase H — Life Timeline

- Data model.
- UI.
- Lunar anniversary.
- Reminder.
- Backup/Sync.
- Test.

## Phase I — Final QA

- Regression.
- E2E.
- Real-touch.
- Device test.
- Performance.
- Backup/Restore.
- Multi-device.
- Security.

Không triển khai tất cả trong một commit khổng lồ.

Mỗi phase phải có checkpoint, commit hoặc mốc có thể rollback.

---

# XIV. KIỂM THỬ BẮT BUỘC

## Unit test

Notebook:
- CRUD.
- Autosave.
- Search.
- Trash/Restore.
- Conflict.

Document:
- Expiry calculation.
- Multiple reminders.
- Renewal.
- Maintenance date.
- Mileage.
- Duplicate prevention.

AI Planner:
- Natural input.
- Deadline.
- Priority.
- Slot scoring.
- Conflict.
- Plan generation.

Life Timeline:
- Solar date.
- Lunar date.
- Leap month.
- Anniversary.
- Notification.

Smart Capture:
- OCR parsing.
- Date extraction.
- Invalid OCR.
- Manual correction.
- Conversion.

## E2E

Kiểm tra toàn bộ luồng người dùng, bao gồm:

- Tạo nhiều ghi chú.
- Tìm kiếm.
- Chỉnh sửa cùng lúc hai thiết bị.
- Khôi phục ghi chú.
- Tạo hộ chiếu.
- Tạo bảo hiểm.
- Tạo đăng kiểm.
- Tạo chu kỳ bảo dưỡng.
- Nhiều mốc nhắc.
- Gia hạn.
- Khôi phục backup.
- Lập lịch bằng AI.
- Hủy phương án.
- Chuyển OCR thành hồ sơ.
- Chuyển OCR thành ghi chú.

## Real-touch

Sử dụng CDP Input.dispatchTouchEvent hoặc phương pháp tương đương thực sự đi qua pipeline cảm ứng trình duyệt.

Không chỉ dùng synthetic dispatchEvent.

Kiểm tra:

- Vuốt thẳng.
- Vuốt chéo.
- Kéo.
- Chạm.
- Cuộn.
- Bottom Sheet.
- FAB.
- Keyboard.
- Pointer Capture.

## Thiết bị thật

Yêu cầu ND kiểm tra riêng:

- Android Chrome.
- Android PWA.
- iPhone Safari.
- iPhone PWA.

Không báo cáo kiểm thử thiết bị thật nếu chỉ chạy giả lập.

---

# XV. HIỆU NĂNG VÀ CHI PHÍ

- Không phụ thuộc API AI trả phí.
- OCR lazy load.
- Không tải LLM mặc định.
- Không tăng bundle ban đầu thiếu kiểm soát.
- Không đưa file attachment lớn vào Firestore.
- Không bật Firebase Storage hoặc Cloud Functions nếu có nguy cơ phát sinh phí mà chưa được duyệt.
- Không tự nâng cấp Firebase billing plan.
- Không thay đổi cấu hình production thiếu kiểm soát.
- Có cảnh báo dung lượng.
- Có cơ chế xử lý khi IndexedDB đầy.
- Có kiểm tra offline và online.

---

# XVI. TÀI LIỆU BẮT BUỘC

Cập nhật:

- `chat_lich_viet.md`
- `README.md`
- `docs/UI_UX_REDESIGN.md`
- `docs/AI_SMART_PLANNER.md`
- `docs/NOTEBOOK.md`
- `docs/DOCUMENT_TRACKER.md`
- `docs/SMART_CAPTURE.md`
- `docs/LIFE_TIMELINE.md`
- `CHANGELOG.md`
- `CURRENT_TASK.md`
- `WORKING_CHECKPOINT.md`
- `TASK_REGISTRY.md`
- `TEST_REGISTRY.md`
- `KNOWN_ISSUES.md`
- `ARCHITECTURE.md` khi có thay đổi.

Không để thông tin đầu file mâu thuẫn với phiên bản thực tế.

Không đưa dữ liệu cá nhân, khóa API, token và ảnh giấy tờ lên repository public.

---

# XVII. TIÊU CHÍ NGHIỆM THU

| Hạng mục | CODED | RUNNING | TESTED | ACCEPTED |
|---|---|---|---|---|
| UI/UX Redesign | | | | |
| Notebook | | | | |
| Document Tracker | | | | |
| AI Smart Planner | | | | |
| Smart Capture Inbox | | | | |
| Life Timeline | | | | |
| Sync và Backup | | | | |
| Regression | | | | |

Không tự đánh dấu ACCEPTED.

Báo cáo số lượng test thực tế, không cộng trùng số lượng giữa các suite.

Mỗi tính năng phải có bằng chứng:

- File code.
- Kịch bản test.
- Kết quả thực thi.
- Ảnh giao diện.
- Trạng thái triển khai.
- Các hạn chế còn lại.

---

# XVIII. CHỈ THỊ CUỐI CÙNG

Hãy thực hiện như một Senior Product Engineer chịu trách nhiệm cho chất lượng của toàn bộ sản phẩm.

Không chỉ nhận yêu cầu rồi lập tức viết code.

Phải hiểu sản phẩm, kiến trúc, người dùng và dữ liệu trước khi hành động.

Ưu tiên:

1. Bảo toàn dữ liệu.
2. Ổn định.
3. Trải nghiệm người dùng.
4. Tính nhất quán giao diện.
5. Chất lượng chức năng.
6. Khả năng mở rộng.
7. Hiệu năng.

Không chạy theo số lượng tính năng.

Không làm bản demo giả.

Không báo cáo PASS khi chưa có bằng chứng.

Không tự ý phát sinh chi phí.

Không tự ý xóa tính năng cũ.

Đối với công việc trong phạm vi đã duyệt, chủ động thực hiện; chỉ yêu cầu ND quyết định khi có thay đổi quan trọng về dữ liệu production, bảo mật, dịch vụ có phí hoặc phạm vi sản phẩm.

**Mục tiêu cuối cùng: Xây dựng Lịch Việt Pro trở thành một trợ lý quản lý cuộc sống cá nhân toàn diện, kết hợp lịch Việt, công việc, ghi chú, giấy tờ, thời gian và năng suất trong một ứng dụng duy nhất.**