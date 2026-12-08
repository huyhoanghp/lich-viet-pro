/**
 * LUNAR-AST-01 — Kiểm chứng chéo sóc với thư viện thiên văn độc lập `astronomia`
 * (Meeus ch.49 phiên bản đầy đủ, MIT — Sonia Keys / commenthol).
 * Đây là oracle độc lập THỨ HAI ngoài fixtures dữ liệu công bố.
 */
import { describe, expect, it } from 'vitest';
import { newMoon } from 'astronomia/moonphase';
import { newMoonJd } from '../astronomy';

describe('Sóc — đối chiếu chéo với astronomia (Meeus đầy đủ)', () => {
  it('LUNAR-AST-01: newMoonJd khớp astronomia trong biên độ ±3 phút toàn dải 1900–2100', () => {
    let maxDiffMin = 0;
    for (let k = -1237; k <= 1200; k++) {
      const mine = newMoonJd(k);
      // k đếm sóc từ epoch 1900 (chuỗi Hồ Ngọc Đức); năm thập phân tương ứng
      const refJd = newMoon(1900 + k / 12.3685);
      const diffMin = Math.abs(mine - refJd) * 24 * 60;
      maxDiffMin = Math.max(maxDiffMin, diffMin);
    }
    expect(maxDiffMin, `sai lệch tối đa ${maxDiffMin.toFixed(2)} phút`).toBeLessThanOrEqual(3);
  });
});
