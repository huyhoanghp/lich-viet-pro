# LỊCH VIỆT PRO — UI/UX DESIGN SPEC

> Trạng thái: **REVIEW REQUIRED** — chờ ND duyệt trước khi triển khai Phase 1.
> Bản xem trực quan: `design/ui_preview.html` (mở bằng trình duyệt, không cần cài đặt).

---

## 1. Nguyên tắc thiết kế

1. **Mobile-first tuyệt đối:** thiết kế trên khung 390×844 (iPhone 14/15) và 360×800 (Android phổ biến), desktop chỉ responsive mở rộng.
2. **Thao tác một tay:** FAB thêm sự kiện góc dưới phải; bottom navigation; mọi thao tác chính trong vùng ngón cái.
3. **Không phụ thuộc hover; vuốt được ưu tiên** (chuyển tháng/tuần, vuốt hàng sự kiện).
4. **Lịch âm là công dân hạng nhất:** hiển thị song song dương–âm nhưng tiết chế chữ, không rối.
5. **Touch target ≥ 44×44 CSS px**, khoảng cách giữa các nút ≥ 8px.
6. **Safe Area Insets** cho iPhone (notch/home indicator): padding `env(safe-area-inset-*)`.
7. **Không scroll ngang**, không bảng rộng trên điện thoại.

---

## 2. Design Tokens

### 2.1. Màu sắc

**Light theme (mặc định):**

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--bg` | `#F6F7F9` | Nền app |
| `--surface` | `#FFFFFF` | Card, sheet, bar |
| `--surface-2` | `#EFF1F5` | Ô lịch cuối tuần, hover, chip nền |
| `--text-1` | `#1A1D21` | Chữ chính |
| `--text-2` | `#5D6572` | Chữ phụ, ngày âm |
| `--text-3` | `#9AA3B0` | Placeholder, meta |
| `--border` | `#E3E7ED` | Đường kẻ |
| `--primary` | `#2563EB` | Màu chủ đạo (Blue) |
| `--primary-soft` | `#EAF1FE` | Nền nhấn, ngày được chọn |
| `--danger` | `#DC2626` | Xóa, quá hạn |
| `--warning` | `#D97706` | Conflict, pending |
| `--success` | `#059669` | Synced, hoàn thành |

**Dark theme:**

| Token | Giá trị |
|---|---|
| `--bg` | `#0E1116` |
| `--surface` | `#171B22` |
| `--surface-2` | `#1F2530` |
| `--text-1` | `#E9ECF1` |
| `--text-2` | `#9AA5B4` |
| `--text-3` | `#64707F` |
| `--border` | `#2A3140` |
| `--primary` | `#6B9BFF` |
| `--primary-soft` | `#1B2740` |

**8 màu chọn được làm chủ đạo (doc XII.5):** Blue `#2563EB`, Cobalt `#1D4ED8`, Indigo `#4F46E5`, Purple `#7C3AED`, Green `#059669`, Teal `#0D9488`, Red `#DC2626`, Neutral `#475569`.

**Màu danh mục sự kiện (10):** các màu trên + Orange `#EA580C`, Pink `#DB2777`, Cyan `#0891B2` — luôn kèm biến thể nền `*-soft` tương phản đạt WCAG AA với chữ.

### 2.2. Typography

- **Font chính:** `Be Vietnam Pro` (thiết kế riêng cho tiếng Việt, hỗ trợ đầy đủ dấu; tự host, subset, fallback `system-ui`). Offline vẫn dùng được — không CDN bên ngoài.
- Thang cỡ: 11 / 12 / 13 / 14 / 16 / 18 / 20 / 24 / 28px. Cỡ chữ trong Settings có 3 mức (Nhỏ / Vừa / Lớn) nhân hệ số 0.9 / 1.0 / 1.1.

