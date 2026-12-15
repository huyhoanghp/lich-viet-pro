/**
 * P10#5 E2E — Time Blocking (Khối giờ kéo-thả) + Focus Mode (LOG #046).
 * Preview 4173. Kịch bản:
 *   PRO-E2E-18a: cal-switch 5 view; "Khối giờ" render + block đúng vị trí 9h
 *   PRO-E2E-18b: kéo block +1h → DB start đổi (snap 15′)
 *   PRO-E2E-18c: click block (không kéo) → detail mở
 *   PRO-E2E-18d: kéo quá đáy → clamp 23:30 (không văng)
 *   PRO-E2E-19a: Focus — sự kiện đang diễn ra + đếm ngược + kế tiếp
 *   PRO-E2E-19b: Dashboard nút 🎯 → /focus; idle khi không có sự kiện
 * Chạy: node scripts/pw-pro3.cjs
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

async function idbEvents(p) {
  return p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const all = await new Promise((res) => { const tx = db.transaction('events', 'readonly'); const r = tx.objectStore('events').getAll(); r.onsuccess = () => res(r.result); });
    db.close();
    return all.filter((e) => !e.deleted);
  });
}

async function createEventUI(p, title) {
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1500);
  await p.locator('.vp-active .fab').click();
  await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await sleep(400);
  await p.locator('.sheet input.input').first().fill(title);
  await p.locator('.sheet-actions .btn.primary').click();
  await sleep(700);
}

/** Ghi trực tiếp 1 sự kiện có giờ tương đối so với bây giờ (phút). */
async function addTimedEvent(p, title, offsetStartMin, offsetEndMin) {
  return p.evaluate(([title, os, oe]) => {
    const pad = (n) => `${n}`.padStart(2, '0');
    const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const now = new Date();
    const s = new Date(now.getTime() + os * 60000);
    const e = new Date(now.getTime() + oe * 60000);
    const iso = () => new Date().toISOString();
    const ev = {
      id: crypto.randomUUID(),
      calendarId: 'local',
      title,
      start: fmt(s),
      end: fmt(e),
      allDay: false,
      categoryId: null,
      seriesId: null,
      recurrenceRule: null,
      location: null,
      notes: null,
      color: null,
      deleted: false,
      syncStatus: 'new',
      dirty: true,
      source: 'local',
      createdAt: iso(),
      updatedAt: iso(),
      remindMinutes: null,
    };
    return new Promise((res, rej) => {
      const req = indexedDB.open('lich-viet-pro');
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('events', 'readwrite');
        tx.objectStore('events').put(ev);
        tx.oncomplete = () => { db.close(); res(ev.id); };
        tx.onerror = () => rej(tx.error);
      };
      req.onerror = () => rej(req.error);
    });
  }, [title, offsetStartMin, offsetEndMin]);
}

