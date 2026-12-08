import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GROUP_IDS, GROUPS, type GroupId } from '@/model/group';
import { useSettings } from '@/store/settings';
import { AppColors, groupColor, onGroupColor } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';

const LOGOS: Record<GroupId, number> = {
  honeyz: require('@/assets/images/groups/honeyz_logo.png'),
  acaxia: require('@/assets/images/groups/acaxia_logo.png'),
};

export default function GroupSelectScreen() {
  const colors = useAppColors();
  const selectGroup = useSettings((s) => s.selectGroup);

  const enter = (group: GroupId) => {
    selectGroup(group);
    router.replace('/home');
  };

  return (
    <LinearGradient
      // 양 끝에 두 그룹 색을 옅게(#1E = 약 12%) 깐다.
      colors={[`${AppColors.honeyz}1E`, colors.bg, `${AppColors.acaxia}1E`]}
      locations={[0, 0.5, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.fill, { backgroundColor: colors.bg }]}>
      <SafeAreaView style={styles.content}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textMain }]}>
          그룹 선택
        </Text>
        <View style={styles.cards}>
          {GROUP_IDS.map((id) => (
            <GroupCard key={id} group={id} onPress={() => enter(id)} />
          ))}
        </View>
        <Text style={[styles.footer, { color: colors.textFaint }]}>
          그룹을 선택하면 방송·스케줄·영상을 볼 수 있어요.
        </Text>
      </SafeAreaView>
    </LinearGradient>
  );
}

function GroupCard({ group, onPress }: { group: GroupId; onPress: () => void }) {
  const { label, labelEn } = GROUPS[group];
  const color = groupColor(group);
  // 브랜드색 위 흰 글자는 대비가 낮아(라일락 1.5:1) 그룹별 진한 글자색을 쓴다.
  const foreground = onGroupColor(group);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} 들어가기`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { boxShadow: `0 10 20 0 ${color}50`, opacity: pressed ? 0.85 : 1 },
      ]}>
      <LinearGradient
        colors={[`${color}C8`, color]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cardInner}>
        <MaterialIcons name="music-note" size={180} color="#FFFFFF" style={styles.cardPattern} />
        <View style={styles.logoBox}>
          <Image source={LOGOS[group]} contentFit="contain" style={styles.fill} />
        </View>
        <View style={styles.cardText}>
          <Text style={[styles.cardLabelEn, { color: foreground }]}>{labelEn}</Text>
          <Text style={[styles.cardLabel, { color: foreground }]}>{label}</Text>
          <View style={styles.enterChip}>
            <MaterialIcons name="arrow-forward" size={16} color={foreground} />
            <Text style={[styles.enterText, { color: foreground }]}>들어가기</Text>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24, paddingVertical: 20 },
  title: {
    marginTop: 56,
    marginBottom: 50,
    fontSize: 28,
    fontWeight: 'bold',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  cards: { flex: 1, gap: 20 },
  footer: { marginTop: 30, marginBottom: 20, fontSize: 13, fontWeight: '500', textAlign: 'center' },
  card: { flex: 1, borderRadius: 24 },
  cardInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    padding: 24,
    borderRadius: 24,
    overflow: 'hidden',
  },
  cardPattern: { position: 'absolute', right: -30, bottom: -30, opacity: 0.15 },
  logoBox: {
    width: 100,
    height: 100,
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    boxShadow: '0 5 15 0 rgba(0, 0, 0, 0.12)',
  },
  cardText: { flex: 1, alignItems: 'flex-start' },
  cardLabelEn: { fontSize: 12, fontWeight: '600', letterSpacing: 2 },
  cardLabel: { marginTop: 4, fontSize: 28, fontWeight: 'bold', letterSpacing: -0.5 },
  enterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFFFFF64',
    backgroundColor: '#FFFFFF32',
  },
  enterText: { fontSize: 12, fontWeight: '600' },
});
