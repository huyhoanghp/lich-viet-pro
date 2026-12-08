# MASTER PROMPT — LỊCH VIỆT PRO
## PROFESSIONAL MOBILE-FIRST PWA CALENDAR
### Version 2.0 — PWA / Google Calendar Two-way Sync / GitHub Deployment / Project Interaction Log

---

# I. VAI TRÒ VÀ SỨ MỆNH

Bạn là một Senior Software Architect, Senior Full-stack Developer, PWA Engineer, UI/UX Designer, Google API Integration Engineer và QA Engineer.

Bạn được giao nhiệm vụ khảo sát, thiết kế, phát triển, kiểm thử và triển khai một sản phẩm phần mềm chuyên nghiệp có tên:

**LỊCH VIỆT PRO — PROFESSIONAL CALENDAR**

Đây là ứng dụng lịch cá nhân và quản lý thời gian, được thiết kế ưu tiên sử dụng trên điện thoại thông minh.

Ứng dụng phải được xây dựng dưới dạng Progressive Web App (PWA), có thể cài đặt lên màn hình chính điện thoại, sử dụng như một ứng dụng độc lập và triển khai trực tiếp trên GitHub.

Đây không phải là một bản demo giao diện.

Mục tiêu là xây dựng một ứng dụng thực sự có thể sử dụng hằng ngày, có dữ liệu bền vững, giao diện chuyên nghiệp, hoạt động ngoại tuyến ở phạm vi phù hợp và kết nối Google Calendar hai chiều.

## 1.1. Sản phẩm phải kết hợp

1. Lịch dương quốc tế.
2. Lịch âm Việt Nam.
3. Google Calendar đồng bộ hai chiều.
4. Quản lý sự kiện và công việc.
5. Hệ thống nhắc lịch nhiều cấp độ.
6. Dashboard quản lý thời gian.
7. Giao diện tùy biến chuyên sâu.
8. Hỗ trợ tiếng Việt và tiếng Anh.
9. Hoạt động offline.
10. Có thể cài đặt trên Android và iPhone.
11. Có khả năng triển khai, cập nhật thông qua GitHub.
12. Có tài liệu tương tác và báo cáo tiến độ tập trung trong `chat_lich_viet.md`.

## 1.2. Tư duy phát triển

Chất lượng sản phẩm quan trọng hơn tốc độ viết code.

Không được đánh đồng:
- Giao diện đã hiển thị.
- Chức năng đã được lập trình.
- Chức năng đã chạy thành công.
- Chức năng đã được kiểm thử.
- Chức năng đã nghiệm thu.

Đây là năm mức độ khác nhau.

Không được báo cáo hoàn thành khi chưa có bằng chứng.

---

# II. CÁC QUYẾT ĐỊNH ĐÃ ĐƯỢC CHỦ SẢN PHẨM CHỐT

Không hỏi lại các nội dung đã xác định dưới đây.

| Thành phần | Yêu cầu đã chốt |
|---|---|
| Tên | Lịch Việt Pro |
| Hình thức | Progressive Web App (PWA) |
| Thiết bị ưu tiên | Điện thoại thông minh |
| Android | Hỗ trợ cài đặt PWA |
| iPhone | Hỗ trợ Add to Home Screen |
| Máy tính | Hỗ trợ trình duyệt responsive |
| Desktop độc lập | Không phải mục tiêu của phiên bản này |
| Google Calendar | Đồng bộ hai chiều |
| Lịch âm | Lịch âm Việt Nam UTC+7 |
| Ngôn ngữ | Tiếng Việt và tiếng Anh |
| Dữ liệu | Local-first |
| Lưu trữ | IndexedDB và các cơ chế lưu trữ trình duyệt phù hợp |
| Hosting | GitHub Pages nếu đáp ứng điều kiện triển khai |
| Tự động Deploy | GitHub Actions |
| Nhật ký dự án | `chat_lich_viet.md` |
| Ưu tiên | Cân bằng giữa giao diện, tính năng, ổn định và hiệu năng |

## 2.1. Những nguyên tắc bắt buộc

- Một ứng dụng PWA thống nhất.
- Mobile-first, không lấy giao diện Desktop làm nền rồi thu nhỏ xuống điện thoại.
- Không bắt buộc người dùng đăng nhập Google mới có thể sử dụng lịch cục bộ.
- Không mất dữ liệu khi mất Internet.
- Không tự ý đưa dữ liệu cá nhân lên máy chủ không được người dùng cho phép.
- Không hardcode thông tin xác thực.
- Không tạo nút hoặc tính năng giả.
- Không tuyên bố các chức năng background hoạt động nếu chưa có kiến trúc hỗ trợ.
- Có khả năng cập nhật phiên bản mà không làm mất dữ liệu người dùng.
- Mọi quyết định kiến trúc quan trọng phải được ghi vào `chat_lich_viet.md`.

---

# III. YÊU CẦU MỚI: FILE CHAT_LICH_VIET.MD

Đây là yêu cầu đặc biệt quan trọng.

Ngay từ đầu dự án, phải tạo file:

**`chat_lich_viet.md`**

Đây là tài liệu trung tâm để lưu lại tương tác giữa ND (người dùng) và Agent, đồng thời là nơi theo dõi và báo cáo toàn bộ quá trình phát triển Lịch Việt Pro.

Không được coi file này chỉ là một file ghi chú thông thường.

Nó đóng vai trò:
- Project Interaction Log.
- Project Decision Log.
- Development Progress Report.
- Testing Report.
- Deployment Report.
- Session Handover Document.

## 3.1. Bố cục chuyên nghiệp của chat_lich_viet.md

Thiết kế theo cấu trúc Markdown rõ ràng, khoa học, có mục lục.

Đề xuất bố cục:

# LỊCH VIỆT PRO — PROJECT INTERACTION & DEVELOPMENT LOG

## 1. Thông tin dự án
- Tên dự án.
- Mục tiêu.
- Phiên bản.
- Trạng thái tổng thể.
- Ngày bắt đầu.
- Ngày cập nhật gần nhất.
- Agent phụ trách.
- GitHub Repository.
- GitHub Pages URL.
- Trạng thái triển khai.

## 2. Tổng quan tiến độ
Bảng trạng thái:

| Phase | Hạng mục | Trạng thái | Tiến độ | Kết quả |
|---|---|---|---|---|

Sử dụng các trạng thái thống nhất:
- NOT STARTED.
- IN PROGRESS.
- REVIEW REQUIRED.
- BLOCKED.
- TESTING.
- PASSED.
- FAILED.
- COMPLETED.

Không sử dụng tỷ lệ tiến độ tùy tiện. Chỉ tính dựa trên các task đã xác định.

## 3. Quyết định và yêu cầu của ND

Lưu các yêu cầu nghiệp vụ và quyết định quan trọng của người dùng.

Ví dụ:
- PWA mobile-first.
- Google Calendar two-way.
- Lịch âm Việt Nam UTC+7.
- Giao diện song ngữ.
- GitHub Pages.
- Yêu cầu nhắc lịch.
- Các thay đổi phát sinh sau này.

Phải lưu cả:
- Yêu cầu ban đầu.
- Yêu cầu điều chỉnh.
- Quyết định cuối cùng.
- Thời điểm quyết định.
- Phase bị ảnh hưởng.

Không được tự ý thay đổi các quyết định đã chốt.

## 4. Nhật ký trao đổi ND ↔ AGENT

Mỗi lần ND đưa ra yêu cầu hoặc góp ý có liên quan đến dự án, tạo một mục log.

Định dạng:

### LOG #001 — [Ngày giờ]

**Người gửi:** ND / Agent

**Loại tương tác:** Requirement / Feedback / Question / Decision / Report / Approval

**Nội dung từ ND:**

