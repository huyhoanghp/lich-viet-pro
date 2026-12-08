import type { vi } from './vi';

/**
 * i18n — English. Keys must mirror vi.ts exactly.
 */
export const en: Record<keyof typeof vi, string> = {
  'app.name': 'Lich Viet Pro',
  'app.tagline': 'Professional Calendar · Solar & Lunar',

  'nav.home': 'Home',
  'nav.calendar': 'Calendar',
  'nav.tasks': 'Tasks',
  'nav.agenda': 'Agenda',
  'nav.settings': 'Settings',

  'header.settings': 'Settings',
  'header.search': 'Search',

  'dashboard.today': 'Today',
  'dashboard.upcoming': 'Upcoming',
  'dashboard.tasksToday': "Today's tasks",
  'dashboard.upcomingHolidays': 'Upcoming holidays',
  'dashboard.noEvents': 'No events today',
  'dashboard.allDay': 'All day',
  'dashboard.syncSynced': 'Synced',
  'dashboard.syncPending': 'Pending',
  'dashboard.syncOffline': 'Offline',
  'dashboard.syncLocalOnly': 'Local only',
  'dashboard.localOnlyNote':
    'Phase 1: the app stores data locally (local-first). Event creation and Google sync arrive in Phase 3–4.',

  'comingSoon.title': 'Coming soon',
  'comingSoon.phase1': 'This feature is not implemented in Phase 1 yet.',
  'comingSoon.calendarPhase2':
    'Full calendar views (Day/Week/Month/Year) arrive in Phase 2 together with the Vietnamese lunar calendar.',
  'comingSoon.tasksPhase3': 'Task management arrives in Phase 3.',
  'comingSoon.agendaPhase3': 'The Agenda view arrives in Phase 3.',

  'settings.title': 'Settings',
  'settings.group.general': 'General',
  'settings.group.lunar': 'Lunar calendar',
  'settings.group.data': 'Data',
  'settings.group.about': 'About',
  'settings.group.google': 'Google Calendar',

  'settings.language': 'Language',
  'settings.language.vi': 'Tiếng Việt',
  'settings.language.en': 'English',
  'settings.theme': 'Theme',
  'settings.theme.light': 'Light',
  'settings.theme.dark': 'Dark',
  'settings.theme.system': 'System',
  'settings.primaryColor': 'Primary color',
  'settings.fontSize': 'Font size',
  'settings.fontSize.small': 'Small',
  'settings.fontSize.medium': 'Medium',
  'settings.fontSize.large': 'Large',
  'settings.weekStart': 'Week starts on',
  'settings.weekStart.monday': 'Monday',
  'settings.weekStart.sunday': 'Sunday',
  'settings.timeFormat': 'Time format',
  'settings.timeFormat.12h': '12-hour',
  'settings.timeFormat.24h': '24-hour',
  'settings.timezone': 'Time zone',
  'settings.timezoneNote': 'Default: Asia/Ho_Chi_Minh (UTC+7)',

  'settings.showLunar': 'Show lunar dates',
  'settings.showCanChi': 'Show Can Chi',
  'settings.showTietKhi': 'Show solar terms',
  'settings.showHolidays': 'Highlight holidays',
  'settings.showWeekNumbers': 'Show week numbers',

  'settings.googlePhase4':
    'Google Calendar two-way sync will be configured in Phase 4. Google sign-in is not required to use the local calendar.',
  'settings.googleStatus': 'Status',
  'settings.googleNotConnected': 'Not connected',

  'settings.backupNow': 'Back up now',
  'settings.restore': 'Restore from backup',
  'settings.backupNote':
    'Backups create a JSON file on your device. No data is sent to the internet.',

  'backup.downloaded': 'Backup downloaded',
  'backup.downloadFailed': 'Backup failed',
  'backup.selectFile': 'Select backup file (.json)',
  'backup.validating': 'Validating…',
  'backup.confirmTitle': 'Restore data?',
  'backup.confirmBody':
    'Restoring will REPLACE all current data with the backup file contents. This cannot be undone.',
  'backup.fileInfo': 'Created: {time} · Schema v{version} · {count} records',
  'backup.confirmRestore': 'Restore',
  'backup.cancel': 'Cancel',
  'backup.restored': 'Restored {count} records',
  'backup.restoreFailed': 'Restore failed: {reason}',
  'backup.chooseFile': 'Choose file…',

  'update.available': 'Update available',
  'update.note': 'Reload to use the new version. Your data is kept.',
  'update.reload': 'Reload',
  'update.dismiss': 'Later',

  'about.version': 'Version',
  'about.phase': 'Development phase',
  'about.phaseValue': 'Phase 1 — PWA Foundation',
  'about.offline': 'Offline support',
  'about.offlineValue': 'Yes — data stored on device',
  'about.google': 'Google Calendar',
  'about.googleValue': 'Phase 4',

  'common.on': 'On',
  'common.off': 'Off',
  'common.error': 'Error',
};
