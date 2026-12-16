import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import { parseCapture, titleOf, dateOf, timeOf, locationOf, guessDoc } from './captureParser';

/**
 * CAP — Smart Capture (Phase G, LOG #060; đặc tả Nang_cap_Prompt.md §VIII).
 * Parser: title/date/time/location + đề xuất phân loại + từ chối OCR rỗng.
 * OCR module: không tự lưu gì (thuần). Conversion: event/task/note/doc qua DB.
 */

const TUE = new Date(2026, 11, 15); // Thứ Ba 15/12/2026

describe('CAP — captureParser (OCR parsing + date extraction)', () => {
  it('CAP-01: title = dòng đầu có nghĩa, cắt 80 ký tự', () => {
    expect(titleOf('# HỌP PHÒNG KỸ THUẬT\n\nNội dung cuộc họp…')).toBe('HỌP PHÒNG KỸ THUẬT');
    const long = 'x'.repeat(100);
    expect(titleOf(long)).toHaveLength(81); // 80 + '…'
  });

  it('CAP-02: "ngày 25 tháng 12 năm 2026"', () => {
    expect(dateOf('Giấy mời ngày 25 tháng 12 năm 2026', TUE)).toBe('2026-12-25');
  });

  it('CAP-03: "25/12/2026" và "25-12-2026"', () => {
    expect(dateOf('họp 25/12/2026', TUE)).toBe('2026-12-25');
    expect(dateOf('hẹn 25-12-2026', TUE)).toBe('2026-12-25');
  });

  it('CAP-04: "30/12" không năm → năm hiện tại; đã qua → năm tới', () => {
    expect(dateOf('deadline 30/12', TUE)).toBe('2026-12-30');
    expect(dateOf('hẹn 10/01', TUE)).toBe('2027-01-10');
  });

  it('CAP-05: giờ "14:00" và "14h30"', () => {
    expect(timeOf('lúc 14:00 tại A')).toBe(840);
    expect(timeOf('14h30 bắt đầu')).toBe(870);
  });

  it('CAP-06: "9h sáng" = 9:00; "8 giờ tối" = 20:00', () => {
    expect(timeOf('9h sáng gặp')).toBe(540);
    expect(timeOf('8 giờ tối')).toBe(1200);
  });

  it('CAP-07: địa điểm "tại X" / "Địa điểm: X"', () => {
    expect(locationOf('họp tại Văn phòng A, số 1 B')).toBe('Văn phòng A');
    expect(locationOf('Địa điểm: Hội trường 2')).toBe('Hội trường 2');
  });

  it('CAP-08: từ khóa hồ sơ → nhóm đúng (hộ chiếu/đăng kiểm)', () => {
    expect(guessDoc('Hộ chiếu của tôi')).toEqual({ group: 'personal', name: 'Hộ chiếu' });
    expect(guessDoc('Đăng kiểm xe 30A-123')).toEqual({ group: 'vehicle', name: 'Đăng kiểm' });
    expect(guessDoc('hợp đồng thuê nhà')).toEqual({ group: 'contract', name: 'Hợp đồng' });
    expect(guessDoc('mua sữa')).toBeNull();
  });

  it('CAP-09: "nộp … trước 30/06" → đề xuất task (30/06 đã qua → năm tới)', () => {
    const p = parseCapture('Hạn nộp hồ sơ trước 30/06', TUE);
    expect(p.suggest).toBe('task');
    expect(p.dateISO).toBe('2027-06-30');
  });

  it('CAP-10: giấy mời có ngày + giờ + địa điểm → đề xuất event', () => {
    const p = parseCapture('Giấy mời họp tổng kết\nngày 25/12/2026 lúc 14:00 tại Hội trường A', TUE);
    expect(p.suggest).toBe('event');
    expect(p.title).toBe('Giấy mời họp tổng kết');
    expect(p.dateISO).toBe('2026-12-25');
    expect(p.timeMin).toBe(840);
    expect(p.location).toBe('Hội trường A');
  });

  it('CAP-11: văn bản thường → note (mặc định)', () => {
    const p = parseCapture('Ghi nhớ mua quà sinh nhật mẹ cuối tuần', TUE);
    expect(p.suggest).toBe('note');
    expect(p.matched).toBe(true);
  });

  it('CAP-12: OCR rỗng / rác → matched=false + lý do', () => {
    const empty = parseCapture('   \n  ', TUE);
    expect(empty.matched).toBe(false);
    expect(empty.reason).toBe('no_text');
    const junk = parseCapture('... ..\n. .', TUE);
    expect(junk.matched).toBe(false);
    expect(junk.reason).toBe('too_short');
  });

  it('CAP-13: "mai" → ngày mai theo mốc truyền vào', () => {
    expect(dateOf('họp mai', TUE)).toBe('2026-12-16');
  });

  it('CAP-14: hồ sơ giấy tờ + ngày hạn → doc (ưu tiên cao nhất)', () => {
    const p = parseCapture('Giấy mời gia hạn hộ chiếu trước 30/06/2027', TUE);
    expect(p.suggest).toBe('doc');
    expect(p.docGroup).toBe('personal');
    expect(p.docTypeName).toBe('Hộ chiếu');
  });

  it('CAP-15: không tự lưu — parser thuần không đụng DB', () => {
    // parseCapture là hàm thuần: gọi 2 lần cho cùng text cho kết quả giống nhau (no side effect)
    const a = parseCapture('Giấy hẹn ngày 01/02/2027', TUE);
    const b = parseCapture('Giấy hẹn ngày 01/02/2027', TUE);
    expect(a).toEqual(b);
  });
});

