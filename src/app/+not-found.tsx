import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StatusMessage } from '@/components/status-message';
import { useSettings } from '@/store/settings';
import { groupInk } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';

/** 없는 주소로 들어온 경우 (잘못된 딥링크 등). */
export default function NotFoundScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const group = useSettings((s) => s.selectedGroup) ?? 'honeyz';
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]}>
      <View style={styles.center}>
        <StatusMessage
          icon="link-off"
          iconColor={colors.textFaint}
          title="없는 화면이에요"
          subtitle="주소가 바뀌었거나 잘못된 링크일 수 있어요"
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/')}
          style={({ pressed }) => [styles.button, { opacity: pressed ? 0.6 : 1 }]}>
          <Text style={[styles.buttonText, { color: groupInk(group, colors.isDark) }]}>
            홈으로 가기
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  button: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16 },
  buttonText: { fontSize: 14, fontWeight: '600' },
});
