import { describe, expect, it } from 'vitest';
import { generatePlans, type PlanEngineInput } from './planEngine';

function baseInput(over: Partial<PlanEngineInput>): PlanEngineInput {
  return {
    items: [{ raw: 'Việc A 1 giờ', title: 'Việc A', minutes: 60, deadline: null, high: false }],
    avoids: [],
    horizonStart: '2026-12-17',
    horizonEnd: '2026-12-18',
    events: [],
    workStartMin: 8 * 60,
    workEndMin: 17 * 60,
    now: new Date(2026, 11, 17, 7, 0),
    ...over,
  };
}

describe('PLAN-X — Planner với sự kiện qua nửa đêm (LOG #067)', () => {
  it('PLAN-X1: workEnd 24h + ca trực 23:00→00:30(+1) → KHÔNG xếp khối đè 23:00–24:00', () => {
    const res = generatePlans(
      baseInput({
        events: [{ start: '2026-12-17T23:00', end: '2026-12-18T00:30', allDay: false }],
        workEndMin: 1440,
      }),
    );
    for (const opt of Object.values(res)) {
      for (const b of opt.blocks) {
        if (b.date !== '2026-12-17') continue;
        const overlap = b.startMin < 1440 && b.endMin > 1380; // đè [1380,1440]
        expect(overlap).toBe(false);
      }
    }
  });

  it('PLAN-X2: không ca trực → việc 60′ xếp thành công (totalMin = 60)', () => {
    const res = generatePlans(baseInput({ workEndMin: 1440 }));
    expect(Object.values(res).some((opt) => opt.totalMin === 60)).toBe(true);
  });
});
