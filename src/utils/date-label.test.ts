import { shortDateLabel } from './date-label';

describe('shortDateLabel', () => {
  const now = new Date(2026, 9, 29).getTime();

  it('올해면 "월/일"', () => {
    expect(shortDateLabel(new Date(2026, 8, 11).getTime(), now)).toBe('9/11');
  });

  it('다른 해면 두 자리 연도를 붙인다', () => {
    expect(shortDateLabel(new Date(2025, 8, 11).getTime(), now)).toBe('25.9.11');
    expect(shortDateLabel(new Date(2009, 0, 2).getTime(), now)).toBe('09.1.2');
  });
});
