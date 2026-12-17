import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import Stack from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { RootError, StackScreenError } from '@/components/error-screens';
import { queryClient, useAppFocusForQueries, useNetworkForQueries } from '@/query/live';
import { persistOptions } from '@/query/persist';
import { useSettings } from '@/store/settings';
import { useAppColors } from '@/theme/use-app-colors';

import { setNavigationBarButtons } from '../../modules/system-bars';

// 저장된 설정(그룹·테마)을 읽을 때까지 스플래시를 유지한다.
SplashScreen.preventAutoHideAsync();

/** 레이아웃 자체에서 난 오류. Expo Router가 이 이름의 export를 찾아 쓴다. */
export { RootError as ErrorBoundary };

/** 화면에서 난 오류. 탭 화면은 `(tabs)/_layout`이 따로 정한다. */
export const unstable_settings = { screenErrorBoundary: StackScreenError };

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
