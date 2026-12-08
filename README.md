# Lịch Việt Pro — Professional Calendar

PWA lịch cá nhân **mobile-first**: dương lịch + **lịch âm Việt Nam (UTC+7)**,
quản lý sự kiện & công việc, nhắc lịch, **đồng bộ Google Calendar hai chiều**,
hoạt động **offline** (local-first, IndexedDB).

**Trạng thái:** Phase 3 — Event & Reminder ✅ **Đã deploy** (xem [chat_lich_viet.md](./chat_lich_viet.md))

## 🌐 Sử dụng

- **Web:** https://huyhoanghp.github.io/lich-viet-pro/
- **Cài đặt lên điện thoại:**
  - Android (Chrome): menu → *Thêm vào màn hình chính / Cài đặt ứng dụng*
  - iPhone (Safari): nút Chia sẻ → *Thêm vào Màn hình chính*
- Hoạt động offline sau lần tải đầu; dữ liệu lưu trên thiết bị.

## ✨ Tính năng (theo phase)

| Phase | Tính năng | Trạng thái |
|---|---|---|
| 1 | PWA + mobile shell + i18n VI/EN + theme + IndexedDB + Backup/Restore | ✅ |
| 2 | Lịch dương/âm (UTC+7), Can Chi, tiết khí, ngày lễ, 4 chế độ xem | ✅ |
| 3 | Sự kiện (đơn + lặp dương/âm), exceptions, Reminder Engine, FAB, To-do, Agenda | ✅ |
| 4 | Google Calendar two-way sync | ⏳ |
| 5 | Dashboard nâng cao, Time Blocking, Import/Export ICS | ⏳ |

> **Trung thực về nhắc lịch:** PWA tĩnh (GitHub Pages) không có máy chủ push —
> thông báo hoạt động khi app đang mở và khi mở lại app (nhắc quá hạn).
> Sau Phase 4, sự kiện đồng bộ Google sẽ dùng reminder của Google Calendar.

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
- [App_Lich_Viet.md](./App_Lich_Viet.md) — đặc tả yêu cầu gốc
- [design/ui_preview.html](./design/ui_preview.html) — prototype UI/UX

## 🔐 Dữ liệu & quyền riêng tư

- **Local-first:** toàn bộ dữ liệu lịch lưu trong IndexedDB trên thiết bị.
- Không gửi dữ liệu cá nhân lên bất kỳ máy chủ nào.
- Google Calendar (Phase 4) dùng Browser Token Model — không lưu token lâu dài,
  không client secret ở frontend.
- Backup là file JSON trên thiết bị của bạn.

## 📄 License

Mã nguồn: MIT. Font *Be Vietnam Pro*: SIL OFL 1.1.