| Thành phần | Size / Weight |
|---|---|
| Ngày dương trong ô Month | 15px / 600 |
| Ngày âm trong ô Month | 10.5px / 400, `--text-2` |
| Tên tháng + năm (header) | 20px / 700 |
| Tiêu đề sự kiện | 14px / 500 |
| Ngày Can Chi / tiết khí (Day header) | 13px / 500 |
| Bottom nav label | 11px / 500 |

### 2.3. Khoảng cách & hình dạng

- Grid 4px; padding màn hình 16px; card radius 16px; sheet radius 24px (trên); button radius 12px; pill 999.
- Elevation: card `0 1px 3px rgba(16,24,40,.06)`, sheet bóng sâu hơn.
- Motion: 200–250ms ease-out; sheet trượt từ dưới; chuyển tháng trượt ngang theo hướng vuốt.

---

## 3. Điều hướng

### 3.1. Bottom Navigation (5 tab, chiều cao 64px + safe-area)

```
[ Home ] [ Calendar ] [+ FAB] [ Tasks ] [ Agenda ] [ Settings ]
```

- Tab đang active: icon + label màu `--primary`.
- **FAB nổi** (56px) đè lên giữa/trái giữa Nav — tạo sự kiện từ bất kỳ đâu. (FAB tách riêng nav để tránh tap nhầm.)
- Tab **Agenda** = danh sách sự kiện sắp tới dạng dòng thời gian (kết hợp agenda + 7 ngày tới).

### 3.2. Luồng chính

```
Splash (lần đầu) → Onboard ngắn (ngôn ngữ + cài đặt nhanh) → Dashboard
Dashboard ⇄ Month ⇄ Day ⇄ Event Detail ⇄ Event Editor (bottom sheet)
Month ──tap ngày──▶ Day   |   FAB ──▶ Event Editor   |   Nav ──▶ Tasks/Agenda/Settings
```

---

## 4. Đặc tả màn hình

### 4.1. Splash & Onboard (lần đầu)

- Splash: logo + tên, nền `--primary` gradient nhẹ, loading spinner; < 1.5s.
- Onboard 1 màn hình duy nhất: chọn ngôn ngữ (VI/EN), theme (Light/Dark/System), ngày đầu tuần → nút "Bắt đầu". Có thể bỏ qua (dùng mặc định đã chốt).

### 4.2. Dashboard (Home)

```
┌──────────────────────────────────┐
│ ☰ Lịch Việt Pro   🔍 ➕ ⚙︎      │  ← header 56px
│ Thứ Ba, 08/12/2026               │
│ ● Đã đồng bộ 10:24  (sync pill) │
├──────────────────────────────────┤
│ ┌ HÔM NAY ─────────────────────┐ │
│ │ 08         23/10 năm Bính Ngọ│ │
│ │ Thứ Ba · Tiết Đại Tuyết      │ │
│ │ Ngày: Bính Tuất · Tháng: Kỷ  │ │
│ └──────────────────────────────┘ │
│ SẮP TỤY ─────────────────────── │
│ ● 09:00 Họp sprint      [30']   │
│ ● 13:30 Khám răng        [1h]   │
│ ⊘ Cả ngày: Giỗ tổ Hùng Vương   │
│ CÔNG VIỆC HÔM NAY ───────────── │
│ ☐ Nộp báo cáo  ⚑ Cao  17:00     │
│ ☑ Mua sữa                        │
│ LỄ SẮP TỚI: Tết Nguyên Đán      │
│ (CN 15/02/2026 dương)           │
└──────────────────────────────────┘
```

- Card "Hôm nay": ngày dương to, ngày âm + Can Chi + tiết khí; tap → Day View.
- Khối sự kiện: chấm màu danh mục + giờ + tên + thời lượng; sự kiện cả ngày dạng dải màu nhạt.
- Pull-to-refresh → sync.

### 4.3. Month View (chế độ mặc định của tab Calendar)

