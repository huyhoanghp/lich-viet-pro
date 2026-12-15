/**
 * pw-phase4.cjs — E2E Phase 4 (Google Sync UI) với GIS + fetch googleapis STUB
 * trong page context — KHÔNG gọi mạng thật, KHÔNG cần Client ID thật.
 * Kiểm tra:
 *   P4-E2E-01: Nhóm Google trong Cài đặt hiện Client ID input + trạng thái
 *   P4-E2E-02: Lưu Client ID → nút "Đã lưu"
 *   P4-E2E-03: Kết nối Google (stub consent) → danh sách lịch + pill đã kết nối
 *   P4-E2E-04: Pull stub (2 events, 1 recurring) → sự kiện Google hiển thị
 *   P4-E2E-05: Đồng bộ ngay lần nữa → không nhân bản (idempotent, 0 POST)
 *   P4-E2E-06: Badge sync trong EventDetailSheet (Google · Đã đồng bộ)
 */
const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));

const BASE = process.env.BASE_URL || 'http://localhost:4173';
let passed = 0;
const failures = [];

function check(name, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`PASS ${name}`);
  } else {
    failures.push(name);
    console.log(`FAIL ${name} ${detail}`);
  }
}

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

  // ---- Stub GIS + fetch googleapis trước khi app load ----
  await page.addInitScript(() => {
    let seq = 0;
    function isoInDays(n) {
      const d = new Date();
      d.setDate(d.getDate() + n);
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${d.getFullYear()}-${m}-${dd}`;
    }
    const gEvents = [
      {
        id: 'g-holiday',
        summary: 'Google: Họp nhóm',
        status: 'confirmed',
        etag: '"etag-holiday-1"',
        start: { date: isoInDays(9) },
        end: { date: isoInDays(9) },
      },
      {
        id: 'g-recur',
        summary: 'Google: Gym',
        status: 'confirmed',
        etag: '"etag-gym-1"',
        start: { dateTime: isoInDays(10) + 'T07:00:00+07:00' },
        end: { dateTime: isoInDays(10) + 'T08:00:00+07:00' },
        recurrence: ['RRULE:FREQ=WEEKLY;BYDAY=TU,TH'],
      },
    ];
    window.google = {
      accounts: {
        oauth2: {
          initTokenClient: (cfg) => ({
            requestAccessToken: () => {
              setTimeout(() => cfg.callback({ access_token: 'STUB_TOKEN', expires_in: 3600 }), 30);
            },
          }),
          revoke: (_t, done) => done && done(),
        },
      },
    };
    const realFetch = window.fetch.bind(window);
    window.fetch = async (url, init = {}) => {
      const u = String(url);
      if (!u.includes('googleapis.com')) return realFetch(url, init);
      const method = (init.method || 'GET').toUpperCase();
      const respond = (data) =>
        Promise.resolve(new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      if (u.includes('/users/me/calendarList')) {
        return respond({ items: [{ id: 'primary@gmail.com', summary: 'Lịch chính', primary: true, backgroundColor: '#3F51B5' }] });
      }
      if (/\/calendars\/[^/]+\/events(\?|$)/.test(u) && method === 'GET') {
        const q = new URL(u).searchParams;
        // incremental sau lần đầu: không trả gì mới → idempotent
        return respond({ items: q.has('syncToken') ? [] : gEvents, nextSyncToken: 'STUB_SYNC_TOKEN' });
      }
      if (method === 'POST' && /\/calendars\/[^/]+\/events$/.test(u)) {
        seq++;
        const body = JSON.parse(init.body || '{}');
        window.__p4posts = window.__p4posts || [];
        window.__p4posts.push(body);
        return respond({ id: `srv-${seq}`, etag: `"srv-${seq}"`, ...body });
      }
      if (method === 'PATCH') {
        const body = JSON.parse(init.body || '{}');
        return respond({ id: 'patched', etag: '"patched"', ...body });
      }
      if (method === 'DELETE') return respond({});
      return respond({ items: [], nextSyncToken: 'STUB_SYNC_TOKEN' });
    };
  });

  const gotoApp = async (hash = '') => {
    await page.goto(`${BASE}/lich-viet-pro/${hash}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
  };
  const navTo = async (suffix) => {
    const link = page.locator(`.bottom-nav a[href$="${suffix}"]`);
    await link.click();
    await page.waitForTimeout(500);
  };

  await gotoApp();

  // Vào Cài đặt (Phase D: card Google ở tab Nâng cao — set-adv trước)
  await navTo('/settings');
  await page.click('[data-testid="set-adv"]');
  await page.waitForTimeout(400);

  // E2E-01: Client ID nằm trong "Nâng cao" (LOG #039-1) — mở ra trước
  const advToggle = page.locator('.google-advanced-toggle');
  check('P4-E2E-01-pre: hàng Nâng cao có mặt', (await advToggle.count()) === 1);
  await advToggle.click();
  await page.waitForTimeout(300);
  const clientIdInput = page.locator('.google-clientid-row input');
  check('P4-E2E-01: input Client ID hiển thị', (await clientIdInput.count()) === 1);
  const statusPill = page.locator('.google-sync .pill.off');
  check('P4-E2E-01b: pill Chưa kết nối', (await statusPill.count()) === 1);

  // E2E-02: nhập + lưu Client ID
  await clientIdInput.fill('stub-client-id.apps.googleusercontent.com');
  await page.click('.google-clientid-row button');
  await page.waitForTimeout(300);
  const savedText = await page.locator('.google-clientid-row button').textContent();
  check('P4-E2E-02: nút chuyển "Đã lưu"', savedText?.includes('Đã lưu') === true);

  // E2E-03: Kết nối Google (stub consent) → pull tự chạy? (connect không pull;
  // nhưng connectGoogle tạo sources) → pill on + danh sách lịch
  await page.click('.google-actions button.primary');
  await page.waitForTimeout(1000);
  const onPill = await page.locator('.google-sync .pill.on').count();
  check('P4-E2E-03: kết nối xong → pill Đã kết nối', onPill === 1, `count=${onPill}`);
  const calRows = await page.locator('.google-cal-row').count();
  check('P4-E2E-03b: danh sách lịch Google hiện', calRows >= 1, `rows=${calRows}`);

  // Đồng bộ ngay (pull 2 events stub)
  await page.click('.google-actions button.primary');
  await page.waitForTimeout(1200);

  // E2E-04: sự kiện Google pull về → chọn ngày có dot trong month compact
  // (vite preview không SPA-fallback subpath → không goto ?date= trực tiếp)
  await navTo('/calendar');
  await page.waitForTimeout(700);
  const dotDay = page.locator('.cal-day:not(.other-month)', { has: page.locator('.event-dot') }).first();
  const hasDot = (await dotDay.count()) > 0;
  check('P4-E2E-04a: month compact có event-dot', hasDot);
  if (hasDot) {
    await dotDay.click();
    await page.waitForTimeout(500);
    const gEvent = await page.getByText('Google: Họp nhóm').count();
    check('P4-E2E-04: sự kiện Google pull về hiển thị', gEvent >= 1, `count=${gEvent}`);
  } else {
    check('P4-E2E-04: sự kiện Google pull về hiển thị', false, 'không có dot');
  }

  // E2E-05: Đồng bộ ngay lần nữa → không POST thêm (idempotent)
  await navTo('/settings');
  await page.click('[data-testid="set-adv"]'); // secTab giữ từ lần trước nhưng set lại an toàn (pager state)
  await page.waitForTimeout(400);
  await page.click('.google-actions button.primary'); // Đồng bộ ngay
  await page.waitForTimeout(1200);
  const posts = await page.evaluate(() => (window.__p4posts || []).length);
  check('P4-E2E-05: không POST thêm khi không có thay đổi', posts === 0, `posts=${posts}`);

  // E2E-06: badge trong EventDetailSheet (mở từ SelectedDayPanel)
  await navTo('/calendar');
  await page.waitForTimeout(500);
  const dotDay2 = page.locator('.cal-day:not(.other-month)', { has: page.locator('.event-dot') }).first();
  if ((await dotDay2.count()) > 0) {
    await dotDay2.click();
    await page.waitForTimeout(400);
    const target = page.locator('.selected-day-panel .event-item').first();
    if ((await target.count()) > 0) {
      await target.click();
      await page.waitForTimeout(500);
    const badgeText = await page.locator('.detail-badges .sync-badge').textContent();
    check('P4-E2E-06: badge Google · Đã đồng bộ', badgeText?.includes('Google') === true && badgeText?.includes('Đã đồng bộ') === true, `text=${badgeText}`);
    } else {
      check('P4-E2E-06: badge Google · Đã đồng bộ', false, 'panel không có event-item');
    }
  } else {
    check('P4-E2E-06: badge Google · Đã đồng bộ', false, 'không có dot');
  }

  await page.screenshot({ path: 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/p4-detail.png' });

  await browser.close();
  console.log(`\n== P4 E2E: ${passed} pass, ${failures.length} fail ==`);
  if (failures.length) {
    console.log('FAILED:', failures.join(', '));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('E2E ERROR:', err);
  process.exit(1);
});
