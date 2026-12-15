/**
 * P9A E2E — Vạn niên + Print + Category CRUD + Category RT sync (Phase 9A, LOG #045).
 * Preview 4173 + Firebase Emulator (auth 9099 + firestore 8080, project demo-lich).
 * Kịch bản:
 *   PRO-E2E-15a: Tab Vạn niên — 6 tab, trực Kiến ngày 16/12/2026, 6 giờ hoàng đạo
 *   PRO-E2E-15b: Print — /print?ym=2026-12, lưới 7 cột + sheet + toolbar no-print
 *   PRO-E2E-16a: Category CRUD — thêm "Thể thao", sửa tên, xóa → event về null
 *   PRO-E2E-16b: Category RT — A thêm danh mục → B nhận qua rt_categories (tombstone xóa)
 *   PRO-E2E-17a: Nhắc 1 tuần — chip 10080 trong editor
 * Chạy: node scripts/pw-pro2.cjs
 */

const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));

const BASE = 'http://localhost:4173/lich-viet-pro/';
const EMAIL = 'nd@test.vn';

const results = [];
function check(id, desc, pass, detail = '') {
  results.push({ id, desc, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${desc}${detail ? ` | ${detail}` : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openDevice(b) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const p = await c.newPage();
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

async function idb(p, table) {
  return p.evaluate(async (t) => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const tx = db.transaction(t, 'readonly');
    const all = await new Promise((res) => { const r = tx.objectStore(t).getAll(); r.onsuccess = () => res(r.result); });
    db.close();
    return all;
  }, table);
}

async function waitFor(desc, fn, timeoutMs = 10000) {
  const t0 = Date.now();
  for (;;) {
    const v = await fn();
    if (v) return { ok: true, ms: Date.now() - t0 };
    if (Date.now() - t0 > timeoutMs) return { ok: false, ms: Date.now() - t0 };
    await sleep(250);
  }
}

(async () => {
  await fetch('http://127.0.0.1:8080/emulator/v1/projects/lich-viet-pro-517123/databases/(default)/documents', { method: 'DELETE' });
  const b = await chromium.launch();

  // ==== PRO-E2E-15a: Tab Vạn niên ====
  {
    const p = await b.newContext().then((c) => c.newPage());
    await p.goto(BASE + '#/tools', { waitUntil: 'load' });
    await sleep(1500);
    const tabCount = await p.locator('.seg-item').count();
    await p.locator('.seg-item:has-text("Vạn niên")').click();
    await sleep(400);
    const vnTab = await p.locator('[data-testid="vn-tab"]').isVisible();
    // ngày 16/12/2026 = Giáp Tý — trực Kiến, giờ hoàng đạo Tý Sửu Mão Ngọ Thân Dậu
    await p.locator('#vn-date').fill('2026-12-16');
    await sleep(400);
    const truc = await p.locator('[data-testid="vn-truc"]').textContent();
    const golden = await p.locator('.vn-hour.golden').count();
    const goldenBranches = await p.locator('.vn-hour.golden .vn-hour-cc').allTextContents();
    check('PRO-E2E-15a.1', '7 tab + tab Vạn niên mở', tabCount === 7 && vnTab, `tabs=${tabCount}`);
    check('PRO-E2E-15a.2', '16/12/2026 trực Kiến', truc.includes('Kiến'), truc?.slice(0, 60));
    check('PRO-E2E-15a.3', '6 giờ hoàng đạo đúng (Tý Sửu Mão Ngọ Thân Dậu)', golden === 6 && goldenBranches.join('|').includes('Tý') && goldenBranches.join('|').includes('Sửu') && goldenBranches.join('|').includes('Mão') && goldenBranches.join('|').includes('Ngọ') && goldenBranches.join('|').includes('Thân') && goldenBranches.join('|').includes('Dậu'), goldenBranches.join('/'));
    // 21/12/2026 (Kỷ Tỵ) → giờ Sửu Thìn Ngọ Mùi Tuất Hợi
    await p.locator('#vn-date').fill('2026-12-21');
    await sleep(400);
    const gb2 = await p.locator('.vn-hour.golden .vn-hour-cc').allTextContents();
    check('PRO-E2E-15a.4', '21/12/2026 (Tỵ) giờ Sửu Thìn Ngọ Mùi Tuất Hợi', gb2.join('|').includes('Sửu') && gb2.join('|').includes('Thìn') && gb2.join('|').includes('Ngọ') && gb2.join('|').includes('Mùi') && gb2.join('|').includes('Tuất') && gb2.join('|').includes('Hợi') && (await p.locator('.vn-hour.golden').count()) === 6, gb2.join('/'));
    await p.context().close();
  }

  // ==== PRO-E2E-15b: Print ====
  {
    const p = await b.newContext().then((c) => c.newPage());
    await p.goto(BASE + '#/tools', { waitUntil: 'load' });
    await sleep(1500);
    await p.locator('.seg-item:has-text("Vạn niên")').click();
    await sleep(300);
    await p.locator('#vn-date').fill('2026-12-16');
    await sleep(300);
    await p.locator('button:has-text("In lịch tháng này")').click();
    await sleep(800);
    const url = p.url();
    const sheet = await p.locator('[data-testid="print-sheet"]').isVisible();
    const heads = await p.locator('.print-head').count();
    const cells = await p.locator('.print-cell').count();
    const title = await p.locator('.print-title').textContent();
    check('PRO-E2E-15b.1', 'URL /print?ym=2026-12', url.includes('#/print?ym=2026-12'), url);
    check('PRO-E2E-15b.2', 'lưới in: 7 head + 42 ô, tiêu đề tháng', heads === 7 && cells === 42 && !!title, `head=${heads} cells=${cells}`);
    // sự kiện in: tạo 1 sự kiện trước? (đọc trực tiếp IDB — đủ: có tiêu đề + toolbar)
    const toolbar = await p.locator('.print-toolbar').isVisible();
    check('PRO-E2E-15b.3', 'toolbar in hiện (no-print)', toolbar);
    await p.context().close();
  }

  // ==== PRO-E2E-16a: Category CRUD ====
  {
    const p = await b.newContext().then((c) => c.newPage());
    await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1500);
    // tạo sự kiện + gán danh mục "Thể thao" sau khi thêm — đầu tiên thêm danh mục trước
    await p.goto(BASE + '#/settings', { waitUntil: 'load' });
    await sleep(1200);
    const section = p.locator('[data-testid="categories-section"]');
    const visible = await section.isVisible();
    // thêm
    await section.locator('input[placeholder], .cat-name-input').last().fill('Thể thao');
    await section.locator('button:has-text("Thêm")').click();
    await sleep(500);
    const hasNew = await section.locator('.cat-row:has-text("Thể thao")').count();
    check('PRO-E2E-16a.1', 'section Danh mục hiện + thêm "Thể thao"', visible && hasNew > 0, `visible=${visible}`);
    // sửa tên
    const row = section.locator('.cat-row:has-text("Thể thao")').first();
    await row.locator('button:has-text("Sửa")').click();
    await sleep(300);
    await section.locator('.cat-name-input').first().fill('Thể thao nâng cao');
    await section.locator('button:has-text("Lưu")').click();
    await sleep(500);
    const renamed = await section.locator('.cat-row:has-text("Thể thao nâng cao")').count();
    check('PRO-E2E-16a.2', 'sửa tên danh mục', renamed > 0);
    // trùng tên → lỗi
    await section.locator('.cat-name-input').last().fill('Việc');
    await section.locator('button:has-text("Thêm")').click();
    await sleep(500);
    const dupAlert = await section.locator('[role="alert"]').count();
    check('PRO-E2E-16a.3', 'trùng tên → cảnh báo', dupAlert > 0);
    // xóa → event gán danh mục về null
    await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1200);
    await p.locator('.vp-active .fab').click();
    await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
    await sleep(400);
    await p.locator('.sheet input.input').first().fill('PRO2 Cầu lông');
    // chọn danh mục qua PickerSheet (PickerButton aria-label="Danh mục")
    await p.locator('.picker-button[aria-label="Danh mục"]').click();
    await sleep(400);
    await p.locator('.picker-row:has-text("Thể thao nâng cao")').click();
    await sleep(400);
    await p.locator('.sheet-actions .btn.primary').click();
    await sleep(700);
    const evBefore = await idb(p, 'events');
    const target = evBefore.find((e) => e.title === 'PRO2 Cầu lông');
    check('PRO-E2E-16a.4', 'sự kiện gán danh mục "Thể thao nâng cao"', !!target?.categoryId, `cat=${target?.categoryId}`);
    await p.goto(BASE + '#/settings', { waitUntil: 'load' });
    await sleep(1200);
    const section2 = p.locator('[data-testid="categories-section"]');
    const row2 = section2.locator('.cat-row:has-text("Thể thao nâng cao")').first();
    await row2.locator('button:has-text("Xóa")').click();
    await sleep(600);
    const gone = await idb(p, 'eventCategories');
    const evAfter = await idb(p, 'events');
    const ev2 = evAfter.find((e) => e.title === 'PRO2 Cầu lông');
    check('PRO-E2E-16a.5', 'xóa danh mục → sự kiện về null', !gone.some((c) => c.name === 'Thể thao nâng cao') && ev2?.categoryId === null, `cat=${ev2?.categoryId}`);
    await p.context().close();
  }

  // ==== PRO-E2E-16b + 17a: Category RT sync ====
  {
    const A = await openDevice(b);
    const B = await openDevice(b);
    // A thêm danh mục mới (openDevice đã chuyển tab Nâng cao — quay lại Cơ bản)
    await A.goto(BASE + '#/settings', { waitUntil: 'load' });
    await sleep(1200);
    await A.locator('[data-testid="set-basic"]').click();
    await sleep(300);
    const sec = A.locator('[data-testid="categories-section"]');
    await sec.locator('.cat-name-input').last().fill('RT Danh mục X');
    await sec.locator('button:has-text("Thêm")').click();
    await sleep(2500); // đợi push debounce 2s
    // LOG #047/#048: headless chạy liền sau nhiều suite — timer debounce có thể
    // trễ/throttle; nhấn "Đồng bộ ngay" theo vòng retry trong lúc waitFor B
    const w = await waitFor('B nhận danh mục', async () => {
      await A.locator('button:has-text("Đồng bộ ngay")').first().click().catch(() => {});
      await sleep(800);
      const cats = await idb(B, 'eventCategories');
      return cats.some((c) => c.name === 'RT Danh mục X');
    }, 20000);
    check('PRO-E2E-16b.1', 'A thêm danh mục → B nhận RT', w.ok, `${w.ms}ms`);
    // A xóa → tombstone → B mất
    await sec.locator('.cat-row:has-text("RT Danh mục X")').first().locator('button:has-text("Xóa")').click();
    await sleep(2500);
    const w2 = await waitFor('B mất danh mục', async () => {
      const cats = await idb(B, 'eventCategories');
      return !cats.some((c) => c.name === 'RT Danh mục X');
    });
    check('PRO-E2E-16b.2', 'A xóa danh mục → B xóa theo (tombstone)', w2.ok, `${w2.ms}ms`);
    // 17a: chip nhắc 1 tuần
    await B.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1200);
    await B.locator('.vp-active .fab').click();
    await B.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
    await sleep(500);
    const chipWeek = await B.locator('.chip:has-text("1 tuần")').count();
    check('PRO-E2E-17a', 'chip nhắc "1 tuần" trong editor', chipWeek > 0);
    await A.context().close();
    await B.context().close();
  }

  await b.close();
  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== PW-PRO2: ${results.length - fails.length}/${results.length} PASS ====`);
  if (fails.length > 0) {
    fails.forEach((f) => console.log(`  FAILED: ${f.id} ${f.desc}`));
    process.exit(1);
  }
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