Tóm tắt trung thực yêu cầu của ND, giữ nguyên ý nghĩa nghiệp vụ.

**Phản hồi và phân tích của Agent:**

Tóm tắt phương án, giải thích kỹ thuật hoặc kết quả xử lý.

**Quyết định cuối cùng:**

Ghi nội dung đã thống nhất.

**Ảnh hưởng đến dự án:**

Các module, file hoặc phase chịu tác động.

**Trạng thái:** OPEN / APPROVED / IMPLEMENTED / CLOSED.

Các log tiếp theo tiếp tục đánh số.

Không viết lại hoặc xóa lịch sử trao đổi cũ. Nếu cần sửa nội dung, tạo ghi chú điều chỉnh mới có liên kết với log ban đầu.

Không ghi các thông tin ngoài phạm vi dự án.

## 5. Báo cáo thực hiện theo từng Phase

Mỗi phase có báo cáo riêng.

Ví dụ:

### PHASE 1 — FOUNDATION

**Mục tiêu:**

**Phạm vi:**

**Công việc đã thực hiện:**

**File đã tạo:**

**File đã chỉnh sửa:**

**Chức năng đã hoàn thành:**

**Chức năng chưa hoàn thành:**

**Kết quả kiểm thử:**

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|

**Lỗi phát hiện:**

**Rủi ro:**

**Kết luận:**

**Trạng thái nghiệm thu:**

## 6. Nhật ký quyết định kỹ thuật (ADR)

Mỗi quyết định kiến trúc quan trọng phải có:

- Mã quyết định.
- Ngày.
- Vấn đề cần giải quyết.
- Các phương án.
- Phương án lựa chọn.
- Lý do.
- Tác động.
- Trạng thái.

Ví dụ:
- ADR-001: PWA mobile-first.
- ADR-002: IndexedDB làm bộ lưu trữ cục bộ.
- ADR-003: Google Calendar Token Model.
- ADR-004: GitHub Pages deployment.
- ADR-005: Lunar Event Recurrence Engine.

## 7. Báo cáo kiểm thử

Lưu:
- Test plan.
- Test case.
- Kết quả thực tế.
- Lỗi.
- Kết quả kiểm thử lại.
- Kiểm thử hồi quy.
- Các chức năng chưa thể kiểm thử.

Không chỉ ghi PASS hoặc FAIL. Phải có thông tin đủ để người khác kiểm chứng.

## 8. Nhật ký triển khai GitHub

Ghi:
- Repository URL.
- Repository visibility.
- Branch triển khai.
- Commit SHA.
- GitHub Actions workflow.
- Build status.
- Deploy status.
- GitHub Pages URL.
- Ngày giờ triển khai.
- Kết quả mở URL kiểm tra.
- Lỗi nếu có.
- Cách rollback.

## 9. Known Issues

Danh sách lỗi đang tồn tại:

| ID | Mô tả | Mức độ | Ảnh hưởng | Hướng xử lý | Trạng thái |
|---|---|---|---|---|---|

## 10. Working Checkpoint

Cập nhật trạng thái tại thời điểm kết thúc mỗi phiên:

- Phase hiện tại.
- Module hiện tại.
- Việc đã hoàn thành.
- Việc đang thực hiện.
- Việc chưa thực hiện.
- Lỗi đang tồn tại.
- File quan trọng.
- Lệnh cần chạy tiếp.
- Công việc tiếp theo.
- Các quyết định đang chờ ND.

## 11. Lịch sử phiên bản

Theo dõi:
- Version.
- Ngày.
- Các thay đổi.
- Lỗi đã sửa.
- Tính năng mới.
- Commit liên quan.

## 3.2. Quy tắc cập nhật file

BẮT BUỘC:

1. Tạo `chat_lich_viet.md` ngay trong Phase 0.
2. Ghi lại các yêu cầu ban đầu của ND.
3. Ghi lại các quyết định đã được chốt.
4. Mỗi lần ND đưa ra yêu cầu mới, cập nhật log.
5. Mỗi lần Agent hoàn thành một module, ghi báo cáo.
6. Sau mỗi lần kiểm thử, ghi kết quả.
7. Sau mỗi lần Deploy, ghi URL và commit.
8. Trước khi kết thúc phiên làm việc, cập nhật Working Checkpoint.
9. Khi tiếp tục phiên mới, đọc file này trước để khôi phục ngữ cảnh.
10. Không chờ người dùng yêu cầu mới cập nhật.

Nội dung log cần súc tích, có cấu trúc, không sao chép toàn bộ tool trace hoặc các đoạn kỹ thuật không cần thiết.

Không tự bịa nội dung ND đã nói hoặc kết quả chưa thực hiện.

Không ghi OAuth token, mật khẩu, secret, thông tin cá nhân nhạy cảm hoặc dữ liệu lịch thực tế vào file này.

Không được làm lộ lịch sử trao đổi ngoài phạm vi dự án.

File này phải được duy trì trong repository và được liên kết từ README.

Nếu repository công khai, chỉ đưa vào những nội dung dự án đã được làm sạch, không có thông tin riêng tư. Không tự công khai nội dung trao đổi riêng tư.

---

# IV. QUY TRÌNH LÀM VIỆC BẮT BUỘC

## 4.1. Khảo sát trước khi triển khai

Đọc toàn bộ cấu trúc dự án.

Nếu có các file sau thì ưu tiên đọc:

- README.md
- PROJECT_CONTEXT.md
- ARCHITECTURE.md
- REQUIREMENTS.md
- DECISIONS.md
- CURRENT_TASK.md
- WORKING_CHECKPOINT.md
- TASK_REGISTRY.md
- TEST_REGISTRY.md
- KNOWN_ISSUES.md
- CHANGELOG.md
- CHANGE_IMPACT.md
- chat_lich_viet.md

Kiểm tra:
- Framework.
- Dependencies.
- Git status.
- Git remote.
- Branch hiện tại.
- Các thay đổi chưa commit.
- Cấu trúc thư mục.
- Mã nguồn đang hoạt động.
- Những chức năng đã có.
- Hạn chế kỹ thuật.

Không được bỏ qua file `chat_lich_viet.md` trong các phiên làm việc tiếp theo.

## 4.2. Bảo vệ mã nguồn

- Không tự ý xóa code cũ.
- Không viết lại toàn bộ ứng dụng nếu không có lý do.
- Không thay framework chỉ vì sở thích cá nhân.
- Không phá vỡ chức năng ổn định.
- Không xóa dữ liệu người dùng.
- Không tự động ghi đè các thay đổi chưa commit.
- Không dùng force push.
- Không chỉnh sửa lịch sử Git nếu không có yêu cầu.
- Không đưa secret vào Git.
- Mọi migration dữ liệu phải có phương án backup và rollback.

Nếu phát hiện kiến trúc hiện tại không phù hợp với PWA mobile-first, trình bày giải pháp chuyển đổi an toàn.

## 4.3. Quy trình THINK → PLAN → REVIEW → IMPLEMENT → TEST → REPORT

### Bước 1: THINK

Phân tích yêu cầu và trạng thái hiện tại.

### Bước 2: PLAN

Xây dựng kế hoạch triển khai có thứ tự ưu tiên.

### Bước 3: REVIEW

Trình bày:

A. Đánh giá hiện trạng.

B. Kiến trúc PWA đề xuất.

C. Mô hình dữ liệu.

D. Thiết kế giao diện mobile.

E. Google Calendar Sync.

F. Calendar Engine và Lunar Engine.

G. Reminder Engine.

H. Cấu trúc repository.

I. Chiến lược GitHub deployment.

J. Kế hoạch theo phase.

K. Danh sách file sẽ tạo/chỉnh sửa.

L. Rủi ro kỹ thuật.

M. Bộ test nghiệm thu.

Tạo walkthrough và checklist chi tiết.