```
┌──────────────────────────────────┐
│ ‹  Tháng 12, 2026  ›    [Hôm nay]│
│ T2  T3  T4  T5  T6  T7  CN       │
├──────────────────────────────────┤
│ 30   1•  2    3    4    5    6   │
│ 21  22   23   24   25   26   27  │
│ ...
│  7   8◉  9   10   11   12   13   │
│ 28  29   1Al 2    3    4    5    │
├──────────────────────────────────┤
│ ▂ ngày được chọn: 3 sự kiện      │  ← preview gọn
└──────────────────────────────────┘
```

- Ô ngày: **solar to (15px)** trên, **lunar nhỏ** dưới; **mùng 1 âm** hiển thị tên tháng âm (vd `1 Giêng`, `10 Al`) đậm màu primary; **rằm** đậm `--primary`; hôm nay = vòng tròn primary; chọn = nền `--primary-soft`.
- Ngày lễ: chấm/label đỏ dưới cùng ô (tối đa 1 label rút gọn, vd `Tết`).
- Tháng nhuận: nhãn `(N)` sau tên tháng âm.
- Vuốt trái/phải đổi tháng (animation trượt); vuốt lên mở preview cả ngày được chọn (bottom sheet).
- Toggle ẩn/hiện nhanh: ngày âm, Can Chi, lễ, tuần (Settings hoặc menu •••).

### 4.4. Day View

```
┌──────────────────────────────────┐
│ ‹  Thứ Ba 08/12  ›   [Tuần][Lịch]│
│ Âm 23/10 · Bính Tuất · ĐH Tuyết │
├──────────────────────────────────┤
│ CẢ NGÀY ▓▓ Giỗ tổ (âm 10/3) ▓▓  │
├──────────────────────────────────┤
│ 07 ─┬─────────────────────       │
│ 08 ─┤ ▌09:00 Họp sprint  (Blue)  │
│ 09 ─┤ ▌     Phòng A · 30 phút    │
│ 10 ─┼─────────────────────       │
│ ...                              │
├──────────────────────────────────┤
│          [➕]                    │  ← FAB
└──────────────────────────────────┘
```

- Timeline 24h co giãn theo sự kiện; giờ hiện tại có đường đỏ.
- Tap sự kiện → chi tiết; tap ô trống → tạo sự kiện có giờ prefill.
- Chuyển ngày: vuốt ngang, nút ‹ ›, hoặc chọn từ Month.

### 4.5. Event Editor (Bottom Sheet, 3 bước)

```
┌──────────────────────────────────┐
│ ────  Tạo sự kiện        ✕      │
│ [Dương | Âm]   ← toggle loại lịch│
│ Tên sự kiện ________________    │
│ ☑ Cả ngày        (ẩn giờ)       │
│ Bắt đầu   08/12/2026  09:00     │
│ Kết thúc  08/12/2026  09:30     │
│ ── Bước 2: Nhắc ──              │
│ (Đúng giờ)(-15p)(-1h)(-1 ngày)  │
│ + Thêm mốc nhắc · tùy chỉnh     │
│ ── Bước 3: Tuỳ chọn ──          │
│ Danh mục: [Việc▾] Màu ●●●●●●●●  │
│ Địa điểm · Ghi chú · Tệp/Liên kết│
│ [ Lưu ]                          │
└──────────────────────────────────┘
```

- **Toggle Dương/Âm:** khi chọn Âm → input ngày âm (ngày/tháng nhuận/năm) + quy tắc ngày 30→29 (cuối tháng / bỏ qua / tùy chọn).
- Khi chọn Âm + "Lặp hằng năm" → sinh sự kiện âm lặp (Lunar Series), xem trước 3 lần xuất hiện dương tiếp theo ngay trong form.
- Validation inline; nút Lưu luôn thấy được, keyboard không che input (scroll-into-view).
- Mở từ: FAB, ô trống Day, nút ➕ trong Agenda.

### 4.6. Event Detail

- Header màu danh mục; tên, giờ, lặp, địa điểm, ghi chú, tệp.
- Pill trạng thái sync: `Synced ✓ / Pending ⏳ / Offline / Conflict ⚠ / Failed ✕ / Local-only`.
- Nút: Sửa · Nhân bản · Xóa (xác nhận; chọn "chỉ lần này / cả chuỗi" nếu sự kiện lặp).

