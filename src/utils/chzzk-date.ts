const KST_PATTERN = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/;

/**
 * 치지직 openDate("yyyy-MM-dd HH:mm:ss")를 절대 시각으로 해석한다.
 *
 * 문자열에 시간대가 없지만 값은 KST다. `new Date(raw)`로 그대로 읽으면 기기 로컬
 * 시간으로 해석돼 해외(비 KST) 기기에서 경과 시간이 시차만큼 틀어진다.
 * 다른 형식(시간대 포함 ISO 등)은 `Date.parse`에 맡기고, 해석 불가면 null.
 */
export function parseChzzkOpenDate(raw: string): Date | null {
  const m = KST_PATTERN.exec(raw.trim());
  if (!m) {
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? null : new Date(ms);
  }
  const [year, month, day, hour, minute, second] = m.slice(1).map(Number);
  // KST = UTC+9 (서머타임 없음). 시가 음수가 돼도 Date.UTC가 날짜를 넘겨 정규화한다.
  return new Date(Date.UTC(year, month - 1, day, hour - 9, minute, second));
}
