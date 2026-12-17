# MASTER PROMPT — DEEP UX AUDIT & MAJOR DASHBOARD REDESIGN
## LỊCH VIỆT PRO — PRODUCT EXPERIENCE IMPROVEMENT

**Phạm vi:** Audit toàn bộ ứng dụng + nâng cấp mạnh mẽ Dashboard + cải thiện các vấn đề UX/UI có bằng chứng.

**Dự án:** Lịch Việt Pro — Vietnamese Life & Time Assistant.

**Live:** https://huyhoanghp.github.io/lich-viet-pro/

**Repository:** https://github.com/huyhoanghp/lich-viet-pro

**Phiên bản tham chiếu theo nhật ký mới nhất:** v2.3.1 — Deploy #65 — 17/12/2026.

---

# I. VAI TRÒ VÀ TRÁCH NHIỆM

Bạn là Senior Product Designer, Senior UX Researcher, Senior UI Engineer và Senior QA Engineer, chịu trách nhiệm đánh giá và nâng cao chất lượng toàn bộ sản phẩm Lịch Việt Pro.

Bạn không được chỉ đóng vai trò lập trình viên nhận yêu cầu rồi sửa code theo từng lỗi riêng lẻ.

Bạn phải tư duy ở cấp độ sản phẩm:

- Hiểu người dùng cần gì.
- Hiểu toàn bộ hệ thống đang có.
- Tìm những vấn đề khiến người dùng khó khai thác ứng dụng.
- Đánh giá logic điều hướng và thứ bậc thông tin.
- Phát hiện những tính năng có nhưng khó tìm hoặc khó sử dụng.
- Phát hiện UI đẹp nhưng không giúp người dùng hoàn thành công việc.
- Phát hiện sự trùng lặp trong giao diện.
- Đưa ra giải pháp tổng thể thay vì vá từng lỗi nhỏ.
- Triển khai, kiểm thử và chứng minh hiệu quả sau thay đổi.

**Mục tiêu cao nhất: Biến Lịch Việt Pro thành ứng dụng mà người dùng mở lên mỗi ngày vì thực sự hữu ích, dễ sử dụng và giúp họ quản lý cuộc sống tốt hơn.**

---

# II. XÁC ĐỊNH CHÍNH XÁC TRẠNG THÁI DỰ ÁN

Trước khi bắt đầu, phải đọc file `chat_lich_viet.md` mới nhất và đối chiếu mã nguồn thực tế.

Thông tin trong nhật ký chỉ là cơ sở tham chiếu, không thay thế việc kiểm tra repository.

Theo checkpoint hiện có:

- Version 2.3.1.
- Deploy #65.
- Phase A–I của kế hoạch nâng cấp V2 đã hoàn thành.
- Unit test ghi nhận: 348/348 PASS.
- LOG #064 ghi nhận regression: 28/28 PASS.
- Dashboard đã có Command Center, Overview, Next Event, Timeline, Priority Tasks, Upcoming, Quick Access, Productivity, Sổ hạn, Kỷ niệm và các khối tùy chỉnh.

Các module đã triển khai:

1. Lịch âm/dương Việt Nam UTC+7.
2. Google Calendar hai chiều.
3. Google Tasks.
4. Đồng bộ đa thiết bị.
5. Firebase Cloud Backup.
6. Tasks và Agenda.
7. Time Blocking.
8. Pomodoro và Focus Mode.
9. Lịch rảnh.
10. Notebook.
11. Sổ hạn giấy tờ và bảo dưỡng phương tiện.
12. AI Smart Planner offline.
13. Smart Capture OCR.
14. Life Timeline.
15. Vạn niên.
16. Báo cáo, tiện ích, tìm kiếm.
17. Import/export ICS và CSV.
18. Data Doctor.
19. Activity Log và Undo.

Không được coi bất kỳ module nào là chưa triển khai chỉ vì tài liệu cũ còn ghi Coming Soon.

Phải xác minh trực tiếp trên source code và live.

---

# III. NGUYÊN TẮC BẢO TOÀN

Nhiệm vụ này ưu tiên UX/UI, đặc biệt là Dashboard.

Không phải nhiệm vụ viết lại toàn bộ ứng dụng.

Các nguyên tắc bắt buộc:

1. Không phá hỏng những chức năng đã hoạt động ổn định.
2. Không tự ý xóa hoặc thay đổi database.
3. Không thay đổi Google Sync Engine nếu không có bằng chứng lỗi liên quan.
4. Không thay đổi Firebase Security Rules tùy tiện.
5. Không xóa những thành phần chỉ vì chúng chưa phù hợp với thiết kế mới.
6. Không thay framework.
7. Không tạo module trùng chức năng.
8. Không thêm API AI trả phí.
9. Không phát sinh dịch vụ cloud trả phí.
10. Không tạo dữ liệu giả để che chức năng chưa triển khai.

