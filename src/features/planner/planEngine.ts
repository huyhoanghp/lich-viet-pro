/**
 * Smart Planner — Planning Engine (Phase F, LOG #059, v2.0.0; đặc tả §5.3).
 * Thuần + deterministic. Ràng buộc cứng: không trùng sự kiện (findFreeSlots),
 * không vượt deadline, không vượt khung cấm, không xếp vào quá khứ.
 * Ràng buộc mềm: balanced = trải theo load thấp nhất; deadline = xếp sớm nhất
 * + chia ≤120′; focus = khối lớn nguyên vẹn, ưu tiên sáng sớm.
 * KHÔNG ghi DB — chỉ sinh khối đề xuất; áp dụng do UI xử lý qua eventService.
 */

import { findFreeSlots, type FreeSlot, type Interval } from '../freeslot/freeSlot';
import type { AvoidRule, PlanItem } from './planParser';
import { endMinutesFrom } from '../../lib/timeSpan';

export interface FixedEventLike {
  start: string; // ISO local 'YYYY-MM-DDTHH:mm' (CalendarEvent.start)
  end: string;
  allDay: boolean;
}

export interface PlanEngineInput {
  items: PlanItem[];
  avoids: AvoidRule[];
  horizonStart: string;
  horizonEnd: string;
  events: FixedEventLike[];
  workStartMin: number;
  workEndMin: number;
  now: Date;
}

export type StrategyId = 'balanced' | 'deadline' | 'focus';

export interface PlanBlock {
  /** index trong mảng items đầu vào */
  item: number;
  /** ngày ISO */
  date: string;
  startMin: number;
  endMin: number;
  /** khối thứ mấy của item (1-based) / tổng số khối */
  part: number;
  parts: number;
}

export type UnscheduledReason = 'over_deadline' | 'no_slot';

export interface UnscheduledInfo {
  item: number;
  reason: UnscheduledReason;
}

export interface PlanOption {
  id: StrategyId;
  /** chuỗi thống kê 'blocks|daysUsed|splits|unscheduled' — UI dịch thành "vì sao" */
  why: string;
  blocks: PlanBlock[];
  unscheduled: UnscheduledInfo[];
  /** tổng phút đã xếp */
  totalMin: number;
  /** số ngày có khối */
  daysUsed: number;
  /** số khối do chia nhỏ */
  splits: number;
}

const pad2 = (n: number): string => `${n}`.padStart(2, '0');

