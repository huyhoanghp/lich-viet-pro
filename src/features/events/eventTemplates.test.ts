import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import { createEvent } from '../events/eventService';
import {
  deleteTemplate,
  listTemplates,
  saveTemplateFromEvent,
  templateToEventInput,
} from './eventTemplates';

describe('TPL-8.9 mẫu sự kiện', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('TPL-01: lưu sự kiện làm mẫu — giữ title/giờ/reminders/màu/notes, đứng đầu', async () => {
    const id = await createEvent({
      title: 'Họp nhóm hằng tuần',
      startDate: '2026-03-10',
      startTime: '08:30',
      endDate: '2026-03-10',
      endTime: '09:30',
      allDay: false,
      calendarKind: 'solar',
      reminders: [15, 60],
      color: '#EA580C',
      categoryId: null,
      location: 'Phòng họp A',
      notes: 'Mang laptop',
    });
    const ev = (await db.events.get(id))!;
    await saveTemplateFromEvent(ev);
    const list = await listTemplates();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      title: 'Họp nhóm hằng tuần',
      allDay: false,
      startTime: '08:30',
      endTime: '09:30',
      reminders: [15, 60],
      color: '#EA580C',
      location: 'Phòng họp A',
      notes: 'Mang laptop',
      sortOrder: 0,
    });
  });

  it('TPL-02: lưu thêm mẫu mới → sortOrder đẩy, mẫu mới đầu danh sách', async () => {
    const ev1 = (await db.events.get(await createEvent({
      title: 'A',
      startDate: '2026-03-10',
      startTime: '09:00',
      endDate: '2026-03-10',
      endTime: '10:00',
      allDay: false,
      calendarKind: 'solar',
      reminders: [],
      color: null,
      categoryId: null,
      location: null,
      notes: null,
    })))!;
    await saveTemplateFromEvent(ev1);
    const ev2 = (await db.events.get(await createEvent({
      title: 'B',
      startDate: '2026-03-11',
      startTime: '11:00',
      endDate: '2026-03-11',
      endTime: '12:00',
      allDay: false,
      calendarKind: 'solar',
      reminders: [],
      color: null,
      categoryId: null,
      location: null,
      notes: null,
    })))!;
    await saveTemplateFromEvent(ev2);
    const list = await listTemplates();
    expect(list).toHaveLength(2);
    expect(list[0]?.title).toBe('B');
    expect(list[0]?.sortOrder).toBe(0);
    expect(list[1]?.title).toBe('A');
    expect(list[1]?.sortOrder).toBe(1);
  });

  it('TPL-03: templateToEventInput — ngày từ caller, giờ/allDay đúng', async () => {
    const ev = (await db.events.get(await createEvent({
      title: 'Cả ngày',
      startDate: '2026-03-10',
      startTime: '09:00',
      endDate: '2026-03-10',
      endTime: '09:00',
      allDay: true,
      calendarKind: 'solar',
      reminders: [1440],
      color: '#059669',
      categoryId: null,
      location: null,
      notes: null,
    })))!;
    await saveTemplateFromEvent(ev);
    const tpl = (await listTemplates())[0]!;
    const input = templateToEventInput(tpl, '2026-04-01');
    expect(input).toMatchObject({
      title: 'Cả ngày',
      startDate: '2026-04-01',
      endDate: '2026-04-01',
      allDay: true,
      reminders: [1440],
      color: '#059669',
      calendarKind: 'solar',
    });
  });

  it('TPL-04: xóa mẫu', async () => {
    const ev = (await db.events.get(await createEvent({
      title: 'Tạm',
      startDate: '2026-03-10',
      startTime: '09:00',
      endDate: '2026-03-10',
      endTime: '10:00',
      allDay: false,
      calendarKind: 'solar',
      reminders: [],
      color: null,
      categoryId: null,
      location: null,
      notes: null,
    })))!;
    const tplId = await saveTemplateFromEvent(ev);
    expect(await listTemplates()).toHaveLength(1);
    await deleteTemplate(tplId);
    expect(await listTemplates()).toHaveLength(0);
  });
});
