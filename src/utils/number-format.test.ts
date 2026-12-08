import { formatCount } from './number-format';

describe('formatCount', () => {
  it('천 미만은 그대로', () => {
    expect(formatCount(0)).toBe('0');
    expect(formatCount(1)).toBe('1');
    expect(formatCount(999)).toBe('999');
  });

  it('천 단위마다 쉼표 — 경계값 포함', () => {
    expect(formatCount(1000)).toBe('1,000');
    expect(formatCount(1384)).toBe('1,384');
    expect(formatCount(10000)).toBe('10,000');
    expect(formatCount(1000000)).toBe('1,000,000');
  });
});
