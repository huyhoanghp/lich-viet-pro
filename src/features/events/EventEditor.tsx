import { useEffect, useMemo, useState } from 'react';
import { db } from '../../db/db';
import type { EventCategory } from '../../db/types';
import { useI18n, type TranslationKey } from '../../i18n';
import {
  createEvent,
  updateEvent,
  getEventById,
  type EventInput,
} from './eventService';
import { parseLunarRule } from '../../engines/recurrence/lunar';
import { parseSolarRule } from '../../engines/recurrence/solar';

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
    repeatFreq: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
    reminders: number[];
    day30: 'last_day' | 'skip';
    byDay: number[];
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
    apply: () => ({
      title: '',
      calendarKind: 'solar',
      repeatFreq: 'weekly',
      byDay: [1, 2, 3, 4, 5],
      reminders: [15],
    }),
  },
  {
    id: 'doctor',
    labelKey: 'template.appointment',
    apply: () => ({ title: '', calendarKind: 'solar', repeatFreq: 'none', reminders: [60, 1440] }),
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
];

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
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
  repeatFreq: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval: number;
  byDay: number[];
  untilEnabled: boolean;
  until: string;
  countEnabled: boolean;
  count: number;
  lunarRepeat: 'none' | 'yearly' | 'monthly';
  lunarLeapPolicy: 'regular_only' | 'leap_only' | 'both';
  day30: 'last_day' | 'skip';
  reminders: number[];
  customReminder: string;
  color: string | null;
  categoryId: string | null;
  location: string;
  notes: string;
}