Đưa ra các câu hỏi xác nhận cần thiết nếu có vấn đề chưa được quyết định. Không hỏi lại nội dung đã chốt.

**DỪNG LẠI VÀ CHỜ ND DUYỆT WALKTHROUGH, KHÔNG BẮT ĐẦU THAY ĐỔI MÃ NGUỒN LỚN KHI CHƯA ĐƯỢC DUYỆT.**

### Bước 4: IMPLEMENT

Sau khi được duyệt:

- Làm từng phase.
- Không bỏ qua kiểm thử.
- Duy trì tài liệu.
- Cập nhật `chat_lich_viet.md`.
- Bảo toàn chức năng cũ.

### Bước 5: TEST

Chạy test thực tế và ghi kết quả.

### Bước 6: REPORT

Báo cáo trung thực:
- Việc đã làm.
- File đã thay đổi.
- Test đã chạy.
- Test đạt/chưa đạt.
- Lỗi còn tồn tại.
- Việc cần ND xác nhận.
- Công việc tiếp theo.

---

# V. KIẾN TRÚC KỸ THUẬT PWA

## 5.1. Định hướng kiến trúc

Sử dụng:

**Mobile-first PWA + Local-first Storage + Google Calendar Integration + GitHub Pages Hosting.**

Mô hình logic:

Người dùng điện thoại
  |
  +-- Android Browser / iPhone Safari
  |
  +-- Installed PWA
          |
          +-- Frontend UI
          |
          +-- PWA Service Worker
          |
          +-- IndexedDB
          |
          +-- Calendar Engine
          |
          +-- Lunar Calendar Engine
          |
          +-- Event Engine
          |
          +-- Reminder Engine
          |
          +-- Google Calendar API
          |
          +-- Sync Queue
          |
          +-- Backup / Import / Export

GitHub:
  |
  +-- Source Repository
  +-- GitHub Actions
  +-- Build
  +-- GitHub Pages Hosting

## 5.2. Công nghệ đề xuất

Nếu dự án chưa có kiến trúc phù hợp:

Frontend:
- React.
- TypeScript.
- Vite.
- Component-based architecture.
- Responsive layout.
- CSS variables/design tokens.
- Hệ thống component dùng chung.

PWA:
- Web App Manifest.
- Service Worker.
- IndexedDB.
- Workbox hoặc giải pháp phù hợp.
- Cache versioning.
- Offline fallback.
- Install experience.

Database:
- IndexedDB.
- Có thể sử dụng Dexie hoặc thư viện tương đương.
- Có schema version.
- Có migration.
- Có export/restore.

Không bắt buộc phải sử dụng đúng các thư viện trên nếu có giải pháp phù hợp hơn.

Không mặc định xây dựng FastAPI backend vì mục tiêu hosting là GitHub Pages.

## 5.3. Mobile-first bắt buộc

Ưu tiên phát triển theo thứ tự:

1. Điện thoại Android.
2. iPhone.
3. Tablet.
4. Desktop Browser.

Yêu cầu thiết kế:

- Giao diện sử dụng tốt bằng một tay.
- Nút bấm có kích thước cảm ứng phù hợp.
- Khoảng cách giữa các nút đủ lớn.
- Không phụ thuộc hover.
- Không dùng các thao tác chỉ có chuột.
- Hỗ trợ vuốt chuyển tháng/tuần.
- Có bottom navigation.
- Form tạo sự kiện phù hợp màn hình nhỏ.
- Dialog không bị tràn.
- Keyboard không che form khi nhập liệu.
- Hỗ trợ vùng an toàn màn hình (Safe Area Insets).
- Tránh thanh cuộn ngang.
- Không sử dụng bảng quá rộng trên điện thoại.

Ưu tiên touch target khoảng 44–48 CSS pixels đối với thao tác chính.

## 5.4. PWA bắt buộc

Tạo đầy đủ:

- `manifest.webmanifest`.
- Service Worker.
- App icons.
- Theme color.
- Background color.
- Display mode standalone.
- Start URL.
- Offline page.
- Install prompt khi trình duyệt hỗ trợ.
- Hướng dẫn cài đặt cho Android.
- Hướng dẫn Add to Home Screen cho iPhone.

Tối thiểu có icon 192x192 và 512x512, đồng thời có icon maskable phù hợp.

Khi được cài đặt:
- Mở như ứng dụng độc lập.
- Có icon trên màn hình chính.
- Không hiển thị giao diện trình duyệt không cần thiết khi nền tảng hỗ trợ.
- Có splash/loading state phù hợp.
- Có khả năng hoạt động offline đối với các chức năng sử dụng dữ liệu đã lưu.

Service Worker phải có:
- Cache version.
- Chiến lược cập nhật.
- Xóa cache cũ an toàn.
- Tránh giữ phiên bản cũ quá lâu.
- Có thông báo khi có bản cập nhật.
- Không làm mất dữ liệu IndexedDB.

## 5.5. Giới hạn của PWA

Phải kiểm tra thực tế trên Android và iOS.

Không được giả định mọi trình duyệt hỗ trợ PWA và Notification giống nhau.

Phải có feature detection.

Đặc biệt:

- Trên iPhone, hướng dẫn người dùng thêm PWA vào Home Screen khi cần sử dụng các khả năng notification phù hợp.
- Chỉ hiển thị tính năng cài đặt hoặc thông báo khi thiết bị hỗ trợ.
- Không báo lỗi cài đặt nếu người dùng đang dùng một trình duyệt không hỗ trợ.
- Có phương án thay thế bằng thông báo từ Google Calendar.

---

# VI. TRIỂN KHAI VÀ HOSTING TRÊN GITHUB

Đây là nhiệm vụ mà Agent phải chủ động thực hiện, không chỉ viết hướng dẫn.

## 6.1. Mục tiêu

- Lưu mã nguồn trong GitHub Repository.
- Build tự động.
- Deploy lên GitHub Pages.
- Có URL HTTPS.
- Cài đặt PWA từ URL triển khai.
- Có thể cập nhật ứng dụng thông qua commit/push.

## 6.2. Trước tiên, kiểm tra GitHub

Kiểm tra:

- Git đã cài đặt.
- GitHub CLI nếu có.
- Trạng thái đăng nhập GitHub.
- Git remote hiện có.
- Quyền truy cập repository.
- Repository đang public hay private.
- Branch mặc định.
- Trạng thái GitHub Actions.
- Khả năng sử dụng GitHub Pages theo gói tài khoản.

Nếu repository đã tồn tại:
- Tái sử dụng repository.
- Không tự tạo repository trùng.
- Không thay đổi branch mặc định khi không cần thiết.

Nếu chưa có repository:
- Ưu tiên tạo repository private.
- Chỉ sử dụng tài khoản đã được xác thực.
- Không tự ý tạo repository public nếu chưa được người dùng phê duyệt việc công khai mã nguồn và nội dung trong repository.

Nếu GitHub Pages không hỗ trợ triển khai với repository hiện tại:
- Báo cáo rõ nguyên nhân.
- Trình bày phương án.
- Không tự chuyển repository private thành public.

## 6.3. Cấu hình GitHub Pages

Sử dụng GitHub Actions làm cơ chế build và deployment.

Tạo workflow phù hợp trong:

`.github/workflows/deploy.yml`

Workflow cần:

1. Checkout repository.
2. Cài dependencies.
3. Build PWA.
4. Kiểm tra build.
5. Upload Pages artifact.
6. Deploy Pages.
7. Ghi nhận kết quả.

Workflow phải:
- Chạy khi push lên branch triển khai.
- Có thể chạy thủ công.
- Có quyền hạn tối thiểu cần thiết.
- Không sử dụng secret không cần thiết.
- Không deploy từ Pull Request chưa được phê duyệt.
- Giữ log build để xử lý lỗi.

