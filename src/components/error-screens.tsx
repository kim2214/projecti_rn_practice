import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ErrorBoundaryProps } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/screen-header';
import { StatusMessage } from '@/components/status-message';
import { useSettings } from '@/store/settings';
import { groupInk } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';

/**
 * 화면을 그리다 예상하지 못한 오류가 났을 때의 안내. 어디서 났는지에 따라 남길 수 있는
 * 부분이 달라 셋으로 나눈다. 조회 실패는 각 화면이 따로 안내하므로 여기로 오지 않는다.
 */

/** 탭 화면의 오류. 상단·하단 바는 남아 있어 다른 탭으로 옮겨 갈 수 있다. */
export function TabScreenError({ error, retry }: ErrorBoundaryProps) {
  return <ErrorMessage error={error} retry={retry} />;
}

/** 탭 밖 화면(프로필·통합 LIVE 등)의 오류. 돌아갈 수 있게 뒤로 버튼을 둔다. */
export function StackScreenError({ error, retry }: ErrorBoundaryProps) {
  const colors = useAppColors();
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]}>
      <ScreenHeader title="오류" accent={useAccent()} />
      <ErrorMessage error={error} retry={retry} />
    </SafeAreaView>
  );
}

/** 앱의 틀(레이아웃)에서 난 오류. 이동할 화면이 없으므로 다시 시도만 할 수 있다. */
export function RootError({ error, retry }: ErrorBoundaryProps) {
  const colors = useAppColors();
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]}>
      <ErrorMessage error={error} retry={retry} />
    </SafeAreaView>
  );
}

function ErrorMessage({ error, retry }: ErrorBoundaryProps) {
  const colors = useAppColors();
  const accent = useAccent();
  return (
    <View style={[styles.center, { backgroundColor: colors.bg }]}>
      <StatusMessage
        icon="error-outline"
        iconColor={colors.textFaint}
        title="화면을 표시하지 못했어요"
        subtitle={'다시 시도해도 같으면\n앱을 완전히 닫았다가 열어 주세요'}
      />
      {/* 원인은 개발할 때만 보여 준다. 배포한 앱에서는 logcat에 남는다. */}
      {__DEV__ ? (
        <Text numberOfLines={6} style={[styles.detail, { color: colors.textFaint }]}>
          {error.message}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        onPress={retry}
        style={({ pressed }) => [styles.retry, { opacity: pressed ? 0.6 : 1 }]}>
        <MaterialIcons name="refresh" size={18} color={accent} />
        <Text style={[styles.retryText, { color: accent }]}>다시 시도</Text>
      </Pressable>
    </View>
  );
}

function useAccent() {
  const { isDark } = useAppColors();
  return groupInk(useSettings((s) => s.selectedGroup) ?? 'honeyz', isDark);
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  detail: { marginTop: 8, fontSize: 12, textAlign: 'center' },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 16,
  },
  retryText: { fontSize: 14, fontWeight: '600' },
});