(async () => {
  const b = await chromium.launch();

  // ==== PRO-E2E-18a: view Khối giờ + vị trí block ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 } }).then((c) => c.newPage());
    await createEventUI(p, 'PRO3 Họp sáng');
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(500);
    const tg = await p.locator('[data-testid="timegrid"]').isVisible();
    const segCount = await p.locator('.seg.cal-switch .seg-item').count();
    const block = p.locator('[data-testid="tg-block"]').first();
    const blockVisible = await block.isVisible();
    const top = await block.evaluate((el) => Math.round(el.getBoundingClientRect().top));
    const scroll = await p.locator('.tg-scroll').evaluate((el) => Math.round(el.getBoundingClientRect().top));
    const topRel = top - scroll;
    check('PRO-E2E-18a', '5 view + Khối giờ render + block 9h ở ~504px', tg && segCount === 5 && blockVisible && Math.abs(topRel - 504) < 30, `seg=${segCount} top=${topRel}`);
    await p.context().close();
  }

  // ==== PRO-E2E-18b: kéo block +1h → DB 10:00 ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 } }).then((c) => c.newPage());
    await createEventUI(p, 'PRO3 Kéo thử');
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(400);
    const block = p.locator('[data-testid="tg-block"]').first();
    const box = await block.boundingBox();
    // kéo xuống 56px = +1h (snap 15′)
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.down();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 56, { steps: 8 });
    await sleep(200);
    await p.mouse.up();
    await sleep(1200);
    const evs = await idbEvents(p);
    const ev = evs.find((e) => e.title === 'PRO3 Kéo thử');
    check('PRO-E2E-18b', 'kéo +1h → DB start 10:00', ev && ev.start.slice(11, 16) === '10:00', `start=${ev?.start}`);
    await p.context().close();
  }

  // ==== PRO-E2E-18c: click block → detail (không drag) ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 } }).then((c) => c.newPage());
    await createEventUI(p, 'PRO3 Click thử');
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(400);
    const block = p.locator('[data-testid="tg-block"]').first();
    const box = await block.boundingBox();
    await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await sleep(600);
    const detailOpen = await p.locator('.sheet:has-text("PRO3 Click thử")').count();
    check('PRO-E2E-18c', 'click block → chi tiết mở', detailOpen > 0);
    await p.context().close();
  }

  // ==== PRO-E2E-18d: kéo quá đáy → clamp 23:30, không văng ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 } }).then((c) => c.newPage());
    const pageErrors = [];
    p.on('pageerror', (e) => pageErrors.push(String(e)));
    await createEventUI(p, 'PRO3 Kéo đáy');
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(400);
    const block = p.locator('[data-testid="tg-block"]').first();
    const box = await block.boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.down();
    await p.mouse.move(box.x + box.width / 2, box.y + 24 * 56 + 200, { steps: 12 });
    await sleep(200);
    await p.mouse.up();
    await sleep(1200);
    const evs = await idbEvents(p);
    const ev = evs.find((e) => e.title === 'PRO3 Kéo đáy');
    // block 09:00–10:00 (60′) → clamp max start 23:00, end 00:00 ngày kế
    const clamped = ev && ev.start.slice(11, 16) === '23:00' && /T00:00$/.test(ev.end) && ev.end.slice(0, 10) !== ev.start.slice(0, 10);
    check('PRO-E2E-18d', 'kéo quá đáy → clamp 23:00 (end 00:00 ngày kế) + 0 pageerror', clamped && pageErrors.length === 0, `start=${ev?.start} end=${ev?.end} err=${pageErrors.length}`);
    await p.context().close();
  }

  // ==== PRO-E2E-19a/b: Focus Mode ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 } }).then((c) => c.newPage());
    await p.goto(BASE, { waitUntil: 'load' });
    await sleep(1500);
    // ghi 2 sự kiện: đang diễn ra (−15′ → +45′) + kế tiếp (+2h → +3h)
    await addTimedEvent(p, 'PRO3 Đang diễn ra', -15, 45);
    await addTimedEvent(p, 'PRO3 Kế tiếp', 120, 180);
    // Dashboard nút 🎯
    const entry = p.locator('[data-testid="focus-entry"]');
    const entryVisible = await entry.isVisible();
    await entry.click();
    await sleep(700);
    const url = p.url();
    const current = await p.locator('[data-testid="focus-current"]').isVisible().catch(() => false);
    const title = current ? await p.locator('[data-testid="focus-current"] .focus-title').textContent() : '';
    const countdown = current ? await p.locator('[data-testid="focus-countdown"]').textContent() : '';
    const next = await p.locator('[data-testid="focus-next"]').isVisible().catch(() => false);
    const nextText = next ? await p.locator('[data-testid="focus-next"]').textContent() : '';
    check('PRO-E2E-19a.1', 'Dashboard nút 🎯 → /focus', entryVisible && url.includes('#/focus'), url);
    check('PRO-E2E-19a.2', 'Focus: sự kiện đang diễn ra + đếm ngược', current && title === 'PRO3 Đang diễn ra' && /phút|min/.test(countdown ?? ''), `${title} | ${countdown}`);
    check('PRO-E2E-19a.3', 'Focus: khối KẾ TIẾP hiện (2h nữa)', next && (nextText ?? '').includes('PRO3 Kế tiếp'), nextText?.slice(0, 60));
    // quay lại, xóa sự kiện → idle
    await p.goto(BASE + '#/', { waitUntil: 'load' });
    await sleep(1200);
    await p.evaluate(async () => {
      const req = indexedDB.open('lich-viet-pro');
      const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
      await new Promise((res) => { const tx = db.transaction('events', 'readwrite'); tx.objectStore('events').clear(); tx.oncomplete = () => { db.close(); res(); }; });
    });
    await p.goto(BASE + '#/focus', { waitUntil: 'load' });
    await sleep(900);
    const idle = await p.locator('[data-testid="focus-idle"]').isVisible().catch(() => false);
    check('PRO-E2E-19b', 'Focus idle khi không có sự kiện', idle);
    await p.context().close();
  }

  await b.close();
  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== PW-PRO3: ${results.length - fails.length}/${results.length} PASS ====`);
  if (fails.length > 0) {
    fails.forEach((f) => console.log(`  FAILED: ${f.id} ${f.desc}`));
    process.exit(1);
  }
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
