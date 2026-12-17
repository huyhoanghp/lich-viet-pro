# UI_UX_REDESIGN — Đặc tả giao diện Lịch Việt Pro v2 (Phase B)

> Trạng thái: **PROPOSAL — chờ ND duyệt** (LOG #055, 2026-12-14).
> Prototype xem được mở file `design/ui_redesign_preview.html` bằng trình duyệt (chọn màn ở thanh trên, bật/tắt Dark).
> Bài bản từ `Nang_cap_Prompt.md` §IV, §XII. **Chưa áp vào code app** — chỉ sau khi ND duyệt mới thực hiện Phase C.

## 1. Định hướng thiết kế

**Phong cách:** Premium Minimalist + Modern Productivity + Vietnamese Identity.

- Màu chủ đạo **xanh cobalt** (`#1a56db` light / `#6d9bff` dark) + trung tính lạnh; gradient chỉ dùng cho khối hero (Next Event, FAB) — **không lạm dụng gradient**.
- 1 card/mục đích — không nhồi card; khoảng trắng đều; bóng đổ 2 mức; bo góc 10/14/20px.
- Typography: hệ thống font device, tiêu đề 700, nhãn phụ uppercase 11px letterspacing; **giữ nguyên 5 mức cỡ chữ** hiện có (token scale nhân theo setting).
- Icon: emoji chuẩn hệ điều hành (như hiện tại) — nhất quán, không thêm bộ icon mới trong đợt này.
- Animation nhẹ (transition 150–200ms, transform/opacity); touch target ≥44px.
- **Bảo toàn tuyệt đối:** Light/Dark/System · 8 màu chủ đạo · 5 cỡ chữ · VI/EN · múi giờ Asia/Ho_Chi_Minh · tuần bắt đầu Thứ Hai.

## 2. Design tokens (mở rộng, không phá vỡ token hiện tại)

Giữ toàn bộ token hiện có (`--text-1/--surface/--brand-…`), bổ sung:

| Token | Light | Dark | Dùng cho |
|---|---|---|---|
| `--brand-grad` | `linear-gradient(135deg,#1a56db,#0b3fa8)` | `linear-gradient(135deg,#3b6ff0,#24489e)` | hero, FAB, nút chính |
| `--ok/--warn/--danger/--lunar` | đã có | đã có | trạng thái, âm lịch |
| `--r-s/m/l` | 10/14/20px | — | bo góc chuẩn 3 mức |
| `--shadow-1/2` | 2 mức | 2 mức | card / overlay |

Tất cả màu hard-code còn sót trong CSS sẽ được quy về token trong Phase C (audit đã liệt kê).

## 3. Hệ thành phần dùng chung (§XII)

Bottom Sheet · Toast (đã có) — bổ sung chuẩn hóa: **Card** (title + action), **Chip/Tag** (4 trạng thái + brand + lunar), **Empty State** (icon + 1 dòng + nút hành động), **Loading Skeleton**, **Error State** (dùng ErrorBoundary fallback hiện có), **Segment Control** (đã có `.seg`), **Toggle switch**, **Meter/Stat** (ô số liệu Dashboard, Dashboard Sổ hạn).

## 4. 12 màn hình

### 4.1 Dashboard — Personal Command Center (màn 1)
8 khối theo đúng thứ tự §4.2: (A) Header chào theo buổi + ngày dương/âm + can chi ngày; (B) Today's Overview 4 ô số (sự kiện / việc / giờ đã xếp / giờ trống); (C) **Next Event** hero cobalt (giờ, tên, địa điểm, đếm ngược); (D) Today's Timeline (dải màu theo danh mục); (E) Priority Tasks tối đa 3; (F) Upcoming (lễ tiết + **hồ sơ sắp hết hạn** + bảo dưỡng + việc đến hạn — gộp từ card "Sắp đến" hiện tại); (G) Quick Access 4 nút (ghi chú/sự kiện/việc/giấy tờ); (H) Productivity (Pomodoro phiên hôm nay, Focus, tiến độ ngày %).
- **Tùy chỉnh:** mỗi khối ẩn/hiện + đổi thứ tự (Cài đặt → Trang chủ). Mặc định giữ nguyên hiện hữu nếu ND không đổi.
- Nguồn dữ liệu: service có sẵn + upcomingFestivals mở rộng thêm hồ sơ/bảo dưỡng ở Phase E — **không tạo nguồn dữ liệu mới**.

> **Cập nhật v2.4.0 (LOG #065, ĐÃ ÁP DỤNG — Deep UX audit theo Nang_cap_Prompt_V2):**
> 1. **Hero 3 trạng thái** — đang diễn ra (viền + badge + đếm ngược còn lại) / sắp tới / **trống** (🌤️ + số giờ trống + CTA "Xem lịch rảnh" → Tiện ích).
> 2. **Block "⚠️ Cần xử lý" (mới)** — gộp việc quá hạn (sev 3) + việc hạn hôm nay non-low (sev 2) + giấy tờ hết hạn/đến hạn/còn n ngày + bảo dưỡng; sort severity giảm dần, max 5; **luôn hiện khi có mục (không cho ẩn)** — thay card "Sắp hết hạn" riêng của thiết kế cũ (F).
> 3. **Timeline hôm nay** phân biệt past (mờ) / now (giờ primary + viền + badge "Đang diễn ra") / future; cap 10 + "+n sự kiện khác → Agenda".
> 4. **Quick Access 4 chính + "Xem tất cả"** mở 4 phụ (Việc/Ghi chú/Tiện ích/Cài đặt) — bỏ ô "tạo sự kiện" trùng FAB.
> 5. **Sắp tới gộp** lễ/tết + kỷ niệm 1 card sort theo ngày (thay 2 card rời).
> 6. **Sync-dot header** (xanh/vàng/xám, bấm → Cài đặt) + Overview 4 ô bấm được.
>
> Chi tiết + phương án A/B: [DASHBOARD_REDESIGN.md](./DASHBOARD_REDESIGN.md) · prototype `design/dashboard_redesign_preview.html` · audit [UX_AUDIT_2026-12-17.md](./UX_AUDIT_2026-12-17.md).

### 4.2 Lịch tháng (màn 2)
Giữ nguyên cấu trúc 4+1 view + panel ngày. Chuẩn hóa: 7 cột `minmax(0,1fr)` (đã fix P41), chip sự kiện ≤2 + "+N", panel kéo được trần 42% (đã có), caption âm lịch màu `--lunar`. Thêm: ô hôm nay viền cobalt + ô chọn nền cobalt (hiện chỉ ring). **Không đổi thao tác** — mọi cử chỉ giữ nguyên; nav ‹ Hôm nay › + seg vẫn là cách chính (không bắt buộc biết vuốt).

### 4.3 Lịch tuần (màn 3)
Header range `dd-mm — dd-mm`, 7 cột có số ngày + thứ; khối sự kiện màu danh mục; caption chỉ dẫn cử chỉ mờ dưới đáy. Kế thừa TimeGrid tuần hiện có (LOG #051/#052) chỉ đổi lớp da.

### 4.4 Khối giờ (màn 4)
Trục 56px/h, shading ngoài giờ làm (giữ), block có handle trên/dưới (giữ), snap 15′ (giữ). Bổ sung: giờ "bây giờ" vạch đỏ mỏng, block đa màu theo danh mục, chạm block mở detail (giữ).

### 4.5 Event Editor (màn 5) — Progressive Disclosure
- **Mặc định chỉ 3 trường + 1 nút:** Tiêu đề / Ngày / Giờ / Lưu + pill ✨ câu tự nhiên (giữ).
- **Khối "Tùy chọn nâng cao"** (collapse): âm/dương, lặp (đủ 8 preset + tùy chỉnh + âm — giữ nguyên service), nhiều mốc nhắc, danh mục, địa điểm, ghi chú.
- Sự kiện có sẵn dữ liệu nâng cao → khối nâng cao tự mở khi sửa.
- Bảo toàn 100% hành vi hiện có: mẫu (chips), banner trùng lịch, undo toast.

### 4.6 Smart Planner (màn 6) — Phase F
Input câu tự nhiên → chips trích xuất (việc/thời lượng/hạn/cấm) → **3 phương án** (Cân bằng ⚖️ khuyến nghị / Deadline ⏰ / Tập trung 🎯) mỗi phương án có phần "vì sao" + danh sách khối giờ đề xuất → nút "Chỉnh trước khi áp dụng" + "Áp N khối". Khối "Chưa xếp được" + lý do + gợi ý thay thế. **Không ghi DB trước khi bấm Áp**; áp qua createEvent + undo. Footer minh bạch: "phân tích cục bộ, không cloud AI".

### 4.7 Notebook (màn 7) — Phase D
Cấu trúc 2 cấp (Sổ → ghi chú) + chips lọc (Tất cả/📌 Ghim/⭐ Yêu thích/🗄️ Lưu trữ/🗑️ Thùng rác) + thẻ Tags + tìm kiếm toàn văn. Ghi chú hiện: tiêu đề, trạng thái sync (Đang lưu…/Đã lưu), liên kết 🔗 (sự kiện/việc/hồ sơ). FAB menu 2 loại (trống/checklist). Editor: heading, bold/italic, list, checklist, link — textarea + toolbar nhẹ, **không thư viện nặng**; autosave vài giây + draft recovery appMetadata; xung đột 2 thiết bị → dialog giữ bản cũ/mới.

### 4.8 Sổ hạn giấy tờ (màn 8) — Phase E
Chips 3 nhóm + loại tự tạo. Card hồ sơ: tên, chủ sở hữu, hạn, mã che `***`, chuỗi chip **mốc nhắc** (90/30/7/1/đến hạn + tắt từng mốc), trạng thái tự tính (Còn hạn/Sắp hết hạn/Đến hạn/Đã hết hạn/Đang gia hạn/Đã gia hạn/Đã lưu trữ), 3 nút nhanh Gia hạn / Tạo sự kiện / Tạo việc (chống trùng). Card **bảo dưỡng phương tiện**: meter km hiện tại / km còn / ngày còn, nhắc "điều kiện nào đến trước" (ngày ∨ km), lịch sử lần bảo dưỡng gần nhất. Card lịch sử gia hạn (chu kỳ cũ → mới). Dashboard card "Sắp hết hạn" (§7.8) lọc 3 mức cảnh báo.

### 4.9 Smart Capture (màn 9) — Phase G
Ô chụp/chọn ảnh → OCR Tesseract.js **lazy-load** → kết quả text + chips ngày/giờ/địa điểm/tiêu đề → 4 nút đề xuất đích (Sự kiện/Việc/Ghi chú/Giấy tờ) → form chỉnh → Xác nhận. Không tự lưu; ảnh gốc ≤5MB lưu cục bộ + nhãn "chưa đồng bộ tệp".

### 4.10 Life Timeline (màn 10) — Phase H
Card "Kỷ niệm sắp tới" (lặp âm/dương qua Lunar Engine) + dòng mốc đứng dọc (mốc vàng = kỷ niệm), thống kê chips. Trang riêng `#/life` — không trùng Agenda.

### 4.11 Trung tâm đồng bộ (màn 11) — Phase C
Trang `#/sync` tập hợp trạng thái: RT đa thiết bị (thiết bị + thời gian + nút Đồng bộ ngay), Cloud backup (bản gần nhất, đếm bản lưu tay, dung lượng text + tệp cục bộ), Google Calendar/Tasks, Data Doctor. Không thêm hệ thống sync mới — chỉ UI tổng hợp service có sẵn.

### 4.12 Cài đặt (màn 12)
Chia **Cơ bản** (Giao diện: chủ đề/màu/cỡ chữ/ngôn ngữ; Lịch & giờ: âm lịch/tuần bắt đầu/giờ làm việc/tô mờ/múi giờ; Thông báo & năng suất: nhắc/Pomodoro; Trang chủ tùy chỉnh khối) và **Nâng cao** (thu gọn — Google/Firebase/Đồng bộ đa thiết bị/Sao lưu/Backup-Restore/Chẩn đoán/Data Doctor — giữ nguyên hiện trạng 0.11.0).

## 5. Điều hướng

- **5 tab chính giữ nguyên:** Home | Lịch | Việc | Agenda | Cài đặt.
- 4 phân hệ mới + Sync center: **trang riêng** vào từ Dashboard Quick Access/Upcoming + nhóm Tiện ích (Cài đặt). FAB mở **menu 4 loại** (Sự kiện/Việc/Ghi chú/Giấy tờ) — bấm nền ngoài để đóng, giữ shortcut mở thẳng editor khi cần (PWA shortcut `?new=1` vẫn đúng).

## 6. Hiệu năng & ràng buộc (§XV)

- Không tăng initial bundle: prototype thuần HTML tĩnh; khi áp code chỉ dùng CSS có sẵn + component mới nhỏ; OCR/planner code-split.
- Mọi màn có Light/Dark/VI/EN/cỡ chữ/offline/sync-state/error-handling.
- Màn hình nào cần dữ liệu mới (Notebook/Docs/Timeline) hiển thị rỗng đẹp (Empty State) khi chưa có Phase D/E/H.

## 7. Tiêu chí ND duyệt prototype

1. Đúng 12 màn + Light/Dark mobile 390px.
2. Phong cách cobalt minimalist đạt ý ND (màu/đậm nhạt/bo góc/chữ).
3. Dashboard 8 khối + khả năng tùy chỉnh khối.
4. Editor progressive disclosure đúng ý.
5. Giữ nguyên mọi thao tác cũ (không thay đổi cử chỉ).

ND chỉnh nhận xét trực tiếp (góp ý từng màn), Agent cập nhật prototype rồi mới bắt đầu Phase C áp vào app.