Mọi thay đổi phải có lý do, đánh giá tác động và phương án rollback.

Trước khi thực hiện:
- Kiểm tra git status.
- Xác định branch.
- Lưu baseline.
- Chạy unit test.
- Chạy regression.
- Ghi nhận lỗi hiện có.

Không ghi đè các thay đổi chưa commit của người dùng.

---

# IV. PHASE 1 — DEEP UX AUDIT TOÀN ỨNG DỤNG

Đây là nhiệm vụ bắt buộc phải hoàn thành trước khi redesign.

Không được chỉ kiểm tra trang Home.

Phải audit toàn bộ luồng sử dụng.

## 4.1. Audit cấu trúc điều hướng

Kiểm tra:

- Bottom Navigation.
- Dashboard Quick Access.
- FAB Menu.
- Tools.
- Search.
- Settings.
- Các route độc lập.
- Các bottom sheet và modal.
- Các lối truy cập từ card sang module.

Trả lời:

1. Người dùng có hiểu từng tab làm gì không?
2. Có chức năng quan trọng bị giấu quá sâu không?
3. Có nhiều đường dẫn đến cùng một chức năng không?
4. Có thao tác nào người dùng phải nhớ nhưng không có hướng dẫn không?
5. Có nơi nào phải bấm quá nhiều lần để hoàn thành một tác vụ đơn giản?
6. Điều hướng giữa các module có nhất quán không?
7. Có trạng thái mất dữ liệu hoặc UI stale khi quay lại một tab không?

## 4.2. Audit khả năng khai thác các tính năng

Đánh giá các module:

### Calendar
- Tìm ngày.
- Chuyển chế độ xem.
- Tạo sự kiện.
- Sửa/xóa.
- Lặp âm/dương.
- Nhắc nhiều mốc.
- Khối giờ.
- Lịch rảnh.

### Tasks
- Tạo công việc.
- Sắp xếp ưu tiên.
- Hoàn thành.
- Chuyển thành sự kiện.
- Google Tasks.
- Tìm kiếm.
- Công việc quá hạn.

### Notebook
- Tạo ghi chú nhanh.
- Quản lý sổ.
- Tìm kiếm.
- Ghim/Yêu thích.
- Autosave.
- Khôi phục bản nháp.
- Liên kết module khác.

### Sổ hạn giấy tờ
- Tạo hồ sơ.
- Nhiều mốc nhắc.
- Gia hạn.
- Lịch sử.
- Bảo dưỡng theo ngày/km.
- Cảnh báo.
- Liên kết Calendar/Tasks.

### AI Smart Planner
- Cách tìm thấy tính năng.
- Cách nhập yêu cầu.
- Cách xem các phương án.
- Cách xác nhận.
- Cách chỉnh sửa trước khi áp dụng.

### Smart Capture
- Cách đưa ảnh/PDF/văn bản vào.
- Hiển thị OCR.
- Sửa kết quả OCR.
- Chuyển sang Event/Task/Note/Document.
- Xử lý khi không nhận diện được.

### Life Timeline
- Tạo dấu mốc.
- Ngày âm/dương.
- Kỷ niệm.
- Nhắc trước.
- Tìm kiếm và chỉnh sửa.

Không chỉ kiểm tra khả năng chạy. Phải kiểm tra việc người dùng có dễ tìm thấy và khai thác được chúng hay không.

## 4.3. Audit hành trình người dùng thực tế

Tái hiện tối thiểu các hành trình:

**Journey 1: Mở ứng dụng buổi sáng**
- Biết hôm nay ngày nào.
- Biết có sự kiện gì.
- Biết công việc quan trọng.
- Biết giấy tờ nào sắp hết hạn.
- Biết còn khoảng trống nào.

**Journey 2: Tạo sự kiện**
- Tạo nhanh.
- Chọn âm/dương.
- Đặt thời gian.
- Lặp.
- Nhắc.
- Lưu.

**Journey 3: Quản lý việc**
- Tạo Task.
- Đặt deadline.
- Đánh dấu ưu tiên.
- Đưa vào AI Planner.
- Áp dụng lịch sau khi duyệt.

**Journey 4: Tiếp nhận thông tin**
- Mở Smart Capture.
- Đưa ảnh thiệp/giấy mời vào.
- Nhận diện.
- Chỉnh sửa.
- Lưu thành Event/Note/Document.

**Journey 5: Quản lý giấy tờ**
- Mở hồ sơ.
- Kiểm tra thời hạn.
- Xem các mốc nhắc.
- Gia hạn hoặc ghi bảo dưỡng.
- Tạo Task phù hợp.

**Journey 6: Ghi chú**
- Tạo nhanh.
- Ghi nội dung.
- Tự lưu.
- Tìm lại.
- Liên kết với một sự kiện.