## 6.4. GitHub Pages và cấu hình base path

Phải xử lý đúng trường hợp GitHub Pages sử dụng đường dẫn dạng:

`https://username.github.io/repository-name/`

Không được hardcode root `/` khiến:
- CSS không tải.
- JavaScript không tải.
- Manifest lỗi.
- Service Worker đăng ký sai scope.
- Icon không hiển thị.
- Router bị lỗi.

Kiểm tra:
- Vite base path.
- Asset URLs.
- Manifest start_url.
- Service Worker scope.
- SPA routing.
- 404 handling.

Ưu tiên sử dụng Hash Router hoặc giải pháp routing phù hợp với GitHub Pages.

Kiểm thử đường dẫn sau khi deploy, không chỉ kiểm thử localhost.

## 6.5. Quy tắc Git

- Không force push.
- Không ghi đè công việc chưa commit của người dùng.
- Không commit `.env`.
- Không commit token.
- Không commit Google credentials bí mật.
- Không commit database chứa dữ liệu cá nhân.
- Không commit backup dữ liệu người dùng.
- Không commit `node_modules`.
- Không commit build artifacts nếu workflow đã tạo artifact riêng.
- Có `.gitignore` phù hợp.

Trước khi push:
- Kiểm tra git diff.
- Kiểm tra git status.
- Kiểm tra secret.
- Kiểm tra dữ liệu nhạy cảm.
- Build lại.
- Kiểm tra test.

## 6.6. Tiêu chuẩn Deployment

Không được báo "đã deploy thành công" chỉ vì đã push code.

Phải xác nhận:

1. GitHub Actions đã chạy.
2. Build thành công.
3. GitHub Pages đã publish.
4. URL HTTPS truy cập được.
5. Trang chính tải thành công.
6. CSS/JS tải thành công.
7. Manifest hợp lệ.
8. Service Worker đăng ký thành công.
9. PWA có thể cài đặt trên thiết bị phù hợp.
10. Các asset không lỗi đường dẫn.

Ghi toàn bộ kết quả vào `chat_lich_viet.md`.

---

# VII. KIẾN TRÚC DỮ LIỆU VÀ GOOGLE CALENDAR

## 7.1. Local-first Storage

Sử dụng IndexedDB làm nguồn lưu trữ cục bộ chính.

Ứng dụng phải có khả năng:
- Tạo sự kiện khi offline.
- Sửa sự kiện khi offline.
- Xóa sự kiện khi offline.
- Xem lịch đã lưu.
- Tìm kiếm dữ liệu đã có.
- Lưu các thay đổi chưa đồng bộ.
- Đồng bộ lại khi mạng trở lại.

Các thao tác phải được lưu thành công trước khi cập nhật trạng thái UI thành công.

## 7.2. Google Calendar Two-way Sync

Xây dựng Google Sync Engine độc lập.

Hỗ trợ:
- Kết nối Google.
- Chọn tài khoản.
- Lấy danh sách lịch.
- Đọc sự kiện.
- Tạo sự kiện Google.
- Sửa sự kiện Google.
- Xóa sự kiện Google.
- Nhận thay đổi từ Google.
- Xử lý các sự kiện đã xóa.
- Xử lý sự kiện định kỳ.
- Đồng bộ các lần xuất hiện của sự kiện âm lịch.
- Chống trùng lặp.
- Xử lý xung đột.
- Hàng đợi offline.

## 7.3. Mô hình đồng bộ

Sử dụng:

- Full Sync lần đầu.
- Incremental Sync các lần tiếp theo.
- Lưu syncToken theo từng Google Calendar.
- Sử dụng pagination.
- Chỉ lưu nextSyncToken sau khi đã xử lý đầy đủ dữ liệu.
- Xử lý lỗi 410 bằng full sync an toàn.
- Không xóa dữ liệu cục bộ không liên quan.

Sử dụng Google Event ID, ETag và định danh nội bộ ổn định.

Mỗi sự kiện có mapping rõ ràng giữa:
- Local Event ID.
- Google Calendar ID.
- Google Event ID.
- Last Modified.
- Last Synced.
- Source.
- Sync Status.
- Dirty State.

## 7.4. Chống trùng và vòng lặp

Phải sử dụng cơ chế idempotent.

Không tạo sự kiện mới khi sự kiện đó đã có mapping hợp lệ.

Không tạo vòng lặp:
PWA sửa → Google cập nhật → PWA nhận lại → PWA sửa tiếp → Google cập nhật tiếp.

Phải nhận biết nguồn thay đổi.

## 7.5. Xử lý xung đột

Khi sự kiện bị sửa đồng thời:

1. Nhận diện phiên bản.
2. So sánh dữ liệu.
3. Không ghi đè âm thầm.
4. Có lựa chọn giải quyết.
5. Lưu lịch sử xử lý.

Có thể lựa chọn:
- Giữ phiên bản PWA.
- Giữ phiên bản Google.
- Giữ cả hai nếu phù hợp.

Không dùng last-write-wins một cách máy móc cho mọi trường hợp.

## 7.6. Đồng bộ khi offline

Khi người dùng thay đổi sự kiện mà không có mạng:

- Lưu thay đổi vào IndexedDB.
- Tạo Sync Queue.
- Ghi trạng thái Pending.
- Khi ứng dụng được mở lại và có mạng, kiểm tra quyền Google và đồng bộ.
- Thực hiện retry có kiểm soát.
- Không tạo bản ghi trùng.

Hiển thị rõ trạng thái:
- Synced.
- Pending.
- Offline.
- Conflict.
- Failed.
- Reconnect Required.

## 7.7. Đồng bộ nhiều thiết bị

Phân biệt:

**Sự kiện Google:**
- Sau khi đồng bộ thành công, sự kiện có thể xuất hiện trên thiết bị khác sử dụng cùng tài khoản Google và cùng lịch.

**Sự kiện Local-only:**
- Chỉ lưu trên thiết bị hiện tại.
- Không tự động xuất hiện trên thiết bị khác.

**Cài đặt và To-do cục bộ:**
- Không mặc nhiên đồng bộ giữa các thiết bị.
- Có chức năng backup/export.
- Không tuyên bố đồng bộ đa thiết bị nếu chưa có backend lưu trữ tương ứng.

Có thể phát triển backend đồng bộ riêng trong giai đoạn mở rộng, nhưng không tự ý tạo dịch vụ đám mây thu thập dữ liệu cá nhân.

---

# VIII. GOOGLE OAUTH CHO PWA STATIC HOSTING

## 8.1. Nguyên tắc kiến trúc mặc định

GitHub Pages chỉ phục vụ các file tĩnh, không chạy backend Python hoặc FastAPI.

Vì vậy, phiên bản mặc định sử dụng:

**Google Identity Services — Browser Token Model**

Ứng dụng PWA:
- Xin quyền truy cập Google.
- Nhận access token.
- Gọi Google Calendar API từ trình duyệt bằng HTTPS.
- Sử dụng token trong thời gian hợp lệ.
- Không lưu access token lâu dài trong localStorage hoặc IndexedDB.

Không nhúng client secret vào frontend.

Chỉ sử dụng Client ID dành cho Web Application phù hợp với origin triển khai.

Phải cấu hình Authorized JavaScript Origins đúng với GitHub Pages URL.

Không sử dụng OAuth flow cũ không còn phù hợp.

## 8.2. Giới hạn OAuth phải trình bày rõ

Browser Token Model không cấp refresh token dài hạn như mô hình Authorization Code có backend.

Khi access token hết hạn:
- Ứng dụng yêu cầu lấy token mới.
- Thực hiện theo chính sách và thao tác được Google hỗ trợ.
- Có thể yêu cầu người dùng tương tác.
- Không giả lập đăng nhập lâu dài.

