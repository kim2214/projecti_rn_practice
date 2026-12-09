/**
 * 짧은 날짜 라벨. 올해면 "9/11", 다른 해면 "25.9.11" — 작년 기록이 올해처럼
 * 읽히지 않게 연도를 붙인다. 기기 로컬 날짜 기준.
 */
export function shortDateLabel(dateMs: number, nowMs: number = Date.now()): string {
  const date = new Date(dateMs);
  if (date.getFullYear() === new Date(nowMs).getFullYear()) {
    return `${date.getMonth() + 1}/${date.getDate()}`;
  }
  const yy = String(date.getFullYear() % 100).padStart(2, '0');
  return `${yy}.${date.getMonth() + 1}.${date.getDate()}`;
}