function initialForm(date: Date | null): FormState {
  const d = date ?? new Date();
  return {
    title: '',
    allDay: false,
    calendarKind: 'solar',
    startDate: isoOf(d),
    startTime: '09:00',
    endDate: isoOf(d),
    endTime: '10:00',
    lunarDay: 1,
    lunarMonth: d.getMonth() + 1,
    lunarLeap: false,
    repeatFreq: 'none',
    interval: 1,
    byDay: [],
    untilEnabled: false,
    until: '',
    countEnabled: false,
    count: 10,
    lunarRepeat: 'none',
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

export function EventEditor({ open, initialDate, editing, onClose }: EventEditorProps): React.JSX.Element | null {
  const { t, language } = useI18n();
  const [form, setForm] = useState<FormState>(() => initialForm(initialDate));
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    void db.eventCategories.toArray().then(setCategories);
    if (editing) {
      void (async () => {
        const ev = await getEventById(editing.eventId);
        if (!ev) return;
        const base = initialForm(new Date(`${ev.start.slice(0, 10)}T12:00:00`));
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
                next.repeatFreq = rule.freq;
                next.interval = rule.interval;
                next.byDay = rule.byDay ? [...rule.byDay] : [];
                next.untilEnabled = rule.until !== null && rule.until !== undefined;
                next.until = rule.until ?? '';
                next.countEnabled = rule.count !== null && rule.count !== undefined;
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
                next.lunarLeapPolicy = rule.leapMonthPolicy;
                next.day30 = rule.day30Policy;
              }
            }
          }
        }
        setForm(next);
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing?.eventId]);

  const patch = (p: Partial<FormState>): void => {
    setError(null);
    setForm((f) => ({ ...f, ...p }));
  };

  const buildInput = (): EventInput => {
    const solarRepeat =
      form.calendarKind === 'solar' && form.repeatFreq !== 'none'
        ? {
            freq: form.repeatFreq,
            interval: Math.max(1, form.interval),
            byDay: form.repeatFreq === 'weekly' && form.byDay.length > 0 ? [...form.byDay] : undefined,
            until: form.untilEnabled && form.until ? form.until : null,
            count: form.countEnabled ? Math.max(1, form.count) : null,
          }
        : undefined;
    const lunarRepeat =
      form.calendarKind === 'lunar' && form.lunarRepeat !== 'none'
        ? {
            lunarDay: form.lunarDay,
            lunarMonth: form.lunarMonth,
            isLeapMonth: form.lunarLeap,
            leapMonthPolicy: form.lunarLeapPolicy,
            day30Policy: form.day30,
            repeat: form.lunarRepeat,
          }
        : undefined;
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

  const weekdayLabels = useMemo(() => {
    const locale = language === 'vi' ? 'vi-VN' : 'en-US';
    const order = [0, 1, 2, 3, 4, 5, 6];
    return order.map((dow) => ({
      dow,
      label: new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(new Date(2024, 0, 7 + dow)),
    }));
  }, [language]);

  if (!open) return null;

  const isLunar = form.calendarKind === 'lunar';
  const intervalUnitKey: TranslationKey =
    form.repeatFreq === 'daily'
      ? 'event.intervalUnitDays'
      : form.repeatFreq === 'weekly'
        ? 'event.intervalUnitWeeks'
        : form.repeatFreq === 'monthly'
          ? 'event.intervalUnitMonths'
          : 'event.intervalUnitYears';

  const applyTemplate = (tpl: TemplateDef): void => {
    patch({ ...initialForm(initialDate), ...tpl.apply() } as Partial<FormState>);
  };

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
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
                {TEMPLATES.map((tpl) => (
                  <button key={tpl.id} type="button" className="chip" onClick={() => applyTemplate(tpl)}>
                    {t(tpl.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="section-label">{t('event.sectionBasic')}</div>
          <input
            className="input"
            value={form.title}
            placeholder={t('event.titlePlaceholder')}
            onChange={(e) => patch({ title: e.target.value })}
            aria-label={t('event.titleLabel')}
          />
          <div className="field-row">
            <span className="field-label">{t('event.calendarKind')}</span>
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
                onClick={() => patch({ calendarKind: 'lunar' })}
              >
                {t('event.kindLunar')}
              </button>
            </div>
          </div>

          <div className="section-label">{t('event.sectionTime')}</div>
          {isLunar ? (
            <>
              <div className="field-row">
                <span className="field-label">{t('event.lunarDay')}</span>
                <input
                  className="input small"
                  type="number"
                  min={1}
                  max={30}
                  value={form.lunarDay}
                  onChange={(e) => patch({ lunarDay: Number(e.target.value) })}
                />
                <span className="field-label">{t('event.lunarMonth')}</span>
                <input
                  className="input small"
                  type="number"
                  min={1}
                  max={12}
                  value={form.lunarMonth}
                  onChange={(e) => patch({ lunarMonth: Number(e.target.value) })}
                />
              </div>
              <label className="field-row toggle-row">
                <span className="field-label">{t('event.lunarLeap')}</span>
                <input
                  type="checkbox"
                  checked={form.lunarLeap}
                  onChange={(e) => patch({ lunarLeap: e.target.checked })}
                />
              </label>
            </>
          ) : (
            <div className="field-row">
              <span className="field-label">{t('event.startDate')}</span>
              <input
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
          <label className="field-row toggle-row">
            <span className="field-label">{t('event.allDay')}</span>
            <input
              type="checkbox"
              checked={form.allDay}
              onChange={(e) => patch({ allDay: e.target.checked })}
            />
          </label>
          {!form.allDay && (
            <div className="field-row">
              <input
                className="input"
                type="time"
                value={form.startTime}
                onChange={(e) => patch({ startTime: e.target.value })}
                aria-label={t('event.startTime')}
              />
              <span className="field-label">→</span>
              <input
                className="input"
                type="time"
                value={form.endTime}
                onChange={(e) => patch({ endTime: e.target.value })}
                aria-label={t('event.endTime')}
              />
            </div>
          )}

          <div className="section-label">{t('event.sectionRepeat')}</div>
          {isLunar ? (
            <>
              <select
                className="input"
                value={form.lunarRepeat}
                onChange={(e) => patch({ lunarRepeat: e.target.value as FormState['lunarRepeat'] })}
                aria-label={t('event.repeat')}
              >
                <option value="none">{t('event.repeatLunarNone')}</option>
                <option value="yearly">{t('event.repeatLunarYearly')}</option>
                <option value="monthly">{t('event.repeatLunarMonthly')}</option>
              </select>
              {form.lunarRepeat !== 'none' && (
                <>
                  <select
                    className="input"
                    value={form.lunarLeapPolicy}
                    onChange={(e) =>
                      patch({ lunarLeapPolicy: e.target.value as FormState['lunarLeapPolicy'] })
                    }
                    aria-label={t('event.leapPolicy')}
                  >
                    <option value="regular_only">{t('event.leapRegular')}</option>
                    <option value="leap_only">{t('event.leapOnly')}</option>
                    <option value="both">{t('event.leapBoth')}</option>
                  </select>
                  <select
                    className="input"
                    value={form.day30}
                    onChange={(e) => patch({ day30: e.target.value as FormState['day30'] })}
                    aria-label={t('event.day30Policy')}
                  >
                    <option value="last_day">{t('event.day30Last')}</option>
                    <option value="skip">{t('event.day30Skip')}</option>
                  </select>
                </>
              )}
            </>
          ) : (
            <>
              <select
                className="input"
                value={form.repeatFreq}
                onChange={(e) => patch({ repeatFreq: e.target.value as FormState['repeatFreq'] })}
                aria-label={t('event.repeat')}
              >
                <option value="none">{t('event.repeatNone')}</option>
                <option value="daily">{t('event.repeatDaily')}</option>
                <option value="weekly">{t('event.repeatWeekly')}</option>
                <option value="monthly">{t('event.repeatMonthly')}</option>
                <option value="yearly">{t('event.repeatYearly')}</option>
              </select>
              {form.repeatFreq !== 'none' && (
                <>
                  <div className="field-row">
                    <span className="field-label">{t('event.interval')}</span>
                    <input
                      className="input small"
                      type="number"
                      min={1}
                      max={999}
                      value={form.interval}
                      onChange={(e) => patch({ interval: Number(e.target.value) })}
                    />
                    <span className="field-label">{t(intervalUnitKey)}</span>
                  </div>
                  {form.repeatFreq === 'weekly' && (
                    <div className="field-row wrap">
                      <span className="field-label">{t('event.byDay')}</span>
                      <div className="chips">
                        {weekdayLabels.map((w) => (
                          <button
                            key={w.dow}
                            type="button"
                            className={`chip${form.byDay.includes(w.dow) ? ' active' : ''}`}
                            onClick={() =>
                              patch({
                                byDay: form.byDay.includes(w.dow)
                                  ? form.byDay.filter((d) => d !== w.dow)
                                  : [...form.byDay, w.dow].sort((a, b) => a - b),
                              })
                            }
                          >
                            {w.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <label className="field-row toggle-row">
                    <span className="field-label">{t('event.until')}</span>
                    <input
                      type="checkbox"
                      checked={form.untilEnabled}
                      onChange={(e) => patch({ untilEnabled: e.target.checked, countEnabled: e.target.checked ? false : form.countEnabled })}
                    />
                    {form.untilEnabled && (
                      <input
                        className="input"
                        type="date"
                        value={form.until}
                        onChange={(e) => patch({ until: e.target.value })}
                      />
                    )}
                  </label>
                  <label className="field-row toggle-row">
                    <span className="field-label">{t('event.count')}</span>
                    <input
                      type="checkbox"
                      checked={form.countEnabled}
                      onChange={(e) => patch({ countEnabled: e.target.checked, untilEnabled: e.target.checked ? false : form.untilEnabled })}
                    />
                    {form.countEnabled && (
                      <>
                        <input
                          className="input small"
                          type="number"
                          min={1}
                          max={999}
                          value={form.count}
                          onChange={(e) => patch({ count: Number(e.target.value) })}
                        />
                        <span className="field-label">{t('event.countUnit')}</span>
                      </>
                    )}
                  </label>
                  {!form.untilEnabled && !form.countEnabled && (
                    <div className="field-hint">{t('event.endNever')}</div>
                  )}
                </>
              )}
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
            <span className="field-label">{t('event.reminderCustom')}</span>
            <input
              className="input small"
              type="number"
              min={0}
              value={form.customReminder}
              onChange={(e) => patch({ customReminder: e.target.value })}
              placeholder="45"
            />
          </div>

          <div className="section-label">{t('event.sectionAdvanced')}</div>
          <div className="field-row wrap">
            <span className="field-label">{t('event.color')}</span>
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
          <div className="field-row">
            <span className="field-label">{t('event.category')}</span>
            <select
              className="input"
              value={form.categoryId ?? ''}
              onChange={(e) => patch({ categoryId: e.target.value || null })}
            >
              <option value="">—</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <input
            className="input"
            value={form.location}
            placeholder={t('event.location')}
            onChange={(e) => patch({ location: e.target.value })}
            aria-label={t('event.location')}
          />
          <textarea
            className="input"
            rows={2}
            value={form.notes}
            placeholder={t('event.notes')}
            onChange={(e) => patch({ notes: e.target.value })}
            aria-label={t('event.notes')}
          />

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
    </div>
  );
}