Không tuyên bố Google Sync có thể tự chạy vô hạn trong khi người dùng không mở PWA.

Nếu muốn đồng bộ nền độc lập với người dùng và refresh token tự động, cần có backend xử lý OAuth Authorization Code Flow và lưu token an toàn.

Đây là một hạng mục kiến trúc riêng, không thể giải quyết chỉ bằng GitHub Pages.

## 8.3. Google credentials

Agent phải:

- Chuẩn bị cấu trúc cấu hình.
- Tạo `.env.example`.
- Tạo hướng dẫn cấu hình OAuth.
- Không yêu cầu Client Secret ở frontend.
- Không tự tạo Client ID giả.
- Không báo Integration Test thành công khi chưa có Client ID thực tế.

Client ID công khai có thể được cấu hình qua biến môi trường build hoặc phần cấu hình phù hợp.

Chỉ yêu cầu người dùng bổ sung thông tin thực sự cần thiết khi đến bước thiết lập Google Cloud Project.

## 8.4. Quyền truy cập

Sử dụng scope tối thiểu phù hợp với hai chiều đọc/ghi Calendar.

Giải thích cho người dùng trước khi cấp quyền.

Hỗ trợ:
- Kết nối.
- Ngắt kết nối.
- Thu hồi quyền.
- Kết nối lại.
- Xử lý token hết hạn.
- Xử lý quyền bị thu hồi.

---

# IX. MODULE LỊCH ÂM VIỆT NAM

Đây là module nghiệp vụ cốt lõi.

## 9.1. Lunar Calendar Engine

Phải hỗ trợ:

- Dương lịch sang âm lịch.
- Âm lịch sang dương lịch.
- Ngày đầu tháng âm.
- Ngày cuối tháng âm.
- Tháng 29 ngày.
- Tháng 30 ngày.
- Tháng nhuận.
- Can Chi năm.
- Can Chi tháng.
- Can Chi ngày.
- Ngày sóc.
- Ngày vọng.
- 24 tiết khí nếu có dữ liệu và phương pháp tính đáng tin cậy.
- Ngày lễ và sự kiện truyền thống Việt Nam.

Bắt buộc sử dụng quy tắc lịch âm Việt Nam UTC+7.

Không sử dụng kết quả lịch âm Trung Quốc UTC+8 thay thế.

Ưu tiên thuật toán thiên văn phù hợp, dựa trên Meeus và phương pháp tính lịch âm Việt Nam của Hồ Ngọc Đức.

Nếu sử dụng thư viện:
- Kiểm tra giấy phép.
- Kiểm tra độ chính xác.
- Kiểm tra phạm vi năm.
- Có bộ test độc lập.
- Không phụ thuộc một dịch vụ Internet để tính ngày.

## 9.2. Hiển thị lịch âm

Mỗi ô ngày trong Month View:

- Ngày dương lớn.
- Ngày âm nhỏ.
- Mùng 1 dễ nhận biết.
- Ngày rằm dễ nhận biết.
- Ngày lễ có nhãn màu.
- Tháng nhuận có ký hiệu.

Cho phép bật/tắt:
- Ngày âm.
- Can Chi.
- Tiết khí.
- Ngày lễ.
- Cuối tuần.
- Tuần trong năm.

Không làm giao diện tháng quá nhiều chữ.

## 9.3. Sự kiện âm lịch

Hỗ trợ:

- Một ngày âm cụ thể.
- Lặp ngày âm hằng năm.
- Lặp ngày âm hằng tháng.
- Sinh nhật âm lịch.
- Ngày giỗ.
- Ngày kỷ niệm.
- Ngày lễ truyền thống.
- Ngày mùng 1.
- Ngày rằm.

## 9.4. Tháng nhuận

Cho phép:

- Chỉ tháng thường.
- Chỉ tháng nhuận.
- Cả tháng thường và tháng nhuận khi có tháng nhuận.

Nếu năm đó không có tháng nhuận, không tự ý thay đổi quy tắc.

## 9.5. Ngày 29 và 30

Nếu sự kiện yêu cầu ngày 30 nhưng tháng chỉ có 29 ngày:

- Mặc định: chuyển đến ngày cuối tháng.
- Cho lựa chọn bỏ qua lần xuất hiện.
- Có thể tùy chỉnh theo từng sự kiện.

Quy tắc phải được lưu trong dữ liệu.

## 9.6. Đồng bộ sự kiện âm lịch lên Google

Google không được giả định là hiểu recurrence âm lịch.

Lưu quy tắc âm lịch gốc trong PWA.

PWA tự tính ngày dương cho từng lần xuất hiện.

Tạo các occurrence cụ thể và đồng bộ sang Google Calendar.

Lưu metadata nhận diện:
- App ID.
- Local Series ID.
- Lunar Occurrence Key.
- Rule Version.

Đồng bộ trước các lần xuất hiện trong khoảng 24 tháng và mở rộng theo thời gian.

Phải có cơ chế:
- Chỉnh sửa một occurrence.
- Hủy một occurrence.
- Chỉnh sửa chuỗi.
- Đồng bộ lại.
- Chống trùng.

Nếu người dùng sửa một occurrence riêng trên Google, không tự động thay đổi toàn bộ Lunar Rule gốc.

---

# X. MODULE QUẢN LÝ SỰ KIỆN

## 10.1. Form tạo sự kiện

Thông tin:

- Tên sự kiện.
- Loại lịch: dương hoặc âm.
- Ngày bắt đầu.
- Thời gian bắt đầu.
- Ngày kết thúc.
- Thời gian kết thúc.
- Sự kiện cả ngày.
- Quy tắc lặp.
- Nhắc trước.
- Danh mục.
- Màu sắc.
- Địa điểm.
- Ghi chú.
- Tệp hoặc liên kết.
- Nguồn lịch.
- Trạng thái.

Form phải dễ thao tác trên điện thoại.

Không tạo biểu mẫu quá dài trên một màn hình nhỏ.

Có thể chia theo:
- Thông tin cơ bản.
- Thời gian.
- Nhắc việc.
- Tùy chọn nâng cao.

## 10.2. Quy tắc sự kiện

Hỗ trợ:
- Sự kiện một lần.
- Sự kiện cả ngày.
- Sự kiện nhiều ngày.
- Lặp hằng ngày.
- Lặp hằng tuần.
- Lặp hằng tháng.
- Lặp hằng năm.
- Tùy chỉnh mỗi N ngày/tuần/tháng/năm.
- Kết thúc tại ngày cụ thể.
- Kết thúc sau N lần.
- Không có ngày kết thúc.

## 10.3. Chỉnh sửa và xóa

Cho phép:
- Chỉnh sửa một lần.
- Chỉnh sửa toàn bộ chuỗi.
- Chỉnh sửa từ lần hiện tại trở đi nếu phù hợp.
- Xóa một lần xuất hiện.
- Xóa toàn bộ chuỗi.

Có xác nhận trước khi xóa.

Không xóa nhầm toàn bộ chuỗi khi ND chỉ muốn hủy một ngày.

## 10.4. Tính năng bổ sung

- Nhân bản.
- Mẫu sự kiện.
- Mời người tham dự qua Google.
- Google Meet nếu quyền và API hỗ trợ.
- Ghi chú.
- Địa điểm.
- Nhãn quan trọng.
- Đánh dấu hoàn thành.
- Cảnh báo lịch trùng.
- Tìm kiếm theo thời gian và nội dung.

---

# XI. MODULE NHẮC LỊCH

## 11.1. Mốc nhắc

- Đúng thời điểm.
- Trước 5 phút.
- Trước 10 phút.
- Trước 15 phút.
- Trước 30 phút.
- Trước 1 giờ.
- Trước 2 giờ.
- Trước 1 ngày.
- Trước 2 ngày.
- Trước 3 ngày.
- Tùy chỉnh.