### 4.7. Tasks (tab)

```
┌──────────────────────────────────┐
│ Công việc          [＋ Thêm]     │
│ HÔM NAY                          │
│ ☐ Nộp báo cáo   ⚑ 17:00  [Việc] │
│ QUÁ HẠN (1) — đỏ                 │
│ ☐ Trả lời email  ⊘ 06/12         │
│ SẮP TỚI                          │
│ ☐ Chuẩn bị giỗ   Âm 10/3  ☁      │
└──────────────────────────────────┘
```

- Checkbox 28px dễ chạm; swipe phải = hoàn thành, swipe trái = xóa (có hoàn tác).
- Task ≠ Event (phân biệt rõ); nút "Chuyển thành sự kiện" trong chi tiết task.

### 4.8. Settings

Nhóm: **Chung** (ngôn ngữ, theme, màu chủ đạo, cỡ chữ, mật độ, đầu tuần, 12/24h, múi giờ) · **Lịch âm** (bật/tắt: ngày âm, Can Chi, tiết khí, lễ, cuối tuần, số tuần) · **Google Calendar** (trạng thái kết nối, danh sách lịch đã chọn, Đồng bộ ngay, Ngắt kết nối + thu hồi) · **Dữ liệu** (Backup ngay, Khôi phục, Export/Import JSON, ICS) · **Giới thiệu** (phiên bản, kiểm tra cập nhật, hướng dẫn cài PWA).

### 4.9. Google Sync & Conflict

- Màn kết nối: giải thích quyền (scope `calendar.events`), nút Kết nối Google; **không bắt buộc** để dùng app.
- **Conflict dialog:** so sánh song song bản PWA vs Google (thời gian sửa, nội dung diff chính), 3 lựa chọn: giữ PWA / giữ Google / giữ cả hai; lịch sử xử lý lưu tại `SyncConflicts`.

---

## 5. Hệ thống trạng thái hiển thị (Sync + Reminder)

| Trạng thái | Biểu tượng | Màu |
|---|---|---|
| Synced | ✓ | success |
| Pending | ⏳ | warning |
| Offline | ☁ (gạch) | text-3 |
| Conflict | ⚠ | warning |
| Failed | ✕ | danger |
| Local-only | ● (rỗng) | text-3 |

Reminder states: Pending / Fired / Dismissed / Snoozed / Completed — trong app hiển thị banner từ trên (không che FAB), có hành động Hoãn (Snooze) / Bỏ qua.

---

## 6. Trợ năng & i18n

- Tương phản ≥ WCAG AA; hỗ trợ dynamic type qua cỡ chữ Settings; `aria-label` cho icon button.
- Toàn bộ text qua i18n (`vi.json`, `en.json`) — không hardcode; ngày/tháng/thứ + date format theo locale.
- Không dịch nội dung người dùng tạo.

---

## 7. Checklist nghiệm thu UI/UX

| # | Mục | Kết quả |
|---|---|---|
| U-01 |ND duyệt spec + prototype | ☐ |
| U-02 | Touch target ≥44px mọi thao tác chính | ☐ |
| U-03 | Safe area iPhone đúng (không che bởi home indicator) | ☐ |
| U-04 | Keyboard không che input trong Event Editor | ☐ |
| U-05 | Vuốt chuyển tháng/tuần mượt, không scroll ngang | ☐ |
| U-06 | Light/Dark + 8 màu chủ đạo hoạt động | ☐ |
| U-07 | VI/EN đổi real-time, không còn chữ cứng | ☐ |
| U-08 | Lịch âm không rối: solar nổi, lunar phụ, mùng 1/rằm nhận diện tức thì | ☐ |
| U-09 | Trạng thái sync hiển thị đúng mọi trường hợp | ☐ |
| U-10 | Dialog/sheet không tràn, có thể đóng bằng swipe-down | ☐ |
