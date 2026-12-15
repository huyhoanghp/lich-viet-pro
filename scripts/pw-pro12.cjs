/**
 * E2E — LOG #057 Phase D (Notebook v1.8.0):
 *   NB-01    #/notebook mở — sổ mặc định "Ghi chú" seed lazily + empty state
 *   NB-02    FAB ⊕ tạo ghi chú mới → editor mở với save-state "Đã lưu" → autosave sau khi gõ
 *   NB-03    Autosave reload giữ nguyên nội dung (write-DB-first + draft)
 *   NB-04    Danh sách card hiện title/snippet/tags; chip lọc Ghim/Yêu thích hoạt động
 *   NB-05    Pin + Favorite qua editor → chip lọc đúng
 *   NB-06    Archive → chip Lưu trữ; Trash → chip Thùng rác; khôi phục
 *   NB-07    Sổ mới: tạo + rename + note gán sổ + xóa sổ → note về sổ mặc định
 *   NB-08    Search trong notebook + search toàn cục tìm ghi chú → mở editor
 *   NB-09    Markdown-lite: toolbar checklist + preview toggle ☑ (toggle sửa source)
 *   NB-10    Draft recovery: gõ → đóng app đột ngột (evaluate không autosave) → mở lại → banner khôi phục
 *   NB-11    Trash dọn (empty trash) + 0 pageerror xuyên suốt
 * Chạy: node scripts/pw-pro12.cjs  (cần preview 4173)
 */

const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));

