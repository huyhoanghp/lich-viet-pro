# LỊCH VIỆT PRO — PROJECT INTERACTION & DEVELOPMENT LOG

## 1. Thông tin dự án

| Hạng mục | Giá trị |
|---|---|
| Tên dự án | Lịch Việt Pro — Professional Calendar |
| Mục tiêu | PWA lịch cá nhân mobile-first: dương lịch + lịch âm Việt Nam UTC+7 + Google Calendar two-way sync + offline + nhắc lịch |
| Phiên bản | 0.0.0 (chưa release) |
| Trạng thái tổng thể | PHASE 2 HOÀN THÀNH (chờ nghiệm thu) — App live: https://huyhoanghp.github.io/lich-viet-pro/ |
| Ngày bắt đầu | 2026-12-08 |
| Ngày cập nhật gần nhất | 2026-12-08 |
| Agent phụ trách | CoDev Code (GLM) |
| GitHub Repository | https://github.com/huyhoanghp/lich-viet-pro (public) |
| GitHub Pages URL | https://huyhoanghp.github.io/lich-viet-pro/ |
| Trạng thái triển khai | DEPLOYED — deploy #1 ✓, deploy #2 ✓ (Phase 2, run 48055513997) |

## 2. Tổng quan tiến độ

| Phase | Hạng mục | Trạng thái | Tiến độ | Kết quả |
|---|---|---|---|---|
| 0 | Discovery & Project Setup | COMPLETED | Đã duyệt kiến trúc (LOG #002); log dự án hoạt động | — |
| UI/UX | Thiết kế UI/UX mobile | COMPLETED | ND duyệt (LOG #004) | docs/UI_UX_DESIGN.md, design/ui_preview.html |
| 1 | PWA Foundation | ACCEPTED (LOG #005) | Deploy live, 24/24 test PASS | github.io/lich-viet-pro |
| 2 | Calendar & Lunar Engine | COMPLETED (kỹ thuật, TESTED — chờ nghiệm thu) | 30/30 unit + 7/7 live PASS; deploy live | Lunar Engine UTC+7 + 4 views + bộ test độc lập |
| 3 | Event & Reminder | NOT STARTED | — | — |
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

**Kết luận:** Phase 2 hoàn thành kỹ thuật, **30/30 unit + 7/7 live PASS**. Chờ ND nghiệm thu.

**Trạng thái nghiệm thu:** REVIEW REQUIRED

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

### CHƯA KIỂM THỬ (cần thiết bị thật / cấu hình thật)

- Install PWA trên Android thật + Add to Home Screen iPhone thật → chờ ND.
- iOS safe-area + keyboard che form → cần iPhone thật (Phase 3 với form).
- Google Calendar sync → Phase 4, cần Client ID (BLOCKED/NOT VERIFIED).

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

## 9. Known Issues

| ID | Mô tả | Mức độ | Ảnh hưởng | Hướng xử lý | Trạng thái |
|---|---|---|---|---|---|
| KI-001 | 4 advisory npm moderate (glob/minimatch qua workbox-build → vite-plugin-pwa) | Low | Dev/build toolchain, KHÔNG vào bundle runtime | Chờ workbox-build vá; không downgrade (mất Vite 8) | OPEN |
| KI-002 | FAB tạo sự kiện chưa có (tránh nút giả) | Info | UI thiếu FAB so với prototype | Bổ sung Phase 3 khi có Event Editor | OPEN |
| KI-003 | 2 warning ESLint react-refresh (context files export hook) | Info | Chỉ ảnh hưởng Fast Refresh dev | Chuẩn pattern, chấp nhận | OPEN |
| KI-004 | PWA install trên thiết bị thật chưa xác minh | Medium | Nghiệm thu Phase 1 | ND test trên Android/iPhone | OPEN |
| KI-005 | Tên Can Chi / tiết khí / tên lễ giữ tiếng Việt khi ở chế độ EN | Info | Người dùng EN thấy tên riêng VN | Chấp nhận (tên riêng truyền thống); đã dịch 24 tên lễ sang EN | OPEN |

## 10. Working Checkpoint

- **Phase hiện tại:** Phase 2 COMPLETED (kỹ thuật, TESTED) — REVIEW REQUIRED, chờ ND nghiệm thu.
- **Việc đã hoàn thành:** Phase 1 ACCEPTED + deploy live; Phase 2: Lunar Engine (sóc chính xác 2,67 phút vs Meeus đầy đủ, tháng 11 nhuận 2033, Can Chi 2 mốc, tiết khí, lễ) + 4 views + Dashboard thật + i18n +45 keys; 30/30 unit + 17/17 live browser test PASS.
- **Việc đang thực hiện:** Chờ ND nghiệm thu Phase 2.
- **Việc chưa thực hiện:** Phase 3 (Event/Reminder + FAB), Phase 4 (Google sync), Phase 5–7.
- **File quan trọng:** `src/engines/lunar/*` (engine + tests), `src/features/calendar/*` (views), `src/db/*` (schema v1), `src/styles/tokens.css`, `src/i18n/*`, `.github/workflows/deploy.yml`, `docs/UI_UX_DESIGN.md`, `chat_lich_viet.md`.
- **Lệnh:** `npm run dev` / `npm test` / `npm run lint` / `npm run build`.
- **Công việc tiếp theo:** ND nghiệm thu Phase 2 → Phase 3: Event & Reminder (EventSeries/Occurrences ADR-005, Event Editor, FAB, recurrence âm lịch).
- **Quyết định đang chờ ND:** (1) Nghiệm thu Phase 2; (2) Xác nhận PWA install trên thiết bị thật (KI-004).

## 11. Lịch sử phiên bản

| Version | Ngày | Thay đổi |
|---|---|---|
| 0.1.0 | 2026-12-08 | Khởi tạo log dự án, Phase 0 |
| 0.2.0 | 2026-12-08 | ND phê duyệt kiến trúc (LOG #002); ADR-001…005 |
| 0.3.0 | 2026-12-08 | Bàn giao UI/UX spec + prototype + Phase 1 plan (LOG #003); ND duyệt (LOG #004) |
| 0.4.0 | 2026-12-08 | **Phase 1 hoàn thành:** PWA live tại github.io/lich-viet-pro; 14/14 unit + 10/10 live test PASS; deploy #1 ✓ |
| 0.5.0 | 2026-12-08 | **Phase 2 hoàn thành:** Lunar Engine UTC+7 (đối chiếu astronomia ±2,67 phút) + 4 views + bộ test độc lập D-14; 30/30 unit + 7/7 live PASS (LOG #006) |