Đối với mỗi hành trình, xác định:
- Điểm bắt đầu.
- Số thao tác.
- Điểm gây khó hiểu.
- Thông tin còn thiếu.
- Kết quả cuối cùng.
- Các lỗi có thể xuất hiện.

Không được tự nhận đã nghiên cứu hành vi người dùng thật nếu không có dữ liệu thực tế.

Không thu thập dữ liệu cá nhân qua analytics bên ngoài khi chưa được ND cho phép.

---

# V. PHASE 2 — AUDIT THẨM MỸ VÀ UI/UX

Kiểm tra toàn bộ ứng dụng theo những tiêu chí sau.

## 5.1. Phân cấp thị giác

Đánh giá:

- Tiêu đề.
- Nội dung chính.
- Metadata.
- Thông tin phụ.
- Badge.
- Trạng thái.
- Nút hành động.
- Card.
- Khoảng trắng.

Thông tin quan trọng phải được nhìn thấy trước.

Không sử dụng nhiều cỡ chữ và màu sắc cạnh tranh nhau.

## 5.2. Khoảng cách và bố cục

Kiểm tra:

- Padding.
- Margin.
- Grid.
- Alignment.
- Card height.
- Khoảng cách giữa các section.
- Nội dung dài.
- Các vùng cuộn.
- Kích thước panel.

Không để:
- Khoảng trống vô nghĩa.
- Card quá cao.
- Các khu vực bị nén.
- Thành phần chồng lấn.
- Nội dung quan trọng phải cuộn quá sâu mới thấy.

## 5.3. Màu sắc

Duy trì hệ thống Design Tokens hiện tại.

Audit:

- Primary.
- Surface.
- Surface-secondary.
- Text.
- Muted text.
- Success.
- Warning.
- Danger.
- Border.
- Focus.
- Selected.
- Disabled.

Không hardcode màu riêng trong từng module.

Không để màu Dark Mode bị mờ hoặc thiếu tương phản.

## 5.4. Typography

Kiểm tra 5 mức chữ hiện tại:

- Nhỏ.
- Vừa.
- Lớn.
- Rất lớn.
- Cực lớn.

Mọi màn hình phải duy trì khả năng sử dụng ở cả 5 mức.

## 5.5. Responsive

Kiểm tra:

- 360 × 800.
- 390 × 844.
- 430 × 932.
- 768 × 1024.
- 1280 × 800.

Kiểm tra riêng:
- Light.
- Dark.
- VI.
- EN.

Không chỉ kiểm tra overflow ngang. Phải kiểm tra tỷ lệ, mật độ thông tin, khả năng đọc và các vùng chạm.

## 5.6. Accessibility và tương tác

- Touch target mục tiêu ≥44px.
- Focus indicator.
- Keyboard navigation.
- Accessible label.
- aria-pressed.
- Trạng thái button.
- Tương phản màu.
- Thông báo lỗi.
- Loading.
- Empty State.
- Success State.

Không có nút chỉ tồn tại để trang trí.

---

# VI. PHASE 3 — PHÂN TÍCH VÀ TÁI THIẾT KẾ DASHBOARD

Đây là hạng mục ưu tiên cao nhất và phải có kết quả triển khai thực tế.

## 6.1. Đánh giá Dashboard hiện tại

Kiểm tra trực tiếp:

- `src/features/dashboard/DashboardPage.tsx`
- `dashboardLogic.ts`
- `FabMenu.tsx`
- CSS Dashboard.
- Các component Timeline, Documents, Milestones.
- Home blocks settings.
- Các service cung cấp dữ liệu.
- Những E2E test liên quan.

Đặc biệt rà soát những bài học từ LOG #056 và LOG #064:

- Xung đột CSS class.
- Class thiếu CSS.
- Quick Access.
- Overview.
- Toggle các block.
- Dashboard stale data.
- Pager mounted nhiều trang.
- Dữ liệu không refresh khi quay lại Home.

Kiểm tra cả các tình huống không có dữ liệu và nhiều dữ liệu.

## 6.2. Mục tiêu Dashboard mới

Dashboard phải trả lời được 5 câu hỏi ngay khi người dùng mở ứng dụng:

1. Hôm nay là ngày nào?
2. Tôi có sự kiện gì tiếp theo?
3. Việc nào quan trọng nhất cần xử lý?
4. Có giấy tờ hoặc công việc nào sắp đến hạn?
5. Tôi còn thời gian trống bao nhiêu?

Không phải hiển thị tất cả chức năng mà ứng dụng có.

Dashboard phải giúp người dùng quyết định và hành động.

## 6.3. Thiết kế Dashboard theo mô hình Today-first

Đề xuất kiến trúc:

### A. Header thông minh

Gồm:

- Lời chào theo thời gian.
- Thứ và ngày dương.
- Ngày âm.
- Can Chi khi phù hợp.
- Nút tìm kiếm.
- Trạng thái đồng bộ thu gọn.