function isoOf(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function dateOf(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function weekdayOf(iso: string): number {
  const g = dateOf(iso).getDay();
  return g === 0 ? 8 : g;
}

function minutesOf(isoDateTime: string): number | null {
  const m = isoDateTime.match(/T(\d{2}):(\d{2})/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function hhmm(min: number): string {
  return `${pad2(Math.floor(min / 60))}:${pad2(min % 60)}`;
}

export function fmtHhmm(min: number): string {
  return hhmm(min);
}

/** Chia nhỏ: mỗi khối ≤ maxChunk, số phần ít nhất. */
function chunksOf(minutes: number, maxChunk: number): number[] {
  if (minutes <= maxChunk) return [minutes];
  const parts = Math.ceil(minutes / maxChunk);
  const base = Math.floor(minutes / parts);
  const chunks: number[] = [];
  let left = minutes;
  for (let i = 0; i < parts; i++) {
    const c = i === parts - 1 ? left : base;
    chunks.push(c);
    left -= c;
  }
  return chunks;
}

/** Bận cố định trong 1 ngày: sự kiện (qua nửa đêm → tách interval) + khung cấm + phần quá khứ (hôm nay). */
function busyOf(dayIso: string, input: PlanEngineInput): Interval[] {
  const busy: Interval[] = [];
  for (const evl of input.events) {
    if (evl.allDay) continue;
    if (!evl.start.startsWith(dayIso)) continue;
    // LOG #067: end qua nửa đêm → tách [start,24h] + [0,phần khuya] thay vì ép rỗng
    const em = endMinutesFrom(evl.start, evl.end);
    const s = minutesOf(evl.start);
    if (em === null || s === null) continue;
    if (em <= 1440) {
      busy.push({ start: s, end: Math.max(em, s) });
    } else {
      busy.push({ start: s, end: 1440 });
      busy.push({ start: 0, end: em - 1440 });
    }
  }
  // sự kiện hôm trước tràn sang hôm nay (khuya) — phần 00:00..end coi như bận
  for (const evl of input.events) {
    if (evl.allDay) continue;
    if (evl.start.startsWith(dayIso) || !evl.end.startsWith(dayIso)) continue;
    const e = minutesOf(evl.end);
    if (e === null || e <= 0) continue;
    busy.push({ start: 0, end: e });
  }
  const wd = weekdayOf(dayIso);
  for (const a of input.avoids) {
    if (a.weekday === wd && a.toMin > a.fromMin) busy.push({ start: a.fromMin, end: a.toMin });
  }
  if (dayIso === isoOf(input.now)) {
    const nowMin = input.now.getHours() * 60 + input.now.getMinutes();
    busy.push({ start: 0, end: Math.min(1440, nowMin + 30) }); // không xếp vào quá khứ/30' tới
  }
  return busy;
}

interface Candidate {
  day: string;
  slot: FreeSlot;
}

interface Ctx {
  days: string[];
  input: PlanEngineInput;
}

function makeCtx(input: PlanEngineInput): Ctx {
  const days: string[] = [];
  const start = dateOf(input.horizonStart);
  const end = dateOf(input.horizonEnd);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    days.push(isoOf(d));
  }
  return { days, input };
}

/** Toàn bộ ngày (đủ điều kiện) có khung rảnh ≥ duration. */
function candidatesFor(ctx: Ctx, duration: number, eligible: (day: string) => boolean): Candidate[] {
  const { workStartMin, workEndMin } = ctx.input;
  const out: Candidate[] = [];
  for (const day of ctx.days) {
    if (!eligible(day)) continue;
    const slots = findFreeSlots(busyOf(day, ctx.input), workStartMin, workEndMin, duration);
    for (const slot of slots) out.push({ day, slot });
  }
  return out;
}

const byEarliest = (a: Candidate, b: Candidate): number =>
  a.day.localeCompare(b.day) || a.slot.start - b.slot.start;

function genOption(
  ctx: Ctx,
  order: number[],
  chunker: (minutes: number) => number[],
  compare: (a: Candidate, b: Candidate, load: Map<string, number>) => number,
): { blocks: PlanBlock[]; unscheduled: UnscheduledInfo[] } {
  const blocks: PlanBlock[] = [];
  const unscheduled: UnscheduledInfo[] = [];
  const load = new Map<string, number>();

  for (const idx of order) {
    const item = ctx.input.items[idx];
    const chunkLens = chunker(item.minutes);
    const placed: PlanBlock[] = [];
    let reason: UnscheduledReason = 'no_slot';
    for (const len of chunkLens) {
      const cands = candidatesFor(ctx, len, (day) => !(item.deadline && day >= item.deadline));
      if (cands.length === 0) {
        reason = item.deadline ? 'over_deadline' : 'no_slot';
        break;
      }
      // loại khối chồng khối đã đặt của CÙNG item (các phần nối tiếp không đè nhau)
      const free = cands.filter(
        (c) => !placed.some((p) => p.date === c.day && p.startMin < c.slot.start + len && p.endMin > c.slot.start),
      );
      const pool = free.length > 0 ? free : cands;
      pool.sort((a, b) => compare(a, b, load));
      const chosen = pool[0];
      load.set(chosen.day, (load.get(chosen.day) ?? 0) + len);
      placed.push({
        item: idx,
        date: chosen.day,
        startMin: chosen.slot.start,
        endMin: chosen.slot.start + len,
        part: placed.length + 1,
        parts: chunkLens.length,
      });
    }
    if (placed.length === chunkLens.length) {
      blocks.push(...placed);
    } else {
      unscheduled.push({ item: idx, reason });
    }
  }
  return { blocks, unscheduled };
}

const byLoadThenDay = (a: Candidate, b: Candidate, load: Map<string, number>): number =>
  (load.get(a.day) ?? 0) - (load.get(b.day) ?? 0) || byEarliest(a, b);

/** Sinh 3 phương án. Không bao giờ ném — thiếu gì trả unscheduled với lý do. */
export function generatePlans(input: PlanEngineInput): Record<StrategyId, PlanOption> {
  const ctx = makeCtx(input);
  const items = input.items;
  const idxByDeadline = items
    .map((it, i) => ({ i, dl: it.deadline ?? '9999-12-31', size: it.minutes }))
    .sort((a, b) => a.dl.localeCompare(b.dl) || b.size - a.size)
    .map((x) => x.i);
  const idxBySize = items
    .map((it, i) => ({ i, size: it.minutes }))
    .sort((a, b) => b.size - a.size)
    .map((x) => x.i);

  const balanced = genOption(
    ctx,
    idxByDeadline,
    (m) => (m <= 120 ? [m] : chunksOf(m, Math.ceil(m / 2))),
    byLoadThenDay,
  );
  const deadline = genOption(ctx, idxByDeadline, (m) => chunksOf(m, 120), byEarliest);
  const focus = genOption(ctx, idxBySize, (m) => [m], byEarliest);

  const mk = (id: StrategyId, st: { blocks: PlanBlock[]; unscheduled: UnscheduledInfo[] }): PlanOption => ({
    id,
    why: `${st.blocks.length}|${new Set(st.blocks.map((b) => b.date)).size}|${st.blocks.filter((b) => b.parts > 1).length}|${st.unscheduled.length}`,
    blocks: st.blocks,
    unscheduled: st.unscheduled,
    totalMin: st.blocks.reduce((s, b) => s + (b.endMin - b.startMin), 0),
    daysUsed: new Set(st.blocks.map((b) => b.date)).size,
    splits: st.blocks.filter((b) => b.parts > 1).length,
  });

  return {
    balanced: mk('balanced', balanced),
    deadline: mk('deadline', deadline),
    focus: mk('focus', focus),
  };
}
