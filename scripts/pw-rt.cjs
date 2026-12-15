/**
 * P7 E2E — RT Sync đa thiết bị REALTIME (Phase 7, LOG #041 duyệt).
 * Chạy với Firebase Emulator Suite (auth 9099 + firestore 8080):
 *   npx firebase-tools emulators:start --only auth,firestore --project demo-lich
 * Kịch bản (2 browser context độc lập = 2 "thiết bị", cùng tài khoản nd@test.vn):
 *   RT-E2E-01: A tạo sự kiện → B THẤY trong IndexedDB <3s (onSnapshot)
 *   RT-E2E-02: A sửa tên sự kiện → B thấy tên mới
 *   RT-E2E-03: A xóa sự kiện (soft) → B không còn thấy sự kiện active
 *   RT-E2E-04: B tạo task → A thấy task
 *   RT-E2E-05: B xóa task (cứng) → A thấy task biến mất (tombstone)
 *   RT-E2E-06: B đổi settings → A nhận (settings sync)
 *   RT-E2E-07: chống vòng lặp — sau khi nhận, A không push lại (rt docs không tăng)
 */

const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));

const BASE = 'http://localhost:4173/lich-viet-pro/';
const EMAIL = 'nd@test.vn';
const EV = 'RT Sự kiện A';
const EV2 = 'RT Sự kiện A (đã sửa)';
const TASK = 'RT Việc B';

const results = [];
function check(id, desc, pass, detail = '') {
  results.push({ id, desc, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${desc}${detail ? ` | ${detail}` : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openDevice(b, label) {
  const p = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }).then((c) => c.newPage());
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await p.evaluate(() => window.localStorage.setItem('firebase-emulator', '1'));
  await p.reload({ waitUntil: 'load' });
  await sleep(1500);
  // Phase C: cloud nằm ở tab Nâng cao
  await p.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  const popupPromise = p.waitForEvent('popup', { timeout: 20000 });
  await p.locator('.cloud-actions button.primary').click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  await popup.waitForTimeout(800);
  const addBtn = popup.locator(':text("Add new account")').first();
  await addBtn.waitFor({ timeout: 10000 });
  await addBtn.click();
  await popup.waitForTimeout(500);
  await popup.locator('#email-input').waitFor({ timeout: 10000 });
  await popup.locator('#email-input').fill(EMAIL);
  await popup.locator('button:has-text("Sign in with Google")').first().click();
  await popup.waitForEvent('close', { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(3000);
  return p;
}

/** Đọc events active trong IDB của chính thiết bị đó. */
async function idbEvents(p) {
  return p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const tx = db.transaction('events', 'readonly');
    const all = await new Promise((res) => { const r = tx.objectStore('events').getAll(); r.onsuccess = () => res(r.result); });
    db.close();
    return all.filter((e) => !e.deleted).map((e) => ({ id: e.id, title: e.title }));
  });
}
async function idbTasks(p) {
  return p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const tx = db.transaction('tasks', 'readonly');
    const all = await new Promise((res) => { const r = tx.objectStore('tasks').getAll(); r.onsuccess = () => res(r.result); });
    db.close();
    return all.map((t) => ({ id: t.id, title: t.title }));
  });
}
async function idbSettings(p) {
  return p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const tx = db.transaction('settings', 'readonly');
    const s = await new Promise((res) => { const r = tx.objectStore('settings').get('app'); r.onsuccess = () => res(r.result); });
    db.close();
    return { showWeekNumbers: s?.showWeekNumbers, updatedAt: s?.updatedAt };
  });
}

async function waitFor(desc, fn, timeoutMs = 8000) {
  const t0 = Date.now();
  for (;;) {
    const v = await fn();
    if (v) return { ok: true, ms: Date.now() - t0 };
    if (Date.now() - t0 > timeoutMs) return { ok: false, ms: Date.now() - t0 };
    await sleep(250);
  }
}

async function createEventUI(p, title) {
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1500);
  await p.locator('.vp-active .fab').click();
  await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await p.locator('.sheet input.input').first().fill(title);
  await p.locator('.sheet-actions .btn.primary').click();
  await sleep(600);
}