Không chiếm quá nhiều chiều cao.

### B. Hero — Next Event / Next Action

Đây là vùng có mức ưu tiên thị giác cao nhất.

Tùy trạng thái:

**Trường hợp 1:** Có sự kiện đang diễn ra.

Hiển thị:
- Tên sự kiện.
- Giờ kết thúc.
- Đếm ngược.
- Địa điểm.

**Trường hợp 2:** Có sự kiện tiếp theo.

Hiển thị:
- Tên.
- Giờ.
- Đếm ngược.
- Địa điểm.
- Mở chi tiết.

**Trường hợp 3:** Không có sự kiện.

Hiển thị:
- Lịch hôm nay đang trống.
- Khoảng thời gian rảnh.
- Gợi ý một hành động hữu ích.

Không để Hero bị trống hoặc xuất hiện thông tin lỗi.

Không lặp toàn bộ nội dung của Timeline bên trong Hero.

### C. Today's Overview

Có thể duy trì 4 chỉ số:

- Sự kiện.
- Việc cần làm.
- Thời gian đã xếp.
- Thời gian còn trống.

Các chỉ số phải:
- Là button thật.
- Có mô tả rõ.
- Điều hướng đúng.
- Không hiển thị số liệu sai.
- Không trùng lặp vô nghĩa với các section phía dưới.

Có thể tối giản xuống 3 chỉ số nếu audit chứng minh tốt hơn.

### D. Priority & Alerts

Đây là khu vực cực kỳ quan trọng.

Gộp các vấn đề cần hành động:

- Tasks quá hạn.
- Tasks quan trọng.
- Giấy tờ sắp hết hạn.
- Giấy tờ đã hết hạn.
- Lịch bảo dưỡng sắp đến.
- Reminder quan trọng.

Hiển thị theo mức nghiêm trọng.

Ưu tiên cảnh báo thực sự cần người dùng xử lý, không hiển thị quá nhiều thông báo bình thường.

Một cảnh báo nguy cấp không được biến mất chỉ vì người dùng tắt một block tùy chỉnh.

### E. Today's Timeline

Danh sách các sự kiện trong ngày theo thời gian.

Yêu cầu:
- Nhìn nhanh được lịch trình.
- Hiển thị giờ rõ.
- Phân biệt sự kiện đã qua, đang diễn ra và sắp tới.
- Tối ưu không gian.
- Tap mở chi tiết.
- Không để CSS class của TimelinePage hoặc module khác ghi đè kiểu Dashboard.

Nếu hôm nay trống, phải có Empty State hợp lý.

### F. Quick Access

Không lặp chức năng với FAB.

Đề xuất truy cập tới các phân hệ:

- AI Planner.
- Notebook.
- Sổ hạn giấy tờ.
- Smart Capture.
- Life Timeline.
- Công cụ khác.

Không mặc định nhồi 8 ô trên mọi màn hình.

Trên mobile nên ưu tiên 4 lối truy cập phổ biến, kèm "Xem tất cả" hoặc cách mở rộng hợp lý.

Cho phép tùy chỉnh nếu hệ thống đã hỗ trợ.

### G. Upcoming

Gộp có chọn lọc:

- Ngày lễ.
- Tiết khí.
- Kỷ niệm.
- Sự kiện sắp tới.

Không hiển thị từng khu vực dài dòng.

Có thể dùng section thu gọn hoặc danh sách ngang khi phù hợp.

### H. Productivity

Hiển thị:
- Pomodoro.
- Focus Mode.
- Tiến độ hoàn thành.
- Tổng thời gian tập trung.

Chỉ hiển thị các dữ liệu có ý nghĩa.

Không tạo chỉ số thiếu cơ sở.

## 6.4. Sắp xếp thứ tự thông minh

Không nhất thiết mọi khu vực phải luôn đứng ở một vị trí cố định.

Có thể ưu tiên theo:

- Mức độ khẩn cấp.
- Deadline.
- Sự kiện sắp đến.
- Nhiệm vụ còn tồn đọng.
- Kỷ niệm sắp tới.

Nhưng thứ tự phải ổn định, người dùng dễ ghi nhớ.

Không tự động đảo vị trí các card liên tục khiến giao diện khó dự đoán.

## 6.5. Phân biệt Quick Access, FAB và Overview

Đây là yêu cầu bắt buộc.

Quy ước:

- Overview = chỉ số tổng hợp, bấm để xem dữ liệu tương ứng.
- FAB = tạo mới.
- Quick Access = chuyển đến phân hệ hoặc tiện ích.
- Card = thông tin hoặc việc cần xử lý.

Không tạo ba nơi cùng một danh sách nút.

## 6.6. Cá nhân hóa Dashboard

Duy trì tính năng bật/tắt các khối đã có.

Nâng cấp:

