# LỊCH VIỆT PRO — PROJECT INTERACTION & DEVELOPMENT LOG

## 1. Thông tin dự án

| Hạng mục | Giá trị |
|---|---|
| Tên dự án | Lịch Việt Pro — Professional Calendar |
| Mục tiêu | PWA lịch cá nhân mobile-first: dương lịch + lịch âm Việt Nam UTC+7 + Google Calendar two-way sync + offline + nhắc lịch |
| Phiên bản | 0.6.0 |
| Trạng thái tổng thể | PHASE 3 HOÀN THÀNH (chờ nghiệm thu) — App live: https://huyhoanghp.github.io/lich-viet-pro/ |
| Ngày bắt đầu | 2026-12-08 |
| Ngày cập nhật gần nhất | 2026-12-08 |
| Agent phụ trách | CoDev Code (GLM) |
| GitHub Repository | https://github.com/huyhoanghp/lich-viet-pro (public) |
| GitHub Pages URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Trạng thái triển khai | DEPLOYED — deploy #1 ✓ #2 ✓ #3 ✓ (Phase 3) |

## 2. Tổng quan tiến độ

| Phase | Hạng mục | Trạng thái | Tiến độ | Kết quả |
|---|---|---|---|---|
| 0 | Discovery & Project Setup | COMPLETED | Đã duyệt kiến trúc (LOG #002); log dự án hoạt động | — |
| UI/UX | Thiết kế UI/UX mobile | COMPLETED | ND duyệt (LOG #004) | docs/UI_UX_DESIGN.md, design/ui_preview.html |
| 1 | PWA Foundation | ACCEPTED (LOG #005) | Deploy live, 24/24 test PASS | github.io/lich-viet-pro |
| 2 | Calendar & Lunar Engine | ACCEPTED (LOG #007) | Deploy live; 30/30 unit + 7/7 live PASS | Lunar Engine UTC+7 + 4 views + bộ test độc lập |
| 3 | Event & Reminder | COMPLETED (kỹ thuật, TESTED — chờ nghiệm thu) | 60/60 unit + 15/15 live PASS; deploy #3 | Recurrence solar+lunar, exceptions, Reminder Engine, FAB, Tasks, Agenda |
| 4 | Google Calendar Two-way | NOT STARTED | — | — |
| 5 | Pro Features | NOT STARTED | — | — |
| 6 | GitHub Deployment | NOT STARTED | — | — |
| 7 | Final QA & Release | NOT STARTED | — | — |

## 3. Quyết định và yêu cầu của ND (đã chốt trong tài liệu gốc `App_Lich_Viet.md`)

| # | Quyết định | Thời điểm | Ghi chú |
|---|---|---|---|
| D-01 | PWA mobile-first, ưu tiên Android → iPhone → Tablet → Desktop | Ban đầu | Không phải desktop app độc lập |
| D-02 | Lịch âm Việt Nam theo UTC+7 (Hồ Ngọc Đức / Meeus), KHÔNG dùng lịch Trung Quốc UTC+8 | Ban đầu | Module cốt lõi |
| D-03 | Google Calendar đồng bộ hai chiều | Ban đầu | Browser Token Model (GIS), không backend |
| D-04 | Local-first: IndexedDB, hoạt động offline đầy đủ CRUD | Ban đầu | Không bắt buộc đăng nhập Google để dùng lịch cục bộ |
| D-05 | Song ngữ VI/EN, i18n tập trung, không hardcode text | Ban đầu | Mặc định: VI, 24h, tuần bắt đầu Thứ Hai, múi giờ Asia/Ho_Chi_Minh |
| D-06 | Hosting GitHub Pages + deploy tự động GitHub Actions | Ban đầu | Xử lý base path `/repo-name/` |
| D-07 | Không lưu access token lâu dài, không client secret ở frontend | Ban đầu | Bảo mật bắt buộc |
| D-08 | Reminder: trung thực về giới hạn PWA tĩnh — không cam kết nhắc nền khi PWA đóng; dùng Google Calendar Reminder thay thế | Ban đầu | Push backend là giai đoạn mở rộng, cần ND phê duyệt |
| D-09 | Nhật ký dự án `chat_lich_viet.md` cập nhật liên tục | Ban đầu | File này |
| D-10 | React **19.x** stable mới nhất (không React 18), kiến trúc module hóa | 2026-12-08 | LOG #002 |
| D-11 | Repository `lich-viet-pro`, **PUBLIC**; không secret/dữ liệu cá nhân; log phải làm sạch | 2026-12-08 | LOG #002 |
| D-12 | Google OAuth cấu hình ở Phase 4; kiến trúc sync sẵn từ đầu | 2026-12-08 | LOG #002 |
| D-13 | Duyệt UI/UX trực quan TRƯỚC khi code Phase 1 | 2026-12-08 | LOG #002 |
| D-14 | Bộ kiểm thử lịch âm ĐỘC LẬP với dữ liệu tham chiếu ngoài thuật toán tự viết | 2026-12-08 | LOG #002 |

## 4. Nhật ký trao đổi ND ↔ AGENT

### LOG #001 — 2026-12-08

**Người gửi:** ND

**Loại tương tác:** Requirement

**Nội dung từ ND:**
- Đọc `App_Lich_Viet.md` (master prompt v2.0).
- Yêu cầu: đọc file, báo cáo hiểu biết, lên kế hoạch thực hiện.

**Phản hồi và phân tích của Agent:**
- Thư mục dự án còn trống (chỉ có `App_Lich_Viet.md`) → đây là dự án khởi tạo mới, không có mã nguồn cũ cần bảo toàn.
- Kiểm tra môi trường: git 2.54.0 ✓, GitHub CLI 2.91.0 ✓, đã đăng nhập `huyhoanghp` (scope: repo, gist, read:org) ✓.
- Danh sách repo hiện có KHÔNG có repo cho dự án này → cần tạo repo mới (private theo nguyên tắc).
- Lập báo cáo hiểu biết + kiến trúc + kế hoạch 8 phase (0→7), dừng chờ ND duyệt trước khi viết code lớn.

**Quyết định cuối cùng:** Chờ ND review & phê duyệt walkthrough Phase 0.

**Ảnh hưởng đến dự án:** Toàn bộ — xác định nền móng kiến trúc, tech stack, cấu trúc repo, lộ trình.

**Trạng thái:** IMPLEMENTED

### LOG #002 — 2026-12-08

**Người gửi:** ND

**Loại tương tác:** Approval + Adjusted Requirement

**Nội dung từ ND:**
- Phê duyệt định hướng kiến trúc và kế hoạch phát triển, với điều chỉnh:
  1. Tech stack: React + TypeScript + Vite + Dexie; dùng **React 19.x stable mới nhất**, không mặc định React 18; ưu tiên kiến trúc module hóa.
  2. Repository `lich-viet-pro`, visibility **PUBLIC**, GitHub Pages + Actions; tuyệt đối không đưa token/secret/dữ liệu cá nhân vào repo; `chat_lich_viet.md` phải làm sạch, chỉ lưu thông tin dự án.
  3. Google OAuth cấu hình ở Phase 4; thiếu Client ID không được ảnh hưởng phase trước; chuẩn bị kiến trúc sync hai chiều ngay từ đầu.
  4. Trước Phase 1: (A) trình bày thiết kế UI/UX trực quan để duyệt trước khi code; (B) phân tích đầy đủ App_Lich_Viet.md đưa vào đặc tả; (C) bộ kiểm thử lịch âm độc lập; (D) Backup/Restore + migration thiết kế từ đầu; (E) nguyên tắc bảo vệ dữ liệu + xử lý xung đột; (F) phân biệt rõ đã code / đã chạy / đã test / đã nghiệm thu.
- Tiếp tục quy trình THINK → PLAN → REVIEW → APPROVAL → IMPLEMENT → TEST → REPORT.
- Hoàn thành thiết kế UI/UX + kế hoạch chi tiết Phase 1 → DỪNG chờ duyệt. Chưa triển khai mã nguồn Phase 1 trước khi duyệt thiết kế.

**Phản hồi và phân tích của Agent:**
- Xác nhận các điều chỉnh. Kiểm tra phiên bản stable tại thời điểm hiện tại: React 19.3.1, Vite 8.4.2, Dexie 4.4.7, TypeScript 7.0.2, vite-plugin-pwa 2.0.0 (sẽ chốt lại khi scaffold).
- Ghi nhận repository PUBLIC → nâng cường độ kiểm tra nội dung trước mọi commit/push (secret scan, làm sạch log).
- Cập nhật bảng quyết định D-10…D-14 và các ADR.
- Soạn bộ thiết kế UI/UX trực quan (spec + prototype HTML xem được bằng trình duyệt) + kế hoạch chi tiết Phase 1 → trình duyệt chờ phê duyệt.

**Quyết định cuối cùng:** ND phê duyệt kiến trúc có điều chỉnh; UI/UX + kế hoạch Phase 1 là cột mốc duyệt tiếp theo.

**Ảnh hưởng đến dự án:** Toàn bộ phase; ADR-001…005; quy trình nghiệm thu bổ sung thang mức độ tính năng.

**Trạng thái:** IMPLEMENTED

### LOG #003 — 2026-12-08

**Người gửi:** Agent

**Loại tương tác:** Report

**Nội dung:** Bàn giao bộ thiết kế UI/UX + kế hoạch chi tiết Phase 1 + phương án các yêu cầu bổ sung (C/D/E/F):
- `docs/UI_UX_DESIGN.md` — đặc tả chính thức: design tokens (light/dark, 8 màu chủ đạo), typography (Be Vietnam Pro tự host cho tiếng Việt), spacing, điều hướng (bottom nav 5 tab + FAB), 9 màn hình, hệ thống trạng thái sync/reminder, checklist nghiệm thu U-01…U-10.
- `design/ui_preview.html` — prototype trực quan 8 khung điện thoại: Dashboard, Month, Day, Event Editor (âm/dương + quy tắc 30→29 + preview occurrence), Event Detail, Tasks, Settings, Conflict + banner nhắc; kèm dark theme.
- Kế hoạch chi tiết Phase 1: 12 task (P1-01…P1-12) + tiêu chí nghiệm thu.
- Yêu cầu C: kế hoạch bộ test lịch âm độc lập (dữ liệu tham chiếu ngoài + tính chất bất biến).
- Yêu cầu D: thiết kế Backup/Restore + migration (JSON version, checksum, backup tự động trước migration).
- Yêu cầu E: nguyên tắc bảo vệ dữ liệu (write-DB-first, atomic, dirty state, không ghi đè âm thầm).
- Yêu cầu F: thang mức độ tính năng CODED → RUNNING → TESTED → ACCEPTED kèm bằng chứng bắt buộc.

**Quyết định cuối cùng:** Chờ ND duyệt UI/UX + Phase 1 plan.

**Ảnh hưởng đến dự án:** Phase 1 trở đi — mọi component bám theo design tokens; DB schema v1 có sẵn cột backup/migration.

**Trạng thái:** APPROVED (LOG #004)

### LOG #004 — 2026-12-08

**Người gửi:** ND

**Loại tương tác:** Approval

**Nội dung từ ND:**
- "Duyệt phase 1" — phê duyệt thiết kế UI/UX và kế hoạch chi tiết Phase 1.

**Phản hồi và phân tích của Agent:**
- Triển khai Phase 1 theo 12 task đã duyệt (P1-01…P1-12): scaffold, tokens, i18n, DB schema v1 + migration + auto-backup, app shell, settings, PWA, backup/export/import, kiểm thử, tạo repo public + deploy Pages.
- FAB tạo sự kiện sẽ được bổ sung ở Phase 3 (khi có Event Editor) để tránh nút giả vi phạm nguyên tắc "không tạo nút giả".
- Các trang Calendar/Agenda/Tasks ở Phase 1 là skeleton có nhãn rõ "chưa triển khai", không mô phỏng chức năng.

**Quyết định cuối cùng:** Phase 1 được duyệt, tiến hành IMPLEMENT → TEST → REPORT.

**Ảnh hưởng đến dự án:** P1-01…P1-12; tạo repo GitHub `lich-viet-pro` (public); deploy GitHub Pages lần đầu.

**Trạng thái:** IMPLEMENTED

### LOG #005 — 2026-12-08

**Người gửi:** ND

**Loại tương tác:** Approval

**Nội dung từ ND:**
- "Duyệt phase 2" — nghiệm thu Phase 1 và phê duyệt triển khai Phase 2.

**Phản hồi và phân tích của Agent:**
- Phase 1 chuyển trạng thái **ACCEPTED** (ND đã xác nhận qua phê duyệt Phase 2).
- Triển khai Phase 2: Calendar & Lunar Engine — Month/Day/Week/Year view, lịch âm Hồ Ngọc Đức UTC+7, Can Chi, tiết khí, ngày lễ VN; **bộ test lịch âm độc lập** (fixtures Tết/Trung thu/Giỗ tổ/tháng nhuận/tiết khí từ dữ liệu công bố + invariant tests) theo yêu cầu D-14.
- Dashboard sẽ dùng Lunar Engine thật thay cho ghi chú placeholder.

**Quyết định cuối cùng:** Phase 2 IMPLEMENT → TEST → REPORT.

**Ảnh hưởng đến dự án:** `src/engines/lunar/*`, `src/features/calendar/*`, Dashboard, i18n mở rộng, settings lịch âm có tác dụng thật.

**Trạng thái:** IMPLEMENTED

### LOG #006 — 2026-12-08

**Người gửi:** AGENT

**Loại tương tác:** Report

**Nội dung từ AGENT:**
- Báo cáo hoàn thành Phase 2 (kỹ thuật + kiểm thử), chờ ND nghiệm thu.
- **Lunar Engine** (`src/engines/lunar/`, thuật toán Hồ Ngọc Đức public domain, UTC+7): JD, thiên văn sóc (Meeus rút gọn), solar↔lunar, tháng nhuận (kể cả ca đặc biệt tháng 11 nhuận Quý Sửu 2033), Can Chi năm/tháng/ngày (2 mốc độc lập 1949-10-01 Giáp Tý ⟺ 2000-01-01 Mậu Ngọ), 24 tiết khí, 23 ngày lễ VN (dương + âm, nhảy cóc tháng nhuận, Giao thừa 29/30).
- **4 views** + view switcher + swipe: Month (grid 6×7, âm nhỏ trong ô, mùng 1 tên tháng Giêng…, rằm đậm, lễ đỏ, ring hôm nay, chọn ô), Day (âm + Can Chi ngày/tháng/năm + tiết khí + lễ + timeline trống trung thực), Week (7 dòng, tap → Day), Year (12 mini-month, tap → Month).
- **Settings lịch âm có tác dụng thật:** showLunar, showHolidays, showWeekNumbers, weekStart, defaultCalendarView.
- **Dashboard** dùng dữ liệu thật: âm lịch + Can Chi + tiết khí + lễ gần nhất (nextMajorHoliday).
- **i18n:** +45 keys (views, lễ 24 tên VI/EN, dashboard).
- **Bộ test lịch âm độc lập (D-14):** fixtures từ dữ liệu công bố (Tết 2010–2030, Trung Thu, Giỗ tổ, nhuận 2020/2023/2025/2028, tiết khí 2024–2025, độ dài năm) + 7 invariant test quét 1900–2100 + đối chiếu chéo sóc với thư viện thiên văn độc lập `astronomia` (Meeus đầy đủ): sai lệch tối đa **2,67 phút** trên toàn dải 1900–2100.
- Sửa 5 lỗi phát hiện nhờ bộ test (jdToDate thiếu chia nguyên /4, lunar2Solar fail tháng 11 nhuận 2033, lunarMonthLength sai tháng có nhuận, tiết khí nhầm chỉ số 11/23, Đông chí vắt năm) và **sửa 4 dữ liệu fixture** sau khi đối chiếu thiên văn (Tết 2030 = 02/02 theo giờ VN — TQ 03/02; Giỗ tổ 2017 = 06/04; mùng 1 nhuận 6/2025 = 25/07; năm 2026 dài 354 ngày; bổ sung nhuận 5/2028).
- Kết quả: **30/30 unit PASS, 7/7 live Playwright PASS**, lint 0 error, build ✓, deploy #2 ✓.

**Quyết định chờ ND:** Nghiệm thu Phase 2 (dùng thử views + kiểm tra dữ liệu lịch âm) → duyệt Phase 3.

**Trạng thái:** REPORTED

### LOG #007 — 2026-12-08

**Người gửi:** ND

**Loại tương tác:** Approval

**Nội dung từ ND:**
- "Duyệt" — nghiệm thu Phase 2 (Calendar & Lunar Engine).

**Phản hồi và phân tích của Agent:**
- Phase 2 chuyển trạng thái **ACCEPTED**.
- Triển khai Phase 3 (Event & Reminder) theo đặc tả App_Lich_Viet.md §IX–XI + Phase 3 checklist:
  - Recurrence dương lịch (hằng ngày/tuần/tháng/năm, mỗi N lần, kết thúc UNTIL/COUNT, BYDAY).
  - Recurrence âm lịch (ngày âm cụ thể/năm/tháng; chính sách tháng nhuận regular_only/leap_only/both; ngày 30 → last_day/skip) — ADR-005.
  - Event Exceptions (hủy/sửa một lần xuất hiện), sửa/xóa một lần hoặc toàn bộ chuỗi, có xác nhận.
  - Reminder Engine: nhiều mốc nhắc, hàng đợi job, chống trùng, snooze, phục hồi sau restart, xử lý quá hạn; trung thực về giới hạn PWA tĩnh (D-08): nhắc khi app mở + khi mở lại phát hiện mốc quá hạn + Browser Notification khi được cấp quyền.
  - Mẫu sự kiện, To-do cơ bản (Tasks), Agenda.
- FAB tạo sự kiện bổ sung ở phase này (giải quyết KI-002).

**Quyết định cuối cùng:** Phase 3 IMPLEMENT → TEST → REPORT.

**Ảnh hưởng đến dự án:** `src/engines/recurrence/*`, `src/features/events/*`, `src/features/reminders/*`, `src/features/tasks/*`, views + Dashboard + Agenda nối sự kiện, i18n, CSS.

**Trạng thái:** IMPLEMENTED

### LOG #008 — 2026-12-08

**Người gửi:** Agent

**Loại tương tác:** Report

**Nội dung gửi ND:**
- Phase 3 (Event & Reminder) hoàn thành, deploy #3 live.
- Bàn giao:
  - Tạo/sửa/xóa sự kiện: đơn + chuỗi lặp dương (ngày/tuần/tháng/năm, mỗi N lần, BYDAY, UNTIL, COUNT) và âm lịch (một ngày âm/hằng năm/hằng tháng, chính sách tháng nhuận §9.4, ngày 30 §9.5).
  - Sửa/xóa một lần xuất hiện hoặc toàn bộ chuỗi, có xác nhận; hủy một ngày không xóa nhầm chuỗi.
  - Reminder Engine: nhiều mốc nhắc (đúng giờ → 3 ngày trước + tùy chỉnh), chống trùng (id deterministic), snooze 10 phút, phục hồi quá hạn khi mở lại app, quá hạn > 7 ngày tự dismissed, NotificationHistory.
  - **Trung thực D-08:** nhắc khi app mở + khi mở lại; Browser Notification khi được cấp quyền (Cài đặt → Thông báo); KHÔNG nhắc khi PWA đóng hoàn toàn (không có máy chủ push) — đã ghi rõ trong Cài đặt và README. Sau Phase 4, sự kiện sync Google dùng reminder của Google.
  - FAB tạo sự kiện (KI-002 CLOSED), 4 mẫu sự kiện, To-do cơ bản (Tasks), Agenda 30 ngày.
- Kiểm thử: 60/60 unit PASS (15 recurrence mới + 10 event service + 5 reminder + 30 cũ), 15/15 live PASS (EVT-LIVE-01..08 + CAL-TEST regression 7/7).
- Deploy #3: GitHub Actions run ✓ — https://huyhoanghp.github.io/lich-viet-pro/

**Rủi ro:** KI-006 (sửa "từ lần hiện tại trở đi" hoãn Phase 4); reminder phụ thuộc tab/app mở (đã ghi trung thực).

**Quyết định chờ ND:** Nghiệm thu Phase 3 (tạo sự kiện lặp âm/dương, nhắc, Tasks) → duyệt Phase 4 (Google OAuth + two-way sync).

**Trạng thái:** REPORTED

### LOG #009 — 2026-12-08

**Người gửi:** Agent

**Loại tương tác:** Report (Phase 3.5 — UI Polish & Tools)

**Nội dung gửi ND:**
- Triển khai xong 7 yêu cầu điều chỉnh UI của ND (kèm 7 ảnh):
  1. **+2 cỡ chữ** — Settings: Nhỏ/Vừa/Lớn/Rất lớn/Cực lớn (19px / 20.5px), áp dụng qua design token.
  2. **Form tạo sự kiện** — caption trên mỗi ô nhập (giống Google Calendar), đúng thứ tự: Tiêu đề → Loại lịch → Thời gian → Lặp → Nhắc → Tùy chọn.
  3. **Bỏ popup select native Android** — thay bằng `PickerSheet` (bottom-sheet cuộn được, dấu ✓ lựa chọn hiện tại) cho TOÀN BỘ dropdown: loại lặp, tần suất tùy chỉnh, tháng thứ N, kết thúc lặp, loại âm lịch, chính sách nhuận, ngày 30.
  4. **Đủ lựa chọn lặp như Google Calendar** — Không lặp / Hằng ngày / Thứ Hai–Thứ Sáu / Hằng tuần (mỗi thứ) / Hằng tháng (thứ N của tháng: tuần 1–4 + tuần cuối) / Hằng tháng (cùng ngày) / Hằng năm / Tùy chỉnh (tần suất + khoảng cách N + BYDAY + kết thúc UNTIL/COUNT). Engine `solar.ts` thêm `monthlyMode: 'nthWeekday'` + `nthWeek` (1–5), 3 test mới (EVT-SOL-09/10/11).
  5. **Click ngày ở Tháng → panel chi tiết bên dưới** (ảnh 6): thứ/ngày đầy đủ + âm lịch + danh sách sự kiện, chạm sự kiện → chi tiết.
  6. **Vuốt Tháng↔Tuần** (ảnh 7): vuốt lên / núm handle → view Tuần; vuốt xuống ở Tuần → về Tháng. Ô tháng hiển thị **chip sự kiện** (≤2 chip + "+N khác", màu theo sự kiện, chạm chip → chi tiết) thay cho chấm tròn.
  7. **Trang Tìm kiếm & Tiện ích** (`/tools`, nút 🔍 ở Lịch): (a) Tìm sự kiện ±12 tháng (gồm occurrence của chuỗi lặp âm/dương) + tìm việc cần làm; (b) Đến ngày — chuyển Lịch tới ngày bất kỳ; (c) Tính khoảng ngày — số ngày/tuần, tùy chọn tính cả ngày cuối; (d) Đổi âm↔dương — kèm Can Chi ngày.
- Kiểm thử: **63/63 unit** PASS (3 test recurrence mới) + live **23/23 PASS** (Phase 3.5 8/8 + Phase 3 8/8 + Phase 2 7/7 regression).
- Lint 0 error (eslint root như CI), `tsc -b` sạch, build ✓, PWA precache ✓.
- Deploy #4: GitHub Actions (chi tiết §8).

**Rủi ro:** không mới; KI-001/003/004/005/006 giữ nguyên trạng thái.

**Quyết định chờ ND:** Nghiệm thu Phase 3.5 trên thiết bị → duyệt Phase 4 (Google sync).

**Trạng thái:** REPORTED

### LOG #010 — 2026-12-08

**Người gửi:** Agent

**Loại tương tác:** Report (Phase 3.6 — Sửa 5 lỗi ND + tự audit)

**Nội dung gửi ND:**
- Xử lý xong 5 phản hồi (kèm hình 6–10):
  1. **Tab Tuần xô lệch khi vuốt ngang** (hình 8): (a) gốc rễ thật do `.week-row { width:100% }` + margin card 1rem×2 → thẻ rộng hơn màn hình 32px (tồn tại từ Phase 2, font lớn thấy rõ); (b) thêm `touch-action: pan-y` + `overflow-x: hidden` cho view có vuốt; (c) `html/body overflow-x: hidden` chặn tràn ngang toàn cục. Audit AUD-04: 3 lần vuốt liên tiếp → 0/7 dòng tràn.
  2. **Hiểu lại vuốt Tháng (hình 6/7)** — làm đúng ý mới: **3 trạng thái**: *co gọn* (mặc định, mỗi tuần 1 dòng, chấm màu — hình 6) → *vuốt nhẹ xuống* = **giãn** (ô cao, chip tên sự kiện — hình 7) → *vuốt lên* từ giãn = co gọn; *vuốt lên* từ co gọn = **co còn 1 dòng** (7 ngày tuần đang chọn nằm ngang) → *vuốt nhẹ xuống* từ 1 dòng = giãn lại. Núm handle chạm được ở mọi trạng thái; ở trạng thái 1 dòng, nút ‹ › chuyển theo tuần.
  3. **Dark mode mờ/khó đọc** (hình 9): tìm ra **gốc rễ** — app.css dùng tên biến `--text/--text-sub/--bg-card/--bg-subtle/--accent` không tồn tại trong tokens (chỉ có `--text-1/--surface/...`) → mọi chỗ dùng biến "ma" luôn rơi về fallback màu SÁNG kể cả dark. Fix bằng alias trong tokens.css (tự theo theme cả 3 cơ chế light/dark/system) + `color-scheme: dark` cho control native + `.input` style thống nhất theo token + xóa 2 block dark-hardcode thừa. Audit AUD-02: tương phản picker label = **14.58:1** (chuẩn WCAG AA ≥ 4.5).
  4. **Lặp tùy chỉnh hiện dạng mã**: 3 chỗ dựng key i18n động sai (`event.customFreqDaily` — key thật là `customFreqDay`) → hiển thị nguyên văn "event.customFreqDaily". Fix bằng helper `freqKey()` + dòng tóm tắt custom dựng câu hoàn chỉnh ("Lặp lại mỗi 2 tuần vào Thứ Ba…"). Thêm script `check-i18n-keys.cjs` quét toàn bộ key t()/động — 0 key thiếu.
  5. **Tools sai lệch khi chữ lớn** (hình 10): do `.seg` tab không co được → tràn ngang → trang bị cuộn ngang lệch trái. Fix `flex-wrap` + `min-width:0` + text-ellipsis + overflow-x hidden. Audit AUD-03: cỡ Cực lớn → 0px tràn.
- **Tự audit phát hiện thêm & đã xử lý:** (1) `.week-row` tràn 32px (nêu trên — lỗi ẩn từ Phase 2); (2) alias biến thiếu ở tokens; (3) 3 màu hard-code `#dc2626`/`#cbd5e1` → đổi sang token (dark đúng); (4) `useSwipe` mất trạng thái khi re-render (dùng object thường → chuyển `useRef`); (5) script test cũ còn selector dots/chips lệch UI mới.
- Kiểm thử: **63/63 unit + 30/30 live** (10 pw-phase35 + 8 pw-phase3 + 7 pw-phase2 + 5 audit mới `pw-audit36.cjs`) PASS; tsc/eslint/build sạch.
- Deploy #5 (chi tiết §8).

**Rủi ro:** không mới. Vuốt dọc trên lưới Tháng chặn cuộn trang từ lưới (`touch-action: none`) — cuộn trang thực hiện bằng khu panel/danh sách bên dưới.

**Quyết định chờ ND:** Nghiệm thu Phase 3.6 → duyệt Phase 4.

**Trạng thái:** REPORTED

### LOG #011 — 2026-12-08

**Người gửi:** ND

**Loại tương tác:** Phản hồi nghiệm thu + chỉ đạo

**Nội dung ND:**
- Thao tác vuốt chưa thoả mãn ND (nhưng tạm duyệt nghiệm thu các Phase 3/3.5/3.6).
- Chỉ đạo: tiếp tục **Phase 4** (Google Calendar two-way sync).

**Xử lý của Agent:**
- Ghi nhận KI-007 (vuốt chưa thoả mãn — cải thiện ở giai đoạn polish tiếp theo; hiện có: 3 trạng thái co/giãn hoạt động đúng logic, chưa mượt theo ý ND).
- Trạng thái nghiệm thu Phase 3/3.5/3.6 → **ACCEPTED (tạm duyệt)**.
- Bắt đầu Phase 4: THINK → PLAN → chờ ND duyệt kế hoạch (LOG #012).

**Trạng thái:** ACKNOWLEDGED

### LOG #012 — 2026-12-08

**Người gửi:** ND

**Loại tương tác:** Phê duyệt kế hoạch Phase 4

**Nội dung ND:**
- Duyệt toàn bộ kế hoạch Phase 4 (12 task P4-01…P4-12) không chỉnh sửa.
- ND **chưa có Google Client ID** — yêu cầu hướng dẫn tạo từng bước; phần tích hợp thật xem là BLOCKED, implement với mock trước.

**Xử lý của Agent:**
- Ghi nhận phê duyệt; Phase 4 vào IMPLEMENT theo kế hoạch.
- Đã cung cấp hướng dẫn tạo OAuth Client ID (Google Cloud Console → project → OAuth consent screen (External + test user) → Credentials → OAuth Client ID Web, origins `https://huyhoanghp.github.io` + `http://localhost:4173`) — ND tự thao tác vì lý do bảo mật (không đưa secret/tài khoản qua agent).

**Trạng thái:** ACKNOWLEDGED

### LOG #013 — 2026-12-08

**Người gửi:** Agent

**Loại tương tác:** Báo cáo hoàn thành Phase 4

**Nội dung:**
- Hoàn thành 12/12 task Phase 4 (chi tiết ở §5 — PHASE 4): gis/googleApi/mapping/materialize/rrule/syncEngine (pull + queue + conflict), UI Cài đặt nhóm Google (GoogleSyncSection), badge sự kiện, auto-sync AppShell, i18n.
- Kiểm thử: unit 83/83 PASS (20 test mới cho sync), E2E Phase 4 9/9 PASS (GIS/fetch stub), regression 8/8 + 10/10 + 5/5 PASS; tsc/eslint/i18n/build PASS.
- Version 0.9.0; deploy #6 (github.io).
- **BLOCKED (cần ND):** tạo Google OAuth Client ID theo hướng dẫn LOG #012 rồi dán vào Cài đặt → Google để chạy sync thật.
- Lưu ý: trong quá trình code có 1 lần vi phạm quy trình (dùng PowerShell Set-Content sửa syncEngine.ts gây mojibake) — đã phát hiện và viết lại file bằng write tool, chạy lại tsc/eslint/test toàn bộ PASS.

**Trạng thái:** REPORTED — chờ ND nghiệm thu

### LOG #014 — 2026-12-09

**Người gửi:** Agent

**Loại tương tác:** Báo cáo kiểm thử Google Sync THẬT thành công (Phase 4 — P4-13 bổ sung)

**Bối cảnh:** ND giao quyền Agent tự thực hiện toàn bộ cấu hình Google ("ND giao quyền bạn tự thực hiện") và yêu cầu tiếp tục đến khi hoàn thành. Agent đã:
- Vận hành Chrome qua CDP (profile tạm `gchrome-profile` — Chrome 158 chặn remote-debugging trên profile mặc định) với tài khoản Google của ND đã đăng nhập sẵn.
- Sửa cấu hình OAuth Client `597092662200-lj5c…` trên Cloud Console: đăng ký đúng 2 origins (`http://localhost:4173`, `https://huyhoanghp.github.io`) — trước đó gây `origin_mismatch`.
- Đăng ký test user `huyhoanghp@gmail.com` trên trang Audience (app đang ở chế độ Testing) — trước đó gây `access_denied` (Test users = 0).

**Kết quả LIVE GOOGLE SYNC TEST — 9/9 PASS (token thật, tài khoản thật, không stub):**

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| LIVE-0 | Kết nối Google: chooser → consent → Allow | PASS | pill ON, token thật |
| LIVE-1a | Full pull lần đầu: nextSyncToken thật | PASS | `CP-d0O30xZgD…` (lịch chính) |
| LIVE-1b | Pull 12 sự kiện Google về DB + queue rỗng | PASS | googleEvents=12, queue=0 |
| LIVE-2a | Push sự kiện local lên Google | PASS | synced, dirty=false, queue=0 |
| LIVE-2b | Mapping có Google Event ID | PASS | `5mip7fbglio8e4p213446d2uhs` |
| LIVE-3 | Đọc lại trên Google (GET by ID) | PASS | summary + `2026-12-09T09:00:00+07:00`, Google gán `timeZone: Asia/Ho_Chi_Minh` |
| LIVE-4 | Sync lại không nhân bản (idempotent) | PASS | mappings 15→15, queue=0 |
| LIVE-5 | Xóa sự kiện + queue rỗng | PASS | soft-delete local, queue=0 |
| LIVE-6 | Google xác nhận đã xóa | PASS | status `cancelled` (Google soft-delete — không phải 404) |

**2 lỗi thật phát hiện nhờ live test (mock không bắt được) — đã sửa + deploy:**
1. `bbca336` — `toRfc3339()`: app gửi `dateTime` kiểu `2026-12-09T09:00:00` thiếu offset múi giờ → Google 400. Fix: bù `+07:00` theo thiết bị (SYNC-11).
2. `479c5d2` — tiếp tục 400 (`Bad Request` generic): app lưu giờ `HH:mm` → gửi `09:00+07:00` **thiếu giây**, Google bắt buộc RFC3339 có giây. Fix: `toRfc3339` bù `:00`. Chẩn đoán qua CDP Network capture (request body + response thật).
- Sau 2 fix: unit 84/84 PASS (SYNC-11 mở rộng), E2E regression toàn bộ PASS (P4 9/9, P3 8/8, P3.5 10/10, audit 5/5). Deploys #7 + #8 live (bundle `index-C9a8ZvWH.js`).

**Vận hành & dọn dẹp:** đã khôi phục Chrome thường cho ND (không còn debug port), đóng preview server; dữ liệu test đã xóa sạch khỏi Google Calendar (LIVE-6 xác nhận cancelled) và khỏi DB local (cleanup trước test).

**Vi phạm quy trình (tự khai báo):** trong phiên này Agent dùng PowerShell `Set-Content` sửa `package.json` (chỉ version 0.9.1) — gây mojibake hiển thị ở console nhưng git diff xác nhận file UTF-8 nguyên vẹn; không cần khôi phục. Quy tắc "chỉ dùng edit/write tool cho file source" vẫn được nhắc lại cho các lần sau.

**Trạng thái:** REPORTED — Phase 4 nghiệm thu kỹ thuật đầy đủ (kể cả sync thật). Chờ ND nghiệm thu chính thức → Phase 5.

### LOG #015 — 2026-12-09

**Người gửi:** ND

**Loại tương tác:** Phản hồi sau khi chạy thử trên điện thoại thật (2 ảnh kèm: Google Calendar app + Lịch Việt)

**Nội dung ND (4 vấn đề):**
1. **Dữ liệu:** app chưa đồng bộ hoàn toàn với Google (ảnh 1 — Google Calendar: ngày 9/12 chỉ có "Sinh nhật của Bố" + 1 task + 2 "LVP net probe"; ảnh 2 — Lịch Việt: có thêm Hợp, Re, Read, Sinh nhật Bố, Test, Tet tại 9:00 — không thấy trên Google).
2. **Vuốt/cảm ứng không ổn định:** khung nhận cảm ứng chỉ quanh khu vực hiển thị dưới cùng hoặc khu vực dấu "+" — khó trải nghiệm.
3. **Thông báo lặp:** mỗi lần mở app thông báo hiện lại che màn hình dù đã đóng lần trước.
4. **Vuốt giãn lịch tháng:** chỉ cho phép giãn theo chiều dọc, không phá bố cục ngang của từng ô; nội dung sự kiện không nhất thiết hiện toàn bộ trong ô tháng.

**Xử lý của Agent:** yêu cầu phân tích nguyên nhân + phương án + ghi bài học → đã thực hiện, xem LOG #016.

**Trạng thái:** ACKNOWLEDGED

### LOG #016 — 2026-12-09

**Người gửi:** Agent

**Loại tương tác:** Báo cáo Phase 4.1 — xử lý 4 phản hồi ND (v0.9.2, deploy #9)

**Phân tích nguyên nhân gốc (rút ra từ code + ảnh ND gửi):**

| # | Hiện tượng | Nguyên nhân gốc |
|---|---|---|
| V1 | Sự kiện local không có trên Google | (a) `drainQueue` XÓA queue item sau 5 lần lỗi 4xx → sự kiện kẹt `failed`, không bao giờ được thử lại; (b) app chỉ sync khi MỞ app — ND tạo sự kiện mới → không có gì đẩy ngay; (c) 2 "LVP net probe" trùng là của Agent (script debug chạy 2 lần — đã dọn) |
| V2 | Vuốt chỉ ăn ở vùng dưới | `useSwipe` chỉ đo touchstart→touchend: trình duyệt mobile gửi `touchcancel` khi bắt đầu cuộn → cử chỉ mất; swipe handler gắn riêng từng view (grid/week/day) — panel + khoảng trống không có;Phase 3.6 nói "touch-action: none trên lưới" nhưng thực tế không đúng vị trí |
| V3 | Thông báo hiện lại mỗi lần mở app | `materializeReminderJobs` chạy mỗi lần mở app và `bulkPut` ĐÈ job đã `fired` về `pending` (id deterministic) → `fireDueJobs` bắn lại nhắc quá hạn (<7 ngày) → lặp vô hạn. Thêm: ReloadPrompt dismiss chỉ ẩn trong phiên — SW mới vẫn waiting → hiện lại mỗi lần mở |
| V4 | Giãn tháng phá bố cục ngang | CSS `.mode-expanded` đổi `align-items: stretch` + `text-align: left` cho số ngày/âm → trục ngang của ô bị đổi khi giãn |

**Đã sửa (commit `27de933`):**
- **V1:** `syncAll(token, {manual})` — quét sự kiện `dirty` đưa lại vào queue (khôi phục op từ DB — nguồn sự thật); auto-sync KHÔNG retry `failed`, sync thủ công (Đồng bộ ngay) retry + reset attempts. `enqueueEvent` bắn hook `onQueueChanged` → `syncBridge.installAutoSync()`: debounce 6s → sync silent sau mỗi tạo/sửa/xóa (AppShell cài 1 lần).
- **V2:** `useSwipe` mới — kích NGAY trong `touchmove` khi vượt ngưỡng (không đợi touchend), khóa trục ±14px (vuốt chéo không kích 2 hướng), xử lý `touchcancel`; swipe zone THỐNG NHẤT `.cal-body` ở CalendarPage (lưới + panel + khoảng trống đều vuốt được); MonthView chuyển mode controlled; bỏ swipe riêng ở Day/WeekView (tránh kích đôi).
- **V3:** materialize GIỮ state cũ của job trùng id (fired/snoozed không bị reset); ReloadPrompt ghi nhớ dismiss 24h qua localStorage.
- **V4:** expanded giãn THUẦN DỌC — chỉ tăng min-height ô (4.6→4.9rem), bỏ stretch/text-align:left; chip vẫn 1 dòng ellipsis; 7 cột không đổi.

**Kiểm thử:** unit **87/87 PASS** (thêm SYNC-12: manual retry failed thành công + auto không retry; SYNC-13: dirty mất queue tự khôi phục; EVT-SVC-11: materialize giữ state fired/snoozed). E2E mới `scripts/pw-phase41.cjs` **12/12 PASS** (swipe panel/đổi tháng, swipe lưới, máy trạng thái co/giãn, expanded giữ bố cục ngang textAlign=center + 7 cột, chip ellipsis, tap vẫn chọn ngày, tuần đổi tuần + vuốt về tháng). Regression toàn bộ: pw-phase2 7/7, pw-phase3 8/8, pw-phase35 10/10, pw-phase4 9/9, pw-audit36 5/5. tsc/eslint (0 error)/build PASS. Version 0.9.2 + version trong Cài đặt đọc từ package.json lúc build (`__APP_VERSION__` — hết lệch số).

**BÀI HỌC (ghi theo yêu cầu ND):**
1. **"Silent" phải silent thật:** auto-sync/auto-check KHÔNG được toast; trạng thái thể hiện qua pill/lastSync. Toast chỉ dành cho hành vi ND chủ động.
2. **Materialize idempotent phải giữ state runtime:** rebuild bản ghi bằng `put` đè state (fired→pending) = mất tiến trình + lặp hiệu ứng vô hạn. Luôn đọc bản ghi cũ, giữ state khi id trùng.
3. **Queue không phải nguồn sự thật:** DB (`events.dirty`) mới là. Sync phải khôi phục op từ trạng thái nguồn — queue chỉ là tối ưu hóa; mất item không được phép mất dữ liệu.
4. **Vùng nhận cử chỉ = toàn bộ vùng nhìn thấy:** gắn handler theo view là sai cấu trúc — gắn ở container thân trang. Và kích cử chỉ trong `touchmove` (touchend không đảm bảo — browser mobile hủy bằng touchcancel khi cuộn).
5. **Giãn/co chỉ được tác động 1 trục:** đổi chiều cao, không đụng bố cục ngang — trục còn lại phải bất biến.
6. **83 test stub không thay được thiết bị thật:** cả 4 lỗi trên đều chỉ xuất hiện khi ND chạy thử thật (touchcancel, re-materialize, SW waiting, loop đời thực). Sau mỗi phase có tương tác cảm ứng/sync, cần vòng "ND chạy thử máy thật" trước khi coi là hoàn thành — đây là cổng nghiệm thu bắt buộc từ Phase 5.

**Trạng thái:** REPORTED — chờ ND chạy thử lại trên điện thoại (đặc biệt: vuốt mọi vị trí + thông báo không còn lặp + sự kiện cũ kẹt 'failed' sẽ tự lên Google ở lần "Đồng bộ ngay" đầu tiên) → nghiệm thu Phase 4.1.

### LOG #017 — 2026-12-09

**Người gửi:** ND

**Loại tương tác:** Kết quả chạy thử lại Phase 4.1 trên máy thật

**Nội dung ND:**
- **V1 (một nửa):** sự kiện ND nhập trên app ĐÃ lên Google lịch ✓; nhưng sự kiện từ Google lịch KHÔNG hiện trên app ✗.
- **V2–V4:** chưa xử lý xong — vẫn tồn tại lỗi cũ (vuốt bất ổn, thông báo lặp, giãn tháng phá ngang).
- Yêu cầu: phân tích đánh giá, báo cáo lại, đề xuất phương án xử lý — **chờ ND duyệt**.

**Trạng thái:** ACKNOWLEDGED — Agent phân tích, xem LOG #018.

### LOG #018 — 2026-12-09

**Người gửi:** Agent

**Loại tương tác:** Báo cáo phân tích lại + ĐỀ XUẤT phương án Phase 4.2 — **CHỜ ND DUYỆT, chưa sửa code**

**1. Xác minh khách quan trước khi phân tích:**
- Fetch trực tiếp live site: đang phục vụ bundle mới `index-CYLX7XV_.js`, có đầy đủ mã fix (`cal-body` swipe zone ✓, lock-axis ✓, `manual` syncAll ✓).
- Chạy lại E2E trên bundle mới: pw-phase41 12/12 + regression 39/39 PASS — 4 tình huống ND mô tả đều đúng hành vi mới trên bản mới.
- Kết luận sơ bộ: **các fix có trên live**, nhưng ND vẫn thấy lỗi cũ → khả năng cao máy ND đang chạy **bundle cũ** (PWA service worker precache giữ bản cũ cho đến khi được cập nhật).

**2. Phân tích từng kết quả ND báo:**

| # | ND báo | Phân tích |
|---|---|---|
| V1a | Sự kiện trên app → Google ✓ | Đường push hoạt động (mọi bundle gần đây đều có) |
| V1b | Google → app KHÔNG hiện ✗ | **Lỗi thật còn sót (không phụ thuộc bundle):** token GIS chỉ nằm trong `sessionStorage` (~1h). Khi Android giết tiến trình PWA rồi mở lại → sessionStorage RỖNG → `syncNowSilent()` thấy không có token cache → **trả null im lặng, KHÔNG pull** (`syncBridge.ts:67-68`). Auto-sync khi mở app vì thế là no-op sau mỗi lần cold start. ND chỉ pull được nếu tự bấm "Kết nối/Đồng bộ ngay" trong phiên đó. Cơ chế re-auth SILENT (GIS `prompt:''` — không popup khi đã cấp quyền) đã có sẵn nhưng `syncNowSilent` chưa dùng |
| V2–V4 | Lỗi cũ vẫn còn | Khớp chính xác hành vi **bundle cũ** (V3 toast lặp = bug materialize đã sửa; V2 swipe touchend cũ; V4 CSS cũ). Nghi ngờ chính: ND chưa nhận bản #9 vì (a) SW cũ precache giữ bundle cũ; (b) **lỗi thiết kế của chính fix 0.9.2**: ReloadPrompt cooldown 24h — nếu ND từng bấm ✕ (kể cả trước deploy #9), toast cập nhật bị ĐÈ 24h → không bao giờ được mời tải bản mới. Bản thân fix V3 đã "giết" kênh giao bản mới |

**3. ĐỀ XUẤT PHƯƠNG ÁN (Phase 4.2 — chờ duyệt):**

| Hạng mục | Nội dung | Lý do |
|---|---|---|
| P-1 (bắt buộc — sửa V1b) | `syncNowSilent`: khi có Client ID mà thiếu token → thử **re-auth SILENT** (GIS `prompt:''`, không popup; thất bại → trả null đúng nguyên tắc); gặp 401 giữa phiên → xóa token → re-auth silent 1 lần → retry pull | Pull tự động hoạt động sau mọi cold start; không popup tự nhiên (§VIII) |
| P-2 (bắt buộc — đưa fix đến ND) | PWA chuyển `registerType: 'autoUpdate'` + workbox `skipWaiting: true` (clientsClaim đã có): **bản mới tự kích hoạt ở lần mở app kế tiếp, ND không cần bấm gì**; ReloadPrompt giữ dạng toast thông tin nhỏ TỰ ẨN ~6s, bỏ cooldown 24h | Chấm dứt tình trạng ND kẹt bundle cũ; mọi deploy sau này đến ND tự động. Đánh đổi trung thực: nếu SW activate giữa phiên, app reload — dữ liệu nằm IndexedDB nên không mất |
| P-3 (minh bạch — giúp ND xác nhận) | Cài đặt → "Phiên bản" hiển thị `__APP_VERSION__` (đã có từ 0.9.2). Sau deploy: ND mở app → Cài đặt → phải thấy **0.9.3**; nếu không → hướng dẫn xử lý tăng dần: đóng hẳn app mở lại → xóa dữ liệu trang (mất cài đặt local, cần nhập lại Client ID + kết nối lại; có Backup/Restore) | Thước đo khách quan ND tự kiểm tra được |
| P-4 (kiểm chứng) | Thêm unit test SYNC-14 (cold start không token → silent re-auth → pull OK; silent fail → không popup); E2E pw-phase41 chạy lại trên bundle P-1/P-3 + kiểm tra SW auto-activate qua 2 lần nạp | Đóng vòng kiểm thử |

**Ước lượng:** P-1 + P-2 + P-4 ≈ 2 giờ làm + test; P-3 chỉ hướng dẫn.

**Kiến nghị duyệt:** ND duyệt P-1…P-4 → Agent triển khai + deploy + báo cáo. Nếu ND muốn xác nhận giả thuyết "đang chạy bundle cũ" trước: mở app → Cài đặt → "Phiên bản" — < 0.9.2 nghĩa là đúng chẩn đoán.

**Trạng thái:** PROPOSED — chờ ND duyệt.

### LOG #019 — 2026-12-09

**Người gửi:** ND

**Loại tương tác:** Duyệt phương án + thông tin xác minh

**Nội dung ND:**
- ND đang dùng phiên bản **0.9.2** (ảnh Cài đặt: "Phiên bản 0.9.2").
- **Duyệt** phương án Phase 4.2 (P-1…P-4).

**Trạng thái:** ACKNOWLEDGED — Agent triển khai, xem LOG #020.

### LOG #020 — 2026-12-09

**Người gửi:** Agent

**Loại tương tác:** Báo cáo Phase 4.2 (v0.9.3, deploy #11)

**Cập nhật phân tích (thông tin ND "đang chạy 0.9.2" BÁC giả thuyết bundle cũ):**

| # | Nguyên nhân thật trên bản 0.9.2 |
|---|---|
| V1b (pull) | Đúng như đề xuất: token `sessionStorage` mất khi cold start → `syncNowSilent` no-op (syncBridge.ts:67-68) |
| V2 (vuốt bất ổn) | **Lỗi thiết kế 0.9.2:** `.month-grid { touch-action: none }` CHẶN cuộn trang từ lưới → ND vuốt lên trên lưới (ý định cuộn xuống panel) bị hiểu là "co lịch" → cảm giác "cảm ứng chỉ ăn vùng dưới cùng". Gate theo vị trí cuộn chưa tồn tại |
| V3 (thông báo lặp) | Fix 0.9.2 còn **lỗ hổng snooze**: materialize giữ `state` nhưng RESET `fireAt` về lịch gốc → nhắc đã hoãn (snooze) bắn lại tức thì mỗi lần mở app/visibilitychange |
| V4 (giãn tháng) | 0.9.2 đã giãn thuần dọc (E2E P41-04 chứng minh textAlign=center, 7 cột đều) — có thể ND đánh giá từ trải nghiệm bản cũ; bản 0.9.3 + autoUpdate sẽ bảo đảm ND chạy đúng bản mới nhất để nghiệm thu lại |

**Đã triển khai (commit `c8d3249`, v0.9.3, deploy #11):**
- **P-1:** `syncNowSilent` — thiếu token → re-auth SILENT (GIS `prompt:''`, không popup, timeout 15s chống treo KI-011); 401 giữa phiên → xóa token → re-auth silent 1 lần → retry. Pull tự động hoạt động sau mọi cold start.
- **P-2:** PWA `registerType: 'autoUpdate'` + workbox `skipWaiting: true` — bản mới **tự kích hoạt**, không phụ thuộc ND bấm "Tải lại"; ReloadPrompt → toast thông báo 1.5s rồi tự reload trang (chỉ khi trang đã có SW cũ — lần cài đầu không reload). Bỏ cooldown 24h (lỗi thiết kế 0.9.2).
- **V2 (mới):** `.month-grid` → `touch-action: pan-y` (lưới được phép cuộn trang) + **gate dọc theo vị trí cuộn**: vuốt xuống = giãn CHỈ khi ở đỉnh trang; vuốt lên = co CHỈ khi ở đáy trang hoặc trang không cuộn; ở giữa trang = cuộn nội dung. Vuốt ngang đổi kỳ hoạt động ở mọi vị trí (không đổi).
- **V3 (mới):** materialize giữ cả `fireAt` của job SNOOZED (không còn đường bắn lại).
- **P-3:** version đọc từ package.json (đã có) — ND xác minh được.

**Kiểm thử:** unit **88/88 PASS** (thêm EVT-SVC-12: snooze giữ fireAt+snoozedUntil sau materialize). E2E pw-phase41 mở rộng **16/16 PASS** (thêm P41-09a trang cuộn được; P41-09 ở giữa trang vuốt lên = cuộn KHÔNG co lịch; P41-10 ở giữa trang vuốt ngang vẫn đổi tháng; P41-11 ở đỉnh vuốt xuống giãn). Regression: pw-phase2 7/7, pw-phase3 8/8, **pw-phase35 10/10** (đã cập nhật script theo gate mới: cuộn đáy trước khi vuốt lên — hành vi cũ của test "vuốt lên ở đỉnh" không còn đúng UX mới), pw-phase4 9/9, pw-audit36 5/5. tsc/eslint (0 error)/i18n/build PASS.

**Bài học bổ sung (B-7):** Giả thuyết phải được kiểm chứng bằng dữ liệu ND ("đang chạy 0.9.2") trước khi chốt — nếu không, sẽ sửa nhầm hướng. Và `touch-action: none` trên vùng lớn = lấy cuộn trang của ND làm giá cho cử chỉ app: cử chỉ dọc phải nhường cuộn theo vị trí (top/bottom gate).

**Trạng thái:** REPORTED — ND đóng hẳn app rồi mở lại (autoUpdate tự nhận bản 0.9.3; xác minh Cài đặt → "Phiên bản" = 0.9.3) → chạy thử lại: (1) vuốt lên/l xuống mọi vị trí: giữa trang = cuộn, đỉnh/đáy = giãn/co; (2) thông báo không lặp; (3) mở app → Google events tự pull về.

### LOG #021 — 2026-12-10

**Người gửi:** ND

**Loại tương tác:** Phản hồi nghiệm thu 0.9.3 (kèm 2 ảnh)

**Nội dung ND:**
1. **Vuốt chỉ ăn một vùng:** "chỉ khu vực hình chữ nhật (ND vẽ) là nhận cảm ứng vuốt, các khu vực khác không có" — hình chữ nhật vẽ ở DẢI DƯỚI CÙNG màn hình (trên bottom nav).
2. **Co/giãn lịch tháng vẫn phá vỡ kích thước ô lịch** (hình 2 — ảnh chế độ expanded với sự kiện thật pull từ Google).
3. Phiên bản đang nhận là **0.9.3** ✓ (autoUpdate hoạt động đúng).

**Trạng thái:** ACKNOWLEDGED — Agent phân tích, xem LOG #022.

### LOG #022 — 2026-12-10

**Người gửi:** Agent

**Loại tương tác:** Báo cáo Phase 4.3 (v0.9.4, deploy #12) — 2 lỗi còn lại của ND

**Phân tích nguyên nhân (lần này chắc chắn vì có ảnh lỗi của ND):**

| # | Nguyên nhân thật trên 0.9.3 |
|---|---|
| V4 (lệch ô lịch) | **Ảnh ND lộ ra lỗi chưa từng bắt được: các CỘT lưới lệch nhau** — ô có chip tên dài bị đẩy rộng ("International New Year's Eve"…), ô trống bị bóp. Gốc: `.cal-row { repeat(7, 1fr) }` — CSS `1fr` = `minmax(auto, 1fr)`, chip `white-space: nowrap` có min-content = độ dài toàn bộ tên → cột chứa chip không thể co xuống dưới nội dung → phá vỡ đều cột. E2E cũ không bắt được vì dữ liệu test không có sự kiện tên dài |
| V2 (vùng chết vuốt) | Trang vẫn cuộn theo tài liệu + `touch-action: pan-y`: ngón vuốt ngang trên máy thật gần như luôn kèm drift dọc >slop trình duyệt (~10px) TRƯỚC khi đạt ngưỡng khóa trục 14px → trình duyệt chiếm cử chỉ để cuộn trang → `touchcancel` → swipe chết. Chỉ khu vực ĐÁY trang (hết vùng cuộn — đúng hình chữ nhật ND vẽ) drift không tạo được cuộn → swipe sống sót. Khớp 100% phản hồi |
| Phát hiện ngầm | YearView có `useSwipe` riêng + swipe cấp trang → **double-fire**: vuốt ngang ở view Năm bị nhảy 2 năm |

**Đã triển khai Phase 4.3 (v0.9.4):**
1. **V4:** `.cal-row` → `repeat(7, minmax(0, 1fr))` (+ cột số tuần `minmax(1.1rem, 1.4rem)`); `.cal-day/.event-chips/.event-chip { min-width: 0 }` — chip tự ellipsis theo bề rộng ô, 7 cột luôn đều tuyệt đối.
2. **V2 (giải pháp tận cùng):** trang Lịch **cao cố định** — `.cal-page { height: 100dvh − nav; display: flex; column; overflow: hidden }`: không còn cuộn tài liệu trên route Lịch; panel chi tiết + view Ngày/Tuần/Năm **tự cuộn trong vùng của chúng**. Vuốt dọc trên lưới không còn BẤT KỲ đích cuộn nào để trình duyệt chiếm → không touchcancel → **bỏ hẳn gate top/bottom của 0.9.3** — co/giãn/đổi kỳ ăn ở MỌI vị trí, kể cả vuốt lệch chéo.
3. week-num-head: bỏ nhãn "Tuần" bị cắt thành "T" trong cột 1.4rem (ảnh ND).
4. YearView: bỏ useSwipe trùng lặp (hết double-fire).

**Kiểm thử:** unit **88/88**; pw-phase41 viết lại **18/18** (P41-09a trang Lịch KHÔNG cuộn tài liệu ở viewport 390×520; P41-09/10/11 vuốt dọc+ngang ở GIỮA trang đều ăn; **P41-12 MỚI — regression trực tiếp bug hình 2: tạo sự kiện tên dài → đo 7 cột = [54,54,54,54,54,54,54] đều tuyệt đối**); regression pw-phase2 7/7, pw-phase3 8/8, pw-phase35 10/10, pw-phase4 9/9, pw-audit36 5/5; lint 0 error; tsc + build PASS.

**Bài học (B-9/B-10):** B-9 — CSS `1fr` = `minmax(auto, 1fr)`: lưới có nội dung động (text nowrap) bắt buộc `minmax(0, 1fr)`; test phải tái tạo đúng ĐIỀU KIỆN LỖI của ND (tên dài) chứ không chỉ happy path. B-10 — trang cần swipe thì KHÔNG được cuộn theo tài liệu: cuộc giành cử chỉ giữa trình duyệt (scroll) và JS gesture là gốc của mọi "vùng chết vuốt" (0.9.2 touch-action:none → 0.9.3 gate theo vị trí → 0.9.4 fixed-height chấm dứt triệt để).

**Trạng thái:** REPORTED — chờ ND: đóng app mở lại (autoUpdate nhận 0.9.4) → nghiệm thu: (1) vuốt ngang/dọc ăn ở mọi vị trí trên trang Lịch; (2) giãn tháng: ô đều nhau, chip dài tự cắt "…"; (3) cuộn trong panel/ngày/tuần/năm vẫn tự nhiên.

### LOG #023 — 2026-12-10

**Người gửi:** ND

**Loại tương tác:** Phản hồi nghiệm thu 0.9.4 + 4 yêu cầu mới

**Nội dung ND:**
- Thao tác vuốt cảm ứng **chưa được khắc phục tại tab Home, Việc, Agenda, Cài đặt** — hiện chỉ sửa ở tab Lịch.
1. Khắc phục toàn bộ tồn tại nêu trên.
2. **Huỷ** thao tác vuốt xuống (ở lịch Tuần) nhảy sang lịch Tháng.
3. Nhiều sự kiện trong 1 ngày → bảng sự kiện **che mất lịch**.
4. Đánh giá tổng thể giao diện/bố cục để đề xuất điều chỉnh hiển thị thông thoáng hơn — cụ thể: phần nút phía trên trang Lịch đang **lãng phí không gian** (nút Hôm nay, next/prev) — cân nhắc sắp xếp lại.

**Yêu cầu:** phân tích + đề xuất kế hoạch điều chỉnh, nâng cấp — **chờ duyệt**.

**Trạng thái:** ACKNOWLEDGED — Agent đề xuất, xem LOG #024.

### LOG #024 — 2026-12-10

**Người gửi:** Agent

**Loại tương tác:** Đề xuất Phase 4.4 (v0.9.5) — **PROPOSED, chờ ND duyệt từng mục**

**Phân tích:**

| # | Chẩn đoán hiện trạng |
|---|---|
| R1 (vuốt 4 tab) | Hiện swipe chỉ gắn ở `.cal-body` (trang Lịch). Home/Việc/Agenda/Cài đặt không có handler — ND kỳ vọng vuốt ngang chuyển tab (UX chuẩn mobile). Vuốt dọc trên 4 tab này = cuộn native (đã tốt). Vùng xung đột ngang duy nhất: khối RRULE cuộn ngang trong sheet chi tiết → sẽ gate |
| R2 (Tuần→Tháng) | Tính năng do Agent đề xuất Phase 3.5 — ND không muốn: bỏ nhánh `onSwipeDown` week→month. Vuốt dọc ở Tuần sau đó = không hành động (cuộn native nếu tràn) |
| R3 (panel che lịch) | Panel chi tiết ngày `flex: 0 1 auto` chỉ co khi tổng vượt container — ngày nhiều sự kiện → panel chiếm phần lớn chiều cao → lưới bị bóp nhỏ/mất (grid min-height 0 co trước). Thiếu TRẦN cho panel |
| R4 (header Lịch) | Stack hiện tại trước nội dung: hàng title "Lịch" + sub kỳ (~56px) → hàng seg 4 view (~40px) → hàng `.cal-nav` ‹ Hôm nay › (~44px) ≈ **140px**; caption dưới lưới lặp lại đúng period title (trùng). Tiêu đề kỳ hiển thị 2 nơi, nav kỳ tách hàng riêng |

**Đề xuất (duyệt riêng từng mục được):**

- **P-A — Vuốt ngang chuyển tab** trên Home → Lịch → Việc → Agenda → Cài đặt (thứ tự theo bottom nav). Tab Lịch **giữ nguyên** ngữ nghĩa hiện tại (ngang = đổi kỳ — đã duyệt; dọc = co/giãn). Vuốt dọc trên 4 tab = cuộn native, không đổi. Chống误触: khóa trục ±14px + ngưỡng 40px (tái dùng useSwipe); bỏ qua cử chỉ khi sheet/dialog đang mở hoặc chạm vào sheet.
  - *Phương án phụ (không khuyến nghị):* Lịch cũng vuốt ngang chuyển tab — phải hy sinh đổi tháng bằng vuốt ngang.
- **P-B — Bỏ vuốt xuống Tuần→Tháng** (đúng R2). Các cử chỉ khác giữ nguyên.
- **P-C — Panel không che lịch:** trần cao `max-height: 42%` thân trang + tự cuộn bên trong (đã có) + lưới tháng được bảo đảm chiều cao tối thiểu; thêm khoảng đệm đáy panel để FAB không che dòng cuối.
  - *Tùy chọn kèm (nếu ND muốn):* bấm đầu panel thu gọn/mở rộng.
- **P-D — Header Lịch 2 hàng (giải phóng ~70-100px cho lịch):**
  - Hàng 1: `‹ Tháng 12 năm 2026 ›` (kỳ là nút điều hướng, title "Lịch" bỏ — tab đã thể hiện) + [Hôm nay] + [🔍] bên phải.
  - Hàng 2: seg Ngày/Tuần/Tháng/Năm full-width.
  - Bỏ hàng `.cal-nav` riêng; **bỏ caption** dưới lưới (trùng period title).
  - *Phương án D2 (không khuyến nghị):* gộp 1 hàng — chật ở 390px.
- **Rà soát tổng thể:** ngoài P-D, giữ nguyên mọi thứ đã ACCEPTED (màu/cỡ chữ/dark mode). Không có lỗi bố cục mới nào khác phát hiện ở lần audit này.

**Kế hoạch triển khai:** 1 phiên — code + unit (thêm test useTabSwipe) + E2E mở rộng (tab swipe; negative test Tuần vuốt xuống KHÔNG đổi view; panel cap; header không còn .cal-nav) + regression full + deploy #13.

**Trạng thái:** PROPOSED — chờ ND duyệt P-A…P-D (duyệt tất cả hoặc chọn mục).

### LOG #025 — 2026-12-10

**Người gửi:** ND

**Loại tương tác:** Duyệt Phase 4.4

**Nội dung ND:**
- **Duyệt** kế hoạch Phase 4.4 (P-A…P-D).
- **Xác nhận thêm:** "Thao tác vuốt ngang vẫn duy trì như hiện tại" — tab Lịch vuốt ngang = đổi tháng/tuần (không dùng để chuyển tab).
- (Trước đó ND hỏi thiếu kế hoạch khắc phục swipe 4 tab → Agent trình bày kế hoạch chi tiết R1 riêng: `useTabSwipe` + gate input/sheet, chuỗi tab theo bottom nav.)

**Trạng thái:** APPROVED — Agent triển khai, xem LOG #026.

### LOG #026 — 2026-12-10

**Người gửi:** Agent

**Loại tương tác:** Báo cáo Phase 4.4 (v0.9.5, deploy #13)

**Đã triển khai:**
- **P-A — Vuốt ngang chuyển tab:** hook mới `src/app/useTabSwipe.ts` (helper thuần `nextTab` + wrapper `useSwipe`); AppShell gắn lên `.page` — áp dụng Home/Lịch/Việc/Agenda/Cài đặt. Chuỗi theo bottom nav: Home → Lịch → Việc → Agenda → Cài đặt; biên (đầu/cuối) = no-op. **Tab Lịch + Tools KHÔNG tham gia** (Lịch giữ cử chỉ riêng theo duyệt của ND). Gates: chạm vào `input/textarea/select` (dịch con trỏ — ô Client ID Cài đặt) hoặc `.sheet` (PickerSheet/confirm) → bỏ qua. Vuốt dọc trên 4 tab = cuộn native, không đổi.
- **P-B:** bỏ vuốt xuống Tuần→Tháng (`onSwipeDown` chỉ còn co/giãn ở view Tháng).
- **P-C:** `.selected-day-panel { max-height: 42%; padding-bottom: 5rem }` — ngày 8+ sự kiện: panel 274px/653px thân trang = **41.99%**, tự cuộn bên trong, không che lưới; `.day-view/.week-view/.year-view` thêm đệm đáy 5.5rem chống FAB che dòng cuối.
- **P-D:** header Lịch 2 hàng: hàng 1 = `‹ kỳ ›` (`.cal-period-nav/.cal-period-title`) + [Hôm nay] + [🔍]; hàng 2 = seg view. Bỏ `.cal-nav` riêng + caption dưới lưới (trùng) + nút "•" (thay bằng pill Hôm nay) → giải phóng ~70–100px cho lịch.

**Kiểm thử:** unit **92/92** (thêm TABSWIPE-01..04: chuỗi tab, biên, Lịch/Tools loại trừ); E2E mới **pw-phase44 10/10** (TS-01..01c vuốt chuỗi 4 tab; TS-02 biên no-op; TS-03 Lịch vuốt ngang vẫn đổi tháng không chuyển tab; TS-04 negative P-B; TS-05 header; TS-06 panel 8 sự kiện 42%/scroll; TS-07 input gate); pw-phase41 cập nhật **18/18** (P41-08 chuyển thành negative P-B); regression pw-phase2 7/7, pw-phase3 8/8, pw-phase35 10/10, pw-phase4 9/9, pw-audit36 5/5 (selector `.cal-nav`/`.month-caption` đã cập nhật theo header mới); lint 0 error; build PASS.

**Trạng thái:** REPORTED — chờ ND: đóng app mở lại (autoUpdate nhận 0.9.5) → nghiệm thu: (1) vuốt ngang Home/Việc/Agenda/Cài đặt chuyển tab; (2) Tuần vuốt xuống không còn nhảy Tháng; (3) ngày nhiều sự kiện: panel gọn ≤42%, tự cuộn, lịch luôn nhìn thấy; (4) header Lịch gọn, nhiều không gian hơn cho lưới.

### LOG #027 — 2026-12-10

**Người gửi:** ND

**Loại tương tác:** Phản hồi — lỗi còn tồn tại

**Nội dung ND:** "Vẫn chưa sửa khu vực nhận cảm ứng (thao tác vuốt) — hiện tại chỉ có tác dụng ở khu vực dưới cùng của giao diện ứng dụng. Kiểm tra và báo cáo."

**Trạng thái:** ACKNOWLEDGED — Agent kiểm tra chuyên sâu, xem LOG #028.

### LOG #028 — 2026-12-10

**Người gửi:** Agent

**Loại tương tác:** Báo cáo kiểm tra + fix gốc v0.9.6 (deploy #14)

**Phương pháp mới — lần đầu test QUA PIPELINE CỬ CHỈ THẬT của Chrome:** toàn bộ E2E trước nay dùng synthetic `dispatchEvent` (không đi qua bộ nhận diện cử chỉ của trình duyệt — scroll-claim/touchcancel/direction-lock chưa từng được kiểm chứng). Script mới `pw-real-touch.cjs` dùng **CDP `Input.dispatchTouchEvent`** (input thật, nhiều bước move 16ms như ngón tay).

**Kết quả kiểm tra trên 0.9.5 — TÁI HIỆN ĐƯỢC LỖI ND:**

| Vụ | Kết quả 0.9.5 |
|---|---|
| Vuốt ngang THẲNG giữa trang (mọi tab, drift 6–30px) | ✓ ăn hết (A1/A2/C1/C2/E1/F1/I1) |
| **Vuốt ngang KHỞI ĐẦU CONG XUỐNG 15px** (dy trước dx — kiểu ngón thật rất phổ biến) | ✗ **CHẾT HOÀN TOÀN** — cả tab cuộn được lẫn tab Lịch (G1/H1), touchcancel=0 |

**Nguyên nhân gốc (không phải trình duyệt, không phải layout — là useSwipe của app):** lock trục sớm `LOCK_PX = 14px`: bước move đầu tiên dy=15 > 14 trong khi dx=2 → **chốt trục DỌC sai ngay lập tức** → ngưỡng dọc 70px không bao giờ đạt (ý đồ là ngang) → cử chỉ chết. E2E cũ không bắt được vì synthetic swipe đi THẲNG (dx trội từng bước). Trên máy thật, ngón khởi đầu vuốt ngang gần như luôn "cong" xuống 10–20px → chết → ND cảm nhận "vuốt chỉ ăn ở vùng nào mình hay vuốt phẳng" (dải dưới cùng).

**Fix (v0.9.6):** bỏ lock trục sớm hoàn toàn — logic mới trong `detectSwipe()` (hàm thuần, test được): trục chỉ "thắng" khi **vượt ngưỡng hành động VÀ trội trục kia** (ngang: |dx|≥40 & |dx|≥|dy|; dọc: |dy|≥70 & |dy|>|dx|). Cử chỉ cong đầu vẫn ăn đúng ý đồ cuối; chống kích 2 hướng giữ nguyên qua cờ `fired` (1 cử chỉ = 1 hành động).

**Kiểm chứng:** unit **96/96** (thêm SWIPE-01..04: vuốt cong đầu 15px → vẫn ngang); **real-touch 11/12** (G1+H1 giờ PASS — D1 "fail" là đúng hành vi: Home không có gì để cuộn); E2E synthetic full **67/67** (pw-phase2 7, phase3 8, phase35 10, phase4 9, phase41 18, phase44 10, audit36 5); lint 0 error; build PASS.

**Bài học (B-11):** synthetic `dispatchEvent` KHÔNG đi qua gesture pipeline của trình duyệt — mọi test cử chỉ bắt buộc phải dùng CDP `Input.dispatchTouchEvent` (script `scripts/pw-real-touch.cjs`); và với cử chỉ 2 trục, KHÔNG lock trục theo ngưỡng nhỏ — hãy để NGƯỠNG HÀNH ĐỘNG + độ trội tương đối quyết định.

**Trạng thái:** REPORTED — chờ ND: đóng app mở lại (autoUpdate nhận 0.9.6) → kiểm tra lại: vuốt ngang/dọc ở MỌI vị trí, MỌI tab, kể cả vuốt hơi cong. Nếu vẫn có vấn đề: cho Agent biết (1) tab nào, (2) vuốt hướng nào, (3) kỳ vọng gì xảy ra.

### LOG #029 — 2026-12-10

**Người gửi:** ND

**Loại tương tác:** Phản hồi — vẫn chưa được xử lý

**Nội dung ND:** "Vẫn chưa được xử lý. ND không thể thực hiện thao tác vuốt khi vuốt từ giữa màn hình điện thoại mà chỉ vuốt được trong phạm vi nhỏ chứa các tab Home, Lịch, Việc, Agenda, Cài đặt." — Yêu cầu sửa lại, test hoàn thiện trước khi báo cáo.

**Trạng thái:** ACKNOWLEDGED — Agent triển khai Phase 4.6, xem LOG #030.

### LOG #030 — 2026-12-10

**Người gửi:** Agent

**Loại tương tác:** Báo cáo Phase 4.6 (v0.9.7, deploy #15)

**Phân tích — 2 nguyên nhân niezależnie phát hiện thêm:**

| # | Nguyên nhân |
|---|---|
| K1 (KHÔNG tới máy ND) | **Chrome chỉ tự kiểm tra cập nhật SW khi NAVIGATION (cold start)** — PWA Android nằm trong RAM không bao giờ check → từ 0.9.4, mọi fix có thể chưa bao giờ tới máy ND (ND chỉ xác nhận phiên bản lần cuối ở 0.9.3). sw.js có skipWaiting+clientsClaim ✓ nhưng KHÔNG AI GỌI `registration.update()` |
| K2 (vùng chết bố cục) | 0.9.7 phát hiện khi test: vỏ `.app-shell` (chứa handler tab-swipe) chưa có CSS → **co theo nội dung** — vùng trống dưới .page (trên nav) rơi vào `#root` KHÔNG có handler → chết cảm ứng (p46-diag2: point (200,754) hit `DIV#root`) |

**Đã triển khai (v0.9.7):**
1. **Force-check cập nhật SW**: AppShell gọi `registration.update()` khi mở app + `visibilitychange` (quay lại app) + `focus` + `online` (throttle 10s) → mọi lần ND mở app đều check; có bản mới → skipWaiting + claim → ReloadPrompt tự tải lại trong ~2s. **Chấm dứt kẹt bundle cũ vĩnh viễn.**
2. **`.app-shell` chiếm đủ viewport** (flex:1 + flex column) — vùng tab-swipe phủ toàn màn hình kể cả dải trống và dải NAV (TS-08: vuốt ngay trên nav cũng đổi tab).
3. **Panel "Kiểm tra cảm ứng" trong Cài đặt** (TouchDiagnostic): khung ghi mọi sự kiện touch + tọa độ + cử chỉ nhận diện (detectSwipe) + nút **"Kiểm tra bản cập nhật"** — ND tự đo trên máy thật và tự xác nhận đang chạy bản mới; nếu vẫn lỗi, ND gửi ảnh khung này → Agent có dữ liệu thật ngay.

**Kiểm thử:** unit 96/96; E2E **81/81** (pw-phase44 mở rộng 14/14: TS-08 vuốt trên nav; TS-09 khung chẩn đoán nhận sự kiện + nhận diện; TS-10 nút check-update; regression phase2 7, phase3 8, phase35 10, phase4 9, phase41 18, audit36 5); **real-touch (CDP) 12/12**; lint 0 error; i18n check PASS; build PASS.

**Trạng thái:** REPORTED — chờ ND: (1) mở app (bản 0.9.7 tự áp dụng trong ~2s — toast "Đã cập nhật"); (2) xác nhận Cài đặt → "Phiên bản" = **0.9.7**; (3) vuốt thử giữa màn hình mọi tab; (4) nếu vẫn lỗi: Cài đặt → "Kiểm tra cảm ứng" → vuốt trong khung → CHỤP MÀN HÌNH gửi Agent (khung ghi đúng những gì app nhận được trên máy thật).

### LOG #031 — 2026-12-10

**Người gửi:** ND

**Loại tương tác:** Phản hồi lỗi + ảnh chụp màn hình (lần đầu có dữ liệu máy thật!)

**Nội dung:** "Vấn đề vẫn chưa được khắc phục, không vuốt được từ các vị trí khác ngoại trừ khu vực dưới cùng trong giao diện app. Hãy kiểm tra sâu và xử lý" + ảnh `file_access.jpg`.

**Phân tích ảnh (BẬT MÍ quan trọng):**
1. **Phiên bản 0.9.7 ✓** — force-check SW hoạt động, ND ĐÃ nhận bản mới. Mọi fix 0.9.4–0.9.7 đã tới máy nhưng vẫn không đủ.
2. **TouchDiagnostic hoạt động**: ND vuốt lên trong khung chẩn đoán → log `move(322,543)…end(322,542)` + mũi tên ↑ nhận diện đúng → **sự kiện touch đầy đủ chạm tới app khi bề mặt KHÔNG cuộn được (touch-action: none)**.
3. **Kết luận logic:** JS swipe chỉ nhận cử chỉ trên bề mặt không cuộn; trên mọi bề mặt cuộn được (giữa màn hình — nơi có nội dung), Chrome Android chiếm cử chỉ cho cuộn. **Không thể thắng trình duyệt bằng touchmove JS — phải dùng chính cơ chế cuộn của trình duyệt.**

### LOG #032 — 2026-12-10

**Người gửi:** Agent

**Loại tương tác:** Báo cáo Phase 4.8 (v0.9.8, deploy #16)

**Giải pháp tận gốc — ViewPager NATIVE (scroll-snap):** 5 tab nav nằm cạnh nhau trong `.viewpager` (overflow-x: auto + `scroll-snap-type: x mandatory` + `scroll-snap-stop: always`); Chrome TỰ phân tuyến ngang/dọc ở tầng compositor (GPU) — vuốt ngang BẤT KỲ VỊ TRÍ NÀO (giữa màn hình, trên nội dung, ở đáy) = kéo pager; vuốt dọc = cuộn nội dung. Đây là cơ chế native chuẩn của mọi app feed (Twitter/Instagram Lite). Chi tiết kỹ thuật phát hiện trong quá trình làm:

| # | Vấn đề phát hiện | Fix |
|---|---|---|
| V1 | `.vp-page` có `overflow-y: auto` → theo spec `overflow-x` tính thành `auto` → thành scroll container X range-0, nuốt cử chỉ ngang | Tách scroller dọc sang `.vp-scroll` con (`overflow-x: hidden` tường minh — không bao giờ là ứng viên pan ngang) |
| V2 | Trang nội dung ngắn (Home trống) không có range dọc → Chrome bỏ qua scroller range~0 và chọn PAGER → **vuốt DỌC pan nhầm pager ngang** (T2 p45-real-touch) | `.vp-scroll { min-height: calc(100% + 3rem) }` — range dọc thật luôn ≥48px, fling dọc hấp thụ hết + `overscroll-behavior-y: contain` |
| V3 | **FAB `position: fixed` nằm NGOÀI cây scroll của Chrome** → vuốt bắt đầu trên FAB không bao giờ pan được pager (F1) | FAB bọc `.fab-wrap` sticky trong `.vp-scroll` (margin-top:auto đẩy xuống đáy khi trang ngắn); `.vp-scroll` flex column; `.cal-page` flex:1 |
| V4 | Tab Lịch bị pager "đapture" cử chỉ ngang | `.vp-page-calendar { touch-action: pan-y }` — giao cắt touch-action dọc chuỗi hit-test chặn pager pan ngang từ vùng Lịch → **giữ nguyên cử đổi tháng/tuần/năm riêng (JS detectSwipe + dung sai cung)** |
| V5 | FAB/sheet của trang ẩn trôi nổi trên tab khác (5 trang mounted song song) | `.vp-page:not(.vp-active) .fab-wrap { visibility: hidden }`; `.sheet-backdrop { touch-action: pan-y }` chặn đổi tab khi sheet mở |
| V6 | Sync Google ghi thẳng DB không phát sự kiện → các trang ẩn trong pager không nạp lại (P4-E2E-04a fail) | `syncAll()` gọi `notifyEventsChanged()` sau khi hoàn tất |
| V7 | Route → pager: đè history? — dùng `navigate(replace)` sau khi pager settle (debounce 140ms + `snapIndex()` thuần); deep-link/nav-click `scrollTo` instant | `src/app/viewpager.ts`: `TAB_ORDER` + `inPager()` + `snapIndex()` (+ test VP-01..04); xóa `useTabSwipe` (TABSWIPE) |
| V8 | 5 trang mounted → class trùng (`panel-date` ở TouchDiagnostic) làm E2E đếm sai | Đổi `.touch-diag-head`; selectors E2E scope `.vp-active`/`.day-view` |

**Đánh đổi ghi nhận:** cử chỉ khởi đầu CONG XUỐNG ≥15px trên 4 tab nav giờ do Chrome khóa trục (hành vi native của mọi carousel — G1); riêng LỊCH vẫn giữ dung sai cung (H1 pass — JS vẫn nhận đủ move nhờ pan-y).

**Kiểm thử:** unit **96/96** (VP-01..04 thay TABSWIPE); E2E **76/76**: pw-phase44 **14/14 (viết lại bằng CDP touch thật — TS-01: vuốt giữa màn Home → Lịch)**, pw-real-touch **12/12** (A1/A2/B1/C1/C2/D1/E1/F1/G0/G1/H1/I1), phase2 7, phase3 8, phase35 10, phase4 9, phase41 18, audit36 5; lint 0 error; i18n PASS; build PASS.

**Trạng thái:** REPORTED — chờ ND nghiệm thu: vuốt ngang giữa màn hình mọi tab (kể cả nơi có nội dung), Lịch vẫn đổi tháng khi vuốt ngang trên lưới.

### LOG #033 - 2026-12-11

**Người gửi:** ND

**Loại tương tác:** Phản hồi nghiệm thu Phase 4.8 + yêu cầu mới

**Nội dung:** Vuốt ngang đã hoạt động tốt trên Home, Lịch, Việc, Agenda. **RIÊNG tab Cài đặt: chỉ nhận cử chỉ trong khung "Kiểm tra cảm ứng", ra ngoài khung thì không phản hồi.** Yêu cầu sửa triệt để, báo cáo sau khi kiểm chứng thành công.

**Ghi nhận Agent:** Không tái hiện được trên desktop (Pixel 7 emulation: S1/S2 vuốt trên nội dung Cài đặt → Agenda PASS). Ứng dụng máy ảnh chẩn đoán đã có, nhưng cần dữ liệu từ máy thật → nâng cấp TouchDiagnostic thêm NHẬT KÝ CỬ CHỈ TOÀN CỤC (bắt touchstart/move/end/cancel ở mức window, capture, passive — ghi 10 mục gần nhất: điểm chạm + element trúng + vị trí pager trước→sau). Đồng thời trong lúc điều tra trên desktop đã phát hiện 1 BUG THẬT của pager: **fling/snap của cử chỉ trước bị "đóng băng" trong scroller khi teleport bằng scrollTo — touchstart KẾ TIẾP kế thừa vận tốc fling cũ → cú vuốt mới bị giật ngược ~180px rồi snap nhầm trang** (repro CDP 3/5 lần). Trên máy thật, cú vuốt "không ăn" do cơ chế này hoàn toàn KhẢ NĂNG là nguyên nhân cảm nhận của ND (kịch bản: arrive tab bằng fling → cú vuốt tiếp theo bị corrupt). Fix + nhật ký toàn cục cùng lúc.

### LOG #034 - 2026-12-11

**Người gửi:** Agent

**Loại tương tác:** Báo cáo Phase 4.9 (v0.9.9) — fix pager + nhật ký cử chỉ toàn cục

**Phát hiện & fix (điều tra bằng CDP trap — log mọi gán scrollLeft + scroll event + style change):**

| # | Phát hiện | Fix |
|---|---|---|
| W1 | Chrome KHÔNG hủy fling cũ khi `scrollTo` teleport — fling tiếp tục TỪ vị trí mới (pager bay ngược về đích cũ) | positionPager chờ yên tĩnh (không scroll event 150ms) rồi mới teleport |
| W2 | Fling bị teleport "đóng băng" (KHÔNG bắn scrollend) — vô hình với mọi kiểm tra event; toggle overflow-x KHÔNG diệt được | Teleport bằng toggle `display:none` + reflow — phá hủy TOÀN BỘ state scroller (kể cả fling vô hình) |
| W3 | **CHROME THẢ TAY KHÔNG FLING + KHÔNG SNAP**: release chậm/thiếu vận tốc → pager BỎ LỬNG giữa đường vô thời hạn (scroll-snap mandatory KHÔNG tự kéo!) — bấm nhị phân ngẫu nhiên theo mẫu vận tốc CDP | **WATCHDOG toàn cục 300ms**: đứng yên ≥400ms + lệch snap point >2px + không phải lúc positioner đang làm việc → snap về điểm GẦN NHẤT (tôn trọng ý đồ vuốt, không yank về route cũ) |
| W4 | Positioner treo từ nav-click cũ nổ SAU cú vuốt của user → kéo pager ngược route cũ (TS-01b sl=525) | Tại thời điểm nổ, đọc route hiện tại qua ref + so tuổi `lastRouteChangeTs` vs `lastPagerScrollTs`: route mới hơn → teleport theo route; pager mới hơn → snap-point gần nhất |
| W5 | Touchstart giữa verify-loop làm hỏng drag | Giữ abort-listener đến khi verify xong; abort = dời positioning sang SAU cử chỉ (+400ms), không hủy hẳng |

**Tính năng mới — Nhật ký cử chỉ TOÀN CỤC** (TouchDiagnostic): bắt `touchstart/move/end/cancel` mức window (capture, passive), ghi 10 mục gần nhất: `▶x,y@tag.class pager=N` (điểm chạm + element trúng + vị trí pager), `•x,y` (mẫu move), `■x,y pager=A→B` (thả tay + vị trí 350ms sau — lộ snap-back), `⚠HỦY` (Chrome chiếm cử chỉ). **Đây là công cụ chẩn đoán trực tiếp trên máy ND cho mọi khiếu nại cảm ứng sau này.**

**Kiểm thử:** unit **96/96**; E2E **78/78**: pw-phase44 **16/16 ×4 lần liên tiếp** (thêm TS-11/12 test logger toàn cục; waitSl sau mọi flick), real-touch 12/12, phase41 18/18, phase3 8/8, phase35 10/10, phase4 9/9, audit36 5/5; lint 0 error; build PASS.

**Trạng thái:** REPORTED — chờ ND: (1) vuốt ngoài khung chẩn đoán trên Cài đặt; (2) nếu vẫn lỗi, mở Cài đặt → cuộn xuống "Nhật ký cử chỉ toàn app" → vuốt ngoài khung → chụp màn hình khung nhật ký gửi lại (dữ liệu ▶/■/⚠HỦY sẽ chỉ ra chính xác Chrome đang làm gì với cú vuốt).

### LOG #035 - 2026-12-11

**Người gửi:** ND → Agent

**Loại tương tác:** Phản hồi nghiệm thu Phase 4.9 + 3 lỗi mới + yêu cầu tài liệu

**Nội dung ND:** (1) ✅ Tab Cài đặt đã nhận cảm ứng ngoài vùng test; (2) ❌ **Các Mục trong Cài đặt đang ẨN, nhấn không mở** (hình 1: chỉ thấy tiêu đề CHUNG/LỊCH ÂM/THÔNG BÁO/GOOGLE CALENDAR/DỮ LIỆU/GIỚI THIỆU, không có nội dung); (3) ❌ **Lịch tháng: vuốt trong vùng Sự kiện (panel) bị tác động sang vùng Lịch** → yêu cầu KHÓA, tách biệt 2 vùng cảm ứng; (4) ❌ **Agenda: vùng thông tin phía dưới cùng bị che nội dung**; (5) 📄 **File .md thiếu thông tin phiên bản/deploy/git**.

**Chẩn đoán + fix (Agent):**

| # | Lỗi | Root cause (tái hiện desktop được) | Fix |
|---|---|---|---|
| S1 | Cài đặt: card nén còn 5-40px, nội dung bị `overflow:hidden` cắt (đo trực tiếp: settings-card 40/23/5/25/16/19px, scrollHeight=892=clientHeight) | **`.vp-scroll` là flex column → các con bị `flex-shrink` co lại vừa viewport** thay vì tràn ra để cuộn (Cài đặt = trang dài nhất nên lộ; các trang ngắn không biểu hiện) | `.vp-scroll > * { flex-shrink: 0 }` — quy tắc chuẩn cho scroller flex. Sau fix: card 450/260/283px, scrollHeight 2199 ✓ |
| S2 | Lịch tháng: vuốt trong panel đổi tháng | `{...swipe}` gắn trên `.cal-body` = phủ CẢ panel sự kiện | Tách **`.cal-swipe-zone`** bọc RIÊNG view (lưới tháng/ngày/tuần) — panel KHÔNG còn handler đổi tháng. Verify CDP: vuốt panel → tháng GIỮ NGUYÊN ✓; vuốt lưới → đổi tháng ✓; pager đứng yên (sl=390) ✓ |
| S3 | Agenda: đáy trang bị che 14px (đo: item cuối bottom=794 > navTop=780) | `.vp-scroll { min-height: calc(100% + 3rem) }` (fix T2/D1 0.9.8) khiến scroller CAO HƠN viewport 3rem → bị `.viewpager` overflow-y:hidden **cắt cụt phần đáy** (padding-bottom bị đẩy xuống ngoài vùng nhìn thấy) | Cộng 3rem vào padding-bottom: `calc(nav + safe + 0.75rem + 3rem)`. Sau fix: item cuối bottom=746 < navTop=780 ✓ |

**E2E cập nhật theo hành vi mới:** TS-11 scrollIntoView khung chẩn đoán trước khi tính tọa độ (trang Cài đặt giờ cao thật) + nới assertion hit-element; P41-01 đổi kỳ vọng theo yêu cầu ND (vuốt panel → KHÔNG đổi tháng).

**Tài liệu:** bổ sung Deploy #16/#17 còn thiếu + **bảng tổng hợp Version ↔ Phase ↔ Deploy ↔ Commit** (§8 cuối) — yêu cầu (5) của ND.

**Kiểm thử:** unit **96/96**; E2E **78/78**: pw-phase44 16/16, real-touch 12/12, phase41 18/18 (P41-01 cập nhật), phase3 8/8, phase35 10/10, phase4 9/9, audit36 5/5; lint 0 error; build PASS.

**Trạng thái:** REPORTED — chờ ND nghiệm thu: Cài đặt hiện đủ nội dung + nhấn mở được; vuốt panel sự kiện KHÔNG đổi tháng; vuốt lưới đổi tháng; Agenda đáy không bị che.

### LOG #036 - 2026-12-11

**Người gửi:** ND → Agent

**Loại tương tác:** Phản hồi nghiệm thu Phase 4.10 + 2 yêu cầu UI mới

**Nội dung ND:** (1) ✅ Cài đặt đã nhận vuốt; (2) ❌ **Bỏ khung kiểm tra cảm ứng trong Cài đặt** (hình 1: "vùng kiểm tra cảm ứng" — mục đích chẩn đoán đã hoàn thành); (3) ❌ **Lịch tháng còn khoảng trống lãng phí** (hình 2: dải trống giữa panel sự kiện và nav) → mở rộng vùng lịch, đưa panel xuống dưới.

**Chẩn đoán + fix (Agent):**

| # | Yêu cầu | Root cause (đo trực tiếp Playwright) | Fix |
|---|---|---|---|
| U1 | Bỏ khung kiểm tra cảm ứng | TouchDiagnostic đã hoàn thành sứ mệnh (phát hiện B-11/B-12) | Xóa `TouchDiagnostic.tsx` (182 dòng) + import/render trong SettingsPage + CSS `.touch-diag*` + i18n `settings.touchDiag.*` (vi/en); pw-phase44 bỏ TS-09…12 (16→11 check) |
| U2 | Lịch tháng lãng phí không gian | 3 lớp khoảng chết: (a) `.fab-wrap` sticky chiếm 56px in-flow giữa panel và nav (trước đây 712→768 trống — hình 2 ND); (b) `.month-grid` `flex: 0 1 auto` KHÔNG dãn — 6 hàng × 50px = 337px trong month-view 472px → trống ~123px giữa lưới và panel; (c) mode strip trống ~370px (strip 89px, panel `flex: 0` + trần 42% bị đẩy xuống đáy) | (a) `.fab-wrap { height: 0; overflow: visible }` + `.fab { position: relative; top: -3.5rem }` — FAB vẫn nổi đúng chỗ, không chiếm flow; (b) `.month-view:not(.mode-strip) .month-grid { flex: 1 1 auto }` + hàng `.cal-row:not(.cal-head) { flex: 1 1 auto }` — 6 hàng dãn đều 50→71px, lưới kín 115→575, handle + panel liền dưới; (c) `.month-view.mode-strip { flex: 0 0 auto }` + `.cal-body:has(.mode-strip) .cal-swipe-zone { flex: 0 0 auto }` + panel `flex: 1 1 auto; max-height: none` — strip co tối đa, panel chiếm toàn phần còn lại |

**Verify đo lại (p52-modes.cjs, 390×844):** compact — hàng 71px × 6, lưới 115→575 kín, panel 594→760, hết khoảng chết; strip — strip 115→215, panel 223→760 kín; expanded — ô 78px (min-height quyết định), cuộn nội bộ như cũ; Home FAB 636→692 không đổi; transitions compact→strip→compact→expanded OK (swipe-down phải bắt trên strip 100px sau khi layout co — flick y=300 giờ rơi vào panel, đúng thiết kế P41-01).

**Kiểm thử:** unit **96/96**; E2E **73/73**: pw-phase44 11/11 (bỏ 4 check khung chẩn đoán), real-touch 12/12, phase41 18/18, phase3 8/8, phase35 10/10, phase4 9/9, audit36 5/5; lint 0 error; build PASS.

**Deploy:** #19 — commit `808112b` (v0.9.11), run 48746826674 ✓, bundle index-BIQ-TNKJ.js — xác minh live: "0.9.11" ✓ + month-handle ✓ + KHÔNG còn touchDiag ✓; CSS index-BGw6RsIH.css (mode-strip stretch + fab-wrap ✓).

**Trạng thái:** REPORTED — chờ ND nghiệm thu: Cài đặt sạch khung chẩn đoán; Lịch tháng lưới kín đến handle + panel sát nav; strip → panel chiếm toàn màn hình.

### LOG #037 - 2026-12-11

**Người gửi:** ND → Agent

**Loại tương tác:** Yêu cầu tính năng mới — Phase 5

**Nội dung ND:** "ND muốn dữ liệu nhập trên lịch được lưu trữ trên server (không mất khi hỏng đt). Lên kế hoạch thực hiện báo cáo phương án chờ ND duyệt. (Server Firebase)."

**Báo cáo phương án (Agent):** 3 phương án — **A)** Firestore đồng bộ từng bản ghi realtime multi-device (đầy đủ nhất, ~2-3 phiên); **B)** Backup toàn bộ DB lên Firebase Storage (nhanh ~1 phiên, dùng lại pipeline backup JSON + checksum sẵn có); **C)** B trước → A sau. Kèm: tái dùng Google Cloud project hiện tại, đăng nhập tài khoản Google, rules theo uid, chi phí gói Spark miễn phí, phạm vi ~11/20 bảng (bỏ bảng vận hành thiết bị), SDK lazy-load.

**ND duyệt (cùng ngày):** ✅ **Phương án C** (B trước — an toàn dữ liệu sớm nhất; nâng cấp A sau nếu cần multi-device) + ✅ **dùng lại Google Cloud project hiện tại** (Agent thực hiện cấu hình console theo ủy quyền như LOG #014).

**Điều chỉnh kỹ thuật khi triển khai B (minh bạch, cùng UX đã báo):** bucket Cloud Storage MỚI từ 30/10/2024 bắt buộc gói Blaze (thẻ tín dụng) — trái cam kết "không cần thẻ". Chuyển đích backup sang **Firestore chunked** (chia file JSON <1MB/doc): Spark miễn phí đủ (1GiB + 50k đọc/20k ghi/ngày), không cần thẻ, và **đồng bộ công nghệ với Phương án A** (Firestore) — sau này nâng cấp không phải đổi hệ thống. Firebase Storage vẫn mở nếu sau này ND muốn gắn thẻ Blaze.

**Kế hoạch được duyệt (Phase 5.1–5.3):**

| Phần | Công việc | Nghiệm thu |
|---|---|---|
| 5.1 | Cài SDK Firebase (lazy-load) + module cấu hình (Settings DB `firebaseConfig` JSON + fallback env `VITE_FIREBASE_*` — cùng pattern Client ID Google) + Auth Google (popup; ẩn danh không đủ — uid ẩn danh chết theo máy, không khôi phục được) | Đăng nhập trong app được |
| 5.2 | Service backup: tạo JSON (reuse backup v1 + SHA-256) → chunk → ghi `users/{uid}/backups/{id}` + tự động sau thay đổi (debounce ~30s) + danh sách/nhật ký backup | Xóa dữ liệu app → khôi phục nguyên vẹn |
| 5.3 | UI Cài đặt card "Sao lưu đám mây" (dán config, kết nối/ngắt, backup ngay, danh sách, khôi phục) + E2E (Firebase Emulator — không cần console) + deploy | Đổi máy: đăng nhập → khôi phục đủ dữ liệu |
| Console (cần ND) | Bật Firebase trong GCP project hiện tại + đăng ký Web app + bật Auth Google + tạo Firestore + rules | Config dán vào app / env build |

**Trạng thái:** APPROVED — Phase 5.1–5.3 IN PROGRESS.

**Kết quả triển khai (Agent, cùng ngày — v0.10.0):**

| Phần | Đã làm | Verify |
|---|---|---|
| 5.1 | `src/features/cloud/firebase.ts` — parse config khoan dung (JSON/JS snippet), Settings DB `firebaseConfig` + fallback env, lazy init + emulator hook; `cloudAuth.ts` — Google popup, KHÔNG anonymous (uid ẩn danh chết theo máy) | Unit CLD-01/02 |
| 5.2 | `cloudBackup.ts` — reuse backup JSON v1 → chunk 600KB surrogate-safe → `users/{uid}/backups` + meta; **dedupe theo checksum NỘI DUNG** (checksum file luôn khác do exportedAt — bug tự phát hiện trong review); auto sau `notifyEventsChanged`/`updateSettings` (debounce 30s); prune >10 bản; restore = tải đủ parts → validate → backup cục bộ 'pre-cloud-restore' → ghi | Unit CLD-03/04/05 |
| 5.3 | `CloudBackupSection.tsx` trong Cài đặt (dán config, đăng nhập/ngắt, sao lưu ngay, toggle auto, danh sách 10 bản + khôi phục có confirm) + 32 keys i18n vi/en | E2E |
| E2E | `pw-cloud.cjs` với **Firebase Emulator Suite** (auth+firestore, project demo — không cần console): **9/9 PASS** gồm kịch bản **MÁY MỚI** (xóa IndexedDB → đăng nhập lại → còn backup → khôi phục → sự kiện quay lại). Emulator cần JDK 21 — dùng JRE portable (không admin) | CLD-E2E-01…07 |

**Kiểm thử:** unit **111/111** (96 + 15 cloud); E2E **82/82** (phase44 11, real-touch 12, phase41 18, phase3 8, phase35 10, phase4 9, audit36 5, **cloud 9**); i18n parity ✓; lint 0 error; build PASS.

**Deploy:** #20 — commit `fb8de1e` (v0.10.0), run 48755282122 ✓, bundle index-UvvP5ROU.js — xác minh live: "0.10.0" ✓ + signals cloud ✓.

**Giới hạn trung thực:** E2E chạy trên emulator — đúng cơ chế SDK/protocol thật nhưng CHƯA phải Firestore production. Nghiệm thu cuối đợi bước Console (cần ND).

**Bước kế tiếp cần ND:** cấu hình Firebase Console (bật Firebase trong GCP project hiện tại + đăng ký Web app + bật Auth Google + tạo Firestore + rules) — Agent thực hiện theo ủy quyền qua trình duyệt của ND như LOG #014, hoặc ND tự làm theo hướng dẫn 4 bước.

**Trạng thái:** COMPLETED (kỹ thuật + emulator) — chờ ND: (1) cấu hình console; (2) nghiệm thu trên dữ liệu thật.

**Cấu hình Console + nghiệm thu THẬT (LOG #038, cùng ngày — v0.10.1):**

ND duyệt PA1 (Agent vận hành console qua CDP theo ủy quyền, Chrome profile CDP như LOG #014). Đã hoàn tất:

| Bước | Kết quả |
|---|---|
| Import GCP project | "Lich Viet Pro" → Firebase **`lich-viet-pro-517123`** (Spark, $0/tháng) — messagingSenderId 597092662200 khớp OAuth client của app ✓ |
| Web app | Đăng ký "Lich Viet Pro Web" + lấy firebaseConfig → **bake vào app** (config web Firebase là thông tin công khai theo thiết kế; bảo mật do rules — điện thoại ND chỉ cần bấm Đăng nhập, KHÔNG cần dán config) |
| Authentication | Google provider **Enabled**; authorized domain `huyhoanghp.github.io` thêm ✓ |
| Firestore | Tạo **(default)** — production mode — **asia-southeast1 (Singapore)** ✓ |
| Rules | `users/{uid}/{document=**}` — read/write chỉ khi `request.auth.uid == uid` — publish ✓ (lần đầu typing không vào editor CodeMirror — phát hiện qua lỗi "Missing or insufficient permissions" khi backup thật, fix bằng click đúng span contenteditable + insertText) |
| Verify THẬT (CDP, tài khoản ND huyhoanghp@gmail.com) | Đăng nhập Google popup thật ✓ → tạo sự kiện → "Sao lưu ngay" → **"Đã sao lưu lên đám mây"** ✓ → **XÓA SẠCH IndexedDB (máy hỏng)** → đăng nhập lại → backup còn trên cloud ✓ → khôi phục → **sự kiện quay lại ✓** |
| Dọn dẹp | Xóa collection `users` test trên Firestore + reset DB local — sẵn sàng cho backup thật đầu tiên của ND |

**Deploy:** #21 — commit `3339af7` (v0.10.1), run 48765591136 ✓, bundle index-DFKXT87l.js — xác minh live: "0.10.1" ✓ + project config ✓. Regression: unit 111/111, pw-phase44 11/11.

**Trạng thái:** COMPLETED — **chờ ND kiểm tra trên ĐIỆN THOẠI**: mở app → Cài đặt → Sao lưu đám mây → Đăng nhập Google → xong (tự động bật).

### LOG #039 - 2026-12-12

**Người gửi:** ND → Agent

**Loại tương tác:** Phản hồi nghiệm thu Phase 5 + 5 lỗi/yêu cầu mới + chỉ thị audit toàn trình

**Nội dung ND:** (1) ❌ **Cài đặt hiển thị nhiều thông tin không kỹ thuật, không gần gũi** (hình 1: card "Cấu hình Firebase" lộ JSON, hint dính vào label — "Trạng thái đám mâyChưa sao lưu lần nào") → điều chỉnh hiển thị; (2) ❌ **Mỗi lần mở app đều hiện trang kết nối Google, phải chọn acc 2 lần** → đã kết nối lần trước thì không đòi kết nối lại; (3) ❌ **Chọn ngày trên lịch + thêm sự kiện LỊCH ÂM → ngày âm không đúng ngày đã chọn**; (4) ❌ **Lặp sự kiện lịch âm chưa đa dạng — bổ sung**; (5) ❌ **Tools (tìm ngày, chuyển đổi lịch) → lỗi, VĂNG APP**; (6) 📋 **Audit toàn bộ dự án tìm lỗi ẩn + lên án xử lý + kế hoạch chia nhỏ giai đoạn; mỗi nhiệm vụ phải kiểm thử + báo cáo sau khi kiểm chứng; tự động toàn trình đến khi hoàn thành mới bàn giao.**

**Trạng thái:** ✅ COMPLETED — Phase 6 (6.1–6.6) đã thực hiện + kiểm thử + deploy #22 + xác minh live (xem §5 Phase 6).

### LOG #040 - 2026-12-12

**Người gửi:** ND → Agent

**Loại tương tác:** Phản hồi nghiệm thu Phase 6 + 2 yêu cầu sửa + 1 yêu cầu đề xuất

**Nội dung ND:** (1) ❌ **Trang chủ còn nhiều thông tin thừa** — badge "Chỉ lưu trên máy" + note "Dữ liệu lưu cục bộ trên thiết bị (local-first). Đồng bộ Google sẽ có ở Phase 4." (nội dung lỗi thời, Phase 4 đã xong); thông tin cần cho ND thì note ngắn gọn tại trang Cài đặt; (2) ❌ **Tạo thử vài sự kiện nhưng trên đám mây hiện RẤT NHIỀU bản backup** trong Cài đặt → nghiên cứu phương án backup gọn gàng, khoa học hơn (mỗi lần thay đổi phải đẻ thêm 1 bản?); (3) 📋 **Đề xuất các chức năng PRO cần thực hiện trong phase tiếp theo** — kèm kế hoạch dài hạn chi tiết; yêu cầu báo cáo kết quả phải qua kiểm chứng, không suy đoán.

**Trạng thái:** ✅ COMPLETED — (xem §5 "PHASE 6.1 — LOG #040").

### LOG #041 - 2026-12-12

**Người gửi:** ND → Agent

**Loại tương tác:** Yêu cầu bổ sung kế hoạch

**Nội dung ND:** Đề xuất thêm **tối thiểu 7 chức năng PRO** vào kế hoạch hiện tại (Phase 8); báo cáo chi tiết phương án + phân rã kế hoạch thực hiện; giải thích từng chức năng bằng ngôn ngữ dễ hiểu; **báo cáo lại để ND duyệt TRƯỚC khi thực hiện**.

**Trạng thái:** ✅ **ND DUYỆT TOÀN BỘ (LOG #042)** — Agent thực hiện tự động toàn trình: Phase 7 (realtime) → Phase 8 theo 4 nhóm (8.1/8.2/8.6/8.7/8.8 → 8.3/8.9/8.10/8.11 → 8.12/8.13, kèm 8.4/8.5) → Phase 9 (QA 1.0); mỗi mục kiểm chứng unit + E2E + live trước khi chuyển mục kế.

### LOG #042 - 2026-12-12

**Người gửi:** ND → Agent

**Loại tương tác:** Duyệt kế hoạch

**Nội dung ND:** Duyệt toàn bộ kế hoạch Phase 7–9 + 13 chức năng PRO Phase 8 (8.1 Google Tasks 2 chiều, 8.2 Split series, 8.3 ICS, 8.4 PWA shortcuts, 8.5 Tìm kiếm nâng cao, 8.6 Nhân bản, 8.7 Phát hiện trùng, 8.8 Task→Event, 8.9 Mẫu sự kiện, 8.10 Lịch sử + hoàn tác, 8.11 Import CSV, 8.12 Time Blocking, 8.13 Câu tự nhiên). Yêu cầu: tự động toàn trình, bàn giao khi hoàn thành, mọi kết quả qua kiểm chứng.

**Trạng thái:** ✅ IN PROGRESS — Phase 7 xong (0.12.0); Phase 8 nhóm 1+2 xong 11/13 mục (0.13.0); nhóm 3 (8.12/8.13) tiếp theo.

## 5. Báo cáo thực hiện theo từng Phase

### PHASE 0 — DISCOVERY & PROJECT SETUP

**Mục tiêu:** Khảo sát, chốt kiến trúc, database, kế hoạch triển khai, checklist kiểm thử; tạo log dự án.

**Phạm vi:** Không viết code ứng dụng. Chỉ tạo tài liệu.

**Công việc đã thực hiện:**
- Đọc toàn bộ `App_Lich_Viet.md` (2011 dòng).
- Khảo sát thư mục: chỉ có 1 file (dự án mới hoàn toàn).
- Kiểm tra git/GitHub CLI/auth; kiểm tra danh sách repo GitHub.
- Tạo `chat_lich_viet.md`.
- Báo cáo hiểu biết + kiến trúc + kế hoạch 8 phase; ND phê duyệt (LOG #002, ADR-001…005).

**Kết luận:** Phase 0 COMPLETED.

**Trạng thái nghiệm thu:** COMPLETED

### PHASE 1 — PWA FOUNDATION

**Mục tiêu:** Nền móng PWA mobile-first: shell + i18n + theme + IndexedDB + backup + PWA installable + deploy.

**Phạm vi:** P1-01…P1-12. Chưa gồm: calendar views (Phase 2), events/reminders (Phase 3), Google sync (Phase 4).

**Công việc đã thực hiện:**
- Scaffold React 19.3.1 + TypeScript 5.9.3 (strict) + Vite 8.4.2 + Dexie 4.4.7 + vite-plugin-pwa 2.0.0 (ADR-001; TS 7 chưa tương thích typescript-eslint <6.1 nên dùng 5.9.x stable).
- Design tokens CSS hoàn chỉnh: light/dark/system, 8 màu chủ đạo, 3 cỡ chữ, safe-area.
- i18n tập trung VI/EN (~70 keys), Intl date/time format theo locale.
- Dexie schema v1: đủ 20 entity theo §XIV; populate seed settings + 5 categories + calendar local + schemaVersion metadata.
- Migration framework: `runMigration()` tự backup `pre-migration` (persist vào backupHistory) → migrate trong transaction → rollback khi lỗi; registry `migrations[]`.
- Backup/Restore: JSON format v1 + checksum SHA-256 (canonical JSON), validate kind/format/version/checksum, restore trong 1 transaction, UI có confirm trước khi ghi đè.
- App shell: HashRouter, bottom nav 5 tab (touch target ≥44px), safe-area insets; Dashboard skeleton trung thực (không mô phỏng dữ liệu); Calendar/Tasks/Agenda là ComingSoon rõ ràng.
- Settings đầy đủ chức năng: ngôn ngữ, theme, 8 màu, cỡ chữ, đầu tuần, 12/24h, timezone, 5 toggle lịch âm (áp dụng Phase 2) — write-DB-first.
- PWA: manifest.webmanifest (standalone, start_url `./`, maskable icons), SW Workbox precache 42 entries + NavigationRoute + cleanupOutdatedCaches, offline.html, ReloadPrompt (registerType prompt, không tự ghi đè).
- Icons sinh bằng sharp từ SVG (192/512 + maskable + apple-touch + favicon).
- Font Be Vietnam Pro tự host (latin + latin-ext + vietnamese subset, OFL).
- Workflow deploy: checkout → node 22 → npm ci → lint → test → build → upload → deploy-pages.

**File đã tạo (chính):** `package.json`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `index.html`, `.gitignore`, `.env.example`, `.github/workflows/deploy.yml`, `README.md`, `public/{favicon.svg,offline.html,icons/*}`, `scripts/generate-icons.mjs`, `src/main.tsx`, `src/app/{AppShell,router}.tsx`, `src/components/{BottomNav,ComingSoon,ReloadPrompt}.tsx`, `src/styles/{tokens,app}.css`, `src/db/{types,db,migrations,backup}.ts` + 3 test files, `src/i18n/{index.tsx,vi.ts,en.ts}`, `src/features/**`.

**Chức năng chưa hoàn thành:** Lịch dương/âm hiển thị, tạo sự kiện, reminder, Google sync (đúng phạm vi — Phase 2/3/4).

**Kết quả kiểm thử:** Xem §7. Unit 14/14 PASS; live browser 10/10 PASS (Playwright, Chromium, viewport 390×844).

**Lỗi phát hiện & đã sửa:** (1) test import path sai `../db`→`./db`; (2) `createBackup` thiếu `persist:true` trong migration → backup không ghi; (3) `replaceAll` cần lib ES2022; (4) test expectation thiếu các bảng seed; (5) set-state-in-effect (ReloadPrompt → useRef).

**Rủi ro:** 4 advisory npm moderate (glob/minimatch qua workbox-build — dev-only, không vào bundle); FAB chưa có (Phase 3); PWA install trên thiết bị thật cần ND xác nhận.

**Kết luận:** Phase 1 hoàn thành kỹ thuật + triển khai. **Trạng thái nghiệm thu: TESTING → chờ ND xem app + duyệt.**

**Trạng thái nghiệm thu:** ACCEPTED (LOG #005)

### PHASE 2 — CALENDAR & LUNAR ENGINE

**Mục tiêu:** Lịch âm Việt Nam UTC+7 chính xác + 4 chế độ xem lịch + settings lịch âm có tác dụng thật + bộ test độc lập (D-14).

**Phạm vi:** Lunar Engine (sóc/tháng nhuận/Can Chi/tiết khí/lễ), Month/Week/Day/Year views, Dashboard thật, i18n mở rộng. Chưa gồm: sự kiện (Phase 3), FAB (Phase 3), Google sync (Phase 4).

**Công việc đã thực hiện:**
- `src/engines/lunar/`: `jd.ts` (JD ↔ dương lịch), `astronomy.ts` (sóc Meeus rút gọn + kinh độ Mặt Trời), `conversion.ts` (solar2Lunar/lunar2Solar/lunarMonthLength/lunarYearLength/leapMonthOfYear), `canChi.ts` (năm/tháng/ngày), `tietKhi.ts` (24 tiết khí), `holidays.ts` (23 lễ VN), `index.ts` (API).
- Xử lý đúng ca đặc biệt: tháng 11 nhuận Quý Sửu 2033 (leapOff ≤ 0 → +12); Giao thừa 29/30; lễ âm bỏ qua tháng nhuận; tiết khí Đông chí vắt ranh giới năm.
- 4 views + switcher + swipe ( Month/Day/Week/Year); CalendarPage theo `defaultCalendarView`; DayView trả về dữ liệu trung thực (timeline trống — sự kiện ở Phase 3).
- Dashboard: âm lịch + Can Chi ngày/tháng/năm + tiết khí + lễ gần nhất.
- i18n +45 keys (views, 24 tên lễ VI/EN, dashboard).

**Kết luận:** Phase 2 hoàn thành kỹ thuật, **30/30 unit + 7/7 live PASS**.

**Trạng thái nghiệm thu:** ACCEPTED (LOG #007)

### PHASE 3 — EVENT & REMINDER (ĐANG TRIỂN KHAI)

**Mục tiêu:** Tạo/sửa/xóa sự kiện, recurrence dương + âm, exceptions, Reminder Engine, mẫu sự kiện, to-do cơ bản.

**Phạm vi:** Đặc tả §X (form, quy tắc lặp, sửa/xóa), §XI (nhắc lịch — trung thực về giới hạn PWA tĩnh), §IX.3–9.6 (âm lịch + nhuận + ngày 29/30). Chưa gồm: Google sync (Phase 4), mời người/Meet (Phase 4+), To-do nâng cao (Phase 5).

**Công việc đã thực hiện:**
- `src/engines/recurrence/solar.ts` — Recurrence dương lịch "LVP-SOLAR-RULE v1" (JSON): daily/weekly/monthly/yearly + interval N + BYDAY (weekly) + UNTIL + COUNT; chuẩn RRULE semantics (ngày 31 bỏ tháng ngắn; 29/2 chỉ năm nhuận; COUNT tính từ anchor kể cả ngoài cửa sổ truy vấn). Sửa bug auto-roll `new Date(y, m, 31)` khi dò tháng kế (kiểm tra độ dài tháng trước khi dựng Date).
- `src/engines/recurrence/lunar.ts` — Recurrence âm lịch "LVP-LUNAR-RULE v1": ngày âm cụ thể / hằng năm / hằng tháng; `leapMonthPolicy` regular_only/leap_only/both (§9.4 — năm không nhuận không tự đổi quy tắc); `day30Policy` last_day/skip (§9.5); `occurrenceKey` chống trùng cho sync Phase 4 (§9.6).
- `src/features/events/eventService.ts` — mô hình ADR-006: sự kiện đơn = 1 dòng CalendarEvent; chuỗi = EventSeries (rule JSON) + 1 anchor event; occurrence bung ảo lúc truy vấn (`getEventsBetween` — local-only; Phase 4 vật hóa EventOccurrence khi sync Google); sửa/hủy MỘT lần = EventException (modified/cancelled) + bản thay thế; xóa chuỗi = series inactive + soft-delete; reminder jobs vật hóa cửa sổ 60 ngày, id deterministic `${eventId}:${offset}:${startISO}` chống trùng, dọn job stale khi đổi giờ (REM fix EVT-SVC-09).
- `src/features/reminders/reminderEngine.ts` + `reminderBus.ts` — tick 30s khi app mở; phục hồi quá hạn khi mở lại (toast cờ overdue); quá hạn > 7 ngày → dismissed (không spam); snooze 10 phút; Browser Notification khi được cấp quyền; NotificationHistory lưu vết; trung thực D-08 (không hứa nhắc khi PWA đóng hoàn toàn).
- UI: `EventEditor` (bottom sheet 4 mục §10.1: cơ bản/thời gian/lặp/nhắc/tùy chọn, 4 mẫu sự kiện: Sinh nhật âm, Ngày giỗ, Họp hằng tuần, Hẹn bác sĩ), `EventDetailSheet` (sửa/xóa một lần vs toàn bộ chuỗi có xác nhận §10.3), `Fab` (giải quyết KI-002), `ReminderToasts`, TasksPage (CRUD + hạn + ưu tiên + hoàn thành), AgendaPage (30 ngày tới: sự kiện theo ngày + việc đến hạn).
- Views: MonthView chấm sự kiện (≤3 màu), DayView danh sách sự kiện, WeekView badge số lượng, Dashboard "Sự kiện hôm nay"; FAB trên Lịch + Home; i18n +120 keys VI/EN; CSS Phase 3 (sheet, chips, fab, toasts, tasks, dark mode).
- Cài đặt: nhóm "Thông báo" — xin quyền Notification + ghi chú trung thực về giới hạn PWA tĩnh.

**Kết luận:** Phase 3 hoàn thành kỹ thuật. **60/60 unit + 15/15 live PASS** (8 mới + 7 regression Phase 2).

**Phát hiện & sửa nhờ bộ test:**
- Bug auto-roll Date (ngày 31 → tháng kế thành mùng 3) trong monthly advance — sửa bằng kiểm tra độ dài tháng trước khi dựng Date.
- Bug trùng reminder khi đổi giờ sự kiện (job cũ id chứa giờ cũ không bị dọn) — bổ sung dọn pending job stale.
- Bug sai thứ tự trả về của `lunar2Solar` ([day,month,year]) trong `resolveInputRange` — sự kiện âm tạo sai ngày "3-03-2026"; sửa và bổ sung test EVT-SVC-10.

**Hạn chế ghi nhận:** KI-006 "Sửa từ lần hiện tại trở đi" (split series) hoãn Phase 4 khi vật hóa occurrences; hiện có: sửa một lần, sửa toàn bộ chuỗi.

**Trạng thái nghiệm thu:** ACCEPTED — tạm duyệt (LOG #011, vuốt chưa thoả mãn → KI-007)

### PHASE 3.5 — UI POLISH & TOOLS (theo 7 yêu cầu điều chỉnh của ND)

**Mục tiêu:** Nâng giao diện theo 7 ảnh ND gửi: cỡ chữ, form sự kiện, picker thay select native, đủ lựa chọn lặp, panel chi tiết ngày, vuốt Tháng↔Tuần + chip sự kiện, trang Tìm kiếm & Tiện ích.

**Phạm vi:** Chỉ UI/UX + mở rộng engine lặp monthly-nthWeekday + trang tools mới. Không đổi schema DB, không đụng Google sync (Phase 4).

**Công việc đã thực hiện:**
- Cỡ chữ: fontSize mở rộng 5 mức (small/medium/large/xlarge 19px/huge 20.5px) — `src/db/types.ts`, `tokens.css`, Settings 5 nút chọn.
- `EventEditor` viết lại toàn bộ: caption trên ô nhập, switchtoggle, stepper (khoảng cách/số lần), `PickerButton` + `PickerSheet` cho mọi dropdown; 8 preset lặp + Tùy chỉnh (freq + interval + BYDAY + nth + end until/count); dòng tóm tắt lặp tiếng Việt; giữ nguyên flow tạo/sửa một lần/toàn bộ chuỗi.
- `src/components/PickerSheet.tsx` (MỚI): bottom-sheet chọn chung — cuộn được, ✓ lựa chọn hiện tại, touch target ≥44px; ADR-007.
- `src/engines/recurrence/solar.ts`: `SolarRule.monthlyMode: 'sameDate'|'nthWeekday'` + `nthWeek` (1–4, 5=tuần cuối) + `nthWeekdayOfMonth()`; advance nhảy tháng + interval rồi tính lại thứ-N-của-tháng; 3 test mới EVT-SOL-09/10/11 (tuần 2 Thứ Ba, tuần cuối, hằng tháng thứ N).
- `src/features/calendar/useSwipe.ts` (MỚI API object): vuốt ngang prev/next + vuốt dọc up/down, ưu tiên trục lớn hơn, useRef chống mất trạng thái khi re-render.
- `MonthView`: chip sự kiện ≤2 + "+N khác" (màu theo sự kiện, chạm → chi tiết), núm handle vuốt lên → Tuần; `WeekView`: vuốt xuống → Tháng; `CalendarPage`: `SelectedDayPanel` (âm lịch + danh sách sự kiện của ngày chọn), đọc `/calendar?date=` để nhận "Đến ngày" từ Tools.
- `src/features/tools/ToolsPage.tsx` (MỚI) + route `/tools`: 4 tab — Tìm sự kiện (±12 tháng, group theo ngày, gồm occurrence chuỗi + tasks), Đến ngày, Tính khoảng ngày (kèm "tính cả ngày cuối"), Đổi âm↔dương (Can Chi ngày, hỗ trợ tháng nhuận).
- i18n +~60 keys VI/EN (fontSize, repeat presets/summary, picker, month chips, tools.*); CSS Phase 3.5 (field, switch, stepper, picker, chips, panel, tools, dark mode); version 0.7.0.

**Kết luận:** Phase 3.5 hoàn thành kỹ thuật. **63/63 unit + 23/23 live PASS** (8 mới pw-phase35 + 8 pw-phase3 + 7 pw-phase2 regression).

**Trạng thái nghiệm thu:** ACCEPTED — tạm duyệt (LOG #011)

### PHASE 3.6 — SỬA 5 LỖI ND + TỰ AUDIT (hình 6–10)

**Mục tiêu:** Xử lý 5 phản hồi: week swipe xô lệch, làm lại co/giãn tháng đúng ý, dark mode mờ, lặp tùy chỉnh dạng mã, Tools tràn khi chữ lớn; tự audit lỗi ẩn.

**Công việc đã thực hiện:**
- **MonthView 3 trạng thái** (`compact | expanded | strip`): compact = 1 dòng/tuần + chấm (hình 6, mặc định); swipe nhẹ xuống = giãn (chip tên sự kiện, ô cao — hình 7); swipe lên = co (expanded→compact→strip 1 dòng 7 ngày ngang); swipe xuống từ strip = giãn lại; handle chạm được; ở strip, ‹› chuyển tuần. `touch-action: none` trên lưới để cử chỉ dọc không xung đột cuộn trang.
- **Dark mode gốc rễ:** alias token trong `tokens.css` (`--text→--text-1`, `--text-sub→--text-2`, `--bg-card→--surface`, `--bg-subtle→--surface-2`, `--accent→--primary`) + `color-scheme` light/dark; `.input` thống nhất (border/bg/text theo token); xóa 2 block dark-hardcode; đổi màu cứng → token.
- **Week swipe:** sửa `.week-row` tràn 32px (width:100%+margin → align-self:stretch); `touch-action: pan-y` + `overflow-x: hidden` cho week/day view; `html,body overflow-x: hidden`.
- **i18n:** helper `freqKey()` sửa 3 chỗ key động sai; tóm tắt custom hoàn chỉnh; script `scripts/check-i18n-keys.cjs` (0 key thiếu); keys mới `month.expandHint/collapseHint/stripHint`.
- **Tools chữ lớn:** `.seg` wrap + ellipsis; audit cỡ Cực lớn không tràn.
- **useSwipe** dùng `useRef` (chống mất điểm chạm khi re-render).

**Kết luận:** 63/63 unit + 30/30 live PASS (10 pw-phase35 + 8 pw-phase3 + 7 pw-phase2 + 5 audit `pw-audit36.cjs`: overflow ngang, contrast WCAG, week swipe, input dark). Version 0.8.0.

**Trạng thái nghiệm thu:** ACCEPTED — tạm duyệt (LOG #011)

### PHASE 4 — GOOGLE CALENDAR TWO-WAY SYNC

**Mục tiêu:** Đồng bộ hai chiều Google Calendar theo §7/§8/§9.6: OAuth GIS (ADR-003), full+incremental sync, vật hóa occurrence âm lịch, chống trùng/vòng lặp, xung đột, hàng đợi offline.

**Điểm tựa sẵn có:** schema DB v1 đã có đủ 20 bảng sync (eventOccurrences, googleSyncStates, syncQueue, syncConflicts, eventExternalMappings, googleAccounts, calendarSources) + types tương ứng — không cần nâng schema.

**Kế hoạch 12 task:**

| ID | Task | Ghi chú |
|---|---|---|
| P4-01 | `src/features/google/gis.ts` — Google Identity Services TokenClient | Scopes tối thiểu: calendar.events + calendar.readonly; token ngắn hạn in-memory + sessionStorage; revoke/hết hạn/thu hồi (§XV — không localStorage dài hạn) |
| P4-02 | `googleApi.ts` — REST Calendar API v3 (CalendarList, Events.list pagination/syncToken/410, insert/patch/delete, instances) | Transport injectable để unit test không gọi mạng |
| P4-03 | `mapping.ts` — EventExternalMapping + idempotency (theo localEventId / googleEventId / lunarOccurrenceKey) | §7.3, §7.4 |
| P4-04 | `materialize.ts` — vật hóa occurrence chuỗi lặp (dương + ÂM) cửa sổ 24 tháng + occurrenceKey `appId:seriesId:key:ruleVersion` | §9.6; mở rộng theo thời gian |
| P4-05 | `rrule.ts` — RRULE↔SolarRule (FREQ/INTERVAL/BYDAY/UNTIL/COUNT); RRULE ngoài hỗ trợ → series google-raw (mở qua instances) | Không thêm dependency |
| P4-06 | `syncEngine.ts` — fullSync lần đầu / incremental (syncToken, 410→full an toàn); applyGoogleEvent (one-off/recurring/cancelled); chống vòng lặp qua etag+lastSyncedAt | §7.3, §7.4 |
| P4-07 | `pushQueue.ts` — drain SyncQueue idempotent, retry có kiểm soát, trạng thái Pending/Synced/Failed | §7.6 |
| P4-08 | `conflict.ts` — phát hiện sửa đồng thời → SyncConflict; resolve keep_local/keep_remote/keep_both + lịch sử; không last-write-wins máy móc | §7.5 |
| P4-09 | UI Cài đặt → Google: Kết nối/Ngắt/Thu hồi, chọn lịch đồng bộ, trạng thái sync, Đồng bộ ngay | Thay group placeholder hiện tại |
| P4-10 | Badge nguồn/trạng thái trên sự kiện + dialog giải quyết xung đột | Synced/Pending/Offline/Conflict/Failed/Reconnect |
| P4-11 | Auto-sync khi mở app + sự kiện online; trung thực: sự kiện Google dùng reminder của Google app (D-08) | + i18n |
| P4-12 | Unit test (mock API) + E2E GIS/fetch-mock + deploy #6 | Integration thật cần Client ID |

**Kèm theo (nếu kịp, phục vụ KI-006):** "Sửa từ lần hiện tại trở đi" khi đã có vật hóa occurrences.

**Kết quả thực hiện (2026-12-08):**
- **P4-01** `src/features/google/gis.ts`: loadGis/initTokenClient/requestAccessToken(prompt=''|'consent')/revokeAccessToken; token ngắn hạn trong sessionStorage (`lvp.gis.token`/`lvp.gis.expiresAt`); scopes `calendar.events` + `calendar.readonly` (§XV, ADR-003).
- **P4-02** `googleApi.ts`: CalendarList, Events.list (pagination + syncToken + showDeleted, 410 → GoogleApiError), instances, insert/patch/delete; **transport injectable** (`setApiTransport`) cho unit test không gọi mạng.
- **P4-03** `mapping.ts`: upsert idempotent — khóa `(localEventId, calendarId)` cho one-off/recurring, khóa `lunarOccurrenceKey` cho occurrence âm (N occurrence dùng chung anchor, không đè mapping nhau); `occurrenceExtendedProps` metadata §9.6 (appId, localSeriesId, occurrenceKey, ruleVersion, lunarDay/Month/Leap).
- **P4-04** `materialize.ts`: vật hóa chuỗi ÂM cửa sổ [tháng trước − 1, +24 tháng] qua `expandLunarRule` (occurrenceKey từ engine `L{day}-{month}{L}-{year}`), giữ status 'synced' khi re-materialize, đánh dấu 'cancelled' theo exceptions. Chuỗi dương RRULE chuẩn không vật hóa (sync 1 recurring).
- **P4-05** `rrule.ts`: parse/build RRULE↔SolarRule; FREQ/INTERVAL/BYDAY (thường + `2MO`→monthlyMode nthWeekday)/UNTIL/COUNT; BYMONTH/BYMONTHDAY/BYSETPOS/BYDAY-thường-trong-MONTHLY → `exact=false` (google-raw).
- **P4-06** `syncEngine.ts`: connectGoogle (CalendarList → calendarSources + googleSyncStates + googleAccounts, không lưu token); pullCalendar full→incremental (syncToken), **410 → tự full lại an toàn**; applyGoogleEvent idempotent: cancelled→soft-delete + gỡ mapping (occurrence âm chỉ hủy 1 lần), etag không đổi→skip (chống vòng lặp §7.4), local dirty→SyncConflict §7.5; **nextSyncToken chỉ lưu sau khi xử lý xong toàn bộ trang** (§7.3).
- **P4-07** hàng đợi trong `syncEngine.ts`: `enqueueEvent` gộp op liên tiếp (create+update+update → 1 item update); `drainQueue` theo seq: 404/410→bỏ item, offline/5xx→dừng giữ item retry, 4xx lặp 5 lần→'failed'; push one-off (insert/patch), chuỗi dương (1 recurring + RRULE), chuỗi âm (vật hóa + push từng occurrence + metadata, hủy occurrence riêng).
- **P4-08** trong `syncEngine.ts`: `recordConflict` (Snapshot local + google, state 'open', không trùng lặp) + `resolveConflict(keep_local|keep_remote|keep_both)`; `openConflicts()` cho UI.
- **P4-09** `SettingsPage` + `GoogleSyncSection.tsx`: nhập/lưu Client ID (DB settings, **không hardcode**, fallback env `VITE_GOOGLE_CLIENT_ID`), Kết nối (consent popup)/Ngắt kết nối (revoke), pill trạng thái + lần đồng bộ cuối, danh sách lịch Google với toggle visible, "Đồng bộ ngay", danh sách xung đột + 3 nút giải quyết, ghi chú trung thực D-08 (sự kiện Google dùng nhắc của Google app).
- **P4-10** `EventDetailSheet`: badge `Local/Google · Synced/Pending/Offline/Conflict/Failed/Local-only/Reconnect` (class `sync-badge.<status>`, màu token).
- **P4-11** `AppShell`: auto-sync silent khi mở app + sự kiện `online` (chỉ dùng token cache — không popup tự nhiên); i18n vi/en +9 badge keys + ~20 settings.google/conflict keys; `check-i18n-keys` PASS.
- **P4-12** Kiểm thử: **unit 83/83 PASS** (63 cũ + 20 mới: RRULE roundtrip/unsupported, connectGoogle, full pull + nextSyncToken, incremental etag→0 applied, 410→full, conflict, cancelled, queue gộp + drain 1 POST, offline giữ item, chuỗi âm vật hóa + metadata + idempotent, syncAll); **E2E pw-phase4.cjs 9/9 PASS** (GIS + fetch googleapis stub trong page context — không mạng thật, không Client ID thật); regression pw-phase3 8/8, pw-phase35 10/10, pw-audit36 5/5; tsc/eslint (0 error)/i18n/build PASS.
- **Client ID thật: HOẠT ĐỘNG** — ND cấp Client ID + giao quyền cấu hình (LOG #014); Agent cấu hình origins + test user trên Cloud Console; LIVE GOOGLE SYNC TEST 9/9 PASS (pull thật 12 sự kiện, push/GET/idempotent/delete trên Google thật, token + nextSyncToken thật).

**Hạn chế v1 đã ghi nhận (tự khai báo, trung thực):** (1) chuỗi ÂM chưa lan sang thiết bị mới chưa có series (pull occurrence với series lạ bị skip) — cần sync chuỗi qua thiết bị gốc; (2) RRULE google-raw (ngoài subset) mới lưu metadata raw + event lần đầu, mở đầy đủ qua instances để làm giai đoạn polish; (3) sửa/hủy 1 lần của chuỗi trên Google chưa map ngược về exception local.

**Trạng thái:** COMPLETED — sync thật ĐÃ XÁC MINH 9/9 PASS (LOG #014). Chờ ND nghiệm thu chính thức.

### PHASE 4.1 — XỬ LÝ 4 PHẢN HỒI SAU KHI ND CHẠY THỬ THẬT (hình ảnh Google Calendar app)

**Mục tiêu:** Sửa V1 (dữ liệu lệch Google), V2 (vuốt bất ổn), V3 (thông báo lặp), V4 (giãn tháng phá ngang) — phân tích + bài học ở LOG #015/#016.

**Công việc đã thực hiện (commit `27de933`, v0.9.2):**
- **V1 — Khôi phục + auto-sync:** `syncAll(token, {manual})` quét `events.dirty` re-enqueue (DB là nguồn sự thật); manual retry cả `failed` + reset attempts; auto không retry failed. `enqueueEvent` → hook `onQueueChanged` → `installAutoSync()` (syncBridge) debounce 6s → sync silent sau mutation.
- **V2 — Swipe everywhere:** `useSwipe` kích trong `touchmove` (chống touchcancel), khóa trục ±14px, touchcancel-safe; swipe zone thống nhất `.cal-body` (CalendarPage) — lưới + panel + khoảng trống; MonthView mode controlled; bỏ swipe riêng Day/Week.
- **V3 — Hết thông báo lặp:** materialize giữ state fired/snoozed của job trùng id; ReloadPrompt cooldown 24h sau dismiss.
- **V4 — Giãn thuần dọc:** expanded chỉ tăng min-height; bỏ stretch/text-align:left; chip 1 dòng ellipsis; 7 cột bất biến.
- Version hiển thị đọc `__APP_VERSION__` từ package.json lúc build (vite define).

**Kết luận:** 87/87 unit + 12/12 E2E mới (pw-phase41) + regression 39/39 PASS (phase2/3/35/4/audit36); tsc/eslint/build PASS; deploy #9.

**Trạng thái:** COMPLETED — chờ ND chạy thử lại trên máy thật + nghiệm thu.

### PHASE 4.2 — P-1…P-4 ĐÃ DUYỆT: SILENT RE-AUTH + AUTOUPDATE + SWIPE GATE (v0.9.3)

**Bối cảnh:** ND duyệt (LOG #019) + xác nhận đang chạy 0.9.2 → bác giả thuyết bundle cũ; phân tích lại chỉ ra nguyên nhân thật: V2 = touch-action:none chặn cuộn (không gate), V3 = lỗ hổng snooze fireAt (chi tiết LOG #020).

**Công việc (commit `c8d3249`):**
- **P-1** `syncBridge`: `silentToken()` (GIS prompt:'' + timeout 15s chống treo) — `syncNowSilent` re-auth silent khi thiếu token (cold start) + retry 1 lần khi 401 giữa phiên.
- **P-2** `vite.config.ts`: `registerType: 'autoUpdate'` + workbox `skipWaiting: true`; `ReloadPrompt` → toast 1.5s + tự reload khi SW mới tiếp quyền (guard hadController — lần cài đầu không reload).
- **V2** `.month-grid` → `touch-action: pan-y` + gate dọc theo scroll trong CalendarPage (đỉnh trang = vuốt xuống giãn; đáy trang = vuốt lên co; giữa = cuộn nội dung; vuốt ngang đổi kỳ ở mọi vị trí).
- **V3** materialize giữ `fireAt` job snoozed (test EVT-SVC-12).
- **P-4** E2E mở rộng 16/16 (P41-09…11 scroll gate); pw-phase35 cập nhật theo UX mới (cuộn đáy trước khi vuốt lên).

**Kết luận:** 88/88 unit + 16/16 pw-phase41 + regression 39/39; tsc/eslint/i18n/build PASS; deploy #11.

**Trạng thái:** COMPLETED — chờ ND nghiệm thu (đóng hẳn app → mở lại → Cài đặt "Phiên bản" = 0.9.3).

### PHASE 6 — SỬA 5 LỖ ND BÁO + AUDIT TOÀN TRÌNH (v0.11.0, LOG #039)

**Bối cảnh:** ND phản hồi 5 lỗi (hình 1): Cài đặt lộ thông tin kỹ thuật; mở app phải chọn lại tài khoản Google (2 lần); thêm sự kiện LỊCH ÂM ngày âm không đúng ngày đã chọn; lặp lịch âm thiếu tùy chọn; Tools (tìm ngày/đổi lịch) văng app. ND chỉ thị: audit toàn dự án → chia giai đoạn → tự động toàn trình đến khi hoàn thành mới bàn giao.

**Điều tra gốc rễ (trước khi code):**
- **#5 Tools văng (nghiêm trọng nhất):** repro Playwright nhiều vòng xác định lớp lỗi `RangeError: Invalid time value` — Date invalid đưa thẳng vào `Intl.DateTimeFormat.format()` trong ConvertTab; **app KHÔNG có ErrorBoundary** → React prod nuốt lỗi + unmount toàn cây = **màn hình trắng "văng app"**, không hiện thông báo. Trigger nhạy thời gian/dữ liệu (không tái hiện 100%) — đúng kiểu "thử thì văng" của ND. Rà thêm: cùng lớp lỗi nằm rải rác (fmtTime 2 section, AgendaPage/Dashboard/EventDetailSheet formatTime trên `ev.start` từ DB, EventEditor anchor từ `ev.start`).
- **#2 Google hỏi lại mỗi lần mở:** GIS `prompt:''` trên PWA Android (cookie bên thứ 3 bị chặn trong standalone) luôn mở cửa sổ + **không có `hint`** → máy ND có nhiều tài khoản Google → hiện trang chọn tài khoản MỖI lần mở app; mỗi lần chọn = 1 popup, thêm retry 401 = lần 2.
- **#3 ngày âm sai:** `initialForm()` gán cứng `lunarDay: 1` + `lunarMonth = tháng DƯƠNG` của ngày chọn — không chuyển đổi solar→lunar.
- **#1 Cài đặt:** card "Cấu hình Firebase" (textarea JSON + hint kỹ thuật) vẫn hiển thị dù config đã BAKE vào app từ v0.10.1; label/value dính chữ do CSS chỉ xuống dòng cho `.row-label`.
- **#4 lặp lịch âm:** chỉ 3 tùy chọn (không/hằng năm/hằng tháng).

**Công việc đã thực hiện (commit `928dcfc`, v0.11.0, deploy #22):**
- **6.1 ErrorBoundary + phòng vệ Tools:** `src/components/ErrorBoundary.tsx` — bọc ở 3 lớp (router, từng trang pager, Outlet) → lỗi render chỉ hỏng đúng vùng đó, hiện fallback "Có lỗi… Dữ liệu vẫn an toàn + Tải lại/Về Trang chủ" (KHÔNG còn màn trắng); `convertUtils.ts` (clampInt/isValidDate/safeFormatDate/parseIsoDate) + ConvertTab kẹp vùng đầu vào (ngày 1–30, tháng 1–12, năm 1200–2199, rỗng/NaN an toàn) + chặn Invalid Date trước render; SearchTab guard `ev.title ?? ''`; fix label năm âm ("Năm âm lịch" thay nhầm "Tuần"); guard fmtTime ×2 + Agenda/Dashboard/DetailSheet + EventEditor anchor; unit CV-01..06.
- **6.2 Cài đặt gọn gàng:** XÓA hẳn card "Cấu hình Firebase" khỏi UI (config bake sẵn — code vẫn hỗ trợ env/DB khi cần); Google Client ID gói vào hàng **"Nâng cao · Client ID"** thu gọn mặc định đóng; CSS `small` xuống dòng hết dính chữ; **đổi nút backup cục bộ thành "Sao lưu ra file"** (audit phát hiện trùng nhãn "Sao lưu ngay" với cloud — gây nhầm).
- **6.3 Google không hỏi lại:** `gis.ts` thêm `hint` (GIS tự chọn đúng tài khoản đã kết nối — hết màn chọn); settings mới `googleAccountEmail` (lưu từ lịch chính sau connect/sync); `syncOnAppStart()` — khi mở app CHỈ dùng token cache, không có hint thì không gọi GIS → **không bao giờ bật popup lúc mới mở**; auto-sync sau mutation vẫn silent + hint (vô hình khi session còn).
- **6.4 Ngày âm đúng ngày chọn:** `initialForm` chuyển solar→lunar TỪ ngày đã chọn; chuyển kind→Âm trong editor tự đồng bộ lại ngày âm từ ngày dương đang nhập; template (Sinh nhật/Giỗ) kế thừa đúng ngày âm của ngày chọn. E2E: chọn ô (âm 26) → editor hiện đúng 26.
- **6.5 Lặp lịch âm đa dạng:** engine thêm `repeat: 'everyNMonths'` + `intervalMonths` (1–12) + mốc pha `anchorLunarMonth/Year` (EVT-LUN-08..11 — lặp 3 tháng đúng các tháng 1/4/7/10, lệch pha tháng 2 chu kỳ 6 → 2/8, thiếu mốc → an toàn, clamp); UI: picker thêm "Mỗi vài tháng (âm)" + stepper "Cách nhau (tháng âm)"; **chips nhanh Mùng 1 / Rằm (15) / Ngày 30**; **dòng preview "Lần tới: {ngày dương}"** ngay trong editor.
- **6.6 Audit toàn trình:** sweep `pw-audit39.cjs` 12/12 (dashboard, 4 view lịch, tạo/sửa/xóa event, tasks, agenda, EN toàn tab, dark mode, export file, 0 pageerror cả phiên); sửa package.json description mojibake (bằng node — lesson B-10); cập nhật pw-phase4 (Nâng cao) + pw-cloud (bỏ bước dán config).

**Kiểm thử:** unit **121/121** (117 + 4 EVT-LUN mới, đã xóa test scratch); E2E tổng **115 PASS**: phase44 11 + real-touch 12 + phase41 18 + phase3 8 + phase35 10 + phase4 10 + audit36 5 + cloud emulator 9 + audit39 12 + verify Phase 6 (T61 6 + S62 7 + S64/65 7); lint 0 error (2 warning cũ); build PASS; **deploy #22 xác minh LIVE 6/6** (settings gọn, tools edge không văng, ngày âm khớp, everyNMonths + preview).

**Trạng thái:** COMPLETED — chờ ND nghiệm thu trên điện thoại (0.11.0).

### PHASE 6.1 — DỌN TRANG CHỦ + THIẾT KẾ LẠI BACKUP ĐÁM MÂY (v0.11.1, LOG #040)

**Bối cảnh:** ND phản hồi: (1) trang chủ còn chữ thừa lỗi thời ("Chỉ lưu trên máy" + note local-first nói "Đồng bộ Google sẽ có ở Phase 4" trong khi Phase 4 + cloud backup đã xong); (2) tạo thử vài sự kiện nhưng đám mây phình nhiều bản backup; (3) cần đề xuất chức năng PRO + kế hoạch dài hạn.

**Điều tra gốc rễ (bằng chứng, không suy đoán):**
- **Tại sao nhiều backup:** `scheduleCloudBackup()` hook vào MỌI mutation (eventService `notifyEventsChanged` — 6 đường gọi) + `updateSettings`; debounce chỉ 30s → mỗi lần ND sửa dữ liệu cách nhau >30s là sinh 1 bản backup MỚI (id timestamp riêng); prune giữ 10 → danh sách phình nhanh. Dedupe checksum chỉ giúp khi nội dung GIỐNG HẾT lần ghi liền trước.
- **Xác minh trên Firestore emulator:** query REST trực tiếp `users/{uid}/backups` — thấy mỗi lần backup = 1 doc + subcollection parts riêng.
- **Bug ẩn phát hiện khi E2E (giá trị thật cho ND):** sau reload trang, Cài đặt hiện "Chưa đăng nhập" + danh sách backup TRỐNG dù session còn — 2 nguyên nhân xếp lớp: (a) `getCloudAccount()` đọc `auth.currentUser` ĐỒNG BỘ trong khi Firebase Auth chưa khôi phục session từ persistence; (b) `getFirebaseRuntime()` gọi `setPersistence` TRƯỚC `connectAuthEmulator` (E2E) → SDK khôi phục token giả của emulator qua endpoint PRODUCTION → bị từ chối → tự đăng xuất. Fix (a) áp dụng cho production; fix (b) chỉ ảnh hưởng môi trường emulator.

**Công việc đã thực hiện (v0.11.1, deploy #24):**
- **6.1.1 Dọn trang chủ:** xóa badge "Chỉ lưu trên máy" + card note local-first khỏi Dashboard; thay bằng 1 dòng note ngắn trong Cài đặt → "Dữ liệu" (`settings.dataShortNote` VI/EN); dọn key chết (`dashboard.syncLocalOnly`, `dashboard.localOnlyNote`, `settings.backupNote`, `settings.cloudNote`).
- **6.1.2 Backup đám mây gọn gàng — "1 bản tự động + N bản lưu tay":** backup TỰ ĐỘNG giờ GHI ĐÈ lên đúng 1 doc `backups/auto` (id cố định) — số bản KHÔNG TĂNG dù ND tạo/sửa bao nhiêu sự kiện; nội dung không đổi (checksum trùng) → bỏ qua không ghi (`shouldSkipAuto`); backup THỦ CÔNG ("Sao lưu ngay") = snapshot riêng theo thời gian, **prune tự giữ 5 bản mới nhất** (KEEP_CLOUD_BACKUPS 10→5); meta thêm `reason: 'auto'|'manual'`; UI danh sách hiện nhãn **"Tự động" / "Lưu tay"** cho từng bản. Bản cũ trước 0.11.1 tự dần bị prune theo quy tắc mới.
- **6.1.3 Fix session sau reload:** `cloudAuth.getCloudAccount()` đợi `onAuthStateChanged` đầu tiên (khôi phục xong mới trả user) — hết "Chưa đăng nhập" ảo + danh sách backup trống sau khi reload; thứ tự init `connectAuthEmulator` trước `setPersistence` trong `firebase.ts`.
- **6.1.4 E2E cloud mở rộng 9→12 kịch bản:** thêm kiểm chứng auto lần 1 xuất hiện đúng 1 bản "Tự động"; auto lần 2 GHI ĐÈ (vẫn đúng 1); 6 lần lưu tay → prune còn ≤5; reset data emulator đầu mỗi lần chạy (deterministic).

**Kiểm thử:** unit **124/124** (+3 CLD-05 `shouldSkipAuto`); E2E tổng **125 PASS** = 93 regression chính (phase2 7, phase3 8, phase35 10, phase4 10, phase41 18, phase44 11, real-touch 12, audit36 5, audit39 12) + **cloud 12/12** + verify T61 6/S62 7/S64-65 7; lint 0 error; tsc/i18n/build PASS; **xác minh dữ liệu thật trên Firestore emulator bằng REST**: doc `backups/auto` duy nhất (create ≠ update time → ghi đè 2 lần), đúng 5 bản manual.

**Đề xuất chức năng PRO + kế hoạch dài hạn (trình ND duyệt — LOG #040-3):** xem §10 Working Checkpoint.

**Trạng thái:** COMPLETED — chờ ND nghiệm thu (0.11.1) + duyệt kế hoạch Phase 7–9.

### PHASE 7 — ĐA THIẾT BỊ REALTIME (v0.12.0, LOG #041 duyệt)

**Mục tiêu:** Dữ liệu (sự kiện, chuỗi, exceptions, việc, cài đặt) cập nhật NGAY giữa các thiết bị cùng tài khoản — không còn "khôi phục bằng tay qua backup" (cam kết Phương án A từ LOG #037).

**Công việc đã thực hiện (ADR-008):**
- `src/features/realtime/rtSync.ts` (MỚI): push debounce 2s sau `notifyEventsChanged`/`updateSettings` — quét 5 bảng local so signature `updatedAt` với cache, chỉ ghi record đổi (batch ≤450); apply qua `onSnapshot` 5 listeners (`users/{uid}/rt_{table}`) — chỉ nhận doc MỚI HƠN cache (last-write-wins); tombstone xóa cứng task; chống vòng lặp bằng signature cache (bằng chứng RT-E2E-07: 1 sự kiện = 1 doc sau khi 2 thiết bị cùng nhận-push); nút "Đồng bộ ngay" gọi `pushNow()` trực tiếp (bản đầu chỉ flush timer rỗng — phát hiện qua E2E 02/03).
- Kích hoạt: AppShell startup/online + sau đăng nhập cloud thành công (CloudBackupSection); `scheduleRtPush` cắm vào `notifyEventsChanged` (eventService) + `updateSettings` (SettingsContext); `rtRecordDeleted('tasks')` trong TasksPage.remove; `EventException.updatedAt` mới (3 mutator set — schema không nâng version, cột không index).
- UI: hàng "Đồng bộ đa thiết bị" trong Cài đặt — pill trạng thái (Đang hoạt động/Đang kết nối/Lỗi/Tắt) + nút ↻ đồng bộ ngay; i18n VI/EN.

**Lỗi phát hiện & sửa nhờ E2E (bằng chứng, không suy đoán):**
1. `Invalid collection reference` — Firestore bắt path collection lẻ segment: `users/{uid}/rt/{table}` (4) INVALID → đổi `users/{uid}/rt_{table}` (3) — bắt qua console RT probe.
2. Nút "Đồng bộ ngay" bản đầu chỉ `flushRtPush()` (timer rỗng → không làm gì) — sửa gọi `pushNow()` trực tiếp — bắt qua E2E 02/03 (cloud u không đổi dù A sửa).
3. pw-cloud locator `.pill` khớp 2 phần tử sau khi thêm pill RT — thu hẹp `.cloud-status-row .pill` (đồng bộ E2E cũ trong cùng commit — B-14).

**Kiểm thử:** unit **130/130** (+3 RT-01..03 mapper); E2E tổng **132 PASS** = 93 regression chính + cloud 12/12 + **RT 7/7 mới** (A tạo → B nhận REALTIME 1.6s; A sửa/xóa → B nhận; B tạo/xóa task → A nhận; settings sync; chống vòng lặp 1 doc) + T61 6 + S62 7 + S64/65 7; tsc/eslint/i18n/build PASS.

**Trạng thái:** COMPLETED — deploy #25, chờ ND nghiệm thu đa thiết bị (mở app trên 2 thiết bị cùng tài khoản Google).

### PHASE 8 — CHỨC NĂNG PRO NHÓM 1+2: 11/13 MỤC (v0.13.0, LOG #041/#042 duyệt)
**Nhóm 1 (5 mục):**
- **8.6 Nhân bản sự kiện:** `eventService.duplicateEvent(eventId, titleSuffix=' (bản sao)', newStartDate?)` — copy giữ giờ/reminders, seriesId=null, syncStatus pending; nút "⧉ Nhân bản" trong EventDetailSheet → mở editor cho ND chỉnh tiếp. EVT-SVC-14.
- **8.7 Phát hiện lịch trùng:** `eventService.findConflicts(startISO, endISO, allDay, excludeEventId?)` — ISO ngày rút gọn quét trọn ngày 00:00–23:59 (bug parse non-allDay đã fix trong quá trình viết unit), tối đa 3; EventEditor banner `.conflict-banner` (debounce 250ms, **chỉ cảnh báo không chặn lưu** — PRO-E2E-01b chứng minh vẫn lưu được). EVT-SVC-15.
- **8.8 Task→Event:** TasksPage nút 📅 "Chuyển thành sự kiện lịch" — tạo sự kiện 09:00–10:00 ngày hạn (hoặc hôm nay), reminders [30], giữ notes, task gốc `done:true`. PRO-E2E-03.
- **8.1 Google Tasks 2 chiều (KI-012 CLOSED):** `src/features/google/tasksApi.ts` (REST v1: list/insert/patch, mapper thuần TASK-API-01..05) + `src/features/sync/tasksSync.ts` (PULL theo googleTaskId + last-write-wins theo `updated`; PUSH task mới → insert, local mới hơn → patch; v1 trung thực: KHÔNG đồng bộ xóa — tombstone Google cần hàng đợi riêng); scope GIS thêm `https://www.googleapis.com/auth/tasks` (consent thêm 1 lần khi ND đồng bộ đầu tiên); UI nút "⟳ Google" + trạng thái thân thiện trong Trang Việc (chưa cấu hình Client ID → hướng dẫn vào Cài đặt — PRO-E2E-04). Verify thật với tài khoản Google của ND: sau deploy, mở Việc → bấm Google → consent → so khớp 2 chiều.
- **8.2 Split series (KI-006 CLOSED):** `eventService.splitOccurrenceFromSeries(eventId, occurrenceDate)` — exception(modified) + sự kiện độc lập giữ nguyên nội dung; nút "✂ Tách lần này thành sự kiện riêng" trong detail của occurrence; các lần khác chuỗi giữ nguyên (EVT-SVC-16 + PRO-E2E-05).

**Nhóm 2 (6 mục):**
- **8.4 PWA shortcuts:** manifest 3 shortcut ("Tạo sự kiện" `#/calendar?new=1`, "Việc cần làm" `#/tasks`, "Lịch hôm nay" `#/agenda`); CalendarPage xử lý `?new=1` mở editor tự động rồi xóa param (PRO-E2E-06). Giữ icon app trên Android/iOS sẽ thấy.
- **8.5 Tìm kiếm nâng cao:** SearchTab thêm khoảng thời gian tùy chỉnh (từ/đến) + chips lọc danh mục (EventCategory, chấm màu) áp cho cả sự kiện lẫn việc (PRO-E2E-07).
- **8.3 Xuất/nhập ICS:** `src/features/ics/ics.ts` — buildIcs (VEVENT UTC RFC 5545, escape \ , ; newline, fold 74) + parseIcsEvents (unfold, VALUE=DATE, TZID, Z) + veventToEventInput; xuất cửa sổ −6→+18 tháng gồm occurrences bung (Google/Zalo đọc được ngay — chuỗi âm không cần RRULE); nhập **hàng loạt `createEventsBulk`** (bulkPut 1 lần — bản đầu dùng createEvent tuần tự bị O(n²) chậm dần với 505 sự kiện, phát hiện qua E2E); UI 2 hàng trong Cài đặt → Dữ liệu (PRO-E2E-08: xuất 505 VEVENT → nhập lại đủ). ICS-01..06.
- **8.9 Mẫu sự kiện tự tạo:** DB **schema v2** thêm bảng `eventTemplates`; `eventTemplates.ts` (list/save-from-event/apply/delete); nút "💾 Lưu làm mẫu" trong detail sheet (cả sự kiện đơn lẫn chuỗi — dùng anchor); editor tạo mới hiện chips mẫu ND (áp giữ ngày đang chọn) + nút ✕ xóa mẫu; 4 mẫu cứng có sẵn vẫn giữ. TPL-01..04 + PRO-E2E-09.
- **8.10 Lịch sử thao tác + hoàn tác:** DB **schema v3** thêm `activityLog` (cap 50, prune); `activityLog.ts` — logActivity/listRecentActivity/performUndo với 4 loại undo: restore_records (xóa event/task/chuỗi — khôi phục snapshot + bật lại series), soft_delete_events (nhân bản/import ICS), delete_exception (tách — xóa exception + bản thay thế), delete_created; hook vào deleteEvent/duplicateEvent/splitOccurrenceFromSeries/createEventsBulk/TasksPage.remove; UI card "Hoạt động & hoàn tác" trong Cài đặt (nút ↩ từng entry, entry đã hoàn tác gạch mờ); **bài học: AppShell pager giữ cả 5 trang mounted → section phải reload qua onEventsChanged + debounce 800ms** (E2E bắt UI stale). ACT-01..05 + PRO-E2E-10.
- **8.11 Import CSV:** `src/features/ics/csvImport.ts` — parser CSV (delimiter ,/; tự nhận, quote "" escape, số dòng gốc cho lỗi), 2 mẫu: Google Calendar (Subject/Start Date/…) + tiếng Việt (tiêu đề/ngày bắt đầu/…); ngày DD/MM/YYYY (ưu tiên Việt khi mơ hồ) | YYYY-MM-DD | MM/DD (US khi >12); giờ 24h/AM-PM/9h30; thiếu giờ → allDay; tạo qua createEventsBulk; UI hàng "⬆ .csv"; lỗi từng dòng báo "Dòng N". CSV-01..07 + PRO-E2E-11.

**Kiểm thử:** unit **161/161** (+29 mới: TASK-API 5, ICS 6, EVT-SVC-16/17, TPL 4, ACT 5, CSV 7, DB v2/v3 schema); E2E tổng **139 PASS** = 93 regression chính + **PRO-1 27/27** + cloud 12 + RT 7; tsc/eslint/i18n/build PASS; deploy #26 — live bundle `index-LSjdHQOm.js` xác minh 9/9 chức năng có trong bundle + version 0.13.0.

**Trạng thái:** COMPLETED (11/13) — còn **nhóm 3: 8.12 Time Blocking + báo cáo, 8.13 Câu tự nhiên** → sau đó Phase 9 QA 1.0.

### PHASE 8 — NHÓM 3: HOÀN TẤT 13/13 MỤC (v0.14.0)

- **8.12 Time Blocking + báo cáo theo nhóm:** `src/features/reports/timeReport.ts` — `computeTimeReport(events, categories, from, to)` thuần (RPT-01..05): tổng phút giao khoảng theo categoryId, allDay KHÔNG tính giờ (đếm riêng), sort giảm dần, % làm tròn; nhóm "Chưa phân loại" cho event không category, "(đã xóa)" cho category mất tham chiếu. UI tab **"Báo cáo"** trong Tools (seg 5 tab): 4 khoảng Tuần này/Tuần trước/Tháng này/Tháng trước (thứ Hai = đầu tuần), thanh tỷ lệ `.report-bar` màu category, tổng giờ + đếm allDay; dùng `useEventRange` (fix lint setState-in-effect). PRO-E2E-12a/b.
- **8.13 Câu tự nhiên (offline, KHÔNG AI API — §13.4):** `src/features/natural/naturalInput.ts` — `parseNaturalEvent(input, today?)` regex thuần (NAT-01..07): ngày ("hôm nay/mai/mốt/tuần sau/thứ 2…/chủ nhật/3/5 — quy ước DD/MM Việt/ngày 15/7"), giờ ("9h/9h30/14:30/3 giờ chiều/9h tối/am-pm"), khung ("9h-11h/14:30-15:30" → startTime-endTime); title strip token thời gian; 1 mốc → +1h; không match → hôm nay allDay `matched:false`. UI EventEditor: gõ ≥4 ký tự khi TẠO MỚI (không hiện khi sửa — tránh ghi đè vô ý) → pill `.natural-hint` "✨ Phát hiện thời gian — bấm để điền: 14/12 · 09:00–10:00" → áp vào form. PRO-E2E-13a/b.
- **Fix CI flake ACT-05 (bài học 25):** 55 entry log tạo trong cùng 1ms → `orderBy('createdAt')` Dexie không bảo toàn thứ tự chèn khi tie → prune giữ nhầm, `all[0]` sai trên CI (local pass do chậm hơn). Sửa `nextStamp()` ISO monotonic: cùng ms bổ sung seq 4 chữ số trước 'Z' ("…5000001Z" sort đúng cả giữa các ms). Apply cho cả logActivity + performUndo.

**Kiểm thử:** unit **173/173** (24 files — +5 RPT, +7 NAT); E2E tổng **143 PASS** = phase2 7 + phase3 8 + phase35 10 (EVT35-LIVE-06 cập nhật 4→5 tab) + phase4 10 + phase41 18 + phase44 11 + real-touch 12 + audit36 5 + audit39 12 + **PRO-1 31/31** (+PRO-E2E-12/13) + cloud 12 + RT 7; tsc/lint/i18n/build PASS; CI run 49044477888 ✓ sau 1 lần fail ACT-05 flake.

**Trạng thái:** COMPLETED — **PHASE 8 XONG 13/13 MỤC** (v0.14.0, deploy #27). Còn lại: **Phase 9 QA 1.0**.

### PHẢN HỒI ND 13/12 — MẤT CLIENT ID TRÊN THIẾT BỊ (LOG #043, v0.14.1)

**Báo cáo ND:** Tab Việc bấm Google → "Chưa cấu hình Google (thiếu Client ID)" trong khi Cài đặt hiện "Đã kết nối" + đồng bộ lần cuối 06:24 — mâu thuẫn trạng thái.

**Điều tra root cause (dây chuyền code tường minh, không suy đoán):**
1. `saveClientId` ghi `db.settings.update` TRỰC TIẾP — không qua `updateSettings` → **không bao giờ `scheduleRtPush`/`scheduleCloudBackup`** → Client ID chỉ nằm trên thiết bị đã nhập, không lên cloud/RT.
2. Thiết bị khác đổi bất kỳ setting nào (font/theme…) → `updateSettings` push settings FULL-ROW với `googleClientId: null` lên cloud.
3. RT apply `handleDocChange('settings')` **put mù toàn hàng** (`settings.put(d.p)`) → thiết bị đã cấu hình **bị xóa Client ID** (chứng minh: Remote null + Local có → mất; local còn nguồn khác: cloud restore/backup cũ).
4. UI dối: `GoogleSyncSection` pill "Đã kết nối" chỉ dựa `calendarSources.some(visible)` (bảng device-local, không đụng clientId) → hiện "Đã kết nối" khi thiếu Client ID — chính là trạng thái ảnh ND.

**Đã sửa (v0.14.1):**
- `rtSync.mergeSettingsOnApply(remote, local)` — RT apply settings giờ MERGE: remote null → giữ `googleClientId`/`googleAccountEmail` local; remote có giá trị → nhận (nhập lại/đổi tài khoản lan máy khác). RT-04a/b/c.
- `saveClientId` → `scheduleRtPush()` + `scheduleCloudBackup()` — Client ID mới lên cloud ngay, hết bị đè.
- `GoogleSyncSection` pill TRUNG THỰC: `connected && configured` mới "Đã kết nối"; thiếu Client ID + source visible → pill "Thiếu Client ID" + cảnh báo hướng dẫn dán lại (Nâng cao) — dữ liệu lịch không mất.
- Tab Việc `tasks.gNeedClient` đổi wording rõ: "Google Tasks cần Client ID trên thiết bị này — vào Cài đặt ▸ Google ▸ Nâng cao để dán lại Client ID (1 lần)."

**Kiểm chứng:** unit **176/176** (+3 RT-04); E2E tổng **146 PASS** — PRO-1 **34/34** (+PRO-E2E-14a/b/c: pill đúng khi đủ/thiếu, banner mới); regression chính + cloud 12 + RT 7 PASS; tsc/lint/i18n/build PASS; deploy #28 (CI run 49047880888 ✓) — live bundle `index-DZgsA480.js`.

**Việc ND cần làm 1 lần:** trên thiết bị bị mất Client ID, vào **Cài đặt ▸ Google ▸ Nâng cao · Client ID** → dán lại Client ID → Lưu (sau bản 0.14.1, Client ID tự lên cloud và không bị mất nữa).

### PHẢN HỒI ND 13/12 (LẦN 2) — GOOGLE TASKS HTTP 403 (LOG #043b, v0.14.2)

**Báo cáo ND:** Tab Việc bấm Google → banner "Đồng bộ Google Tasks lỗi: Google Tasks HTTP 403" (Client ID đã có sau bản 0.14.1 ✓ — hết cảnh báo thiếu Client ID).

**Root cause (2 lớp):**
1. **Google Tasks API chưa bật** trên GCP project của Client ID `597092662200-…` (project `lich-viet-pro-517123` — cùng project Firebase; trước đó chỉ bật Calendar API cho sync LOG #014) → mọi request `tasks.googleapis.com` → 403 "has not been used in project… or it is disabled".
2. **Token cache không scope-aware:** `obtainToken` trả token cache NGAY dù token đó cấp từ consent cũ (trước 0.13.0 — không có scope `auth/tasks`) → 403 insufficientPermissions.

**Đã xử lý:**
- **Console (theo ủy quyền như LOG #014/#038):** Agent mở Cloud Console qua CDP (profile `gchrome-profile`) → **bật Google Tasks API** cho project `lich-viet-pro-517123` — xác minh trang API Details **"Status: Enabled"** ✓.
- **App v0.14.2:** (a) `gis.ts` lưu `response.scope` vào session (`lvp.gis.scope`) + `getCachedTokenScopes()`; (b) `tasksSync.obtainToken` **bỏ token cache thiếu scope tasks** → xin token mới (silent, consent nếu cần); gặp `tasks_insufficient_scope` → xin lại token với consent popup 1 lần rồi retry; (c) `tasksApi.classifyTasksError` parse body 403/404 phân loại `api_disabled` / `insufficient_scope` / other (TASK-API-06a/b/c); (d) banner thân thiện: API chưa bật → hướng dẫn bật trong Console; thiếu quyền → "bấm lại nút Google để cấp quyền".

**Kiểm chứng:** unit **179/179** (+3 TASK-API-06); tsc/lint/i18n/build PASS; deploy #29 (CI run 49053210298 ✓) — live bundle `index-BAdyGyYv.js`. **Chờ ND nghiệm thu:** Tab Việc → bấm "⟳ Google" → (consent Tasks 1 lần nếu hỏi) → "Đã đồng bộ Google Tasks" + task F1 lên Google Tasks.

### AUDIT SÂU TỰ ĐỘNG (LOG #044, v0.15.0 — ND chỉ thị "audit tự phát hiện lỗi ẩn sâu")

**Phương pháp:** (1) code review pattern nguy cơ toàn src/ (JSON.parse không guard, dangerouslySetInnerHTML, non-null assert ngoài test, Date không guard, Intl locale); (2) **E2E biên mới `pw-audit-deep.cjs` 8 kịch bản** (chuỗi độc natural input — emoji/500 ký tự/99:99/15/25/thứ 9; dữ liệu biên báo cáo — đảo giờ/allDay/category mất; **offline roundtrip** — tạo event/task khi offline → online; **import file rác** — ICS HTML/CSV rác; **thao tác nhanh** — 8 lần tạo liên tiếp; **jump 31/12/9999**); (3) unit mock Google transport.

**Lỗi ẩn phát hiện & khắc phục (1 lỗi thật):**
- **A-1 `googleApi.ts:89` — `JSON.parse(text)` không guard trong `call()`:** Google trả 200 với body KHÔNG phải JSON (HTML captive portal/proxy) → SyntaxError thô văng qua mọi luồng sync/undo (syncNowSilent chỉ bắt GoogleApiError). **Fix:** body rỗng → `{}`; parse lỗi → `GoogleApiError(status, 'Phản hồi Google không đúng định dạng JSON')` — các đường sync bắt status xử lý được. AUD-01..03 (googleApi.test.ts mới).
- Các vùng kiểm tra ĐÃ an toàn (bằng chứng): parseSolarRule/parseLunarRule try+clamp; backup validateBackupFile try + validate schema; firebase tolerantParseObject; tasksApi classifyTasksError (043b); timeReport guard NaN + allDay; naturalInput regex O(n) không catastrophic backtracking; csvImport guard dòng rỗng; reminderEngine Date.now() luôn hợp lệ; ErrorBoundary 3 lớp từ Phase 6.

**Kết quả:** AUDIT DEEP **8/8 PASS**; unit **182/182** (25 files, +3 googleApi); regression đầy đủ 13 suite E2E **154 PASS** (PRO-1 34 + audit-deep 8 + cloud 12 + RT 7 + 93 chính); tsc/lint/i18n/build PASS; deploy #30 (CI run 49055615707 ✓) — live bundle `index-Ca50U-E0.js`.

### PHASE 9A — VẠN NIÊN + CATEGORY CRUD + IN LỊCH (LOG #045, v1.0.0 — ND duyệt "Duyệt 9A, 10(#5)")

**Phạm vi duyệt:** 9A = (1) Vạn Niên + Giờ Hoàng đạo + lịch âm nâng cao; (3) Category CRUD + RT sync; (7) PDF/In lịch → 1.0.0. Phase 10 sau: #5 Time Blocking kéo-thả + Focus Mode. KHÔNG duyệt 9B (Web Push #2, giọng nói #6); #4 Lịch gia đình chờ đặc tả riêng.

**Dữ liệu chuẩn (đối chiếu chéo 2 nguồn độc lập, ghi trung thực):**
- **Giờ hoàng đạo theo chi NGÀY — 6 cặp xung** (nguồn: licham.vn/lich-ngay-DD-MM-YYYY 12 ngày 13–28/12/2026 phủ đủ 12 chi + Wikipedia "Giờ hoàng đạo" câu lục bát Phan Kế Bính "Đến Cửa Động Đào…" ngày Mão/Dậu khớp độc lập): Tý/Ngọ {Tý,Sửu,Mão,Ngọ,Thân,Dậu}; Sửu/Mùi {Dần,Mão,Tỵ,Thân,Tuất,Hợi}; Dần/Thân {Tý,Sửu,Thìn,Tỵ,Mùi,Tuất}; Mão/Dậu {Tý,Dần,Mão,Ngọ,Mùi,Dậu}; Thìn/Tuất {Dần,Thìn,Tỵ,Thân,Dậu,Hợi}; Tỵ/Hợi {Sửu,Thìn,Ngọ,Mùi,Tuất,Hợi}. Hắc đạo = 6 giờ còn lại.
- **Thập nhị Trực**: `trực = (chi ngày − chi tháng âm) mod 12` theo [Kiến,Trừ,Mãn,Bình,Định,Chấp,Phá,Nguy,Thành,Thâu,Khai,Bế] — verify 10 ngày trên licham.vn (16/12/2026 tháng Tý → Kiến; 20/2/2027 tháng Dần → Định) ✓.
- **Can chi giờ**: can giờ Tý = (can ngày % 5)×2 (quy tắc Ngũ thử đạo chuẩn) — khớp bảng "Giáp Kỷ ngày: Giáp Tý giờ…".
- **Trung thực (KI-015): KHÔNG triển khai "ngày hoàng đạo/hắc đạo" cấp NGÀY** — nguồn licham.vn cho bộ hoàng chi 8/4 (mâu thuẫn chuẩn 6/6), mô hình 12 thần khởi theo tháng bị bác bỏ bằng 22/02/2027 (nguồn ghi hắc, mô hình đoán hoàng) — không suy đoán chuyên môn; UI chỉ hiển thị giờ hoàng đạo + trực + ý nghĩa trực (nên/không nên 12 mục theo truyền thống Ngọc Hạp công khai).

**Triển khai:**
- **Engine `src/engines/astro/vanNien.ts`** (thuần, unit VAN-01..06): `dayTruc` (12 trực + meaning/goodFor/badFor), `hourCanChi`, `hoursOfDay` (12 giờ Tý→Hợi, giờ Tý bắt đầu 23h hôm trước, đánh dấu golden), bảng GOLDEN_HOURS 6 cặp xung.
- **Tab "Vạn niên" (thứ 6 trong Tools)**: chọn ngày → âm lịch, can chi ngày/tháng/năm, tiết khí, trực + nên/không, lưới 12 giờ (ô vàng = giờ hoàng đạo) + chú giải nguồn. i18n `tools.tabVanNien` + `tools.vn*` (13 keys). CSS `.vn-*`.
- **Category CRUD**: `categoryService.ts` (listCategories/saveCategory/deleteCategory — trùng tên chặn CATEGORY_DUPLICATE, xóa → events+tasks về null + tombstone RT + push + backup); `dedupeCategories()` chạy khi mở app (thiết bị cũ seed UUID random + thiết bị mới seed id cố định `cat-*` → gộp theo tên, giữ `cat-*`, reassign events); RT mở rộng bảng `categories` (RtTable, applyRecord tombstone, pushTableRecords, listeners); seed `DEFAULT_CATEGORIES` đổi sang id cố định `cat-viec…` + updatedAt (unit CAT-01..03, fake-indexeddb).
- **UI Cài đặt → "Danh mục sự kiện"** (CategoriesSection): thêm tên + input color, sửa inline, xóa; cảnh báo trùng tên `[role=alert]`; note "Xóa → Chưa phân loại + đồng bộ đa thiết bị". i18n `settings.group.categories` + `settings.cat*` + `common.edit/delete/save/cancel`.
- **In lịch A4**: `PrintPage` route `#/print?ym=YYYY-MM` (ngoài AppShell — không bottom nav) — lưới 7×6 + âm lịch (tên tháng âm ở ngày 1) + lễ major + tối đa 3 sự kiện/ô; toolbar "In" `window.print()`; CSS `@media print` (ẩn .no-print, ô 18mm). Nút "In lịch tháng này" trong tab Vạn niên.
- **Nhắc "Trước 1 tuần"**: REMINDER_OPTIONS thêm 10080 phút (chip "1 tuần") — hữu ích giỗ/đám cưới âm.
- **Rằm nổi bật hơn**: `.lunar-fullmoon` màu cam (#c2410c / dark #fdba74) — mùng 1 đã có từ Phase 3.

**Sửa 2 test cũ khi feature mới đụng (B-14):** EVT35-LIVE-06 5→6 tab (Tools thêm Vạn niên); AU-05/AU-06 locator "Sửa/Xóa" toàn trang bắt nhầm nút CategoriesSection của Settings ẩn trong pager ngang (x=6281) → timeout click — thu hẹp vào `.sheet .btn.primary` / `.sheet button`.

**Kết quả:** unit **195/195** (27 files, +6 VAN, +7 CAT); E2E tổng **169 PASS** — mới `pw-pro2.cjs` **15/15** (PRO-E2E-15a.1–.4 Vạn niên đối chiếu ngày mẫu 16/21/12/2026, 15b.1–.3 Print, 16a.1–.5 CRUD + PickerSheet, 16b.1–.2 RT categories 2 thiết bị + tombstone, 17a chip 1 tuần); full regression 13 suite: phase2 7 + phase3 8 + phase35 10 + phase4 10 + phase41 18 + phase44 11 + real-touch 12 + audit36 5 + audit39 12 + audit-deep 8 + PRO-1 34 + cloud 12 + RT 7; tsc/lint/i18n/build PASS; **deploy #31** (CI run 49078329240 ✓) — live bundle `index-BIsmbGfh.js`.

### PHASE 10 #5 — TIME BLOCKING + FOCUS MODE (LOG #046, v1.1.0 — ND duyệt)

**Phạm vi:** (1) **Khối giờ** — view thứ 5 của Lịch: trục dọc 0–24h, sự kiện có giờ = block kéo được (đổi giờ giữ thời lượng, snap 15′); (2) **Focus Mode** — route #/focus fullscreen: sự kiện đang diễn ra + đếm ngược + kế tiếp, giữ màn hình sáng (Wake Lock).

**Triển khai:**
- **Utils `src/features/calendar/timeGridUtils.ts`** (thuần, unit TG-01..05 — 13 test): blockGeometry (56px/h, min 30′, clamp 0..1440), isoMinutes (guard ISO rác → 9h), snapMinutes 15′, shiftTimes (dịch giữ thời lượng, clamp đầu/ngày; block chạm đáy → end = ngày kế T00:00 — chuẩn ISO cross-day).
- **`TimeGrid.tsx`**: lưới nhãn giờ mỗi 2h + đường "bây giờ" (tg-now đỏ); block = button absolute (background màu sự kiện); KÉO bằng Pointer Events (pointerdown → setPointerCapture → move > 6px = drag, preview dịch realtime; up → shiftTimes + onMove → updateEvent(startDate/startTime/endDate/endTime) — dirty + RT/cloud/sync tự động); NHẢ ngón < 6px = click mở chi tiết. `touch-action: none` trên block chống Chrome lấy cử chỉ làm scroll. **Series hiển thị cố định (không kéo)** — kéo sẽ tác động toàn chuỗi, không hợp ngữ cảnh khối giờ (ghi chú trong header view).
- **CalendarPage**: view 'timegrid' + seg "Khối giờ" (5 view); range/prev/next/periodTitle chia nhánh với 'day'; onMove → updateEvent (try/catch).
- **FocusPage** `src/features/focus/FocusPage.tsx` (route #/focus NGOÀI AppShell — fullscreen, nút ✕ về '/'): tick 1s; current = sự kiện có giờ chứa bây giờ (end gần nhất), next = bắt đầu sau bây giờ gần nhất (48h — range hôm nay+mai); đếm ngược "Còn lại X giờ Y phút" tabular-nums; **Wake Lock** nút "Giữ màn hình sáng" — chỉ hiện khi `'wakeLock' in navigator` (Chrome Android ✓; iOS Safari không có → ẩn, trung thực), release khi thoát.
- **Dashboard**: nút "🎯 Tập trung" trong card hôm nay → /focus.
- i18n `calendar.view.timegrid`, `calendar.tgNote`, `focus.*` (11 keys × 2 ngôn ngữ); CSS `.tg-*` + `.focus-*`.

**E2E `scripts/pw-pro3.cjs` 8/8** (PRO-E2E-18a view 5 + block 9h ở đúng 504px; 18b kéo +1h → DB 10:00; 18c click block (không kéo) → chi tiết; 18d kéo quá đáy → clamp 23:00 + end 00:00 ngày kế + 0 pageerror; 19a.1–.3 Focus đếm ngược + kế tiếp; 19b idle). **Bài học E2E: block dưới đáy viewport bị BOTTOM NAV ĐÈ** (elementsFromPoint = A.nav-item) — pointer events không tới block → test phải dùng viewport 390×900 (block 9h trên vùng nav); pw-pro2 16b.1 flaky timing → waitFor 20s.

**Kết quả:** unit **208/208** (28 files, +13 TG); E2E tổng **177 PASS** (pw-pro3 8/8 mới + regression 14 suite: phase2 7 + phase3 8 + phase35 10 + phase4 10 + phase41 18 + phase44 11 + real-touch 12 + audit36 5 + audit39 12 + audit-deep 8 + PRO-1 34 + PRO-2 15 + cloud 12 + RT 7); tsc/lint/i18n/build PASS; **deploy #32** (CI run 49085413212 ✓) — live bundle `index-B3gTS7aC.js`.

### PHẢN HỒI ND 13/12 (LẦN 3) — 2 LỖI KHỐI GIỜ + LỆCH CỘT SỐ TUẦN (LOG #047, v1.1.1)

**Lỗi 1 — "Khối giờ luôn hiển thị hôm nay, chuyển ngày không ăn":**
- **NNG:** `prev/next` ở view Ngày/Khối giờ chỉ `setAnchor` — trong khi TimeGrid `date={selected}` (và DayView `anchor={selected}`) → title ‹› đổi nhưng lưới đứng yên. Bug có sẵn ở view Ngày từ Phase 3.5 (gom swipe cấp trang), lộ rõ khi Khối giờ ra mắt (10#5) vì đây là view chính ND thao tác ‹ ›.
- **Fix:** case 'day'/'timegrid' trong prev/next → tính `const d = addDays(anchor, ±1)` rồi **setAnchor(d) + setSelected(d)** (deps [view, anchor]). Bấm từ tháng/Khối giờ sau khi chọn ngày vẫn đúng (selected giữ khi chuyển view).
- Bằng chứng E2E PRO-E2E-20a: block hôm nay biến mất khi ›, quay lại khi ‹.

**Lỗi 2 — "Lịch tháng lệch cột Thứ với cột lịch khi bật số tuần":**
- **NNG:** `cal-row` là grid `repeat(7, minmax(0,1fr))`; hàng có ô số tuần đổi thành 8 cột qua `.cal-row:has(.week-num)` — NHƯNG hàng ĐẦU (cal-head) có ô `week-num-head` (class KHÁC) → :has không match → head vẫn 7 cột chứa 8 ô → ô week-num-head chiếm cột 1, các nhãn Thứ trượt sang phải 1 cột so với các ô lịch phía dưới.
- **Fix CSS:** `.cal-row:has(.week-num), .cal-row:has(.week-num-head) { grid-template-columns: minmax(1.1rem, 1.4rem) repeat(7, minmax(0, 1fr)); }`.
- Bằng chứng E2E PRO-E2E-20c: bật số tuần → head 8 ô + hàng 8 ô + dx giữa nhãn Thứ đầu và ô lịch đầu = 0px (trước fix head=7).

**Ổn định E2E:** pw-pro2 16b.1 flaky khi chạy liền sau nhiều suite (timer debounce headless) — thêm nhấn "Đồng bộ ngay" trên A (pushNow trực tiếp) + waitFor 20s → 15/15 ×3 lần liên tiếp.

**Kết quả:** unit **208/208**; E2E tổng **180 PASS** (pw-pro4.cjs mới **3/3** — PRO-E2E-20a/b/c + regression 15 suite); tsc/lint/i18n/build PASS; **deploy #33** — commit `165029f`.

### PHẢN HỒI ND 13/12 (LẦN 4) — KÉO KHỐI SINH BẢN SAO SỰ KIỆN (LOG #048, v1.1.2)

**ND báo:** "di chuyển khối sự kiện → app hiểu thành nhân bản; từ lần di chuyển sau mới nhận đúng". Đ名副 thực: có 2 sự kiện giống hệt tên, bản cũ giữ giờ cũ + bản mới ở giờ mới, xóa 1 mất 1, RT bật, Google Sync "Đã kết nối", sự kiện đơn.

**Điều tra (NNG):**
- 7 kịch bản E2E local (mouse/touch CDP/flick/chéo/nhẹ/2-lần-liên-tiếp/RT 2 máy): DB luôn 1 hàng → KHÔNG tái hiện được local.
- Liệt kê mọi đường tạo row (id mới): createEvent, createEventsBulk, updateEvent-nhánh-2, splitOccurrence, duplicateEvent, restoreBackup, applyRecord RT (cùng id), **createLocalFromGoogle (id MỚI!)**.
- **GỐC RỄ: mappings (eventExternalMappings) là DEVICE-LOCAL — RT KHÔNG đồng bộ (rtSync.ts comment khẳng định).** Kịch bản 2 thiết bị:
  1. Máy A kéo block → updateEvent → queue 'update' → drainQueue: **chưa có mapping → gInsert TẠO Google event mới** (syncEngine.ts pushQueueItem).
  2. Máy B pull cùng Google event → **không mapping B → createLocalFromGoogle → TẠO ROW LOCAL MỚI** (source='google', synced) → RT đẩy ngược về A → **A có 2 khối giống hệt**.
  3. Từ lần kéo sau: mapping đã có → gPatch → không INSERT → pull có mapping → không tạo → "nhận đúng lệnh" ✓.
  - Ảnh Agenda ND gửi khớp: Read ×3, PI ×3 (1 cặp trùng giờ hoàn toàn), LG ×3 — mỗi lần kéo +1 bản.

**Fix (3 lớp):**
1. **Gắn metadata khi push:** `localToGoogleEvent` + `pushSolarSeries` thêm `extendedProperties.private = { appId, appLocalId (, localSeriesId, ruleVersion) }` — Google event từ app luôn tự nhận diện.
2. **Pull nối mapping thay vì tạo:** `applyGoogleEvent` branch `!mapping`: nếu `props.appId === APP_ID && props.appLocalId` và row local đó tồn tại (đã về máy qua RT sync events) → `upsertMapping` nối Google event ↔ row local — **KHÔNG tạo mới** (§7.4 đúng nghĩa). Fallback: local chưa có row → createLocalFromGoogle như cũ (SYNC-15).
3. **Dọn dữ liệu đã nhân bản:** `dedupeGoogleCopies()` — nhóm theo (title+start+end+allDay); nhóm có bản source='local' → xóa mềm bản source='google' + dirty=false + synced (bản copy pull). Chạy MỘT LẦN khi mở app (AppShell, cờ appMetadata `dedupeGoogleCopies:v1`). Bản google dirty/conflict không bị đụng.

**Kết quả:** unit **212/212** (28 files, +4 SYNC-14..17: pull nối mapping không tạo bản sao / fallback tạo khi local chưa có / dedupe an toàn / INSERT gắn appLocalId); E2E tổng **183 PASS** (16 suite); tsc/lint/build PASS; pw-pro2 16b.1 làm chắc thêm (nhấn "Đồng bộ ngay" theo vòng retry trong waitFor); **deploy #34** — commit `f5404a4`.

**Lưu ý ND:** máy Android mở lại app (~2s PWA tự cập nhật) → bản sao đã nhân bản bị dọn tự động ở lần mở đầu tiên; kéo tiếp sẽ không sinh thêm bản sao nữa.

### PHẢN HỒI ND 13/12 (LẦN 5) — VẪN CÒN NHÂN BẢN LẦN ĐẦU KÉO (LOG #049, v1.1.3)

**ND báo:** 1.1.2 vẫn nhân bản lần move đầu. **Gốc sót 2 lớp (được CI bắt thêm):**

1. **G-event LEGACY:** các Google event đã INSERT trước 1.1.2 KHÔNG có `appLocalId` → pull máy thiếu mapping vẫn rơi vào `createLocalFromGoogle` → tạo bản sao lần nữa. **Fix:** `findLocalDuplicateOf` — match nội dung (title + allDay + start + end) với row local chưa dirty, chưa có mapping → nối mapping thay vì tạo (SYNC-18). Không trùng gì → vẫn tạo như cũ (SYNC-19, không suy đoán).
2. **sameMoment so getTime SAI MÚI GIỜ:** Google dateTime có offset RFC3339, local không có → máy khác múi giờ (CI UTC lệch 7h) không match → **vẫn tạo bản sao — chính là lỗi thật còn tồn tại trên máy ND**. **Fix:** so WALL-CLOCK (giờ địa phương ghi trong chuỗi G) — đúng mọi múi giờ (SYNC-18 pass cả TZ +07 và UTC).

3. **dedupe cờ 1-lần bị set khi DB trống** → lần mở sau (khi có bản sao) bị skip (bắt bằng E2E pw-pro5 21a). **Fix:** chạy `dedupeGoogleCopies()` MỖI LẦN mở app (rẻ — 1 lượt quét nhóm; an toàn — chỉ xóa google-copy dirty=false synced trùng hệt title+start+end với bản local).

**Kiểm thử mới (chứng minh không còn lỗi):**
- **SYNC-18/19/20** (unit): legacy match nối mapping / không trùng vẫn tạo / **FULL-FLOW 2 thiết bị** (A kéo → INSERT → B pull không tạo bản sao, mapping trỏ đúng row RT).
- **pw-pro5.cjs 2/2**: 21a dedupe tự dọn khi mở app (bản sao xóa mềm, bản dirty giữ nguyên); 21c kéo 3 lần liên tiếp → DB vẫn 1 row.
- Unit **215/215** (28 files); E2E **182 PASS** (17 suite); tsc/lint (CI error unused params đã sửa) / build PASS **cả TZ +07 lẫn UTC**.
- Deploy **#35** (`3e3dbf6`, + `4b380b8` lint) — live `index-BIM0sE6p.js` — lần này bundle 1.1.3 xác nhận lên live.

### 10#6 CỤM A — TẠO NHANH Ô TRỐNG + RESIZE MÉP BLOCK + UNDO TOAST (LOG #050, v1.2.0)

**ND "Duyệt" toàn bộ 6 tính năng đề xuất → triển khai theo 2 cụm.** Cụm A (3 tính năng Khối giờ):

1. **Chạm ô trống tạo nhanh:** tap 1 điểm → khung 60′ (snap 15′, clamp 0–1440) → mở editor đặt tên; **chuột** kéo trên ô trống → chọn khung tùy ý (min 15′) với preview `.tg-blank-sel`. `e.preventDefault()` trong pointerdown chặn text-selection auto-scroll (`.tg-scroll` tự cuộn 154px khi kéo chuột — bắt qua E2E 22e). Touch tap-only (kéo dọc là cuộn lưới).
2. **Kéo mép block đổi thời lượng:** handle trong suốt trên/dưới block (`.tg-handle-top/bottom`, stopPropagation); resize-start giữ mép dưới, resize-end giữ mép trên, min 30′, snap 15′. Utils thuần `blankRangeFrom`/`resizeRange`/`blankSlotISO` + tests TG-06..09.
3. **Undo toast:** kéo di chuyển hoặc resize → toast "Đã cập nhật {title}" 6s + nút Hoàn tác → `updateEvent` ghi lại giờ cũ (mutation MỚI — giữ dirty cho RT/cloud, nguyên tắc (22)).

**Kiểm thử:** unit **227/227** (+TG-06..09); E2E **pw-pro6.cjs 5/5** (22a tap→editor 10:00–11:00; 22b mép dưới +1h; 22c mép trên −1h; 22d undo toast; 22e chuột kéo 1h30) + full regression 18 suite PASS. Deploy **#36** (`80a335f`) ✓.

### 10#6 CỤM B — TÌM KIẾM TOÀN CỤC + KHỐI GIỜ TUẦN + MỞ MAPS (LOG #051, v1.3.0)

1. **Tìm kiếm toàn cục (4):** route `#/search` trong AppShell (ngoài pager) + nút 🔍 trên header Dashboard; quét events (title/notes/location, LIMIT 20 theo start) + tasks (title/notes); bấm kết quả sự kiện → `#/calendar?date=` (jumpDate có sẵn — CalendarPage tự strip param sau khi áp); việc → tab Việc.
2. **Khối giờ TUẦN (5):** seg phụ Ngày|Tuần khi view Khối giờ; TimeGrid nhận `days: Date[]` — 7 cột `.tg-col` song song + đầu cột Thứ/ngày (ô hôm nay nổi bật), block per-column theo ngày; chạm cột nào → tạo nhanh đúng ngày đó; ‹ › bước ±7 (đồng bộ anchor+selected — LOG #047), periodTitle dạng `07-12 — 13-12` (tuần đầu tuần = thứ 2). Handler blank thuần qua `data-day` trên target — **react-compiler cấm closure tạo trong render truy cập ref** (deploy #37 lần 1 fail lint "Cannot access refs during render" → fix, E2E 5/5+8/8 xác nhận không thoái hóa).
3. **Mở Google Maps (6):** chi tiết sự kiện có địa điểm → chip "Mở bản đồ" → `google.com/maps/search/?api=1&query=` (encodeURIComponent).

**Kiểm thử:** E2E **pw-pro7.cjs 8/8** (23a tìm sự kiện; 23b bấm kết quả → Lịch chọn đúng ngày; 23c tìm việc; 23d tuần 7 cột + chạm cột thứ-3 → editor đúng ngày 08:00; 23e block đúng cột hôm nay; 23f ‹ bước −7 ngày; 23g link Maps); full regression **18 suite PASS** (gồm pro1 34, pro6 5/5, real-touch 12/12, cloud 12, rt 7); unit 227/227. Deploy **#37** (`9c2af93` fail lint + `ed43715` fix → success) — live bundle `index-DzTFNyUR.js` xác nhận chứa đủ 3 tính năng.

**Bài học:** (31) mỗi `newContext()` Playwright = IndexedDB riêng — dữ liệu seed ở block này KHÔNG thấy ở block khác; (32) `.tg-scroll` tuần bị week-head + seg đẩy thấp — đáy viewport ~802px, chọn giờ chạm ≤ 480′ trong E2E; (33) react-compiler lint: KHÔNG tạo closure truy cập ref khi render (HOF `handler(day)`) — truyền ngày qua `data-*` rồi đọc `dataset` trong handler.

### PHẢN HỒI ND 13/12 (LẦN 6) — KHỐI GIỜ TUẦN KHÔNG VUỐT ĐƯỢC (LOG #052, v1.3.1)

**ND báo (kèm ảnh):** tab Khối giờ mục Tuần không vuốt được, chỉ tap tạo sự kiện. **Gốc rễ 2 lớp:**

1. **`{...swipe}` bị MẤT trên tg-zone** (nghiêm trọng — do LOG #050): khi viết lại CalendarPage ở Cụm A, div `.cal-swipe-zone.tg-zone` render không còn spread handlers → useSwipe chưa từng gắn vào view Khối giờ (chứng minh bằng `__reactProps$` trên DOM node: chỉ có className+children). Chế độ Ngày cũng dính — không ai phát hiện vì chưa test swipe timegrid.
2. **`.tg-col { touch-action: none }`** chặn cả cuộn dọc lưới tuần (grid cao 1344px trong viewport 526px — ND không thể kéo xuống xem giờ dưới).

**Fix:** trả lại `{...swipe}` + `.tg-col` → `pan-y` (cuộn dọc native; block kéo dọc vẫn `touch-action:none` riêng). Điều tra bằng instrumentation DOM (đếm touchstart/move + cancelable + elementsFromPoint) — touchmove vẫn về JS dù Chrome latch dọc → useSwipe bắn đúng ý đồ cuối (bài học B-11).

**Kiểm thử:** `pw-pro8.cjs 5/5` (24a vuốt ngang tuần ±7 (đổi kỳ vọng theo quy ước app: vuốt TRÁI = kỳ KẾ); 24b cuộn dọc scrollTop 0→251; 24c tap tạo nhanh không thoái hóa; 24d vuốt ngày vẫn ăn) + regression pro2/pro3/pro6/pro7/real-touch/unit 227. Deploy **#38** (`53c96c6`) ✓.

### 10#6-CỤM C — ĐẾM NGƯỢC LỄ TIẾT + GIỜ LÀM VIỆC (LOG #053, v1.4.0)

1. **Đếm ngược lễ tiết Việt (P2):** `src/features/countdown/upcoming.ts` — tái dùng bảng lễ dương/âm đã đối chiếu Phase 2; occurrence kế tính TRỰC TIẾP (`nextSolarOccurrence` năm này/năm sau; `nextLunarOccurrence` qua lunar2Solar 2 năm âm — Chạp 29/30 xử như getLunarHolidays; bỏ tháng nhuận); card "Sắp đến" top 3 trên Dashboard (icon 🌙/🎉, "Còn N ngày"/Hôm nay/Ngày mai, ≤7 ngày nền đỏ), chạm → Lịch ngày lễ.
2. **Giờ làm việc (P4):** settings `workStartMin/workEndMin/dimOutsideWork` (mặc định 08:00–17:00, bật); TimeGrid tô sọc mờ 2 dải ngoài giờ (day + từng cột tuần, pointer-events none); UI Cài đặt card "Giờ làm việc" (2 time input + toggle; `normalizeWorkRange` clamp/swap/min 60′); settings đi theo RT/cloud sẵn (28).

**Kiểm thử:** FEST-01..05 + WU-01..04 (unit **236/236**); `pw-pro9.cjs 5/5` (25a card top-3 có Tết; 25b chạm lễ → lịch 25/12/2026; 25c đổi giờ làm 12:00 → shading top=672px chính xác; 25d tắt → hết shading). Deploy **#39** (`96ec8ab` fail lint no-useless-assignment + `8aa4ffc` fix) ✓.

### 10#6-CỤM D — LỊCH RẢNH + DATA DOCTOR + POMODORO (LOG #054, v1.5.0)

1. **Lịch rảnh — Free-Slot Finder (P1):** `src/features/freeslot/freeSlot.ts` thuần (mergeIntervals + findFreeSlots — bận cắt mép cửa sổ đúng, max 12 khung); Tools tab thứ 7 "Lịch rảnh": chọn ngày + thời lượng (15–120′) → khung rảnh trong giờ làm; nút "Dùng khung này" → `/calendar?date=&slot=HH:mm-HH:mm` → CalendarPage đọc param mở editor tạo nhanh khung đó.
2. **Data Doctor (P3):** `src/features/doctor/dataDoctor.ts` thuần quét 3 loại: (a) **bản sao trùng lặp** title+start+end+allDay (hệ quả sync lỗi cũ — giữ bản CŨ nhất); (b) **exception mồ côi** (seriesId không tồn tại); (c) **dirty kẹt** >7 ngày (thông tin). UI Cài đặt nhóm Dữ liệu: nút 🩺 Quét → report + nút Dọn — deleteEvent từng bản (undo qua Hoạt động + RT/cloud tự động), xóa cứng mồ côi.
3. **Pomodoro (P5):** `src/features/focus/pomodoro.ts` thuần (work→break vòng lặp, clamp 1–120′, mm:ss); Focus Mode thêm seg "Đếm ngược | 🍅 Pomodoro"; đếm phiên qua db.appMetadata `pomo:YYYY-MM-DD`; settings `pomodoroWorkMin/BreakMin/AutoEvent` (25/5/off); bật auto → hoàn tất phiên work tự tạo sự kiện "🍅 Tập trung" đúng khung đã làm. react-compiler purity: `Date.now()` trong handler bị cấm → dùng state `now` (mạch 1s).

**Kiểm thử:** FS-01..05 + DD-01..05 + PO-01..04 (unit **250/250**); `pw-pro10.cjs 8/8` (26a 3 khung rảnh đúng; 26b Dùng → editor 10:00–13:00; 26c quét phát hiện bản sao nhân bản IDB → Dọn → sạch; 26d pomodoro chạy/dừng/đếm phiên); cập nhật E2E cũ 6→7 tab Tools (B-14); regression **18 suite PASS**. Deploy **#40** (`2635d06`) — live `index-N5lfvemd.js` xác nhận đủ 5 tính năng ✓.

**Bài học mới:** (34) **spread handlers qua JSX `{...swipe}` bị mất khi viết lại JSX** — điều tra React bằng `Object.keys(node.__reactProps$)` đọc props thật trên DOM; regression E2E phải có case swipe cho MỌI view mới; (35) vue-compiler purity cấm `Date.now()` trong handler tạo-in-render — dùng state giờ đã có; (36) tab mới → cập nhật assert đếm tab trong E2E cũ NGAY trong commit (B-14 lặp lại lần 2).

## 5.1 PHASE A — AUDIT TOÀN TRÌNH + KẾ HOẠCH NÂNG CẤP v2 (LOG #055, v1.6.0 — 2026-12-14)

**Bối cảnh:** ND duyệt `Nang_cap_Prompt.md` (MASTER PROMPT V2 — UI/UX redesign + AI Smart Planner + Notebook + Sổ hạn giấy tờ + Smart Capture + Life Timeline; nguyên tắc cao nhất: bảo toàn mã nguồn + dữ liệu + chức năng đã nghiệm thu; KHÔNG xây lại từ đầu). ND đồng ý 6 khuyến nghị: thứ tự phase (Notebook → Sổ hạn → Planner → Capture → Timeline), FAB menu tạo nhanh 4 loại, entry 4 phân hệ mới từ Dashboard Quick Access (không tăng tab chính), attachment MVP local-only ≤5MB, OCR Tesseract.js lazy-load, mỗi phase 1 deploy.

**Audit baseline (mục II):**
1. **Unit 251/251** (30 files) — bắt 4 test NAT fail do trôi ngày → điều tra ra **lỗi thật `naturalInput.ts`**: `parseNaturalEvent(input, today)` nhận mốc tham chiếu nhưng `parseExplicitDate` + helper dùng `new Date()` riêng → "mai/tuần sau" tính theo ngày hiện hành, mốc truyền vào bị bỏ qua. Fix: `dateFrom(base, offset)` + truyền `today` xuyên suốt; thêm NAT-08 regression (today=01/06/2026 → mai=02/06, tuần sau=08/06).
2. **E2E 23/23 suite PASS** (pw-pro1..pro10, phase2/3/35/4/41/44, real-touch, audit36/39/deep, rt, cloud) — 3 suite (pro6/pro7/pro8) hardcode ngày `2026-12-13` / tuần `07-12` → fail khi trôi sang 14-12; sửa tính động (TODAY + weekTitle offset). Bài học B-5 (test cứng mốc thời gian) lặp lần 3.
3. **Cơ sở hạ tầng dev**: `firebase.json` (emulator auth 9099/firestore 8080 + ws 9150) commit vào repo — trước đây tạo tạm rồi xóa, mỗi lần audit phải nhớ lại; JDK 21 portable `%TEMP%\codev\jre21\jdk-21.0.13.1+2-jre` (JAVA_HOME trước khi start emulator). Vite preview phải `--host 127.0.0.1` (mặc định bind [::1] — E2E 127.0.0.1 ERR_CONNECTION_REFUSED).
4. **Phân loại chức năng hiện có:** ACCEPTED (deploy live, ND dùng): Lunar/Reminder, 4 views + Khối giờ, Google Calendar/Tasks sync, RT đa thiết bị, Cloud backup, Hoạt động undo, ICS/CSV, Mẫu, Vạn niên, In lịch, 7 tab Tools, Dashboard upcoming/freeslot-quick, Pomodoro, Data Doctor. Cần máy thật để verify: PWA install, Wake Lock iOS, notification OS. Flaky đã biết: pw-cloud khi chạy ngay sau ≥5 suite (emulator giữ state — chạy lại đơn PASS), pw-pro1 filechooser (chạy ngay sau restart server — chạy lại PASS).

**Kế hoạch 9 phase đã duyệt:** A-audit (1.6.0, XONG) → B-prototype UI/UX 12 màn (trình ND duyệt trước khi code) → C-UI Foundation (1.7.0) → D-Notebook Dexie v4 (1.8.0) → E-Sổ hạn giấy tờ + bảo dưỡng Dexie v5 (1.9.0) → F-AI Smart Planner offline (2.0.0) → G-Smart Capture OCR lazy (2.1.0) → H-Life Timeline (2.2.0) → I-Final QA (2.3.0). Cam kết: không API trả phí/không Storage/không Cloud Functions; WebLLM chỉ nghiên cứu; Family Hub/Habit/Push chỉ đặc tả.

Deploy **#41** (`cec027f`) — live `index-DW4SlDyp.js`.

**Bài học mới:** (37) **E2E hardcode ngày/tuần là bom nổ chậm** — mọi expect ngày phải tính động từ `new Date()` (TODAY/weekTitle offset); suite chạy theo lịch/ngày khác sẽ sai không do app; (38) `Set-Content -Encoding UTF8` PowerShell 5.1 chèn BOM → Vite build `Unexpected token '﻿'` (package.json) — dùng `[IO.File]::WriteAllText(..., UTF8Encoding($false))` hoặc Edit tool; (39) Vite preview mặc định bind IPv6 `[::1]` — E2E trỏ 127.0.0.1 phải `--host 127.0.0.1`.


## 5.2 PHASE C — UI FOUNDATION (LOG #056, v1.7.0 — 2026-12-15)

**Bối cảnh:** Phase B (prototype 12 màn + `docs/UI_UX_REDESIGN.md`) đã ND duyệt. Phase C áp UI/UX foundation vào code thật theo `Nang_cap_Prompt.md` §4.2/§4.4/§4.5/§4.6 — KHÔNG đụng engine lịch/sync. Token dùng bộ thật trong `tokens.css` (`--primary/--surface/--radius-card/--shadow-card`…), KHÔNG dùng tên token prototype.

**Đã triển khai:**
1. **Dashboard Command Center 8 khối** (`DashboardPage.tsx` rebuild + `dashboardLogic.ts` thuần): A chào theo buổi + can chi · B Overview 4 ô (`dash-overview`) · C hero "Sự kiện tiếp theo" (`next-event`, end-exclusive, đang diễn ra → -1) · D dòng thời gian (`dash-timeline`) · E việc ưu tiên (`dash-tasks`, chỉ hiện khi có việc) · F sắp tới lễ tiết (`upcoming-card` — giữ Phase 1.4.0) · G truy cập nhanh (`dash-quick`) · H năng suất + 🎯 (`dash-productivity`/`focus-entry`) · giữ `search-entry`. Logic thuần greetKeyOf/summarizeDay/nextEventOf/priorityTasks/dayProgressPct + unit DCC-01..06 (257/257).
2. **FAB menu 4 loại** (`FabMenu.tsx` — `fab-main/fab-event/fab-task/fab-note/fab-doc`): chỉ Dashboard dùng; Calendar giữ Fab cũ. note/doc → `/notebook` `/docs` (coming soon).
3. **EventEditor progressive disclosure** (`adv-toggle`/`adv-body`): tạo mới thu gọn phần nâng cao (kind → notes), SỬA mở sẵn (`advOpen = editing !== null`).
4. **Settings 2 tab** (`set-basic`/`set-adv`, mặc định Cơ bản) + card "Trang chủ" bật/tắt 7 khối qua `settings.dashboardHidden: string[]` (types + DEFAULT_SETTINGS, không cần schema mới).
5. **Routes mới:** `/sync` (`SyncCenterPage` — trạng thái RT/cloud/Google qua `listCloudBackups`/`getCloudLastBackupInfo`, không đụng DB trực tiếp) + `/notebook` + `/docs` (`ComingSoonPage` khai báo trung thực 1.8.0/1.9.0).
6. **i18n vi/en** keys mới (dashboard.*/fab.*/event.advanced/settings.tab*/home.*/sync.*/nb.*/doc.*/common.close|back); **CSS Phase C** append app.css dùng token thật.

**2 lỗi thật phát hiện + fix (mục đích chính của phase C là bắt lỗi UI foundation trước khi xếp layer mới):**
- **Ghost-click đóng sheet ngay sau khi mở** (regression khai phá bằng CDP touch vuốt ngang/dọc rồi tap cột): tap → pointerup mở sheet (React render sync) → **cú click do chính cú tap dispatch sau đó** rơi vào `sheet-backdrop` (sheet còn đang animation trượt lên) → `onClose` → sheet tự đóng trước khi ND nhìn thấy. v1.6.0 "PASS" vì editor cũ khác timing. Fix: guard `openedAtRef` — bỏ qua click backdrop trong 350ms đầu sau khi mở. Bằng chứng qua timeline sampler 60ms (sheets=0 xuyên suốt → fix sheets=1).
- **Khối Dashboard "đóng băng" dữ liệu lúc mở app**: DashboardPage là trang pager (mount 1 lần) — useEffect tasks/pomo chỉ chạy lúc mount → tạo việc ở tab khác, quay về Trang chủ khối E trống (cả v1.6.0 cũng vậy). Fix: reload theo `useLocation().pathname`.
- Fix phụ: toast Cài đặt **tự ẩn sau 4s** (trước đây treo vĩnh viễn — Cài đặt nằm trong pager nên toast che thao tác trang khác sau khi vuốt lại) + `.fab-menu` thiếu `pointer-events: auto` (kế thừa `none` từ `.fab-wrap` p51 — menu không bấm được).

**E2E:** suite mới `pw-pro11.cjs` **17/17** (8 khối, FAB menu 4 loại điều hướng đúng, adv tạo mới đóng/sửa mở, settings 2 tab phân vùng, tắt/bật khối Trang chủ, /sync, coming soon, 0 pageerror). **Patch 22 suite cũ** theo Phase C: (a) FAB Dashboard giờ là menu → thêm click `fab-event` ở các vị trí route Dashboard; (b) fill date/time/CSV-ICS-file sau khi tạo editor mới → click `adv-toggle` trước; (c) các thao tác Google/cloud/ICS/CSV/Doctor/Activity → click `set-adv` sau goto settings; **reload/reset app làm tab Cài đặt về Cơ bản** (state secTab reset) → phải set-adv lại sau MỖI reload (pw-cloud CLD-06/07 autoRows=0 do đếm card cloud ở tab Cơ bản); (d) `input[type=file]` Cài đặt giờ 3 cái: 0=restore JSON, 1=ICS, 2=CSV (pw-audit-deep AD-05/06 dùng nhầm 0 → "Khôi phục thất bại"); (e) openDevice (rt/pro2) bật tab Nâng cao → thao tác Danh mục/Số tuần cần `set-basic`. Unit **257/257** + E2E **23 suite tự động PASS** (pw-phase4-live cần ND đăng nhập popup Google — đã patch set-adv sẵn).

Deploy **#42** (`1a35032`) — live v1.7.0 xác minh.

**Bài học mới:** (40) **Pager 5 trang mounted → state trong trang không reset khi goto lại route** — E2E phải set lại tab sau reload; app không thể giả định remount; (41) **tap touch mở sheet + click cú tap sinh SAU đó** — mọi sheet-backdrop dismissal phải có ghost-click guard (đặc biệt khi mở sheet từ handler pointerup); (42) **console.log trong render + sampler DOM 60ms là công cụ bắt "render nhưng không commit"/mở-rồi-đóng** — Console/pageerror không đủ; (43) `input[type=file]` ẩn phải đếm lại index mỗi khi thêm section mới; (44) hiệu ứng "dữ liệu không cập nhật khi quay lại tab" trên pager: mọi khối live-data cần reload theo route change (deps pathname).


## 5.3 PHASE D — NOTEBOOK (LOG #057, v1.8.0 — 2026-12-15)

**Bối cảnh:** ND duyệt Phase C → duyệt Phase D. Đặc tả `Nang_cap_Prompt.md` §6 (Notebook) + prototype màn 7 (`docs/UI_UX_REDESIGN.md` §4.7).

**Đã triển khai:**
1. **DB Dexie v4** (bảng mới — nguyên tắc "chỉ thêm store", giữ nguyên v1–v3): `notebooks` (id, sortOrder, deleted, updatedAt) + `notes` (id, notebookId, state, pinned, favorite, updatedAt, trashedAt). `CURRENT_SCHEMA_VERSION` data 1→**2** — backup từ bản mới hơn chặn restore về app cũ; backup cũ restore lên được (createBackup quét `database.tables` — **bảng mới tự nằm trong backup/restore/cloud không cần sửa backup.ts** — NDB-15 chứng minh). Sổ mặc định "Ghi chú" id cố định `nb-default` seed **lazily** (`ensureDefaultNotebook` — thiết bị cũ không có populate).
2. **noteService** (thuần + DB): CRUD note/notebook; `filterAndSortNotes` 6 filter (all/pinned/favorite/archived/trashed/notebook — ghim trước, mới trước); `searchNotes` title+body+tags; `tagsFromString` normalize; `titleOfNote` (rỗng → dòng đầu body cắt 60); `bodySnippet` (bóc markdown-lite, checklist → ☑/☐); trash/restore/archive; xóa sổ MỀM (deleted:true) + **notes chuyển về sổ mặc định**; hardDelete → tombstone RT; **draft recovery** (`noteDraft` appMetadata + `draftIsNewer`).
3. **NotebookPage** (route `/notebook` thay coming soon): chips lọc 5 + chips sổ (+ sổ mới/đổi tên/xóa qua prompt/confirm) + search trong trang + card (icon sổ/title/snippet/meta/tags/badge) + FAB ⊕ tạo ngay (note rỗng vào DB TRƯỚC — không mất khi app chết); mở editor qua `?edit=<id>`/`?new=1[&nb=]` (search hit + PWA dùng chung); **param mất → đóng editor** (bug hash-only goto same-document phát hiện qua E2E).
4. **NoteEditor** overlay full-screen: toolbar markdown-lite (H/B/I/list/checklist/link qua setRangeText), **autosave 800ms** + trạng thái "Đang lưu…/Đã lưu ✓", **flush pagehide/visibilitychange/unmount**, **draft banner khôi phục khi draft mới hơn note**, preview markdown-lite (checklist click toggle sửa đúng dòng source — parser giữ `line` index), tags input, chọn sổ, pin/fav/archive/trash/restore/xóa vĩnh viễn. Ghost-click guard 350ms (bài học LOG #056).
5. **notesRender** thuần: parseNoteBlocks (heading/list/checklist/paragraph + inline bold/italic/code/link **chặn javascript:** — SAFE_HREF, render qua React element không dangerouslySetInnerHTML); toggleChecklist theo dòng.
6. **RT sync mở rộng** `notebooks`/`notes` (push + apply + tombstone + listener) — tổng 7 bảng + settings; **cloud backup/restore tự phủ** (không sửa code).
7. **SearchPage** mở rộng section "Ghi chú ({n})" → bấm → `/notebook?edit=<id>`.
8. **i18n** nb.* ~45 keys vi/en + CSS Phase D.

**Lỗi thật phát hiện + fix:**
- **EventEditor cho tạo event end < start** (bắt qua pw-pro11 DASH-02 chạy lúc 15:xx: tạo 16:30–10:00 — end lọt quá khứ → hero "Sự kiện tiếp theo" ẩn; suite PASS từ Phase C chỉ vì chạy lúc ~01h — **bài học B-5 lặp lần 4: thời điểm chạy suite che bug**). Fix app: `editorTime.ts` thuần (EDT-01..04) — đổi start qua end → giữ end nếu vẫn sau start, ngược lại end = start + max(thời lượng cũ, 30′) snap 15′; fix suite fill CẢ 2 giờ.
- **hash-only goto là same-document navigation** — `p.goto('#/notebook')` không reload, state editor cũ còn → `nb-overlay` chặn click (Playwright "subtree intercepts pointer events"). Fix app: NotebookPage đóng editor khi param mất; fix suite: dùng `p.reload()` cho deterministic.
- **`.fab` gốc có `top:-3.5rem` ghi đè fixed positioning** — `.fab-solo` của Notebook chỉ định `bottom` nhưng top thắng → FAB trôi ngoài viewport ("element is outside of the viewport"). Fix: `.fab-solo { top: auto }`.
- **pw-phase4 + pw-audit39 bị SÓT patch set-adv từ Phase C** (pw-phase4 dùng `navTo` không phải `goto settings` nên script patch Phase C không match; card Google/Backup ở tab Nâng cao) — fail muộn 1 phase. Fix: click `set-adv` sau navTo/click settings (bài học B-14 lại: patch theo CLASS THAO TÁC (mọi navTo+goto settings) không theo vị trí file).

**Kiểm thử:** unit **276/276** (33 files — thêm NDB-01..15 + EDT-01..04); E2E **pw-pro12 mới 13/13** (NB-01..11 + ERR: seed sổ mặc định, autosave, reload giữ, tags, pin/fav, archive/trash/restore, sổ CRUD + note chuyển sổ, search trong + toàn cục, markdown preview checklist toggle, draft recovery, empty trash, 0 pageerror); **regression 22 suite tự động PASS** + pw-rt 7/7 + pw-cloud 12/12 (notebooks/notes vào backup — CLD-E2E-09 rows tăng). lint 0 errors; build v1.8.0.

Deploy **#44** (`d841774`) — live v1.8.0 xác minh.

**Bài học mới:** (45) **B-5 lặp lần 4 — PASS/NFAIL phụ thuộc giờ hệ thống chạy suite** (end mặc định 09–10h lọt quá khứ buổi chiều); mọi thao tác giờ trong E2E phải fill ĐỦ start+end tính động; (46) **hash-only goto = same-document** — suite muốn state mới phải `p.reload()`; (47) **CSS shorthand vị trí: top thắng bottom khi cả hai được set** — ghi đè class nền phải `top: auto` tường minh; (48) **flush-on-unmount/pagehide ghi đè dữ liệu can thiệp DB** — E2E can thiệp DB phải làm sau khi mọi editor đã đóng/reload xong.


## 5.4 PHASE E — SỔ HẠN GIẤY TỜ (LOG #058, v1.9.0 — 2026-12-15)

**Bối cảnh:** ND duyệt Phase D → duyệt Phase E. Đặc tả `Nang_cap_Prompt.md` §7 + `UI_UX_REDESIGN.md` §4.8.

**Thiết kế (theo §7):** hồ sơ giấy tờ là **nguồn gốc dữ liệu** — Calendar/Tasks chỉ tham chiếu qua `eventLink`/`taskLink` chống trùng (§7.9). Dexie **v5** thêm 3 bảng: `docProfiles`/`docRenewals`/`docMaintenances`; schema data **2→3** (backup mới chặn restore về app cũ). Nhóm A/B/C (cá nhân/phương tiện/hợp đồng); `DocReminder` mốc nhắc mặc định 90/30/7/1/0 ngày tắt/bật từng mốc; `VehicleExt` (biển số/số km hiện tại/lần bảo dưỡng kế theo ngày∨km∨cả-hai + chu kỳ ngày/km); `RenewalRecord`/`MaintenanceRecord` lịch sử; identity che `•••• XXXX` (không nạp lại giá trị thật vào editor sau khi lưu).

**Trạng thái tự tính (§7.8):** `docStatusOf` — active/expiring (≤30 ngày)/due (hôm nay)/expired (+ archived/renewing đè); `docSeverityOf` 3 mức; `maintenanceDueOf` date|km|either — điều kiện đến trước thắng (km quy đổi ~100km/ngày); `docAlertsOf` gộp cảnh báo hồ sơ + bảo dưỡng cho Dashboard (`dash-docs`/`dash-doc-alert`, severity≥2, tối đa 4).

**Code:** `docService.ts` (thuần + DB: CRUD, renewDoc cập nhật eventLink đồng bộ, logMaintenance cập nhật km kế, linkExpiryEvent EventInput đúng dạng + reminders từ mốc nhắc ×1440′ + notes che mã, linkRenewalTask/linkMaintenanceTask upsert chống trùng, updateVehicleKm km không lùi); `DocsPage` (#/docs thật thay coming soon — chips nhóm + lưu trữ, card cảnh báo, card hồ sơ status chip + hạn + mã che + cảnh báo bảo dưỡng, 3–4 nút nhanh Gia hạn/Tạo sự kiện/Tạo việc/Ghi bảo dưỡng qua prompt flow); `DocEditor` overlay (mốc nhắc tắt/bật, vehicle fields, lịch sử gia hạn + bảo dưỡng); RT mở rộng `docs`/`doc_renewals`/`doc_maintenances` (tombstone); SearchPage "Giấy tờ ({n})"; Settings toggle "Sổ hạn giấy tờ"; CSS Phase E block append (chip.danger/warn/info, doc-form-2col…).

**Lỗi thật fix khi test:** (a) **flow tạo mới hỏng hoàn toàn** — `DocEditor.save()` guard `if (!doc) return` trong khi editor mới render `doc={null}` → tạo hồ sơ không bao giờ lưu; thêm nhánh createDoc + guard form-trống + wire `defaultGroup` từ param `?new=1&group=vehicle`; (b) **mở editor-setSearchParams({}) re-run effect → setEditingId(null) đóng ngay** (pattern Phase D: giữ param khi mở, chỉ clear khi đóng); (c) **toggleArchive ghi DB nhưng form stale → tryClose→save() ghi đè ngược archived=false** (bài học 48 lặp lại trong nội bộ editor — đồng bộ setForm sau updateDoc cho archive/renewing).

**Fix phản hồi ND (v1.9.1, deploy #48):** ND nhập mới hồ sơ báo **"các trường bị che"** — nguyên nhân: pattern overlay Notebook dùng lại cho DocEditor nhưng **không có scroll container** (`.nb-write` không `flex:1/overflow-y:auto`; các section reminders/vehicle/history/actions nằm NGOÀI .nb-write) — form hồ sơ dài vượt 844px nên mọi thứ dưới màn hình đầu bị che, không cuộn được (mobile + keyboard tệ hơn). Fix: bọc toàn bộ nội dung dưới header trong `.nb-editor-body` (flex:1 + min-height:0 + overflow-y:auto + gap 8px) + textarea note trong form rút còn 96px (form mới gọn vừa màn hình). E2E thêm **DOC-E2E-13** (pro13 16/16): form mới notes vừa viewport; chọn nhóm xe → nội dung tràn (961>777px) → cuộn đáy với tới plate/km.

**Fix phản hồi ND (v1.9.2, deploy #50) — hiển thị + dark theme:** ND báo (a) sổ hạn **chưa fit kích thước điện thoại**, (b) **một số dấu hiệu không rõ khi chuyển sáng↔tối**. Probe đo thực tế 390×844 (script E2E probe: scrollWidth/offenders/computedStyle 2 theme) tìm ra 3 lỗi gốc: **(1) chip trạng thái hardcode màu light** (`.chip.danger/warn/info` = #dc2626/#d97706/#2563eb — ở dark nền tối bị mờ, contrast ~2.4:1) dù tokens.css đã có `--danger-soft/--warning-soft/--success-soft` theo theme → thay bằng token + thêm `.chip.ok` (thiếu hoàn toàn — chip "Còn hạn" không có màu); **(2) `.set-row` base KHÔNG TỒN TẠI trong CSS** — 3 nơi dùng (DocsPage alert row / Dashboard docs card / Sync center rows) render button thô 19px font 13.3px (row cảnh báo bị "cắt đôi") → định nghĩa base flex 48px + `.v` phải; **(3) `.doc-form-2col` grid `1fr 1fr` bị input date đẩy min-content tràn ngang 430>390px** → `repeat(2, minmax(0,1fr))` + min-width:0; kèm `.nb-save-state` (Phase D) token màu, `doc-actions` bớt thụt lề. Suite **pw-pro11 DASH-02 B-5 lặp #5**: +90' qua nửa đêm → event rơi quá khứ (hero `nextEventOf` chỉ tính sự kiện hôm nay theo phút trong ngày; date-fill sang mai lại phá EVT-ADV-03 cần event trong panel hôm nay) → chốt: window muộn dùng slot **23:30–23:59 hôm nay** (hero hiện cả "Đang diễn ra", panel hôm nay có event). Xác minh bằng screenshot 2 theme (docs + editor + dashboard) — chip đỏ/vàng/xanh rõ ở cả light/dark, editor hết tràn ngang, row cảnh báo full-height.

**Kiểm thử:** unit **292/292** (34 files — thêm DOC-01..16: thuần status/severity/mốc/masked/maintenance/alerts + DB CRUD/renew/maint/link chống trùng/schema v3 backup); E2E **pw-pro13 mới 15/15** (empty+FAB, tạo hồ sơ chip Sắp hết hạn, quá hạn danger, mã che không lộ thật, mốc nhắc toggle, gia hạn prompt + 1 renewal record + chip tự tính lại, event allDay hạn đúng + không nhân bản, task gia hạn + không nhân bản, phương tiện bảo dưỡng cảnh báo + log + km cập nhật, Dashboard card + mở đúng hồ sơ, search mở editor, archive ẩn/hiện Lưu trữ, 0 pageerror); **pw-pro11 patch** SOON-01/FAB-01d → /docs trang thật (17/17); **regression 23 suite PASS** + pw-rt 7/7 + pw-cloud 12/12 (emulator); BASE E2E 127.0.0.1→localhost (vite preview bind IPv6-only); lint 0 errors; build v1.9.0.

Deploy **#46** (`21d4d17`) — live v1.9.0 xác minh.

**Bài học mới:** (49) **guard save() theo `doc` null Break FLOW TẠO MỚI** — editor dùng chung cho update/create phải tách nhánh create từ đầu, test E2E "tạo mới" phải assert DB (không chỉ UI); (50) **clear params ngay trong effect mở editor → re-run effect đóng editor ngay** — giữ param suốt phiên mở, clear chỉ ở closeEditor (Phase D đã đúng, Phase E phải copy pattern không tự chế); (51) **action ghi DB trực tiếp (toggle) phải đồng bộ form state** — nếu không, save-on-close (flush) ghi đè ngược bằng state stale; (52) **Set-Content/Get-Content PowerShell phá UTF-8 tiếng Việt** (B-10 lặp) — mọi patch file .cjs/.ts dùng node script với pattern CRLF-aware. (53) **overlay editor dùng lại pattern phải tự hỏi "nội dung dài thì sao"** — flex-column height:100% KHÔNG có scroll container (flex:1 min-height:0 overflow-y:auto) là mọi phần dưới fold bị che vĩnh viễn trên fixed overlay; Notebook thoát vì nội dung ngắn — editor dài đầu tiên (DocEditor) lộ ngay. (54) **UI mới phải audit 2 theme + đo offenders, không chỉ nhìn light** — mọi màu nghĩa (chip/status) phải dùng token `--*-soft/--*` có sẵn trong tokens.css, hardcode hex light là chip mờ ở dark; class tái dùng (`.set-row`) phải kiểm chứng base TỒN TẠI (3 nơi render button thô suốt 3 phase không ai để ý); grid cột đôi trên mobile dùng `minmax(0,1fr)` — `1fr` thuần bị input date đẩy min-content tràn màn hình.

## 5.5 PHASE F — AI SMART PLANNER (LOG #059, v2.0.0 — 2026-12-16)

**Bối cảnh:** ND duyệt Phase E ("Duyệt, tiếp tục thực hiện") → triển khai Phase F. Đặc tả `Nang_cap_Prompt.md` §V + `UI_UX_REDESIGN.md` §4.6.

**Thiết kế (theo §5.1–5.4):** lập lịch AI **hoàn toàn offline** (§5.1 — không cloud AI): parser câu tự nhiên thuần regex tiếng Việt + planning engine ràng buộc, deterministic, tái dùng `findFreeSlots`/`mergeIntervals` của FreeSlot. Input (§5.2): việc + thời lượng ("3 giờ", "45 phút", thập phân "1,5 giờ", nhiều việc/mệnh đề), deadline ("ưu tiên X trước thứ Tư" — kể cả mệnh đề riêng không kèm thời lượng), khung cấm ("không bố trí tối thứ Sáu"), horizon ("tuần tới" → Thứ 2–CN kế, mặc định từ mai). Engine (§5.3): ràng buộc cứng (không trùng sự kiện, không xếp vào quá khứ +30', không vượt deadline, không tràn khung cấm, all-day không cản) + mềm — **đúng 3 phương án**: Cân bằng ⚖️ (khuyến nghị — trải theo ngày ít tải nhất, chia nửa khi >120'), Deadline ⏰ (xếp sớm nhất, chia ≤120'), Tập trung 🎯 (nguyên vẹn không chia, ưu tiên sáng sớm) + "vì sao" + khối "Chưa xếp được" (over_deadline/no_slot) + bỏ khối + **KHÔNG ghi DB trước khi bấm Áp** (áp qua `createEvent` → Activity Log/Undo/RT/Cloud tự kế thừa) (§5.4). Footer minh bạch: "phân tích & lập lịch chạy hoàn toàn trên thiết bị — không dùng AI đám mây".

**Code:** `src/features/planner/planParser.ts` (parsePlanRequest: STRIP_WORDS lặp-strip mốc thời gian/đại từ, giữ động từ chính; DEC placeholder `\uE000` bảo vệ thập phân khỏi dấu tách mệnh đề; DURATION_RE nhiều thời lượng/mệnh đề; prioHintsOf gán sau vòng items; weekdayOnOrAfterIso resolve hạn TRONG horizon); `planEngine.ts` (generatePlans → 3 PlanOption; genOption: candidatesFor toàn horizon + compare theo chiến lược + tự loại chồng khối đã đặt; why = chuỗi `blocks|daysUsed|splits|unscheduled` để UI dịch); `PlannerPage.tsx` (#/planner: input + ví dụ mẫu + Phân tích + chips + 3 card phương án + preview + bỏ khối + Áp/Hủy + done card); router `/planner`; Dashboard qa thứ 5 🤖 Planner; i18n vi/en ~35 keys `planner.*`; CSS block `planner-*`.

**Kiểm thử:** unit **309/309** (35 files — thêm PLN-01..17: parser 8 + engine 9: thập phân, ưu tiên/deadline mệnh đề riêng trong horizon, cấm theo buổi, horizon tuần tới, 3 chiến lược gồm why/totalMin/daysUsed/splits, quá khứ 30', chưa xếp được + lý do, chồng lấn khối, hủy không ghi DB); `pw-pro14.cjs` **10/10** (PLAN-01..09 + 0 pageerror: mở từ Dashboard, phân tích 3 việc + cấm + khung, 3 phương án + chip khuyến nghị, khối chia (n/N), bỏ khối giảm count, Áp 4 khối → 4 event DB notes "Smart Planner", Hủy không đổi DB, việc 40h → chưa xếp được no_slot, footer minh bạch); regression **23/24** (+pw-pro2 standalone 15/15 — flake RT timing đã biết); lint 0 error; deploy **#52** — live v2.0.0 xác minh.

**Bài học mới:** (55) **"ưu tiên X trước thứ W" là mệnh đề ĐỘC LẬP không kèm thời lượng** — xử lý priority/deadline SAU vòng parse items và resolve weekday TRONG horizon (thứ Tư gần nhất ≠ thứ Tư của tuần lịch; text mang ngữ cảnh "tuần tới" phải tính theo tuần đó); (56) **ràng buộc mềm không được biến thành cứng** — balanced dùng hard capacity (target ~56' < chunk 180') làm mọi ngày bị loại → 0 khối; chọn ngày ít-tải (sort candidates by load) là đủ để trải đều; (57) **khối tự sinh phải tự loại chồng nhau** — 2 chunk cùng item chọn cùng slot nếu busy chỉ gồm events; merge placed blocks vào busy/loại candidate đã dùng; (58) **thập phân "1,5 giờ" đụng dấu tách mệnh đề** — thay placeholder trước split, restore sau; `\u0001` bị ESLint no-control-regex cấm → dùng `\uE000` (Private Use Area); (59) **script append "đã chạy" phải verify bằng git diff** — CSS planner-* tưởng đã append nhưng file không đổi (UI vẫn pass E2E vì test chỉ check visibility) — mọi bước append/sửa file phải xác nhận diff thật trước khi build.

## 5.6 PHASE G — SMART CAPTURE INBOX (LOG #060, v2.1.0 — 2026-12-16)

**Bối cảnh:** ND duyệt Phase F → triển khai Phase G. Đặc tả `Nang_cap_Prompt.md` §VIII + §XIV (unit/E2E Capture).

**Thiết kế (theo §VIII):** hộp tiếp nhận văn bản/ảnh (giấy mời, giấy hẹn, PDF dạng ảnh chụp) — **OCR cục bộ Tesseract.js 7, KHÔNG cloud OCR**; **load theo nhu cầu**: dynamic `import()` → chunk 17KB tách khỏi initial bundle (core wasm + traineddata tải từ CDN lần đầu, hiện % tiến trình). Quy trình 9 bước §VIII: nhập → OCR → phân tích → nhận diện ngày/giờ/địa điểm/tiêu đề → đề xuất phân loại (Sự kiện/Việc/Ghi chú/Hồ sơ giấy tờ) → preview chips → chỉnh sửa (manual correction) → xác nhận → lưu vào phân hệ phù hợp. **Không tự lưu nội dung OCR chưa xác nhận** (state thuần, chỉ ghi DB khi bấm Lưu); kết nối Notebook: tùy chọn lưu bản gốc (nguồn file/văn bản + toàn văn OCR) thành ghi chú tag `smart-capture`.

**Code:** `src/features/capture/captureParser.ts` (thuần: titleOf dòng đầu phải còn chữ/số — OCR rác bị loại; dateOf d/m/y + "ngày N tháng M" + hôm nay/mai/mốt, d/m đã qua → năm tới; timeOf "14:00/14h30/9h sáng/8 giờ tối" (+12 chiều/tối); locationOf "tại X/Địa điểm: X"; guessDoc 9 từ khóa → personal/vehicle/contract; parseCapture đề xuất: doc > task (hạn chót/nộp trước + ngày) > event (ngày + giờ/từ khóa mời/họp) > note); `ocr.ts` (runOcr lazy worker cache module-level, progress callback, resetOcrWorker); `CapturePage.tsx` (#/capture: tab Văn bản/Ảnh, OCR progress, chips, chọn loại, form theo loại — event date/time/location, task due, note body, doc expiry + nhóm từ khóa, checkbox Lưu bản gốc, done card); route `/capture`; Dashboard qa thứ 6 📥 Capture; i18n vi/en 36 keys `capture.*`; CSS block `capture-*` (dùng class `input`/`chip`/`card` có sẵn — kiểm chứng tồn tại trước khi tham chiếu, bài học (54)).

**Kiểm thử:** unit **327/327** (36 files — thêm CAP-01..18: parsing title/date 5 pattern/giờ 3 dạng/địa điểm/từ khóa hồ sơ nhóm đúng/đề xuất task-event-note-doc/OCR rỗng-rác matched=false/mai theo mốc/parser thuần; conversion event + task + note gốc qua DB; OCR module thuần); `pw-pro15.cjs` **9/9** (CAP-01..08 + 0 pageerror: mở từ Dashboard, chips + đề xuất, sửa title manual correction, Lưu → event DB đúng title đã sửa + note nguồn, hộ chiếu → docProfile personal, **OCR ảnh thật Tesseract eng** canvas-PNG "Meeting 25/12/2026 at 14:00" đọc đúng, phân tích không lưu + reload DB không đổi, nội dung rác → card lỗi); regression **24/25** (+pw-pro2 standalone 15/15 — flake RT đã biết); lint 0 error (sau fix CI fail 1 lần); deploy **#54** — live v2.1.0 xác minh.

**Bài học mới:** (60) **đọc output lint ĐẦY ĐỦ trước khi push** — lỗi `no-useless-escape` (`\-` giữa ký tự trong class) có ở local ngay từ đầu nhưng bị `Select-Object -Last 1` nuốt mất, CI bắt được → deploy fail lần 1; (61) **`\-` trong character class chỉ hợp lệ khi `-` tạo range hoặc đứng cuối** — `[:\-]` thừa escape, đặt `[:-]` hoặc cuối class; (62) **mọi nút tương tác phải có data-testid ngay khi viết UI** — nút done "Tiếp tục" thiếu testid làm pw-pro15 fail FATAL ở CAP-05 dù flow đúng; (63) **npm install Scripts mode**: install tesseract.js chỉ warn `install-scripts` không chặn — runtime tự tải core/lang từ CDN là hành vi mặc định Tesseract 7, không cần cấu hình thêm.

## 5.7 NÂNG CẤP SMART CAPTURE CHO THIỆP CƯỚI — M1–M3 (LOG #061, v2.1.1 — 2026-12-17)

**Bối cảnh:** ND gửi ảnh thiệp cưới thật + text OCR thô, yêu cầu đánh giá điểm yếu + phương án. Điểm yếu phân tích: (1) hard-code OCR `eng` → mất dấu tiếng Việt hàng loạt (lỗi thiết kế Phase G); (2) không tiền xử lý ảnh (nghiêng/nền gỗ/tương phản thấp); (3) chữ script tên đôi trẻ → rác hoàn toàn (giới hạn bản chất OCR offline); (4) 2 cột nhà trai/nhà gái bị OCR trộn dòng; (5) poster ngày "CHỦ NHẬT 27 THÁNG 12" xếp dọc bị xé vụn; (6) "nhằm ngày 19 tháng 11 năm Bính Ngọ" không xử lý. ND duyệt M1–M3 (M4 form cưới tùy chọn — chưa làm).

**Thiết kế:** M1 — OCR ngôn ngữ mặc định **'vie'** + chip chọn VI/EN (`capture-lang-vie/eng`); `imagePrep.ts` tiền xử lý canvas: phóng 2x (max 1600px) → grayscale → **autoLevels dãn histogram** (thuần, ảnh gần phẳng bỏ qua) → soft-threshold (<110 đen, >150 trắng); M2 — parser mở rộng: poster date `(?:ngày\s+)?(\d{1,2})\s+tháng\s+(\d{1,2})` với `\s+` xuyên dòng + suy năm (đã qua → năm tới); **âm lịch**: match trên bản stripDiacritics ("Nhim ngay 19 thang 11 nam Binh Ngo" vẫn khớp), Can-Chi → năm GẦN năm hiện tại nhất (Bính Ngọ = 2026), `lunar2Solar` → 19/11 âm Bính Ngọ = **27/12/2026 khớp chính xác poster**; dương ưu tiên khi có cả hai; từ khóa tân hôn/thành hôn/hôn lễ/cưới → Sự kiện; giờ OCR o↔0 ("o8:oo" → 08:00); M3 — `columnReflow.ts`: request `{ blocks: true }` → word bbox → histogram occupancy trục x (bucket 4%) → khoảng trống ≥12% giữa 25–75% trang → ranh giới 2 cột → gom dòng theo y (tolerance cao chữ TB ×0.7) → text cột trái rồi phải; không có gap → dùng data.text gốc (an toàn).

**Kiểm thử:** unit **337/337** (thêm CAP-19..28: poster date dọc/ngang, "27 tháng 12" suy năm, Bính Ngọ → 27/12/2026, Giáp Tý 5/8 âm = 31/8/1984, Can-Chi KHÔNG DẤU, thiệp đầy đủ dương-ưu-tiên + location TƯ GIA, chỉ âm → lunar2Solar, stripDiacritics, reflow 2 cột bbox giả không trộn dòng, autoLevels dãn histogram); `pw-pro16.cjs` **6/6** — thiệp cưới giả lập canvas (2 cột + poster + Can Chi) OCR vie thật qua preprocess → text có "Tân Hôn" + "Bính Ngọ", đề xuất Sự kiện, ngày 27/12/2026, giờ 08:00, không tự lưu; pw-pro15 9/9 (patch chọn EN cho ảnh latin test); regression **25/26** (+pw-pro2 standalone 15/15 — flake RT); deploy **#56** — live v2.1.1.

**Giới hạn còn lại (đã trao đổi ND):** chữ script (tên cô dâu/chú rể) OCR offline không đọc được — ND điền tay trong form preview (manual correction là bước chuẩn §VIII); chữ in serif HOA cách quãng ("TƯ GIA") đôi khi OCR sai — ND sửa tay; M4 (form thiệp cưới riêng) chờ ND duyệt khi cần.

**Bài học mới:** (64) **OCR hay nhầm 0 ↔ o trong ngữ cảnh giờ** — parser chấp nhận `[0-9oO]` và map o→0 ("o8:oo" = 08:00) thay vì ép tiền xử lý phức tạp; (65) **so khớp từ ngữ tiếng Việt qua OCR phải stripDiacritics cả 2 phía** — regex pattern có dấu sẽ bỏ lỡ toàn bộ OCR mất dấu; chuẩn hóa văn bản trước khi match, không cố bắt cả 2 biến thể; (66) **Tesseract v7 mặc định KHÔNG trả blocks** — phải `recognize(img, {}, { text: true, blocks: true })` rồi tự đi blocks→paragraphs→lines→words; (67) **ảnh test E2E nên vẽ đúng giới hạn bài toán**: thiệp giả lập canvas bố cục 2 cột + poster dọc + Can Chi tái hiện đủ 6 điểm yếu thật → test có giá trị phản ánh thực tế thay vì ảnh chữ đơn giản.

§5.8 — PHASE H: LIFE TIMELINE (v2.2.0, LOG #062)

**Mục tiêu §IX:** dấu mốc cá nhân (sinh nhật / kết hôn / sinh con / công việc / thành tựu / kỷ niệm); hỗ trợ dương + âm VN; ghi chú + ảnh nhỏ; nhắc kỷ niệm; thống kê theo năm; TÁI DỤNG Lunar Engine (không viết thuật toán lịch âm riêng). KHÔNG biến thành bản sao Agenda.

**Data model:** Dexie **v6** thêm bảng `milestones` (`id, kind, dateISO, archived, updatedAt`) — index cố định cho lọc kind + sort ngày + ẩn lưu trữ + sync updatedAt. Type `Milestone` (id/title/kind MilestoneKind/dateISO/calendarKind solar|lunar/lunarDay/lunarMonth/lunarLeap/yearly/icon/photo dataURL/notes/remindDaysBefore/archived/createdAt/updatedAt). Backup tự quét `db.tables` động → tự bao gồm; RT phải đăng ký tay 5 chỗ trong `rtSync.ts` (RtTable union + snapshot getRecords + applyRecord tombstone + Record value union + mảng tables openListeners), collection `rt_milestones`. DB-TEST-01 cập nhật: v6/28 bảng (348 unit vẫn xanh).

**Engine (milestoneLogic.ts, thuần + unit TML-01..11):** `nextOccurrence` — yearly solar: cùng d/m năm kế (mốc gốc đã qua → kỷ niệm là năm hiện tại/kế); yearly lunar: `lunar2Solar(d, m, năm âm kế)` + **fallback isLeap=false khi trả [0,0,0]** (như nhuận 6 không tồn tại 2026) — KHÔNG tự tính lịch âm; one-shot: đúng dateISO gốc. `anniversariesOf` — limit 5, cửa sổ 60 ngày, sort daysUntil, yearsDone = năm kế − năm gốc (TML-08: sinh 1962 → kỷ niệm 2027 = **65**), nthLabel chỉ hiện khi yearsDone > 0. `shouldRemind` — daysUntil <= remindDaysBefore (chip warn). `timelineYearsOf` — nhóm theo năm dateISO, sort DESC, count/mốc. Verify tay Lunar Engine: 19/11 âm 2026 = 27/12/2026 (Bính Ngọ); 19/11 âm 2027 = 16/12/2027; 5/6 nhuận 2025 = 29/7/2025; nhuận 6 không có 2026 → [0,0,0].

**Service + UI:** `milestoneService` CRUD write-DB-first + notify (scheduleCloudBackup + scheduleRtPush) + KIND_ICONS mặc định. `TimelinePage` — toolbar thêm; **form inline** (tiêu đề/kind chips/dương–âm switch/lunar d–m/date gốc/yearly mặc định ON/icon 12 emoji/notes/remind 1-3-7-30); nhóm năm "1990 · 1 mốc"; card "KỶ NIỆM SẮP ĐẾN" (icon + ngày kế + lần thứ n + còn n ngày + chip nhắc). Dashboard card `dash-milestones` (top 3, chip warn <= 7 ngày) + quick action thứ 7 🕰️ Timeline. i18n timeline.* 36 keys vi/en; CSS block "Phase H (LOG #062)".

**E2E pw-pro17 (8/8):** TML-01 qa → /timeline (trống có nhãn); TML-02 mốc solar 1990-03-20 persist sau reload → nhóm năm 1990; TML-03 mốc lunar 19/11 → upcoming "27/12/2026 · còn 10 ngày"; TML-04 Dashboard card dash-milestones; TML-05 sửa tiêu đề persist; TML-06 xóa confirm (dialog accept); TML-07 nhóm năm; TML-ERR 0 pageerror. Regression **26/27 + pw-pro2 standalone 15/15** (flake runner PRO-E2E-16b.1 như cũ). Deploy #58 — live v2.2.0.

**Bài học Phase H:**
- (68) **locator Playwright đọc state DOM stale sau thao tác async React**: `locator.count()/isVisible()` chấm điểm TỨC THỜI — sau save, DOM cũ trả 0 trong >15s dù DB + DOM thật đã có data (đối chứng: DB probe evaluate = có, dump innerHTML ngay sau = đầy đủ). Đối phó: assert DOM sau thao tác async dùng **evaluate-poll Node-driven** (`for ... await p.evaluate(() => ...)` + sleep) — waitForSelector/waitForFunction/isVisible không đáng tin trong ngữ cảnh này.
- (69) **assert persistence qua reload mạnh hơn assert render tức thời**: mốc lưu IDB commit ~<1s, reload → app đọc lại → xác nhận CẢ persist CẢ render; thêm `locator.waitFor` toolbar sau reload vì mount sau reload chậm hơn 900ms Assert interval.
- (70) **preview serverDOWN giữa phiên tái diễn**: regression 0/27 toàn ERR_CONNECTION_REFUSED → luôn `fetch` kiểm tra 4173 trước regression; restart qua run-preview.cmd + chờ 6s.
- (71) **pw-pro2 cần emulator 8080/9099**: sau restart máy/preview, emulator KHÔNG tự chạy (run-emu.cmd + chờ ~20s JAVA) — "fetch failed ECONNREFUSED 127.0.0.1:8080" là dấu hiệu.
- (72) **Dexie version bump là thay đổi phá vỡ DB-TEST**: mở DB v6 với đủ 28 bảng — update unit schema test CÙNG LÚC thêm bảng, không để regression unit phát hiện sau.
- (73) **class trạng thái chọn phải tồn tại trong CSS**: dùng `chip brand` làm trạng thái chọn mà CSS chỉ có `.chip.active` → chip chọn trông giống hệt chưa chọn (ND báo lỗi). Khi thêm UI trạng thái chọn: dùng lại class `active` có sẵn style + thêm `aria-pressed`, và kiểm tra class trong CSS tồn tại (grep) trước khi xong phase.


§5.9 — PHASE I: FINAL QA (v2.3.0, LOG #063)

**Đặc tả §Phase I:** Regression, E2E, Real-touch, Device test, Performance, Backup/Restore, Multi-device, Security — KHÔNG gộp 1 commit khổng lồ → chia 4 mốc kiểm tra, mỗi mốc có bằng chứng riêng.

**I-1 Regression + E2E tổng (28 suites):** runner `run-regression.ps1` (pro1–18 + phase2/3/35/4/41/44 + real-touch + audit36/39/deep) — **26/28 + pw-pro2 standalone 15/15** (flake runner PRO-E2E-16b.1 RT timing đã biết, standalone xanh). Unit **348/348** (37 files).

**I-2 Real-touch + Multi-device + Backup/Restore (emulator auth+firestore):** pw-pro2 **15/15** (RT thời gian thật A/B); pw-rt **7/7** (tombstone, settings sync, chống vòng lặp 1 sự kiện = 1 rt doc); pw-cloud **12/12** (auto backup ghi đè đúng 1 bản "Tự động", prune ≤5 lưu tay + 1 auto, đăng nhập Google emulator pill email, **máy mới xóa IDB → đăng nhập lại → thấy backup cũ → khôi phục sự kiện quay lại**).

**I-3 Device test + Performance — pw-pro18 mới (6/6):** 4 viewport 360/390/768/1280 — không tràn ngang + bottom nav + Timeline render + 0 pageerror; Performance: load **140ms** (< 6000), tổng JS **0.21MB** (< 3MB), 2 resources (SW cache trả 0 transfer). Thêm vào runner → 28 suites.

**I-4 Security scan:** `dist/assets` quét 7 pattern (Google key/private key/GitHub-Slack token/JWT/password/secret): tìm thấy **firebase apiKey AIzaSy... — PUBLIC-BY-DESIGN** (firebase.ts:23 đã chú thích: bảo mật do Firestore Rules + authorized domains, config không phải bí mật — kiến trúc Firebase web chuẩn); khuyến nghị ND: giới hạn HTTP-referrer cho key trong Google Cloud Console. `eval()` x4 trong index.esm — **false positive** (method `.eval()` của class filter truy vấn, không phải global eval). `.env` không commit (chỉ .env.example placeholder), 0 secret thật trong repo.

**Bài học Phase I:**
- (74) **quét `eval(` regex bắt nhầm method-name**: class truy vấn có method tên `eval` → đếm dương giả; khi báo cáo security phải xem ngữ cảnh (method trong class ≠ `window.eval`) trước khi kết luận.
- (75) **Firebase web apiKey trong bundle là bình thường** — không phải "lộ secret": bảo mật dữ liệu nằm ở Firestore Security Rules + hạn chế referrer/domain của key; kiểm tra rules (không phải giấu config) mới là hành động đúng.

**KẾT LUẬN: toàn bộ 9 phase A–I kế hoạch nâng cấp v2 HOÀN TẤT — live v2.3.0.**

§5.10 — PHẢN HỒI ND #66: UX TIỆN ÍCH + DASHBOARD (v2.3.1, LOG #064)

**ND báo:** (a) mục Tìm kiếm & Tiện ích các tab chồng lấn lên nhau; (b) đánh giá lại trải nghiệm Dashboard toàn diện, cải tiến sâu.

**Phân tích (xem kỹ + ảnh thật 360/390px + probe computed-style):**
- **Tools tabs — xác nhận bug:** 7 tab dùng `.seg.cal-switch` với `.cal-switch .seg-item { flex: 1 }` → mỗi tab bị ép **49px** trên 360–390px, toàn bộ nhãn cắt thành "Tìm… Đế… Tín… Đổ… Bá… Va… Lic…" (không đọc được, nhìn như chồng đè).
- **Dashboard — 6 vấn đề tìm thấy:** (1) **xung đột CSS thật**: `.tl-item` của TimelinePage (line 2111) ghi đè `.tl-item` của Dashboard Phase C (line 1821) cùng specificity — row timeline trong ngày của Dashboard nhận padding/margin/align SAI thiết kế; (2) `.chip.brand` dùng ở 3 nơi (Capture tabs chọn, Planner chip "Đề xuất", Dashboard chip pomodoro) nhưng **không có rule CSS** — chọn Capture không phản hồi (cùng gốc rễ bài học (73)); (3) qa-grid 7 ô lệch hàng (4+3); (4) block Kỷ niệm bị khóa toggle id 'docs', 'tietkhi' không có toggle; (5) overview 4 ô chỉ hiển thị không bấm được; (6) nhãn "Đổi âm–dương" dài nhất vẫn clip sau khi đổi layout.

**Triển khai v2.3.1:**
1. Tools tabs → `.tools-tabs` **grid 4 cột** (2 hàng: 4+3), nhãn luôn đầy đủ; đổi nhãn 'Đổi âm–dương' → 'Âm–dương' (vi). Verify probe: 2 hàng, 0 clip, 0 overlap ở cả 360 + 390px.
2. Đổi class TimelinePage `.tl-item` → `.mil-item` (CSS + markup; data-testid giữ nguyên) — Dashboard timeline lấy lại layout đúng (probe padding 0px).
3. Định nghĩa CSS `.chip.brand` (solid primary — nhãn tĩnh Planner/Dashboard); Capture tabs → `active` + `aria-pressed` + `flex-wrap` (áp dụng bài học (73)).
4. qa-grid thêm ô thứ 8 **⚙️ Cài đặt** → grid 4×2 hoàn chỉnh.
5. Kỷ niệm tách toggle id `'milestones'` riêng + thêm `'milestones'` + `'tietkhi'` vào Settings home-blocks (10 khối, i18n mới).
6. Overview 4 ô thành **button bấm được** (Sự kiện → Lịch, Việc → Tasks, Đã xếp → Agenda, Còn trống → Tiện ích) + :active scale.

**Verify:** unit 348/348; lint 0 error; regression 28/28 (patch 3 script dùng selector cũ: pw-pro10 'Lịch rảnh' + pw-phase35 'Đổi âm–dương'→'Âm–dương' + pw-audit36 seg measure); dashboard probe qa=8/ov button/tl padding 0/overflow false/0 pageerror. Deploy #65 — live v2.3.1 (tools-tabs + chip.brand CSS trong bundle).

**Bài học:**
- (76) **đổi tên class chung phải grep toàn bộ test scripts**: `.tl-item`/`.cal-switch` là class dùng chung code + E2E — đổi tên/CSS phải `grep 'cal-switch' scripts/` để patch selector E2E cùng lúc (pw-pro10/phase35 fail trong regression là phát hiện, không phải sự cố).
- (77) **flex: 1 trên tab bar nhiều tab = cắt nhãn**: >5 tab không dùng flex:1 ép 1 hàng — dùng grid N cột (nhãn nguyên vẹn) hoặc cho wrap với min-width; verify bằng probe clip (scrollWidth > clientWidth) chứ không chỉ nhìn qua ảnh.

§5.11 — ND V2: DEEP UX AUDIT + DASHBOARD TODAY-FIRST REDESIGN (v2.4.0, LOG #065)

**Yêu cầu ND (Nang_cap_Prompt_V2.md):** audit toàn app theo THINH→AUDIT→ANALYZE→PLAN→DESIGN→IMPLEMENT→TEST→REVIEW→REPORT; redesign Dashboard theo mô hình Today-first; prototype A/B trước; triển khai thật, không dừng ở báo cáo.

**Audit — phát hiện chính (bảng đầy đủ: docs/UX_AUDIT_2026-12-17.md):**
- **P1 UX-001 cảnh báo bị chìm:** việc quá hạn/giấy tờ hết hạn nằm sâu dưới 5 khối — journey "mở app buổi sáng" FAIL.
- **P1 UX-002 Hero trống** khi không có sự kiện.
- **P1 UX-003 Timeline** hiện cả sự kiện đã qua không phân biệt (nhìn stale buổi tối).
- **P2 UX-004** QA trùng FAB (ô "tạo sự kiện") + nhồi 8 ô; **P2 UX-005** lễ + kỷ niệm 2 card rời; **P3 UX-006** không có tín hiệu đồng bộ trên Home.

**DESIGN:** prototype tương tác `design/dashboard_redesign_preview.html` — A Today-first vs B Productivity Command Center (đổi A/B, sáng/tối, dữ liệu ít/nhiều). **Chốt A**: 5 câu hỏi §6.2 xoay quanh "hôm nay"; B thiếu cơ sở số liệu (vi phạm "không tạo dữ liệu giả"); A rủi ro thấp giữ kiến trúc khối.

**IMPLEMENT v2.4.0 (DashboardPage + dashboardLogic + CSS + i18n 12 keys):**
1. **Hero 3 trạng thái** — đang diễn ra (viền + badge) / sắp tới / trống (🌤️ + số giờ trống + CTA "Xem lịch rảnh" → Tiện ích).
2. **⚠️ CẦN XỬ LÝ (mới, luôn hiện khi có mục — không cho ẩn §6.6):** `alertsOf` gộp việc quá hạn (sev3 "Quá hạn n ngày") + việc hạn hôm nay non-low (sev2) + giấy tờ hết hạn/đến hạn/còn n ngày + bảo dưỡng — sort severity giảm dần, max 5, sev-dot + chip, bấm → đúng module.
3. **Timeline states:** past (opacity .55) / now (giờ primary + viền + badge "Đang diễn ra") / future; **cap 10** + "+n sự kiện khác → Agenda" (20 events không vỡ trang).
4. **QA 4 chính** (Planner/Sổ hạn/Capture/Timeline) + "⋯ Xem tất cả" mở 4 phụ (Việc/Ghi chú/Tiện ích/Cài đặt); bỏ ô trùng FAB.
5. **Sắp tới gộp:** lễ + kỷ niệm 1 card sort theo ngày (`mergeUpcoming`, max 6); toggle upcoming/milestones vẫn kiểm soát nguồn.
6. **Sync-dot header** (xanh/vàng/xám theo syncQueue + googleSyncStates, bấm → Cài đặt).
7. Cài đặt → Trang chủ: bỏ row 'docs' (cảnh báo luôn hiện), giữ 9 khối + tiết khí.

**TEST:** unit **356/356** (8 mới DASH-A01..08); lint 0 error; **pw-pro19 mới 11/11** (DASH-01..11: header+sync-dot/hero/hero-empty/overview-nav/alerts severity/timeline states/QA expand/upcoming gộp/ẩn–hiện block/20-events cap/dark); regression **28/29 + pw-pro2 standalone 15/15** (patch pw-pro13 → dash-alerts, pw-pro17 → upcoming-card); TDZ lesson: useMemo dùng biến khai báo sau → build lỗi runtime "Cannot access before initialization" — chỉ phát hiện khi chạy thật, **unit không bắt được** → luôn smoke-test preview sau build trước deploy.
- Ảnh trước/sau: artifacts/dashboard-audit/before-*/after-*.png (light 360/390/430 + dark 390 + huge). Sau: hero "Đang diễn ra" + CẦN XỬ LÝ đứng ngay dưới hero.
- Fix seed chụp ảnh: tasks field `dueAt` (không phải `due`) + ISO local thủ công (toISOString bị lệch múi giờ) + đóng reminder toast trước chụp.

**Kết luận:** 6/6 vấn đề audit có mức P1–P2 đã xử lý; 2 tồn tại OPEN (UX-009 OCR chữ script — chờ ND; UX-010 PWA thiết bị thật — cần ND). Báo cáo đầy đủ trong docs/UX_AUDIT_2026-12-17.md + docs/DASHBOARD_REDESIGN.md.

**Bài học:**
- (78) **TDZ trong useMemo: unit + TS đều không bắt được** — biến khai báo SAU useMemo nhưng closure tham chiếu → build pass, chỉ nổ runtime "Cannot access before initialization" khi mở preview (bundle minified tên biến khó truy vết) → luôn smoke-test preview sau build trước deploy; khai báo const trước mọi useMemo dùng nó.
- (79) **Seed dữ liệu test phải theo schema + múi giờ thật** — tasks dùng `dueAt` (không phải `due`); event start/end dùng ISO local thủ công (toISOString lệch múi giờ → deadline sai ngày); đóng reminder toast trước khi chụp ảnh E2E.

(80) Bug cross-midnight (sự kiện qua nửa đêm) phải fix TẬP TRUNG qua util chung (src/lib/timeSpan.ts) + rào chắn 1 điểm (resolveInputRange) — 10 lỗi A1..A11 đều từ 1 gốc minutesOf bỏ ngày; vá rải rác từng view sẽ tái phát ở view mới. Rào chắn = mọi đường tạo/sửa đều qua 1 hàm.
(81) RT sync: sigSet (đánh dấu đã push) phải SAU await batch.commit() — đặt trước sẽ kẹt "đã push" vĩnh viễn khi offline, bản ghi không bao giờ đẩy lại. Chống init snapshot ghi đè sửa offline: isLocalNewer (so updatedAt) + pushNow() TRƯỚC openListeners().
(82) Playwright IDB: 2 chromium.launch() không chia sẻ IndexedDB (context ephemeral) — probe DB phải seed + đọc trong CÙNG context. deleteDatabase bị BLOCK khi connection Dexie còn mở và thực thi NGAY sau khi browser đóng → mất dữ liệu vừa seed; dùng objectStore.clear() theo store thay deleteDatabase.
(83) PowerShell Set-Content -Encoding utf8 (5.1) ghi BOM → Vite build SyntaxError "Unexpected token '\ufeff'". Sửa JSON (bump version) qua edit tool, không qua ConvertTo-Json/Set-Content.
§5.12 — PHẢN HỒI ND: CÀI ĐẶT TRÙNG + XOÁ BACKUP CLOUD + XOÁ HOÀN TẠC (v2.4.1, LOG #066)

**Yêu cầu ND (3 ý):** (1) "Cài đặt" xuất hiện trùng ở Dashboard và giao diện chính; (2) Cài đặt nâng cao cần thêm chức năng Xoá bản backup trên đám mây; (3) "Hoạt động và hoàn tác" có nhiều mục hoàn tác — tại sao? — và ND muốn xoá vĩnh viễn.

**AUDIT — nguyên nhân gốc:**
- (1) v2.4.0 thêm ô "Cài đặt" vào QA mở rộng Dashboard — trùng tab Cài đặt trên bottom nav (luôn hiển thị) → bỏ ô khỏi Dashboard (qa-more mở còn 3 ô phụ).
- (2) Cloud backup chỉ có nút "Khôi phục"; prune tự động giữ ≤5 bản lưu tay — không có xoá tay.
- (3) MỌI mutation (tạo/sửa/xoá/tách/nhân bản/nhập sự kiện + việc) đều ghi 1 entry vào activityLog (cap 50, hiển thị 8 gần nhất); entry đã hoàn tác vẫn nằm; chưa có cách xoá → danh sách phình là ĐÚNG thiết kế cũ, giờ thêm xoá vĩnh viễn.

**IMPLEMENT v2.4.1:**
1. DashboardPage: bỏ ô qa-settings (DASH-07 đổi: qa-more → 7, settings=0).
2. cloudBackup.ts: `deleteCloudBackup(id)` (xoá parts + meta doc Firestore) + `metaAfterDelete` thuần (id === lastId → clear dedupe để auto chạy lại); CloudBackupSection: nút 🗑 mỗi row + confirm-sheet; i18n `settings.cloudDelete/Deleting/Deleted/DeleteConfirmTitle/Body` (vi/en).
3. activityLog.ts: `deleteActivityEntry(id)` + `clearActivityLog()`; ActivityLogSection: nút 🗑 từng entry + nút "Xoá tất cả" (confirm-sheet cảnh báo không hoàn tác lại được); CSS .activity-head/.activity-clear/.activity-del; i18n `activity.delete/deleteAll/clearing/clearConfirmTitle/Body` (vi/en).

**FIX BUG THẬT phát hiện qua E2E:** sự kiện qua nửa đêm (23:00–00:00) bị coi là PAST vì `minutesOf` chỉ lấy HH:mm bỏ ngày (end 00:00 = 0 phút ≤ now) → hero biến mất, timeline sai, giờ trống sai. Fix `endOffsetMin(start,end)` (+1440/ngày chênh) áp cho summarizeDay + nextEventOf + timelineStateOf; 3 unit DASH-A09..11 (23:00–00:00 → future lúc 22:05, now lúc 23:30; 20:00 17/12→02:00 19/12 = 30h). Unit không bắt được vì test cũ chỉ dùng end cùng ngày.

**E2E:** pw-pro20 mới 6/6 (SET-01..06: QA không Cài đặt / 🗑 từng mục + Xoá tất cả / xoá 1 biến mất / clear confirm / cloud section render chưa đăng nhập / 0 pageerror); pw-cloud thêm CLD-E2E-12 (xoá backup thật trên Firestore emulator: 6→5 rows) — 13/13; patch pw-pro11 slot DASH-02 hợp lệ mọi giờ (23h → 23:30–00:15 cross-midnight, giờ khác → now+5') + pw-pro19 DASH-07; patch pw-cloud CLD-E2E-10 selector (row giờ có 2 nút → hasText 'Khôi phục').

**Kết quả:** unit **363/363** (7 mới); lint 0 error; pw-pro19 11/11; pw-pro20 6/6; pw-cloud 13/13; regression **28/29 + pw-pro2 standalone 15/15 ×2** (16b.1 RT flake 30.8s sát timeout khi emulator gánh cloud suite — không phải bug code, standalone pass liên tục).
§5.13 — AUDIT SÂU TOÀN DỰ ÁN: 19 LỖI ẨN + THUẬT TOÁN NÂNG CAO (v2.5.0, LOG #067)

**Bối cảnh:** ND yêu cầu audit sâu toàn dự án, fix lỗi ẩn, "áp dụng thuật toán nâng cao" và "dọn dẹp cơ sở dữ liệu". 2 agent explore quét 3 hướng: (A) cross-midnight hệ thống (sau khi phát hiện bug Dashboard v2.4.1), (B) RT sync đa thiết bị, (C) dữ liệu tích trữ vô hạn. Kết quả: **19 lỗi ẩn** — fix 18, bỏ qua 1 (THẤP/edge).

**BẢNG 19 LỖI ẨN — TRẠNG THÁI:**

| # | Lỗi | Mức | Trạng thái |
|---|---|---|---|
| A1 | timeGridUtils `isoMinutes` bỏ ngày → drag/resize hủy thời lượng event qua đêm (90′→0′) | CAO | ✅ fix `endMinutesFrom` (timeSpan util) |
| A2 | `expandSeriesBetween` occurrence lặp qua đêm bị đảo end (end 00:30 thành cùng ngày) | CAO | ✅ fix `anchorDayOffset` |
| A3 | `updateEvent` single-occurrence replacement mất ngày end | TRUNG | ✅ fix `addDaysISO(occurrenceDate, dayOffset)` |
| A4 | `splitOccurrenceFromSeries` replacement đảo end | TRUNG | ✅ fix `splitDayOffset` |
| A5 | FreeSlotTab busy interval rỗng với event qua đêm → đề xuất khung bận | TRUNG | ✅ fix tách [start,1440]+[0,khuya] |
| A6 | planEngine busyOf → planner xếp khối đè ca trực qua đêm | TRUNG | ✅ fix tách tương tự + PLAN-X unit |
| A7 | duplicateEvent shift mất quan hệ end | TRUNG | ✅ fix `origDayOffset` |
| A8 | eventTemplates nội suy thời gian sai khi qua đêm | TRUNG | ✅ fix (rào chắn chung) |
| A9 | naturalInput "23h" 1 mốc → end 0 phút | THẤP | ✅ fix wrap (h+1)%24 |
| A10 | CalendarPage fmt(1440) hiển thị "24:00" | THẤP | ✅ fix clamp |
| A11 | EventEditor onChange start phá endDate khi cross-midnight | TRUNG | ✅ fix chỉ patch startTime khi endDate > startDate |
| B1 | D3 applyRecord thiếu guard `d.d===1` → put(null) văng hỏng batch RT | TRUNG | ✅ fix guard + skip |
| B2 | D5 sigSet TRƯỚC commit → offline push kẹt mãi sau khi online lại | TRUNG | ✅ fix sigSet SAU `batch.commit()` |
| B3 | D2 init snapshot ghi đè sửa offline (mất data đa thiết bị) | CAO | ✅ fix `isLocalNewer()` + pushNow TRƯỚC openListeners |
| B4 | A4 sign-out không stop listeners → ghost listeners tiếp tục ghi | TRUNG | ✅ fix `signOutCloud → stopRtSync()` + clear retry timer |
| B5 | D4 undo hard-delete không tombstone → ghost đa thiết bị | TRUNG | ⏸ theo dõi (undo khôi phục nhanh, rủi ro thấp; đã fix tombstone cho RT delete path) |
| B6 | D1 tie/D6 trần 450 records | THẤP | ❌ bỏ qua (edge hiếm, trần đủ lớn) |
| C1 | events tombstone không purge → DB phình vô hạn | CAO | ✅ fix housekeeping purge (deleted && (!dirty || >60d)) |
| C2 | notificationHistory vô hạn (chỉ ghi, không UI) | TRUNG | ✅ fix purge >90 ngày |
| C3 | reminderJobs fired/dismissed vô hạn | TRUNG | ✅ fix purge >60 ngày |
| C4 | syncConflicts resolved vô hạn (kèm 2 snapshot nặng) | TRUNG | ✅ fix purge resolved >30 ngày |
| C5 | backupHistory không prune | TRUNG | ✅ fix keep 3 bản mới nhất |
| C6 | reminderEngine fire burst → spam thông báo | TRUNG | ✅ fix `FIRE_BURST_CAP=5`/phiên quét |

*(A8 thuộc rào chắn resolveInputRange; B5 theo dõi — tổng 19 lỗi phát hiện, 17 fix ngay + 1 theo dõi + 1 bỏ qua.)*

**THUẬT TOÁN NÂNG CAO — FUZZY SEARCH VIỆT NAM:**
- `src/lib/fuzzySearch.ts`: `foldVN` (NFD decompose bỏ dấu thanh + đ→d) + `levenshteinWithin` (khoảng cách Levenshtein ≤2 theo band sliding) + `fuzzyMatch` (token ≥4 ký tự: match prefix OR edit distance; token ngắn: fold includes).
- Áp 4 filter của SearchPage (events/tasks/notes/docs): gõ "hop" → ra "Họp", gõ "muon" → ra "muốn" — tolerating typo.
- 9 unit FUZ-01..09 (foldVN, prefix, distance ≤2, token ngắn, mix).

**HOUSEKEEPING RETENTION (`src/db/housekeeping.ts`):**
- `runHousekeeping()` idempotent, im lặng từng phần (try/catch riêng); `scheduleHousekeeping()` 8s sau mount, 1 lần/phiên — AppShell gọi trong useEffect.
- 2 unit HOUSE-01/02 (purge tombstone + giữ pending jobs).

**TIME SPAN UTIL CHUNG (`src/lib/timeSpan.ts`):** minutesOfDay / dayOffsetBetween / addDaysISO / endMinutesFrom / normalizeEndDay — 1 nguồn sự thật cho mọi tính chênh ngày, chặn class bug cross-midnight tái phát; rào chắn trung tâm `resolveInputRange` (mọi đường tạo/sửa sự kiện đều qua).

**KIỂM THỬ:** unit **380/380** (TG-10 3 + PLAN-X 2 + HOUSE 2 + FUZ 9 + timeSpan 6 + DASH-A carry); lint 0 error; **pw-pro21 mới 5/5** (AUD-01 DB giữ event 23:00→00:30 nguyên vẹn; AUD-02 Lịch rảnh chỉ đề xuất khung trước 16:30 khi event bận tới nửa đêm; AUD-03 search "hop" (không dấu) → "Họp phòng"; AUD-04 chuỗi lặp render không lỗi; AUD-05 0 pageerror); regression **29/29** (pw-pro2 chạy standalone với emulator 15/15); pw-pro20 6/6; pw-cloud 13/13 (emulator); pw-rt 7/7 (emulator).

**BÀI HỌC KỸ THUẬT (đã ghi §8):** (80) bug cross-midnight phải fix TẬP TRUNG qua util chung + rào chắn 1 điểm, không vá rải rác từng view — 10 lỗi A1..A11 đều từ 1 gốc `minutesOf` bỏ ngày; (81) sigSet phải SAU commit — trước sẽ kẹt push vĩnh viễn khi offline; (82) IDB giữa 2 `chromium.launch()` không chia sẻ (context ephemeral) — probe DB phải seed + đọc trong CÙNG context; `deleteDatabase` bị block khi connection Dexie mở và thực thi sau khi browser đóng → mất dữ liệu vừa seed — dùng `clear()` stores thay thế; (83) PowerShell `Set-Content -Encoding utf8` ghi BOM → build SyntaxError — bump version phải qua edit tool, không qua ConvertTo-Json.

**Deploy #72:** commit `a3d5bf4` → live bundle `index-DhVM6AQ9.js` chứa "2.5.0" ✅.
## 6. Nhật ký quyết định kỹ thuật (ADR)

### ADR-001 — Tech stack: React 19 + TypeScript + Vite + Dexie
- **Ngày:** 2026-12-08 · **Trạng thái:** APPROVED
- **Vấn đề:** Chọn nền tảng PWA mobile-first, deploy tĩnh GitHub Pages.
- **Phương án:** (a) React+TS+Vite; (b) Vue/Svelte; (c) vanilla JS.
- **Lựa chọn:** React 19.x stable + TypeScript + Vite + Dexie 4 + vite-plugin-pwa.
- **Lý do:** Hệ sinh thái lớn, PWA tooling trưởng thành, TS type-safe cho engine lịch/sync phức tạp, ND đã duyệt. Phiên bản xác minh 2026-12-08: React 19.3.1, Vite 8.4.2, Dexie 4.4.7, TS 7.0.2 (chốt lại theo stable tương thích lúc scaffold).
- **Tác động:** Cấu trúc `src/` module hóa theo feature + engine.

### ADR-002 — IndexedDB qua Dexie, schema version + migration + backup tự động
- **Ngày:** 2026-12-08 · **Trạng thái:** APPROVED
- **Lý do:** Local-first bắt buộc; Dexie cung cấp versioning, transaction, chỉ mục. Migration luôn kèm backup tự động trước khi nâng schema (ND yêu cầu D).
- **Tác động:** Mọi thay đổi schema phải qua bước backup + rollback plan.

### ADR-003 — Google OAuth Browser Token Model (GIS), không backend
- **Ngày:** 2026-12-08 · **Trạng thái:** APPROVED
- **Lý do:** GitHub Pages tĩnh; không client secret ở frontend; token không lưu lâu dài. Thiếu Client ID chỉ khóa Integration Test (BLOCKED/NOT VERIFIED), không chặn phase khác — các service tương tác Google qua interface độc lập, có mock/stub cho phát triển.
- **Tác động:** Sync engine phụ thuộc interface `AuthProvider` thay thế được.

### ADR-004 — GitHub Pages + GitHub Actions, repo PUBLIC `lich-viet-pro`
- **Ngày:** 2026-12-08 · **Trạng thái:** APPROVED
- **Lý do:** ND chỉ định. Public → bắt buộc secret-scan + làm sạch nội dung trước push; base path `/lich-viet-pro/` cấu hình qua Vite `base`; Hash Router tránh lỗi routing SPA.
- **Tác động:** Workflow `.github/workflows/deploy.yml`, checklist deploy 10 điểm.

### ADR-005 — Lunar Recurrence Engine: giữ rule âm gốc, bung occurrence cho Google
- **Ngày:** 2026-12-08 · **Trạng thái:** APPROVED
- **Lý do:** Google không hiểu recurrence âm lịch; PWA lưu rule + tự tính ngày dương từng lần (cửa sổ 24 tháng, mở rộng dần), metadata chống trùng (App ID, Series ID, Occurrence Key, Rule Version).
- **Tác động:** Entity EventSeries + EventOccurrences + EventExceptions; sync hai chiều phức tạp được quản lý bằng mapping.

### ADR-006 — Mô hình lưu trữ sự kiện Phase 3: rule JSON + bung ảo, vật hóa ở Phase 4
- **Ngày:** 2026-12-08 · **Trạng thái:** APPROVED
- **Vấn đề:** Cách lưu recurrence để display local + sẵn sàng sync Google.
- **Phương án:** (a) RRULE string chuẩn RFC; (b) JSON rule tự định nghĩa; (c) vật hóa mọi occurrence vào DB ngay khi tạo.
- **Lựa chọn:** (b) — "LVP-SOLAR-RULE v1" / "LVP-LUNAR-RULE v1" (JSON typed, versioning qua ruleVersion); EventSeries lưu rule + 1 anchor CalendarEvent; occurrence bung **ảo** tại thời điểm truy vấn (local-only, rẻ và luôn nhất quán với engine lunar); EventException cho sửa/hủy một lần.
- **Lý do:** RRULE string cần parser riêng mà không thêm dependency; vật hóa ngay (c) phình DB và phải re-materialize khi rule đổi — để dành cho Phase 4 (sync Google cần occurrence cụ thể + mapping, ADR-005).
- **Tác động:** `getEventsBetween` quét events + series; Phase 4 thêm bước vật hóa EventOccurrences trong cửa sổ 24 tháng + EventExternalMapping.

### ADR-007 — Picker bottom-sheet thay select native + chip sự kiện + panel chi tiết ngày (Phase 3.5)
- **Ngày:** 2026-12-08 · **Trạng thái:** APPROVED
- **Vấn đề:** Popup select native Android không đồng nhất với thiết kế (ảnh 2 của ND); ô tháng cần hiển thị tên sự kiện thay vì chấm tròn (ảnh 7); panel chi tiết ngày cần nạp khi chạm ô bất kỳ (ảnh 6).
- **Phương án:** (a) CSS tự style `select` (giới hạn của trình duyệt, vẫn khác nhau giữa máy); (b) bottom-sheet tùy chỉnh dùng chung.
- **Lựa chọn:** (b) — `PickerSheet`/`PickerButton` component dùng chung cho mọi dropdown; MonthView dùng chip sự kiện (≤2 + "+N"); SelectedDayPanel dưới lưới; vuốt dọc Tháng↔Tuần qua `useSwipe` (ngưỡng dọc 70px, ưu tiên trục lớn hơn).
- **Lý do:** Đồng nhất 100% giữa thiết bị, touch target ≥44px, hỗ trợ danh sách dài có hint; chi tái sử dụng cho Phase 4 (chọn calendar Google, chọn phạm vi sync).
- **Tác động:** Vùng chạm ô tháng nhỏ hơn do chip chiếm chỗ; chạm chip mở chi tiết sự kiện, chạm phần còn lại của ô vẫn chọn ngày. Panel chỉ có ở view Tháng (Day view đã có danh sách riêng).

### ADR-008 — RT Sync đa thiết bị: Firestore per-record last-write-wins (Phase 7)
- **Ngày:** 2026-12-12 · **Trạng thái:** APPROVED (ND duyệt LOG #041)
- **Vấn đề:** Backup/restore chỉ khôi phục bằng tay; ND cần dữ liệu cập nhật NGAY giữa các thiết bị (cam kết "B trước → A sau" từ LOG #037).
- **Phương án:** (a) Firestore per-record realtime onSnapshot; (b) polling toàn bộ; (c) Google Calendar làm nguồn chung.
- **Lựa chọn:** (a) — `users/{uid}/rt_{table}/{id}` (path lẻ segment — `rt/{table}` 4 segment INVALID, phát hiện qua E2E), doc = `{ p: payload, u: updatedAt, d: tombstone }`; last-write-wins theo chuỗi updatedAt.
- **Phạm vi sync:** events, eventSeries (rule âm nằm trong series.rule), eventExceptions, tasks, settings. KHÔNG sync: lunarRules (bảng trống — rule âm trong series.rule), categories (chỉ seed mặc định giống nhau, chưa CRUD), occurrences/jobs/mappings/queue/backupHistory (device-local, tạo lại từ engine).
- **Chống vòng lặp:** signature cache (updatedAt) — apply remote cập nhật cache = chính doc đó → push quét lại bỏ qua (RT-E2E-07: 1 sự kiện = 1 doc dù 2 thiết bị nhận-push).
- **Tombstone:** xóa cứng task phải qua `rtRecordDeleted()` (TasksPage gọi); xóa trực tiếp IndexedDB KHÔNG sinh tombstone (trung thực — mọi mutator phải gọi).
- **Tác động:** Firestore reads tăng (listeners 5 collection); Spark đủ dùng cá nhân; cloudBackup độc lập song song.

## 7. Báo cáo kiểm thử

### UNIT TEST (vitest + fake-indexeddb) — 2026-12-08 — 14/14 PASS

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| DB-TEST-01 | DB v1 mở với đủ 20 bảng | PASS | `npm test` exit 0 |
| DB-TEST-02 | Populate seed settings + categories + calendar local + schemaVersion | PASS |Assertion settings.timezone = Asia/Ho_Chi_Minh |
| DB-TEST-03 | CRUD events table | PASS | put/update/get/delete |
| DB-TEST-04 | Reload DB không mất dữ liệu + ensureSchemaVersionMarked | PASS | close/reopen, language 'en' giữ nguyên |
| BK-TEST-01 | createBackup đúng format + checksum khớp | PASS | validateBackupFile OK |
| BK-TEST-02 | canonicalJson bất biến thứ tự key | PASS | 2 thứ tự key → cùng chuỗi |
| BK-TEST-03 | Checksum phát hiện file bị sửa | PASS | rejects BackupValidationError |
| BK-TEST-04 | Validate từ chối JSON sai / file lạ | PASS | 2 case rejects |
| BK-TEST-05 | Restore round-trip giữ nguyên dữ liệu (11 bản ghi) | PASS | toEqual trước/sau |
| BK-TEST-06 | Restore transaction — lỗi không ghi nửa vời | PASS | bulkPut lỗi → events count=2 |
| BK-TEST-07 | Backup persist ghi backupHistory | PASS | row reason='pre-migration' |
| MIG-TEST-01 | Migration thành công: backup trước + migrate sau | PASS | backup chứa dữ liệu TRƯỚC migration |
| MIG-TEST-02 | Migration lỗi → rollback, dữ liệu nguyên vẹn, backup còn | PASS | title cũ giữ nguyên |
| MIG-TEST-03 | runPendingMigrations đúng thứ tự; v1 (DB trống) không backup, v2 (có data) backup | PASS | backupHistory=1, payload chứa mig2 |

### LIVE BROWSER TEST (Playwright Chromium headless, 390×844, URL trực tuyến) — 2026-12-08 — 10/10 PASS

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| PWA-TEST-01 | Trang chính tải tại https://huyhoanghp.github.io/lich-viet-pro/ | PASS | title "Lịch Việt Pro — Professional Calendar" |
| PWA-TEST-02 | Bottom navigation 5 tab | PASS | count=5 |
| PWA-TEST-03 | Service Worker đăng ký + active | PASS | navigator.serviceWorker.ready → active |
| PWA-TEST-04 | IndexedDB 'lich-viet-pro' tạo (Dexie v4 internal version = schema×10) | PASS | version=10 |
| PWA-TEST-05 | Settings mở + timezone mặc định Asia/Ho_Chi_Minh | PASS | body text |
| PWA-TEST-06 | Theme dark áp dụng real-time | PASS | data-theme=dark, bg rgb(14,17,22) |
| PWA-TEST-07 | i18n VI→EN real-time | PASS | nav: Home/Calendar/Tasks/Agenda/Settings |
| PWA-TEST-08 | Settings bền qua reload (write-DB-first) | PASS | sau reload: EN + dark giữ nguyên |
| PWA-TEST-09 | Offline: app tải từ SW cache | PASS | context.setOffline(true) → reload vẫn render |
| PWA-TEST-10 | Manifest tham chiếu đúng | PASS | href=/lich-viet-pro/manifest.webmanifest |

Screenshot: `pwa_dashboard_mobile.png`, `pwa_settings_mobile.png` (temp).

### LUNAR ENGINE TEST (vitest) — 2026-12-08 — 16/16 PASS (tổng cộng với Phase 1: 30/30)

**Đối chiếu chéo thiên văn độc lập (oracle thứ hai):**

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| LUNAR-AST-01 | Sóc `newMoonJd` khớp `astronomia` (Meeus ch.49 đầy đủ, MIT) ±3 phút toàn dải 1900–2100 | PASS | sai lệch tối đa **2,67 phút** (2437 lunations) |

**Fixtures dữ liệu công bố (oracle thứ nhất — D-14, KHÔNG sinh từ thuật toán):**

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| LUNAR-FIX-01 | Mùng 1 Tết 2010–2030 (21 mốc) + Can Chi năm | PASS | solar2Lunar = 1/1 + yearCanChi khớp |
| LUNAR-FIX-02 | Trung Thu 15/8 âm 2010–2029 (20 mốc) | PASS | lunar2Solar(15,8,y) khớp |
| LUNAR-FIX-03 | Giỗ tổ 10/3 âm 2016–2026 (11 mốc) | PASS | 10/3 → 2017 = 06/04 |
| LUNAR-FIX-04 | Chuyển đổi cụ thể: Tết 17/2/2026, 29 Chạp, 30 Chạp, Nguyên Tiêu | PASS | 4 case |
| LUNAR-FIX-05 | Tháng nhuận 2020(4), 2023(2), 2025(6), 2028(5) + năm không nhuận trả [0,0,0] | PASS | mùng 1 nhuận: 23/5, 22/3, 25/7, 23/6 |
| LUNAR-FIX-06 | Tiết khí 2024–2025 (11 mốc, giờ ICT) | PASS | Lập xuân 4/2/2024, Đông chí 21/12 |
| LUNAR-FIX-07 | Can Chi ngày 1949-10-01 Giáp Tý ⟺ 2000-01-01 Mậu Ngọ + độ dài năm âm | PASS | 2 mốc độc lập trùng khớp |
| LUNAR-FIX-08 | Độ dài mọi tháng âm 2020–2030 ∈ {29, 30} | PASS | quét toàn bộ |

**Invariant tests (bất biến toán học, quét 1900–2100):**

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| LUNAR-INV-01 | JD round-trip chính xác (bước 7 ngày, 1900–2100) | PASS | jdFromDate(jdToDate(jd)) = jd |
| LUNAR-INV-02 | Dương↔Âm round-trip (bước 5 ngày, 1900–2100) | PASS | gồm ca tháng 11 nhuận 2033 |
| LUNAR-INV-03 | Ngày âm ∈ [1..30], tháng ∈ [1..12] | PASS | bước 13 ngày toàn dải |
| LUNAR-INV-04 | Tháng chứa Đông chí luôn là tháng 11, không nhuận | PASS | quy tắc sóc VN, 67 năm |
| LUNAR-INV-05 | Tối đa 1 tháng nhuận/năm; độ dài năm 353–385 ngày | PASS | quét 2 bước năm |
| LUNAR-INV-06 | lunarMonthLength ∈ {29, 30} toàn dải | PASS | quét 4 bước năm |
| LUNAR-INV-07 | dateToLunar ≡ solar2Lunar | PASS | 3 mốc |

**Sửa lỗi nhờ bộ test (5 lỗi engine + 4 sai fixture):** jdToDate thiếu chia nguyên /4 (Meeus); lunar2Solar fail tháng 11 nhuận 2033 (chuẩn hóa leapMonth âm + validate isLeapMonth ngoài nhánh); lunarMonthLength sai với tháng có nhuận; tiết khí nhầm chỉ số 0-11/0-23 + quy ước "ngày chứa giao tiết"; Đông chí vắt năm dương. Fixtures hiệu chỉnh sau đối chiếu thiên văn: Tết 2030 = **02/02** (giờ VN — TQ 03/02); Giỗ tổ 2017 = **06/04**; mùng 1 nhuận 6/2025 = **25/07**; năm âm 2026 = **354** ngày; bổ sung nhuận 5/2028.

### LIVE BROWSER TEST Phase 2 (Playwright, 390×844, preview build) — 2026-12-08 — 7/7 PASS

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| CAL-TEST-01 | MonthView render grid | PASS | 42 ô |
| CAL-TEST-02 | Ô hôm nay có ring | PASS | 1 ô .today |
| CAL-TEST-03 | Nhãn âm lịch trong ô (showLunar) | PASS | 42 ô .lunar-sub |
| CAL-TEST-04 | DayView: Can Chi ngày/tháng/năm | PASS | "Bính Thìn · Kỷ Hợi · Bính Ngọ" (08/12/2026) |
| CAL-TEST-05 | WeekView 7 dòng | PASS | rows=7 |
| CAL-TEST-06a | YearView 12 mini-month | PASS | minis=12 |
| CAL-TEST-06b | Tap tháng 2/2026 → 17/2 hiện "Giêng" (Tết Bính Ngọ) | PASS | lunar-sub="Giêng" |

Script: `scripts/pw-phase2.cjs`.

### UNIT TEST Phase 3 (vitest) — 2026-12-08 — 30/30 PASS (tổng: 60/60)

**Recurrence dương lịch (`src/engines/recurrence/solar.test.ts`):**

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| EVT-SOL-01 | Hằng ngày — cửa sổ truy vấn | PASS | 5 ngày đúng |
| EVT-SOL-02 | Mỗi N ngày (interval=3) | PASS | 11 mốc 01→31/01 |
| EVT-SOL-03 | Hằng tuần BYDAY [1,3,5] | PASS | T2/T4/T6 × 2 tuần |
| EVT-SOL-04 | Hằng tháng ngày 31 bỏ tháng ngắn | PASS | 31/01, 31/03, 31/05 (không 2-3/03) |
| EVT-SOL-05 | Hằng năm anchor 29/2 → chỉ năm nhuận | PASS | 2028, 2032 |
| EVT-SOL-06 | Kết thúc UNTIL | PASS | dừng đúng ngày |
| EVT-SOL-07 | Kết thúc COUNT từ anchor (ngoài cửa sổ) | PASS | count 32/33/35 khớp |
| EVT-SOL-08 | Serialize/parse round-trip + nextOccurrenceAfter | PASS | weekly interval 2 |

**Recurrence âm lịch (`src/engines/recurrence/lunar.test.ts`):**

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| EVT-LUN-01 | Rằm 7 âm hằng năm (Vu Lan) | PASS | 27/08/2026 + occurrenceKey L15-7-2026 |
| EVT-LUN-02 | Mùng 1 âm hằng tháng | PASS | 12–13 lần, có 17/02/2026 (mùng 1 Giêng) |
| EVT-LUN-03 | Một ngày âm cụ thể (repeat=none) | PASS | đúng 1 lần |
| EVT-LUN-04 | Ngày 30 thiếu: last_day vs skip (§9.5) | PASS | last_day → ngày cuối tháng |
| EVT-LUN-05 | leapMonthPolicy năm nhuận 2025 (§9.4) | PASS | leap_only=1; both=regular+1 |
| EVT-LUN-06 | Năm không nhuận + leap_only → 0 lần, không đổi quy tắc | PASS | 2026: 0 |
| EVT-LUN-07 | Serialize/parse round-trip + JSON lỗi | PASS | null an toàn |

**Event Service (`src/features/events/eventService.test.ts`, fake-indexeddb):**

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| EVT-SVC-01 | Tạo sự kiện đơn + truy vấn theo ngày | PASS | DayView dữ liệu đúng |
| EVT-SVC-02 | Chuỗi lặp hằng tuần → occurrence ảo | PASS | 02/03 + 09/03, kind=occurrence |
| EVT-SVC-03 | Chuỗi âm hằng năm (rằm 7) tự quy đổi dương | PASS | 27/08/2026, isLunar |
| EVT-SVC-04 | Sửa MỘT lần → exception modified + bản thay thế | PASS | 05/03 "Gym (PT)" 18:00; chuỗi giữ nguyên các ngày khác |
| EVT-SVC-05 | Hủy MỘT lần → exception cancelled | PASS | 04/03 biến mất, còn lại nguyên |
| EVT-SVC-06 | Xóa toàn bộ chuỗi | PASS | series inactive + month trống |
| EVT-SVC-07 | Sửa toàn bộ chuỗi | PASS | 7/7 occurrence có title mới |
| EVT-SVC-08 | Reminder jobs không trùng khi materialize lại | PASS | 2 jobs, id ổn định, fireAt = start−offset |
| EVT-SVC-09 | Đổi giờ sự kiện → job tính lại (không trùng job cũ) | PASS | 14:00 − 15′ = 13:45 |
| EVT-SVC-10 | Sự kiện âm một lần 15/1 âm → dương 03/03/2026 | PASS | phát hiện bug lunar2Solar thứ tự [d,m,y] |

**Reminder Engine (`src/features/reminders/reminderEngine.test.ts`):**

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| REM-01 | Job đến hạn → fired + NotificationHistory + toast 1 lần; chống trùng | PASS | fire lại = 0 |
| REM-02 | Snooze 10 phút → pending + fireAt mới, bắn khi tới hạn | PASS | ±2s |
| REM-03 | Quá hạn > 7 ngày → dismissed, không spam | PASS | 8 ngày: 0 toast |
| REM-04 | Sự kiện đã xóa → job dismissed khi quét | PASS | không toast |
| REM-05 | startReminderScheduler trả hàm dừng (node-safe) | PASS | typeof function |

**Sửa lỗi nhờ bộ test (3 lỗi):** auto-roll Date khi dò tháng kế cho ngày 31 (monthly advance); trùng reminder khi đổi giờ sự kiện (job stale không bị dọn); sai thứ tự `lunar2Solar` trả [day,month,year] trong resolveInputRange.

### LIVE BROWSER TEST Phase 3 (Playwright, 390×844, preview build) — 2026-12-08 — 8/8 PASS (+ regression 7/7)

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| EVT-LIVE-01 | FAB hiển thị trên trang Lịch | PASS | 1 .fab |
| EVT-LIVE-02 | FAB → Event Editor mở đủ section | PASS | "Tạo sự kiện", 6 section |
| EVT-LIVE-03 | Tạo sự kiện đơn → hiện trong DayView | PASS | "Họp live test" |
| EVT-LIVE-04 | Chấm sự kiện trên MonthView | PASS | dots=1 |
| EVT-LIVE-05 | Tap sự kiện → EventDetailSheet | PASS | "Chi tiết sự kiện" |
| EVT-LIVE-06 | Sự kiện âm 15/1 hiện đúng 03/03/2026 (rằm Giêng) | PASS | dots=1 tại ô 3/3/2026 |
| EVT-LIVE-07 | Tasks: thêm task → danh sách | PASS | "Mua hoa Tet" |
| EVT-LIVE-08 | Persist sau reload (IndexedDB): task + event giữ nguyên | PASS | task=1 event=1 |

Regression: `scripts/pw-phase2.cjs` — 7/7 PASS. Script mới: `scripts/pw-phase3.cjs`.

### UNIT TEST Phase 3.5 (vitest) — 2026-12-08 — 63/63 PASS (tổng: 63/63)

Thêm 3 test recurrence (tổng 63: 14 DB/backup + 16 lunar + 11 solar + 10 event svc + 5 reminder + 7 khác):

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| EVT-SOL-09 | Hằng tháng "thứ N của tháng" (tuần 2 Thứ Ba) | PASS | occurrence đúng các thứ Ba tuần 2 |
| EVT-SOL-10 | Hằng tháng tuần cuối cùng (nthWeek=5) | PASS | tháng 31 ngày → ngày 31; tháng 30 → 30 |
| EVT-SOL-11 | Monthly-nthWeekday với interval=2, qua ranh giới tháng 28/31 ngày | PASS | không trượt tháng (fix advance nhảy tháng + interval) |

### LIVE BROWSER TEST Phase 3.5 (Playwright, 390×844, preview build) — 2026-12-08 — 8/8 PASS (+ regression 15/15)

| Test ID | Nội dung (yêu cầu ND) | Kết quả | Bằng chứng |
|---|---|---|---|
| EVT35-LIVE-01 | Chip sự kiện trong ô tháng (ảnh 7) | PASS | chips=1 |
| EVT35-LIVE-02 | Chạm ngày → panel chi tiết bên dưới (ảnh 6) | PASS | "Thứ Năm, 10 tháng 12" |
| EVT35-LIVE-03 | Núm handle / vuốt lên → view Tuần (ảnh 7) | PASS | 7 week-row |
| EVT35-LIVE-04 | Vuốt xuống ở Tuần → về Tháng | PASS | month-grid hiện lại |
| EVT35-LIVE-05 | Picker lặp mở đủ 8 lựa chọn (ảnh 2,3,4,5) | PASS | 8 picker-row |
| EVT35-LIVE-06 | Trang Tools có 4 tab | PASS | tabs=4 |
| EVT35-LIVE-07 | Tìm kiếm thấy sự kiện đã tạo | PASS | hits=1 |
| EVT35-LIVE-08 | Đổi Dương→Âm 08/12/2026 → 30/10 âm, Can Chi Bính Thìn | PASS | text kết quả |

Regression: `pw-phase3.cjs` 8/8 PASS (EVT-LIVE-04/06 đổi selector dots→chips theo UI mới) + `pw-phase2.cjs` 7/7 PASS. Script mới: `scripts/pw-phase35.cjs`.

### LIVE BROWSER TEST Phase 3.6 (Playwright, 390×844, preview build) — 2026-12-08 — 10/10 + audit 5/5 PASS (+ regression 15/15)

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| EVT35-LIVE-01 | Mặc định compact + chấm sự kiện (hình 6) | PASS | dots=1, mode-compact |
| EVT35-LIVE-02 | Chạm ngày → panel chi tiết bên dưới | PASS | "Thứ Năm, 10 tháng 12" |
| EVT35-LIVE-03 | Handle → giãn (chip tên sự kiện, hình 7) | PASS | chips=1, mode-expanded |
| EVT35-LIVE-04a | Vuốt lên: giãn → co gọn | PASS | mode-compact |
| EVT35-LIVE-04b | Vuốt lên: co còn 1 dòng (7 ngày ngang) | PASS | week-strip, 7 ô |
| EVT35-LIVE-04c | Vuốt nhẹ xuống từ 1 dòng → tháng gọn | PASS | mode-compact |
| EVT35-LIVE-05..08 | Picker 8 lựa chọn / Tools 4 tab / Tìm kiếm / Đổi âm–dương | PASS | như Phase 3.5 |

**AUDIT tự động (`scripts/pw-audit36.cjs`, dark + cỡ Cực lớn):**

| Audit ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| AUD-01 | Trang Lịch không tràn ngang | PASS | scrollWidth 390 = clientWidth 390 |
| AUD-02 | Tương phản picker label dark | PASS | 14.58:1 (WCAG AA ≥ 4.5) |
| AUD-03 | Tools không tràn ngang ở Cực lớn | PASS | sw=cw=390 |
| AUD-04 | 3 lần vuốt ngang Tuần → 0 dòng tràn viewport | PASS | overflowRows=0/7 (trước fix: 7/7 — bug ẩn width+margin) |
| AUD-05 | Input editor có style token ở dark | PASS | color rgb(233,236,241) ≠ bg rgb(23,27,34) |

Regression: `pw-phase3.cjs` 8/8 + `pw-phase2.cjs` 7/7 PASS.

### LIVE GOOGLE SYNC TEST (Chrome CDP, tài khoản Google thật, 390×844) — 2026-12-09 — 9/9 PASS

Chi tiết đầy đủ ở LOG #014. Debug journey: `origin_mismatch` (thiếu origins) → `access_denied` (Test users = 0) → consent OK → push 400 ×2 (RFC3339 thiếu offset, rồi thiếu giây — đã fix `toRfc3339`, SYNC-11) → 9/9 PASS trên token thật.

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| LIVE-0 | Consent popup thật (chooser → Allow) | PASS | pill ON |
| LIVE-1a | Full pull + nextSyncToken thật | PASS | `CP-d0O30xZgD…` |
| LIVE-1b | 12 sự kiện Google về DB, queue rỗng | PASS | googleEvents=12 |
| LIVE-2a/2b | Push local → Google (synced + mapping) | PASS | gEventId `5mip7fbglio8e4p…` |
| LIVE-3 | GET by ID trên Google | PASS | `09:00:00+07:00`, tz `Asia/Ho_Chi_Minh` |
| LIVE-4 | Idempotent (không nhân bản) | PASS | mappings 15→15 |
| LIVE-5/6 | Xóa + Google xác nhận `cancelled` | PASS | queue=0, status cancelled |

### E2E PHASE 4.1 (Playwright, 390×844, preview build) — 2026-12-09 — 12/12 PASS (+ regression 39/39)

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| P41-01 | Vuốt ngang trên Panel (dưới cùng) → đổi tháng | PASS | caption tháng 12/2026 → 1/2027 |
| P41-02 | Vuốt ngang trên lưới → đổi tháng tiếp | PASS | → 2/2027 |
| P41-03a–c | Vuốt dọc: compact→strip→compact→expanded | PASS | máy trạng thái đúng |
| P41-04a–c | Expanded thuần dọc: số ngày căn giữa, 7 cột đều, ô cao hơn | PASS | textAlign=center, cols=7, h=78px |
| P41-05 | Chip sự kiện 1 dòng + ellipsis | PASS | nowrap+hidden |
| P41-06 | Tap ngày vẫn chọn bình thường | PASS | panel-date hiện |
| P41-07 | Vuốt ngang view Tuần → đổi tuần | PASS | 08–14/02 → 15–21/02 |
| P41-08 | Vuốt xuống ở Tuần → về Tháng | PASS | month-view hiện |

Unit mới: SYNC-12 (manual retry failed → synced; auto bỏ qua failed), SYNC-13 (dirty mất queue tự khôi phục), EVT-SVC-11 (materialize giữ state fired/snoozed), EVT-SVC-12 (materialize giữ fireAt job snoozed). Script: `scripts/pw-phase41.cjs`. Regression: `pw-phase2` 7/7 + `pw-phase3` 8/8 + `pw-phase35` 10/10 + `pw-phase4` 9/9 + `pw-audit36` 5/5.

### E2E PHASE 4.2 — scroll gate + autoUpdate (Playwright, 390×844 + 390×520) — 2026-12-09 — 16/16 PASS

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| P41-01..08 | Như Phase 4.1 (swipe mọi vùng, máy trạng thái, expanded dọc) | PASS | 8/8 |
| P41-09a | Viewport thấp → trang cuộn được | PASS | scrollHeight 737 > 520 |
| P41-09 | Ở GIỮA trang: vuốt lên = CUỘN, không co lịch | PASS | mode giữ nguyên |
| P41-10 | Ở giữa trang: vuốt ngang vẫn đổi tháng | PASS | 2/2027 → 3/2027 |
| P41-11 | Ở ĐỈNH trang: vuốt xuống → giãn lịch | PASS | mode-expanded |

*(Gate 0.9.3 bị thay thế hoàn toàn ở 0.9.4 — xem E2E PHASE 4.3)*

### E2E PHASE 4.3 — trang cao cố định + minmax(0,1fr) (Playwright, 390×844 + 390×520) — 2026-12-10 — 18/18 PASS

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| P41-01..08 | Swipe mọi vùng + máy trạng thái + expanded dọc | PASS | 8/8 |
| P41-05b | Vuốt lên expanded → compact KHÔNG cần ở đáy trang | PASS | mode-compact |
| P41-09a | Viewport 390×520: trang Lịch KHÔNG cuộn tài liệu | PASS | chênh = 0px |
| P41-09 | Ở GIỮA trang: vuốt lên → CO lịch (0.9.3 bị chặn) | PASS | compact → strip |
| P41-10 | Ở giữa trang: vuốt ngang vẫn đổi tháng | PASS | 2/2027 → 3/2027 |
| P41-11 | Ở giữa trang: vuốt xuống → GIÃN lịch | PASS | mode-expanded |
| P41-12 | **Regression bug hình 2 ND:** sự kiện tên dài → 7 cột vẫn đều | PASS | widths = [54,54,54,54,54,54,54] |

### E2E PHASE 4.8 — ViewPager NATIVE (0.9.8) — Playwright + CDP touch thật, 390×844 — 2026-12-10 — 14/14 + 12/12 PASS

**pw-phase44 (14/14)** — viết lại bằng `Input.dispatchTouchEvent` (pipeline cử chỉ thật của Chrome):

| Test ID | Nội dung | Kết quả | Bằng chứng |
|---|---|---|---|
| TS-01/01b/01c | **Vuốt ngang GIỮA MÀN HÌNH** (CDP thật): Home→Lịch, Việc→Lịch, Agenda→Cài đặt | PASS | hash + scrollLeft pager đúng 390/1170 |
| TS-02/02b | Biên chuỗi: Cài đặt vuốt trái, Home vuốt phải = no-op | PASS | scrollLeft giữ nguyên |
| TS-03 | **Lịch vuốt ngang giữa lưới → đổi tháng, pager KHÔNG nhúc nhích** (touch-action pan-y) | PASS | 12/2026 → 1/2027, sl 390→390 |
| TS-04 | Tuần vuốt xuống KHÔNG về Tháng (P-B) | PASS | vẫn week-view |
| TS-05 | Header 2 hàng: hết .cal-nav + caption; có period title + Hôm nay (P-D) | PASS | nav/cap = 0 |
| TS-06 | 8 sự kiện/ngày: panel = 41.99% thân trang, tự cuộn, đủ 8 mục (P-C) | PASS | ratio 0.42 |
| TS-07 | Cài đặt vuốt phải GIỮA NỘI DUNG → Agenda (native trên bề mặt cuộn được) | PASS | hash=/agenda |
| TS-08 | Nav TAP → đổi tab + pager cuộn đúng vị trí | PASS | sl=390 |
| TS-09a/09b/10 | TouchDiagnostic: hiển thị + nhận sự kiện + nhận diện ← + nút check-update | PASS | gesture=← |

**pw-real-touch (12/12)** — ma trận cử chỉ thật CDP:

| ID | Nội dung | Kết quả |
|---|---|---|
| A1/A2 | Lịch: vuốt ngang thật giữa lưới drift 6px/30px → đổi tháng | PASS |
| B1 | Lịch: vuốt lên thật → co lịch | PASS |
| C1/C2 | **Home: vuốt ngang thật giữa trang (kể cả drift 30px) → sang Lịch** (chỗ 0.9.5–0.9.7 chết) | PASS |
| D1 | Home: vuốt dọc thật → cuộn nội bộ, KHÔNG đổi tab | PASS |
| E1 | Cài đặt: vuốt phải thật giữa trang → Agenda | PASS |
| F1 | Home: vuốt ngang ở ĐÁY trang (trên FAB sticky) → sang Lịch | PASS |
| G0/G1 | Cài đặt có cuộn ✓; vuốt cong xuống 15px trước → Chrome khóa trục dọc, KHÔNG đổi tab (native) | PASS |
| H1 | Lịch: vuốt cong xuống 15px trước → VẪN đổi tháng (detectSwipe giữ dung sai cung) | PASS |
| I1 | Lịch expanded: vuốt ngang drift 25px → đổi tháng | PASS |

**CHƯA KIỂM THỬ (cần thiết bị thật / cấu hình thật)**

- Install PWA trên Android thật + Add to Home Screen iPhone thật → chờ ND.
- iOS safe-area + keyboard che form Event Editor → cần iPhone thật.
- Browser Notification trên thiết bị thật (quyền + hiển thị) → chờ ND.
- Google sync đa thiết bị (2 thiết bị cùng sửa) + chuỗi âm lên thiết bị thứ 2 (KI-008) → cần thiết bị thật thứ 2.

## 8. Nhật ký triển khai GitHub

**Repository:** https://github.com/huyhoanghp/lich-viet-pro (PUBLIC) — ADR-004
**Branch triển khai:** `main` · **Workflow:** `.github/workflows/deploy.yml` (push + manual, quyền tối thiểu: contents:read, pages:write, id-token:write)
**GitHub Pages:** build_type=workflow, HTTPS enforced, URL: **https://huyhoanghp.github.io/lich-viet-pro/**

### Deploy #1 — 2026-12-08

| Hạng mục | Giá trị |
|---|---|
| Commit | Phase 1 initial (P1-01…P1-10 code + docs) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48047923418 |
| Build | ✓ 14s (lint 0 error, test 14/14, build ✓) |
| Deploy | ✓ 11s (deploy-pages v4) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| index.html | ✓ 200, base path `/lich-viet-pro/` đúng toàn bộ asset |
| JS bundle | ✓ 200 (386 KB, gzip ~122 KB), có serviceWorker.register |
| CSS | ✓ 200 (16 KB) |
| manifest.webmanifest | ✓ 200 — standalone, start_url `./`, 4 icons (2 maskable) |
| sw.js | ✓ 200 — precache 42 entries, NavigationRoute→index, cleanupOutdatedCaches |
| Icons 192/512 + maskable | ✓ 200 image/png |
| offline.html | ✓ 200 |
| Font VN subset | ✓ precache (offline-safe) |
| Secret scan trước push | ✓ sạch (ghp_/gho_/AIza/client_secret/private key) |
| Rollback | `git revert` + re-push, hoặc redeploy commit cũ qua workflow_dispatch |

**Ghi chú quyền:** push lần đầu bị từ chối (thiếu scope `workflow` cho OAuth token) → đã nâng quyền bằng `gh auth refresh -s workflow` (device flow, có sự xác nhận của ND) → push thành công.

**Chưa xác nhận:** PWA install trên thiết bị Android/iPhone thật (chờ ND).

### Deploy #2 — 2026-12-08 (Phase 2)

| Hạng mục | Giá trị |
|---|---|
| Commit | `3d17345` — Phase 2: Lunar Engine + 4 views + bộ test độc lập |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48055513997 |
| CI | ✓ lint 0 error → test 30/30 → build ✓ (41s) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| JS bundle | ✓ 200 (index-CQ6qoCZJ.js, ~409 KB gzip ~129 KB) |
| Secret scan trước push | ✓ sạch |

### Deploy #3 — 2026-12-08 (Phase 3)

| Hạng mục | Giá trị |
|---|---|
| Commit | Phase 3: Event & Reminder (recurrence solar+lunar, exceptions, Reminder Engine, FAB, Tasks, Agenda) |
| CI | ✓ lint 0 error → test 60/60 → build ✓ |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Secret scan trước push | ✓ sạch |

### Deploy #4 — 2026-12-08 (Phase 3.5)

| Hạng mục | Giá trị |
|---|---|
| Commit | `a987580` — Phase 3.5: UI polish theo 7 yêu cầu ND (picker, chips, panel, swipe, tools, 5 cỡ chữ, monthly-nth) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48082159799 |
| CI | ✓ lint 0 error → test 63/63 → build ✓ (22s build + 10s deploy) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| JS bundle | ✓ 200 (index-ZjNZJmJ1.js), sw.js ✓ 200, PWA precache 42 entries |
| Secret scan trước push | ✓ sạch |

### Deploy #5 — 2026-12-08 (Phase 3.6)

| Hạng mục | Giá trị |
|---|---|
| Commit | `4d1b8e9` — Phase 3.6: sửa 5 lỗi ND + tự audit (month 3 trạng thái, dark token alias, week overflow, i18n keys, tools wrap) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48091067971 |
| CI | ✓ lint 0 error → test 63/63 → build ✓ (27s build + 9s deploy) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| JS bundle | ✓ 200 (index-Ce4C-CDY.js) |
| Secret scan trước push | ✓ sạch |

### Deploy #6 — 2026-12-08 (Phase 4)

| Hạng mục | Giá trị |
|---|---|
| Commit | `03665dc` — Phase 4: Google Calendar two-way sync (GIS, REST v3, sync engine, vật hóa occurrence, queue, conflict, UI Google, badge, auto-sync) — v0.9.0 |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48104576856 |
| CI | ✓ success (50s tổng) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| JS bundle | ✓ 200 (index-Cpw3d6Be.js) |
| Secret scan trước push | ✓ sạch (token chỉ runtime, không có secret trong repo) |

### Deploy #7 — 2026-12-09 (v0.9.1 — fix RFC3339 offset)

| Hạng mục | Giá trị |
|---|---|
| Commit | `bbca336` — fix(sync): dateTime push RFC3339 offset (SYNC-11) — Google API 400 fix |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48258358310 |
| CI | ✓ success (36s tổng) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Secret scan trước push | ✓ sạch |

### Deploy #8 — 2026-12-09 (fix toRfc3339 thiếu giây)

| Hạng mục | Giá trị |
|---|---|
| Commit | `479c5d2` — fix(sync): toRfc3339 bổ sung giây (Google 400 Bad Request) — SYNC-11 |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48260986523 |
| CI | ✓ success (38s tổng) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| JS bundle | ✓ 200 (index-C9a8ZvWH.js — LIVE TEST 9/9 PASS chạy trên bundle này) |
| Secret scan trước push | ✓ sạch |

### Deploy #9 — 2026-12-09 (Phase 4.1 — v0.9.2)

| Hạng mục | Giá trị |
|---|---|
| Commit | `27de933` — fix 4 phản hồi ND: swipe mọi vùng, auto-sync + retry failed, reminder không lặp, giãn thuần dọc |
| Run | CI ✓ success (lint 0 error → test 87/87 → build) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Ghi chú | ND cần Tải lại bản mới (toast cập nhật hoặc PWA) để nhận bundle #9 |

### Deploy #10 — 2026-12-09 (docs)

| Hạng mục | Giá trị |
|---|---|
| Commit | `852445e` — LOG #015/#016 (Phase 4.1) |
| CI | ✓ success |

### Deploy #11 — 2026-12-09 (Phase 4.2 — v0.9.3)

| Hạng mục | Giá trị |
|---|---|
| Commit | `c8d3249` — P-1 silent re-auth, P-2 PWA autoUpdate, V2 swipe scroll-gate, V3 snooze giữ fireAt |
| CI | ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Ghi chú | **autoUpdate**: ND chỉ cần đóng hẳn app rồi mở lại là nhận bản mới (xác minh "Phiên bản" = 0.9.3) |

### Deploy #12 — 2026-12-10 (Phase 4.3 — v0.9.4)

| Hạng mục | Giá trị |
|---|---|
| Commit | `a20c468` — minmax(0,1fr) chống lệch cột chip dài + trang Lịch cao cố định (swipe mọi vị trí) + YearView bỏ double-swipe |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48499974264 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Bundle | index-DV3hg51F.js — xác minh live: chứa "0.9.4" + "cal-page"; CSS chứa `minmax(0,1fr)` + `.cal-page` |
| Ghi chú | autoUpdate: ND đóng app mở lại → "Phiên bản" = 0.9.4 |

### Deploy #13 — 2026-12-10 (Phase 4.4 — v0.9.5)

| Hạng mục | Giá trị |
|---|---|
| Commit | `80cab41` — P-A useTabSwipe (vuốt ngang chuyển tab 4 tab, Lịch giữ riêng), P-B bỏ Tuần→Tháng, P-C panel ≤42% + đệm FAB, P-D header Lịch 2 hàng bỏ .cal-nav/caption |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48509862281 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Bundle | index-CCFkrHeh.js — xác minh live: "0.9.5" + TAB_ORDER `[`/`,`/calendar`,`/tasks`,`/agenda`,`/settings`]` + gate `closest`; CSS `.cal-period-title` + panel `max-height: 42%` |
| Ghi chú | autoUpdate: ND đóng app mở lại → "Phiên bản" = 0.9.5 |

### Deploy #14 — 2026-12-10 (Phase 4.5 — v0.9.6)

| Hạng mục | Giá trị |
|---|---|
| Commit | `5557bcc` — fix useSwipe: bỏ lock trục sớm (LOCK_PX) — detectSwipe theo ngưỡng hành động + độ trội (vuốt cong đầu 15px vẫn ăn) + pw-real-touch.cjs (CDP Input.dispatchTouchEvent) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48513347927 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Bundle | index-BUeN4Pw_.js — xác minh live: "0.9.6" ✓, LOCK_PX đã biến mất khỏi bundle ✓ |
| Ghi chú | autoUpdate: ND đóng app mở lại → "Phiên bản" = 0.9.6 |

### Deploy #15 — 2026-12-10 (Phase 4.6 — v0.9.7)

| Hạng mục | Giá trị |
|---|---|
| Commit | `80f86e0` — force-check SW update (AppShell registration.update) + .app-shell đủ viewport + TouchDiagnostic panel (v0.9.7) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48517715810 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Bundle | index-CHqmXol1.js — xác minh live: "0.9.7" ✓ + getRegistration/update ✓; CSS .app-shell ✓ + .touch-diag-area ✓ |
| Ghi chú | ND mở app → toast "Đã cập nhật" → Cài đặt xem "Phiên bản" = 0.9.7 |

### Deploy #16 — 2026-12-10 (Phase 4.8 — v0.9.8)

| Hạng mục | Giá trị |
|---|---|
| Commit | `8324675` — ViewPager native scroll-snap thay tab-swipe JS, FAB sticky, `.vp-scroll`, syncAll notifyEventsChanged (v0.9.8) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48528856946 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Bundle | index-C2bxGLft.js — xác minh live: "0.9.8" ✓; CSS index-BBbAwwRX.css (`.viewpager` + `.vp-scroll` + `.fab-wrap`) ✓ |

### Deploy #17 — 2026-12-11 (Phase 4.9 — v0.9.9)

| Hạng mục | Giá trị |
|---|---|
| Commit | `699ddcf` — positionPager chờ yên tĩnh + display-toggle diệt fling đóng băng + watchdog pager bỏ lửng + logger cử chỉ toàn cục (v0.9.9) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48710540162 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Bundle | index-Cfpf0_AO.js — xác minh live: "0.9.9" ✓ + logger signals ✓; CSS index-BmAMdQUQ.css (33415 bytes = local) ✓ |

### Deploy #18 — 2026-12-11 (Phase 4.10 — v0.9.10)

| Hạng mục | Giá trị |
|---|---|
| Commit | `d551d38` — vp-scroll flex-shrink:0 (fix Cài đặt ẩn) + cal-swipe-zone tách vùng vuốt Lịch/panel + padding-bottom +3rem (fix Agenda đáy) + bảng version/deploy/git (v0.9.10) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48742548621 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Bundle | index-BxbwkQGZ.js — xác minh live: "0.9.10" ✓ + flex-shrink/cal-swipe-zone signals ✓; CSS index-CUBWw2BT.css |

### Deploy #19 — 2026-12-11 (Phase 4.11 — v0.9.11)

| Hạng mục | Giá trị |
|---|---|
| Commit | `808112b` — bỏ TouchDiagnostic (component + CSS + i18n + 4 check E2E) + dãn hàng lưới tháng (compact/expanded) + panel chiếm hết vùng còn lại ở strip + fab-wrap height:0 (v0.9.11) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48746826674 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Bundle | index-BIQ-TNKJ.js — xác minh live: "0.9.11" ✓ + month-handle ✓ + không còn touchDiag ✓; CSS index-BGw6RsIH.css |

### Deploy #20 — 2026-12-11 (Phase 5.1–5.3 — v0.10.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `fb8de1e` — cloud backup Firebase: auth Google popup + backup JSON chunked Firestore + auto/dedupe + UI Cài đặt + E2E emulator 9/9 (v0.10.0) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48755282122 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Bundle | index-UvvP5ROU.js — xác minh live: "0.10.0" ✓ + signals cloud ✓ |

### Deploy #21 — 2026-12-11 (Phase 5 console + verify thật — v0.10.1)

| Hạng mục | Giá trị |
|---|---|
| Commit | `3339af7` — Firebase production: import project lich-viet-pro-517123 + Auth Google + Firestore asia-southeast1 + rules per-user + config bake (v0.10.1) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48765591136 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Bundle | index-DFKXT87l.js — xác minh live: "0.10.1" ✓ + project config ✓ |

### Deploy #22 — 2026-12-12 (Phase 6 — 5 lỗi ND + audit toàn trình — v0.11.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `928dcfc` — fix(phase6): ErrorBoundary + tools crash + google reauth hint + lunar date init + lunar everyNMonths + clean settings (v0.11.0) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48972503323 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Bundle | index-Cqq1KWyh.js — xác minh live 6/6: settings gọn + tools edge OK + ngày âm khớp + everyNMonths + "Lần tới" |

### Deploy #24 — 2026-12-12 (Phase 6.1 — dọn trang chủ + backup đám mây gọn — v0.11.1)

| Hạng mục | Giá trị |
|---|---|
| Commit | `969e2e3` — fix: clean dashboard stale notes + cloud backup auto-overwrite single doc + manual keep-5 + session restore after reload (v0.11.1) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48981892757 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | 6/6: version 0.11.1 ✓, Cài đặt có note mới ✓, trang chủ hết badge + note cũ ✓, dashboard render bình thường ✓ (p74-live-24) |

### Deploy #25 — 2026-12-12 (Phase 7 — đa thiết bị realtime — v0.12.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `f592afb` — feat(phase7): realtime multi-device sync - Firestore per-record rt_{table} last-write-wins + tombstone + anti-loop signature + RT status UI (v0.12.0) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/48990607316 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | version 0.12.0 ✓ + card đám mây render ✓ + dashboard ✓ + bundle chứa rt_/onSnapshot/"Đồng bộ đa thiết bị" ✓ (hàng RT hiện khi đã đăng nhập — đúng thiết kế) |

### Deploy #26 — 2026-12-12 (Phase 8 nhóm 1+2 — 11 chức năng PRO — v0.13.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `93c4469` — feat(pro): 8.11 CSV import + version 0.13.0 - phase 8 groups 1-2 complete (11 commits 8.x từ 2c40f95) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/49001948109 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | version 0.13.0 ✓ + bundle `index-LSjdHQOm.js` chứa đủ: conflict-banner, gsync-btn, Tách lần này, BEGIN:VCALENDAR, ?new, eventTemplates, Hoàn tác, CSV (9/9 probe) |

### Deploy #58 — 2026-12-17 (LOG #062 Phase H Life Timeline — v2.2.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `805c465` — feat(Phase H, LOG #062): Dexie v6 milestones + RT rt_milestones + milestoneLogic/Service + TimelinePage + Dashboard card + qa 7; TML-01..11 (348/348) + pw-pro17 8/8 |
| Run | ✅ success (50005034589) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Xác minh live | bundle `index-aUa2dwkC.js` chứa "2.2.0" ✅ + timeline-add ✅ |

### Deploy #60 — 2026-12-17 (LOG #062 fix UX chip Timeline — v2.2.1)

| Hạng mục | Giá trị |
|---|---|
| Commit | `1c0e223` — fix(Phase H, LOG #062): chip chọn không phản hồi — brand → active (4 nhóm kind/cal/icon/remind) + aria-pressed + giữ icon đã chọn khi đổi kind |
| Run | ✅ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Xác minh live | bundle `index-CMTokjx3.js` chứa "2.2.1" ✅ + aria-pressed ✅ |

### Deploy #63 — 2026-12-17 (LOG #063 Phase I Final QA — v2.3.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `ddb600d` — test(Phase I, LOG #063): pw-pro18 device 4 viewport + perf 6/6; security scan; regression 28 suites |
| Run | ✅ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Xác minh live | bundle `index-BbggkIm7.js` chứa "2.3.0" ✅ |

### Deploy #65 — 2026-12-17 (LOG #064 phản hồi ND #66 UX Tiện ích + Dashboard — v2.3.1)

| Hạng mục | Giá trị |
|---|---|
| Commit | `4ac6aa6` — fix(ND #66, LOG #064): tools tabs grid 4 cột + 5 cải tiến Dashboard (tl-item conflict, chip.brand, qa 8 ô, toggle riêng, overview bấm được) |
| Run | ✅ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Xác minh live | bundle `index-CspwvCvB.js` chứa "2.3.1" ✅ + tools-tabs ✅ + chip.brand ✅ |

### Deploy #67 — 2026-12-17 (LOG #065 Deep UX audit + Dashboard Today-first — v2.4.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `7c0b1a8` — feat(ND V2, LOG #065): Hero 3 trạng thái + Cần xử lý gộp severity + Timeline states + QA expand + Sắp tới gộp + sync-dot; 8 unit mới (356/356) + pw-pro19 11/11; prototype + 2 docs + before/after |
| Run | ✅ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Xác minh live | bundle `index-BKVPtq70.js` chứa "2.4.0" ✅ + hero-empty ✅ + "Cần xử lý" ✅ |

### Deploy #72 — 2026-12-19 (LOG #067 audit sâu — v2.5.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `a3d5bf4` — feat(audit LOG #067): fix 19 lỗi ẩn (cross-midnight hệ thống + RT sync + retention vô hạn) + fuzzy search VN + housekeeping; 380/380 unit; regression 29/29; pw-pro21 5/5 |
| Run | ✅ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Xác minh live | bundle `index-DhVM6AQ9.js` chứa "2.5.0" ✅ |

### Deploy #70 — 2026-12-17 (LOG #066 phản hồi ND — v2.4.1)

| Hạng mục | Giá trị |
|---|---|
| Commit | `5c068cc` — feat(ND LOG #066): bỏ ô Cài đặt trùng + xoá backup cloud + xoá vĩnh viễn hoàn tác; FIX cross-midnight; pw-pro20 6/6 + CLD-E2E-12; 363/363 |
| Run | ✅ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Xác minh live | bundle `index-wbt1HtwD.js` chứa "2.4.1" ✅ + activity-clear ✅ + confirm xoá backup ✅ |

### Deploy #69 — 2026-12-17 (LOG #065 phụ lục — đồng bộ registry/docs dự án)

| Hạng mục | Giá trị |
|---|---|
| Commit | docs: bài học (78)(79) + Deploy #68/#69 + README v2.4.0 (12 phân hệ) + UI_UX_REDESIGN §4.1 cập nhật Dashboard |
| Run | ✅ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Ghi chú | chỉ docs — bundle không đổi (`index-BKVPtq70.js`) |

### Deploy #68 — 2026-12-17 (LOG #065 docs)

| Hạng mục | Giá trị |
|---|---|
| Commit | `b029280` — docs(LOG #065): §5.11 + §8 Deploy #67 + §10 + §11 row 2.4.0 |
| Run | ✅ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |

### Deploy #56 — 2026-12-17 (LOG #061 nâng cấp Capture M1–M3 — v2.1.1)

| Hạng mục | Giá trị |
|---|---|
| Commit | `4715c4a` — feat(Phase G, LOG #061): OCR vie + preprocess + parser thiệp (poster/Can-Chi/o↔0) + reflow 2 cột; CAP-19..28 + pw-pro16 6/6 |
| Run | ✅ success (49950113292, 63s) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Xác minh live | bundle `index-D6QtrEZ_.js` chứa "2.1.1" ✅ + autoLevels ✅ |


### Deploy #54 — 2026-12-16 (LOG #060 Phase G Smart Capture — v2.1.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `2b129a1` — feat(Phase G, LOG #060): Smart Capture — OCR lazy + parser 4 loại + không tự lưu; CAP-01..18 + pw-pro15 9/9 |
| Run | ❌ fail #1 (49748499035) — lint `no-useless-escape` 2 regex (bị nuốt ở local) |
| Commit fix | `ce8a26e` — fix lint 2 regex captureParser |
| Run | ✅ success (49749294460, 57s) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Xác minh live | bundle `index-BduyHCqE.js` chứa "2.1.0" ✅ + "capture" ✅ |


### Deploy #52 — 2026-12-16 (LOG #059 Phase F Smart Planner — v2.0.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `70fad45` — feat(Phase F, LOG #059): Smart Planner v2.0.0 — parser + engine 3 phương án offline, PlannerPage + route + qa 5 + i18n + CSS; PLN-01..17 + pw-pro14 10/10 |
| Run | ✅ success (49721939797, 46s) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ — HTTP 200 |
| Xác minh live | bundle `index-B5lMDIy9.js` chứa "2.0.0" ✅ + "planner" ✅ |

### Deploy #51 — 2026-12-15 (docs LOG #058b fix hiển thị v1.9.2)

| Hạng mục | Giá trị |
|---|---|
| Commit | `6f07321` — docs(LOG #058b): fix hiển thị + dark theme v1.9.2 — deploy #50; DASH-02 B-5 #5 slot 23:30–23:59 |
| Run | ✅ success (49594230810) |

### Deploy #50 — 2026-12-15 (LOG #058b fix hiển thị + dark theme — v1.9.2)

| Hạng mục | Giá trị |
|---|---|
| Commit | `1e940e4` — fix(Phase E, LOG #058b): chip theo token 2 theme, .set-row base thiếu, grid editor minmax(0,1fr) hết tràn ngang, nb-save-state token; pw-pro11 DASH-02 slot 23:30–23:59 (B-5 #5) |
| Run | ✓ success (49592459171) |
| Xác minh live | bundle `index-PJSB67pq.js` chứa "1.9.2" ✓; unit 292 + pro13 16/16 + pro11 17/17 + regression 22 suite + pro2 15/15 (standalone) |

### Deploy #49 — 2026-12-15 (docs LOG #058a fix editor cuộn)

| Hạng mục | Giá trị |
|---|---|
| Commit | `d77811e` — docs(LOG #058a): fix ND feedback editor bị che v1.9.1 - deploy #48 |
| Run | ✓ success (49579380822) |

### Deploy #48 — 2026-12-15 (LOG #058a fix ND feedback editor cuộn — v1.9.1)

| Hạng mục | Giá trị |
|---|---|
| Commit | `de9288d` — fix(Phase E, LOG #058a): editor hồ sơ dài không cuộn → các trường bị che (ND feedback); thêm .nb-editor-body scroll container + textarea 96px; E2E DOC-E2E-13 |
| Run | ✓ success (49578880982) |
| Xác minh live | bundle `index-BvC-7uYt.js` chứa "1.9.1" ✓; pro13 16/16 |

### Deploy #47 — 2026-12-15 (docs LOG #058 checkpoint Phase E)

| Hạng mục | Giá trị |
|---|---|
| Commit | `08ff94d` — docs(LOG #058): checkpoint Phase E Sổ hạn giấy tờ v1.9.0 - deploy #46 |
| Run | ✓ success (49568426526) |

### Deploy #46 — 2026-12-15 (LOG #058 Phase E Sổ hạn giấy tờ — v1.9.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `21d4d17` — feat(Phase E, LOG #058): Sổ hạn giấy tờ v1.9.0 — Dexie v5 docProfiles/docRenewals/docMaintenances, trạng thái tự tính, gia hạn lịch sử, bảo dưỡng km/ngày, link event/task chống trùng, dashboard cảnh báo; fix editor tạo mới + archive bị save() stale ghi đè |
| Run | ✓ success (49567640637) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle `index-SebvgG1i.js` — fetch JS chứa "1.9.0" ✓; unit 292 + regression 23 suite + pro13 15/15 + rt 7/7 + cloud 12/12 |

### Deploy #44 — 2026-12-15 (LOG #057 Phase D Notebook — v1.8.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `d841774` — feat(Phase D, LOG #057): Notebook v1.8.0 — Dexie v4 notebooks/notes, editor autosave+draft recovery, RT/cloud sync, search, markdown-lite; fix event end<start (editorTime) |
| Run | ✓ success (49504231407 — build 37s + deploy 9s) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle `index-D_CAzVr4.js` — fetch JS chứa "1.8.0" ✓; unit 276 + 22 suite tự động + pro12 13/13 + rt 7/7 + cloud 12/12 |

### Deploy #42 — 2026-12-15 (LOG #056 Phase C UI Foundation — v1.7.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `1a35032` — feat(Phase C, LOG #056): UI Foundation v1.7.0 — Dashboard 8 khối + FAB menu + Editor adv + Settings 2 tab + /sync /notebook /docs + fix ghost-click & dashboard freeze |
| Run | ✓ success (49437427783 — build 29s + deploy 10s) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle `index-Dwq56eRE.js` — fetch JS chứa "1.7.0" ✓; unit 257 + 23 suite E2E tự động PASS + pw-pro11 17/17 |

### Deploy #41 — 2026-12-14 (LOG #055 Phase A audit — v1.6.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `cec027f` — fix(audit, LOG #055): parser tự nhiên dùng mốc today truyền vào + E2E động ngày/tuần |
| Run | ✓ success (lần 1) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle `index-DW4SlDyp.js`; unit 251 + 23/23 suite E2E PASS |

### Deploy #40 — 2026-12-13 (LOG #054 Cụm D — v1.5.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `2635d06` — feat(10#6-D, LOG #054): Lịch rảnh + Data Doctor + Pomodoro |
| Run | ✓ success (lần 1) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle `index-N5lfvemd.js` — fetch JS chứa Pomodoro/Quét dữ liệu/Lịch rảnh/Còn N ngày ✓ |

### Deploy #39 — 2026-12-13 (LOG #053 Cụm C — v1.4.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `96ec8ab` (fail lint no-useless-assignment) + `8aa4ffc` fix → success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | unit 236 (FEST+WU) + pw-pro9 5/5 |

### Deploy #38 — 2026-12-13 (LOG #052 fix vuốt Khối giờ — v1.3.1)

| Hạng mục | Giá trị |
|---|---|
| Commit | `53c96c6` — fix: trả lại {...swipe} trên tg-zone (mất ở LOG #050) + tg-col pan-y |
| Run | ✓ success (lần 1) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | pw-pro8 5/5 (vuốt ngang tuần + cuộn dọc + tap + vuốt ngày) |

### Deploy #37 — 2026-12-13 (LOG #051 Cụm B — v1.3.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `9c2af93` — feat(10#6, LOG #051): Cụm B (fail lint react-compiler) + `ed43715` — fix blank handlers thuần qua data-day → success |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/49107530401 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle `index-DzTFNyUR.js` — fetch JS chứa `tg-grid-week` + `google.com/maps` + "Tìm kiếm" ✓ |

### Deploy #36 — 2026-12-13 (LOG #050 Cụm A — v1.2.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `80a335f` — feat(10#6, LOG #050): Cụm A — chạm ô trống tạo nhanh + kéo mép block đổi thời lượng + undo toast |
| Run | ✓ success (lần 1) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | unit 227 + E2E 18 suite (pw-pro6 5/5) |

### Deploy #35 — 2026-12-13 (LOG #049 fix nhân bản vòng 2 — v1.1.3)

| Hạng mục | Giá trị |
|---|---|
| Commit | `3e3dbf6` — fix(LOG #049): sameMoment so wall-clock thay getTime + match G-event legacy + dedupe mỗi lần mở app (1.1.3) |
| Run | ✓ success (2 lần fail trước: lint unused params; CI UTC bắt lỗi sameMoment) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle `index-BIM0sE6p.js` |

### Deploy #34 — 2026-12-13 (LOG #048 fix nhân bản khi kéo — v1.1.2)

| Hạng mục | Giá trị |
|---|---|
| Commit | `f5404a4` — fix(LOG #048): Google pull nối mapping theo appLocalId thay vì tạo bản sao + dedupe 1 lần khi mở app (1.1.2) |
| Run | (CI tự chạy sau push) — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle mới chứa fix metadata + dedupe |

### Deploy #33 — 2026-12-13 (LOG #047 fix 2 lỗi ND — v1.1.1)

| Hạng mục | Giá trị |
|---|---|
| Commit | `165029f` — fix(LOG #047): đồng bộ selected khi ‹ › ở view Ngày/Khối giờ + lệch cột Thứ khi bật số tuần (1.1.1) |
| Run | (CI tự chạy sau push) — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle mới chứa fix selected + week-num-head |

### Deploy #32 — 2026-12-13 (LOG #046 Phase 10 #5 — v1.1.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `86164d3` — feat(10#5): Time Blocking khối giờ kéo-thả + Focus Mode (1.1.0, LOG #046) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/49085413212 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle `index-B3gTS7aC.js` chứa "Khối giờ" + focus-page ✓ |

### Deploy #31 — 2026-12-13 (LOG #045 Phase 9A — v1.0.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `81c6910` — feat(9A): Vạn niên (giờ hoàng đạo + trực) + Category CRUD + RT categories + in lịch A4 (1.0.0, LOG #045) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/49078329240 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle `index-BIsmbGfh.js` chứa "Vạn niên" + seed `cat-viec` ✓ |

### Deploy #30 — 2026-12-13 (LOG #044 audit sâu — v0.15.0)

| Hạng mục | Giá trị |
|---|---|
| Commit | `47a76a3` — audit(deep): guard googleApi non-JSON 200 body + pw-audit-deep 8 edge scenarios |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/49055615707 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle mới `index-Ca50U-E0.js` |

### Deploy #29 — 2026-12-13 (LOG #043b fix Google Tasks 403 — v0.14.2)

| Hạng mục | Giá trị |
|---|---|
| Commit | `8c1ae45` — fix(tasks): scope-aware token + 403 classify + friendly banners; **Tasks API enabled on GCP project (console CDP, Status: Enabled ✓)** |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/49053210298 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle mới `index-BAdyGyYv.js` — PWA autoUpdate; ND bấm "⟳ Google" để nghiệm thu (consent Tasks 1 lần) |

### Deploy #28 — 2026-12-13 (LOG #043 fix mất Client ID — v0.14.1)

| Hạng mục | Giá trị |
|---|---|
| Commit | `eb92881` — fix(google): RT settings merge protects googleClientId + truthful Missing ID pill + gsync banner guidance |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/49047880885 — ✓ success |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle mới `index-DZgsA480.js` — PWA autoUpdate tự áp dụng trên thiết bị ND khi mở lại app |

### Deploy #27 — 2026-12-13 (Phase 8 nhóm 3 — 8.12 Báo cáo + 8.13 Câu tự nhiên — v0.14.0, XONG 13/13)

| Hạng mục | Giá trị |
|---|---|
| Commit | `47076b4` — fix(activity): monotonic timestamp (CI flake ACT-05) — sau `2ef5195` (8.13 + bump 0.14.0) và `c8b2c3c` (8.12 report) |
| Run | https://github.com/huyhoanghp/lich-viet-pro/actions/runs/49044477888 — ✓ success (lần 1 fail ACT-05 flake → fix, lần 2 xanh) |
| URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Xác minh live | bundle mới `index-DjNRj4pO.js`; tab "Báo cáo" seg 5 tab OK; natural hint "Live probe mai 9h" → gợi ý hiện OK |

### Bảng tổng hợp phiên bản ↔ commit ↔ deploy (yêu cầu ND LOG #035: .md thiếu thông tin phiên bản/deploy/git)

| Version | Phase | Deploy # | Commit | Ngày | Xác minh live |
|---|---|---|---|---|---|
| 0.1.0–0.5.0 | Phase 0–2 | #1–#2 | Phase 1 initial / `3d17345` | 2026-12-08 | HTTP 200, 30/30 test |
| 0.6.0–0.8.0 | Phase 2.5–3.6 | #3–#5 | (LOG #008–#010) | 2026-12-08 | 63/63 unit |
| 0.9.0 | Phase 4 (sync) | #6 | (LOG #012) | 2026-12-08 | 83/83 unit |
| 0.9.1 | Sync live fix | #7–#8 | (LOG #014) | 2026-12-09 | LIVE TEST 9/9 |
| 0.9.2 | Phase 4.1 | #9 | (LOG #016) | 2026-12-09 | 87/87 |
| 0.9.3 | Phase 4.2 | #10–#11 | (LOG #017–#020) | 2026-12-09 | 88/88 |
| 0.9.4 | Phase 4.3 | #12 | `a20c468` | 2026-12-10 | bundle DV3hg51F |
| 0.9.5 | Phase 4.4 | #13 | `80cab41` | 2026-12-10 | bundle CCFkrHeh |
| 0.9.6 | Phase 4.5 | #14 | `5557bcc` | 2026-12-10 | real-touch 12/12 |
| 0.9.7 | Phase 4.6 | #15 | `80f86e0` | 2026-12-10 | bundle CHqmXol1 |
| 0.9.8 | Phase 4.8 | #16 | `8324675` | 2026-12-10 | bundle C2bxGLft |
| 0.9.9 | Phase 4.9 | #17 | `699ddcf` | 2026-12-11 | bundle Cfpf0_AO |
| 0.9.10 | Phase 4.10 | #18 | `d551d38` | 2026-12-11 | bundle BxbwkQGZ |
| 0.9.11 | Phase 4.11 | #19 | `808112b` | 2026-12-11 | bundle BIQ-TNKJ |
| 0.10.0 | Phase 5.1–5.3 | #20 | `fb8de1e` | 2026-12-11 | bundle UvvP5ROU |
| 0.10.1 | Phase 5 console | #21 | `3339af7` | 2026-12-11 | bundle DFKXT87l |
| 0.11.0 | Phase 6 (5 lỗi + audit) | #22 | `928dcfc` | 2026-12-12 | bundle Cqq1KWyh — live 6/6 |
| 0.11.1 | Phase 6.1 (trang chủ + backup gọn) | #24 | `969e2e3` | 2026-12-12 | live 6/6 — p74-live-24 |
| 0.12.0 | Phase 7 (realtime đa thiết bị) | #25 | `f592afb` | 2026-12-12 | unit 130 + E2E 132 (RT 7/7) — bundle D_481EV- |
| 0.13.0 | Phase 8 nhóm 1+2 (11 chức năng PRO) | #26 | `93c4469` | 2026-12-12 | unit 161 + E2E 139 (PRO-1 27/27) — bundle LSjdHQOm |
| 0.14.0 | Phase 8 nhóm 3 (8.12 + 8.13 — XONG 13/13) | #27 | `47076b4` | 2026-12-13 | unit 173 + E2E 143 (PRO-1 31/31, CI run 49044477888 ✓) — bundle DjNRj4pO; live: tab Báo cáo + natural hint |
| 0.14.1 | Fix mất Client ID (LOG #043 phản hồi ND) | #28 | `eb92881` | 2026-12-13 | unit 176 + E2E 146 (PRO-1 34/34, CI run 49047880885 ✓) — bundle DZgsA480 |
| 0.14.2 | Fix Google Tasks 403 (LOG #043b phản hồi ND) | #29 | `8c1ae45` | 2026-12-13 | unit 179 (CI run 49053210298 ✓) — bundle BAdyGyYv; Tasks API Enabled trên GCP project |
| 0.15.0 | Audit sâu tự động (LOG #044) | #30 | `47a76a3` | 2026-12-13 | unit 182 + E2E 154 (audit-deep 8/8 mới, CI run 49055615707 ✓) — bundle Ca50U-E0 |
| 1.0.0 | Phase 9A (Vạn niên + Category CRUD + In lịch) | #31 | `81c6910` | 2026-12-13 | unit 195 + E2E 169 (PRO-2 15/15 mới, CI run 49078329240 ✓) — bundle BIsmbGfh |
| 1.1.0 | Phase 10 #5 (Time Blocking + Focus Mode) | #32 | `86164d3` | 2026-12-13 | unit 208 + E2E 177 (PRO-3 8/8 mới, CI run 49085413212 ✓) — bundle B3gTS7aC |
| 1.1.1 | Fix 2 lỗi ND (Khối giờ ‹ › + lệch cột số tuần) | #33 | `165029f` | 2026-12-13 | unit 208 + E2E 180 (PRO-4 3/3 mới) |
| 1.1.2 | Fix nhân bản khi kéo (Google pull nối mapping + dedupe) | #34 | `f5404a4` | 2026-12-13 | unit 212 + E2E 183 (SYNC-14..17 mới) |
| 1.1.3 | Fix nhân bản vòng 2 (legacy match + wall-clock + dedupe mỗi lần mở) | #35 | `3e3dbf6` | 2026-12-13 | unit 215 + E2E 182 (SYNC-18..20, pw-pro5) |
| 1.2.0 | 10#6 Cụm A (tạo nhanh + resize mép + undo toast) | #36 | `80a335f` | 2026-12-13 | unit 227 + E2E 18 suite (pw-pro6 5/5) |
| 1.3.0 | 10#6 Cụm B (tìm kiếm toàn cục + Khối giờ TUẦN + Maps) | #37 | `ed43715` | 2026-12-13 | unit 227 + E2E 18 suite (pw-pro7 8/8) — bundle DzTFNyUR |
| 1.3.1 | Fix vuốt Khối giờ (tg-zone mất spread + pan-y) | #38 | `53c96c6` | 2026-12-13 | pw-pro8 5/5 (24a–d) |
| 1.4.0 | 10#6 Cụm C (đếm ngược lễ tiết + giờ làm việc) | #39 | `8aa4ffc` | 2026-12-13 | unit 236 (FEST/WU) + pw-pro9 5/5 |
| 1.5.0 | 10#6 Cụm D (Lịch rảnh + Data Doctor + Pomodoro) | #40 | `2635d06` | 2026-12-13 | unit 250 (FS/DD/PO) + pw-pro10 8/8 — bundle N5lfvemd |
| 1.6.0 | Phase A audit toàn trình (Nang_cap_Prompt) | #41 | `cec027f` | 2026-12-14 | unit 251 + 23/23 suite E2E — bundle DW4SlDyp |

## 9. Known Issues

| ID | Mô tả | Mức độ | Ảnh hưởng | Hướng xử lý | Trạng thái |
|---|---|---|---|---|---|
| KI-001 | 4 advisory npm moderate (glob/minimatch qua workbox-build → vite-plugin-pwa) | Low | Dev/build toolchain, KHÔNG vào bundle runtime | Chờ workbox-build vá; không downgrade (mất Vite 8) | OPEN |
| KI-002 | FAB tạo sự kiện chưa có (tránh nút giả) | Info | UI thiếu FAB so với prototype | ✅ Phase 3: Fab.tsx + EventEditor — EVT-LIVE-01/02 PASS | CLOSED |
| KI-003 | 2 warning ESLint react-refresh (context files export hook) | Info | Chỉ ảnh hưởng Fast Refresh dev | Chuẩn pattern, chấp nhận | OPEN |
| KI-004 | PWA install trên thiết bị thật chưa xác minh | Medium | Nghiệm thu Phase 1 | ND test trên Android/iPhone | OPEN |
| KI-005 | Tên Can Chi / tiết khí / tên lễ giữ tiếng Việt khi ở chế độ EN | Info | Người dùng EN thấy tên riêng VN | Chấp nhận (tên riêng truyền thống); đã dịch 24 tên lễ sang EN | OPEN |
| KI-006 | "Sửa từ lần hiện tại trở đi" (split series) chưa có | Low | §10.3 nêu "nếu phù hợp" | Hoãn; hiện có: sửa một lần / sửa toàn bộ chuỗi; vật hóa occurrence đã có từ Phase 4 | OPEN |
| KI-007 | Cử chỉ vuốt Tháng (co/giãn) chưa thoả mãn ND (tạm duyệt kèm điều chỉnh) | Medium | UX vuốt chưa mượt | ✅ 0.9.4 trang Lịch cao cố định — swipe mọi vị trí, hết vùng chết (LOG #022); chờ ND nghiệm thu lần cuối | OPEN |
| KI-008 | Chuỗi ÂM chưa lan thiết bị mới (pull occurrence với series lạ bị skip v1) | Low | Sync đa thiết bị cho chuỗi âm 1 chiều kém | Cần thiết bị gốc push series trước; đánh giá lại khi có sync thật | OPEN |
| KI-009 | RRULE google-raw (ngoài subset) mới hiển thị lần đầu; instances đầy đủ chưa mở | Low | Sự kiện định kỳ Google phức tạp thiếu lần lặp | Mở qua events.instances ở giai đoạn polish | OPEN |
| KI-010 | Google sync thật chưa test (chưa có Client ID) | Medium | Đặc tính thật (consent, quota, 410 thật) chưa xác minh | ✅ LIVE TEST 9/9 PASS trên token thật (LOG #014) — 2 bug RFC3339 phát hiện + fix (deploy #7/#8) | CLOSED |
| KI-011 | GIS popup bị đóng ép (script/user) → pendingRequest treo, nút kẹt "Đang đồng bộ…" đến hết timeout | Low | Edge case hiếm (popup chỉ tự đóng đúng sau Allow/error) | Thêm timeout/auto-reject cho pendingRequest trong `gis.ts` — polish Phase 5 | OPEN |
| KI-012 | Google Tasks không đồng bộ (ảnh 1 ND: "1 việc cần làm đang chờ xử lý" là Tasks — ngoài phạm vi Calendar events) | Info | Task Google không hiện trong app; task app không lên Google Tasks | Đặc tả §7 chỉ Calendar; cân nhắc Google Tasks API ở Phase 5+ nếu ND cần | OPEN |
| KI-013 | Chuỗi "Sinh nhật của Bố" (birthday từ Contacts trên Google) là sự kiện lịch liên hệ — xóa/sửa từ phía Google API hạn chế | Info | Birthday hiển thị đúng khi pull; ND sửa trong Contacts của Google | Không cần xử lý — ghi chú trung thực | OPEN |
| KI-015 | "Ngày hoàng đạo/hắc đạo" cấp NGÀY không triển khai — nguồn dị biệt (licham.vn cho bộ hoàng 8/4 mâu thuẫn chuẩn 6/6; mô hình 12 thần khởi theo tháng bác bỏ bằng ngày mẫu 22/02/2027) | Info | UI chỉ có giờ hoàng đạo + trực (đã đối chiếu 2 nguồn) | Nếu cần sau này: chốt nguồn chuẩn trước khi code — không suy đoán chuyên môn | OPEN |

## 10. Working Checkpoint

- **Phase hiện tại:** **v2.5.0 (deploy #72, LOG #067)** — **AUDIT SÂU XONG: 19 lỗi ẩn** (17 fix + 1 theo dõi + 1 bỏ qua): (A) cross-midnight hệ thống qua util chung timeSpan + rào chắn resolveInputRange; (B) RT sync — guard isLocalNewer + sigSet sau commit + push-first + sign-out stop listeners; (C) housekeeping retention (tombstone/jobs/notify/conflicts/backupHistory) + fire burst cap; **fuzzy search bỏ dấu VN** (foldVN + Levenshtein ≤2); unit 380/380 + regression 29/29 + pw-pro21 5/5 + pw-cloud 13/13 + pw-rt 7/7. **Chờ ND nghiệm thu live.**
- **Việc đã hoàn thành:** Phase 1–3.6 ACCEPTED; Phase 4 + LIVE TEST 9/9 (LOG #014); Phase 4.1–4.11; Phase 5.1–5.3 (LOG #037) + console + verify thật (LOG #038); Phase 6 (LOG #039) + 6.1 (LOG #040); Phase 7 realtime (LOG #041 duyệt, 0.12.0); **Phase 8 13/13 (LOG #042 duyệt, 0.14.0)**; fix phản hồi ND (LOG #043/#043b); audit sâu (LOG #044, 0.15.0); **Phase 9A (LOG #045, 1.0.0)**; **Phase 10 #5 (LOG #046, 1.1.0)** + fix ND (#047–#049, 1.1.1–1.1.3); **10#6 đủ 6/6 (LOG #050/#051, 1.2.0–1.3.0)**; **fix vuốt + 5 tính năng PRO (LOG #052–#054, 1.3.1–1.5.0)**; **Phase A audit (LOG #055, 1.6.0)**.
- **Việc đang thực hiện:** (không) — checkpoint deploy #44 xong, docs cập nhật; chuẩn bị Phase E Sổ hạn giấy tờ. pw-phase4-live (Google live) chờ ND đăng nhập popup để chạy lại.
- **Việc chưa thực hiện (kế hoạch v2 đã duyệt):** Phase B prototype 12 màn → ND duyệt → C UI Foundation (1.7.0) → D Notebook (1.8.0) → E Sổ hạn + bảo dưỡng (1.9.0) → F AI Smart Planner (2.0.0) → G Smart Capture (2.1.0) → H Life Timeline (2.2.0) → I Final QA (2.3.0); đặc tả roadmap mở (Family Hub/Habit/Push) trong Phase A docs; các KI cũ (KI-004 PWA install máy thật, KI-011 GIS timeout).
- **File quan trọng (10#6 C+#D):** `src/features/countdown/upcoming.ts` (đếm ngược lễ — occurrence trực tiếp lunar2Solar), `src/features/calendar/workHours.ts` (normalizeWorkRange + hhmm↔min), `src/features/calendar/TimeGrid.tsx` (shading ngoài giờ day+week; swipe qua tg-zone spread — LOG #052), `src/features/dashboard/DashboardPage.tsx` (card "Sắp đến" cd-*), `src/features/settings/SettingsPage.tsx` (card Giờ làm việc + DoctorSection), `src/features/freeslot/freeSlot.ts` (mergeIntervals + findFreeSlots), `src/features/tools/ToolsPage.tsx` (tab thứ 7 FreeSlotTab), `src/features/doctor/dataDoctor.ts` (scanDoctor 3 loại), `src/features/focus/pomodoro.ts` + `FocusPage.tsx` (seg + vòng phiên + auto event), `src/features/calendar/CalendarPage.tsx` (`&slot=` param mở editor), `src/db/{db,types}.ts` (settings workStartMin/workEndMin/dimOutsideWork/pomodoro*), `scripts/pw-pro8..pro10.cjs` (5+5+8). File 10#6 A+B: `src/features/calendar/timeGridUtils.ts` (TG-06..09), `src/features/search/SearchPage.tsx`, `src/features/events/EventDetailSheet.tsx` (Maps), `src/features/calendar/CalendarPage.tsx` (quickSlot + undoInfo + tgMode + tgWeekDays), `src/features/events/EventEditor.tsx` (`initialSlot`), `src/app/router.tsx` (+/search), `scripts/pw-pro6/pro7.cjs`. File 9A/10#5: `src/engines/astro/vanNien.ts`, `src/features/categories/categoryService.ts`, `src/features/realtime/rtSync.ts`, `src/db/db.ts` (seed `cat-*`), `src/features/settings/CategoriesSection.tsx`, `src/features/calendar/PrintPage.tsx`, `src/features/focus/FocusPage.tsx`, `scripts/pw-pro2..pro5.cjs`. File nền Phase 1–8: `src/features/google/{gis,tasksApi}.ts` (scope tasks + REST), `src/features/sync/tasksSync.ts` (2 chiều last-write-wins), `src/features/events/{eventService,EventDetailSheet,eventTemplates}.ts(x)`, `src/features/ics/{ics,csvImport}.ts`, `src/features/activity/activityLog.ts` (undo + nextStamp), `src/db/{db,types}.ts` (schema v3), `src/features/settings/SettingsPage.tsx`, `src/features/tasks/TasksPage.tsx`, `src/features/reports/timeReport.ts`, `src/features/natural/naturalInput.ts`, `vite.config.ts` (shortcuts), `scripts/pw-pro1.cjs` (34), `scripts/pw-audit-deep.cjs` (8), `src/components/ErrorBoundary.tsx`, `src/features/tools/{ToolsPage,convertUtils}.ts(x)`, `src/features/google/gis.ts` (hint + scope session), `src/features/sync/syncBridge.ts`, `src/engines/{lunar,recurrence}/*`, `src/features/google/{googleApi,mapping,rrule}.ts`, `src/features/sync/syncEngine.ts`, `src/features/calendar/*`, `src/app/{AppShell,viewpager,router}.ts(x)`, `src/features/cloud/{firebase,cloudAuth,cloudBackup}.ts`, `src/db/*`, `src/i18n/*`, `scripts/pw-*.cjs`, `chat_lich_viet.md`.
- **Lệnh:** `npm run dev` / `npm test` / `npm run lint` / `npm run build`; E2E chính: `npx vite preview --port 4173` + `node scripts/pw-pro1.cjs` (+ phase2/3/35/4/41/44/real-touch/audit36/audit39/pro2..pro10); cloud: `npx firebase-tools emulators:start --only auth,firestore --project demo-lich` (JDK 21 portable tại `C:\Users\NGUYEN~1\AppData\Local\Temp\codev\jre21\...\bin`) + `node scripts/pw-cloud.cjs`; RT: `node scripts/pw-rt.cjs`.
- **Lưu ý kỹ thuật:** (1) KHÔNG dùng `Get-Content`/`Set-Content` PowerShell cho file source (dùng edit/write tool) — package.json description từng bị mojibake, đã sửa bằng node; (2) KHÔNG đặt `width:100%` cho phần tử có margin ngang; (3) token chuẩn `--text-1/--surface/...`; (4) key i18n động qua helper + `check-i18n-keys.cjs`; (5) upsertMapping khóa `lunarOccurrenceKey`; (6) token Google chỉ memory + sessionStorage; (7) schema không nâng version khi thêm cột không index; (8) `toRfc3339` bắt buộc cho mọi dateTime gửi Google; (9) syncQueue key `seq`, mappings key `id`; (10) Google xóa → `cancelled`; (11) test live phải unregister SW + clear caches; (12) materialize job giữ state cũ khi id trùng (B-3a); (13) swipe kích trong touchmove + zone = thân trang (B-4); (14) queue có thể mất — sync khôi phục từ events.dirty (B-3); (15) version đọc `__APP_VERSION__` — không hardcode; (16) **MỌI Date từ DB/input phải qua guard (isValidDate/safeFormatDate) trước khi vào Intl/render — kèm ErrorBoundary 3 lớp chống văng trắng (Phase 6.1)**; (17) **GIS token request luôn kèm `hint` từ settings.googleAccountEmail; khởi động app KHÔNG gọi GIS khi chưa có hint**.
- **Lưu ý kỹ thuật bổ sung Phase 8:** (18) import hàng loạt dùng `createEventsBulk` (bulkPut 1 lần) — createEvent tuần tự O(n²) với file lớn (505 sự kiện ~60s → bulk <2s); (19) AppShell pager giữ cả 5 trang mounted — mọi section "danh sách mới nhất" phải reload qua onEventsChanged (không chỉ useEffect mount); (20) DB schema v2/v3 chỉ THÊM bảng mới — không đụng bảng cũ; (21) banner trùng lịch chỉ cảnh báo — KHÔNG chặn lưu (đặc tả §13.3); (22) undo ghi mutation MỚI (không reverse time) — restore giữ dirty:true để RT/sync đẩy máy khác; (23) ICS xuất occurrences bung (không RRULE) — Google/Zalo đọc được; (24) CSV ngày mơ hồ 05/06 → ưu tiên DD/MM (Việt), MM/DD chỉ khi >12; **(25) thứ tự tạo bản ghi trong cùng 1ms: Dexie orderBy(index) KHÔNG bảo toàn thứ tự chèn khi key trùng — dùng timestamp monotonic (seq 4 chữ số trước 'Z') khi test đếm thứ tự (CI nhanh hơn local — ACT-05 fail CI pass local)**; (26) báo cáo thời gian: allDay không có giờ thật — đếm riêng, không cộng phút; (27) natural parser chỉ gợi ý khi TẠO MỚI (editing=false) — tránh ghi đè form sửa; **(28) LOG #043: settings là 1 hàng DUY NHẤT trộn cấu hình đa thiết bị + dữ liệu thiết bị nhập (googleClientId/googleAccountEmail) — MỌI đường ghi settings ngoài updateSettings phải scheduleRtPush + scheduleCloudBackup; RT apply settings luôn merge (remote null KHÔNG xóa giá trị local); trạng thái UI phải kiểm tra đủ điều kiện thật (pill "Đã kết nối" phải kèm configured)**; **(29) LOG #043b: token GIS PHẢI scope-aware — token cache cấp trước khi thêm scope mới (tasks 0.13.0) sẽ 403 insufficientPermissions; lưu response.scope vào session và kiểm tra trước khi dùng; 403 từ Google API phải parse body phân biệt "API chưa bật" (bật Console) vs "thiếu quyền" (xin consent lại) — banner hướng dẫn đúng nguyên nhân**; **(30) LOG #045: (a) seed IDB dùng crypto.randomUUID() cho bảng sync đa thiết bị sẽ NHÂN ĐÔI khi 2 thiết bị seed riêng — dùng ID CỐ ĐỊNH + updatedAt seed + dedupe theo tên khi mở app; (b) AppShell pager giữ nhiều trang mounted — locator toàn trang (`page.locator('button', {hasText})`) bắt nhầm nút trang ẨN BÊN CẠNH (x ngoài viewport, isVisible()=true) → E2E phải thu hẹp selector vào container cụ thể (.sheet …); (c) Firestore emulator REST: GET list root/collection trả 404/{} DỪ khi data có thật (parent doc ảo) — phải dùng runQuery collectionGroup (from: [{collectionId, allDescendants: true}]) để kiểm; (d) jdFromDate nhận (day, month, year) KHÔNG nhận Date**.
- **BÀI HỌC (B-x):** B-1 silent phải silent thật; B-2 giữ state bản ghi trùng id; B-3 DB là nguồn sự thật; B-4 vùng cử chỉ = vùng nhìn thấy; B-5 giãn/co 1 trục; B-6 stub không thay thiết bị thật; B-7 giả thuyết phải kiểm chứng bằng dữ liệu ND; B-8 `touch-action:none` lấy cuộn của ND làm giá; B-9 CSS `1fr` = `minmax(auto,1fr)`; B-10 trang swipe không cuộn theo tài liệu + KHÔNG dùng PowerShell string-ops cho source; B-11 cử chỉ test bằng CDP touch thật; B-12 tab chuyển bằng pager native; B-13 Chrome pager 3 bẫy programmatic; **B-14 (Phase 6) lỗi render không bắt = văng trắng — ErrorBoundary bắt buộc ở từng trang; Intl.format/Date invalid phải chặn ở ranh giới dữ liệu, crash flaky của ND có thể không tái hiện 100% nhưng lớp lỗi phải diệt tận gốc; đổi UI (ẩn hàng config, Nâng cao) phải đồng bộ cập nhật script E2E cũ (pw-phase4/pw-cloud) ngay trong cùng commit**; **B-15 (Phase 6.1) auth.currentUser là null cho tới khi SDK khôi phục session — mọi lần đọc phải qua onAuthStateChanged; emulator phải connectAuthEmulator TRƯỚC setPersistence (sai thứ tự → token giả bị refresh lên production → tự đăng xuất); feature "tự động" sinh tài liệu (backup/mỗi mutation) phải thiết kế GHI ĐÈ/COALESCING ngay từ đầu — đếm bản ghi tăng theo mutation sẽ phình kho + UI của ND**; **B-16 (Phase 8) E2E với toast/overlay che pointer → reload trang trước bước kế; locator `.chip.active` đếm tổng (nth trên bộ lọc active sai logic); test số lượng lớn poll tới khi dừng tăng thay vì sleep cứng; import lớn phải bulk-write ngay từ đầu (O(n²) chỉ lộ khi file thật lớn)**; **B-17 (Phase 9A) dữ liệu chuyên môn (tử vi/phong thủy) KHÔNG suy đoán — đối chiếu chéo ≥2 nguồn độc lập, ngày mẫu phủ đủ miền dữ liệu; nguồn không nhất quán → ghi KI + bỏ mục, không nhét công thức uncertain vào app; test assert trên chuỗi chứa dấu tiếng Việt phải join('|') rồi includes từng mảnh (array.includes so EXACT, "Ất Sửu" ≠ "Sửu")**.
- **Quyết định đang chờ ND:** (1) Nghiệm thu 0.13.0 — 11 chức năng PRO (đặc biệt Google Tasks cần consent scope Tasks 1 lần bằng tài khoản Google của ND); (2) KI-012/KI-006 CLOSED xác nhận; (3) PWA install + shortcuts trên điện thoại thật (KI-004).

## 11. Lịch sử phiên bản

| Version | Ngày | Thay đổi |
|---|---|---|
| 0.1.0 | 2026-12-08 | Khởi tạo log dự án, Phase 0 |
| 0.2.0 | 2026-12-08 | ND phê duyệt kiến trúc (LOG #002); ADR-001…005 |
| 0.3.0 | 2026-12-08 | Bàn giao UI/UX spec + prototype + Phase 1 plan (LOG #003); ND duyệt (LOG #004) |
| 0.4.0 | 2026-12-08 | **Phase 1 hoàn thành:** PWA live tại github.io/lich-viet-pro; 14/14 unit + 10/10 live test PASS; deploy #1 ✓ |
| 0.5.0 | 2026-12-08 | **Phase 2 hoàn thành:** Lunar Engine UTC+7 (đối chiếu astronomia ±2,67 phút) + 4 views + bộ test độc lập D-14; 30/30 unit + 7/7 live PASS (LOG #006) |
| 0.6.0 | 2026-12-08 | **Phase 2 ACCEPTED (LOG #007) + Phase 3 hoàn thành:** Event & Reminder (recurrence solar+lunar, exceptions, Reminder Engine, FAB, Tasks, Agenda); 60/60 unit + 15/15 live PASS; deploy #3 (LOG #008) |
| 0.7.0 | 2026-12-08 | **Phase 3.5 hoàn thành:** 7 yêu cầu UI của ND (5 cỡ chữ, editor mới + picker, 8 preset lặp + monthly-nth, panel ngày, vuốt Tháng↔Tuần + chip sự kiện, Tools: tìm kiếm/đến ngày/tính ngày/đổi âm–dương); 63/63 unit + 23/23 live PASS; deploy #4 (LOG #009) |
| 0.8.0 | 2026-12-08 | **Phase 3.6 hoàn thành:** sửa 5 lỗi ND (week swipe, co/giãn tháng 3 trạng thái đúng hình 6/7, dark mode token alias, lặp tùy chỉnh dạng mã, Tools chữ lớn) + tự audit 5 lỗi ẩn (week-row tràn 32px, useSwipe useRef, màu hard-code); 63/63 unit + 30/30 live PASS; deploy #5 (LOG #010) |
| 0.9.0 | 2026-12-08 | **Phase 4 hoàn thành:** Google Calendar two-way sync (GIS token model, REST API v3, full+incremental + 410→full, vật hóa occurrence âm lịch + metadata §9.6, hàng đợi idempotent, xung đột 3 lựa chọn, UI Cài đặt Google, badge sự kiện, auto-sync online); 83/83 unit + 9/9 E2E stub + regression 23/23 PASS; sync thật BLOCKED chờ ND tạo Client ID (LOG #012/#013) |
| 0.9.1 | 2026-12-09 | **Sync thật ĐÃ XÁC MINH — 9/9 PASS (LOG #014):** cấu hình Google hoàn tất theo ủy quyền ND (origins + test user qua Cloud Console CDP); fix 2 bug RFC3339 chỉ live test mới bắt được (thiếu offset → deploy #7, thiếu giây → deploy #8, `toRfc3339` + SYNC-11); 84/84 unit + regression 32/32 E2E PASS; KI-010 CLOSED; thêm KI-011 |
| 0.9.2 | 2026-12-09 | **Phase 4.1 — xử lý 4 phản hồi ND chạy thử thật (LOG #015/#016):** swipe mọi vùng thân trang (useSwipe touchmove + lock-axis + zone `.cal-body`); auto-sync sau mutation + khôi phục op từ events.dirty + manual retry failed (SYNC-12/13); reminder hết bắn lại mỗi lần mở app (materialize giữ state — EVT-SVC-11); ReloadPrompt cooldown 24h; giãn tháng thuần dọc; 87/87 unit + 12/12 E2E mới + regression 39/39; deploy #9; 6 bài học B-1…B-6 |
| 0.9.3 | 2026-12-09 | **Phase 4.2 — P-1…P-4 đã duyệt (LOG #017–#020):** silent re-auth khi cold start + retry 401 (pull Google tự động sau mọi lần mở app); PWA **autoUpdate + skipWaiting** (bản mới tự áp dụng, không phụ thuộc ND bấm — chấm dứt kẹt bundle cũ); swipe dọc gate theo scroll (đỉnh=giãn, đáy=co, giữa=cuộn — fix "kẹt cuộn" máy thật); materialize giữ fireAt job snoozed (EVT-SVC-12); 88/88 unit + 16/16 E2E + regression 39/39; deploy #11; bài học B-7/B-8 |
| 0.9.4 | 2026-12-10 | **Phase 4.3 — 2 lỗi còn lại trên 0.9.3 (LOG #021/#022):** `repeat(7, minmax(0, 1fr))` + `min-width: 0` — chip sự kiện tên dài không còn phá vỡ đều cột (bug lộ qua ảnh ND; P41-12 regression 7 cột đều); **trang Lịch cao cố định** (`.cal-page` 100dvh−nav, panel/view tự cuộn trong) → bỏ gate top/bottom — swipe co/giãn/đổi kỳ ăn MỌI vị trí (hết "vùng chết" dải dưới cùng); YearView bỏ useSwipe riêng (hết double-fire nhảy 2 năm); week-num-head bỏ nhãn "T"; 88/88 unit + 18/18 E2E + regression 39/39; deploy #12; bài học B-9/B-10 |
| 0.9.5 | 2026-12-10 | **Phase 4.4 — duyệt P-A…P-D (LOG #023–#026):** vuốt ngang **chuyển tab** trên Home/Việc/Agenda/Cài đặt (`useTabSwipe` + gate input/sheet; Lịch giữ riêng: ngang=đổi kỳ theo duyệt); **bỏ** vuốt xuống Tuần→Tháng; panel sự kiện **trần 42%** + tự cuộn + đệm FAB (không che lịch); header Lịch **2 hàng** (‹kỳ› + Hôm nay + 🔍 / seg) bỏ .cal-nav + caption — giải phóng ~70–100px; 92/92 unit (TABSWIPE-01..04) + 10/10 pw-phase44 + 18/18 pw-phase41 + regression 39/39; deploy #13 |
| 0.9.6 | 2026-12-10 | **Phase 4.5 — tìm ra root cause thật của "vùng chết vuốt" (LOG #027/#028):** kiểm tra bằng CDP `Input.dispatchTouchEvent` (pipeline cử chỉ thật — lần đầu tiên, script `pw-real-touch.cjs`) tái hiện được lỗi ND: vuốt khởi đầu "cong" xuống 10–20px (kiểu ngón thật) bị **lock trục sớm (LOCK_PX 14px)** chốt nhầm trục dọc → cử chỉ chết. Fix: bỏ lock sớm — `detectSwipe()` chỉ bắn khi trục vượt ngưỡng hành động VÀ trội trục kia; 96/96 unit (SWIPE-01..04) + real-touch 11/12 + E2E 67/67; deploy #14; bài học B-11 |
| 0.9.7 | 2026-12-10 | **Phase 4.6 — đẩy bản mới tới máy ND + phủ hết vùng chết (LOG #029/#030):** (1) **force-check SW update** — `registration.update()` khi mở app/visibilitychange/focus/online (Chrome chỉ tự check khi cold start — PWA trong RAM kẹt bundle cũ vô thời hạn, ND chưa từng nhận 0.9.4–0.9.6); (2) `.app-shell` flex đủ viewport — vùng trống trên nav không còn rơi vào #root không-handler; (3) **TouchDiagnostic** trong Cài đặt: khung ghi touch events + cử chỉ + nút check-update để ND tự đo máy thật; unit 96/96 + E2E 81/81 (pw-phase44 14/14) + real-touch 12/12; deploy #15 |
| 0.9.8 | 2026-12-10 | **Phase 4.8 — ViewPager NATIVE, giải pháp tận gốc (LOG #031/#032):** ảnh ND chứng minh 0.9.7 tới máy nhưng JS swipe vẫn thua scroll-claim của Chrome Android trên bề mặt cuộn được (TouchDiagnostic chỉ nhận đủ sự kiện khi touch-action:none). Thay tab-swipe JS bằng **pager scroll-snap native** (Chrome tự phân tuyến ngang/dọc ở compositor): vuốt ngang giữa màn hình MỌI tab = đổi tab; Lịch giữ đổi kỳ riêng qua `touch-action: pan-y`; 5 trang mounted song song (giữ state khi chuyển tab); FAB sticky (fixed nằm ngoài cây scroll — vuốt trên FAB chết); `.vp-scroll` overflow-x:hidden + min-height 100%+3rem (tránh Chrome chọn nhầm scroller); syncAll → notifyEventsChanged (trang ẩn nạp lại); unit 96/96 (VP) + E2E 76/76 (pw-phase44 14/14 CDP thật + real-touch 12/12); deploy #16; bài học B-12 |
| 0.9.9 | 2026-12-11 | **Phase 4.9 — fix fling "đóng băng" + watchdog + nhật ký cử chỉ toàn cục (LOG #033/#034):** ND xác nhận 4/5 tab OK, Cài đặt chỉ nhận trong khung chẩn đoán. Điều tra CDP trap phát hiện bộ ba bug Chrome: scrollTo không hủy fling cũ (W1 — chờ yên tĩnh rồi mới teleport); fling đóng băng vô hình chỉ display:none mới diệt được (W2); **release không fling → Chrome bỏ lửng pager giữa đường, mandatory snap không tự kéo (W3 — WATCHDOG 300ms snap về điểm gần nhất, tôn trọng ý đồ vuốt)**; positioner stale yank ngược route (W4 — so tuổi route vs pager); touchstart giữa verify (W5 — dời sang sau cử chỉ). TouchDiagnostic thêm **nhật ký cử chỉ toàn app** (▶/•/■/⚠HỦY + element trúng + pager trước→sau) — công cụ chẩn đoán máy thật; unit 96/96 + E2E 78/78 (pw-phase44 16/16 ×4 lần); deploy #17 |
| 0.9.11 | 2026-12-11 | **Phase 4.11 — dọn dẹp + mở rộng vùng lịch (LOG #036):** (U1) **bỏ TouchDiagnostic** — khung chẩn đoán đã hoàn thành sứ mệnh (phát hiện B-11/B-12), xóa component 182 dòng + CSS + i18n + 4 check E2E (pw-phase44 16→11); (U2) **hết khoảng chết trang Lịch tháng** (hình 2 ND): fab-wrap `height:0` + FAB `top:-3.5rem` (bỏ dải 56px giữa panel và nav), lưới tháng dãn hàng (`flex:1` + hàng `flex:1 1 auto` — ô 50→71px, lưới kín 115→575), strip → panel chiếm toàn phần còn lại (`:has(.mode-strip)` + bỏ trần 42% — hết ~370px trống); đo verify 3 mode; unit 96/96 + E2E 73/73; deploy #19 |
| 0.10.0 | 2026-12-11 | **Phase 5.1–5.3 — sao lưu đám mây Firebase (LOG #037):** ND yêu cầu "dữ liệu không mất khi hỏng đt", duyệt phương án C (B trước → A sau, dùng lại GCP project). Đã làm: auth Google popup (KHÔNG anonymous — uid ẩn danh chết theo máy); backup JSON v1 + SHA-256 → **chunk 600KB surrogate-safe** → Firestore `users/{uid}/backups` (chọn Firestore thay Storage mới tạo cần Blaze/thẻ — cam kết miễn phí giữ nguyên); **auto backup** sau mỗi mutation (debounce 30s) + **dedupe theo checksum nội dung** (bug exportedAt tự phát hiện trong review); prune >10 bản; restore có confirm + backup cục bộ 'pre-cloud-restore' trước khi ghi đè; UI card "Sao lưu đám mây" trong Cài đặt (config dán từ console, đăng nhập, danh sách, khôi phục); E2E `pw-cloud.cjs` với **Firebase Emulator Suite** — **9/9** gồm kịch bản MÁY MỚI (xóa IDB → đăng nhập → backup còn → khôi phục → dữ liệu quay lại); unit 111/111 (thêm 15 CLD) + E2E 82/82; deploy #20 |
| 0.10.1 | 2026-12-11 | **Phase 5 — cấu hình console + verify THẬT (LOG #038):** ND duyệt PA1 — Agent vận hành Firebase console qua CDP (Chrome profile như LOG #014): import GCP project "Lich Viet Pro" → **lich-viet-pro-517123** (Spark $0); Web app "Lich Viet Pro Web" + **config bake vào app** (thông tin công khai — bảo mật do rules; điện thoại ND không cần dán config); Auth Google **Enabled** + authorized domain `huyhoanghp.github.io`; Firestore **(default) production — asia-southeast1 (Singapore)**; rules `users/{uid}/...` per-user publish (bug tự phát hiện: typing không vào editor CodeMirror → backup thật lỗi "Missing or insufficient permissions" → fix click đúng span + insertText). **Verify thật qua CDP với tài khoản ND:** đăng nhập huyhoanghp@gmail.com → backup "Đã sao lưu lên đám mây" → **XÓA SẠCH IndexedDB (máy hỏng)** → đăng nhập lại → backup còn → khôi phục → sự kiện quay lại ✓; dọn dữ liệu test; unit 111/111 + phase44 11/11; deploy #21 |
| 0.11.0 | 2026-12-12 | **Phase 6 — sửa 5 lỗi ND + audit toàn trình (LOG #039):** (6.1) **ErrorBoundary 3 lớp** (router/pager page/Outlet) — hết văng màn trắng, fallback "Dữ liệu vẫn an toàn + Tải lại"; Tools phòng vệ Date (clampInt/safeFormatDate — Convert l2s năm 9999/rỗng OK) + guard cùng lớp ở Agenda/Dashboard/DetailSheet/2 section Cài đặt; (6.2) **Cài đặt gọn**: xóa card "Cấu hình Firebase" (config bake sẵn), Client ID vào "Nâng cao" thu gọn, hết label dính chữ, nút cục bộ đổi thành "Sao lưu ra file" (audit bắt trùng nhãn); (6.3) **Google hết hỏi lại mỗi lần mở**: GIS `hint` theo email đã kết nối (settings.googleAccountEmail) + khi mở app chỉ dùng token cache, không hint thì không gọi GIS; (6.4) **ngày âm khởi tạo đúng ngày đã chọn** (solar→lunar tại chỗ + re-sync khi chuyển kind); (6.5) **lặp lịch âm đa dạng**: "Mỗi N tháng âm" (intervalMonths + mốc pha, EVT-LUN-08..11) + chips Mùng 1/Rằm/Ngày 30 + preview "Lần tới: {ngày dương}"; (6.6) **audit toàn trình** pw-audit39 12/12 (4 view, EN, dark, CRUD, export, 0 pageerror) + sửa description package.json mojibake; unit 121/121 + E2E 115 PASS; deploy #22 — live 6/6 |
| 0.11.1 | 2026-12-12 | **Phase 6.1 — dọn trang chủ + backup đám mây gọn (LOG #040):** (6.1.1) **Trang chủ hết chữ thừa** — bỏ badge "Chỉ lưu trên máy" + note local-first lỗi thời; note ngắn 1 dòng chuyển vào Cài đặt → "Dữ liệu"; dọn 4 key i18n chết; (6.1.2) **Backup đám mây "1 tự động + 5 lưu tay"**: auto GHI ĐÈ doc `backups/auto` id cố định (số bản không tăng khi thêm/sửa sự kiện — điều tra gốc rễ: mỗi mutation >30s là đẻ 1 bản mới + prune 10 không đủ), checksum trùng → bỏ qua, manual = snapshot riêng prune ≤5, nhãn "Tự động"/"Lưu tay" trong danh sách; (6.1.3) **Fix "Chưa đăng nhập" ảo sau reload** — getCloudAccount đợi onAuthStateChanged (Auth khôi phục session xong mới trả user); E2E cloud 12/12 (auto ghi đè đúng 1, prune 5, máy mới, khôi phục) — xác minh REST đọc Firestore emulator: doc auto duy nhất create≠update; unit 124/124 + E2E 125 PASS; deploy #24 |
| 0.12.0 | 2026-12-12 | **Phase 7 — đa thiết bị REALTIME (LOG #041 ND duyệt, ADR-008):** `rtSync.ts` — Firestore per-record `users/{uid}/rt_{table}` (path lẻ segment — `rt/{table}` 4 segment INVALID phát hiện qua E2E), doc `{p,u,d}`, last-write-wins theo updatedAt; push debounce 2s sau mọi mutation (notifyEventsChanged + updateSettings) + nút "Đồng bộ ngay" gọi pushNow trực tiếp; apply onSnapshot chỉ nhận doc mới hơn cache — **chống vòng lặp** (1 sự kiện = 1 doc dù 2 thiết bị nhận-push, RT-E2E-07); tombstone xóa cứng task (`rtRecordDeleted`); EventException.updatedAt; UI "Đồng bộ đa thiết bị" + pill trạng thái + nút ↻; scope: events/series/exceptions/tasks/settings (lunarRules bảng trống — rule âm trong series.rule; categories chỉ seed); unit 130/130 + E2E 132 PASS (RT 7/7: A tạo→B nhận 1.6s, sửa/xóa/task/settings/anti-loop); deploy #25 |
| 0.13.0 | 2026-12-12 | **Phase 8 nhóm 1+2 — 11/13 chức năng PRO (LOG #042 ND duyệt):** (8.6) Nhân bản sự kiện giữ giờ/reminders; (8.7) banner "Trùng lịch với…" trong editor — debounce 250ms, chỉ cảnh báo không chặn lưu; (8.8) Task→Event nút 📅 (09:00–10:00 + task done); (8.1) **Google Tasks 2 chiều** — REST v1 + mapper thuần, PULL theo googleTaskId last-write-wins, PUSH insert/patch, scope GIS thêm tasks, nút "⟳ Google" (KI-012 CLOSED); (8.2) **Split series** — exception(modified) + standalone, nút "✂ Tách lần này" (KI-006 CLOSED); (8.4) PWA shortcuts ×3 + `?new=1` mở editor; (8.5) tìm kiếm nâng cao: khoảng thời gian + chips danh mục; (8.3) **ICS xuất/nhập** RFC 5545 (occurrences bung, escape/fold/unfold/VALUE=DATE/TZID) + createEventsBulk bulkPut (O(n²)→<2s với 505 events); (8.9) **Mẫu sự kiện** DB v2 eventTemplates — lưu từ detail, áp từ editor chips, xóa ✕; (8.10) **Hoạt động & hoàn tác** DB v3 activityLog (cap 50) — 4 loại undo (restore_records/soft_delete/delete_exception) + card Cài đặt nút ↩, reload qua onEventsChanged (pager giữ 5 trang mounted); (8.11) **Import CSV** — Google Calendar + mẫu Việt, delimiter ,/;, DD/MM ưu tiên, AM/PM, lỗi từng dòng; unit 161/161 + E2E 139 PASS (PRO-1 27/27); deploy #26 — live bundle LSjdHQOm |
| 0.14.0 | 2026-12-13 | **Phase 8 nhóm 3 — XONG 13/13:** (8.12) **Báo cáo thời gian theo nhóm** — `computeTimeReport` thuần (giao khoảng, %, allDay đếm riêng, "Chưa phân loại"/"(đã xóa)") + tab "Báo cáo" trong Tools (Tuần/Tháng này-trước, thanh % màu category) RPT-01..05 + PRO-E2E-12; (8.13) **Câu tự nhiên offline** (không AI API §13.4) — `parseNaturalEvent` regex tiếng Việt (hôm nay/mai/mốt/tuần sau/thứ X/3/5 DD/MM/9h/9h30/14:30/3 giờ chiều/9h-11h) → pill "✨ Phát hiện thời gian" điền form khi tạo mới NAT-01..07 + PRO-E2E-13; fix CI flake ACT-05 — timestamp monotonic `nextStamp()` (Dexie orderBy không bảo toàn thứ tự chèn khi trùng ms); EVT35-LIVE-06 4→5 tab; unit 173/173 + E2E 143 PASS (PRO-1 31/31); deploy #27 — live bundle DjNRj4pO |
| 0.14.1 | 2026-12-13 | **LOG #043 — fix "Tab Việc báo thiếu Client ID dù Cài đặt Đã kết nối":** root cause 3 lớp — `saveClientId` không push RT/cloud → Client ID kẹt thiết bị nhập; thiết bị khác push settings full-row `googleClientId:null` → RT apply put mù xóa Client ID; pill Cài đặt chỉ dựa calendarSources (device-local) nên dối trạng thái. Fix: `mergeSettingsOnApply` (RT apply merge — remote null giữ local, RT-04a/b/c); `saveClientId` → scheduleRtPush + scheduleCloudBackup; pill "Thiếu Client ID" + cảnh báo dán lại khi mất; banner Việc hướng dẫn rõ. ND dán lại Client ID 1 lần trên thiết bị bị mất. Unit 176/176 + E2E 146 PASS (PRO-1 34/34 + PRO-E2E-14a/b/c); deploy #28 — bundle DZgsA480 |
| 0.14.2 | 2026-12-13 | **LOG #043b — fix "Google Tasks HTTP 403":** (1) **Google Tasks API chưa bật** trên project 597092662200 (lich-viet-pro-517123) — Agent bật qua Cloud Console CDP (profile gchrome-profile), xác minh "Status: Enabled"; (2) token cache không scope-aware — `obtainToken` trả cache cũ thiếu scope `auth/tasks` → 403 insufficientPermissions. Fix app: GIS lưu `response.scope` vào session (`getCachedTokenScopes`); obtainToken bỏ cache thiếu scope tasks; `tasks_insufficient_scope` → xin token lại với consent + retry; `classifyTasksError` parse body 403/404 (api_disabled / insufficient_scope / other — TASK-API-06a/b/c); banner: API chưa bật → hướng dẫn Console, thiếu quyền → bấm lại để consent. Unit 179/179; deploy #29 — bundle BAdyGyYv |
| 0.15.0 | 2026-12-13 | **LOG #044 — audit sâu tự động:** code review pattern nguy cơ + E2E biên mới `pw-audit-deep.cjs` 8/8 (chuỗi độc natural input, dữ liệu biên báo cáo, offline roundtrip, import ICS/CSV rác, 8 lần tạo nhanh, jump 9999). Lỗi ẩn duy nhất: **A-1 `googleApi.call` JSON.parse không guard** — Google trả 200 body HTML (proxy) → SyntaxError văng luồng sync; fix gói GoogleApiError (AUD-01..03). Unit 182/182 + E2E 154 PASS; deploy #30 — bundle Ca50U-E0 |
| 1.0.0 | 2026-12-13 | **LOG #045 — Phase 9A (ND duyệt "Duyệt 9A, 10(#5)"):** (9A-1) **Vạn niên** — engine `src/engines/astro/vanNien.ts`: giờ hoàng đạo theo chi ngày (6 cặp xung — đối chiếu chéo licham.vn 12 ngày 13–28/12/2026 + Wikipedia lục bát Phan Kế Bính), 12 Trực ((chi ngày − chi tháng âm) mod 12 — verify 10 ngày), can chi giờ (ngũ thử đạo), ý nghĩa trực nên/không nên; tab "Vạn niên" thứ 6 trong Tools (âm lịch, can chi, tiết khí, trực, lưới 12 giờ ô vàng = hoàng đạo); **trung thực KI-015: KHÔNG làm ngày hoàng đạo cấp NGÀY (nguồn dị biệt 8/4 — không suy đoán)**; (9A-2) **Category CRUD** — categoryService (thêm/sửa/xóa + chặn trùng tên + xóa → events/tasks null + tombstone), RT mở rộng bảng categories (2 thiết bị sync, PRO-E2E-16b), seed id cố định cat-* + dedupe theo tên khi mở app (thiết bị cũ UUID không nhân đôi), UI Cài đặt "Danh mục sự kiện"; (9A-3) **In lịch A4** — PrintPage #/print?ym= (lưới 7×6 + âm + lễ + sự kiện, @media print), nút "In lịch tháng này"; (9A-4) nhắc "Trước 1 tuần" (10080′) + Rằm nổi bật màu cam; fix 2 test cũ B-14 (6 tab, locator .sheet); unit 195/195 + E2E 169 PASS (pw-pro2 15/15 mới); deploy #31 — bundle BIsmbGfh |
| 1.1.0 | 2026-12-13 | **LOG #046 — Phase 10 #5 (ND duyệt):** (10.5a) **Khối giờ (Time Blocking)** — view thứ 5 Lịch: trục 0–24h 56px/h, block sự kiện có giờ kéo DỌC đổi giờ giữ thời lượng (Pointer Events + setPointerCapture + touch-action:none, ngưỡng 6px phân biệt kéo/click, snap 15′, clamp 0..1440, chạm đáy → end ngày kế T00:00); ghi qua updateEvent → dirty + RT/cloud/sync; **series hiển thị cố định** (kéo tác động toàn chuỗi — trung thực); utils thuần TG-01..05; (10.5b) **Focus Mode** — #/focus fullscreen: đang diễn ra + đếm ngược 1s + kế tiếp 48h, Wake Lock "Giữ màn hình sáng" (iOS không hỗ trợ → ẩn nút), Dashboard nút 🎯; E2E pw-pro3 8/8 (block dưới đáy viewport bị NAV ĐÈ — bài học elementsFromPoint); unit 208/208 + E2E 177 PASS; deploy #32 — bundle B3gTS7aC |
| 1.1.1 | 2026-12-13 | **LOG #047 — fix 2 lỗi ND:** (1) **Khối giờ luôn hôm nay** — NNG: prev/next chỉ setAnchor trong khi TimeGrid/DayView render theo selected (bug view Ngày có sẵn từ Phase 3.5) → step ngày đồng bộ cả 2 state (PRO-E2E-20a/b); (2) **Lệch cột Thứ khi bật số tuần** — NNG: `.cal-row:has(.week-num)` không match ô `week-num-head` của hàng đầu → head 7 cột chứa 8 ô, nhãn Thứ trượt 1 cột → fix :has(.week-num-head) (PRO-E2E-20c dx=0px); ổn định pw-pro2 16b (nhấn Đồng bộ ngay). Unit 208 + E2E 180 PASS; deploy #33 |
| 1.1.2 | 2026-12-13 | **LOG #048 — fix nhân bản khi kéo khối:** NNG — mappings device-local, RT không sync; máy A kéo → INSERT Google event (không mapping) → máy B pull → createLocalFromGoogle TẠO BẢN SAO → RT lan ngược (ảnh Agenda: Read ×3, PI ×3 trùng giờ, LG ×3). Fix: (1) push gắn extendedProperties {appId, appLocalId}; (2) pull branch !mapping → nối mapping theo appLocalId thay vì tạo mới; (3) dedupeGoogleCopies dọn 1 lần khi mở app (xóa mềm bản google-copy khi nhóm có bản local). Unit 212 (+4 SYNC-14..17) + E2E 183 PASS; deploy #34 |
| 1.1.3 | 2026-12-13 | **LOG #049 — fix nhân bản vòng 2:** (1) G-event LEGACY (trước 1.1.2, không appLocalId) pull máy thiếu mapping vẫn tạo bản sao → `findLocalDuplicateOf` match title+start+end nối mapping; (2) `sameMoment` so getTime sai múi giờ (CI UTC bắt được — lệch 7h → không match → tạo bản sao — lỗi thật trên máy ND) → so WALL-CLOCK; (3) dedupe cờ 1-lần bị set khi DB trống → chạy MỖI lần mở app. SYNC-18/19/20 + pw-pro5 2/2; unit 215 + E2E 182 PASS; deploy #35 |
| 1.2.0 | 2026-12-13 | **LOG #050 — 10#6 Cụm A (ND "Duyệt" 6 tính năng):** (1) **chạm ô trống tạo nhanh** — tap 60′ snap 15′ mở editor; chuột kéo chọn khung (preview + preventDefault chặn auto-scroll); (2) **kéo mép block đổi thời lượng** — handle trên/dưới giữ mép kia, min 30′; (3) **undo toast 6s** — Hoàn tác ghi lại giờ cũ qua updateEvent (dirty cho RT/cloud). Utils TG-06..09; E2E pw-pro6 5/5 (22a–e); unit 227 + E2E 18 suite; deploy #36 |
| 1.3.0 | 2026-12-13 | **LOG #051 — 10#6 Cụm B:** (4) **tìm kiếm toàn cục** — `#/search` + 🔍 Dashboard, quét events+tasks, bấm kết quả → Lịch ngày đó; (5) **Khối giờ TUẦN** — seg Ngày|Tuần, TimeGrid 7 cột `.tg-col` + đầu cột, chạm cột tạo đúng ngày, ‹ › bước ±7; handler thuần qua `data-day` (react-compiler cấm closure render truy cập ref); (6) **Mở Google Maps** — chip trong chi tiết sự kiện. E2E pw-pro7 8/8 (23a–g); unit 227 + E2E 18 suite; deploy #37 |
| 1.3.1 | 2026-12-13 | **LOG #052 — fix Khối giờ không vuốt được (ND báo lần 6):** (1) `{...swipe}` BỊ MẤT trên tg-zone từ LOG #050 (chứng minh qua `__reactProps$` rỗng) — vuốt chưa từng gắn vào view Khối giờ; (2) `.tg-col` touch-action:none chặn cuộn dọc lưới tuần → pan-y. pw-pro8 5/5; deploy #38 |
| 1.4.0 | 2026-12-13 | **LOG #053 — 10#6 Cụm C:** (P2) **đếm ngược lễ tiết** — upcomingFestivals tính occurrence trực tiếp từ bảng lễ đã đối chiếu, card "Sắp đến" top 3 Dashboard (âm 🌙/dương 🎉, Còn N ngày), chạm → lịch; (P4) **giờ làm việc** — settings 08:00–17:00 + TimeGrid tô sọc mờ ngoài giờ (day + tuần), normalizeWorkRange. FEST/WU 9 tests + pw-pro9 5/5; unit 236; deploy #39 |
| 1.5.0 | 2026-12-13 | **LOG #054 — 10#6 Cụm D:** (P1) **Lịch rảnh** — tab Tools thứ 7: findFreeSlots thuần (mergeIntervals), khung rảnh trong giờ làm, "Dùng" → editor qua `&slot=` param; (P3) **Data Doctor** — quét bản sao trùng (giữ bản cũ, dọn qua deleteEvent có undo) + exception mồ côi + dirty kẹt >7 ngày; (P5) **Pomodoro** — Focus Mode vòng 25′/5′ tùy chỉnh, đếm phiên appMetadata, auto tạo sự kiện "🍅 Tập trung" (settings). FS/DD/PO 14 tests + pw-pro10 8/8; unit 250; E2E cũ 6→7 tab; deploy #40 |
| 1.6.0 | 2026-12-14 | **LOG #055 — Phase A audit toàn trình (Nang_cap_Prompt.md duyệt):** baseline unit + 23 suite E2E — bắt **lỗi thật naturalInput.ts** (helper `new Date()` riêng, bỏ qua mốc `today` truyền vào → "mai/tuần sau" sai khi truy vấn lệch ngày) + test NAT hardcode ngày; fix + NAT-08 regression; E2E pro6/pro7/pro8 hardcode 13-12/07-12 → tính động (bài học B-5 lặp); firebase.json dev config commit. Unit 251 + E2E 23 suite PASS; deploy #41 |
| 1.7.0 | 2026-12-15 | **LOG #056 — Phase C UI Foundation (prototype Phase B ND duyệt):** Dashboard Command Center 8 khối (dashboardLogic thuần + DCC-01..06, dashboardHidden bật/tắt qua card "Trang chủ"); FAB menu 4 loại (fab-main/event/task/note/doc); EventEditor progressive disclosure (adv-toggle — tạo mới thu gọn, sửa mở); Settings 2 tab Cơ bản/Nâng cao; routes /sync (SyncCenterPage) + /notebook + /docs coming soon trung thực; i18n vi/en + CSS token thật. **2 lỗi thật fix:** ghost-click backdrop đóng sheet ngay sau khi mở từ tap (guard 350ms) + khối Dashboard đóng băng do pager mount 1 lần (reload theo pathname); toast Cài đặt tự ẩn 4s; .fab-menu pointer-events:auto. E2E pw-pro11 17/17 mới + patch 22 suite (fab-event/adv-toggle/set-adv/3 file-input/set-basic sau openDevice); unit 257/257 + 23 suite tự động PASS; deploy #42 — live v1.7.0 |
| 1.8.0 | 2026-12-15 | **LOG #057 — Phase D Notebook (ND duyệt):** Dexie **v4** thêm `notebooks`/`notes` (schema data 1→2 — backup mới chặn restore về app cũ, bảng mới tự vào backup/cloud); sổ mặc định "Ghi chú" id cố định seed lazily; **NotebookPage** (#/notebook thật thay coming soon — chips lọc Ghim/Yêu thích/Lưu trữ/Thùng rác + chips sổ CRUD + search trong trang + FAB tạo ngay note-rỗng-trước); **NoteEditor** overlay (toolbar markdown-lite H/B/I/list/checklist/link, **autosave 800ms + "Đang lưu…/Đã lưu"**, flush pagehide/visibilitychange/unmount, **draft recovery banner** khi app chết, preview checklist click-toggle sửa source, tags, chọn sổ); **notesRender thuần** (chặn javascript: link); RT mở rộng notebooks/notes (tombstone) — cloud backup/restore tự phủ; SearchPage thêm "Ghi chú ({n})". **Lỗi thật fix:** EventEditor cho tạo event end<start (16:30–10:00 — lộ khi suite chạy buổi chiều, PASS lúc rạng sáng — B-5 lặp #4) → editorTime.ts giữ thời lượng; hash-only goto same-document; .fab top:-3.5rem ghi đè fixed bottom; pw-phase4/audit39 SÓT patch set-adv từ Phase C (navTo). Unit **276/276** (NDB 15 + EDT 4) + pw-pro12 13/13 + regression 22 suite + rt 7/7 + cloud 12/12; deploy #44 — live v1.8.0 |
| 1.9.0 | 2026-12-15 | **LOG #058 — Phase E Sổ hạn giấy tờ (ND duyệt):** Dexie **v5** thêm `docProfiles`/`docRenewals`/`docMaintenances` (schema data 2→3 — backup mới chặn restore về app cũ); **hồ sơ là nguồn gốc** — Calendar/Tasks tham chiếu qua eventLink/taskLink chống trùng (§7.9); **DocsPage** (#/docs thật thay coming soon — chips nhóm cá nhân/phương tiện/hợp đồng + lưu trữ, card cảnh báo severity, card hồ sơ status chip tự tính + hạn + identity che `•••• XXXX` + cảnh báo bảo dưỡng); **DocEditor** (mốc nhắc 90/30/7/1/0 tắt/bật, vehicle fields biển số/km/chu kỳ ngày∨km∨cả-hai, lịch sử gia hạn + bảo dưỡng); nút nhanh **Gia hạn / Tạo sự kiện / Tạo việc / Ghi bảo dưỡng** (prompt flow — event allDay đúng hạn + reminders từ mốc nhắc ×1440′, task "Gia hạn:"/"Đưa X đi bảo dưỡng"); **Dashboard card "Sắp hết hạn"** (severity≥2, tối đa 4, bấm mở đúng hồ sơ); RT mở rộng docs/doc_renewals/doc_maintenances (tombstone) — cloud backup/restore tự phủ; SearchPage "Giấy tờ ({n})". **Lỗi thật fix:** flow tạo mới hỏng (save() guard doc null — editor mới render doc={null}); effect mở editor clear params → re-run đóng ngay; toggleArchive ghi DB nhưng form stale → save-on-close ghi đè ngược. Unit **292/292** (DOC 16) + pw-pro13 15/15 + pw-pro11 17/17 (patch /docs trang thật) + regression 23 suite + rt 7/7 + cloud 12/12; deploy #46 — live v1.9.0 |
| 1.9.1 | 2026-12-15 | **LOG #058a — fix phản hồi ND (editor hồ sơ bị che):** pattern overlay Notebook tái dùng cho DocEditor nhưng không có scroll container — form hồ sơ dài vượt viewport → các trường dưới fold bị che không cuộn được. Thêm `.nb-editor-body` (flex:1 + min-height:0 + overflow-y:auto) bọc toàn bộ nội dung dưới header + textarea note trong form rút 180→96px (form tạo mới gọn vừa màn hình). E2E thêm DOC-E2E-13 — pro13 **16/16**; deploy #48 — live v1.9.1 |
| 2.2.2 | 2026-12-17 | **LOG #062 — fix yêu cầu ND: count down nổi bật:** badge `tl-count` solid `--primary`/`--danger` + `--on-primary` (token theme → tương phản đúng cả sáng/tối, verify computed-style 2 chế độ + screenshot) trong Timeline "Kỷ niệm sắp đến" + Dashboard card; deploy #62 — live v2.2.2 |
| 2.5.0 | 2026-12-19 | **LOG #067 — AUDIT SÂU 19 lỗi ẩn:** (A) cross-midnight hệ thống — timeSpan util + rào chắn resolveInputRange + TimeGrid drag/resize + FreeSlot/planEngine busy + naturalInput + EventEditor + CalendarPage fmt; (B) RT sync — guard isLocalNewer (init snapshot không ghi đè sửa offline) + rtSoftDelete tombstone + sigSet SAU commit + pushNow trước listeners + sign-out stopRtSync; (C) housekeeping (src/db/housekeeping.ts) purge tombstone 60d/jobs 60d/notify 90d/conflicts 30d/backup keep 3 + reminder fire burst cap 5; **fuzzy search VN** (foldVN + Levenshtein ≤2 — gõ "hop" ra "Họp") áp SearchPage 4 filter; 380/380 unit (TG-10 + PLAN-X + HOUSE + FUZ + timeSpan); regression 29/29; pw-pro21 5/5; pw-cloud 13/13; pw-rt 7/7; deploy #72 — live v2.5.0 |
| 2.4.1 | 2026-12-17 | **LOG #066 — 3 phản hồi ND + fix bug:** bỏ ô Cài đặt khỏi Dashboard QA (trùng bottom nav); nút xoá vĩnh viễn backup đám mây (deleteCloudBackup + metaAfterDelete + confirm; CLD-E2E-12 emulator 6→5); Hoạt động & hoàn tác: 🗑 từng mục + Xoá tất cả (deleteActivityEntry + clearActivityLog + ACT-06/07) — nguyên nhân nhiều mục: mọi mutation ghi 1 entry (cap 50) + entry undone vẫn nằm; **FIX thật: sự kiện qua nửa đêm (23:00–00:00) bị coi là past** (endOffsetMin +1440/ngày; hero/timeline/giờ trống sai) + 3 unit DASH-A09..11; pw-pro20 6/6; patch pro11/pro19/cloud; 363/363; deploy #70 — live v2.4.1 |
| 2.4.0 | 2026-12-17 | **LOG #065 — Deep UX audit + Dashboard Today-first (Nang_cap_Prompt_V2):** audit toàn app → 6 P1–P2 (cảnh báo chìm, hero trống, timeline stale, QA trùng FAB, 2 card rời, thiếu sync signal); prototype A/B (chốt A Today-first); Hero 3 trạng thái + block Cần xử lý (alertsOf severity, luôn hiện) + Timeline past/now/future cap 10 + QA 4+Xem tất cả + Sắp tới gộp lễ+kỷ niệm + sync-dot; logic thuần 3 hàm mới + 8 unit DASH-A (356/356); pw-pro19 11/11; regression 28/29 (pro2 standalone 15/15); docs UX_AUDIT_2026-12-17 + DASHBOARD_REDESIGN + prototype HTML + 10 ảnh before/after; deploy #67 — live v2.4.0 |
| 2.3.1 | 2026-12-17 | **LOG #064 — phản hồi ND #66 (UX Tiện ích + Dashboard):** tools tabs 7 tab ép 1 hàng 49px cắt toàn bộ nhãn → grid 4 cột 2 hàng + nhãn "Âm–dương"; Dashboard — CSS .tl-item xung đột TimelinePage đè Phase C → đổi mil-item; .chip.brand thiếu CSS → định nghĩa + Capture tabs active/aria-pressed; qa-grid 8 ô thêm ⚙️ Cài đặt; Kỷ niệm tách toggle riêng + Tiết khí vào home-blocks (10 khối); overview 4 ô bấm được; unit 348/348 + regression 28/28; bài học (76)(77); deploy #65 — live v2.3.1 |
| 2.3.0 | 2026-12-17 | **LOG #063 — Phase I Final QA (9/9 phase hoàn tất):** I-1 regression 28 suites + unit 348/348; I-2 real-touch pw-pro2 15/15 + multi-device pw-rt 7/7 + backup/restore pw-cloud 12/12 (máy mới khôi phục); I-3 device test pw-pro18 mới — 4 viewport 360/390/768/1280 không tràn ngang + perf load 140ms / JS 0.21MB (6/6); I-4 security scan — firebase apiKey public-by-design (rules là hàng rào thật), eval false positive, .env sạch; bài học (74)(75); deploy #63 — live v2.3.0 |
| 2.2.1 | 2026-12-17 | **LOG #062 — fix UX chip Timeline (ND báo):** chip chọn không phản hồi vì class `brand` không có trong CSS → đổi `active` (nền xanh sẵn có) ở 4 nhóm kind/cal-solar-lunar/icon/remind + thêm `aria-pressed` (a11y) + giữ icon người dùng chọn khi đổi loại mốc; bài học (73); unit 348/348 + pw-pro17 8/8; deploy #60 — live v2.2.1 |
| 2.2.0 | 2026-12-17 | **LOG #062 — Phase H Life Timeline:** Dexie v6 bảng milestones (28 bảng) + RT rt_milestones (5 chỗ rtSync); milestoneLogic — nextOccurrence dương/âm (lunar2Solar tái dùng, fallback nhuận [0,0,0]), anniversaries 60 ngày limit 5, shouldRemind, timelineYears nhóm năm DESC, nthLabel yearsDone>0; milestoneService CRUD + notify (backup quét db.tables động tự bao gồm); TimelinePage — form inline (kind 7 loại, dương/âm, lunar d-m, yearly, icon 12, remind 1/3/7/30), nhóm năm "1990 · 1 mốc", card KỶ NIỆM SẮP ĐẾN; Dashboard card dash-milestones top 3 + quick action 🕰️; i18n 36 keys; DB-TEST-01 v6/28 bảng; unit TML-01..11 — **348/348**; pw-pro17 **8/8** (persist-reload + evaluate-poll bài học 68-69); regression 26/27 (pw-pro2 standalone 15/15); deploy #58 — live v2.2.0 |
| 2.1.1 | 2026-12-17 | **LOG #061 — nâng cấp Capture cho thiệp cưới (M1–M3, phản hồi ND):** M1 OCR `vie` mặc định + chip VI/EN + tiền xử lý canvas (2x, grayscale, autoLevels dãn histogram, soft-threshold); M2 parser thiệp — poster "CHỦ NHẬT 27 THÁNG 12" xếp dọc + suy năm, âm lịch "nhằm ngày N tháng M năm Can-Chi" → lunar2Solar (so khớp không dấu, Can-Chi gần năm hiện tại: Bính Ngọ = 2026 → 19/11 âm = 27/12 dương khớp poster), từ khóa tân hôn/hôn lễ → Sự kiện, giờ OCR o↔0; M3 word-bbox + reflow 2 cột (histogram gap ≥12%); unit 337 (CAP-19..28) + pw-pro16 6/6 thiệp giả lập + regression 25/26; giới hạn: script/serif-hoa ND điền tay; deploy #56 |
| 2.1.0 | 2026-12-16 | **LOG #060 — Phase G Smart Capture Inbox:** hộp tiếp nhận văn bản/ảnh + OCR Tesseract.js 7 cục bộ (không cloud, lazy dynamic import — chunk 17KB tách khỏi initial bundle, traineddata tải runtime có % tiến trình); parser nhận diện tiêu đề/ngày (5 pattern)/giờ (3 dạng)/địa điểm + đề xuất phân loại Sự kiện/Việc/Ghi chú/Hồ sơ (từ khóa → nhóm personal/vehicle/contract); quy trình 9 bước §VIII với preview chips + chỉnh sửa manual + xác nhận mới lưu; KHÔNG tự lưu OCR chưa xác nhận; lưu bản gốc vào Notebook (tag smart-capture); unit 327 (CAP-01..18) + pw-pro15 9/9 (OCR ảnh thật eng) + regression 24/25; deploy #54 (fail #1 lint, fix `ce8a26e`) |
| 2.0.0 | 2026-12-16 | **LOG #059 — Phase F AI Smart Planner:** lập lịch bằng câu tự nhiên 100% offline (regex thuần, không cloud AI): trích xuất việc/thời lượng (kể cả "1,5 giờ")/deadline ("trước thứ Tư" trong horizon)/ưu tiên/khung cấm; engine ràng buộc sinh đúng 3 phương án Cân bằng ⚖️ (khuyến nghị, ít-tải) / Deadline ⏰ (sớm nhất, ≤120') / Tập trung 🎯 (nguyên vẹn, sáng sớm) + "vì sao" + khối chưa xếp được + bỏ khối; KHÔNG ghi DB trước khi Áp (createEvent → Log/Undo/RT tự qua); footer minh bạch; unit 309 (PLN-01..17) + pw-pro14 10/10 + regression 23/24; deploy #52 |
| 1.9.2 | 2026-12-15 | **LOG #058b — fix phản hồi ND (hiển thị + dark theme):** (1) chip trạng thái hardcode màu light → token `--danger-soft/--warning-soft/--primary-soft` theo theme + thêm `.chip.ok` thiếu hoàn toàn; (2) `.set-row` base KHÔNG TỒN TẠI — DocsPage alert/Dashboard docs card/Sync rows render button thô 19px "bị cắt" → base flex 48px; (3) `.doc-form-2col` `1fr 1fr` bị input date đẩy tràn ngang 430>390px → `repeat(2, minmax(0,1fr))` + min-width:0; kèm nb-save-state token + doc-actions bớt thụt lề. Xác minh probe offenders + screenshot 2 theme (docs/editor/dashboard). pw-pro11 DASH-02 B-5 lặp #5 (qua nửa đêm) → slot 23:30–23:59 hôm nay. pro13 **16/16** + pro11 **17/17** + regression 22 + pro2 15/15; deploy #50 — live v1.9.2 |
| 0.9.10 | 2026-12-11 | **Phase 4.10 — fix 3 lỗi nghiệm thu + tài liệu deploy (LOG #035):** ND xác nhận Cài đặt nhận vuốt ✓. Fix: (S1) **`.vp-scroll > * { flex-shrink: 0 }`** — scroller flex column đang CO nội dung cao hơn viewport (Cài đặt nén còn 5-40px, "mục ẩn nhấn không mở"); (S2) **`.cal-swipe-zone` tách vùng** — swipe đổi tháng chỉ bọc lưới, panel Sự kiện độc lập hoàn toàn (theo yêu cầu ND); (S3) **padding-bottom +3rem** bù slack bị `.viewpager` overflow-y:hidden cắt (Agenda đáy bị che 14px); bổ sung Deploy #16/#17 + **bảng tổng hợp Version↔Deploy↔Commit**; TS-11 scrollIntoView + P41-01 đổi kỳ vọng theo ND; unit 96/96 + E2E 78/78; deploy #18 |
