/**
 * E2E — LOG #053 (Cụm C: đếm ngược lễ tiết + giờ làm việc):
 *   PRO-E2E-25a: Dashboard card "Sắp đến" — top 3 lễ, có Tết + nhãn Còn N ngày
 *   PRO-E2E-25b: chạm lễ → Lịch chọn đúng ngày lễ
 *   PRO-E2E-25c: đổi giờ làm đến 12:00 → TimeGrid shading chuyển tại 12h (top=672px)
 *   PRO-E2E-25d: tắt "Tô mờ ngoài giờ" → hết .tg-outside
 * Chạy: node scripts/pw-pro9.cjs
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

(async () => {
  const b = await chromium.launch();

  // ==== 25a+25b: đếm ngược lễ ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
    await p.goto(BASE + '#/', { waitUntil: 'load' });
    await sleep(1500);
    const card = p.locator('[data-testid="upcoming-card"]');
    const cnt = await card.count();
    const items = cnt > 0 ? await card.locator('.cd-item').count() : 0;
    const hasTet = cnt > 0 ? (await card.textContent())?.includes('Tết') : false;
    const hasLeft = cnt > 0 ? (await card.textContent())?.includes('Còn') : false;
    check('PRO-E2E-25a', 'Dashboard "Sắp đến" ≥3 lễ, có Tết + đếm ngày', cnt === 1 && items >= 3 && hasTet && hasLeft, `items=${items} tet=${hasTet} left=${hasLeft}`);

    const dateTxt = await card.locator('.cd-item').first().locator('.cd-date').textContent();
    const [dd, mm, yyyy] = (dateTxt ?? '').trim().split('/').map((x) => parseInt(x, 10));
    await card.locator('.cd-item').first().click();
    await sleep(900);
    const sel = await p.locator('.cal-day.selected').getAttribute('aria-label').catch(() => 'x');
    check('PRO-E2E-25b', `chạm lễ → Lịch chọn ${dd}/${mm}/${yyyy}`, sel?.includes(`${dd}/${mm}/${yyyy}`) === true, `sel=${sel}`);
    await p.context().close();
  }

  // ==== 25c+25d: giờ làm việc ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
    await p.goto(BASE + '#/settings', { waitUntil: 'load' });
    await sleep(1500);
    const startVal = await p.locator('[data-testid="work-start"]').inputValue();
    const endVal = await p.locator('[data-testid="work-end"]').inputValue();
    check('PRO-E2E-25c-0', 'giờ làm mặc định 08:00–17:00', startVal === '08:00' && endVal === '17:00', `${startVal}-${endVal}`);

    // đổi giờ kết thúc → 12:00
    await p.locator('[data-testid="work-end"]').fill('12:00');
    await sleep(800);

    await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1200);
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(500);
    const grid = await p.locator('.tg-grid').boundingBox();
    const outside = await p.locator('.tg-outside').count();
    const second = outside >= 2 ? await p.locator('.tg-outside').nth(1).boundingBox() : null;
    const expectTop = grid.y + (720 / 60) * 56; // 12:00 = 720′
    check('PRO-E2E-25c', `shading ngoài giờ bắt đầu 12h (top≈${Math.round(expectTop)}px)`, outside >= 2 && second && Math.abs(second.y - expectTop) <= 4, `outside=${outside} top=${second ? Math.round(second.y) : 'x'}`);

    // tắt tô mờ
    await p.goto(BASE + '#/settings', { waitUntil: 'load' });
    await sleep(1200);
    await p.locator('.settings-card').filter({ has: p.locator('[data-testid="work-start"]') }).locator('button.toggle, .toggle').first().click().catch(async () => {
      // fallback: click theo label
      await p.getByText('Tô mờ ngoài giờ làm').click();
    });
    await sleep(800);
    const toggle = p.locator('.settings-card').filter({ has: p.locator('[data-testid="work-start"]') }).locator('[aria-pressed="true"], .toggle[aria-checked="true"]').first();
    const toggleState = await toggle.count();

    await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1200);
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(500);
    const outsideAfter = await p.locator('.tg-outside').count();
    check('PRO-E2E-25d', 'tắt tô mờ → hết .tg-outside', toggleState === 0 && outsideAfter === 0, `toggleOn=${toggleState} outside=${outsideAfter}`);
    await p.context().close();
  }

  await b.close();
  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== PW-PRO9: ${results.length - fails.length}/${results.length} PASS ====`);
  if (fails.length > 0) {
    fails.forEach((f) => console.log(`  FAILED: ${f.id} ${f.desc}`));
    process.exit(1);
  }
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
