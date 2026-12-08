export type ThemeMode = 'system' | 'light' | 'dark';

/** system → light → dark → system 순환. */
export function nextThemeMode(mode: ThemeMode): ThemeMode {
  if (mode === 'system') return 'light';
  if (mode === 'light') return 'dark';
  return 'system';
}

/** 저장된 문자열을 테마 모드로 바꾼다. 모르는 값이면 system. */
export function themeModeFromString(value: unknown): ThemeMode {
  return value === 'light' || value === 'dark' ? value : 'system';
}