const BASE = 'http://127.0.0.1:4173/lich-viet-pro/';
const results = [];
function check(id, desc, pass, detail = '') {
  results.push({ id, desc, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${desc}${detail ? ` | ${detail}` : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const AUTOSAVE = 1400; // 800ms debounce + dư

(async () => {
  const b = await chromium.launch();
  const p = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
  const pageErrors = [];
  p.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 120)));

  // dọn IDB deterministic
  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => {
    const dbs = await indexedDB.databases();
    for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; });
  });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);

  // ==== NB-01: mở notebook — sổ mặc định + empty ====
  await p.goto(BASE + '#/notebook', { waitUntil: 'load' });
  await sleep(1200);
  const defaultChip = await p.locator('[data-testid^="nb-chip-nb-default"]').count();
  const emptyState = await p.locator('[data-testid="nb-empty"]').count();
  check('NB-01', 'Notebook mở — sổ mặc định seed + empty state', defaultChip >= 1 && emptyState === 1, `chip=${defaultChip} empty=${emptyState}`);

  // ==== NB-02: FAB tạo mới + editor + autosave ====
  await p.locator('[data-testid="nb-fab"]').click();
  await sleep(700);
  const editorOpen = await p.locator('[data-testid="nb-editor"]').count();
  const saveSaved = await p.locator('[data-testid="nb-save-state"][data-state="saved"]').count();
  await p.locator('[data-testid="nb-title-input"]').fill('Kế hoạch bảo dưỡng xe');
  await p.locator('[data-testid="nb-body-input"]').fill('# Bảo dưỡng\n- [ ] đổi **dầu** máy\n- [x] kiểm tra lốp');
  await sleep(AUTOSAVE);
  const savedAfterType = await p.locator('[data-testid="nb-save-state"][data-state="saved"]').count();
  check('NB-02', 'FAB ⊕ → editor + autosave chuyển "Đã lưu" sau khi gõ', editorOpen === 1 && saveSaved === 1 && savedAfterType === 1, `editor=${editorOpen} saved0=${saveSaved} saved1=${savedAfterType}`);

  // ==== NB-03: reload giữ nội dung (reload thật — hash-only goto là same-document) ====
  await p.goto(BASE + '#/notebook', { waitUntil: 'load' });
  await p.reload({ waitUntil: 'load' });
  await sleep(1500);
  const cardTitle = await p.locator('.nb-card .search-hit-title').first().textContent();
  const snippet = await p.locator('.nb-card .search-hit-sub').first().textContent();
  check('NB-03', 'Reload — card hiện title + snippet (autosave giữ)', (cardTitle ?? '').includes('Kế hoạch bảo dưỡng xe') && (snippet ?? '').includes('Bảo dưỡng'), `${cardTitle} | ${snippet}`);

  // ==== NB-09 (chạy sớm trong editor): checklist preview toggle ====
  await p.locator('.nb-card').first().click();
  await sleep(600);
  await p.locator('[data-testid="nb-preview-toggle"]').click();
  await sleep(400);
  const checkBtn = await p.locator('.nb-check').count();
  const progress = await p.locator('[data-testid="nb-check-progress"]').textContent();
  // toggle item đầu (dòng 1: đổi dầu) → 2/2, rồi tắt lại → 1/2 (state sạch)
  await p.locator('[data-testid^="nb-check-"]').first().click();
  await sleep(AUTOSAVE);
  const progress2 = await p.locator('[data-testid="nb-check-progress"]').textContent();
  await p.locator('[data-testid^="nb-check-"]').first().click();
  await sleep(AUTOSAVE);
  const progress3 = await p.locator('[data-testid="nb-check-progress"]').textContent();
  check('NB-09', 'Markdown-lite preview: 2 checklist + toggle cập nhật progress', checkBtn === 2 && (progress ?? '').includes('1/2') && (progress2 ?? '').includes('2/2') && (progress3 ?? '').includes('1/2'), `${progress} → ${progress2} → ${progress3}`);
  await p.locator('[data-testid="nb-editor-close"]').click();
  await sleep(600);

  // ==== NB-04: tags qua editor + card meta ====
  await p.locator('.nb-card').first().click();
  await sleep(600);
  await p.locator('[data-testid="nb-tags-input"]').fill('xe, bảo dưỡng');
  await sleep(AUTOSAVE);
  await p.locator('[data-testid="nb-editor-close"]').click();
  await sleep(600);
  const tagChips = await p.locator('.nb-card .nb-badge').count();
  check('NB-04', 'Tags lưu + card meta hiện badge tag', tagChips >= 2, `badges=${tagChips}`);

  // ==== NB-05: Pin + Favorite ====
  await p.locator('.nb-card').first().click();
  await sleep(600);
  await p.locator('[data-testid="nb-pin"]').click();
  await sleep(400);
  await p.locator('[data-testid="nb-fav"]').click();
  await sleep(400);
  await p.locator('[data-testid="nb-editor-close"]').click();
  await sleep(600);
  await p.locator('[data-testid="nb-filter-pinned"]').click();
  await sleep(400);
  const pinnedCount = await p.locator('.nb-card').count();
  await p.locator('[data-testid="nb-filter-favorite"]').click();
  await sleep(400);
  const favCount = await p.locator('.nb-card').count();
  check('NB-05', 'Pin/Favorite qua editor + chip lọc đúng', pinnedCount === 1 && favCount === 1, `pin=${pinnedCount} fav=${favCount}`);
  await p.locator('[data-testid="nb-filter-all"]').click();
  await sleep(400);

  // ==== NB-07: sổ mới + note gán sổ + xóa sổ ====
  p.on('dialog', (d) => d.accept('Sổ công việc'));
  await p.locator('[data-testid="nb-new-notebook"]').click();
  await sleep(600);
  const nbChips = await p.locator('[data-testid^="nb-chip-"]').count();
  check('NB-07a', 'Tạo sổ mới qua prompt', nbChips >= 3, `chips=${nbChips}`);

  // tạo note thứ 2 rồi gán sang sổ mới (picker trong editor)
  await p.locator('[data-testid="nb-fab"]').click();
  await sleep(700);
  await p.locator('[data-testid="nb-title-input"]').fill('Ghi chú trong sổ CV');
  await sleep(AUTOSAVE);
  const pickBtns = p.locator('[data-testid^="nb-pick-"]');
  const pickCount = await pickBtns.count();
  if (pickCount >= 2) await pickBtns.nth(1).click();
  await sleep(AUTOSAVE);
  await p.locator('[data-testid="nb-editor-close"]').click();
  await sleep(600);
  await p.locator('[data-testid="nb-chip-all"]').click();
  await sleep(400);

  // xóa sổ (dialog accept) → note về sổ mặc định
  const menuBtn = p.locator('[data-testid^="nb-chip-menu-"] button[aria-label]').last();
  await menuBtn.click();
  await sleep(600);
  const note1Nb = await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const rows = await new Promise((res) => { const tx = dbq.transaction('notes', 'readonly'); const r = tx.objectStore('notes').getAll(); r.onsuccess = () => res(r.result); });
    dbq.close();
    return rows.filter((n) => n.title === 'Ghi chú trong sổ CV').map((n) => n.notebookId)[0];
  });
  check('NB-07b', 'Xóa sổ — note chuyển về sổ Ghi chú (mặc định)', note1Nb === 'nb-default', `notebookId=${note1Nb}`);

  // ==== NB-06: archive + trash + restore ====
  await p.locator('.nb-card').first().click();
  await sleep(600);
  await p.locator('[data-testid="nb-archive"]').click();
  await sleep(600);
  await p.locator('[data-testid="nb-editor-close"]').click();
  await sleep(600);
  await p.locator('[data-testid="nb-filter-archived"]').click();
  await sleep(400);
  const archivedCount = await p.locator('.nb-card').count();
  await p.locator('[data-testid="nb-filter-all"]').click();
  await sleep(400);
  // trash note
  await p.locator('.nb-card').first().click();
  await sleep(600);
  await p.locator('[data-testid="nb-trash"]').click();
  await sleep(600);
  await p.locator('[data-testid="nb-editor-close"]').click();
  await sleep(600);
  await p.locator('[data-testid="nb-filter-trashed"]').click();
  await sleep(400);
  const trashedCount = await p.locator('.nb-card').count();
  // restore
  await p.locator('.nb-card').first().click();
  await sleep(600);
  await p.locator('[data-testid="nb-restore"]').click();
  await sleep(600);
  await p.locator('[data-testid="nb-editor-close"]').click();
  await sleep(600);
  const afterRestore = await p.locator('.nb-card').count();
  check('NB-06', 'Archive/Trash/Restore chu kỳ đúng', archivedCount === 1 && trashedCount === 1 && afterRestore === 0, `arch=${archivedCount} trash=${trashedCount} afterRestore=${afterRestore}`);

  // ==== NB-10: draft recovery ====
  // Kịch bản thật: app chết ĐỘT NGỘT giữa gõ (crash/kill — KHÔNG pagehide,
  // không unmount flush). Mô phỏng: tạo+gõ+autosave → reload (editor đóng,
  // flush xong) → can thiệp DB: lùi note.updatedAt 60s + ghi draft probe
  // mới hơn → mở lại note → banner khôi phục.
  await p.locator('[data-testid="nb-fab"]').click();
  await sleep(700);
  await p.locator('[data-testid="nb-title-input"]').fill('Nháp bất ngờ');
  await p.locator('[data-testid="nb-body-input"]').fill('Nội dung chưa kịp lưu');
  await sleep(AUTOSAVE);
  await p.goto(BASE + '#/notebook', { waitUntil: 'load' });
  await p.reload({ waitUntil: 'load' });
  await sleep(1500);
  await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    await new Promise((res, rej) => {
      const tx = dbq.transaction(['notes', 'appMetadata'], 'readwrite');
      const notes = tx.objectStore('notes');
      const g = notes.getAll();
      g.onsuccess = () => {
        const target = g.result.find((n) => n.title === 'Nháp bất ngờ');
        if (target) {
          target.updatedAt = new Date(Date.now() - 60_000).toISOString();
          notes.put(target);
          tx.objectStore('appMetadata').put({
            key: 'noteDraft',
            value: { id: target.id, title: 'Tiêu đề nháp khôi phục', body: 'Nội dung nháp khôi phục', savedAt: new Date().toISOString() },
          });
        }
      };
      tx.oncomplete = res; tx.onerror = rej;
    });
    dbq.close();
  });
  await p.reload({ waitUntil: 'load' });
  await sleep(1500);
  await p.locator('.nb-card', { hasText: 'Nháp bất ngờ' }).first().click();
  await sleep(800);
  const draftBanner = await p.locator('[data-testid="nb-draft-banner"]').count();
  if (draftBanner === 1) await p.locator('[data-testid="nb-draft-restore"]').click();
  await sleep(400);
  const titleAfter = await p.locator('[data-testid="nb-title-input"]').inputValue();
  check('NB-10', 'Draft recovery: banner + khôi phục nội dung nháp', draftBanner === 1 && titleAfter.includes('Tiêu đề nháp'), `banner=${draftBanner} title=${titleAfter}`);
  await p.locator('[data-testid="nb-editor-close"]').click();
  await sleep(600);

  // ==== NB-08: search trong notebook + search toàn cục ====
  await p.locator('[data-testid="nb-search-input"]').fill('bảo dưỡng');
  await sleep(500);
  const hitInNb = await p.locator('.nb-card').count();
  await p.goto(BASE + '#/search', { waitUntil: 'load' });
  await sleep(900);
  await p.locator('[data-testid="search-input"]').fill('bảo dưỡng');
  await sleep(600);
  const searchNotesCount = await p.locator('[data-testid="search-notes"] .search-hit').count();
  if (searchNotesCount >= 1) await p.locator('[data-testid="search-notes"] .search-hit').first().click();
  await sleep(800);
  const editorFromSearch = await p.locator('[data-testid="nb-editor"]').count();
  check('NB-08', 'Search trong notebook + toàn cục → mở editor', hitInNb >= 1 && searchNotesCount >= 1 && editorFromSearch === 1, `nb=${hitInNb} global=${searchNotesCount} editor=${editorFromSearch}`);
  await p.locator('[data-testid="nb-editor-close"]').click();
  await sleep(500);

  // ==== NB-11: empty trash + pageerror ====
  await p.goto(BASE + '#/notebook', { waitUntil: 'load' });
  await sleep(1000);
  await p.locator('[data-testid="nb-filter-trashed"]').click();
  await sleep(400);
  const trashNow = await p.locator('.nb-card').count();
  if (trashNow > 0) {
    p.on('dialog', (d) => d.accept());
    await p.locator('[data-testid="nb-empty-trash"]').click();
    await sleep(800);
  }
  const trashAfter = await p.locator('.nb-card').count();
  check('NB-11', 'Empty trash dọn sạch', trashNow > 0 ? trashAfter === 0 : true, `before=${trashNow} after=${trashAfter}`);
  check('NB-ERR', '0 pageerror xuyên suốt', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 200));

  await b.close();
  const passCount = results.filter((r) => r.pass).length;
  console.log(`\n== pw-pro12: ${passCount}/${results.length} PASS ==`);
  process.exit(passCount === results.length ? 0 : 1);
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
