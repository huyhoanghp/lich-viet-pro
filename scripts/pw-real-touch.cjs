/* P45-REAL: tái hiện cử chỉ THẬT qua CDP Input.dispatchTouchEvent (đi qua đầy đủ
   pipeline gesture của Chrome: direction-lock, scroll-claim, touchcancel — thứ mà
   synthetic dispatchEvent không bao giờ kích hoạt). Chẩn đoán phản hồi ND:
   "vuốt chỉ ăn ở khu vực dưới cùng". */
const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = 'http://localhost:4173/lich-viet-pro/';

async function gotoApp(page, hash = '#/') {
  await page.goto(`${BASE}${hash}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => new Promise((res) => {
    const req = indexedDB.deleteDatabase('lich-viet-pro');
    req.onsuccess = req.onerror = req.onblocked = () => res();
  }));
  await page.evaluate(() => localStorage.clear());
  // 0.9.8: pager giữ 5 trang mounted — goto cùng URL chỉ đổi hash (SPA nav,
  // KHÔNG reload) → state cũ còn sống làm nhiễm test. Reload THẬT để reset.
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  // Theo dõi touchcancel — dấu hiệu trình duyệt chiếm cử chỉ
  await page.evaluate(() => {
    window.__tc = 0; window.__tm = 0;
    window.addEventListener('touchcancel', () => { window.__tc++; }, true);
    window.addEventListener('touchmove', () => { window.__tm++; }, { capture: true, passive: true });
  });
}

/** Vuốt THẬT qua CDP: nhiều bước move để Chrome xử lý direction lock/claim */
async function realSwipe(client, x1, y1, x2, y2, steps = 6, stepMs = 16) {
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] });
  for (let i = 1; i <= steps; i++) {
    const x = x1 + ((x2 - x1) * i) / steps;
    const y = y1 + ((y2 - y1) * i) / steps;
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] });
    await sleep(stepMs);
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(450);
}

const stats = (page) => page.evaluate(() => ({ tc: window.__tc, tm: window.__tm }));

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const client = await page.context().newCDPSession(page);
  const out = [];
  const row = (id, name, ok, detail) => { out.push({ id, name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${name} | ${detail}`); };

  try {
    // ===== A. TAB LỊCH — vuốt ngang THẬT giữa lưới =====
    await gotoApp(page, '#/calendar');
    let box = await page.locator('.cal-body').boundingBox();
    const title1 = await page.locator('.cal-period-title').textContent();
    await realSwipe(client, box.x + 200, box.y + 150, box.x + 200 - 120, box.y + 150 + 6); // drift 6px
    let s = await stats(page);
    let title2 = await page.locator('.cal-period-title').textContent();
    row('A1', 'Lịch: vuốt ngang thật giữa lưới (drift 6px)', title1 !== title2 && (await page.evaluate(() => location.hash)).includes('/calendar'), `${title1?.trim()} → ${title2?.trim()} | touchcancel=${s.tc}`);

    await gotoApp(page, '#/calendar');
    box = await page.locator('.cal-body').boundingBox();
    const t1 = await page.locator('.cal-period-title').textContent();
    await realSwipe(client, box.x + 200, box.y + 150, box.x + 200 - 120, box.y + 150 + 30); // drift 30px kiểu ngón cái
    s = await stats(page);
    const t2 = await page.locator('.cal-period-title').textContent();
    row('A2', 'Lịch: vuốt ngang thật drift 30px (kiểu ngón cái)', t1 !== t2, `${t1?.trim()} → ${t2?.trim()} | touchcancel=${s.tc}`);

    // ===== B. LỊCH — vuốt dọc THẬT giữa lưới (co/giãn) =====
    await gotoApp(page, '#/calendar');
    box = await page.locator('.cal-body').boundingBox();
    const modeBefore = await page.locator('.month-view').getAttribute('class');
    await realSwipe(client, box.x + 200, box.y + 250, box.x + 200, box.y + 250 - 130); // lên
    s = await stats(page);
    const modeAfter = await page.locator('.month-view').getAttribute('class');
    row('B1', 'Lịch: vuốt lên thật giữa lưới → co lịch', modeBefore !== modeAfter, `${modeBefore} → ${modeAfter} | touchcancel=${s.tc}`);

    // ===== C. HOME — vuốt ngang THẬT giữa trang (pager NATIVE 0.9.8) =====
    await gotoApp(page, '#/');
    await realSwipe(client, 320, 400, 40, 406); // drag 280px > 50% bề rộng — snap quyết định
    s = await stats(page);
    row('C1', 'Home: vuốt ngang thật giữa trang → sang Lịch', (await page.evaluate(() => location.hash)).includes('/calendar'), `hash=${await page.evaluate(() => location.hash)} | touchcancel=${s.tc}`);

    await gotoApp(page, '#/');
    await realSwipe(client, 320, 400, 40, 430); // drift 30px
    s = await stats(page);
    row('C2', 'Home: vuốt ngang thật drift 30px → sang Lịch?', (await page.evaluate(() => location.hash)).includes('/calendar'), `hash=${await page.evaluate(() => location.hash)} | touchcancel=${s.tc}`);

    // ===== D. HOME — vuốt dọc thật = cuộn NỘI BỘ trang (không đổi tab) =====
    await gotoApp(page, '#/');
    await realSwipe(client, 200, 450, 200, 300);
    s = await stats(page);
    const scrollState = await page.evaluate(() => {
      const pg = document.querySelector('.vp-page-home .vp-scroll');
      return { top: pg?.scrollTop ?? -1, scrollable: (pg?.scrollHeight ?? 0) > (pg?.clientHeight ?? 0) + 2 };
    });
    const dOk = scrollState.scrollable ? scrollState.top > 0 : true; // fling dọc hấp thụ trong slack 3rem → top>0; không đổi tab = đúng
    row('D1', 'Home: vuốt dọc thật → cuộn nội bộ (hoặc nội dung ngắn không cuộn được)', dOk && (await page.evaluate(() => location.hash)) === '#/', `scrollTop=${scrollState.top} scrollable=${scrollState.scrollable} hash=${await page.evaluate(() => location.hash)} | touchcancel=${s.tc}`);

    // ===== E. CÀI ĐẶT — vuốt ngang thật giữa trang =====
    await gotoApp(page, '#/settings');
    await realSwipe(client, 40, 420, 320, 440);
    s = await stats(page);
    row('E1', 'Cài đặt: vuốt phải thật giữa trang → Agenda', (await page.evaluate(() => location.hash)).includes('/agenda'), `hash=${await page.evaluate(() => location.hash)} | touchcancel=${s.tc}`);

    // ===== F. HOME — vuốt ngang ở ĐÁY trang (vùng ND báo "ăn") =====
    await gotoApp(page, '#/');
    await page.evaluate(() => { const pg = document.querySelector('.vp-page-home'); if (pg) pg.scrollTop = pg.scrollHeight; });
    await sleep(300);
    const yBottom = 844 - 90; // ngay trên bottom nav
    await realSwipe(client, 320, yBottom, 40, yBottom + 20);
    row('F1', 'Home: vuốt ngang ở ĐÁY trang → sang Lịch?', (await page.evaluate(() => location.hash)).includes('/calendar'), `hash=${await page.evaluate(() => location.hash)}`);

    // ===== G. CÀI ĐẶT (trang CÓ cuộn) — vuốt ngang KHỞI ĐẦU CONG XUỐNG (dy trước dx) =====
    // 0.9.8: chuyển tab là NATIVE — trình duyệt tự khóa trục; khởi đầu cong xuống
    // 15px có thể bị khóa trục DỌC (hành vi chuẩn Chrome trên mọi carousel).
    await gotoApp(page, '#/settings');
    const sh0 = await page.evaluate(() => { const pg = document.querySelector('.vp-page-settings .vp-scroll'); return pg ? pg.scrollHeight : 0; });
    row('G0', 'Cài đặt: trang có cuộn được?', sh0 > 844, `scrollHeight=${sh0}`);
    // ngón thật: 15px đầu gần như thẳng xuống rồi mới sang ngang — vuốt PHẢI (prev) từ tab cuối
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 350, id: 1 }] });
    for (const [dx, dy] of [[2, 15], [4, 18], [15, 19], [45, 20], [90, 21], [140, 22]]) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200 + dx, y: 350 + dy, id: 1 }] });
      await sleep(16);
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(450);
    s = await stats(page);
    // 0.9.8 NATIVE: Chrome khóa trục tại slop — cử chỉ cong XUỐNG 15px TRƯỚC
    // bị khóa trục DỌC (hành vi native của MỌI carousel: Twitter, Instagram).
    // Kỳ vọng đúng: KHÔNG đổi tab (khóa dọc), vuốt thẳng mới đổi tab.
    row('G1', 'Cài đặt: vuốt cong xuống 15px trước → Chrome khóa trục dọc, KHÔNG đổi tab (native)', (await page.evaluate(() => location.hash)).includes('/settings'), `hash=${await page.evaluate(() => location.hash)} | touchcancel=${s.tc}`);

    // ===== H. LỊCH — vuốt ngang khởi đầu cong xuống (lưới KHÔNG cuộn) =====
    await gotoApp(page, '#/calendar');
    const tH1 = await page.locator('.cal-period-title').textContent();
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 350, id: 1 }] });
    for (const [dx, dy] of [[2, 15], [4, 18], [-15, 19], [-45, 20], [-90, 21], [-140, 22]]) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200 + dx, y: 350 + dy, id: 1 }] });
      await sleep(16);
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(450);
    s = await stats(page);
    const tH2 = await page.locator('.cal-period-title').textContent();
    // Lịch GIỮ dung sai cung (detectSwipe JS, touch-action pan-y): cử chỉ cong
    // xuống trước vẫn đổi tháng — pan-y cho phép lưới cuộn dọc nội bộ trong
    // khi JS vẫn nhận đủ move để nhận diện ngang.
    row('H1', 'Lịch: vuốt cong xuống 15px trước → VẪN đổi tháng (dung sai cung detectSwipe)', tH1 !== tH2, `${tH1?.trim()} → ${tH2?.trim()} | touchcancel=${s.tc}`);

    // ===== I. LỊCH EXPANDED — vuốt ngang giữa lưới (grid có thể cuộn nội bộ) =====
    await gotoApp(page, '#/calendar');
    await page.locator('.month-handle').click(); // giãn
    await sleep(400);
    const tI1 = await page.locator('.cal-period-title').textContent();
    box = await page.locator('.cal-body').boundingBox();
    await realSwipe(client, box.x + 200, box.y + 250, box.x + 200 - 120, box.y + 250 + 25);
    s = await stats(page);
    const tI2 = await page.locator('.cal-period-title').textContent();
    row('I1', 'Lịch expanded: vuốt ngang thật giữa lưới (drift 25px) → đổi tháng?', tI1 !== tI2, `${tI1?.trim()} → ${tI2?.trim()} | touchcancel=${s.tc}`);
  } finally {
    await browser.close();
  }
  console.log(`\n== P45 REAL-TOUCH: ${out.filter((o) => o.ok).length}/${out.length} pass ==`);
  const fs = require('fs');
  fs.writeFileSync('C:/Users/NGUYEN~1/AppData/Local/Temp/codev/p45-result.json', JSON.stringify(out, null, 2));
}
main().catch((e) => { console.error('ERR:', e.message); process.exit(1); });
