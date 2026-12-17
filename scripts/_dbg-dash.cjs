const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
const BASE = 'http://localhost:4173/lich-viet-pro/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch();
  const p = await b.newContext({ viewport: { width: 390, height: 844 } }).then((c) => c.newPage());
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 100)));
  p.on('dialog', (d) => void d.accept());
  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => { const dbs = await indexedDB.databases(); for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; }); });
  await p.reload({ waitUntil: 'load' });
  await sleep(2200);
  // tạo 1 sự kiện để timeline + overview có dữ liệu
  await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res) => { req.onsuccess = () => res(req.result); });
    await new Promise((res) => {
      const tx = dbq.transaction('events', 'readwrite');
      const now = new Date().toISOString();
      const h = new Date().getHours();
      tx.objectStore('events').put({ id: 'e1', calendarId: 'local', seriesId: null, title: 'Họp nhóm dự án', start: new Date(new Date().setHours(h + 1, 0, 0, 0)).toISOString().slice(0, 16), end: new Date(new Date().setHours(h + 2, 0, 0, 0)).toISOString().slice(0, 16), allDay: false, timezone: 'Asia/Ho_Chi_Minh', recurrenceRule: null, lunarRuleId: null, categoryId: null, color: '#2563EB', location: 'Phòng họp A', notes: null, reminders: [15], source: 'local', syncStatus: 'local_only', dirty: false, deleted: false, createdAt: now, updatedAt: now });
      tx.oncomplete = res;
    });
    dbq.close();
  });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);
  const probe = await p.evaluate(() => {
    const qa = [...document.querySelectorAll('.qa-grid .qa')];
    const ov = [...document.querySelectorAll('.overview-grid .ov')];
    const tlRows = [...document.querySelectorAll('[data-testid="dash-timeline"] .tl-item')];
    const tlRow0 = tlRows[0] ? getComputedStyle(tlRows[0]) : null;
    return {
      qaCount: qa.length,
      qaTexts: qa.map((x) => x.innerText.trim().replace(/\n/g, ' ')),
      ovClickable: ov.every((x) => x.tagName === 'BUTTON'),
      tlRowCount: tlRows.length,
      tlPadding: tlRow0 ? tlRow0.padding : null,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    };
  });
  console.log(JSON.stringify(probe, null, 1));
  await p.screenshot({ path: 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/dash-after.png', fullPage: true });
  console.log('pageerrors:', errs.length);
  await b.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