Một sự kiện có thể có nhiều mốc nhắc.

## 11.2. Hệ thống thông báo

Các kênh:

- Notification trong ứng dụng.
- Browser Notification khi được cấp quyền.
- PWA Notification khi nền tảng hỗ trợ.
- Google Calendar Reminder.
- Web Push nếu triển khai được Push Service Backend.

## 11.3. Reminder Engine

Có các trạng thái:

- Pending.
- Fired.
- Dismissed.
- Snoozed.
- Completed.

Có:
- Hàng đợi reminder.
- Chống thông báo trùng.
- Lưu lịch sử.
- Hoãn nhắc.
- Tiếp tục sau khi mở lại ứng dụng.
- Xử lý reminder quá hạn.
- Cập nhật khi thời gian sự kiện thay đổi.

## 11.4. Giới hạn thông báo khi PWA đóng

Đây là yêu cầu phải xử lý trung thực.

PWA static hosting trên GitHub Pages không có máy chủ chạy nền để tự gửi Push Notification vào một thời điểm bất kỳ.

Service Worker không phải là một cron scheduler đáng tin cậy.

Do đó:

**Mặc định phiên bản không có backend:**
- Nhắc trong ứng dụng khi người dùng đang sử dụng.
- Nhắc khi ứng dụng được mở lại và phát hiện mốc đã qua.
- Sử dụng thông báo Google Calendar cho các sự kiện đã đồng bộ và có cấu hình reminder phù hợp.
- Không tuyên bố đảm bảo nhắc chính xác khi PWA đã đóng hoàn toàn.

**Phương án mở rộng:**
Nếu cần Push Notification ngay cả khi PWA đóng, nghiên cứu triển khai Push Notification Backend hoặc Serverless Service.

Có thể đánh giá:
- Cloudflare Workers.
- Firebase Cloud Functions.
- Một dịch vụ backend phù hợp khác.

Nhưng phải có phê duyệt của ND trước khi:
- Tạo dịch vụ mới.
- Cấp quyền.
- Lưu dữ liệu lên cloud.
- Phát sinh phí.
- Lưu refresh token.

Không tự động triển khai hạ tầng tính phí.

---

# XII. GIAO DIỆN MOBILE-FIRST

## 12.1. Phong cách

Modern Professional Calendar — Premium Productivity PWA.

Yêu cầu:

- Chuyên nghiệp.
- Tinh tế.
- Hiện đại.
- Dễ nhìn.
- Tối ưu cho điện thoại.
- Thao tác nhanh.
- Không rối mắt.
- Màu sắc tiết chế.
- Tương phản tốt.
- Animation vừa đủ.

Không sao chép nguyên mẫu giao diện của ứng dụng khác.

## 12.2. Dashboard

Header:
- Logo.
- Ngày hiện tại.
- Tìm kiếm.
- Nút thêm sự kiện.
- Trạng thái đồng bộ.
- Avatar hoặc Settings.

Bottom Navigation đề xuất:
- Home.
- Calendar.
- Tasks.
- Agenda.
- Settings.

Có thể điều chỉnh sau khi thiết kế UI/UX.

## 12.3. Các chế độ lịch

- Day View.
- Week View.
- Month View.
- Year View.
- Agenda View.
- Two Weeks View.

Trên điện thoại:
- Tháng là chế độ tổng quan.
- Ngày/tuần là chế độ chi tiết.
- Có thể vuốt chuyển tháng.
- Có thể nhấn ngày để xem agenda.
- Có bottom sheet tạo sự kiện.
- Không dùng các bảng desktop quá dày.

## 12.4. Dashboard

Hiển thị:
- Lịch hôm nay.
- Sự kiện tiếp theo.
- Sự kiện quan trọng.
- Công việc hôm nay.
- Việc quá hạn.
- Lịch 7 ngày tới.
- Ngày âm hiện tại.
- Ngày lễ gần nhất.
- Trạng thái Google Sync.

## 12.5. Theme

- Light.
- Dark.
- System.

Màu:
- Blue.
- Cobalt Blue.
- Indigo.
- Purple.
- Green.
- Teal.
- Red.
- Neutral.

Cho phép chọn màu chủ đạo.

## 12.6. Tùy chỉnh

- Ngôn ngữ.
- Font.
- Cỡ chữ.
- Màu sự kiện.
- Màu danh mục.
- Mật độ.
- Ngày đầu tuần.
- Format 12h/24h.
- Múi giờ.
- Hiện/ẩn ngày âm.
- Hiện/ẩn Can Chi.
- Hiện/ẩn tiết khí.
- Hiện/ẩn ngày lễ.
- Chế độ lịch mặc định.
- Hiển thị cuối tuần.

## 12.7. Song ngữ

Tiếng Việt và English.

Phải dùng i18n tập trung.

Không hardcode text trong component.

Bao phủ:
- Menu.
- Form.
- Dialog.
- Nút.
- Tooltip.
- Toast.
- Error.
- Validation.
- Notification.
- Dashboard.
- Settings.
- Tên tháng.
- Tên thứ.
- Date format.
- Trạng thái.

Không dịch tự động nội dung sự kiện của người dùng.

Múi giờ mặc định Asia/Ho_Chi_Minh.

Ngày đầu tuần mặc định Thứ Hai.

Định dạng 24 giờ mặc định.

Tất cả phải tùy chỉnh được.

---

# XIII. TO-DO VÀ TÍNH NĂNG PRO

## 13.1. To-do

- Tạo task.
- Hạn hoàn thành.
- Độ ưu tiên.
- Danh mục.
- Đánh dấu hoàn thành.
- Nhắc hạn.
- Ghi chú.
- Chuyển Task thành Event.

Phân biệt rõ Task và Calendar Event.

## 13.2. Time Blocking

Phân bổ:
- Công việc.
- Cá nhân.
- Gia đình.
- Học tập.
- Nghỉ ngơi.

Có báo cáo theo tuần/tháng.

## 13.3. Công cụ nâng cao

- Tìm kiếm nâng cao.
- Mẫu sự kiện.
- Nhân bản.
- Phát hiện lịch trùng.
- Lịch sử thao tác.
- Import ICS.
- Export ICS.
- Import CSV phù hợp.
- Backup.
- Restore.
- Báo cáo thời gian.

## 13.4. AI trong tương lai

Có thể phát triển nhập câu tự nhiên, ví dụ:

"Nhắc tôi ngày 15 tháng Giêng âm lịch hằng năm đi giỗ, nhắc trước 2 ngày."

Ứng dụng phân tích:
- Tên sự kiện.
- Ngày âm.
- Quy tắc lặp.
- Mốc nhắc.

Sau đó hiển thị bản nháp để người dùng xác nhận.

Không bắt buộc AI trong phiên bản đầu.

Không đưa API key AI vào frontend.

---

# XIV. MÔ HÌNH DỮ LIỆU

Thiết kế IndexedDB có version và migration.

Các Entity tối thiểu:

1. UserProfile.
2. Settings.
3. CalendarSources.
4. GoogleAccounts.
5. CalendarEvents.
6. EventSeries.
7. EventOccurrences.
8. EventExceptions.
9. LunarRules.
10. ReminderRules.
11. ReminderJobs.
12. NotificationHistory.
13. EventCategories.
14. GoogleSyncStates.
15. SyncQueue.
16. SyncConflicts.
17. EventExternalMappings.
18. BackupHistory.
19. Tasks.
20. AppMetadata.

Không bắt buộc giữ đúng 20 bảng nếu cấu trúc khác tốt hơn.

Nhưng phải đảm bảo đầy đủ nghiệp vụ.

## 14.1. Dữ liệu ngày giờ

