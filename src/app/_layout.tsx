import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import Stack from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { queryClient, useAppFocusForQueries, useNetworkForQueries } from '@/query/live';
import { persistOptions } from '@/query/persist';
import { useSettings } from '@/store/settings';
import { useAppColors } from '@/theme/use-app-colors';

import { setNavigationBarButtons } from '../../modules/system-bars';

// 저장된 설정(그룹·테마)을 읽을 때까지 스플래시를 유지한다.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hydrated = useSettings((s) => s.hydrated);
  const colors = useAppColors();
  useAppFocusForQueries();
  useNetworkForQueries();

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync();
  }, [hydrated]);

  // 앱 테마가 기기 테마와 다를 수 있어 상태 바처럼 직접 맞춘다.
  useEffect(() => {
    setNavigationBarButtons(colors.isDark ? 'light' : 'dark');
  }, [colors.isDark]);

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
    // 제스처(스케줄 이미지 확대)가 동작하려면 앱 전체를 이 뷰로 감싸야 한다.
    <GestureHandlerRootView style={styles.fill}>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <ThemeProvider value={theme}>
          <StatusBar style={colors.isDark ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false }} />
        </ThemeProvider>
      </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
