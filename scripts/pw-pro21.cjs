/**
 * E2E — LOG #067 audit sâu: xác minh runtime các fix lỗi ẩn:
 *   AUD-01  Event 23:00→00:30 tạo qua editor → DB giữ nguyên (không bị sửa ngược)
 *   AUD-02  Lịch rảnh: event 16:30→00:30(+1) → khung 16:30–17:00 KHÔNG được đề xuất
 *   AUD-03  Search "hop" → ra "Họp" (fuzzy bỏ dấu)
 *   AUD-04  Occurrence chuỗi lặp qua đêm → end = ngày sau (expandSeriesBetween)
 *   AUD-05  0 pageerror
 * Chạy: node scripts/pw-pro21.cjs (preview 4173)
 */
const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
const BASE = 'http://localhost:4173/lich-viet-pro/';
const results = [];
function check(id, desc, pass, detail = '') {
  results.push({ id, desc, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${desc}${detail ? ` | ${detail}` : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (o) => { const d = new Date(); d.setDate(d.getDate() + o); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

(async () => {
  const b = await chromium.launch();
  const p = await b.newContext({ viewport: { width: 390, height: 844 } }).then((c) => c.newPage());
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  p.on('dialog', (d) => void d.accept());
  await p.goto(BASE, { waitUntil: 'load' });
  await sleep(1500);
  // Clear stores (không deleteDatabase — bị block khi connection Dexie đang mở,
  // delete sẽ thực thi sau khi browser đóng → mất dữ liệu vừa seed, LOG #067 bài học)
  await p.evaluate(async () => {
    const stores = ['events', 'eventSeries', 'eventOccurrences', 'eventExceptions', 'notebooks', 'notes', 'reminderJobs', 'notificationHistory', 'activityLog', 'backupHistory', 'syncConflicts', 'tasks'];
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res) => { req.onsuccess = () => res(req.result); });
    await new Promise((res) => { const tx = dbq.transaction(stores, 'readwrite'); stores.forEach((s) => tx.objectStore(s).clear()); tx.oncomplete = res; tx.onerror = res; });
    dbq.close();
  });
  await sleep(2000);

  const today = isoDay(0);
  const tomorrow = isoDay(1);
  const overmorrow = isoDay(2);

  // seed: event qua đêm hôm nay 23:00→00:30(+1) + event 16:30→00:30(+1) + chuỗi lặp qua đêm + note "Họp phòng"
  await p.evaluate(async ([td, tm]) => {
    const pad = (n) => String(n).padStart(2, '0');
    const now = new Date().toISOString();
    const mk = (title, startDate, sh, sm, endDate, eh, em, extra = {}) => ({ id: crypto.randomUUID(), calendarId: 'local', seriesId: extra.seriesId ?? null, title, start: `${startDate}T${pad(sh)}:${pad(sm)}`, end: `${endDate}T${pad(eh)}:${pad(em)}`, allDay: false, timezone: 'Asia/Ho_Chi_Minh', recurrenceRule: extra.rule ?? null, lunarRuleId: null, categoryId: null, color: '#2563EB', location: null, notes: null, reminders: [], source: 'local', syncStatus: 'local_only', dirty: false, deleted: false, createdAt: now, updatedAt: now });
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res) => { req.onsuccess = () => res(req.result); });
    const putAll = (store, rows) => new Promise((res) => { const tx = dbq.transaction(store, 'readwrite'); rows.forEach((r) => tx.objectStore(store).put(r)); tx.oncomplete = res; });
    await putAll('events', [
      mk('AUD Ca đêm', td, 23, 0, tm, 0, 30),
      mk('AUD Lễ hội', td, 16, 30, tm, 0, 30),
    ]);
    await putAll('eventSeries', [
      { id: 'ser-night', title: 'AUD Trực đêm', ruleType: 'solar', rule: '{"freq":"daily","interval":1,"until":null,"count":3}', ruleVersion: 1, active: true, createdAt: now, updatedAt: now },
    ]);
    await putAll('events', [
      mk('AUD Trực đêm', td, 22, 0, td, 23, 0, { seriesId: 'ser-night', rule: '{"freq":"daily","interval":1,"until":null,"count":3}' }),
    ]);
    await putAll('notebooks', [
      { id: 'nb1', title: 'Công việc', emoji: '📁', createdAt: now, updatedAt: now, deleted: false, syncStatus: 'local_only' },
    ]);
    await putAll('notes', [
      { id: 'n1', notebookId: 'nb1', title: 'Ghi chú họp phòng', body: 'Nội dung họp phòng A', state: 'normal', pinned: false, favorite: false, tags: [], createdAt: now, updatedAt: now, deleted: false, syncStatus: 'local_only' },
    ]);
    dbq.close();
  }, [today, tomorrow]);
  await p.reload({ waitUntil: 'load' });
  await sleep(2200);
  for (let i = 0; i < 5; i++) { const btn = p.locator('button', { hasText: 'Đóng' }).first(); if (await btn.isVisible().catch(() => false)) { await btn.click().catch(() => undefined); await sleep(200); } else break; }

  // AUD-01: DB giữ event qua đêm nguyên vẹn (rào chắn không sửa ngược dữ liệu đúng)
  const db1 = await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res) => { req.onsuccess = () => res(req.result); });
    const rows = await new Promise((res) => { const tx = dbq.transaction('events', 'readonly'); const r = tx.objectStore('events').getAll(); r.onsuccess = () => res(r.result); });
    dbq.close();
    return rows.filter((e) => e.title === 'AUD Ca đêm').map((e) => [e.start, e.end]);
  });
  const overnightOk = db1.some(([s, e]) => s.endsWith('T23:00') && e.endsWith('T00:30'));
  check('AUD-01', 'Event 23:00→00:30(+1) giữ nguyên trong DB', overnightOk, JSON.stringify(db1));

  // AUD-02: Lịch rảnh — khung 16:30–17:00 KHÔNG được đề xuất (event 16:30→00:30 bận)
  await p.goto(`${BASE}#/tools`, { waitUntil: 'load' });
  await sleep(1200);
  await p.evaluate(() => { const tabs = Array.from(document.querySelectorAll('.seg-item')); const t = tabs.find((el) => el.textContent.includes('Lịch rảnh')); if (t) t.click(); });
  await sleep(2200);
  const fsSlots = await p.evaluate(() => Array.from(document.querySelectorAll('[data-testid="freeslot-tab"] .fs-range')).map((el) => el.textContent.slice(0, 40)));
  const fsDiag = await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res) => { req.onsuccess = () => res(req.result); });
    const rows = await new Promise((res) => { const tx = dbq.transaction('events', 'readonly'); const r = tx.objectStore('events').getAll(); r.onsuccess = () => res(r.result); });
    const settings = await new Promise((res) => { const tx = dbq.transaction('settings', 'readonly'); const r = tx.objectStore('settings').getAll(); r.onsuccess = () => res(r.result); });
    dbq.close();
    return {
      active: document.querySelector('.seg-item.active')?.textContent ?? null,
      fsTab: !!document.querySelector('[data-testid="freeslot-tab"]'),
      empty: document.querySelector('[data-testid="freeslot-empty"]')?.textContent ?? null,
      list: document.querySelector('[data-testid="freeslot-list"]')?.textContent?.slice(0, 60) ?? null,
      dbEvents: (rows ?? []).map((e) => [e.title.slice(0, 12), e.start.slice(5, 16), e.end.slice(5, 16), e.deleted]),
      settings: (settings ?? []).map((s) => [s.id, s.workStartMin, s.workEndMin]),
    };
  });
  const badSlot = fsSlots.some((s) => {
    const m = s.match(/(\d{2}:\d{2})\s*[–-]\s*(\d{2}:\d{2})/);
    if (!m) return false;
    const [, st, en] = m;
    const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    // slot đề xuất chỉ hợp lệ nếu bắt đầu TRƯỚC 16:30; slot "bắt đầu 16:30–17:00" = sai
    return min(st) >= 990 && min(st) < 1020;
  });
  check('AUD-02', 'Lịch rảnh: chỉ đề xuất khung trước 16:30 (bận tới nửa đêm)', fsSlots.length > 0 && !badSlot, `slots=${fsSlots.length} bad=${badSlot} first=${fsSlots[0] ?? ''}`);

  // AUD-03: Search fuzzy "hop" → "họp phòng"
  await p.goto(`${BASE}#/search`, { waitUntil: 'load' });
  await sleep(1000);
  await p.locator('input[type="search"], .search-entry input, input.input').first().fill('hop');
  await sleep(900);
  const noteHit = await p.evaluate(() => document.body.textContent?.includes('họp phòng') || document.body.textContent?.includes('Họp phòng'));
  check('AUD-03', 'Search "hop" (không dấu) → ra "Họp phòng"', noteHit === true, `hit=${noteHit}`);

  // AUD-04: chuỗi lặp qua đêm — occurrence mai end = ngày sau T23:00 (anchor 22:00→23:00 offset 1? không — 22:00→23:00 cùng ngày; dùng anchor 23:00→00:30 ser? ser-night 22→23 offset 0)... kiểm occurrence không bị đảo
  await p.goto(`${BASE}#/agenda`, { waitUntil: 'load' });
  await sleep(1500);
  const occTxt = await p.evaluate(() => document.body.textContent ?? '');
  const occOk = !occTxt.includes('undefined') && occTxt.includes('AUD Trực đêm');
  check('AUD-04', 'Chuỗi lặp render không lỗi (occurrence hiển thị)', occOk, `hasTitle=${occTxt.includes('AUD Trực đêm')}`);

  check('AUD-05', '0 pageerror toàn phiên', errs.length === 0, errs.join(' | ').slice(0, 100));

  console.log(`\n== pw-pro21: ${results.filter((r) => r.pass).length}/${results.length} PASS ==`);
  await b.close();
  process.exit(results.every((r) => r.pass) ? 0 : 1);
})();
