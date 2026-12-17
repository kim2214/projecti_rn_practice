import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Redirect, router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { TabScreenError } from '@/components/error-screens';
import { GROUPS } from '@/model/group';
import { useSettings } from '@/store/settings';
import { groupInk } from '@/theme/colors';
import type { ThemeMode } from '@/theme/theme-mode';
import { useAppColors } from '@/theme/use-app-colors';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'home', label: '홈', icon: 'home' },
  { name: 'schedule', label: '스케줄', icon: 'calendar-month' },
  { name: 'members', label: '멤버', icon: 'people-alt' },
  { name: 'youtube', label: 'YouTube', icon: 'play-circle' },
];

const THEME_ICON: Record<ThemeMode, { icon: IconName; label: string }> = {
  system: { icon: 'brightness-auto', label: '테마: 시스템 설정' },
  light: { icon: 'light-mode', label: '테마: 라이트' },
  dark: { icon: 'dark-mode', label: '테마: 다크' },
};

/** 한 탭에서 오류가 나도 상단·하단 바를 남긴다. */
export const unstable_settings = { screenErrorBoundary: TabScreenError };

export default function TabsLayout() {
  const colors = useAppColors();
  const selectedGroup = useSettings((s) => s.selectedGroup);
  const themeMode = useSettings((s) => s.themeMode);
  const cycleThemeMode = useSettings((s) => s.cycleThemeMode);

  // 그룹 없이 들어온 경우(딥링크 등)에는 먼저 그룹을 고르게 한다.
  if (!selectedGroup) return <Redirect href="/group-select" />;

  const theme = THEME_ICON[themeMode];

  return (
    <Tabs
      screenOptions={{
        headerTitle: GROUPS[selectedGroup].label,
        headerTitleAlign: 'center',
        tabBarActiveTintColor: groupInk(selectedGroup, colors.isDark),
        tabBarInactiveTintColor: colors.textFaint,
        headerLeft: () => (
          <HeaderButton
            icon="swap-horiz"
            label="그룹 바꾸기"
            color={colors.textMain}
            onPress={() => router.replace('/group-select')}
          />
        ),
        headerRight: () => (
          <HeaderButton
            icon={theme.icon}
            label={theme.label}
            color={colors.textMain}
            onPress={cycleThemeMode}
          />
        ),
      }}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name={tab.icon} color={color as string} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

function HeaderButton(props: { icon: IconName; label: string; color: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      hitSlop={8}
      style={styles.headerButton}>
      <View>
        <MaterialIcons name={props.icon} size={24} color={props.color} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerButton: { paddingHorizontal: 16, paddingVertical: 8 },
});