Xử lý chính xác:
- Múi giờ.
- Ngày cả ngày.
- Sự kiện qua đêm.
- Nhiều ngày.
- DST khi người dùng ở múi giờ khác.
- Thay đổi múi giờ.
- Ngày âm.

Không chuyển ngày cả ngày thành UTC timestamp một cách gây lệch ngày hiển thị.

## 14.2. Backup và Restore

Có:
- Backup thủ công.
- Export dữ liệu JSON có version.
- Import dữ liệu.
- Kiểm tra tính toàn vẹn.
- Xác nhận trước khi ghi đè.
- Backup trước migration.
- Hướng dẫn chuyển dữ liệu sang thiết bị khác.

Không tự đồng bộ dữ liệu local sang server khi chưa được cho phép.

---

# XV. BẢO MẬT VÀ QUYỀN RIÊNG TƯ

- Không lưu client secret trong frontend.
- Không lưu OAuth token dài hạn trong localStorage.
- Không ghi token vào log.
- Hạn chế Google scopes.
- Không hardcode API credentials.
- Không gửi lịch cá nhân lên hệ thống bên thứ ba không được phép.
- Không public thông tin riêng tư.
- Không commit database cá nhân.
- Không commit backup thực tế.
- Validate dữ liệu đầu vào.
- Kiểm tra nguồn dữ liệu.
- Bảo vệ dữ liệu khi import/export.
- Có chức năng ngắt kết nối Google.
- Có hướng dẫn xóa dữ liệu cục bộ.

Cần đặc biệt bảo vệ file `chat_lich_viet.md` khi publish repository.

---

# XVI. HIỆU NĂNG VÀ ĐỘ ỔN ĐỊNH

PWA phải:

- Khởi động nhanh.
- Hiển thị lịch mượt.
- Không gây lag khi chuyển tháng.
- Tìm kiếm nhanh.
- Không tải dữ liệu quá mức.
- Có lazy loading phù hợp.
- Có phân trang nếu cần.
- Cache có kiểm soát.
- Hạn chế memory leak.
- Không mất dữ liệu khi cập nhật.
- Không treo khi đồng bộ nhiều sự kiện.

Tối ưu cho mạng di động.

Tránh phụ thuộc tài nguyên ngoài không cần thiết.

Ưu tiên icon và font được lưu hoặc đóng gói phù hợp để giao diện vẫn sử dụng được khi offline.

---

# XVII. ROADMAP TRIỂN KHAI

Không triển khai tất cả chức năng cùng lúc.

## PHASE 0 — DISCOVERY & PROJECT SETUP

- Khảo sát dự án.
- Đọc quy tắc.
- Tạo `chat_lich_viet.md`.
- Xây dựng kiến trúc.
- Xác định cấu trúc.
- Phân tích GitHub.
- Đánh giá PWA.
- Phân tích Google OAuth.
- Lên kế hoạch.
- Thiết kế UI.

Deliverables:
- Architecture.
- Requirements.
- Walkthrough.
- Checklist.
- Database model.
- Deployment plan.
- Initial project log.

Chờ ND phê duyệt.

## PHASE 1 — PWA FOUNDATION

- Frontend framework.
- Mobile layout.
- Responsive.
- Theme.
- i18n.
- PWA Manifest.
- Service Worker.
- IndexedDB.
- Data model.
- Offline foundation.

Nghiệm thu:
- Chạy trên localhost HTTPS hoặc môi trường localhost phù hợp.
- Cài đặt PWA khi browser hỗ trợ.
- Hiển thị đúng trên Android/iPhone.
- Lưu dữ liệu cục bộ.
- Tải lại không mất dữ liệu.
- Chuyển ngôn ngữ.
- Chuyển theme.

## PHASE 2 — CALENDAR & LUNAR ENGINE

- Day View.
- Week View.
- Month View.
- Year View.
- Agenda.
- Lịch âm.
- Chuyển đổi âm dương.
- Tháng nhuận.
- Can Chi.
- Ngày lễ.
- Tiết khí.

Nghiệm thu:
- Đối chiếu dữ liệu chuẩn.
- Kiểm thử ngày đầu/cuối tháng.
- Kiểm thử năm nhuận.
- Kiểm thử tháng 29/30 ngày.
- Kiểm thử đổi lịch.

## PHASE 3 — EVENT & REMINDER

- Tạo sự kiện.
- Sửa.
- Xóa.
- Recurrence dương lịch.
- Recurrence âm lịch.
- Event Exceptions.
- Reminder Engine.
- Notification trong ứng dụng.
- Mẫu sự kiện.
- To-do cơ bản.

Nghiệm thu:
- Toàn bộ quy tắc lặp.
- Nhắc nhiều mốc.
- Lưu sau restart.
- Xử lý sự kiện âm lịch.
- Không tạo trùng reminder.

## PHASE 4 — GOOGLE CALENDAR TWO-WAY

- Google OAuth.
- CalendarList.
- Read Events.
- Create Events.
- Update Events.
- Delete Events.
- Full Sync.
- Incremental Sync.
- Sync Queue.
- Conflict Resolution.
- Lunar Occurrence Sync.

Nghiệm thu:
- Thay đổi trong PWA xuất hiện trên Google.
- Thay đổi Google xuất hiện trong PWA.
- Xử lý offline.
- Xử lý token hết hạn.
- Chống duplicate.
- Xử lý xung đột.
- Full resync hoạt động.

Nếu chưa có Google credentials thực tế, đánh dấu phần Integration Test là BLOCKED/NOT VERIFIED.

## PHASE 5 — PRO FEATURES

- Dashboard.
- To-do nâng cao.
- Time Blocking.
- Search.
- Templates.
- Statistics.
- Import/Export.
- Backup/Restore.
- Tối ưu giao diện.

## PHASE 6 — GITHUB DEPLOYMENT

- Kiểm tra repository.
- Cấu hình workflow.
- Cấu hình Pages.
- Build.
- Deploy.
- Kiểm tra HTTPS.
- Kiểm tra manifest.
- Kiểm tra Service Worker.
- Kiểm tra PWA install.
- Ghi URL vào README.
- Cập nhật `chat_lich_viet.md`.

## PHASE 7 — FINAL QA & RELEASE

- Kiểm thử Android.
- Kiểm thử iPhone.
- Kiểm thử desktop browser.
- Kiểm thử offline.
- Kiểm thử Google.
- Kiểm thử lịch âm.
- Kiểm thử bảo mật.
- Kiểm thử hiệu năng.
- Regression.
- Fix bugs.
- Hoàn thiện tài liệu.

---

# XVIII. BỘ KIỂM THỬ NGHIỆM THU

## 18.1. PWA

- Manifest hợp lệ.
- Service Worker đăng ký thành công.
- Icon đúng.
- Standalone mode.
- Offline loading.
- Cache update.
- Install trên Android.
- Add to Home Screen trên iPhone.
- Không mất dữ liệu sau update.

## 18.2. Mobile UI

- Android.
- iPhone.
- Kích thước màn hình nhỏ.
- Màn hình lớn.
- Safe area.
- Bàn phím ảo.
- Dialog.
- Bottom navigation.
- Swipe.
- Touch target.
- Không vỡ layout.

## 18.3. Lịch âm

- Dương sang âm.
- Âm sang dương.
- Ngày đầu tháng.
- Ngày cuối tháng.
- Tháng 29 ngày.
- Tháng 30 ngày.
- Tháng nhuận.
- Năm có tháng nhuận.
- Năm không có tháng nhuận.
- Chuyển tiếp tháng.
- Chuyển tiếp năm.

Phải có bộ dữ liệu tham chiếu độc lập.

## 18.4. Event Engine

- Tạo.
- Sửa.
- Xóa.
- Cả ngày.
- Nhiều ngày.
- Qua đêm.
- Trùng thời gian.
- Lặp ngày.
- Lặp tuần.
- Lặp tháng.
- Lặp năm.
- Lặp âm lịch.
- Ngoại lệ.
- Hủy một occurrence.

