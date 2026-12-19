/**
 * fuzzySearch — tìm kiếm bỏ dấu tiếng Việt + fuzzy Levenshtein (LOG #067).
 * Trước đây SearchPage so includes() ký tự chính xác → gõ "hop" không ra
 * "Họp", "bao cao" không ra "Báo cáo" — phiền nhất với bàn kính laptop/Ô
 * không có dấu. Chuẩn: NFD bỏ combining marks + đ→d; token ≥4 ký tự chấp
 * nhận sai khác ≤2 phép sửa (Levenshtein với band cắt sớm).
 */

/** lowercase + bỏ dấu tiếng Việt + đ→d. "Báo cáo" → "bao cao". */
export function foldVN(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/** Levenshtein ≤ maxDist (dừng sớm khi vượt ngưỡng). */
export function levenshteinWithin(a: string, b: string, maxDist: number): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > maxDist) return false;
  const prev = new Array<number>(b.length + 1);
  const cur = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > maxDist) return false; // cắt sớm cả hàng
    for (let j = 0; j <= b.length; j++) prev[j] = cur[j];
  }
  return prev[b.length] <= maxDist;
}

/**
 * haystack khớp query? — (1) contains sau khi fold; (2) MỌI token query
 * khớp ≥1 từ: token <4 ký tự → prefix; token ≥4 → Levenshtein ≤2.
 */
export function fuzzyMatch(haystack: string, query: string): boolean {
  const h = foldVN(haystack);
  const q = foldVN(query);
  if (!q) return false;
  if (h.includes(q)) return true;
  const words = h.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.length === 0) return false;
  const qTokens = q.split(/[^a-z0-9]+/).filter(Boolean);
  if (qTokens.length === 0) return false;
  return qTokens.every((qt) =>
    qt.length < 4
      ? words.some((w) => w.startsWith(qt))
      : words.some((w) => Math.abs(w.length - qt.length) <= 2 && levenshteinWithin(w, qt, 2)),
  );
}
