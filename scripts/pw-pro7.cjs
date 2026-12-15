/**
 * 10#6 E2E — LOG #051 (Cụm B: tìm kiếm toàn cục + Khối giờ TUẦN + Maps):
 *   PRO-E2E-23a: Dashboard 🔍 → /search → tìm sự kiện theo từ khóa
 *   PRO-E2E-23b: bấm kết quả sự kiện → #/calendar?date=ngày-đó
 *   PRO-E2E-23c: tìm việc cần làm → nhóm Việc
 *   PRO-E2E-23d: Khối giờ → seg Tuần → 7 cột; chạm cột → editor đúng ngày cột
 *   PRO-E2E-23e: block sự kiện hôm nay hiển thị trong cột đúng ngày
 *   PRO-E2E-23f: ‹/› chế độ Tuần bước ±7 ngày (title 07/12—13/12 → 14/12—20/12)
 *   PRO-E2E-23g: chi tiết sự kiện có địa điểm → link Google Maps
 * Chạy: node scripts/pw-pro7.cjs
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

const TODAY = (() => {
  const d = new Date();
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
})();
const D3 = (() => {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
})();
const D3_DDMM = D3.slice(8, 10) + '/' + D3.slice(5, 7);

(async () => {
  const b = await chromium.launch();

  // ==== 23a+23b+23c: tìm kiếm ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
    // tạo dữ liệu: sự kiện (FAB, ngày +3) + việc (compose)
    await p.goto(BASE + '#/', { waitUntil: 'load' });
    await sleep(1500);
    await p.locator('.vp-active .fab').click();
    await p.locator('[data-testid="fab-event"]').click(); // Phase C: FAB Dashboard = menu
    await sleep(400);
    await p.locator('.sheet input.input').first().fill('PRO7 Họp hợp');
    await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
    await sleep(300);
    await p.locator('.sheet input[type="date"]').first().fill(D3);
    await p.locator('#ev-location').fill('12 Nguyễn Huệ');
    await p.locator('.sheet-actions .btn.primary').click();
    await sleep(800);
    await p.goto(BASE + '#/tasks', { waitUntil: 'load' });
    await sleep(1200);
    await p.locator('.task-compose input.input[placeholder]').first().fill('PRO7 Việc nhà');
    await p.locator('.task-compose .btn.primary').click();
    await sleep(800);

    // 🔍 trên Dashboard → /search
    await p.goto(BASE + '#/', { waitUntil: 'load' });
    await sleep(1000);
    await p.locator('[data-testid="search-entry"]').click();
    await sleep(600);
    await p.locator('[data-testid="search-input"]').fill('Họp hợp');
    await sleep(500);
    const evHits = await p.locator('[data-testid="search-events"] .search-hit').count();
    check('PRO-E2E-23a', '🔍 → tìm "Họp hợp" → ≥1 kết quả sự kiện', evHits >= 1, `hits=${evHits}`);

    await p.locator('[data-testid="search-events"] .search-hit').first().click();
    await sleep(1000);
    const selDay = await p.locator('.cal-day.selected').getAttribute('aria-label').catch(() => 'x');
    const D3_VI = D3.split('-').reverse().join('/');
    check('PRO-E2E-23b', `bấm kết quả → Lịch chọn ngày ${D3_VI}`, selDay?.includes(D3_VI) === true, `sel=${selDay}`);

    await p.goto(BASE + '#/search', { waitUntil: 'load' });
    await sleep(800);
    await p.locator('[data-testid="search-input"]').fill('Việc nhà');
    await sleep(500);
    const taskHits = await p.locator('[data-testid="search-tasks"] .search-hit').count();
    check('PRO-E2E-23c', 'tìm "Việc nhà" → nhóm Việc ≥1', taskHits >= 1, `hits=${taskHits}`);
    await p.context().close();
  }

  // ==== 23d+23e+23f: Khối giờ TUẦN ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
    await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1500);
    await p.locator('.vp-active .fab').click();
    await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
    await sleep(400);
    await p.locator('.sheet input.input').first().fill('PRO7 Block');
    await p.locator('.sheet-actions .btn.primary').click();
    await sleep(800);
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(400);
    await p.locator('[data-testid="tg-mode"] .seg-item', { hasText: 'Tuần' }).click();
    await sleep(500);
    const cols = await p.locator('.tg-grid-week .tg-col').count();
    check('PRO-E2E-23d-1', 'seg Tuần → 7 cột', cols === 7, `cols=${cols}`);

    const blocks = await p.locator(`.tg-col[data-day="${TODAY}"] [data-testid="tg-block"]`).count();
    check('PRO-E2E-23e', 'block hôm nay trong cột đúng ngày', blocks >= 1, `blocks=${blocks}`);

    // chạm cột thứ 3 (thứ 4 trong tuần) tại 08:00 → editor với ngày đó
    // (scroll viewport tuần: đáy ~802px → chọn giờ thấp)
    const grid = await p.locator('.tg-grid-week').boundingBox();
    const colW = (grid.width - 44) / 7;
    const cx = grid.x + 44 + 2.5 * colW;
    const cy = grid.y + (480 / 60) * 56;
    await p.touchscreen.tap(cx, cy);
    await sleep(600);
    const sheetOpen = await p.locator('.sheet').count();
    const startDate = await p.locator('.sheet input[type="date"]').first().inputValue().catch(() => 'x');
    const startT = await p.locator('.sheet input[type="time"]').first().inputValue().catch(() => 'x');
    const expectedDay = (() => { const d = new Date(TODAY + 'T12:00:00'); d.setDate(d.getDate() - (7 + d.getDay() - 1) % 7 + 2); return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`; })();
    check('PRO-E2E-23d-2', `chạm cột thứ-3 → editor ngày ${expectedDay} 08:00`, sheetOpen > 0 && startDate === expectedDay && startT === '08:00', `d=${startDate} t=${startT}`);
    await p.locator('.sheet .sheet-close, .sheet-head button').first().click().catch(() => {});
    await sleep(400);

    // prev/next bước ±7 ngày — title tuần tính động (thứ 2 tuần này/này −7)
    const title1 = await p.locator('.cal-period-title').textContent();
    await p.locator('.icon-btn[aria-label="←"]').click(); // ‹
    await sleep(500);
    const title2 = await p.locator('.cal-period-title').textContent();
    const weekTitle = (offset) => {
      const now = new Date(TODAY + 'T12:00:00');
      const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
      const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
      const f = (d) => `${`${d.getDate()}`.padStart(2, '0')}-${`${d.getMonth() + 1}`.padStart(2, '0')}`;
      return `${f(mon)} — ${f(sun)}`;
    };
    check('PRO-E2E-23f', `‹ Tuần bước -7 (${title1} → ${title2})`, (title1 ?? '').includes(weekTitle(0)) && (title2 ?? '').includes(weekTitle(-1)), `${title1}→${title2}`);
    await p.context().close();
  }

  // ==== 23g: Maps link ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
    await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1500);
    await p.locator('.vp-active .fab').click();
    await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
    await sleep(400);
    await p.locator('.sheet input.input').first().fill('PRO7 Map');
    await p.locator('#ev-location').fill('12 Nguyễn Huệ');
    await p.locator('.sheet-actions .btn.primary').click();
    await sleep(800);
    // mở block → chi tiết
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(400);
    await p.locator('[data-testid="tg-block"]').first().click();
    await sleep(600);
    const mapLink = p.locator('a.btn-map');
    const cnt = await mapLink.count();
    const href = cnt > 0 ? await mapLink.getAttribute('href') : '';
    const text = cnt > 0 ? await mapLink.textContent() : '';
    check('PRO-E2E-23g', 'chi tiết → link Google Maps "Mở bản đồ"', cnt === 1 && href?.includes('google.com/maps') && (text ?? '').includes('Mở bản đồ'), `href=${href}`);
    await p.context().close();
  }

  await b.close();
  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== PW-PRO7: ${results.length - fails.length}/${results.length} PASS ====`);
  if (fails.length > 0) {
    fails.forEach((f) => console.log(`  FAILED: ${f.id} ${f.desc}`));
    process.exit(1);
  }
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
