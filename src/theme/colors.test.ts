import { GROUP_IDS } from '@/model/group';

import { darkPalette, groupColor, groupInk, lightPalette, onGroupColor } from './colors';

/** WCAG 대비 (1~21). */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

describe.each(GROUP_IDS)('%s 그룹 색', (group) => {
  it('브랜드색 면 위의 글자가 읽힌다', () => {
    expect(contrast(onGroupColor(group), groupColor(group))).toBeGreaterThanOrEqual(4.5);
  });

  it('페이지 배경 위의 그룹색 글자가 읽힌다', () => {
    expect(contrast(groupInk(group, false), lightPalette.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(groupInk(group, true), darkPalette.bg)).toBeGreaterThanOrEqual(4.5);
  });
});
