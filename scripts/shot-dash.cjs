/**
 * Seed dữ liệu mẫu + chụp screenshots Dashboard BEFORE/AFTER — LOG #065.
 * Dùng: node scripts/shot-dash.cjs before|after
 */
const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
const BASE = 'http://localhost:4173/lich-viet-pro/';
const MODE = process.argv[2] || 'before';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (offsetDays) => { const d = new Date(); d.setDate(d.getDate() + offsetDays); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

async function seed(p) {
  await p.evaluate(async (pre) => {
    const now = new Date().toISOString();
    const mk = (title, hour, offset) => {
      const d = new Date(); d.setDate(d.getDate() + offset);
      d.setHours(hour, 0, 0, 0);
      const e = new Date(d); e.setHours(hour + 1, 0, 0, 0);
      const p2 = (n) => String(n).padStart(2, '0');
      const loc = (x) => `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}T${p2(x.getHours())}:${p2(x.getMinutes())}`;
      return { id: crypto.randomUUID(), calendarId: 'local', seriesId: null, title, start: loc(d), end: loc(e), allDay: false, timezone: 'Asia/Ho_Chi_Minh', recurrenceRule: null, lunarRuleId: null, categoryId: null, color: '#2563EB', location: offset === 0 ? 'Phòng họp A' : null, notes: null, reminders: [], source: 'local', syncStatus: 'local_only', dirty: false, deleted: false, createdAt: now, updatedAt: now };
    };
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res) => { req.onsuccess = () => res(req.result); });
    const putAll = (store, rows) => new Promise((res) => { const tx = dbq.transaction(store, 'readwrite'); rows.forEach((r) => tx.objectStore(store).put(r)); tx.oncomplete = res; });
    const h = new Date().getHours();
    const events = [mk('Họp nhóm dự án', Math.max(h - 1, 7), 0), mk('Trưa với khách hàng', Math.max(h + 1, 12), 0), mk('Tập gym', 19, 0), mk('Khám nha sĩ', 9, 1), mk('Họp quý (Q1)', 14, 3)];
    for (let i = 0; i < 8; i++) events.push(mk(`Sự kiện đầy lịch ${i + 1}`, 8 + (i % 10), 2));
    await putAll('events', events);
    const tasks = [];
    const due = (offset, hour) => { const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(hour, 0, 0, 0); return d.toISOString().slice(0, 16); };
    tasks.push({ id: 't1', title: 'Nộp báo cáo tháng (QUÁ HẠN)', done: false, priority: 'high', due: due(-2, 17), notes: null, createdAt: now, updatedAt: now, deleted: false, syncStatus: 'local_only', dirty: false, glistId: null, gtaskId: null });
    tasks.push({ id: 't2', title: 'Trả lời email đối tác', done: false, priority: 'mid', due: due(0, 18), notes: null, createdAt: now, updatedAt: now, deleted: false, syncStatus: 'local_only', dirty: false, glistId: null, gtaskId: null });
    tasks.push({ id: 't3', title: 'Đọc tài liệu thiết kế', done: false, priority: 'low', due: due(2, 20), notes: null, createdAt: now, updatedAt: now, deleted: false, syncStatus: 'local_only', dirty: false, glistId: null, gtaskId: null });
    await putAll('tasks', tasks);
    await putAll('docProfiles', [
      { id: 'd1', title: 'Căn cước công dân', kind: 'idcard', number: '001', issuedAt: '2018-01-01', expiresAt: pre.docExpired, reminders: [30, 7], notes: null, archived: false, createdAt: now, updatedAt: now, deleted: false, syncStatus: 'local_only', dirty: false, maintUnit: null, maintInterval: null, maintLast: null, maintNext: null },
      { id: 'd2', title: 'Đăng kiểm xe ô tô', kind: 'vehicle', number: '30A', issuedAt: '2024-06-01', expiresAt: pre.docSoon, reminders: [30, 7], notes: null, archived: false, createdAt: now, updatedAt: now, deleted: false, syncStatus: 'local_only', dirty: false, maintUnit: 'km', maintInterval: 10000, maintLast: 95000, maintNext: 105000, maintNextDate: pre.maintSoon },
    ]);
    await putAll('milestones', [
      { id: 'm1', title: 'Kỷ niệm cưới ông bà', kind: 'wedding', dateISO: pre.annivSoon, calendarKind: 'lunar', lunarDay: 19, lunarMonth: 11, lunarLeap: false, yearly: true, icon: '💍', photo: null, notes: '', remindDaysBefore: 7, archived: false, createdAt: now, updatedAt: now },
      { id: 'm2', title: 'Sinh nhật mẹ', kind: 'birth', dateISO: pre.annivFar, calendarKind: 'solar', lunarDay: null, lunarMonth: null, lunarLeap: false, yearly: true, icon: '🎂', photo: null, notes: '', remindDaysBefore: 7, archived: false, createdAt: now, updatedAt: now },
    ]);
    dbq.close();
  }, {
    docExpired: isoDay(-10),
    docSoon: isoDay(20),
    maintSoon: isoDay(12),
    annivSoon: isoDay(10),
    annivFar: isoDay(40),
  });
}

async function shot(p, name) {
  await p.screenshot({ path: `artifacts/dashboard-audit/${MODE}-${name}.png`, fullPage: true });
  console.log('saved', `${MODE}-${name}.png`);
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newContext({ viewport: { width: 390, height: 844 } }).then((c) => c.newPage());
  p.on('dialog', (d) => void d.accept());
  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => { const dbs = await indexedDB.databases(); for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; }); });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);
  await seed(p);
  await p.reload({ waitUntil: 'load' });
  await sleep(2200);
  // đóng các reminder toast (không che nội dung bằng chứng)
  for (let i = 0; i < 6; i++) {
    const btn = p.locator('button', { hasText: 'Đóng' }).first();
    if (await btn.isVisible().catch(() => false)) { await btn.click().catch(() => undefined); await sleep(250); } else break;
  }

  await shot(p, '390-light');
  // dark
  await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await sleep(400);
  await shot(p, '390-dark');
  await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  // 360 + 430 + huge
  await p.setViewportSize({ width: 360, height: 740 });
  await sleep(500);
  await shot(p, '360-light');
  await p.setViewportSize({ width: 430, height: 932 });
  await sleep(500);
  await shot(p, '430-light');
  await p.evaluate(() => document.documentElement.setAttribute('data-fontsize', 'huge'));
  await sleep(500);
  await shot(p, '390-huge');
  await b.close();
  console.log('DONE', MODE);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
