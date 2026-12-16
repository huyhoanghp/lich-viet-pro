/**
 * Smart Planner (Phase F, LOG #059, v2.0.0 — prototype UI_UX_REDESIGN §4.6).
 * Nhập câu tự nhiên → chips trích xuất → 3 phương án (Cân bằng ⚖️ / Deadline ⏰ /
 * Tập trung 🎯) + "vì sao" → xem khối, bỏ khối không muốn → Áp N khối
 * (createEvent + undo/RT/cloud tự qua service). KHÔNG ghi DB trước khi bấm Áp.
 * Minh bạch: bộ phân tích cục bộ, không cloud AI (§5.1).
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n, type TranslationKey } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import { useEventRange } from '../events/useEvents';
import { createEvent } from '../events/eventService';
import { parsePlanRequest, type ParsedPlan } from './planParser';
import {
  fmtHhmm,
  generatePlans,
  type PlanBlock,
  type PlanOption,
  type StrategyId,
} from './planEngine';

const EXAMPLE_VI = 'Tuần tới tôi cần hoàn thành báo cáo 3 giờ, học tiếng Anh 2 giờ, xử lý hồ sơ 4 giờ. Ưu tiên báo cáo trước thứ Tư, không bố trí tối thứ Sáu.';

interface Analysis {
  parsed: ParsedPlan;
  options: Record<StrategyId, PlanOption>;
}

export function PlannerBody(): React.JSX.Element {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const [text, setText] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [optionId, setOptionId] = useState<StrategyId>('balanced');
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [applying, setApplying] = useState(false);
  const [appliedCount, setAppliedCount] = useState<number | null>(null);
  const rangeFrom = useMemo(() => new Date(), []);
  const horizonFrom = analysis ? new Date(`${analysis.parsed.horizonStart}T00:00:00`) : rangeFrom;
  const horizonTo = analysis ? new Date(`${analysis.parsed.horizonEnd}T23:59:59`) : rangeFrom;
  const events = useEventRange(horizonFrom, horizonTo);

  const analyze = (): void => {
    const now = new Date();
    const parsed = parsePlanRequest(text, now);
    const options = generatePlans({
      items: parsed.items,
      avoids: parsed.avoids,
      horizonStart: parsed.horizonStart,
      horizonEnd: parsed.horizonEnd,
      events: (events ?? []).map((e) => ({ start: e.start, end: e.end, allDay: e.allDay })),
      workStartMin: settings.workStartMin,
      workEndMin: settings.workEndMin,
      now,
    });
    setAnalysis({ parsed, options });
    setOptionId('balanced');
    setRemoved(new Set());
    setAppliedCount(null);
  };

  const option = analysis ? analysis.options[optionId] : null;
  const blocks = useMemo(
    () => (option ? option.blocks.filter((b) => !removed.has(`${b.item}@${b.date}@${b.startMin}`)) : []),
    [option, removed],
  );
  const removedInfo = option
    ? option.blocks.filter((b) => removed.has(`${b.item}@${b.date}@${b.startMin}`)).length
    : 0;

  const toggleRemove = (b: PlanBlock): void => {
    const key = `${b.item}@${b.date}@${b.startMin}`;
    setRemoved((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const apply = async (): Promise<void> => {
    if (!analysis) return;
    setApplying(true);
    try {
      for (const b of blocks) {
        const item = analysis.parsed.items[b.item];
        await createEvent({
          title: b.parts > 1 ? `${item.title} (${b.part}/${b.parts})` : item.title,
          startDate: b.date,
          startTime: fmtHhmm(b.startMin),
          endDate: b.date,
          endTime: fmtHhmm(b.endMin),
          allDay: false,
          calendarKind: 'solar',
          reminders: [],
          color: null,
          categoryId: null,
          location: null,
          notes: 'Smart Planner',
        });
      }
      setAppliedCount(blocks.length);
      setAnalysis(null);
      setText('');
    } finally {
      setApplying(false);
    }
  };

  const cancel = (): void => {
    setAnalysis(null);
    setText('');
    setAppliedCount(null);
  };

  const weekdayLabel = (iso: string): string => {
    const d = new Date(`${iso}T12:00:00`);
    const locale = language === 'vi' ? 'vi-VN' : 'en-US';
    return new Intl.DateTimeFormat(locale, { weekday: 'short', day: '2-digit', month: '2-digit' }).format(d);
  };

  const whyText = (opt: PlanOption): string => {
    const [id, blocksN, daysN, splitsN, unschedN] = opt.why.split('|');
    void id;
    return t('planner.why.' + opt.id as TranslationKey, {
      n: Number(blocksN),
      days: Number(daysN),
      splits: Number(splitsN),
      unsched: Number(unschedN),
    });
  };

  const optionCards: Array<{ id: StrategyId; icon: string; labelKey: TranslationKey }> = [
    { id: 'balanced', icon: '⚖️', labelKey: 'planner.option.balanced' },
    { id: 'deadline', icon: '⏰', labelKey: 'planner.option.deadline' },
    { id: 'focus', icon: '🎯', labelKey: 'planner.option.focus' },
  ];

  return (
    <div className="page planner-page">
      {appliedCount !== null && (
        <div className="card planner-done" data-testid="planner-done">
          <div style={{ fontSize: 32 }}>✅</div>
          <h3>{t('planner.applied', { n: appliedCount })}</h3>
          <div className="planner-done-actions">
            <button type="button" className="btn primary" onClick={() => navigate('/calendar')}>
              {t('planner.viewCalendar')}
            </button>
            <button type="button" className="btn secondary" onClick={() => setAppliedCount(null)}>
              {t('planner.planMore')}
            </button>
          </div>
        </div>
      )}

      {!analysis && appliedCount === null && (
        <div className="card planner-input-card">
          <label className="field-caption" htmlFor="planner-input">{t('planner.inputLabel')}</label>
          <textarea
            id="planner-input"
            className="input planner-input"
            data-testid="planner-input"
            rows={3}
            placeholder={t('planner.placeholder')}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="planner-input-actions">
            <button
              type="button"
              className="btn secondary"
              data-testid="planner-example"
              onClick={() => setText(EXAMPLE_VI)}
            >
              {t('planner.example')}
            </button>
            <button
              type="button"
              className="btn primary"
              data-testid="planner-analyze"
              disabled={!text.trim()}
              onClick={analyze}
            >
              {t('planner.analyze')}
            </button>
          </div>
        </div>
      )}

      {analysis && (
        <>
          <div className="card" data-testid="planner-parsed">
            <div className="section-label">{t('planner.parsedTitle')}</div>
            {analysis.parsed.items.length === 0 ? (
              <div className="muted">{t('planner.noParse')}</div>
            ) : (
              <>
                <div className="nb-chips" style={{ paddingLeft: 0 }}>
                  {analysis.parsed.items.map((it, i) => (
                    <span key={i} className="chip planner-chip-item" data-testid={`planner-item-${i}`}>
                      🧩 {it.title} · {it.minutes >= 60 ? `${Math.round((it.minutes / 60) * 10) / 10}h` : `${it.minutes}′`}
                      {it.deadline ? ` · ⏰ ${t('planner.beforeDay', { day: weekdayLabel(it.deadline) })}` : ''}
                      {it.high ? ` · ${t('planner.priorityHigh')}` : ''}
                    </span>
                  ))}
                  {analysis.parsed.avoids.map((a, i) => (
                    <span key={`a${i}`} className="chip warn planner-chip-item">
                      🚫 {a.label}
                    </span>
                  ))}
                </div>
                <div className="muted planner-horizon">
                  {t('planner.horizon', { from: weekdayLabel(analysis.parsed.horizonStart), to: weekdayLabel(analysis.parsed.horizonEnd) })}
                </div>
              </>
            )}
          </div>

          <div className="section-label">{t('planner.optionsTitle')}</div>
          <div className="planner-options">
            {optionCards.map((o) => {
              const opt = analysis.options[o.id];
              return (
                <button
                  key={o.id}
                  type="button"
                  className={`card planner-option${optionId === o.id ? ' active' : ''}`}
                  data-testid={`planner-option-${o.id}`}
                  onClick={() => { setOptionId(o.id); setRemoved(new Set()); }}
                >
                  <div className="planner-option-head">
                    <span>{o.icon} {t(o.labelKey)}</span>
                    {o.id === 'balanced' && <span className="chip brand">{t('planner.recommended')}</span>}
                  </div>
                  <div className="muted planner-why">{whyText(opt)}</div>
                </button>
              );
            })}
          </div>

          {option && (
            <>
              <div className="card" data-testid="planner-preview">
                <div className="section-label">{t('planner.previewTitle')}</div>
                {blocks.length === 0 ? (
                  <div className="muted">{t('planner.noBlocks')}</div>
                ) : (
                  blocks.map((b) => {
                    const item = analysis.parsed.items[b.item];
                    return (
                      <div key={`${b.item}@${b.date}@${b.startMin}`} className="set-row as-button planner-block">
                        <span className="planner-block-main">
                          <span className="planner-block-title">
                            {item.title}
                            {b.parts > 1 ? ` (${b.part}/${b.parts})` : ''}
                          </span>
                          <span className="muted search-hit-sub">
                            {weekdayLabel(b.date)} · {fmtHhmm(b.startMin)}–{fmtHhmm(b.endMin)}
                            {item.deadline ? ` · ⏰ ${t('planner.beforeDay', { day: weekdayLabel(item.deadline) })}` : ''}
                          </span>
                        </span>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={t('planner.remove')}
                          data-testid={`planner-remove-${b.item}-${b.startMin}`}
                          onClick={() => toggleRemove(b)}
                        >
                          ✕
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {option.unscheduled.length > 0 && (
                <div className="card" data-testid="planner-unscheduled">
                  <div className="section-label">{t('planner.unscheduled')}</div>
                  {option.unscheduled.map((u, i) => (
                    <div key={i} className="planner-unsched-row">
                      <span>⚠️ {analysis.parsed.items[u.item].title}</span>
                      <span className="chip danger">{t(`planner.reason.${u.reason}` as TranslationKey)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="planner-apply-row">
                <button type="button" className="btn secondary" data-testid="planner-cancel" onClick={cancel}>
                  {t('planner.cancel')}
                </button>
                <button
                  type="button"
                  className="btn primary"
                  data-testid="planner-apply"
                  disabled={blocks.length === 0 || applying}
                  onClick={() => void apply()}
                >
                  {applying ? '…' : t('planner.apply', { n: blocks.length })}
                </button>
              </div>
              {removedInfo > 0 && (
                <div className="muted planner-removed-note">{t('planner.removedNote', { n: removedInfo })}</div>
              )}
            </>
          )}
        </>
      )}

      <div className="muted planner-transparency" data-testid="planner-transparency">
        🔒 {t('planner.transparency')}
      </div>
    </div>
  );
}

export function PlannerPage(): React.JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <button type="button" className="icon-btn" aria-label={t('common.back')} onClick={() => navigate('/')}>
            ‹
          </button>
          <div className="page-title">{t('planner.title')}</div>
          <span style={{ width: 44 }} />
        </div>
      </header>
      <PlannerBody />
    </>
  );
}
