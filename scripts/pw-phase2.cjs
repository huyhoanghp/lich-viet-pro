/* Kiểm tra live Phase 2 (ad-hoc) — CAL-TEST-01..06 */
const { chromium } = require('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const results = [];
  const check = (id, name, ok, extra = '') =>
    results.push({ id, name, ok, extra });

  await page.goto('http://localhost:4173/lich-viet-pro/#/calendar', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);

  // CAL-TEST-01: month grid renders 42 cells + weekday header
  const cells = await page.locator('.cal-day').count();
  check('CAL-TEST-01', 'MonthView render grid', cells === 42, `cells=${cells}`);

  // CAL-TEST-02: hôm nay được đánh dấu (Dec 2026 — hôm nay là 08/12/2026)
  const todayMarked = await page.locator('.cal-day.today').count();
  check('CAL-TEST-02', 'Ô hôm nay có ring', todayMarked === 1, `today=${todayMarked}`);

  // CAL-TEST-03: lunar sub-label hiển thị (showLunar default true)
  const lunarSubs = await page.locator('.cal-day .lunar-sub').count();
  check('CAL-TEST-03', 'Nhãn âm lịch trong ô', lunarSubs >= 40, `lunarSubs=${lunarSubs}`);

  // CAL-TEST-04: chuyển sang Day view → Can Chi + tiết khí hiển thị
  await page.getByRole('tab', { name: 'Ngày' }).click();
  await page.waitForTimeout(400);
  const chi = await page.locator('.day-head-chi').innerText();
  check('CAL-TEST-04', 'DayView Can Chi', /Ngày:/.test(chi) && /Năm:/.test(chi), chi.replace(/\n/g, ' | '));

  // CAL-TEST-05: Week view hiển thị 7 dòng
  await page.getByRole('tab', { name: 'Tuần' }).click();
  await page.waitForTimeout(400);
  const rows = await page.locator('.week-row').count();
  check('CAL-TEST-05', 'WeekView 7 ngày', rows === 7, `rows=${rows}`);

  // CAL-TEST-06: Year view → 12 mini month, click tháng 2 → month view Tết Bính Ngọ 17/2 mùng 1 Giêng
  await page.getByRole('tab', { name: 'Năm' }).click();
  await page.waitForTimeout(400);
  const minis = await page.locator('.mini-month').count();
  check('CAL-TEST-06a', 'YearView 12 tháng', minis === 12, `minis=${minis}`);
  await page.locator('.mini-month').nth(1).click();
  await page.waitForTimeout(400);
  const feb17 = page.locator('.cal-day[aria-label="17/2/2026"]');
  const feb17Lunar = (await feb17.count()) === 1
    ? await feb17.locator('.lunar-sub').innerText().catch(() => 'N/A')
    : 'CELL-NOT-FOUND';
  check('CAL-TEST-06b', '17/2/2026 = mùng 1 Giêng', /Giêng/.test(feb17Lunar), `lunar="${feb17Lunar}"`);

  const pass = results.filter((r) => r.ok).length;
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.id} — ${r.name}${r.extra ? ' | ' + r.extra : ''}`);
  }
  console.log(`\n${pass}/${results.length} passed`);
  await browser.close();
  process.exit(pass === results.length ? 0 : 1);
})();