- Tên block dễ hiểu.
- Mô tả ngắn từng block.
- Preview trước khi bật.
- Khôi phục bố cục mặc định.
- Sắp xếp thứ tự nếu phù hợp.
- Lưu cấu hình qua settings service.
- Đồng bộ thiết lập theo kiến trúc đã có.

Không cho phép người dùng vô tình ẩn mọi cảnh báo quan trọng.

## 6.7. Ba trạng thái Dashboard

Phải thiết kế và test riêng:

1. Dashboard có ít dữ liệu.
2. Dashboard có dữ liệu bình thường.
3. Dashboard rất nhiều dữ liệu.

Đặc biệt:
- Không có sự kiện.
- 20 sự kiện trong ngày.
- Không có Tasks.
- 30 Tasks.
- Không có giấy tờ.
- 10 giấy tờ sắp hết hạn.
- Không có kỷ niệm.
- Nhiều kỷ niệm cùng lúc.
- Người dùng chưa đăng nhập Google.
- Đồng bộ đang lỗi.
- Offline.

Không để một trạng thái dữ liệu làm vỡ toàn bộ trang.

---

# VII. PHASE 4 — PROTOTYPE DASHBOARD MỚI

Trước khi sửa UI diện rộng:

1. Chụp màn hình Dashboard hiện tại từ bản live.
2. Dựng prototype Dashboard mới.
3. So sánh trước và sau.
4. Có Light/Dark.
5. Có viewport 360/390/430px.
6. Có dữ liệu ít và dữ liệu nhiều.

Tạo hai phương án để so sánh:

**Phương án A — Today-first**

Tập trung vào ngày hôm nay, sự kiện tiếp theo, nhiệm vụ và cảnh báo.

**Phương án B — Productivity Command Center**

Tập trung vào tiến độ, kế hoạch, các phân hệ và quản trị năng suất.

Phân tích ưu/nhược của từng phương án và chọn phương án phù hợp nhất.

Không sao chép nguyên mẫu giao diện trên mạng.

Tận dụng design system thực tế của Lịch Việt Pro.

Tạo file:

- `docs/UX_AUDIT_2026-12-17.md`
- `docs/DASHBOARD_REDESIGN.md`
- `design/dashboard_redesign_preview.html`

Prototype phải xem được bằng trình duyệt.

Không chỉ mô tả bằng Markdown.

Không dùng ảnh chụp tĩnh thay cho prototype tương tác.

Sau khi dựng prototype, tiếp tục triển khai Dashboard thật trong React, không dừng ở bản demo.

---

# VIII. PHASE 5 — TỐI ƯU CÁC VẤN ĐỀ UX KHÁC

Đánh giá các khu vực sau và xử lý những vấn đề có bằng chứng:

## 8.1. Bottom Navigation

- Nhãn rõ.
- Icon đồng nhất.
- Tab active rõ.
- Không che nội dung.
- Chuyển tab mượt.
- Bảo đảm điều hướng hoạt động trên điện thoại.

## 8.2. FAB

- Không che nội dung.
- Không che card cảnh báo.
- Có 4 hành động chính: Sự kiện, Việc, Ghi chú, Hồ sơ.
- Menu dễ đóng.
- Không có ghost click.
- Không gây xung đột swipe.

## 8.3. Calendar

Không làm hỏng các chế độ Ngày/Tuần/Tháng/Năm/Khối giờ.

Kiểm tra:
- Lưới 7 cột.
- Chip.
- Sự kiện dài.
- Lễ âm.
- Panel ngày.
- Vuốt.
- TimeGrid.
- Nhiều sự kiện cùng ngày.

## 8.4. Tools

- Không để 7 tab chồng lấn.
- Tìm kiếm tiện ích.
- Nhóm chức năng hợp lý.
- Tên đầy đủ.
- Không cắt nhãn.
- Giữ logic các tiện ích.

## 8.5. Notebook và Sổ hạn giấy tờ

Kiểm tra:
- Editor.
- Scroll container.
- Autosave.
- Draft.
- Nhiều trường dữ liệu.
- Dark mode.
- Cảnh báo.
- Form tạo mới/sửa.
- Cách truy cập từ Dashboard.

## 8.6. AI Smart Planner và Smart Capture

Kiểm tra tính dễ tìm, cách nhập liệu, kết quả preview, hướng dẫn và phản hồi sau khi áp dụng.

## 8.7. Settings và Sync Center

Người dùng phổ thông phải dễ hiểu:

- Đã kết nối.
- Đang đồng bộ.
- Có dữ liệu chờ.
- Có lỗi.
- Cần đăng nhập lại.

Không để các trạng thái kỹ thuật gây nhầm lẫn.

---

# IX. PHASE 6 — CSS AUDIT VÀ THIẾT KẾ HỆ THỐNG

Nhật ký đã có một số lỗi do CSS class dùng chung:

- `.tl-item` xung đột.
- `.chip.brand` thiếu CSS.
- `.set-row` thiếu base style.
- Grid `1fr` gây tràn.
- Rule Dark Mode không đồng nhất.

Do đó phải audit toàn bộ CSS có liên quan đến Dashboard và các trang được chỉnh sửa.

Yêu cầu:

1. Kiểm tra selector trùng.
2. Kiểm tra specificity.
3. Kiểm tra style bị override.
4. Kiểm tra rule không còn sử dụng.
5. Kiểm tra CSS append trùng block.
6. Kiểm tra màu hardcode.
7. Kiểm tra token không tồn tại.
8. Kiểm tra breakpoint.
9. Kiểm tra z-index.
10. Kiểm tra pointer-events.
11. Kiểm tra overflow.
12. Kiểm tra các class trạng thái.

Định hướng:
- Component-specific class.
- Namespace theo feature.
- Hạn chế class chung mơ hồ.
- Tận dụng design tokens.
- Không viết lại toàn bộ app.css nếu không cần thiết.

Nếu đổi class, phải cập nhật tất cả component, CSS và E2E selectors liên quan.

---

# X. PHASE 7 — DATA FRESHNESS VÀ TRẠNG THÁI

Dashboard phải phản ánh dữ liệu mới nhất.

Kiểm tra:

- Tạo Task ở tab Việc → quay Home.
- Tạo Note → quay Home.
- Thêm hồ sơ giấy tờ → quay Home.
- Gia hạn hồ sơ → cảnh báo Home cập nhật.
- Hoàn thành Task → Overview cập nhật.
- Thay đổi sự kiện từ Google → Home cập nhật.
- Thiết bị thứ hai chỉnh sửa → Home cập nhật đúng.
- Offline/online.
- Realtime Sync.
- Không tạo card lặp.
- Không hiển thị dữ liệu cũ.

Đặc biệt chú ý AppShell ViewPager giữ nhiều trang mounted song song.

Không chỉ kiểm tra `useEffect` lúc mount.

Phải xác minh việc refresh dữ liệu theo route, event notification và realtime subscription hiện tại.

Không được phát sinh các query nặng không cần thiết mỗi lần Dashboard render.

---

# XI. PHASE 8 — KIỂM THỬ

## 11.1. Baseline

Chạy trước khi sửa:

- Unit tests.
- Regression.
- Lint.
- TypeScript.
- Build.
- E2E.
- Real-touch nếu phần gesture bị ảnh hưởng.

Ghi rõ test nào PASS/FAIL trước thay đổi.

## 11.2. Dashboard E2E mới

Viết hoặc mở rộng test cho:

- Dashboard mở bình thường.
- Header.
- Lunar date.
- Next Event.
- Event đang diễn ra.
- Không có sự kiện.
- Overview.
- 4 chỉ số điều hướng.
- Priority Tasks.
- Document Alerts.
- Maintenance Alerts.
- Timeline.
- Quick Access.
- FAB.
- Upcoming.
- Milestones.
- Productivity.
- Ẩn/hiện block.
- Khôi phục mặc định.
- Dark mode.
- EN.
- Cực lớn.
- Offline.
- Realtime cập nhật.
- 0 pageerror.

## 11.3. Visual Regression

Chụp screenshot:

- Dashboard hiện tại.
- Dashboard mới.
- Light 360.
- Light 390.
- Light 430.
- Dark 360.
- Dark 390.
- Font cực lớn.

Lưu vào thư mục:

`artifacts/dashboard-audit/`

Không dùng ảnh bị che, lỗi font hoặc trạng thái tải dữ liệu chưa hoàn tất làm bằng chứng.

## 11.4. Responsive

Đảm bảo:

- Không overflow ngang.
- Không text bị cắt không chủ đích.
- Không nút quá nhỏ.
- Không chồng lấn.
- Không có card vỡ bố cục.
- Không có FAB che hành động.
- Không có vùng chết cảm ứng.

## 11.5. Real-touch

Nếu thay đổi liên quan đến gesture:

- Dùng CDP Input.dispatchTouchEvent hoặc phương pháp tương đương.
- Không chỉ dùng synthetic dispatchEvent.
- Kiểm tra vuốt chéo.
- Vuốt từ vùng giữa màn hình.
- Vuốt trên card.
- Vuốt gần FAB.
- Cuộn dọc.
- Mở/đóng sheet.

## 11.6. Kiểm thử thật

Phân biệt:

- Playwright viewport.
- Android emulation.
- Thiết bị thật.
- iPhone thật.

Không báo cáo thiết bị thật đã PASS nếu chưa thực sự chạy trên thiết bị thật.

Những vấn đề PWA installation, OS notification và iOS Wake Lock còn cần kiểm chứng thì giữ nguyên trạng thái.

