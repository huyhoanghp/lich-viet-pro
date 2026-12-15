/**
 * P8 E2E nhóm 1 — PRO features 8.6/8.7/8.8 (LOG #041 duyệt).
 * Chạy với vite preview 4173 (không cần emulator — mọi thứ local):
 *   PRO-E2E-01 (8.7): tạo sự kiện trùng giờ → editor hiện banner cảnh báo "Trùng lịch với"
 *   PRO-E2E-02 (8.6): detail sheet → Nhân bản → bản sao "(bản sao)" mở editor → lưu → 2 events
 *   PRO-E2E-03 (8.8): task → nút 📅 → sự kiện 09:00–10:00 cùng tên + task hoàn thành
 */

const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
const BASE = 'http://localhost:4173/lich-viet-pro/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function check(id, desc, pass, detail = '') {
  results.push({ id, desc, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${desc}${detail ? ` | ${detail}` : ''}`);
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

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function createEventUI(p, title) {
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1500);
  await p.locator('.vp-active .fab').click();
  await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await p.locator('.sheet input.input').first().fill(title);
  await p.locator('.sheet-actions .btn.primary').click();
  await p.locator('.sheet').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  await sleep(600);
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  // dọn IDB để deterministic
  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => {
    const dbs = await indexedDB.databases();
    for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; });
  });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);

  // ==== PRO-E2E-01 (8.7): banner trùng lịch ====
  await createEventUI(p, 'Trùng A');
  await p.locator('.vp-active .fab').click();
  await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await p.locator('.sheet input.input').first().fill('Trùng B');
  await sleep(1200); // debounce check 250ms + query
  const banner = await p.locator('.conflict-banner').textContent().catch(() => '');
  check('PRO-E2E-01', 'Tạo sự kiện trùng giờ → banner cảnh báo hiện', banner?.includes('Trùng lịch với') === true && banner?.includes('Trùng A'), `banner="${banner?.trim().slice(0, 80)}"`);
  // vẫn lưu được (cảnh báo không chặn)
  await p.locator('.sheet-actions .btn.primary').click();
  await p.locator('.sheet').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  await sleep(500);
  const evs1 = await idb(p, 'events');
  check('PRO-E2E-01b', 'Cảnh báo KHÔNG chặn lưu — cả 2 sự kiện tồn tại', evs1.filter((e) => !e.deleted).length === 2, `events=${evs1.filter((e) => !e.deleted).length}`);
  // không trùng → không banner
  await p.locator('.vp-active .fab').click();
  await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await sleep(300);
  await p.locator('.sheet input.input').first().fill('Sẽ xóa');
  const sdInput = p.locator('#ev-startdate');
  if (await sdInput.count()) {
    await sdInput.fill('2030-01-01');
    await sleep(800);
  }
  const banner2 = await p.locator('.conflict-banner').count();
  check('PRO-E2E-01c', 'Không trùng → không banner', banner2 === 0, `banners=${banner2}`);
  await p.locator('.sheet .icon-btn[aria-label="Đóng"]').first().click().catch(() => {});
  await sleep(300);

  // ==== PRO-E2E-02 (8.6): Nhân bản ====
  await createEventUI(p, 'Gốc nhân bản');
  // mở detail: click ô hôm nay → panel SelectedDay → event-item
  await p.locator('.cal-day.today').first().click();
  await sleep(800);
  const item = p.locator('.event-item', { hasText: 'Gốc nhân bản' }).first();
  await item.click();
  await sleep(800);
  const dupBtn = p.locator('.sheet button', { hasText: 'Nhân bản' }).first();
  const dupVisible = await dupBtn.isVisible().catch(() => false);
  if (dupVisible) {
    await dupBtn.click();
    await sleep(1000);
    const titleVal = await p.locator('.sheet input.input').first().inputValue().catch(() => '');
    check('PRO-E2E-02a', 'Nhân bản → editor mở với "(bản sao)"', titleVal.includes('(bản sao)'), `title="${titleVal}"`);
    await p.locator('.sheet-actions .btn.primary').click();
    await p.locator('.sheet').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
    await sleep(600);
    const evs2 = await idb(p, 'events');
    const copies = evs2.filter((e) => !e.deleted && e.title.includes('Gốc nhân bản'));
    check('PRO-E2E-02b', 'Bản sao lưu — gốc + bản sao cùng tồn tại', copies.length === 2, `count=${copies.length}`);
  } else {
    check('PRO-E2E-02a', 'Nhân bản → editor mở với "(bản sao)"', false, 'nút Nhân bản không thấy');
  }

  // ==== PRO-E2E-03 (8.8): Task → Event ====
  await p.goto(BASE + '#/tasks', { waitUntil: 'load' });
  await sleep(1500);
  await p.locator('input.input').first().fill('Việc thành sự kiện');
  await p.locator('button:has-text("Thêm")').first().click();
  await sleep(800);
  const toEventBtn = p.locator('.task-item .icon-btn[aria-label="Chuyển thành sự kiện lịch"]').first();
  const toEventVisible = await toEventBtn.isVisible().catch(() => false);
  if (toEventVisible) {
    await toEventBtn.click();
    await sleep(1200);
    const evs3 = await idb(p, 'events');
    const made = evs3.filter((e) => !e.deleted && e.title === 'Việc thành sự kiện');
    const ts3 = await idb(p, 'tasks');
    const done = ts3.find((t) => t.title === 'Việc thành sự kiện');
    check(
      'PRO-E2E-03',
      'Task → Event: sự kiện 09:00–10:00 tạo + task hoàn thành',
      made.length === 1 && made[0].start.includes('T09:00') && done?.done === true,
      `events=${made.length} start=${made[0]?.start} done=${done?.done}`,
    );
  } else {
    check('PRO-E2E-03', 'Task → Event', false, 'nút 📅 không thấy');
  }

  // ==== PRO-E2E-04 (8.1): nút Google Tasks + lỗi thân thiện khi chưa cấu hình ====
  const gBtn = p.locator('.gsync-btn');
  check('PRO-E2E-04a', 'TasksPage có nút "Google" đồng bộ', await gBtn.isVisible().catch(() => false));
  await gBtn.click();
  await sleep(800);
  const gStatus = await p.locator('.gsync-status').textContent().catch(() => '');
  check(
    'PRO-E2E-04b',
    'Chưa cấu hình Client ID → thông báo thân thiện, không văng',
    gStatus?.includes('Cài đặt') === true || gStatus?.includes('Settings') === true,
    `status="${gStatus?.trim().slice(0, 60)}"`,
  );

  // ==== PRO-E2E-05 (8.2): Tách 1 lần lặp khỏi chuỗi ====
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1200);
  // tạo chuỗi hằng ngày
  await p.locator('.vp-active .fab').click();
  await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await sleep(400);
  await p.locator('.sheet input.input').first().fill('Chuỗi tách');
  await p.locator('.picker-button', { hasText: /một lần|Lặp lại/ }).first().click();
  await sleep(400);
  await p.locator('.picker-row', { hasText: 'Hằng ngày' }).click();
  await sleep(300);
  await p.locator('.sheet-actions .btn.primary').click();
  await p.locator('.sheet').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  await sleep(600);
  const evsBefore = await idb(p, 'events');
  const anchorBefore = evsBefore.find((e) => !e.deleted && e.title === 'Chuỗi tách' && e.seriesId);
  // mở detail qua ô hôm nay
  await p.locator('.cal-day.today').first().click();
  await sleep(700);
  await p.locator('.event-item', { hasText: 'Chuỗi tách' }).first().click();
  await sleep(600);
  const splitBtn = p.locator('.sheet button', { hasText: 'Tách lần này' }).first();
  check('PRO-E2E-05a', 'Detail của occurrence có nút "Tách lần này"', await splitBtn.isVisible().catch(() => false));
  await splitBtn.click();
  await sleep(1000);
  const evsAfter = await idb(p, 'events');
  const exceptions = await idb(p, 'eventExceptions');
  const standalone = evsAfter.find((e) => !e.deleted && e.title === 'Chuỗi tách' && !e.seriesId);
  check(
    'PRO-E2E-05b',
    'Tách → standalone event cùng ngày + exception modified ghi nhận',
    standalone !== undefined && standalone.start.startsWith(todayIso()) && exceptions.some((x) => x.type === 'modified' && x.modifiedEventId === standalone?.id),
    `standalone=${standalone?.start} exc=${exceptions.length}`,
  );
  // chuỗi vẫn có anchor + các lần khác (xem tuần sau vẫn hiện — kiểm tra qua truy vấn IDB: anchor không bị xóa)
  check('PRO-E2E-05c', 'Chuỗi giữ nguyên anchor (không bị xóa khi tách)', anchorBefore !== undefined && evsAfter.some((e) => e.id === anchorBefore.id && !e.deleted));

  // ==== PRO-E2E-06 (8.4): PWA shortcut ?new=1 mở editor tự động ====
  await p.goto(BASE + '#/calendar?new=1', { waitUntil: 'load' });
  await sleep(1500);
  const editorOpen = await p.locator('.sheet .sheet-title', { hasText: /Tạo sự kiện|Thêm sự kiện/ }).count();
  check('PRO-E2E-06', 'Mở #/calendar?new=1 → editor "Tạo sự kiện" tự mở', editorOpen >= 1, `sheets=${editorOpen}`);
  await p.locator('.sheet .icon-btn[aria-label="Đóng"]').first().click().catch(() => {});
  await sleep(400);

  // ==== PRO-E2E-07 (8.5): Tìm kiếm nâng cao — lọc danh mục + khoảng thời gian ====
  await p.goto(BASE + '#/tools', { waitUntil: 'load' });
  await sleep(1200);
  const advFrom = await p.locator('#adv-from').count();
  const catChips = await p.locator('.chips .chip').count();
  check(
    'PRO-E2E-07a',
    'Tab Tìm kiếm có bộ lọc từ/đến + chips danh mục',
    advFrom === 1 && catChips >= 2, // "Tất cả" + ≥1 danh mục seed
    `from=${advFrom} chips=${catChips}`,
  );
  await p.locator('.tools-card input.input').first().fill('Riêng');
  await sleep(900);
  // chip danh mục đầu (không phải "Tất cả") — lọc làm kết quả mất chip active state
  await p.locator('.chips .chip').nth(1).click();
  await sleep(400);
  const chipActive = await p.locator('.chips .chip.active').count();
  const activeLabel = await p.locator('.chips .chip.active').first().textContent().catch(() => '');
  check('PRO-E2E-07b', 'Chọn danh mục → chip active, kết quả lọc theo danh mục', chipActive === 1 && !activeLabel?.includes('Tất cả'), `active=${chipActive} label="${activeLabel?.trim()}"`);
  await p.locator('.chips .chip').first().click();
  await sleep(300);

  // ==== PRO-E2E-08 (8.3): Xuất/nhập .ics ====
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await sleep(1200);
  // Phase C: ICS nằm ở tab Nâng cao
  await p.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  const icsRows = await p.locator('button', { hasText: '.ics' }).count();
  check('PRO-E2E-08a', 'Settings có 2 hàng xuất/nhập .ics', icsRows >= 2, `rows=${icsRows}`);
  // xuất → download bắt được
  const [download] = await Promise.all([
    p.waitForEvent('download', { timeout: 8000 }),
    p.locator('button', { hasText: '↓ .ics' }).first().click(),
  ]);
  const dlPath = await download.path();
  const dlName = download.suggestedFilename();
  check('PRO-E2E-08b', 'Xuất .ics → file tải về đúng tên', dlPath !== '' && dlName.endsWith('.ics'), `file=${dlName}`);
  // đọc file + đếm VEVENT
  const icsText = require('fs').readFileSync(dlPath, 'utf8');
  const vcount = (icsText.match(/BEGIN:VEVENT/g) || []).length;
  const startCount = (icsText.match(/DTSTART:/g) || []).length;
  console.log(`[probe] VEVENT=${vcount} DTSTART=${startCount} length=${icsText.length}`);
  check('PRO-E2E-08c', 'File .ics chứa VEVENT', vcount >= 3, `vevents=${vcount}`);
  // nhập chính file vừa xuất → toast "Đã nhập N sự kiện"
  const before = (await idb(p, 'events')).filter((e) => !e.deleted).length;
  const [chooser] = await Promise.all([
    p.waitForEvent('filechooser', { timeout: 5000 }),
    p.locator('button', { hasText: '⬆ .ics' }).first().click(),
  ]);
  await chooser.setFiles(dlPath);
  await sleep(3000); // bulkPut 1 giao dịch — tức thời
  const after = (await idb(p, 'events')).filter((e) => !e.deleted).length;
  check('PRO-E2E-08d', 'Nhập lại .ics → số sự kiện tăng theo file', after === before + vcount, `before=${before} after=${after} vevents=${vcount}`);

  // ==== PRO-E2E-09 (8.9): Lưu mẫu + dùng mẫu tạo nhanh ====
  // mở detail sự kiện "Trùng A" → Lưu làm mẫu
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await p.reload({ waitUntil: 'load' }); // dọn toast .ics còn treo
  await sleep(1500);
  await p.locator('.cal-day.today').first().click();
  await sleep(700);
  await p.locator('.event-item', { hasText: 'Trùng A' }).first().click();
  await sleep(600);
  const tplBtn = p.locator('.sheet button', { hasText: 'Lưu làm mẫu' }).first();
  check('PRO-E2E-09a', 'Detail có nút "Lưu làm mẫu"', await tplBtn.isVisible().catch(() => false));
  await tplBtn.click();
  await sleep(600);
  const tplTemplates = await idb(p, 'eventTemplates');
  check('PRO-E2E-09b', 'Mẫu ghi DB (title Trùng A)', tplTemplates.some((t) => t.title === 'Trùng A'), `templates=${tplTemplates.length}`);
  await p.locator('.sheet .icon-btn[aria-label="Đóng"]').first().click().catch(() => {});
  await sleep(400);
  // tạo mới → chip mẫu ND hiện → apply → form nạp title + giờ
  await p.locator('.vp-active .fab').click();
  await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await sleep(500);
  const userChip = p.locator('.chip.tpl-user', { hasText: 'Trùng A' }).first();
  check('PRO-E2E-09c', 'Editor tạo mới hiện chip mẫu ND', await userChip.isVisible().catch(() => false));
  await userChip.click();
  await sleep(400);
  const titleVal2 = await p.locator('.sheet input.input').first().inputValue();
  check('PRO-E2E-09d', 'Áp mẫu → form nạp title từ mẫu', titleVal2 === 'Trùng A', `title="${titleVal2}"`);
  await p.locator('.sheet .icon-btn[aria-label="Đóng"]').first().click().catch(() => {});
  await sleep(300);

  // ==== PRO-E2E-10 (8.10): Xóa sự kiện → Hoàn tác khôi phục ====
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await p.reload({ waitUntil: 'load' });
  await sleep(1500);
  // Phase C: Hoạt động & hoàn tác nằm ở tab Nâng cao
  await p.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  const actRows = await p.locator('.activity-row').count();
  check('PRO-E2E-10a', 'Settings có mục "Hoạt động & hoàn tác" (đã có log từ các thao tác trước)', actRows >= 1, `rows=${actRows}`);
  // xóa 1 sự kiện qua detail sheet (tạo 'Sẽ xóa' hôm nay trước)
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1200);
  await p.locator('.vp-active .fab').click();
  await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await sleep(400);
  await p.locator('.sheet input.input').first().fill('Sẽ xóa');
  await p.locator('.sheet-actions .btn.primary').click();
  await p.locator('.sheet').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  await sleep(600);
  await p.locator('.cal-day.today').first().click();
  await sleep(700);
  await p.locator('.event-item', { hasText: 'Sẽ xóa' }).first().click();
  await sleep(600);
  await p.locator('.sheet button', { hasText: 'Xóa' }).first().click();
  await sleep(400);
  await p.locator('.sheet button', { hasText: 'Xóa' }).last().click();
  await sleep(1000);
  const evAfterDel = await idb(p, 'events');
  check('PRO-E2E-10b', 'Xóa mềm — sự kiện ẩn', !evAfterDel.some((e) => !e.deleted && e.title === 'Sẽ xóa'));
  // về Settings → bấm Hoàn tác
  await p.locator('.nav-item', { hasText: 'Cài đặt' }).first().click();
  await sleep(1200);
  await p.locator('[data-testid="set-adv"]').click(); // Phase C
  await sleep(300);
  const undoRow = p.locator('.activity-row', { hasText: 'Sẽ xóa' }).first();
  const undoBtn = undoRow.locator('button', { hasText: 'Hoàn tác' }).first();
  check('PRO-E2E-10c', 'Entry xóa "Sẽ xóa" có nút Hoàn tác', await undoBtn.isVisible().catch(() => false));
  await undoBtn.click();
  await sleep(1000);
  const evAfterUndo = await idb(p, 'events');
  check('PRO-E2E-10d', 'Hoàn tác → sự kiện quay lại (deleted=false)', evAfterUndo.some((e) => !e.deleted && e.title === 'Sẽ xóa'));

  // ==== PRO-E2E-11 (8.11): Nhập CSV ====
  const fsMod = require('fs');
  const csvPath = 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/pro-csv-test.csv';
  fsMod.writeFileSync(csvPath, 'Subject,Start Date,Start Time,End Date,End Time,All Day Event,Description,Location\r\n"CSV một, hai",2026-11-05,9:00 AM,2026-11-05,10:00 AM,False,ghi chú,Phòng B\r\nCSV hai ngày,03/11/2026,14:00,04/11/2026,15:00,False,,\r\n', 'utf8');
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await sleep(1000);
  // Phase C: nhập CSV nằm ở tab Nâng cao
  await p.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  const [chooser2] = await Promise.all([
    p.waitForEvent('filechooser', { timeout: 5000 }),
    p.locator('button', { hasText: '⬆ .csv' }).first().click(),
  ]);
  await chooser2.setFiles(csvPath);
  await sleep(1500);
  const evsCsv = await idb(p, 'events');
  const csvEvents = evsCsv.filter((e) => !e.deleted && (e.title.startsWith('CSV ') || e.title.startsWith('CSV một') || e.title.includes('CSV hai')));
  check(
    'PRO-E2E-11',
    'Nhập CSV → 2 sự kiện đúng dữ liệu (quote phẩy + DD/MM)',
    csvEvents.some((e) => e.title === 'CSV một, hai' && e.start === '2026-11-05T09:00')
      && csvEvents.some((e) => e.title === 'CSV hai ngày' && e.start === '2026-11-03T14:00'),
    `found=${csvEvents.length}`,
  );

  // ==== PRO-E2E-12 (8.12): Báo cáo thời gian theo nhóm ====
  await p.goto(BASE + '#/tools', { waitUntil: 'load' });
  await p.reload({ waitUntil: 'load' });
  await sleep(1500);
  await p.locator('.seg-item', { hasText: 'Báo cáo' }).first().click();
  await sleep(900);
  const reportRows = await p.locator('.report-row').count();
  const hasBar = await p.locator('.report-bar').count();
  check(
    'PRO-E2E-12a',
    'Tab Báo cáo hiện các nhóm có sự kiện (thanh %)',
    reportRows >= 1 && hasBar >= 1,
    `rows=${reportRows} bars=${hasBar}`,
  );
  // đổi sang tháng trước → không văng
  await p.locator('.seg-item', { hasText: 'Tháng trước' }).first().click();
  await sleep(700);
  const stillOk = await p.locator('.tools-card').count();
  check('PRO-E2E-12b', 'Đổi khoảng tháng trước → render ổn định', stillOk >= 1);

  // ==== PRO-E2E-13 (8.13): Câu tự nhiên "Họp nhóm mai 9h" ====
  await p.goto(BASE + '#/calendar?new=1', { waitUntil: 'load' });
  await sleep(1200);
  await p.locator('#ev-title').fill('Họp nhóm mai 9h');
  await sleep(400);
  const hintVisible = await p.locator('.natural-hint').isVisible().catch(() => false);
  check('PRO-E2E-13a', 'Gợi ý "Phát hiện thời gian" hiện khi gõ câu tự nhiên', hintVisible);
  if (hintVisible) {
    await p.locator('.natural-hint').click();
    await sleep(400);
    const titleVal = await p.locator('#ev-title').inputValue();
    const t1 = await p.locator('input[type="time"]').nth(0).inputValue();
    const t2 = await p.locator('input[type="time"]').nth(1).inputValue();
    const hintGone = !(await p.locator('.natural-hint').isVisible().catch(() => false));
    check(
      'PRO-E2E-13b',
      'Bấm gợi ý → title "Họp nhóm" + 09:00–10:00 + gợi ý biến mất',
      titleVal === 'Họp nhóm' && t1 === '09:00' && t2 === '10:00' && hintGone,
      `title=${titleVal} time=${t1}-${t2}`,
    );
  }
  // đóng editor không lưu
  await p.keyboard.press('Escape').catch(() => {});
  await sleep(300);

  // ==== PRO-E2E-14 (LOG #043): RT settings không xóa googleClientId ====
  // a) thiết bị có Client ID + calendarSources visible → remote settings null
  //    apply → Client ID phải còn (kịch bản ND: Việc báo thiếu dù Cài đặt "Đã kết nối")
  await p.goto(BASE, { waitUntil: 'load' });
  await sleep(1500);
  await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const s = await new Promise((res) => { const r = db.transaction('settings').objectStore('settings').get('app'); r.onsuccess = () => res(r.result); });
    s.googleClientId = '1234-test-client-id.apps.googleusercontent.com';
    s.googleAccountEmail = 'nd@test.vn';
    await new Promise((res, rej) => { const tx = db.transaction('settings', 'readwrite'); tx.objectStore('settings').put(s); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    // seed calendar source visible (kịch bản ND: đã kết nối lịch)
    const tx2 = db.transaction('calendarSources', 'readwrite');
    tx2.objectStore('calendarSources').put({
      id: 'src-test', type: 'google', externalId: 'nd@test.vn', name: 'nd@test.vn',
      color: '#3179ce', visible: true, sortOrder: 0, createdAt: new Date().toISOString(),
    });
    db.close();
  });
  await p.reload({ waitUntil: 'load' });
  await sleep(1500);
  // Kịch bản UI thật: mở Cài đặt — phải hiện "Đã kết nối" khi clientId đủ + sources visible
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await sleep(1500);
  // Phase C: Google Sync nằm ở tab Nâng cao
  await p.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  const pillText = await p.locator('.google-sync .pill').first().innerText().catch(() => 'none');
  check('PRO-E2E-14a', 'Cài đặt: Client ID đủ + source visible → pill "Đã kết nối"', pillText.includes('Đã kết nối'), `pill=${pillText}`);
  // b) xóa clientId trong DB (kịch bản bị ghi đè) + sources vẫn visible → pill phải "Thiếu Client ID" (UI trung thực)
  await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const s = await new Promise((res) => { const r = db.transaction('settings').objectStore('settings').get('app'); r.onsuccess = () => res(r.result); });
    s.googleClientId = null;
    await new Promise((res, rej) => { const tx = db.transaction('settings', 'readwrite'); tx.objectStore('settings').put(s); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    db.close();
  });
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await p.reload({ waitUntil: 'load' });
  await sleep(1800);
  // Phase C: Google Sync ở tab Nâng cao
  await p.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  const pillText2 = await p.locator('.google-sync .pill').first().innerText().catch(() => 'none');
  const hintShown = await p.locator('.google-sync [role="alert"]').count();
  check('PRO-E2E-14b', 'Mất Client ID nhưng source visible → pill "Thiếu Client ID" + cảnh báo', pillText2.includes('Thiếu Client ID') && hintShown >= 1, `pill=${pillText2}`);
  // c) tab Việc — banner mới hướng dẫn dán lại Client ID
  await p.goto(BASE + '#/tasks', { waitUntil: 'load' });
  await sleep(1500);
  await p.locator('.gsync-btn').first().click();
  await sleep(700);
  const gStatusMsg = await p.locator('.gsync-status').first().innerText().catch(() => 'none');
  check('PRO-E2E-14c', 'Tab Việc: banner hướng dẫn dán lại Client ID (không mơ hồ)', gStatusMsg.includes('Nâng cao'), gStatusMsg.slice(0, 60));

  await b.close();
  const pass = results.filter((r) => r.pass).length;
  console.log(`\n== P8 PRO-1 E2E: ${pass} pass, ${results.length - pass} fail ==`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
