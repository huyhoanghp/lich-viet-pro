/**
 * i18n — tiếng Việt (mặc định).
 * Tất cả text UI đi qua đây, KHÔNG hardcode trong component (doc XII.7).
 */
export const vi = {
  'app.name': 'Lịch Việt Pro',
  'app.tagline': 'Lịch chuyên nghiệp · Dương & Âm',

  'nav.home': 'Home',
  'nav.calendar': 'Lịch',
  'nav.tasks': 'Việc',
  'nav.agenda': 'Agenda',
  'nav.settings': 'Cài đặt',

  'header.settings': 'Cài đặt',
  'header.search': 'Tìm kiếm',

  'dashboard.today': 'Hôm nay',
  'dashboard.upcoming': 'Sắp tới',
  'dashboard.tasksToday': 'Công việc hôm nay',
  'dashboard.upcomingHolidays': 'Lễ sắp tới',
  'dashboard.noEvents': 'Không có sự kiện nào hôm nay',
  'dashboard.allDay': 'Cả ngày',
  'dashboard.syncSynced': 'Đã đồng bộ',
  'dashboard.syncPending': 'Chưa đồng bộ',
  'dashboard.syncOffline': 'Ngoại tuyến',
  'dashboard.syncLocalOnly': 'Chỉ lưu trên máy',
  'dashboard.localOnlyNote':
    'Phase 1: ứng dụng lưu dữ liệu cục bộ (local-first). Tạo sự kiện và đồng bộ Google sẽ có ở Phase 3–4.',

  'comingSoon.title': 'Sắp ra mắt',
  'comingSoon.phase1': 'Tính năng này chưa được triển khai trong Phase 1.',
  'comingSoon.calendarPhase2':
    'Chế độ xem lịch đầy đủ (Ngày/Tuần/Tháng/Năm) sẽ có ở Phase 2 cùng Lịch âm Việt Nam.',
  'comingSoon.tasksPhase3': 'Quản lý công việc sẽ có ở Phase 3.',
  'comingSoon.agendaPhase3': 'Danh sách Agenda sẽ có ở Phase 3.',

  'settings.title': 'Cài đặt',
  'settings.group.general': 'Chung',
  'settings.group.lunar': 'Lịch âm',
  'settings.group.data': 'Dữ liệu',
  'settings.group.about': 'Giới thiệu',
  'settings.group.google': 'Google Calendar',

  'settings.language': 'Ngôn ngữ',
  'settings.language.vi': 'Tiếng Việt',
  'settings.language.en': 'English',
  'settings.theme': 'Giao diện',
  'settings.theme.light': 'Sáng',
  'settings.theme.dark': 'Tối',
  'settings.theme.system': 'Hệ thống',
  'settings.primaryColor': 'Màu chủ đạo',
  'settings.fontSize': 'Cỡ chữ',
  'settings.fontSize.small': 'Nhỏ',
  'settings.fontSize.medium': 'Vừa',
  'settings.fontSize.large': 'Lớn',
  'settings.weekStart': 'Ngày đầu tuần',
  'settings.weekStart.monday': 'Thứ Hai',
  'settings.weekStart.sunday': 'Chủ Nhật',
  'settings.timeFormat': 'Định dạng giờ',
  'settings.timeFormat.12h': '12 giờ',
  'settings.timeFormat.24h': '24 giờ',
  'settings.timezone': 'Múi giờ',
  'settings.timezoneNote': 'Mặc định: Asia/Ho_Chi_Minh (UTC+7)',

  'settings.showLunar': 'Hiện ngày âm',
  'settings.showCanChi': 'Hiện Can Chi',
  'settings.showTietKhi': 'Hiện tiết khí',
  'settings.showHolidays': 'Nhấn mạnh ngày lễ',
  'settings.showWeekNumbers': 'Hiện số tuần',

  'settings.googlePhase4':
    'Kết nối Google Calendar hai chiều sẽ được cấu hình ở Phase 4. Ứng dụng không cần Google để dùng lịch cục bộ.',
  'settings.googleStatus': 'Trạng thái',
  'settings.googleNotConnected': 'Chưa kết nối',

  'settings.backupNow': 'Sao lưu ngay',
  'settings.restore': 'Khôi phục từ bản sao',
  'settings.backupNote':
    'Backup tạo file JSON trên thiết bị của bạn. Không có dữ liệu nào được gửi lên internet.',

  'backup.downloaded': 'Đã tải bản sao lưu',
  'backup.downloadFailed': 'Tạo bản sao lưu thất bại',
  'backup.selectFile': 'Chọn file backup (.json)',
  'backup.validating': 'Đang kiểm tra…',
  'backup.confirmTitle': 'Khôi phục dữ liệu?',
  'backup.confirmBody':
    'Khôi phục sẽ THAY THẾ toàn bộ dữ liệu hiện tại bằng nội dung file backup. Hành động này không thể hoàn tác.',
  'backup.fileInfo': 'Tạo lúc: {time} · Schema v{version} · {count} bản ghi',
  'backup.confirmRestore': 'Khôi phục',
  'backup.cancel': 'Hủy',
  'backup.restored': 'Đã khôi phục {count} bản ghi',
  'backup.restoreFailed': 'Khôi phục thất bại: {reason}',
  'backup.chooseFile': 'Chọn file…',

  'update.available': 'Có bản cập nhật mới',
  'update.note': 'Khởi động lại để dùng phiên bản mới. Dữ liệu của bạn được giữ nguyên.',
  'update.reload': 'Tải lại',
  'update.dismiss': 'Để sau',

  'about.version': 'Phiên bản',
  'about.phase': 'Giai đoạn phát triển',
  'about.phaseValue': 'Phase 1 — PWA Foundation',
  'about.offline': 'Hoạt động offline',
  'about.offlineValue': 'Có — dữ liệu lưu trên thiết bị',
  'about.google': 'Google Calendar',
  'about.googleValue': 'Phase 4',

  'common.on': 'Bật',
  'common.off': 'Tắt',
  'common.error': 'Lỗi',
} as const;

export type TranslationKey = keyof typeof vi;
