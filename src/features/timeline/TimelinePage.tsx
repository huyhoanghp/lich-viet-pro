/**
 * Life Timeline (Phase H, LOG #062, v2.2.0 — đặc tả Nang_cap_Prompt.md §IX).
 * Dòng thời gian DẤU MỐC cá nhân (sinh/kết hôn/sinh con/công việc/thành tựu/
 * kỷ niệm) — NHÓM THEO NĂM (thống kê §IX), KHÔNG phải bản sao Agenda.
 * Kỷ niệm lặp dương/âm (Lunar Engine tái dùng — không thuật toán riêng), ghi
 * chú, ảnh nhỏ, nhắc kỷ niệm (Dashboard card). Form thêm/sửa inline.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n, type TranslationKey } from '../../i18n';
import type { Milestone, MilestoneKind } from '../../db/types';
import {
  anniversariesOf,
  nthLabelOf,
  shouldRemind,
  timelineYearsOf,
} from './milestoneLogic';
import {
  createMilestone,
  deleteMilestone,
  KIND_ICONS,
  listMilestones,
  onMilestonesChanged,
  updateMilestone,
  type MilestoneInput,
} from './milestoneService';

const KINDS: MilestoneKind[] = ['birth', 'wedding', 'child', 'career', 'achievement', 'memory', 'other'];
const ICONS = ['🎂', '💍', '👶', '💼', '🏆', '📸', '⭐', '🎓', '🏠', '❤️', '🎉', '🌱'];

interface FormState {
  id: string | null; // null = tạo mới
  title: string;
  kind: MilestoneKind;
  date: string; // ISO dương (ngày gốc/lần đầu)
  calendarKind: 'solar' | 'lunar';
  lunarDay: string;
  lunarMonth: string;
  lunarLeap: boolean;
  yearly: boolean;
  icon: string;
  notes: string;
  remindDaysBefore: number;
}

const EMPTY_FORM: FormState = {
  id: null,
  title: '',
  kind: 'memory',
  date: '',
  calendarKind: 'solar',
  lunarDay: '',
  lunarMonth: '',
  lunarLeap: false,
  yearly: true,
  icon: '',
  notes: '',
  remindDaysBefore: 7,
};

function weekdayLabel(iso: string, lang: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const wd = new Date(y, m - 1, d).getDay();
  const vi = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const en = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (lang === 'vi' ? vi : en)[wd];
}

export function TimelineBody(): React.JSX.Element {
  const { t, language } = useI18n();
  const [list, setList] = useState<Milestone[]>([]);
  const [form, setForm] = useState<FormState | null>(null);
  const [busy, setBusy] = useState(false);

  const load = (): void => {
    void listMilestones().then(setList);
  };
  useEffect(() => {
    load();
    return onMilestonesChanged(load);
  }, []);

  const today = useMemo(() => new Date(), []);
  const anniversaries = useMemo(() => anniversariesOf(list, today), [list, today]);
  const years = useMemo(() => timelineYearsOf(list), [list]);

  const startEdit = (m: Milestone): void => {
    setForm({
      id: m.id,
      title: m.title,
      kind: m.kind,
      date: m.dateISO,
      calendarKind: m.calendarKind,
      lunarDay: m.lunarDay ? `${m.lunarDay}` : '',
      lunarMonth: m.lunarMonth ? `${m.lunarMonth}` : '',
      lunarLeap: m.lunarLeap,
      yearly: m.yearly,
      icon: m.icon,
      notes: m.notes,
      remindDaysBefore: m.remindDaysBefore,
    });
  };

  const save = async (): Promise<void> => {
    if (!form || !form.date || busy) return;
    setBusy(true);
    try {
      const input: MilestoneInput = {
        title: form.title,
        kind: form.kind,
        dateISO: form.date,
        calendarKind: form.calendarKind,
        lunarDay: form.lunarDay ? Number(form.lunarDay) : null,
        lunarMonth: form.lunarMonth ? Number(form.lunarMonth) : null,
        lunarLeap: form.lunarLeap,
        yearly: form.yearly,
        icon: form.icon || null,
        notes: form.notes,
        remindDaysBefore: form.remindDaysBefore,
      };
      if (form.id) await updateMilestone(form.id, input);
      else await createMilestone(input);
      setForm(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="tl-toolbar">
        <button type="button" className="btn primary" data-testid="timeline-add" onClick={() => setForm({ ...EMPTY_FORM })}>
          ＋ {t('timeline.add')}
        </button>
      </div>

      {anniversaries.length > 0 && (
        <div className="card planner-input-card" data-testid="timeline-upcoming">
          <div className="section-label">{t('timeline.upcoming')}</div>
          {anniversaries.slice(0, 5).map((a) => (
            <div key={a.milestone.id} className="tl-up-row">
              <span className="tl-ic">{a.milestone.icon}</span>
              <span className="tl-up-main">
                <span className="tl-title">{a.milestone.title}</span>
                <span className="muted search-hit-sub">
                  {a.nextDate}
                  {nthLabelOf(a) !== null ? ` · ${t('timeline.nth', { n: a.yearsDone })}` : ''}
                </span>
              </span>
              <span className={`tl-count ${a.daysUntil <= 7 ? 'urgent' : ''}`} data-testid="tl-count-badge">
                {a.daysUntil === 0 ? `🎉 ${t('timeline.today')}` : `⏳ ${t('timeline.inDays', { n: a.daysUntil })}`}
              </span>
              {shouldRemind(a) && <span className="chip warn">{t('timeline.remind')}</span>}
            </div>
          ))}
        </div>
      )}

      {form && (
        <div className="card planner-input-card" data-testid="timeline-form">
          <div className="section-label">{form.id ? t('timeline.editTitle') : t('timeline.newTitle')}</div>
          <div className="capture-form">
            <input
              className="input"
              data-testid="timeline-title"
              value={form.title}
              placeholder={t('timeline.titleLabel')}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <div className="tl-kind-row">
              {KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`chip ${form.kind === k ? 'active' : ''}`}
                  aria-pressed={form.kind === k}
                  data-testid={`timeline-kind-${k}`}
                  onClick={() => setForm({ ...form, kind: k })}
                >
                  {KIND_ICONS[k]} {t(`timeline.kind.${k}` as TranslationKey)}
                </button>
              ))}
            </div>
            <div className="tl-cal-row">
              <button
                type="button"
                className={`chip ${form.calendarKind === 'solar' ? 'active' : ''}`}
                aria-pressed={form.calendarKind === 'solar'}
                data-testid="timeline-cal-solar"
                onClick={() => setForm({ ...form, calendarKind: 'solar' })}
              >
                ☀️ {t('timeline.solar')}
              </button>
              <button
                type="button"
                className={`chip ${form.calendarKind === 'lunar' ? 'active' : ''}`}
                aria-pressed={form.calendarKind === 'lunar'}
                data-testid="timeline-cal-lunar"
                onClick={() => setForm({ ...form, calendarKind: 'lunar' })}
              >
                🌙 {t('timeline.lunar')}
              </button>
            </div>
            {form.calendarKind === 'lunar' && (
              <div className="tl-lunar-row">
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={30}
                  data-testid="timeline-lunar-day"
                  value={form.lunarDay}
                  placeholder={t('timeline.lunarDay')}
                  onChange={(e) => setForm({ ...form, lunarDay: e.target.value })}
                />
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={12}
                  data-testid="timeline-lunar-month"
                  value={form.lunarMonth}
                  placeholder={t('timeline.lunarMonth')}
                  onChange={(e) => setForm({ ...form, lunarMonth: e.target.value })}
                />
                <label className="capture-origin">
                  <input type="checkbox" checked={form.lunarLeap} onChange={(e) => setForm({ ...form, lunarLeap: e.target.checked })} />
                  <span>{t('timeline.leap')}</span>
                </label>
              </div>
            )}
            <input
              className="input"
              type="date"
              data-testid="timeline-date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <label className="capture-origin">
              <input type="checkbox" checked={form.yearly} data-testid="timeline-yearly" onChange={(e) => setForm({ ...form, yearly: e.target.checked })} />
              <span>{t('timeline.yearly')}</span>
            </label>
            <div className="tl-kind-row">
              {ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  className={`chip ${form.icon === ic ? 'active' : ''}`}
                  aria-pressed={form.icon === ic}
                  data-testid={`timeline-icon-${ic}`}
                  onClick={() => setForm({ ...form, icon: ic })}
                >
                  {ic}
                </button>
              ))}
            </div>
            <input
              className="input"
              data-testid="timeline-notes"
              value={form.notes}
              placeholder={t('timeline.notesLabel')}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
            <div className="tl-kind-row">
              {[0, 1, 3, 7, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`chip ${form.remindDaysBefore === d ? 'active' : ''}`}
                  aria-pressed={form.remindDaysBefore === d}
                  data-testid={`timeline-remind-${d}`}
                  onClick={() => setForm({ ...form, remindDaysBefore: d })}
                >
                  {d === 0 ? t('timeline.remindOff') : t('timeline.remindDays', { n: d })}
                </button>
              ))}
            </div>
          </div>
          <div className="planner-apply-row">
            <button type="button" className="btn secondary" data-testid="timeline-cancel" onClick={() => setForm(null)}>
              {t('timeline.cancel')}
            </button>
            <button
              type="button"
              className="btn primary"
              data-testid="timeline-save"
              disabled={busy || !form.title.trim() || !form.date}
              onClick={() => void save()}
            >
              ✅ {t('timeline.save')}
            </button>
          </div>
        </div>
      )}

      {years.length === 0 && (
        <div className="card planner-input-card muted" style={{ textAlign: 'center' }} data-testid="timeline-empty">
          {t('timeline.empty')}
        </div>
      )}

      {years.map(({ year, items }) => (
        <div key={year} className="tl-year-block">
          <div className="tl-year-head">
            <span className="tl-year">{year}</span>
            <span className="muted">{t('timeline.count', { n: items.length })}</span>
          </div>
          {items.map((m) => (
            <div key={m.id} className="card mil-item" data-testid={`timeline-item-${m.id}`}>
              <span className="tl-ic">{m.icon}</span>
              <span className="tl-main">
                <span className="tl-title">{m.title}</span>
                <span className="muted search-hit-sub">
                  {weekdayLabel(m.dateISO, language)} {m.dateISO.split('-').reverse().join('/')}
                  {m.calendarKind === 'lunar' && m.lunarDay ? ` · 🌙 ${m.lunarDay}/${m.lunarMonth}${m.lunarLeap ? '+' : ''}` : ''}
                  {m.yearly ? '' : ` · ${t('timeline.once')}`}
                </span>
                {m.notes && <span className="tl-notes">{m.notes}</span>}
              </span>
              <span className="tl-actions">
                <button type="button" className="icon-btn" aria-label={t('timeline.edit')} data-testid={`timeline-edit-${m.id}`} onClick={() => startEdit(m)}>
                  ✏️
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={t('timeline.delete')}
                  data-testid={`timeline-del-${m.id}`}
                  onClick={() => {
                    if (window.confirm(t('timeline.deleteConfirm'))) void deleteMilestone(m.id);
                  }}
                >
                  🗑️
                </button>
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function TimelinePage(): React.JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <button type="button" className="icon-btn" aria-label={t('common.back')} onClick={() => navigate('/')}>
            ‹
          </button>
          <div className="page-title">{t('timeline.title')}</div>
          <span style={{ width: 44 }} />
        </div>
      </header>
      <TimelineBody />
    </>
  );
}
