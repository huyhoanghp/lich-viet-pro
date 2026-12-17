# Lịch Việt Pro — Professional Calendar

PWA lịch cá nhân **mobile-first**: dương lịch + **lịch âm Việt Nam (UTC+7)**,
quản lý sự kiện & công việc, nhắc lịch, **đồng bộ Google Calendar hai chiều**,
hoạt động **offline** (local-first, IndexedDB).

**Trạng thái:** **v2.4.0 — 12 phân hệ hoàn chỉnh + Dashboard Today-first redesign** ✅ Đã deploy
(LOG #065, 2026-12-17 — xem [chat_lich_viet.md](./chat_lich_viet.md))

## 🌐 Sử dụng

- **Web:** https://huyhoanghp.github.io/lich-viet-pro/
- **Cài đặt lên điện thoại:**
  - Android (Chrome): menu → *Thêm vào màn hình chính / Cài đặt ứng dụng*
  - iPhone (Safari): nút Chia sẻ → *Thêm vào Màn hình chính*
- Hoạt động offline sau lần tải đầu; dữ liệu lưu trên thiết bị.

## ✨ Tính năng (12 phân hệ)

| Nhóm | Tính năng | Trạng thái |
|---|---|---|
| PWA + nền tảng | Offline (local-first, IndexedDB), i18n VI/EN, theme 8 màu, backup/restore, Data Doctor | ✅ |
| Lịch | Dương/âm (UTC+7), Can Chi, tiết khí, lễ, 4 chế độ xem, Time Blocking + Focus, Vạn niên, in lịch | ✅ |
| Sự kiện & Việc | Lặp dương/âm, Reminder Engine, Agenda, khối giờ kéo-thả, undo, AI Planner | ✅ |
| Notebook | Sổ → ghi chú, tags, tìm kiếm toàn văn, checklist, draft recovery | ✅ |
| Sổ hạn giấy tờ | Hồ sơ + bảo dưỡng phương tiện, nhắc 90/30/7/1, gia hạn, lịch sử | ✅ |
| AI Smart Capture | OCR tiếng Việt (thiệp cưới), xuất 4 loại | ✅ |
| Life Timeline | Kỷ niệm dương/âm + gộp Dashboard | ✅ |
| **Dashboard v2.4.0** | Today-first: Hero 3 trạng thái, ⚠️ Cần xử lý gộp severity, Timeline past/now/future, Quick Access 4 + mở rộng, Sắp tới gộp lễ + kỷ niệm, sync-dot | ✅ |
| Đồng bộ | RT đa thiết bị + Google Calendar hai chiều + Tasks + Cloud backup | ✅ |
| Năng suất | Pomodoro, Focus Mode, báo cáo, tìm kiếm toàn cục, Lịch rảnh | ✅ |

> **Trung thực về nhắc lịch:** PWA tĩnh (GitHub Pages) không có máy chủ push —
> thông báo hoạt động khi app đang mở và khi mở lại app (nhắc quá hạn).
> Sự kiện đồng bộ Google Calendar dùng reminder của Google Calendar.

## 🛠️ Phát triển

```bash
npm install       # cài dependencies
npm run dev       # chạy dev server (http://localhost:5173)
npm test          # chạy unit test (vitest)
npm run lint      # ESLint
npm run build     # build production (thư mục dist/)
npm run icons     # sinh lại icon PWA (sharp)
```

## 📁 Tài liệu

- [chat_lich_viet.md](./chat_lich_viet.md) — nhật ký dự án, quyết định (ADR), báo cáo kiểm thử & triển khai
- [docs/UI_UX_DESIGN.md](./docs/UI_UX_DESIGN.md) — đặc tả thiết kế đã duyệt
- [docs/UI_UX_REDESIGN.md](./docs/UI_UX_REDESIGN.md) — đặc tả UI/UX v2 (12 màn)
- [docs/UX_AUDIT_2026-12-17.md](./docs/UX_AUDIT_2026-12-17.md) — audit UX + bảng ưu tiên (LOG #065)
- [docs/DASHBOARD_REDESIGN.md](./docs/DASHBOARD_REDESIGN.md) — đặc tả Dashboard Today-first v2.4.0
- [App_Lich_Viet.md](./App_Lich_Viet.md) — đặc tả yêu cầu gốc
- [design/ui_preview.html](./design/ui_preview.html) — prototype UI/UX
- [design/dashboard_redesign_preview.html](./design/dashboard_redesign_preview.html) — prototype Dashboard A/B (v2.4.0)

## 🔐 Dữ liệu & quyền riêng tư

- **Local-first:** toàn bộ dữ liệu lịch lưu trong IndexedDB trên thiết bị.
- Không gửi dữ liệu cá nhân lên bất kỳ máy chủ nào.
- Google Calendar (Phase 4) dùng Browser Token Model — không lưu token lâu dài,
  không client secret ở frontend.
- Backup là file JSON trên thiết bị của bạn.

## 📄 License

Mã nguồn: MIT. Font *Be Vietnam Pro*: SIL OFL 1.1.
