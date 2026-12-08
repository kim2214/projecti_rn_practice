import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { liveMembersAcrossGroups } from '@/model/live-poll';
import { useLiveSnapshot } from '@/query/live';
import { AppColors } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';

/**
 * 홈 탭. 지금은 통합 LIVE로 들어가는 카드만 있다 —
 * 스케줄·생일 등 나머지 대시보드는 Firestore를 붙이는 3단계에서 채운다.
 */
export default function HomeScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const { data } = useLiveSnapshot();

  const count = data ? liveMembersAcrossGroups(data.statuses).length : 0;
  const unavailable = (data?.unavailableGroups.length ?? 0) > 0;
  const summary =
    data == null
      ? '방송 상태를 확인하는 중…'
      : count > 0
        ? `지금 ${count}명 방송 중`
        : unavailable
          ? '방송 상태를 확인하지 못했어요'
          : '지금은 방송 중인 멤버가 없어요';

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`통합 LIVE 열기, ${summary}`}
        onPress={() => router.push('/live')}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: `${AppColors.live}3C`,
            opacity: pressed ? 0.85 : 1,
          },
        ]}>
        <View style={[styles.iconBox, { backgroundColor: `${AppColors.live}1E` }]}>
          <MaterialIcons name="podcasts" size={24} color={AppColors.live} />
        </View>
        <View style={styles.cardText}>
          <Text style={[styles.cardTitle, { color: colors.textMain }]}>통합 LIVE</Text>
          <Text style={[styles.cardSummary, { color: colors.textSub }]}>{summary}</Text>
        </View>
        <MaterialIcons name="chevron-right" size={24} color={colors.textFaint} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 16, fontWeight: 'bold' },
  cardSummary: { fontSize: 13, fontWeight: '500' },
});
