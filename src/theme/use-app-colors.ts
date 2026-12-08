import { useColorScheme } from 'react-native';

import { useSettings } from '@/store/settings';
import { darkPalette, lightPalette, type Palette } from '@/theme/colors';

/** 설정한 테마 모드(시스템·라이트·다크)에 맞는 색 묶음을 돌려준다. */
export function useAppColors(): Palette {
  const systemScheme = useColorScheme();
  const themeMode = useSettings((s) => s.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  return isDark ? darkPalette : lightPalette;
}
