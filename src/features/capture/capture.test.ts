import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import { parseCapture, titleOf, dateOf, timeOf, locationOf, guessDoc, lunarOf, stripDiacritics } from './captureParser';
import { autoLevels } from './imagePrep';
import { findColumnGap, linesOf, reflowColumns, type OcrWord } from './columnReflow';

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

  it('CAP-05: giờ "14:00" và "14h30"; OCR o↔0 ("o8:oo" thiệp cưới)', () => {
    expect(timeOf('lúc 14:00 tại A')).toBe(840);
    expect(timeOf('14h30 bắt đầu')).toBe(870);
    expect(timeOf('Vào lúc o8:oo')).toBe(480);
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

describe('CAP — M2/M3 v2.1.1 (thiệp cưới: poster date + Can Chi + reflow cột)', () => {
  it('CAP-19: poster "CHỦ NHẬT 27 THÁNG 12" (xếp dọc) → 27/12/2026', () => {
    expect(dateOf('CHỦ NHẬT\n27\nTHÁNG 12', TUE)).toBe('2026-12-27');
    expect(dateOf('CHỦ NHẬT 27 THÁNG 12', TUE)).toBe('2026-12-27');
  });

  it('CAP-20: "27 tháng 12" không năm, chưa qua → năm hiện tại', () => {
    expect(dateOf('cưới 27 tháng 12', TUE)).toBe('2026-12-27');
  });

  it('CAP-21: Can Chi "Bính Ngọ" → 2026 → 19/11 âm = 27/12 dương', () => {
    expect(lunarOf('nhằm ngày 19 tháng 11 năm Bính Ngọ', TUE)).toBe('2026-12-27');
    expect(lunarOf('ngày 5 tháng 8 năm Giáp Tý', TUE)).toBe('1984-08-31');
  });

  it('CAP-22: Can Chi KHÔNG DẤU (OCR mất dấu) "nam Binh Ngo" vẫn khớp', () => {
    expect(lunarOf('Nhim ngay 19 thang 11 nam Binh Ngo', TUE)).toBe('2026-12-27');
  });

  it('CAP-23: thiệp cưới đầy đủ → dương ưu tiên, đề xuất Sự kiện', () => {
    const p = parseCapture(
      'Trân trọng báo tin LỄ TÂN HÔN của con chúng tôi\nCHỦ NHẬT\n27\nTHÁNG 12\nVào lúc 08:00\nHôn lễ được cử hành tại TƯ GIA\n(Nhằm ngày 19 tháng 11 năm Bính Ngọ)',
      TUE,
    );
    expect(p.suggest).toBe('event');
    expect(p.dateISO).toBe('2026-12-27');
    expect(p.timeMin).toBe(480);
    expect(p.location).toBe('TƯ GIA');
  });

  it('CAP-24: chỉ có âm lịch (không dương) → dùng lunar2Solar', () => {
    const p = parseCapture('Đám cưới con chúng tôi\n(Nhằm ngày 19 tháng 11 năm Bính Ngọ)', TUE);
    expect(p.dateISO).toBe('2026-12-27');
    expect(p.suggest).toBe('event');
  });

  it('CAP-25: từ khóa tân hôn KHÔNG có ngày vẫn đề xuất event… không — cần ngày', () => {
    // không ngày → note (đúng logic cũ: dateISO điều kiện event/task)
    const p = parseCapture('Lễ tân hôn gia đình', TUE);
    expect(p.suggest).toBe('note');
  });

  it('CAP-26: stripDiacritics — "Đoàn Thị Búp" → "doan thi bup"', () => {
    expect(stripDiacritics('ĐOÀN THỊ BÚP')).toBe('doan thi bup');
  });

  it('CAP-27: reflow 2 cột (bbox giả) — không trộn dòng', () => {
    // 2 cột: trái "LÊ MINH TÂM / LÊ VĂN TÁM", phải "NGUYỄN THỊ TÀO / ĐOÀN THỊ BÚP"
    const w = (text: string, x0: number, y0: number): OcrWord => ({ text, x0, y0, x1: x0 + 90, y1: y0 + 20 });
    const words: OcrWord[] = [
      w('LÊ', 40, 20), w('MINH', 140, 20), w('TÂM', 240, 20),
      w('LÊ', 40, 60), w('VĂN', 140, 60), w('TÁM', 240, 60),
      w('NGUYỄN', 420, 20), w('THỊ', 520, 20), w('TÀO', 610, 20),
      w('ĐOÀN', 420, 60), w('THỊ', 520, 60), w('BÚP', 610, 60),
    ];
    const gap = findColumnGap(words, 700);
    expect(gap).toBeGreaterThan(330);
    expect(gap).toBeLessThan(430);
    const text = reflowColumns(words, 700);
    expect(text).not.toBeNull();
    const lines = text?.split('\n') ?? [];
    expect(lines[0]).toBe('LÊ MINH TÂM');
    expect(lines[1]).toBe('LÊ VĂN TÁM');
    expect(lines[3]).toBe('NGUYỄN THỊ TÀO');
    expect(lines[4]).toBe('ĐOÀN THỊ BÚP');
    expect(linesOf(words).length).toBe(2);
  });

  it('CAP-28: autoLevels dãn histogram ảnh tối (thuần)', () => {
    const px = new Uint8ClampedArray(4 * 4 * 4);
    // nền 80 (gỗ tối), chữ 130 — dải hẹp
    for (let i = 0; i < px.length; i += 4) {
      px[i] = 80; px[i + 1] = 80; px[i + 2] = 80; px[i + 3] = 255;
    }
    px[0] = 130; px[1] = 130; px[2] = 130;
    autoLevels(px);
    expect(px[4]).toBe(0); // 80 → min → 0
    expect(px[0]).toBe(255); // 130 → max → 255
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
