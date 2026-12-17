# DASHBOARD REDESIGN — LỊCH VIỆT PRO (v2.4.0, LOG #065)

**Đặc tả gốc:** Nang_cap_Prompt_V2.md §6 (Phase 3–4). **Kết quả:** chọn Phương án A — Today-first, đã triển khai thật trong React.

## 1. Hai phương án đã so sánh

Prototype tương tác: `design/dashboard_redesign_preview.html` (mở bằng trình duyệt — đổi A/B, sáng/tối, dữ liệu ít/nhiều).

| | A — Today-first | B — Productivity Command Center |
|---|---|---|
| Trọng tâm | Hôm nay: sự kiện, việc, cảnh báo, thời gian trống | Tiến độ, năng suất, kế hoạch |
| Ưu điểm | Trả lời trực tiếp 5 câu hỏi §6.2; phù hợp trợ lý đời sống hằng ngày; người dùng phổ thông hiểu ngay | Mạnh cho power-user theo dõi năng suất |
| Nhược điểm | Ít "wow" về chỉ số | Buổi sáng chỉ số chưa giúp hành động ngay; lệch tôn giáo mục tiêu app |
| Rủi ro triển khai | Thấp — giữ kiến trúc khối + toggle | Cao — phải thêm hệ số liệu mới (thiếu cơ sở → vi phạm §X "không tạo dữ liệu giả") |

**Chốt A.** Lý do đầy đủ trong UX_AUDIT §6.

## 2. Kiến trúc mới (từ trên xuống)

1. **Header thông minh:** lời chào theo buổi + ngày dương + ngày âm + Can-Chi + **sync-dot** (xanh=đã đồng bộ, vàng=chờ đẩy, xám=chưa kết nối; bấm → Cài đặt) + nút tìm kiếm.
2. **Overview 4 ô bấm được** (v2.3.1): Sự kiện→Lịch, Việc→Tasks, Đã xếp→Agenda, Còn trống→Tiện ích.
3. **Hero 3 trạng thái** (luôn có nội dung khi khối bật):
   - Đang diễn ra: viền sáng + "Đang diễn ra" + giờ kết thúc + đếm ngược;
   - Sắp tới: như cũ;
   - **Trống:** "🌤️ Lịch hôm nay đang trống" + số giờ trống + nút "Xem lịch rảnh" → Tiện ích.
4. **⚠️ Cần xử lý (MỚI — luôn hiện khi có mục, không cho ẩn §6.6):** gộp việc quá hạn (sev 3, "Quá hạn n ngày"), việc hạn hôm nay ưu tiên non-low (sev 2, "Hạn hôm nay"), giấy tờ hết hạn/đến hạn/còn n ngày, bảo dưỡng quá hạn/sắp đến. Sort severity giảm dần, max 5. Bấm → đúng module (Tasks / hồ sơ Docs). Sev-dot màu trước tiêu đề + chip mức.
5. **Dòng thời gian hôm nay:** phân biệt **past** (mờ 55%) / **now** (giờ primary đậm + viền + badge "Đang diễn ra") / future; cap 10 + "+n sự kiện khác — xem trong Agenda".
6. **Việc ưu tiên** (giữ): top 3 theo priority + due.
7. **Sắp tới (gộp):** lễ/tết + kỷ niệm 1 card, sort theo ngày, max 6; toggle 'upcoming'/'milestones' vẫn kiểm soát từng nguồn.
8. **Truy cập nhanh:** 4 chính (Planner, Sổ hạn, Capture, Timeline) + nút "⋯ Xem tất cả" mở thêm (Việc, Ghi chú, Tiện ích, Cài đặt) — không trùng FAB (đã bỏ ô "tạo sự kiện").
9. **Năng suất** (giữ): pomodoro + focus + tiến độ ngày.
10. **Tiết khí** (giữ, toggle riêng).

**Loại bỏ khỏi Home:** card "Sắp hết hạn" riêng (nhập vào Cần xử lý), card "Kỷ niệm" riêng (nhập vào Sắp tới), ô Quick Access trùng FAB.

## 3. Ba trạng thái dữ liệu (§6.7)

| Trạng thái | Hành vi | Bằng chứng |
|---|---|---|
| Ít dữ liệu (0 event) | Hero trống + gợi ý; Timeline empty state; Cần xử lý tự ẩn khi không có mục | pw-pro19 DASH-03 |
| Bình thường (3-5 event) | Toàn bộ khối | after-390-light.png |
| Nhiều (20 events, 10 docs, nhiều kỷ niệm) | Timeline cap 10 + "+n khác"; Alerts cap 5; Sắp tới cap 6 — không vỡ trang | pw-pro19 DASH-11, after-430-light.png |

## 4. Kỹ thuật

- Logic thuần mới trong `dashboardLogic.ts`: `timelineStateOf`, `alertsOf`, `mergeUpcoming` — **8 unit test mới DASH-A01..08** (tổng 356/356).
- CSS namespace: `.hero-empty`, `.sync-dot`, `.sev-dot`, `.tl-item.past/.now`, `.tl-more`, `.qa-more` — không tái sử dụng class chung (bài học 76).
- Toggle: bỏ row 'docs' khỏi Cài đặt → Trang chủ (cảnh báo luôn hiện); giữ 9 khối còn lại + 'tietkhi'.
- E2E: `scripts/pw-pro19.cjs` 11/11 (DASH-01..11: header/hero/empty/overview-nav/alerts/timeline-states/QA expand/upcoming gộp/toggle ẩn–hiện/20-events/dark); patch pw-pro13 + pw-pro17 theo testid mới.
- Ảnh trước/sau: `artifacts/dashboard-audit/before-*.png` / `after-*.png` (light 360/390/430, dark 390, huge font).