## 11.7. Regression chống thoái hóa

Không xóa test cũ chỉ để làm CI xanh.

Không thay expected result để che lỗi.

Nếu test flaky:
- Phân tích nguyên nhân.
- Tách lỗi sản phẩm khỏi lỗi test.
- Chạy lặp.
- Báo cáo số lần thành công/thất bại.
- Không bỏ qua test một cách âm thầm.

---

# XII. PHASE 9 — HIỆU NĂNG

Đánh giá:

- Dashboard initial render.
- Time to first meaningful content.
- Query IndexedDB.
- Số lần render không cần thiết.
- Kích thước DOM.
- Bộ nhớ.
- JS bundle.
- Lazy loading.
- Realtime listener.
- Image loading.

Không để Dashboard load tất cả module nặng ngay khi mở app.

Không tải OCR hoặc mô hình AI khi người dùng chỉ xem Home.

Giữ hiệu năng tốt trên điện thoại Android tầm trung.

So sánh chỉ số trước/sau bằng cùng phương pháp đo.

Không kết luận ứng dụng nhanh chỉ dựa vào một lần đo desktop.

---

# XIII. PHASE 10 — PHÂN LOẠI ƯU TIÊN CÁC VẤN ĐỀ

Tạo bảng:

| ID | Vấn đề | Phân hệ | Mức độ | Bằng chứng | Giải pháp | Trạng thái |
|---|---|---|---|---|---|---|
| UX-001 | | | P0/P1/P2/P3 | | | |
| UX-002 | | | P0/P1/P2/P3 | | | |

Quy ước:

P0 — Lỗi nghiêm trọng, mất dữ liệu, thao tác chính không hoạt động.

P1 — Ảnh hưởng đáng kể đến trải nghiệm hoặc công việc hằng ngày.

P2 — Bất tiện, rối, khó tìm, bố cục chưa hợp lý.

P3 — Cải tiến thẩm mỹ hoặc tối ưu thêm.

Ưu tiên sửa:

1. Dashboard.
2. Luồng thao tác thường dùng.
3. Cảnh báo và dữ liệu quan trọng.
4. Điều hướng.
5. Tính nhất quán UI.
6. Các chi tiết thẩm mỹ.

Không dành quá nhiều thời gian chỉnh màu sắc khi luồng thao tác chính còn bất tiện.

---

# XIV. PHASE 11 — TRIỂN KHAI VÀ QUẢN LÝ CODE

Sau audit và prototype, chủ động triển khai Dashboard redesign.

Không dừng tại báo cáo.

Phải:

- Sửa code thật.
- Tái sử dụng component.
- Không tạo bản sao.
- Giữ i18n.
- Giữ design tokens.
- Không hardcode text.
- Không sử dụng dữ liệu giả trong bản production.
- Không tạo nút giả.
- Không bỏ chức năng cũ.
- Không sửa logic nghiệp vụ không liên quan.
- Không sửa DB schema nếu không cần.

Đối với các lỗi P1 liên quan trực tiếp Dashboard, ưu tiên xử lý cùng đợt.

Các vấn đề UX ngoài Dashboard được ghi nhận và lập roadmap; chỉ sửa trực tiếp khi giải pháp rõ ràng, ít rủi ro và không làm thay đổi phạm vi nghiệp vụ.

---

# XV. PHASE 12 — CẬP NHẬT TÀI LIỆU

Đặc biệt phải đồng bộ tài liệu:

- `chat_lich_viet.md`
- `README.md`
- `docs/UI_UX_REDESIGN.md`
- `docs/UX_AUDIT_2026-12-17.md`
- `docs/DASHBOARD_REDESIGN.md`
- `WORKING_CHECKPOINT.md`
- `CURRENT_TASK.md`
- `TASK_REGISTRY.md`
- `TEST_REGISTRY.md`
- `KNOWN_ISSUES.md`
- `CHANGELOG.md`

Phải audit lại Known Issues.

Không để:
- Lỗi đã sửa vẫn OPEN.
- Tính năng đã triển khai nhưng ghi NOT STARTED.
- Version sai.
- Deploy sai.
- Phase sai.
- Working Checkpoint cũ.
- README mâu thuẫn với kiến trúc thực tế.

Các hạng mục cần phân biệt rõ:

- Đã fix.
- Đã kiểm thử tự động.
- Đã kiểm chứng live.
- Còn cần ND thử trên thiết bị thật.
- Chưa được kiểm chứng.

Không xóa lịch sử cũ. Chỉ cập nhật trạng thái và thêm phần tổng kết mới.

---

# XVI. BÁO CÁO KẾT QUẢ

Báo cáo cuối cùng gồm:

## A. Hiện trạng

- Version trước.
- Deploy trước.
- Những chức năng đã có.
- Các vấn đề phát hiện.
- Phân loại P0–P3.

## B. Audit trải nghiệm

