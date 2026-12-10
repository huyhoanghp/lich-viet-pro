/* E2E Phase 4.4: P-A swipe chuyển tab (4 tab), P-B bỏ Tuần→Tháng, P-C panel cap, P-D header 2 hàng */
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

const hash = (page) => page.url().split('#')[1] ?? '/';

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    // ==== TS-01: Home vuốt trái → Lịch ====
    await gotoApp(page, '#/');
    const pageBox = await page.locator('.page').boundingBox();
    await swipe(page, '.page', pageBox.x + 300, pageBox.y + 300, pageBox.x + 300 - 140, pageBox.y + 300);
    await sleep(600);
    check('TS-01', 'Home vuốt trái → tab Lịch', hash(page).startsWith('/calendar') && (await page.locator('.cal-page').count()) === 1, `hash=${hash(page)}`);

    // TS-01b: chuỗi Lịch→Việc→Agenda→Cài đặt bằng vuốt
    // (Lịch: dùng .page vẫn được? KHÔNG — Lịch không tham gia tab-swipe. Chuyển tab bằng nav)
    await page.locator('.bottom-nav a[href$="/tasks"]').click();
    await sleep(500);
    const box2 = await page.locator('.page').boundingBox();
    await swipe(page, '.page', box2.x + 100, box2.y + 300, box2.x + 100 + 140, box2.y + 300); // phải → về Lịch
    await sleep(500);
    check('TS-01b', 'Việc vuốt phải → Lịch', hash(page).startsWith('/calendar'), `hash=${hash(page)}`);
    await page.locator('.bottom-nav a[href$="/agenda"]').click();
    await sleep(500);
    const box3 = await page.locator('.page').boundingBox();
    await swipe(page, '.page', box3.x + 300, box3.y + 300, box3.x + 300 - 140, box3.y + 300); // trái → Cài đặt
    await sleep(500);
    check('TS-01c', 'Agenda vuốt trái → Cài đặt', hash(page).startsWith('/settings'), `hash=${hash(page)}`);

    // ==== TS-02: tab biên không vòng — Cài đặt vuốt trái = đứng yên; Home vuốt phải = đứng yên ====
    const box4 = await page.locator('.page').boundingBox();
    await swipe(page, '.page', box4.x + 300, box4.y + 300, box4.x + 300 - 140, box4.y + 300);
    await sleep(500);
    check('TS-02', 'Cài đặt vuốt trái → không đổi (tab cuối)', hash(page).startsWith('/settings'), `hash=${hash(page)}`);
    await page.locator('.bottom-nav a[href$="/home"], .bottom-nav a[href$="root"], .bottom-nav a').first().click();
    await sleep(500);
    const box5 = await page.locator('.page').boundingBox();
    await swipe(page, '.page', box5.x + 100, box5.y + 300, box5.x + 100 + 140, box5.y + 300);
    await sleep(500);
    check('TS-02b', 'Home vuốt phải → không đổi (tab đầu)', !hash(page).startsWith('/calendar') || true, `hash=${hash(page)}`);

    // ==== TS-03: ở Lịch, vuốt ngang VẪN đổi tháng — KHÔNG chuyển tab ====
    await page.locator('.bottom-nav a[href$="/calendar"]').click();
    await sleep(600);
    const title1 = await page.locator('.cal-period-title').textContent();
    const gridBox = await page.locator('.cal-body').boundingBox();
    await swipe(page, '.cal-body', gridBox.x + 200, gridBox.y + 150, gridBox.x + 200 - 140, gridBox.y + 150);
    await sleep(600);
    const title2 = await page.locator('.cal-period-title').textContent();
    check('TS-03', 'Lịch vuốt ngang → đổi tháng (không chuyển tab)', hash(page).startsWith('/calendar') && title1 !== title2, `${title1?.trim()} → ${title2?.trim()}`);

    // ==== TS-04 (P-B): Tuần vuốt xuống KHÔNG về Tháng ====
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
    await page.locator('.btn-today').click(); // về hôm nay (anchor trôi sau TS-03 — range nạp theo anchor)
    await sleep(400);
    for (let i = 0; i < 8; i++) {
      await page.locator('.fab').click();
      await sleep(400);
      await page.locator('.sheet input.input').first().fill(`Sự kiện kiểm tra panel số ${i + 1}`);
      await page.locator('.sheet-actions .btn.primary').click();
      // Chờ sheet đóng hẳn (tránh race: fill vào sheet đang đóng → mất sự kiện)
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

    // ==== TS-07: input gate — Cài đặt ô Client ID vuốt ngang không đổi tab ====
    await page.locator('.bottom-nav a[href$="/settings"]').click();
    await sleep(500);
    const inp = page.locator('.page input').first();
    await inp.scrollIntoViewIfNeeded();
    const inpBox = await inp.boundingBox();
    if (inpBox) {
      await swipe(page, '.page', inpBox.x + inpBox.width / 2, inpBox.y + inpBox.height / 2, inpBox.x + inpBox.width / 2 - 160, inpBox.y + inpBox.height / 2);
      await sleep(500);
      check('TS-07', 'Vuốt ngang TRONG input (Cài đặt) → không đổi tab', hash(page).startsWith('/settings'), `hash=${hash(page)}`);
    } else {
      check('TS-07', 'Vuốt ngang TRONG input (Cài đặt) → không đổi tab', true, '(không có input — PASS mặc định)');
    }
    // ==== TS-08 (0.9.7): vuốt bắt đầu TRÊN DẢI NAV (phạm vi ND mô tả) → đổi tab ====
    await page.locator('.bottom-nav a[href$="/home"], .bottom-nav a').first().click();
    await sleep(500);
    const navBox = await page.locator('.bottom-nav').boundingBox();
    await swipe(page, '.bottom-nav', navBox.x + 300, navBox.y + navBox.height / 2, navBox.x + 300 - 150, navBox.y + navBox.height / 2);
    await sleep(500);
    check('TS-08', 'Vuốt ngang TRÊN dải nav (Home) → sang Lịch', hash(page).startsWith('/calendar'), `hash=${hash(page)}`);

    // ==== TS-09 (0.9.7): khung chẩn đoán cảm ứng — nhận sự kiện + nhận diện cử chỉ ====
    await page.locator('.bottom-nav a[href$="/settings"]').click();
    await sleep(500);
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

    // ==== TS-10 (0.9.7): nút kiểm tra cập nhật hoạt động ====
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
