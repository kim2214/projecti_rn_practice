// 치지직 openDate(KST, 시간대 없음) 해석 — 기기 타임존과 무관한 절대 시각이어야 한다.
import { parseChzzkOpenDate } from './chzzk-date';

describe('parseChzzkOpenDate', () => {
  it('"yyyy-MM-dd HH:mm:ss"는 KST(UTC+9)로 해석한다', () => {
    expect(parseChzzkOpenDate('2026-08-23 20:00:00')?.getTime()).toBe(Date.UTC(2026, 7, 23, 11));
  });

  it('KST 자정 직후는 UTC 기준 전날로 넘어간다', () => {
    expect(parseChzzkOpenDate('2026-01-01 03:30:15')?.getTime()).toBe(
      Date.UTC(2025, 11, 31, 18, 30, 15),
    );
  });

  it('시간대가 붙은 ISO 문자열은 그 시간대를 따른다', () => {
    expect(parseChzzkOpenDate('2026-08-23T11:00:00Z')?.getTime()).toBe(Date.UTC(2026, 7, 23, 11));
  });

  it('해석할 수 없으면 null', () => {
    expect(parseChzzkOpenDate('not-a-date')).toBeNull();
    expect(parseChzzkOpenDate('')).toBeNull();
  });
});
