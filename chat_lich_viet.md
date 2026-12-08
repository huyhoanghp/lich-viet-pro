# LỊCH VIỆT PRO — PROJECT INTERACTION & DEVELOPMENT LOG

## 1. Thông tin dự án

| Hạng mục | Giá trị |
|---|---|
| Tên dự án | Lịch Việt Pro — Professional Calendar |
| Mục tiêu | PWA lịch cá nhân mobile-first: dương lịch + lịch âm Việt Nam UTC+7 + Google Calendar two-way sync + offline + nhắc lịch |
| Phiên bản | 0.0.0 (chưa release) |
| Trạng thái tổng thể | PHASE 0 — DISCOVERY & PLANNING |
| Ngày bắt đầu | 2026-12-08 |
| Ngày cập nhật gần nhất | 2026-12-08 |
| Agent phụ trách | CoDev Code (GLM) |
| GitHub Repository | Chưa tạo — dự kiến `huyhoanghp/lich-viet-pro` (private) |
| GitHub Pages URL | Chưa có |
| Trạng thái triển khai | NOT STARTED |

## 2. Tổng quan tiến độ

| Phase | Hạng mục | Trạng thái | Tiến độ | Kết quả |
|---|---|---|---|---|
| 0 | Discovery & Project Setup | COMPLETED | Đã duyệt kiến trúc (LOG #002); log dự án hoạt động | — |
| UI/UX | Thiết kế UI/UX mobile | REVIEW REQUIRED | Spec + prototype đã bàn giao (LOG #003) | docs/UI_UX_DESIGN.md, design/ui_preview.html |
| 1 | PWA Foundation | NOT STARTED | Chờ duyệt UI/UX + kế hoạch Phase 1 | — |
| 2 | Calendar & Lunar Engine | NOT STARTED | — | — |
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

## 5. Báo cáo thực hiện theo từng Phase

### PHASE 0 — DISCOVERY & PROJECT SETUP

**Mục tiêu:** Khảo sát, chốt kiến trúc, database, kế hoạch triển khai, checklist kiểm thử; tạo log dự án.

**Phạm vi:** Không viết code ứng dụng. Chỉ tạo tài liệu.

**Công việc đã thực hiện:**
- Đọc toàn bộ `App_Lich_Viet.md` (2011 dòng).
- Khảo sát thư mục: chỉ có 1 file (dự án mới hoàn toàn).
- Kiểm tra git/GitHub CLI/auth.
- Kiểm tra danh sách repo GitHub.
- Tạo `chat_lich_viet.md`.
- Soạn báo cáo hiểu biết + kiến trúc đề xuất + kế hoạch phase (trình bày trong phiên chat, chờ duyệt).
- **ND phê duyệt kiến trúc kèm điều chỉnh (LOG #002). Ghi ADR-001…005.**

**Kết luận:** Phase 0 HOÀN THÀNH. Chuyển sang cột mốc duyệt UI/UX + kế hoạch Phase 1.

**Trạng thái nghiệm thu:** COMPLETED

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

Chưa có — sẽ ghi theo format: Test ID | Nội dung | Kết quả | Bằng chứng.

## 8. Nhật ký triển khai GitHub

Chưa triển khai. Môi trường đã xác minh: git ✓, gh CLI ✓, auth ✓ (`huyhoanghp`).

## 9. Known Issues

| ID | Mô tả | Mức độ | Ảnh hưởng | Hướng xử lý | Trạng thái |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

## 10. Working Checkpoint

- **Phase hiện tại:** Cột mốc duyệt UI/UX + kế hoạch Phase 1 (LOG #003).
- **Việc đã hoàn thành:** Phase 0; ADR-001…005; spec UI/UX; prototype HTML; kế hoạch Phase 1; phương án test lịch âm độc lập, backup/migration, bảo vệ dữ liệu, thang mức độ tính năng.
- **Việc đang thực hiện:** Chờ ND duyệt thiết kế UI/UX + kế hoạch Phase 1.
- **Việc chưa thực hiện:** Scaffold dự án, code Phase 1, tạo repo GitHub, deploy.
- **File quan trọng:** `App_Lich_Viet.md`, `chat_lich_viet.md`, `docs/UI_UX_DESIGN.md`, `design/ui_preview.html`.
- **Quyết định đang chờ ND:** Duyệt UI/UX (hoặc góp ý chỉnh sửa) + duyệt Phase 1 plan.

## 11. Lịch sử phiên bản

| Version | Ngày | Thay đổi |
|---|---|---|
| 0.1.0 | 2026-12-08 | Khởi tạo log dự án, Phase 0 |
| 0.2.0 | 2026-12-08 | ND phê duyệt kiến trúc (LOG #002); ADR-001…005; điều chỉnh React 19 / repo public |
| 0.3.0 | 2026-12-08 | Bàn giao UI/UX spec + prototype + Phase 1 plan (LOG #003) |
