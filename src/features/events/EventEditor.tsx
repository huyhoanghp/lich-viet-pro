import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../../db/db';
import type { EventCategory, EventTemplate } from '../../db/types';
import { useI18n, type TranslationKey } from '../../i18n';
import {
  createEvent,
  updateEvent,
  getEventById,
  findConflicts,
  type EventConflict,
  type EventInput,
} from './eventService';
import { deleteTemplate, listTemplates } from './eventTemplates';
import { nextEndAfterStartChange } from './editorTime';
import { parseLunarRule, expandLunarRule } from '../../engines/recurrence/lunar';
import { parseSolarRule, type SolarRule } from '../../engines/recurrence/solar';
import { solar2Lunar } from '../../engines/lunar';
import { safeFormatDate } from '../tools/convertUtils';
import { parseNaturalEvent } from '../natural/naturalInput';
import { PickerSheet, PickerButton, type PickerOption } from '../../components/PickerSheet';

export interface EditingTarget {
  eventId: string;
  /** Bắt buộc khi sửa một occurrence của chuỗi */
  occurrenceDate: string | null;
  scope: 'single' | 'series';
}

interface EventEditorProps {
  open: boolean;
  /** Ngày gợi ý khi tạo mới */
  initialDate: Date | null;
  /** 10#6 (LOG #050): khung giờ khởi tạo khi tạo nhanh từ lưới trống */
  initialSlot?: { start: string; end: string } | null;
  editing: EditingTarget | null;
  onClose: () => void;
}

const COLORS = ['#2563EB', '#059669', '#EA580C', '#7C3AED', '#DC2626', '#0D9488'];

interface TemplateDef {
  id: string;
  labelKey: TranslationKey;
  apply: () => Partial<{
    title: string;
    calendarKind: 'solar' | 'lunar';
    lunarRepeat: 'none' | 'yearly' | 'monthly';
    preset: RepeatPreset;
    reminders: number[];
    day30: 'last_day' | 'skip';
  }>;
}

const TEMPLATES: TemplateDef[] = [
  {
    id: 'birthday',
    labelKey: 'template.birthdayLunar',
    apply: () => ({ title: '', calendarKind: 'lunar', lunarRepeat: 'yearly', reminders: [1440] }),
  },
  {
    id: 'gio',
    labelKey: 'template.gioLunar',
    apply: () => ({
      title: '',
      calendarKind: 'lunar',
      lunarRepeat: 'yearly',
      reminders: [1440],
      day30: 'last_day',
    }),
  },
  {
    id: 'meeting',
    labelKey: 'template.meetingWeekly',
    apply: () => ({ title: '', calendarKind: 'solar', preset: 'weekly', reminders: [15] }),
  },
  {
    id: 'doctor',
    labelKey: 'template.appointment',
    apply: () => ({ title: '', calendarKind: 'solar', preset: 'once', reminders: [60, 1440] }),
  },
];

const REMINDER_OPTIONS: Array<{ minutes: number; labelKey: TranslationKey }> = [
  { minutes: 0, labelKey: 'event.reminderAtTime' },
  { minutes: 5, labelKey: 'event.reminderMin5' },
  { minutes: 10, labelKey: 'event.reminderMin10' },
  { minutes: 15, labelKey: 'event.reminderMin15' },
  { minutes: 30, labelKey: 'event.reminderMin30' },
  { minutes: 60, labelKey: 'event.reminderHour1' },
  { minutes: 120, labelKey: 'event.reminderHour2' },
  { minutes: 1440, labelKey: 'event.reminderDay1' },
  { minutes: 2880, labelKey: 'event.reminderDay2' },
  { minutes: 4320, labelKey: 'event.reminderDay3' },
  // 9A (LOG #045): nhắc trước 1 tuần — hữu ích cho giỗ/đám cưới âm lịch
  { minutes: 10080, labelKey: 'event.reminderWeek1' },
];