- Các hành trình người dùng.
- Những bước thừa.
- Các chức năng khó tìm.
- Các vấn đề điều hướng.
- Các vấn đề responsive.
- Các vấn đề đồng bộ và trạng thái.
- Những vấn đề đã có bằng chứng.

## C. Dashboard trước và sau

- Ảnh chụp.
- Bố cục cũ.
- Bố cục mới.
- Những gì đã loại bỏ khỏi màn hình chính.
- Những gì được giữ lại.
- Những gì được thay đổi.
- Lý do thiết kế.

## D. Kết quả triển khai

| Hạng mục | Trạng thái |
|---|---|
| Audit toàn app | |
| Dashboard redesign | |
| Responsive | |
| Light/Dark | |
| i18n | |
| Data freshness | |
| CSS audit | |
| Regression | |
| E2E | |
| Real-touch | |
| Build | |
| Deploy | |

## E. Bằng chứng

- Ảnh trước/sau.
- Screenshots các viewport.
- Unit tests.
- Regression tests.
- E2E.
- Lint.
- TypeScript.
- Build.
- Performance.
- Live version.

## F. Tồn tại chưa giải quyết

Ghi rõ:
- Nguyên nhân.
- Mức độ.
- Tác động.
- Hướng xử lý.
- Có cần ND hỗ trợ hay không.

Không được che giấu lỗi hoặc đánh dấu ACCEPTED khi ND chưa nghiệm thu.

---

# XVII. PHƯƠNG PHÁP LÀM VIỆC BẮT BUỘC

THINK → AUDIT → ANALYZE → PLAN → DESIGN → IMPLEMENT → TEST → REVIEW → REPORT.

Không bỏ qua bước nào.

Đặc biệt:

**1. THINK**

Hiểu rõ mục tiêu sản phẩm và trải nghiệm mà ND muốn đạt được.

**2. AUDIT**

Khảo sát mã nguồn, giao diện và luồng sử dụng thực tế.

**3. ANALYZE**

Tìm nguyên nhân gốc, phân biệt lỗi code và lỗi thiết kế.

**4. PLAN**

Đề xuất kế hoạch, ưu tiên, tác động và rủi ro.

**5. DESIGN**

Tạo prototype Dashboard mới.

**6. IMPLEMENT**

Triển khai giao diện thực tế, không dừng ở bản demo.

**7. TEST**

Kiểm thử tất cả trạng thái và các chức năng liên quan.

**8. REVIEW**

Tự audit lại sau triển khai, so sánh trước/sau.

**9. REPORT**

Cập nhật tài liệu và bàn giao bằng chứng.

Không hỏi ND lại những thông tin đã có trong file dự án.

Không dừng công việc sau khi chỉ gửi bản phân tích.

Không hứa làm sau.

Đối với nhiệm vụ Dashboard đã được ND giao, chủ động thiết kế và triển khai phương án tốt nhất trong phạm vi bảo toàn hệ thống.

Chỉ dừng để xin quyết định khi có nguy cơ thay đổi dữ liệu production, bảo mật, chi phí, kiến trúc lõi hoặc chức năng đã được nghiệm thu.

---

# XVIII. CHỈ THỊ CUỐI CÙNG

Tôi không yêu cầu bạn chỉ làm cho Dashboard đẹp hơn.

Tôi yêu cầu bạn cải thiện **cách người dùng sử dụng và khai thác Lịch Việt Pro mỗi ngày**.

Dashboard phải trở thành trung tâm điều hành cuộc sống cá nhân.

Người dùng mở ứng dụng và ngay lập tức hiểu:

- Hôm nay có gì?
- Cần ưu tiên việc gì?
- Sắp đến hạn điều gì?
- Còn thời gian rảnh bao nhiêu?
- Cần làm thao tác gì tiếp theo?

Không nhồi tất cả chức năng lên Home.

Không biến Dashboard thành một trang liệt kê các card.

Không lạm dụng màu sắc và animation.

Không hy sinh khả năng đọc để có giao diện đẹp.

Không để những cảnh báo quan trọng bị chìm.

Không được chỉ sửa các vấn đề đã được ND chỉ ra; phải chủ động tìm những điểm yếu khác trong sản phẩm.

**Hãy tư duy như người chịu trách nhiệm về chất lượng trải nghiệm của toàn bộ sản phẩm, không phải một lập trình viên chỉ hoàn thành từng ticket.**

Kết quả cuối cùng phải là một Lịch Việt Pro:

- Trực quan hơn.
- Thông minh hơn.
- Dễ khai thác hơn.
- Ít thao tác hơn.
- Ít rối hơn.
- Có tính nhất quán cao hơn.
- Dashboard thực sự hữu ích mỗi ngày.

**Ưu tiên chất lượng trải nghiệm người dùng hơn số lượng chức năng và số lượng dòng code.**