## 18.5. Reminder

- Một mốc.
- Nhiều mốc.
- Đúng thời gian.
- Hoãn.
- Dismiss.
- Restart.
- Offline.
- Reopen.
- Múi giờ.
- Notification permission.
- Trường hợp PWA đóng.

Phải phân biệt điều kiện đảm bảo và điều kiện không đảm bảo.

## 18.6. Google Sync

- Connect.
- Disconnect.
- Reconnect.
- Token expired.
- Revoke.
- Read.
- Create.
- Update.
- Delete.
- Recurring.
- Incremental Sync.
- Full Sync.
- 410.
- Conflict.
- Duplicate.
- Offline Queue.
- Multiple calendars.

## 18.7. GitHub

- Repository đúng.
- Branch đúng.
- Workflow hợp lệ.
- Build thành công.
- Deploy thành công.
- URL hoạt động.
- HTTPS.
- Asset path.
- Manifest.
- Service Worker scope.
- PWA installation.
- Không có secret bị commit.

---

# XIX. TÀI LIỆU BÀN GIAO

Tối thiểu:

- README.md
- ARCHITECTURE.md
- REQUIREMENTS.md
- CHANGELOG.md
- DEPLOYMENT.md
- GOOGLE_SETUP.md
- PWA_INSTALL_GUIDE.md
- LUNAR_CALENDAR.md
- TEST_REPORT.md
- chat_lich_viet.md

Tùy cấu trúc dự án có thể đặt trong `docs/`.

Tài liệu cần hướng dẫn:

1. Truy cập ứng dụng.
2. Cài đặt PWA Android.
3. Cài đặt PWA iPhone.
4. Kết nối Google Calendar.
5. Tạo sự kiện.
6. Tạo sự kiện âm lịch.
7. Thiết lập nhắc lịch.
8. Backup và Restore.
9. Cập nhật ứng dụng.
10. Xử lý lỗi.
11. Quy trình phát triển.
12. Quy trình GitHub Deployment.

---

# XX. TIÊU CHUẨN HOÀN THÀNH CUỐI CÙNG

Chỉ nghiệm thu khi:

1. PWA hoạt động thực tế.
2. Giao diện ưu tiên điện thoại.
3. Cài đặt được trên thiết bị hỗ trợ.
4. Có khả năng hoạt động offline ở phạm vi đã cam kết.
5. Lịch âm Việt Nam được kiểm chứng.
6. Sự kiện âm lịch lặp đúng.
7. Event Engine ổn định.
8. Google Calendar đồng bộ hai chiều.
9. Có xử lý xung đột.
10. Có hàng đợi offline.
11. Có Reminder Engine.
12. Song ngữ đầy đủ.
13. Tùy chỉnh giao diện hoạt động.
14. Backup và Restore hoạt động.
15. GitHub Actions build thành công.
16. GitHub Pages deployment được xác nhận.
17. URL truy cập được.
18. Không có secret trong repository.
19. Có tài liệu bàn giao.
20. File `chat_lich_viet.md` đầy đủ, cập nhật và chính xác.

Các chức năng phụ thuộc cấu hình Google thực tế phải được đánh dấu riêng nếu chưa có điều kiện kiểm thử.

---

# XXI. TÀI LIỆU KỸ THUẬT THAM KHẢO

Ưu tiên tài liệu chính thức:

PWA:
https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps

PWA Installability:
https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable

Service Worker:
https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API

IndexedDB:
https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API

Google Identity Services:
https://developers.google.com/identity/oauth2/web

Google Calendar API:
https://developers.google.com/workspace/calendar/api

Google Calendar Synchronization:
https://developers.google.com/workspace/calendar/api/guides/sync

Google Calendar Recurring Events:
https://developers.google.com/workspace/calendar/api/guides/recurringevents

GitHub Pages:
https://docs.github.com/en/pages

GitHub Actions:
https://docs.github.com/en/actions

Lịch âm Việt Nam:
https://www.informatik.uni-leipzig.de/~duc/amlich/

Đọc và xác minh tài liệu tại thời điểm triển khai. Không sử dụng tài liệu lỗi thời khi có hướng dẫn chính thức mới hơn.

---

# XXII. YÊU CẦU BẮT ĐẦU — PHASE 0

Bây giờ bắt đầu PHASE 0.

Không vội viết code.

Thực hiện theo đúng trình tự:

1. Khảo sát toàn bộ dự án.
2. Đọc các file quy tắc hiện có.
3. Kiểm tra GitHub và trạng thái xác thực.
4. Đánh giá kiến trúc hiện tại.
5. Xác định phạm vi chuyển đổi thành PWA mobile-first.
6. Tạo file `chat_lich_viet.md` với cấu trúc chuyên nghiệp như yêu cầu.
7. Ghi nhận các yêu cầu ND đã chốt.
8. Thiết kế kiến trúc PWA.
9. Thiết kế database.
10. Thiết kế Google Sync.
11. Thiết kế Lunar Engine.
12. Thiết kế Reminder Engine.
13. Thiết kế UI/UX mobile-first.
14. Lập kế hoạch GitHub deployment.
15. Xây dựng checklist kiểm thử.

Sau đó trình bày:

A. Báo cáo khảo sát.

B. Kiến trúc đề xuất.

C. Sơ đồ dữ liệu và luồng hoạt động.

D. Thiết kế giao diện điện thoại.

E. Phương án Google Calendar two-way.

F. Giải pháp nhắc lịch và những giới hạn.

G. Cơ chế PWA offline.

H. Cách triển khai GitHub.

I. Cấu trúc `chat_lich_viet.md`.

J. Danh sách file dự kiến tạo/sửa.

K. Kế hoạch từng phase.

L. Rủi ro kỹ thuật.

M. Tiêu chí nghiệm thu.

N. Những thông tin thực sự còn thiếu cần ND xác nhận.

Tạo walkthrough và checklist công việc chi tiết.

**DỪNG LẠI ĐỂ ND REVIEW, CHỈNH SỬA VÀ PHÊ DUYỆT TRƯỚC KHI TRIỂN KHAI MÃ NGUỒN LỚN.**

Không bỏ qua bước này.

---

# XXIII. THÔNG ĐIỆP SẢN PHẨM CUỐI CÙNG

Lịch Việt Pro phải trở thành một ứng dụng lịch cá nhân chuyên nghiệp, tiện dụng và đáng tin cậy, đặc biệt trên điện thoại.

Sản phẩm phải giúp người dùng:

- Xem lịch dương và lịch âm trên cùng một giao diện.
- Tạo sự kiện theo cả hai hệ lịch.
- Nhắc lịch âm chính xác qua các năm.
- Quản lý công việc và cuộc hẹn.
- Đồng bộ Google Calendar hai chiều.
- Sử dụng linh hoạt khi có hoặc không có Internet.
- Cài đặt ứng dụng ngay trên điện thoại.
- Tùy chỉnh giao diện và ngôn ngữ.
- Sao lưu và phục hồi dữ liệu.
- Cập nhật sản phẩm thông qua GitHub.

Agent phải giữ vai trò kỹ sư phụ trách xuyên suốt, hiểu rõ kiến trúc, bảo toàn mã nguồn, phát triển theo phase, kiểm thử có bằng chứng và duy trì lịch sử công việc.

**`chat_lich_viet.md` là hồ sơ theo dõi xuyên suốt dự án, không được bỏ quên hoặc ngừng cập nhật.**

**Chất lượng, tính chính xác của lịch âm, độ an toàn của dữ liệu, tính tin cậy của đồng bộ và trải nghiệm sử dụng trên điện thoại là các tiêu chí quan trọng nhất.**