type RepeatPreset = 'once' | 'daily' | 'weekdays' | 'weekly' | 'monthlyNth' | 'monthlyDate' | 'yearly' | 'custom';
type CustomFreq = 'daily' | 'weekly' | 'monthly' | 'yearly';
type EndMode = 'never' | 'until' | 'count';

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** "YYYY-MM-DD" → Date (null nếu sai) — dùng khi đồng bộ ngày âm từ ngày dương. */
function parseIsoSafe(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

interface FormState {
  title: string;
  allDay: boolean;
  calendarKind: 'solar' | 'lunar';
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  lunarDay: number;
  lunarMonth: number;
  lunarLeap: boolean;
  preset: RepeatPreset;
  customFreq: CustomFreq;
  interval: number;
  byDay: number[];
  monthlyNth: number;
  endMode: EndMode;
  until: string;
  count: number;
  lunarRepeat: 'none' | 'yearly' | 'monthly' | 'everyNMonths';
  lunarInterval: number;
  lunarLeapPolicy: 'regular_only' | 'leap_only' | 'both';
  day30: 'last_day' | 'skip';
  reminders: number[];
  customReminder: string;
  color: string | null;
  categoryId: string | null;
  location: string;
  notes: string;
}

function initialForm(date: Date | null, slot?: { start: string; end: string } | null): FormState {
  const d = date ?? new Date();
  const l = solar2Lunar(d.getDate(), d.getMonth() + 1, d.getFullYear());
  return {
    title: '',
    allDay: false,
    calendarKind: 'solar',
    startDate: isoOf(d),
    startTime: slot?.start ?? '09:00',
    endDate: isoOf(d),
    endTime: slot?.end ?? '10:00',
    /** LOG #039-3: ngày âm khởi tạo TỪ ngày dương đã chọn (không cứng 1/tháng dương). */
    lunarDay: l.day || 1,
    lunarMonth: l.month || d.getMonth() + 1,
    lunarLeap: l.isLeapMonth,
    preset: 'once',
    customFreq: 'daily',
    interval: 1,
    byDay: [],
    monthlyNth: 1,
    endMode: 'never',
    until: '',
    count: 10,
    lunarRepeat: 'none',
    lunarInterval: 2,
    lunarLeapPolicy: 'regular_only',
    day30: 'last_day',
    reminders: [15],
    customReminder: '',
    color: null,
    categoryId: null,
    location: '',
    notes: '',
  };
}

/** Tính quy tắc hiện tại thuộc preset nào (khi sửa chuỗi có sẵn). */
function presetOfRule(rule: SolarRule, anchor: Date): RepeatPreset {
  if (rule.until || rule.count) return 'custom';
  switch (rule.freq) {
    case 'daily':
      return rule.interval === 1 ? 'daily' : 'custom';
    case 'weekly': {
      const byDays = rule.byDay ?? [anchor.getDay()];
      if (rule.interval === 1 && byDays.length === 5 && [1, 2, 3, 4, 5].every((d) => byDays.includes(d))) return 'weekdays';
      if (rule.interval === 1 && byDays.length === 1 && byDays[0] === anchor.getDay()) return 'weekly';
      return 'custom';
    }
    case 'monthly':
      if (rule.monthlyMode === 'nthWeekday') return rule.interval === 1 ? 'monthlyNth' : 'custom';
      return rule.interval === 1 ? 'monthlyDate' : 'custom';
    case 'yearly':
      return rule.interval === 1 ? 'yearly' : 'custom';
  }
}

/** nth weekday của ngày anchor (1–4, 5=tuần cuối). */
function nthOfWeek(d: Date): number {
  const day = d.getDate();
  const nth = Math.ceil(day / 7);
  if (nth <= 4) return nth;
  // Ngày thuộc tuần thứ 5 → kiểm tra có phải tuần cuối của weekday đó không
  const lastOfMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return day + 7 > lastOfMonth ? 5 : 4;
}

export function EventEditor({ open, initialDate, initialSlot, editing, onClose }: EventEditorProps): React.JSX.Element | null {
  const { t, language } = useI18n();
  const [form, setForm] = useState<FormState>(() => initialForm(initialDate, initialSlot));
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [picker, setPicker] = useState<null | 'category' | 'repeat' | 'customFreq' | 'monthlyNth' | 'endMode' | 'lunarRepeat' | 'leapPolicy' | 'day30'>(null);
  const [conflicts, setConflicts] = useState<EventConflict[]>([]);
  // Phase C (LOG #056) — Progressive Disclosure §4.4: mặc định thu gọn phần nâng
  // cao khi TẠO MỚI; tự mở khi SỬA (editing !== null).
  const [advOpen, setAdvOpen] = useState<boolean>(() => editing !== null);
  // Phase C — chống "ghost click": tap tạo nhanh (quick create) mở sheet ngay
  // trong pointerup; cú click do chính cú tap sinh dispatch SAU đó — nếu rơi
  // vào backdrop (sheet còn đang animation trượt lên) → sheet tự đóng. Guard:
  // bỏ qua click backdrop trong 350ms đầu sau khi mở.
  const openedAtRef = useRef(0);
  useEffect(() => {
    if (open) openedAtRef.current = performance.now();
  }, [open]);
  // 8.9 mẫu ND tự tạo — nạp khi mở editor tạo mới
  const [userTemplates, setUserTemplates] = useState<EventTemplate[]>([]);
  useEffect(() => {
    if (!open || editing) return;
    void listTemplates().then(setUserTemplates);
  }, [open, editing]);

  // 8.7 phát hiện lịch trùng — chỉ cảnh báo, không chặn lưu (§13.3)
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        const list = await findConflicts(
          form.startDate,
          form.endDate || form.startDate,
          form.allDay,
          editing?.eventId ?? undefined,
        );
        if (!cancelled) setConflicts(list);
      })();
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, form.startDate, form.endDate, form.startTime, form.endTime, form.allDay, editing?.eventId]);

  useEffect(() => {
    if (!open) return;
    void db.eventCategories.toArray().then(setCategories);
    if (editing) {
      void (async () => {
        const ev = await getEventById(editing.eventId);
        if (!ev) return;
        const raw = ev.start.slice(0, 10);
        const parsedAnchor = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T12:00:00`) : null;
        const anchorDate = parsedAnchor && !Number.isNaN(parsedAnchor.getTime()) ? parsedAnchor : new Date();
        const base = initialForm(anchorDate);
        const next: FormState = {
          ...base,
          title: ev.title,
          allDay: ev.allDay,
          startDate: ev.start.slice(0, 10),
          startTime: ev.allDay ? base.startTime : ev.start.slice(11, 16),
          endDate: ev.end.slice(0, 10),
          endTime: ev.allDay ? base.endTime : ev.end.slice(11, 16),
          reminders: [...ev.reminders],
          color: ev.color,
          categoryId: ev.categoryId,
          location: ev.location ?? '',
          notes: ev.notes ?? '',
        };
        if (ev.seriesId) {
          const series = await db.eventSeries.get(ev.seriesId);
          if (series) {
            if (series.ruleType === 'solar') {
              const rule = parseSolarRule(series.rule);
              if (rule) {
                next.preset = presetOfRule(rule, anchorDate);
                next.customFreq = rule.freq;
                next.interval = rule.interval;
                next.byDay = rule.byDay ? [...rule.byDay] : [];
                next.monthlyNth = rule.nthWeek ?? nthOfWeek(anchorDate);
                next.endMode = rule.until ? 'until' : rule.count ? 'count' : 'never';
                next.until = rule.until ?? '';
                next.count = rule.count ?? 10;
              }
            } else if (series.ruleType === 'lunar') {
              const rule = parseLunarRule(series.rule);
              if (rule) {
                next.calendarKind = 'lunar';
                next.lunarDay = rule.lunarDay;
                next.lunarMonth = rule.lunarMonth;
                next.lunarLeap = rule.isLeapMonth;
                next.lunarRepeat = rule.repeat;
                next.lunarInterval = Math.max(1, rule.intervalMonths ?? 1);
                next.lunarLeapPolicy = rule.leapMonthPolicy;
                next.day30 = rule.day30Policy;
              }
            }
          }
        }
        setForm(next);
      })();
    } else {
      // Reset form khi mở editor mới (effect "khi mở hộp thoại")
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm(initialForm(initialDate, initialSlot));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing?.eventId]);

  const patch = (p: Partial<FormState>): void => {
    setError(null);
    setForm((f) => ({ ...f, ...p }));
  };

  const buildRule = (): { solarRepeat: EventInput['solarRepeat']; lunarRepeat: EventInput['lunarRepeat'] } => {
    if (form.calendarKind === 'lunar') {
      // Mốc pha cho "mỗi N tháng" — từ ngày dương đang nhập
      const anchorD = parseIsoSafe(form.startDate);
      const anchorL = anchorD
        ? solar2Lunar(anchorD.getDate(), anchorD.getMonth() + 1, anchorD.getFullYear())
        : null;
      return {
        solarRepeat: undefined,
        lunarRepeat:
          form.lunarRepeat !== 'none'
            ? {
                lunarDay: form.lunarDay,
                lunarMonth: form.lunarMonth,
                isLeapMonth: form.lunarLeap,
                leapMonthPolicy: form.lunarLeapPolicy,
                day30Policy: form.day30,
                repeat: form.lunarRepeat,
                ...(form.lunarRepeat === 'everyNMonths'
                  ? {
                      intervalMonths: Math.max(1, form.lunarInterval),
                      anchorLunarMonth: anchorL?.month ?? form.lunarMonth,
                      anchorLunarYear: anchorL?.year ?? null,
                    }
                  : {}),
              }
            : undefined,
      };
    }
    if (form.preset === 'once') return { solarRepeat: undefined, lunarRepeat: undefined };
    if (form.preset !== 'custom') {
      const dow = new Date(`${form.startDate}T12:00:00`).getDay();
      switch (form.preset) {
        case 'daily':
          return { solarRepeat: { freq: 'daily', interval: 1, until: null, count: null }, lunarRepeat: undefined };
        case 'weekdays':
          return { solarRepeat: { freq: 'weekly', interval: 1, byDay: [1, 2, 3, 4, 5], until: null, count: null }, lunarRepeat: undefined };
        case 'weekly':
          return { solarRepeat: { freq: 'weekly', interval: 1, byDay: [dow], until: null, count: null }, lunarRepeat: undefined };
        case 'monthlyNth':
          return {
            solarRepeat: { freq: 'monthly', interval: 1, byDay: [dow], monthlyMode: 'nthWeekday', nthWeek: form.monthlyNth, until: null, count: null },
            lunarRepeat: undefined,
          };
        case 'monthlyDate':
          return { solarRepeat: { freq: 'monthly', interval: 1, until: null, count: null }, lunarRepeat: undefined };
        case 'yearly':
          return { solarRepeat: { freq: 'yearly', interval: 1, until: null, count: null }, lunarRepeat: undefined };
        default:
          return { solarRepeat: undefined, lunarRepeat: undefined };
      }
    }
    // Custom
    const solarRepeat: NonNullable<EventInput['solarRepeat']> = {
      freq: form.customFreq,
      interval: Math.max(1, form.interval),
      byDay: form.customFreq === 'weekly' && form.byDay.length > 0 ? [...form.byDay] : undefined,
      monthlyMode: form.customFreq === 'monthly' && form.byDay.length === 1 ? 'nthWeekday' : undefined,
      nthWeek: form.customFreq === 'monthly' && form.byDay.length === 1 ? form.monthlyNth : undefined,
      until: form.endMode === 'until' && form.until ? form.until : null,
      count: form.endMode === 'count' ? Math.max(1, form.count) : null,
    };
    return { solarRepeat, lunarRepeat: undefined };
  };

  const buildInput = (): EventInput => {
    const { solarRepeat, lunarRepeat } = buildRule();
    const extras: number[] = form.customReminder.trim() ? [Number(form.customReminder.trim())] : [];
    return {
      title: form.title.trim(),
      startDate: form.startDate,
      startTime: form.startTime,
      endDate: form.endDate || form.startDate,
      endTime: form.endTime,
      allDay: form.allDay,
      calendarKind: form.calendarKind,
      lunarDay: form.lunarDay,
      lunarMonth: form.lunarMonth,
      lunarLeap: form.lunarLeap,
      solarRepeat,
      lunarRepeat,
      reminders: [...new Set([...form.reminders, ...extras.filter((n) => Number.isFinite(n) && n >= 0)])],
      color: form.color,
      categoryId: form.categoryId,
      location: form.location.trim() || null,
      notes: form.notes.trim() || null,
    };
  };

  const handleSave = async (): Promise<void> => {
    if (form.title.trim().length === 0) {
      setError(t('event.titleRequired'));
      return;
    }
    if (form.calendarKind === 'solar' && Number.isNaN(new Date(`${form.startDate}T12:00:00`).getTime())) {
      setError(t('event.dateInvalid'));
      return;
    }
    setSaving(true);
    try {
      const input = buildInput();
      if (editing) {
        await updateEvent(
          editing.eventId,
          input,
          { mode: editing.scope, occurrenceDate: editing.occurrenceDate ?? undefined },
        );
      } else {
        await createEvent(input);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const isLunar = form.calendarKind === 'lunar';
  const startDate = useMemo(() => new Date(`${form.startDate}T12:00:00`), [form.startDate]);
  const locale = useMemo(() => (language === 'vi' ? 'vi-VN' : 'en-US'), [language]);

  /* 8.13 câu tự nhiên: chỉ gợi ý khi KHÔNG đang sửa sự kiện cũ (tránh ghi đè vô ý). */
  const natural = useMemo(
    (): ReturnType<typeof parseNaturalEvent> | null =>
      !editing && form.title.trim().length >= 4 ? parseNaturalEvent(form.title) : null,
    [editing, form.title],
  );
  const naturalDetail = natural
    ? `${safeFormatDate(new Date(`${natural.startDate}T12:00:00`), locale, { day: '2-digit', month: '2-digit' })}${natural.allDay ? '' : ` · ${natural.startTime}${natural.startTime !== natural.endTime ? `–${natural.endTime}` : ''}`}`
    : '';
  const applyNatural = (): void => {
    if (!natural?.matched) return;
    patch({
      title: natural.title,
      startDate: natural.startDate,
      endDate: natural.endDate,
      startTime: natural.startTime,
      endTime: natural.endTime,
      allDay: natural.allDay,
    });
  };

  const weekdayName = useCallback(
    (dow: number): string => new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(new Date(2024, 0, 7 + dow)),
    [locale],
  );
  const weekdayShort = useCallback(
    (dow: number): string => new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(new Date(2024, 0, 7 + dow)),
    [locale],
  );

  const applyTemplate = (tpl: TemplateDef): void => {
    patch({ ...initialForm(initialDate), ...tpl.apply() } as Partial<FormState>);
  };

  /** 8.9: áp mẫu ND tự tạo — giữ ngày đang chọn, nạp nội dung từ mẫu. */
  const applyUserTemplate = (tpl: EventTemplate): void => {
    patch({
      title: tpl.title,
      allDay: tpl.allDay,
      startTime: tpl.startTime,
      endTime: tpl.endTime,
      reminders: [...tpl.reminders],
      color: tpl.color,
      categoryId: tpl.categoryId,
      location: tpl.location ?? '',
      notes: tpl.notes ?? '',
    });
  };

  const removeUserTemplate = async (id: string): Promise<void> => {
    await deleteTemplate(id);
    setUserTemplates((list) => list.filter((t) => t.id !== id));
  };

  /** Key tần suất tùy chỉnh (customFreqDay/Week/Month/Year — tránh dựng key sai). */
  const freqKey = (freq: FormState['customFreq']): TranslationKey =>
    freq === 'daily' ? 'event.customFreqDay' : freq === 'weekly' ? 'event.customFreqWeek' : freq === 'monthly' ? 'event.customFreqMonth' : 'event.customFreqYear';

  // Tóm tắt quy tắc tùy chỉnh — dùng chung cho label picker + dòng tóm tắt
  const customSummary = useMemo((): string => {
    const every = Math.max(1, form.interval);
    switch (form.customFreq) {
      case 'daily':
        return t('event.repeatSummaryDaily', { n: every });
      case 'weekly':
        return t('event.repeatSummaryWeekly', {
          n: every,
          days: form.byDay.length > 0 ? form.byDay.map(weekdayName).join(', ') : weekdayName(startDate.getDay()),
        });
      case 'monthly':
        return form.byDay.length === 1
          ? t('event.repeatSummaryMonthlyNth', {
              n: every,
              nth: t(`event.nth${Math.min(5, form.monthlyNth)}` as TranslationKey),
              day: weekdayName(form.byDay[0] as number),
            })
          : t('event.repeatSummaryMonthlyDate', { n: every, day: startDate.getDate() });
      case 'yearly':
        return t('event.repeatSummaryYearly', {
          n: every,
          date: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(startDate),
        });
    }
  }, [form, startDate, t, locale, weekdayName]);

  // Preview lần lặp tới (chỉ lịch âm, repeat != none) — LOG #039-4
  const lunarNext = useMemo((): string | null => {
    if (!isLunar || form.lunarRepeat === 'none') return null;
    const anchorD = parseIsoSafe(form.startDate);
    const anchorL = anchorD
      ? solar2Lunar(anchorD.getDate(), anchorD.getMonth() + 1, anchorD.getFullYear())
      : null;
    const rule = {
      lunarDay: form.lunarDay,
      lunarMonth: form.lunarMonth,
      isLeapMonth: form.lunarLeap,
      leapMonthPolicy: form.lunarLeapPolicy,
      day30Policy: form.day30,
      repeat: form.lunarRepeat,
      intervalMonths: Math.max(1, form.lunarInterval),
      anchorLunarMonth: anchorL?.month ?? form.lunarMonth,
      anchorLunarYear: anchorL?.year ?? null,
    };
    const from = new Date();
    from.setDate(from.getDate() + 1);
    const to = new Date();
    to.setDate(to.getDate() + 400);
    const next = expandLunarRule(rule, from, to)[0];
    if (!next) return null;
    const d = parseIsoSafe(next.solarDate);
    if (!d) return null;
    return safeFormatDate(d, locale, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  }, [form, isLunar, locale]);

  // Nhãn preset hiện tại
  const repeatLabel = useMemo((): string => {
    if (isLunar) {
      return form.lunarRepeat === 'none'
        ? t('event.repeatLunarNone')
        : form.lunarRepeat === 'yearly'
          ? t('event.repeatLunarYearly')
          : form.lunarRepeat === 'monthly'
            ? t('event.repeatLunarMonthly')
            : t('event.repeatLunarEveryN', { n: Math.max(1, form.lunarInterval) });
    }
    switch (form.preset) {
      case 'once':
        return t('event.repeatPreset.once');
      case 'daily':
        return t('event.repeatPreset.daily');
      case 'weekdays':
        return t('event.repeatPreset.weekdays');
      case 'weekly':
        return t('event.repeatPreset.weekly', { day: weekdayName(startDate.getDay()) });
      case 'monthlyNth': {
        const nthKey = `event.nth${Math.min(5, form.monthlyNth)}` as TranslationKey;
        return t('event.repeatPreset.monthlyNth', { nth: t(nthKey), day: weekdayName(startDate.getDay()) });
      }
      case 'monthlyDate':
        return t('event.repeatPreset.monthlyDate');
      case 'yearly':
        return t('event.repeatPreset.yearly', {
          date: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(startDate),
        });
      case 'custom':
        return `${t('event.repeatPreset.custom')} · ${customSummary}`;
    }
  }, [form, isLunar, startDate, t, locale, weekdayName, customSummary]);

  const repeatOptions: Array<PickerOption<string>> = isLunar
    ? [
        { value: 'none', label: t('event.repeatLunarNone') },
        { value: 'yearly', label: t('event.repeatLunarYearly') },
        { value: 'monthly', label: t('event.repeatLunarMonthly') },
        { value: 'everyNMonths', label: t('event.repeatLunarEveryNLabel') },
      ]
    : [
        { value: 'once', label: t('event.repeatPreset.once') },
        { value: 'daily', label: t('event.repeatPreset.daily') },
        { value: 'weekdays', label: t('event.repeatPreset.weekdays') },
        { value: 'weekly', label: t('event.repeatPreset.weekly', { day: weekdayName(startDate.getDay()) }) },
        {
          value: 'monthlyNth',
          label: t('event.repeatPreset.monthlyNth', {
            nth: t(`event.nth${Math.min(5, form.monthlyNth)}` as TranslationKey),
            day: weekdayName(startDate.getDay()),
          }),
        },
        { value: 'monthlyDate', label: t('event.repeatPreset.monthlyDate') },
        {
          value: 'yearly',
          label: t('event.repeatPreset.yearly', {
            date: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(startDate),
          }),
        },
        { value: 'custom', label: t('event.repeatPreset.custom') },
      ];

  const summary = useMemo((): string | null => {
    if (isLunar || form.preset === 'once') return null;
    if (form.preset !== 'custom') {
      switch (form.preset) {
        case 'daily':
          return t('event.repeatSummaryDaily', { n: 1 });
        case 'weekdays':
          return t('event.repeatSummaryWeekly', { n: 1, days: t('event.repeatPreset.weekdays') });
        case 'weekly':
          return t('event.repeatSummaryWeekly', { n: 1, days: weekdayName(startDate.getDay()) });
        case 'monthlyNth':
          return t('event.repeatSummaryMonthlyNth', {
            n: 1,
            nth: t(`event.nth${Math.min(5, form.monthlyNth)}` as TranslationKey),
            day: weekdayName(startDate.getDay()),
          });
        case 'monthlyDate':
          return t('event.repeatSummaryMonthlyDate', { n: 1, day: startDate.getDate() });
        case 'yearly':
          return t('event.repeatSummaryYearly', {
            n: 1,
            date: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(startDate),
          });
        default:
          return null;
      }
    }
    return customSummary;
  }, [form, isLunar, startDate, t, locale, weekdayName, customSummary]);

  if (!open) return null;

  const freqOptions: Array<PickerOption<string>> = [
    { value: 'daily', label: t('event.customFreqDay') },
    { value: 'weekly', label: t('event.customFreqWeek') },
    { value: 'monthly', label: t('event.customFreqMonth') },
    { value: 'yearly', label: t('event.customFreqYear') },
  ];

  const nthOptions: Array<PickerOption<number>> = [1, 2, 3, 4, 5].map((n) => ({
    value: n,
    label: t(`event.nth${n}` as TranslationKey),
  }));

  const endOptions: Array<PickerOption<string>> = [
    { value: 'never', label: t('event.repeatEndNever') },
    { value: 'until', label: t('event.repeatEndUntil') },
    { value: 'count', label: t('event.repeatEndCount', { n: form.count }) },
  ];

  const onBackdropClick = (): void => {
    if (performance.now() - openedAtRef.current < 350) return;
    onClose();
  };

  return (
    <div className="sheet-backdrop" onClick={onBackdropClick} role="presentation">
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t(editing ? 'event.editorTitleEdit' : 'event.editorTitleNew')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" />
        <div className="sheet-head">
          <div className="sheet-title">
            {t(editing ? 'event.editorTitleEdit' : 'event.editorTitleNew')}
          </div>
          <button type="button" className="icon-btn" aria-label={t('event.close')} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="sheet-body">
          {!editing && (
            <div className="tpl-row">
              <span className="section-label">{t('event.templates')}</span>
              <div className="chips">
                {userTemplates.map((tpl) => (
                  <span key={tpl.id} className="chip tpl-user">
                    <button type="button" className="tpl-apply" onClick={() => applyUserTemplate(tpl)} title={tpl.title}>
                      {tpl.title}
                    </button>
                    <button
                      type="button"
                      className="tpl-del"
                      aria-label={t('event.templateDelete')}
                      onClick={() => void removeUserTemplate(tpl.id)}
                    >
                      ✕
                    </button>
                  </span>
                ))}
                {TEMPLATES.map((tpl) => (
                  <button key={tpl.id} type="button" className="chip" onClick={() => applyTemplate(tpl)}>
                    {t(tpl.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="section-label">{t('event.sectionBasic')}</div>
          {conflicts.length > 0 && (
            <div className="conflict-banner" role="alert">
              ⚠ {t('event.conflictWith', { items: conflicts.map((c) => c.title).join(', ') })}
            </div>
          )}
          <div className="field">
            <label className="field-caption" htmlFor="ev-title">{t('event.titleLabel')}</label>
            <input
              id="ev-title"
              className="input"
              value={form.title}
              placeholder={t('event.titlePlaceholder')}
              onChange={(e) => patch({ title: e.target.value })}
            />
            {natural?.matched && (
              <button type="button" className="natural-hint" onClick={applyNatural}>
                ✨ {t('event.naturalApply', { detail: naturalDetail })}
              </button>
            )}
          </div>

          <button
            type="button"
            className="adv-toggle"
            data-testid="adv-toggle"
            aria-expanded={advOpen}
            onClick={() => setAdvOpen((v) => !v)}
          >
            <span>⚙️ {t('event.advanced')}</span>
            <span className="adv-arrow">{advOpen ? '▾' : '▸'}</span>
          </button>
          <div className={`adv-body${advOpen ? ' open' : ''}`} data-testid="adv-body">

          <div className="field">
            <span className="field-caption">{t('event.calendarKind')}</span>
            <div className="seg">
              <button
                type="button"
                className={`seg-item${!isLunar ? ' active' : ''}`}
                onClick={() => patch({ calendarKind: 'solar' })}
              >
                {t('event.kindSolar')}
              </button>
              <button
                type="button"
                className={`seg-item${isLunar ? ' active' : ''}`}
                onClick={() => {
                  // LOG #039-3: chuyển sang lịch âm → đồng bộ ngày âm từ ngày dương đang nhập
                  const d = parseIsoSafe(form.startDate);
                  const l = d
                    ? solar2Lunar(d.getDate(), d.getMonth() + 1, d.getFullYear())
                    : null;
                  patch(
                    l
                      ? { calendarKind: 'lunar', lunarDay: l.day || form.lunarDay, lunarMonth: l.month || form.lunarMonth, lunarLeap: l.isLeapMonth }
                      : { calendarKind: 'lunar' },
                  );
                }}
              >
                {t('event.kindLunar')}
              </button>
            </div>
          </div>

          <div className="section-label">{t('event.sectionTime')}</div>
          {isLunar ? (
            <div className="field">
              <span className="field-caption">{t('event.lunarDay')} · {t('event.lunarMonth')}</span>
              <div className="field-row">
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={30}
                  value={form.lunarDay}
                  onChange={(e) => patch({ lunarDay: Number(e.target.value) })}
                  aria-label={t('event.lunarDay')}
                />
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={12}
                  value={form.lunarMonth}
                  onChange={(e) => patch({ lunarMonth: Number(e.target.value) })}
                  aria-label={t('event.lunarMonth')}
                />
                <button
                  type="button"
                  className={`chip${form.lunarLeap ? ' active' : ''}`}
                  onClick={() => patch({ lunarLeap: !form.lunarLeap })}
                >
                  {t('event.lunarLeap')}
                </button>
              </div>
              <div className="chips">
                <button type="button" className={`chip${form.lunarDay === 1 ? ' active' : ''}`} onClick={() => patch({ lunarDay: 1 })}>
                  {t('event.lunarQuick1')}
                </button>
                <button type="button" className={`chip${form.lunarDay === 15 ? ' active' : ''}`} onClick={() => patch({ lunarDay: 15 })}>
                  {t('event.lunarQuick15')}
                </button>
                <button type="button" className={`chip${form.lunarDay === 30 ? ' active' : ''}`} onClick={() => patch({ lunarDay: 30 })}>
                  {t('event.lunarQuick30')}
                </button>
              </div>
            </div>
          ) : (
            <div className="field">
              <label className="field-caption" htmlFor="ev-startdate">{t('event.startDate')}</label>
              <input
                id="ev-startdate"
                className="input"
                type="date"
                value={form.startDate}
                onChange={(e) => {
                  const v = e.target.value;
                  patch({ startDate: v, endDate: form.endDate < v ? v : form.endDate });
                }}
              />
            </div>
          )}
          <button
            type="button"
            className="field toggle-row as-button"
            role="switch"
            aria-checked={form.allDay}
            onClick={() => patch({ allDay: !form.allDay })}
          >
            <span className="field-caption">{t('event.allDay')}</span>
            <span className={`switch${form.allDay ? ' on' : ''}`}>
              <span className="switch-knob" />
            </span>
          </button>
          {!form.allDay && (
            <div className="field">
              <span className="field-caption">{t('event.startTime')} – {t('event.endTime')}</span>
              <div className="field-row">
                <input
                  className="input"
                  type="time"
                  value={form.startTime}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    // LOG #067: event QUA ĐÊM (endDate > startDate) — đổi start giữ nguyên end;
                    // LOG #057: cùng ngày — đổi start qua end → giữ thời lượng (chặn end < start)
                    if ((form.endDate || form.startDate) > form.startDate) {
                      patch({ startTime: nextStart });
                      return;
                    }
                    const nextEnd = nextEndAfterStartChange(form.startTime, form.endTime, nextStart);
                    patch({ startTime: nextStart, endTime: nextEnd });
                  }}
                  aria-label={t('event.startTime')}
                />
                <input
                  className="input"
                  type="time"
                  value={form.endTime}
                  onChange={(e) => patch({ endTime: e.target.value })}
                  aria-label={t('event.endTime')}
                />
              </div>
            </div>
          )}

          <div className="section-label">{t('event.sectionRepeat')}</div>
          {isLunar ? (
            <>
              <div className="field">
                <span className="field-caption">{t('event.repeat')}</span>
                <PickerButton
                  label={t('event.repeat')}
                  value={
                    form.lunarRepeat === 'none'
                      ? t('event.repeatLunarNone')
                      : form.lunarRepeat === 'yearly'
                        ? t('event.repeatLunarYearly')
                        : form.lunarRepeat === 'monthly'
                          ? t('event.repeatLunarMonthly')
                          : t('event.repeatLunarEveryN', { n: Math.max(1, form.lunarInterval) })
                  }
                  onClick={() => setPicker('lunarRepeat')}
                />
              </div>
              {form.lunarRepeat === 'everyNMonths' && (
                <div className="field">
                  <span className="field-caption">{t('event.lunarIntervalN')}</span>
                  <div className="stepper">
                    <button type="button" className="stepper-btn" aria-label="−" onClick={() => patch({ lunarInterval: Math.max(1, form.lunarInterval - 1) })}>−</button>
                    <span className="stepper-value">{Math.max(1, form.lunarInterval)}</span>
                    <button type="button" className="stepper-btn" aria-label="+" onClick={() => patch({ lunarInterval: Math.min(12, form.lunarInterval + 1) })}>+</button>
                  </div>
                </div>
              )}
              {form.lunarRepeat !== 'none' && (
                <div className="field-row two">
                  <div className="field">
                    <span className="field-caption">{t('event.leapPolicy')}</span>
                    <PickerButton
                      label={t('event.leapPolicy')}
                      value={
                        form.lunarLeapPolicy === 'regular_only'
                          ? t('event.leapRegular')
                          : form.lunarLeapPolicy === 'leap_only'
                            ? t('event.leapOnly')
                            : t('event.leapBoth')
                      }
                      onClick={() => setPicker('leapPolicy')}
                    />
                  </div>
                  <div className="field">
                    <span className="field-caption">{t('event.day30Policy')}</span>
                    <PickerButton
                      label={t('event.day30Policy')}
                      value={form.day30 === 'last_day' ? t('event.day30Last') : t('event.day30Skip')}
                      onClick={() => setPicker('day30')}
                    />
                  </div>
                </div>
              )}
              {lunarNext && (
                <div className="field-hint">
                  {t('event.nextOccurrence', { date: lunarNext })}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="field">
                <span className="field-caption">{t('event.repeat')}</span>
                <PickerButton label={t('event.repeat')} value={repeatLabel} onClick={() => setPicker('repeat')} />
              </div>
              {form.preset === 'custom' && (
                <>
                  <div className="field-row two">
                    <div className="field">
                      <span className="field-caption">{t('event.customFreq')}</span>
                      <PickerButton
                        label={t('event.customFreq')}
                        value={t(freqKey(form.customFreq))}
                        onClick={() => setPicker('customFreq')}
                      />
                    </div>
                    <div className="field">
                      <span className="field-caption">{t('event.customEvery')}</span>
                      <div className="stepper">
                        <button type="button" className="stepper-btn" aria-label="−" onClick={() => patch({ interval: Math.max(1, form.interval - 1) })}>−</button>
                        <span className="stepper-value">{form.interval}</span>
                        <button type="button" className="stepper-btn" aria-label="+" onClick={() => patch({ interval: Math.min(999, form.interval + 1) })}>+</button>
                      </div>
                    </div>
                  </div>
                  {form.customFreq === 'weekly' && (
                    <div className="field">
                      <span className="field-caption">{t('event.byDay')}</span>
                      <div className="chips">
                        {[1, 2, 3, 4, 5, 6, 0].map((dow) => (
                          <button
                            key={dow}
                            type="button"
                            className={`chip${form.byDay.includes(dow) ? ' active' : ''}`}
                            onClick={() =>
                              patch({
                                byDay: form.byDay.includes(dow)
                                  ? form.byDay.filter((d) => d !== dow)
                                  : [...form.byDay, dow].sort((a, b) => a - b),
                              })
                            }
                          >
                            {weekdayShort(dow)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {form.customFreq === 'monthly' && (
                    <div className="field">
                      <span className="field-caption">{t('event.byDay')}</span>
                      <div className="chips">
                        <button
                          type="button"
                          className={`chip${form.byDay.length === 1 ? ' active' : ''}`}
                          onClick={() => patch({ byDay: form.byDay.length === 1 ? [] : [startDate.getDay()] })}
                        >
                          {t('event.repeatPreset.monthlyNth', {
                            nth: t(`event.nth${Math.min(5, form.monthlyNth)}` as TranslationKey),
                            day: weekdayName(form.byDay.length === 1 ? (form.byDay[0] as number) : startDate.getDay()),
                          })}
                        </button>
                        <button
                          type="button"
                          className={`chip${form.byDay.length === 0 ? ' active' : ''}`}
                          onClick={() => patch({ byDay: [] })}
                        >
                          {t('event.repeatPreset.monthlyDate')}
                        </button>
                      </div>
                      {form.byDay.length === 1 && (
                        <PickerButton
                          label={t('event.pickerSelect', { field: t('event.repeat') })}
                          value={t(`event.nth${Math.min(5, form.monthlyNth)}` as TranslationKey)}
                          onClick={() => setPicker('monthlyNth')}
                        />
                      )}
                    </div>
                  )}
                  <div className="field">
                    <span className="field-caption">{t('event.repeatEnd')}</span>
                    <PickerButton
                      label={t('event.repeatEnd')}
                      value={
                        form.endMode === 'never'
                          ? t('event.repeatEndNever')
                          : form.endMode === 'until'
                            ? form.until || t('event.repeatEndUntil')
                            : t('event.repeatEndCount', { n: form.count })
                      }
                      onClick={() => setPicker('endMode')}
                    />
                    {form.endMode === 'until' && (
                      <input
                        className="input"
                        type="date"
                        value={form.until}
                        onChange={(e) => patch({ until: e.target.value })}
                        aria-label={t('event.until')}
                      />
                    )}
                    {form.endMode === 'count' && (
                      <div className="stepper">
                        <button type="button" className="stepper-btn" aria-label="−" onClick={() => patch({ count: Math.max(1, form.count - 1) })}>−</button>
                        <span className="stepper-value">{form.count}</span>
                        <button type="button" className="stepper-btn" aria-label="+" onClick={() => patch({ count: Math.min(999, form.count + 1) })}>+</button>
                      </div>
                    )}
                  </div>
                </>
              )}
              {summary && <div className="field-hint">{summary}</div>}
            </>
          )}

          <div className="section-label">{t('event.sectionReminder')}</div>
          <div className="chips">
            {REMINDER_OPTIONS.map((opt) => (
              <button
                key={opt.minutes}
                type="button"
                className={`chip${form.reminders.includes(opt.minutes) ? ' active' : ''}`}
                onClick={() =>
                  patch({
                    reminders: form.reminders.includes(opt.minutes)
                      ? form.reminders.filter((r) => r !== opt.minutes)
                      : [...form.reminders, opt.minutes].sort((a, b) => a - b),
                  })
                }
              >
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
          <div className="field-row">
            <span className="field-caption">{t('event.reminderCustom')}</span>
            <input
              className="input"
              type="number"
              min={0}
              value={form.customReminder}
              onChange={(e) => patch({ customReminder: e.target.value })}
              placeholder="45"
            />
          </div>

          <div className="section-label">{t('event.sectionAdvanced')}</div>
          <div className="field">
            <span className="field-caption">{t('event.color')}</span>
            <div className="chips">
              <button
                type="button"
                className={`chip${form.color === null ? ' active' : ''}`}
                onClick={() => patch({ color: null })}
              >
                —
              </button>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  className={`color-dot${form.color === c ? ' active' : ''}`}
                  style={{ background: c }}
                  onClick={() => patch({ color: c })}
                />
              ))}
            </div>
          </div>
          <div className="field">
            <span className="field-caption">{t('event.category')}</span>
            <PickerButton
              label={t('event.category')}
              value={categories.find((c) => c.id === form.categoryId)?.name ?? '—'}
              onClick={() => setPicker('category')}
            />
          </div>
          <div className="field">
            <label className="field-caption" htmlFor="ev-location">{t('event.location')}</label>
            <input
              id="ev-location"
              className="input"
              value={form.location}
              placeholder={t('event.location')}
              onChange={(e) => patch({ location: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="field-caption" htmlFor="ev-notes">{t('event.notes')}</label>
            <textarea
              id="ev-notes"
              className="input"
              rows={2}
              value={form.notes}
              placeholder={t('event.notes')}
              onChange={(e) => patch({ notes: e.target.value })}
            />
          </div>
          </div>{/* /adv-body — Phase C progressive disclosure */}

          {error && <div className="form-error">{error}</div>}
        </div>

        <div className="sheet-actions">
          <button type="button" className="btn secondary" onClick={onClose}>
            {t('event.cancel')}
          </button>
          <button type="button" className="btn primary" disabled={saving} onClick={() => void handleSave()}>
            {t('event.save')}
          </button>
        </div>
      </div>

      {/* Pickers — style thống nhất app (thay select hệ thống) */}
      <PickerSheet
        open={picker === 'category'}
        title={t('event.category')}
        options={categories.map((c) => ({ value: c.id, label: c.name }))}
        value={form.categoryId}
        onSelect={(v) => patch({ categoryId: v })}
        onClose={() => setPicker(null)}
      />
      <PickerSheet
        open={picker === 'repeat'}
        title={t('event.repeatSelect')}
        options={repeatOptions}
        value={form.preset}
        onSelect={(v) => {
          const preset = v as RepeatPreset;
          if (preset === 'weekly' || preset === 'monthlyNth') {
            patch({ preset, byDay: [startDate.getDay()], monthlyNth: nthOfWeek(startDate) });
          } else {
            patch({ preset });
          }
        }}
        onClose={() => setPicker(null)}
      />
      <PickerSheet
        open={picker === 'customFreq'}
        title={t('event.customFreq')}
        options={freqOptions}
        value={form.customFreq}
        onSelect={(v) => patch({ customFreq: v as CustomFreq })}
        onClose={() => setPicker(null)}
      />
      <PickerSheet
        open={picker === 'monthlyNth'}
        title={t('event.pickerSelect', { field: t('event.repeat') })}
        options={nthOptions}
        value={form.monthlyNth}
        onSelect={(v) => patch({ monthlyNth: v })}
        onClose={() => setPicker(null)}
      />
      <PickerSheet
        open={picker === 'endMode'}
        title={t('event.repeatEnd')}
        options={endOptions}
        value={form.endMode}
        onSelect={(v) => {
          const mode = v as EndMode;
          patch({
            endMode: mode,
            until: mode === 'until' && !form.until ? form.startDate : form.until,
          });
        }}
        onClose={() => setPicker(null)}
      />
      <PickerSheet
        open={picker === 'lunarRepeat'}
        title={t('event.repeat')}
        options={repeatOptions}
        value={form.lunarRepeat}
        onSelect={(v) => patch({ lunarRepeat: v as FormState['lunarRepeat'] })}
        onClose={() => setPicker(null)}
      />
      <PickerSheet
        open={picker === 'leapPolicy'}
        title={t('event.leapPolicy')}
        options={[
          { value: 'regular_only', label: t('event.leapRegular') },
          { value: 'leap_only', label: t('event.leapOnly') },
          { value: 'both', label: t('event.leapBoth') },
        ]}
        value={form.lunarLeapPolicy}
        onSelect={(v) => patch({ lunarLeapPolicy: v as FormState['lunarLeapPolicy'] })}
        onClose={() => setPicker(null)}
      />
      <PickerSheet
        open={picker === 'day30'}
        title={t('event.day30Policy')}
        options={[
          { value: 'last_day', label: t('event.day30Last') },
          { value: 'skip', label: t('event.day30Skip') },
        ]}
        value={form.day30}
        onSelect={(v) => patch({ day30: v as FormState['day30'] })}
        onClose={() => setPicker(null)}
      />
    </div>
  );
}
