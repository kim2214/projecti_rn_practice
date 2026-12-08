/** 천 단위 쉼표 표기 (예: 1384 → "1,384"). 시청자 수·팔로워 수 표시에 공통 사용. */
export function formatCount(count: number): string {
  return String(count).replace(/(\d)(?=(\d{3})+(?!\d))/g, '$1,');
}