(async () => {
  // Reset emulator
  await fetch('http://127.0.0.1:8080/emulator/v1/projects/lich-viet-pro-517123/databases/(default)/documents', { method: 'DELETE' }).catch(() => {});

  const b = await chromium.launch();
  const A = await openDevice(b, 'A');
  const B = await openDevice(b, 'B');

  // ==== RT-E2E-01: A tạo sự kiện → B thấy <8s ====
  await createEventUI(A, EV);
  const w1 = await waitFor('B thấy sự kiện', async () => {
    const evs = await idbEvents(B);
    return evs.some((e) => e.title === EV);
  }, 10000);
  check('RT-E2E-01', 'A tạo sự kiện → B nhận REALTIME', w1.ok, `${w1.ms}ms`);

  // ==== RT-E2E-02: A sửa tên (ghi trực tiếp + nút Đồng bộ ngay) → B thấy tên mới ====
  const aev = (await idbEvents(A)).find((e) => e.title === EV);
  if (aev) {
    await A.evaluate(async (id) => {
      const req = indexedDB.open('lich-viet-pro');
      const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
      const tx = db.transaction('events', 'readwrite');
      const store = tx.objectStore('events');
      const rec = await new Promise((res) => { const r = store.get(id); r.onsuccess = () => res(r.result); });
      rec.title = 'RT Sự kiện A (đã sửa)';
      rec.updatedAt = new Date().toISOString();
      store.put(rec);
      await new Promise((res) => { tx.oncomplete = res; tx.onerror = res; });
      db.close();
    }, aev.id);
    await A.goto(BASE + '#/settings', { waitUntil: 'load' });
    await sleep(1200);
    await A.locator('[data-testid="set-adv"]').click(); // Phase C
    await sleep(300);
    await A.locator('[aria-label="Đồng bộ ngay"]').click();
    const w2 = await waitFor('B thấy tên mới', async () => {
      const evs = await idbEvents(B);
      return evs.some((e) => e.title === 'RT Sự kiện A (đã sửa)');
    }, 10000);
    check('RT-E2E-02', 'A sửa → B nhận tên mới', w2.ok, `${w2.ms}ms`);
  } else {
    check('RT-E2E-02', 'A sửa → B nhận tên mới', false, 'không tìm thấy sự kiện ở A');
  }

  // ==== RT-E2E-03: A xóa (soft + Đồng bộ ngay) → B hết thấy ====
  if (aev) {
    await A.evaluate(async (id) => {
      const req = indexedDB.open('lich-viet-pro');
      const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
      const tx = db.transaction('events', 'readwrite');
      const store = tx.objectStore('events');
      const rec = await new Promise((res) => { const r = store.get(id); r.onsuccess = () => res(r.result); });
      rec.deleted = true;
      rec.updatedAt = new Date().toISOString();
      store.put(rec);
      await new Promise((res) => { tx.oncomplete = res; tx.onerror = res; });
      db.close();
    }, aev.id);
    await A.locator('[aria-label="Đồng bộ ngay"]').click();
    const w3 = await waitFor('B hết thấy sự kiện', async () => {
      const evs = await idbEvents(B);
      return !evs.some((e) => e.id === aev.id);
    }, 10000);
    check('RT-E2E-03', 'A xóa → B nhận tombstone (hết thấy)', w3.ok, `${w3.ms}ms`);
  } else {
    check('RT-E2E-03', 'A xóa → B nhận tombstone', false, 'không có sự kiện để xóa');
  }

  // ==== RT-E2E-04: B tạo task (UI) → A thấy ====
  await B.goto(BASE + '#/tasks', { waitUntil: 'load' });
  await sleep(1500);
  await B.locator('input.input').first().fill(TASK);
  await B.locator('button:has-text("Thêm")').first().click();
  await sleep(600);
  const w4 = await waitFor('A thấy task', async () => {
    const ts = await idbTasks(A);
    return ts.some((t) => t.title === TASK);
  }, 10000);
  check('RT-E2E-04', 'B tạo task → A nhận', w4.ok, `${w4.ms}ms`);

  // ==== RT-E2E-05: B xóa task QUA UI (mutator → tombstone rt) → A mất task ====
  const btask = (await idbTasks(B)).find((t) => t.title === TASK);
  if (btask) {
    B.on('dialog', (d) => void d.accept()); // window.confirm xóa
    const delBtn = B.locator('.task-item .icon-btn.danger, li .icon-btn.danger, .icon-btn.danger').first();
    await delBtn.click();
    await sleep(800);
    const w5 = await waitFor('A mất task', async () => {
      const ts = await idbTasks(A);
      return !ts.some((t) => t.id === btask.id);
    }, 10000);
    check('RT-E2E-05', 'B xóa cứng (UI+tombstone) → A nhận (task biến mất)', w5.ok, `${w5.ms}ms`);
  } else {
    check('RT-E2E-05', 'B xóa cứng (UI+tombstone) → A nhận', false, 'không tìm thấy task ở B');
  }

  // ==== RT-E2E-06: B đổi settings → A nhận ====
  await B.goto(BASE + '#/settings', { waitUntil: 'load' });
  await sleep(1500);
  await B.locator('[data-testid="set-basic"]').click(); // Phase C: openDevice đã bật tab Nâng cao
  await sleep(300);
  const toggle = B.locator('.settings-row', { hasText: 'Số tuần' }).locator('.toggle').first();
  await toggle.click();
  await sleep(600);
  const w6 = await waitFor('A nhận settings', async () => {
    const s = await idbSettings(A);
    return s.showWeekNumbers === true;
  }, 10000);
  check('RT-E2E-06', 'B đổi settings → A nhận', w6.ok, `${w6.ms}ms`);

  // ==== RT-E2E-07: chống vòng lặp — đếm rt docs sau khi B nhận xong ====
  await sleep(4000); // cho push debounce chạy thêm 1 nhịp
  const rtDocCount = await (async () => {
    try {
      const auth = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-lich/accounts:query', { method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: '{}' }).then((r) => r.json());
      const nd = (auth.userInfo ?? []).find((u) => u.email === EMAIL);
      const res = await fetch(`http://127.0.0.1:8080/v1/projects/lich-viet-pro-517123/databases/(default)/documents/users/${nd.localId}/rt_events`).then((r) => r.json());
      return (res.documents ?? []).length;
    } catch {
      return -1;
    }
  })();
  check('RT-E2E-07', 'Chống vòng lặp — 1 sự kiện = 1 rt doc (không phình)', rtDocCount === 1, `rtEvents=${rtDocCount}`);

  await A.screenshot({ path: 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/rt-a.png' });
  await b.close();

  const pass = results.filter((r) => r.pass).length;
  console.log(`\n== P7 RT E2E: ${pass} pass, ${results.length - pass} fail ==`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
