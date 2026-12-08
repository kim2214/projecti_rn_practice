import { nextThemeMode, themeModeFromString } from './theme-mode';

it('system → light → dark → system 순으로 돈다', () => {
  expect(nextThemeMode('system')).toBe('light');
  expect(nextThemeMode('light')).toBe('dark');
  expect(nextThemeMode('dark')).toBe('system');
});

it('모르는 저장값은 system으로 본다', () => {
  expect(themeModeFromString('dark')).toBe('dark');
  expect(themeModeFromString('light')).toBe('light');
  expect(themeModeFromString('blue')).toBe('system');
  expect(themeModeFromString(undefined)).toBe('system');
});
