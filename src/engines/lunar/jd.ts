/**
 * Julian Day conversions (Gregorian calendar, dải 1800–2199).
 * JD tại noon UTC. Thuật toán: Meeus / Hồ Ngọc Đức (public domain).
 */

export function int(d: number): number {
  return Math.floor(d);
}

/** JD của ngày d/m/y (Gregorian) tính tại 12:00 UT. */
export function jdFromDate(day: number, month: number, year: number): number {
  const a = int((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  let jd =
    day +
    int((153 * m + 2) / 5) +
    365 * y +
    int(y / 4) -
    int(y / 100) +
    int(y / 400) -
    32045;
  if (jd < 2299161) {
    // Lịch Julian (ngoài phạm vi sử dụng 1800–2199 nhưng giữ đúng thuật toán gốc)
    jd = day + int((153 * m + 2) / 5) + 365 * y + int(y / 4) - 32083;
  }
  return jd;
}

/** Ngày dương lịch [day, month, year] từ JD (Gregorian). */
export function jdToDate(jd: number): [number, number, number] {
  let a: number;
  let b: number;
  let c: number;
  let d: number;
  let e: number;
  let m: number;
  let day: number;
  let month: number;
  let year: number;
  if (jd > 2299160) {
    a = jd + 32044;
    b = int((4 * a + 3) / 146097);
    c = a - int((146097 * b) / 4);
    d = int((4 * c + 3) / 1461);
    e = c - int((1461 * d) / 4);
    m = int((5 * e + 2) / 153);
    day = e - int((153 * m + 2) / 5) + 1;
    month = m + 3 - 12 * int(m / 10);
    year = 100 * b + d - 4800 + int(m / 10);
  } else {
    a = jd + 32082;
    b = int((4 * a + 3) / 1461);
    c = a - 1461 * b;
    d = int(c / 4);
    e = c - 4 * d;
    m = int((5 * e + 2) / 153);
    day = e - int((153 * m + 2) / 5) + 1;
    month = m + 3 - 12 * int(m / 10);
    year = b * 100 + d - 4800 + int(m / 10);
  }
  return [day, month, year];
}

/** Số ngày giữa 2 JD. */
export function jdDiff(a: number, b: number): number {
  return a - b;
}
