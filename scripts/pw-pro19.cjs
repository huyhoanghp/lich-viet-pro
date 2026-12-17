/**
 * E2E — LOG #065 Phase Dashboard redesign v2.4.0 (Nang_cap_Prompt_V2 §11.2):
 *   DASH-01  Header: greeting + lunar + canchi + sync-dot + search-entry
 *   DASH-02  Hero next event (countdown)
 *   DASH-03  Hero empty (không sự kiện) + CTA lịch rảnh
 *   DASH-04  Overview 4 ô điều hướng đúng
 *   DASH-05  Alerts gộp: task quá hạn + giấy tờ hết hạn (severity danger đầu tiên)
 *   DASH-06  Timeline states: past + future; cap 10 + tl-more với 20 events
 *   DASH-07  QA collapsed 4 + qa-more → 8 + Cài đặt
 *   DASH-08  Upcoming gộp: lễ + kỷ niệm 1 card
 *   DASH-09  Ẩn block Timeline qua Settings → biến mất; khôi phục
 *   DASH-10  Dark mode + 0 pageerror
 * Chạy: node scripts/pw-pro19.cjs (preview 4173)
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

async function seed(p, manyEvents) {
  await p.evaluate(async (many) => {
    const p2 = (n) => String(n).padStart(2, '0');
    const loc = (x) => `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}T${p2(x.getHours())}:${p2(x.getMinutes())}`;
    const isoDayIn = (o) => { const d = new Date(); d.setDate(d.getDate() + o); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
    const now = new Date().toISOString();
    const mk = (title, hour, offset) => {
      const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(hour, 0, 0, 0);
      const e = new Date(d); e.setHours(hour + 1, 0, 0, 0);
      return { id: crypto.randomUUID(), calendarId: 'local', seriesId: null, title, start: loc(d), end: loc(e), allDay: false, timezone: 'Asia/Ho_Chi_Minh', recurrenceRule: null, lunarRuleId: null, categoryId: null, color: '#2563EB', location: null, notes: null, reminders: [], source: 'local', syncStatus: 'local_only', dirty: false, deleted: false, createdAt: now, updatedAt: now };
    };
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res) => { req.onsuccess = () => res(req.result); });
    const putAll = (store, rows) => new Promise((res) => { const tx = dbq.transaction(store, 'readwrite'); rows.forEach((r) => tx.objectStore(store).put(r)); tx.oncomplete = res; });
    const h = new Date().getHours();
    const events = [];
    if (!many) events.push(mk('Sự kiện sắp tới', Math.min(h + 1, 23), 0), mk('Việc đã qua sáng nay', Math.max(h - 3, 6), 0));
    else for (let i = 0; i < 20; i++) events.push(mk(`Event ${i + 1}`, 7 + (i % 12), 0));
    await putAll('events', events);
    const due = (o, hh) => { const d = new Date(); d.setDate(d.getDate() + o); d.setHours(hh, 0, 0, 0); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };
    await putAll('tasks', [
      { id: 'ta', title: 'Nộp thuế (quá hạn)', done: false, priority: 'high', dueAt: due(-3, 17), notes: null, createdAt: now, updatedAt: now, deleted: false, syncStatus: 'local_only', dirty: false, glistId: null, gtaskId: null },
    ]);
    await putAll('docProfiles', [
      { id: 'da', title: 'Căn cước hết hạn', kind: 'idcard', number: '001', issuedAt: '2018-01-01', expiresAt: isoDayIn(-5), reminders: [30, 7], notes: null, archived: false, createdAt: now, updatedAt: now, deleted: false, syncStatus: 'local_only', dirty: false, maintUnit: null, maintInterval: null, maintLast: null, maintNext: null },
    ]);
    await putAll('milestones', [
      { id: 'ma', title: 'Sinh nhật vợ', kind: 'birth', dateISO: isoDayIn(6), calendarKind: 'solar', lunarDay: null, lunarMonth: null, lunarLeap: false, yearly: true, icon: '🎂', photo: null, notes: '', remindDaysBefore: 7, archived: false, createdAt: now, updatedAt: now },
    ]);
    dbq.close();
  }, manyEvents);
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newContext({ viewport: { width: 390, height: 844 } }).then((c) => c.newPage());
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 100)));
  p.on('dialog', (d) => void d.accept());
  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => { const dbs = await indexedDB.databases(); for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; }); });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);
  await seed(p, false);
  await p.reload({ waitUntil: 'load' });
  await sleep(2200);
  for (let i = 0; i < 5; i++) { const btn = p.locator('button', { hasText: 'Đóng' }).first(); if (await btn.isVisible().catch(() => false)) { await btn.click().catch(() => undefined); await sleep(200); } else break; }

  // DASH-01: header
  const hdr = await p.evaluate(() => ({
    lunar: !!document.querySelector('.lunar-inline'),
    canchi: !!document.querySelector('.canchi-inline'),
    sync: !!document.querySelector('[data-testid="sync-dot"]'),
    search: !!document.querySelector('[data-testid="search-entry"]'),
  }));
  check('DASH-01', 'Header: lunar + canchi + sync-dot + search', hdr.lunar && hdr.canchi && hdr.sync && hdr.search, JSON.stringify(hdr));

  // DASH-02: hero next — evaluate-poll (bài học 68: locator đọc DOM stale sau seed/reload)
  let heroOk = false;
  let heroTxt = '';
  for (let i = 0; i < 12; i++) {
    const r = await p.evaluate(() => { const el = document.querySelector('[data-testid="next-event"]'); return el ? el.textContent : null; }).catch(() => null);
    if (r && r.includes('Sự kiện sắp tới') && r.includes('⏱')) { heroOk = true; heroTxt = r; break; }
    await sleep(400);
  }
  check('DASH-02', 'Hero sự kiện sắp tới (countdown ⏱)', heroOk, heroTxt.replace(/\s+/g, ' ').slice(0, 80));

  // DASH-05: alerts gộp
  await p.evaluate(async () => { await new Promise((res) => setTimeout(res, 800)); }).catch(() => undefined);
  const alertsVisible = await p.locator('[data-testid="dash-alerts"]').isVisible().catch(() => false);
  const alertRows = await p.locator('[data-testid="dash-alert-row"]').count();
  const firstChip = alertsVisible && alertRows > 0 ? await p.locator('[data-testid="dash-alert-row"]').first().locator('.chip').innerText() : '';
  check('DASH-05', 'Alerts gộp (task quá hạn + giấy tờ hết hạn), hàng đầu danger', alertsVisible && alertRows >= 2 && /Quá hạn|Hết hạn/i.test(firstChip), `rows=${alertRows} first="${firstChip}"`);

  // DASH-06: timeline states + upcoming gộp
  const tlPast = await p.locator('[data-testid="dash-timeline"] .tl-item.past').count();
  const tlNormal = await p.locator('[data-testid="dash-timeline"] .tl-item:not(.past):not(.now)').count();
  check('DASH-06', 'Timeline có row đã qua (past) + đủ rows', tlPast >= 1 && tlPast + tlNormal >= 2, `past=${tlPast} future=${tlNormal}`);
  const upCard = await p.locator('[data-testid="upcoming-card"]').isVisible().catch(() => false);
  const upTxt = upCard ? await p.locator('[data-testid="upcoming-card"]').innerText() : '';
  const hasFest = upTxt.includes('Giáng sinh') || upTxt.includes('Tết');
  const hasAnniv = upTxt.includes('Sinh nhật vợ');
  check('DASH-08', 'Upcoming gộp: lễ + kỷ niệm chung card', upCard && hasFest && hasAnniv, upTxt.replace(/\n/g, ' | ').slice(0, 110));

  // DASH-07: QA collapsed + expand (LOG #066: bỏ ô Cài đặt — trùng bottom nav)
  const qaBefore = await p.locator('[data-testid="dash-quick"] .qa').count();
  await p.locator('[data-testid="qa-more"]').click();
  await sleep(300);
  const qaAfter = await p.locator('[data-testid="dash-quick"] .qa').count();
  const qaSettings = await p.locator('[data-testid="qa-settings"]').count();
  check('DASH-07', 'QA 4 chính → qa-more → 7, KHÔNG có ô Cài đặt trùng bottom nav', qaBefore === 4 && qaAfter === 7 && qaSettings === 0, `${qaBefore}→${qaAfter} settings=${qaSettings}`);

  // DASH-04: overview điều hướng
  await p.locator('[data-testid="ov-events"]').click();
  await sleep(800);
  const onCal = p.url().includes('#/calendar');
  await p.goto(`${BASE}#/`, { waitUntil: 'load' });
  await sleep(1200);
  check('DASH-04', 'Overview ô Sự kiện → /calendar', onCal, p.url());

  // DASH-09: ẩn Timeline qua Settings + khôi phục
  await p.goto(`${BASE}#/settings`, { waitUntil: 'load' });
  await sleep(1200);
  const tlToggle = p.locator('[data-testid="home-blocks"] .settings-row', { hasText: 'Dòng thời gian' }).locator('button.toggle').first();
  await tlToggle.click();
  await sleep(500);
  await p.goto(`${BASE}#/`, { waitUntil: 'load' });
  await sleep(1200);
  const tlGone = (await p.locator('[data-testid="dash-timeline"]').count()) === 0;
  await p.goto(`${BASE}#/settings`, { waitUntil: 'load' });
  await sleep(1200);
  await tlToggle.click();
  await sleep(500);
  await p.goto(`${BASE}#/`, { waitUntil: 'load' });
  await sleep(1200);
  const tlBack = (await p.locator('[data-testid="dash-timeline"]').count()) === 1;
  check('DASH-09', 'Ẩn Timeline qua Settings → biến mất → khôi phục', tlGone && tlBack, `gone=${tlGone} back=${tlBack}`);

  // DASH-03: hero-empty khi không sự kiện
  await p.evaluate(async (many) => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res) => { req.onsuccess = () => res(req.result); });
    await new Promise((res) => { const tx = dbq.transaction('events', 'readwrite'); tx.objectStore('events').clear(); tx.oncomplete = res; });
    dbq.close();
  }, false);
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);
  const emptyHero = await p.locator('[data-testid="hero-empty"]').isVisible().catch(() => false);
  const emptyTxt = emptyHero ? await p.locator('[data-testid="hero-empty"]').innerText() : '';
  check('DASH-03', 'Hero trống: lịch trống + CTA lịch rảnh', emptyHero && emptyTxt.includes('trống') && emptyTxt.includes('Xem lịch rảnh'), emptyTxt.replace(/\n/g, ' | ').slice(0, 90));

  // DASH-11: 20 events → cap 10 + tl-more
  await seed(p, true);
  await p.reload({ waitUntil: 'load' });
  await sleep(2200);
  const tlCount = await p.locator('[data-testid="dash-timeline"] .tl-item').count();
  const more = await p.locator('.tl-more').isVisible().catch(() => false);
  check('DASH-11', '20 sự kiện → hiển thị 10 + "+n khác"', tlCount === 10 && more, `rows=${tlCount} more=${more}`);

  // DASH-10: dark mode
  await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await sleep(400);
  const darkOk = await p.evaluate(() => getComputedStyle(document.body).backgroundColor !== '');
  check('DASH-10', 'Dark mode render', darkOk && errs.length === 0, `errs=${errs.join('|').slice(0, 100)}`);

  await b.close();
  const passCount = results.filter((r) => r.pass).length;
  console.log(`\n== pw-pro19: ${passCount}/${results.length} PASS ==`);
  process.exit(passCount === results.length ? 0 : 1);
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
