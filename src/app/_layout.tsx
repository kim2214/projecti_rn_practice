import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import Stack from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { queryClient, useAppFocusForQueries } from '@/query/live';
import { useSettings } from '@/store/settings';
import { useAppColors } from '@/theme/use-app-colors';

// 저장된 설정(그룹·테마)을 읽을 때까지 스플래시를 유지한다.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hydrated = useSettings((s) => s.hydrated);
  const colors = useAppColors();
  useAppFocusForQueries();

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync();
  }, [hydrated]);

  if (!hydrated) return null;

  const base = colors.isDark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.bg,
      card: colors.surface,
      text: colors.textMain,
      border: colors.divider,
    },
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={theme}>
        <StatusBar style={colors.isDark ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false }} />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