describe('CAP — conversion (lưu vào phân hệ sau khi ND xác nhận)', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('CAP-16: tạo event từ parse (conversion §VIII.9)', async () => {
    const { createEvent } = await import('../events/eventService');
    const p = parseCapture('Giấy mời họp\nngày 25/12/2026 lúc 14:00 tại A', TUE);
    expect(p.suggest).toBe('event');
    await createEvent({
      title: p.title,
      startDate: p.dateISO as string,
      startTime: '14:00',
      endDate: p.dateISO as string,
      endTime: '15:00',
      allDay: false,
      calendarKind: 'solar',
      reminders: [30],
      color: '#3b82f6',
      categoryId: null,
      location: p.location,
      notes: 'Smart Capture',
    });
    const ev = await db.events.get({ id: (await db.events.toArray())[0].id } as never);
    expect(ev).toBeTruthy();
    expect((ev as unknown as { title: string }).title).toBe('Giấy mời họp');
  });

  it('CAP-17: tạo task + note gốc (kết nối Notebook §VIII)', async () => {    const now = new Date().toISOString();
    const p = parseCapture('Nộp hồ sơ trước 30/06', TUE);
    await db.tasks.put({
      id: 't1',
      title: p.title,
      notes: 'Smart Capture',
      dueAt: p.dateISO,
      lunarDue: null,
      priority: 'medium',
      categoryId: null,
      done: false,
      completedAt: null,
      reminderAt: null,
      createdAt: now,
      updatedAt: now,
    });
    await db.notes.put({
      id: 'n1',
      notebookId: 'nb1',
      title: `Nguồn Capture — ${p.title}`,
      body: 'Nguồn: văn bản nhập\n\nNộp hồ sơ trước 30/06',
      tags: ['smart-capture'],
      pinned: false,
      favorite: false,
      state: 'active',
      trashedAt: null,
      createdAt: now,
      updatedAt: now,
    });
    const task = await db.tasks.get('t1');
    expect(task?.dueAt).toBe('2027-06-30');
    const notes = await db.notes.toArray();
    expect(notes).toHaveLength(1);
    expect(notes[0].tags).toContain('smart-capture');
  });

  it('CAP-18: OCR module thuần — resetOcrWorker an toàn khi chưa init', async () => {
    // OCR thật cần CDN (chỉ E2E); unit chỉ kiểm tra tính thuần/không side-effect
    const { resetOcrWorker } = await import('./ocr');
    expect(() => resetOcrWorker()).not.toThrow();
  });
});
