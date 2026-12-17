/**
 * Smart Capture — M3 (v2.1.1 LOG #061): tái tạo text theo CỘT từ word bbox.
 * Thiệp cưới/giấy mời 2 cột (nhà trai | nhà gái) bị OCR đọc trộn dòng khi
 * dùng data.text thuần. Chiến lược thuần (unit test được):
 *   1. Histogram chiếm chỗ theo trục x (bucket 4% chiều rộng).
 *   2. Tìm khoảng TRỐNG liên tiếp rộng ≥ 12% chiều rộng, nằm giữa 25–75% →
 *      ranh giới 2 cột.
 *   3. Mỗi cột: gom từ thành dòng theo y (tolerance = cao chữ TB × 0.7),
 *      sort theo x trong dòng, nối; cột trái nối trước cột phải.
 * Không có ranh giới → trả null (dùng data.text gốc).
 */

import type { OcrWord } from './ocr';

const MIN_GAP_RATIO = 0.12;
const BUCKET_RATIO = 0.04;
const GAP_ZONE = [0.25, 0.75]; // ranh giới cột phải nằm giữa trang (không phải lề)

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/** Tìm khoảng trống dọc giữa 2 cột; trả về x ranh giới hoặc null. */
export function findColumnGap(words: OcrWord[], pageWidth: number): number | null {
  if (words.length < 6 || pageWidth <= 0) return null;
  const bucketW = Math.max(1, Math.round(pageWidth * BUCKET_RATIO));
  const buckets = new Array(Math.ceil(pageWidth / bucketW) + 1).fill(0) as number[];
  for (const w of words) {
    const from = Math.max(0, Math.floor(w.x0 / bucketW));
    const to = Math.min(buckets.length - 1, Math.max(from, Math.floor(w.x1 / bucketW)));
    for (let b = from; b <= to; b++) buckets[b] += 1;
  }
  const minGapBuckets = Math.max(1, Math.round((pageWidth * MIN_GAP_RATIO) / bucketW));
  const fromB = Math.floor(pageWidth * GAP_ZONE[0] / bucketW);
  const toB = Math.ceil(pageWidth * GAP_ZONE[1] / bucketW);
  let bestStart = -1;
  let bestLen = 0;
  let runStart = -1;
  for (let b = fromB; b <= toB; b++) {
    if (buckets[b] === 0) {
      if (runStart < 0) runStart = b;
      const len = b - runStart + 1;
      if (len > bestLen) {
        bestLen = len;
        bestStart = runStart;
      }
    } else {
      runStart = -1;
    }
  }
  if (bestLen < minGapBuckets || bestStart < 0) return null;
  return bestStart * bucketW + (bestLen * bucketW) / 2;
}

/** Gom từ thành dòng theo y (tolerance theo cao chữ trung vị). */
export function linesOf(words: OcrWord[]): string[] {
  if (words.length === 0) return [];
  const midH = median(words.map((w) => w.y1 - w.y0));
  const tol = Math.max(4, midH * 0.7);
  const sorted = [...words].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
  const lines: OcrWord[][] = [];
  for (const w of sorted) {
    const cy = (w.y0 + w.y1) / 2;
    const line = lines.find((ls) => {
      const mid = median(ls.map((t) => (t.y0 + t.y1) / 2));
      return Math.abs(cy - mid) <= tol;
    });
    if (line) line.push(w);
    else lines.push([w]);
  }
  return lines.map((ls) =>
    ls
      .sort((a, b) => a.x0 - b.x0)
      .map((w) => w.text)
      .join(' '),
  );
}

/**
 * Text theo cột: nếu tìm được ranh giới 2 cột → trả text cột trái rồi cột phải
 * (mỗi cột self-contained). Không → null.
 */
export function reflowColumns(words: OcrWord[], pageWidth: number): string | null {
  const gap = findColumnGap(words, pageWidth);
  if (gap === null) return null;
  const left = words.filter((w) => (w.x0 + w.x1) / 2 < gap);
  const right = words.filter((w) => (w.x0 + w.x1) / 2 >= gap);
  if (left.length < 2 || right.length < 2) return null;
  return [...linesOf(left), '', ...linesOf(right)].join('\n');
}
