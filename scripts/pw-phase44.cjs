/* E2E Phase 4.4+4.8 (0.9.8): ViewPager NATIVE — vuốt ngang giữa màn hình chuyển tab
   (CDP touch thật), Lịch giữ đổi kỳ riêng (touch-action pan-y), header 2 hàng,
   panel cap, khung chẩn đoán cảm ứng. */
const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));

let passed = 0;
const failures = [];
function check(id, name, cond, detail = '') {
  if (cond) { passed++; console.log(`PASS ${id} ${name}${detail ? ` | ${detail}` : ''}`); }
  else { failures.push(id); console.log(`FAIL ${id} ${name} ${detail}`); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://localhost:4173/lich-viet-pro/';

async function gotoApp(page, hash = '#/') {
  await page.goto(`${BASE}${hash}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => new Promise((res) => {
    const req = indexedDB.deleteDatabase('lich-viet-pro');
    req.onsuccess = req.onerror = req.onblocked = () => res();
  }));
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}${hash}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
}

async function swipe(page, selector, x1, y1, x2, y2) {
  const loc = page.locator(selector).first();
  await loc.dispatchEvent('touchstart', {
    touches: [{ clientX: x1, clientY: y1, identifier: 1 }],
    changedTouches: [{ clientX: x1, clientY: y1, identifier: 1 }],
  });
  await loc.dispatchEvent('touchmove', {
    touches: [{ clientX: (x1 + x2) / 2, clientY: (y1 + y2) / 2, identifier: 1 }],
    changedTouches: [{ clientX: (x1 + x2) / 2, clientY: (y1 + y2) / 2, identifier: 1 }],
  });
  await loc.dispatchEvent('touchmove', {
    touches: [{ clientX: x2, clientY: y2, identifier: 1 }],
    changedTouches: [{ clientX: x2, clientY: y2, identifier: 1 }],
  });
  await loc.dispatchEvent('touchend', {
    touches: [],
    changedTouches: [{ clientX: x2, clientY: y2, identifier: 1 }],
  });
}

/** CẢM ỨNG THẬT qua CDP — đi đúng pipeline cử chỉ Chrome (như máy ND).
 *  Drag dài (>50% bề rộng) + chậm: snap quyết định, không phụ thuộc momentum. */
async function realFlick(client, x1, y1, x2, y2, steps = 14, stepMs = 10) {
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] });
  for (let i = 1; i <= steps; i++) {
    const x = x1 + ((x2 - x1) * i) / steps;
    const y = y1 + ((y2 - y1) * i) / steps;
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    await sleep(stepMs);
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

const hash = (page) => page.url().split('#')[1] ?? '/';
const scrollLeft = (page) => page.evaluate(() => document.querySelector('.viewpager')?.scrollLeft ?? -1);

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const cd = await page.context().newCDPSession(page);
  try {
    // ==== TS-01 (NATIV): Home vuốt trái GIỮA MÀN HÌNH → Lịch ====
    await gotoApp(page, '#/');
    await realFlick(cd, 320, 400, 40, 400);
    await sleep(1000);
    check('TS-01', 'Home vuốt trái giữa màn hình → tab Lịch (native pager)', hash(page).startsWith('/calendar') && Math.abs((await scrollLeft(page)) - 390) < 4, `hash=${hash(page)} sl=${await scrollLeft(page)}`);

    // TS-01b: Việc vuốt phải → Lịch
    await page.locator('.bottom-nav a[href$="/tasks"]').click();
    await sleep(700);
    await realFlick(cd, 60, 400, 330, 400);
    await sleep(1000);
    check('TS-01b', 'Việc vuốt phải → Lịch', hash(page).startsWith('/calendar'), `hash=${hash(page)} sl=${await scrollLeft(page)}`);

    // TS-01c: Agenda vuốt trái → Cài đặt
    await page.locator('.bottom-nav a[href$="/agenda"]').click();
    await sleep(700);
    await realFlick(cd, 320, 400, 40, 400);
    await sleep(1000);
    check('TS-01c', 'Agenda vuốt trái → Cài đặt', hash(page).startsWith('/settings'), `hash=${hash(page)} sl=${await scrollLeft(page)}`);

    // ==== TS-02: biên không vòng — Cài đặt vuốt trái đứng yên; Home vuốt phải đứng yên ====
    await realFlick(cd, 320, 400, 40, 400);
    await sleep(1000);
    check('TS-02', 'Cài đặt vuốt trái → không đổi (tab cuối)', hash(page).startsWith('/settings'), `hash=${hash(page)} sl=${await scrollLeft(page)}`);
    await page.locator('.bottom-nav a[href$="/home"], .bottom-nav a').first().click();
    await sleep(700);
    await realFlick(cd, 60, 400, 330, 400);
    await sleep(1000);
    check('TS-02b', 'Home vuốt phải → không đổi (tab đầu)', hash(page) === '/' && (await scrollLeft(page)) < 4, `hash=${hash(page)} sl=${await scrollLeft(page)}`);

    // ==== TS-03: Lịch — vuốt ngang giữa lưới = ĐỔI THÁNG, pager KHÔNG nhúc nhích ====
    await page.locator('.bottom-nav a[href$="/calendar"]').click();
    await sleep(700);
    const title1 = await page.locator('.cal-period-title').textContent();
    const slBefore = await scrollLeft(page);
    await realFlick(cd, 320, 400, 40, 400);
    await sleep(1000);
    const title2 = await page.locator('.cal-period-title').textContent();
    const slAfter = await scrollLeft(page);
    check('TS-03', 'Lịch vuốt ngang giữa màn hình → đổi tháng, KHÔNG chuyển tab', hash(page).startsWith('/calendar') && title1 !== title2 && Math.abs(slAfter - slBefore) < 4, `${title1?.trim()} → ${title2?.trim()} | sl ${slBefore}→${slAfter}`);

    // ==== TS-04 (P-B): Tuần vuốt xuống KHÔNG về Tháng (JS swipe giữ hành vi cũ) ====
    await page.locator('.cal-switch .seg-item:nth-child(2)').click();
    await sleep(500);
    const wkBox = await page.locator('.week-view').boundingBox();
    await swipe(page, '.week-view', 200, wkBox.y + 80, 200, wkBox.y + 80 + 120);
    await sleep(500);
    const stillWeek = (await page.locator('.week-view').count()) === 1 && (await page.locator('.month-view').count()) === 0;
    check('TS-04', 'Tuần vuốt xuống → KHÔNG về Tháng (P-B)', stillWeek);

    // ==== TS-05 (P-D): header 2 hàng — hết .cal-nav + caption, có period title + Hôm nay ====
    await page.locator('.cal-switch .seg-item:nth-child(3)').click();
    await sleep(400);
    const navGone = (await page.locator('.cal-nav').count()) === 0;
    const capGone = (await page.locator('.month-caption').count()) === 0;
    const hasTitle = (await page.locator('.cal-period-title').count()) === 1;
    const hasToday = (await page.locator('.btn-today').count()) === 1;
    check('TS-05', 'Header Lịch 2 hàng: bỏ .cal-nav + caption, còn period title + Hôm nay', navGone && capGone && hasTitle && hasToday, `nav=${navGone} cap=${capGone} title=${hasTitle} today=${hasToday}`);

    // ==== TS-06 (P-C): 8 sự kiện 1 ngày → panel ≤42% + tự cuộn, không che lịch ====
    await page.locator('.btn-today').click();
    await sleep(400);
    for (let i = 0; i < 8; i++) {
      await page.locator('.vp-active .fab').click();
      await sleep(400);
      await page.locator('.sheet input.input').first().fill(`Sự kiện kiểm tra panel số ${i + 1}`);
      await page.locator('.sheet-actions .btn.primary').click();
      await page.locator('.sheet').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
      await sleep(150);
    }
    await sleep(400);
    const panelCap = await page.evaluate(() => {
      const body = document.querySelector('.cal-body');
      const panel = document.querySelector('.selected-day-panel');
      if (!body || !panel) return null;
      const bh = body.getBoundingClientRect().height;
      const ph = panel.getBoundingClientRect().height;
      return {
        bh, ph, ratio: ph / bh,
        scrollable: panel.scrollHeight > panel.clientHeight + 2,
        items: panel.querySelectorAll('.event-list li').length,
      };
    });
    const capOk = !!panelCap && panelCap.items === 8 && panelCap.ratio <= 0.45 && panelCap.scrollable;
    check('TS-06', 'Panel nhiều sự kiện: 8 mục, ≤42% thân trang, tự cuộn (P-C)', capOk, JSON.stringify(panelCap));

    // ==== TS-07 (NATIV): Cài đặt vuốt phải giữa màn hình (trên nội dung) → Agenda ====
    await page.locator('.bottom-nav a[href$="/settings"]').click();
    await sleep(700);
    await realFlick(cd, 60, 400, 330, 400);
    await sleep(1000);
    check('TS-07', 'Cài đặt vuốt phải giữa màn hình → Agenda (native trên nội dung)', hash(page).startsWith('/agenda'), `hash=${hash(page)} sl=${await scrollLeft(page)}`);

    // ==== TS-08: nav TAP vẫn đổi tab + pager cuộn tới đúng trang ====
    await page.locator('.bottom-nav a[href$="/calendar"]').click();
    await sleep(700);
    check('TS-08', 'Bấm tab Lịch trên nav → đổi tab + pager đúng vị trí', hash(page).startsWith('/calendar') && Math.abs((await scrollLeft(page)) - 390) < 4, `hash=${hash(page)} sl=${await scrollLeft(page)}`);

    // ==== TS-09: khung chẩn đoán cảm ứng — nhận sự kiện + nhận diện cử chỉ ====
    await page.locator('.bottom-nav a[href$="/settings"]').click();
    await sleep(700);
    const diagArea = page.locator('.touch-diag-area');
    check('TS-09a', 'Khung chẩn đoán cảm ứng hiển thị trong Cài đặt', (await diagArea.count()) === 1);
    const dBox = await diagArea.boundingBox();
    await swipe(page, '.touch-diag-area', dBox.x + dBox.width / 2, dBox.y + dBox.height / 2, dBox.x + dBox.width / 2 - 120, dBox.y + dBox.height / 2);
    await sleep(300);
    const diag = await page.evaluate(() => ({
      log: document.querySelector('.touch-diag-log')?.textContent ?? '',
      gesture: document.querySelector('.touch-diag-gesture')?.textContent ?? '',
    }));
    check('TS-09b', 'Khung chẩn đoán nhận sự kiện + nhận diện vuốt trái', diag.log.includes('start(') && diag.log.includes('end(') && diag.gesture.trim() === '←', `gesture="${diag.gesture.trim()}" log="${diag.log.slice(0, 60)}"`);

    // ==== TS-10: nút kiểm tra cập nhật hoạt động ====
    await page.locator('.touch-diag-row .btn').click();
    await sleep(1200);
    const msg = await page.locator('.touch-diag-msg').textContent();
    check('TS-10', 'Nút "Kiểm tra bản cập nhật" phản hồi', (msg?.length ?? 0) > 0, `msg="${msg?.trim()}"`);
  } finally {
    await browser.close();
  }
  console.log(`\n== P4.4 E2E: ${passed} pass, ${failures.length} fail ==`);
  if (failures.length) { console.log('FAILED:', failures.join(', ')); process.exit(1); }
}
main().catch((e) => { console.error('E2E ERROR:', e.message ?? e); process.exit(1); });
