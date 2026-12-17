import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { GROUP_IDS, GROUPS, type GroupId } from '@/model/group';
import { useSettings } from '@/store/settings';
import { AppColors, groupColor, onGroupColor } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';

const LOGOS: Record<GroupId, number> = {
  honeyz: require('@/assets/images/groups/honeyz_logo.png'),
  acaxia: require('@/assets/images/groups/acaxia_logo.png'),
  lymslt: require('@/assets/images/groups/lymslt_logo.png'),
};

/** 카드 3장과 넉넉한 여백이 한 화면에 들어가는 높이. 이보다 낮으면 여백을 줄인다. */
const ROOMY_HEIGHT = 740;

export default function GroupSelectScreen() {
  const colors = useAppColors();
  const selectGroup = useSettings((s) => s.selectGroup);
  const insets = useSafeAreaInsets();
  const compact = useWindowDimensions().height - insets.top - insets.bottom < ROOMY_HEIGHT;

  const enter = (group: GroupId) => {
    selectGroup(group);
    router.replace('/home');
  };

  return (
    <LinearGradient
      // 배경 양 끝에 그룹 색을 옅게(#1E = 약 12%) 깐다.
      colors={[
        `${AppColors.honeyz}1E`,
        colors.bg,
        `${AppColors.acaxia}1E`,
        `${AppColors.lymslt}1E`,
      ]}
      locations={[0, 0.4, 0.7, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.fill, { backgroundColor: colors.bg }]}>
      <SafeAreaView style={styles.fill}>
        {/* 카드는 남는 높이를 나눠 갖고, 모자라면(작은 화면·큰 글꼴) 내용 크기로 두고 스크롤한다. */}
        <ScrollView contentContainerStyle={styles.content}>
          <Text
            accessibilityRole="header"
            style={[styles.title, compact && styles.titleCompact, { color: colors.textMain }]}>
            그룹 선택
          </Text>
          <View style={[styles.cards, compact && styles.cardsCompact]}>
            {GROUP_IDS.map((id) => (
              <GroupCard key={id} group={id} onPress={() => enter(id)} />
            ))}
          </View>
          <Text style={[styles.footer, compact && styles.footerCompact, { color: colors.textFaint }]}>
            그룹을 선택하면 방송·스케줄·영상을 볼 수 있어요.
          </Text>
        </ScrollView>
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
          {/* 좁은 화면에서 이름이 글자 중간에 끊기지 않게 한 줄에 맞춰 줄인다. */}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.cardLabel, { color: foreground }]}>
            {label}
          </Text>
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
  content: { flexGrow: 1, paddingHorizontal: 24, paddingVertical: 20 },
  title: {
    marginTop: 56,
    marginBottom: 50,
    fontSize: 28,
    fontWeight: 'bold',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  titleCompact: { marginTop: 8, marginBottom: 20 },
  cards: { flexGrow: 1, gap: 20 },
  cardsCompact: { gap: 12 },
  footer: { marginTop: 30, marginBottom: 20, fontSize: 13, fontWeight: '500', textAlign: 'center' },
  footerCompact: { marginTop: 16, marginBottom: 4 },
  card: { flexGrow: 1, borderRadius: 24 },
  cardInner: {
    flexGrow: 1,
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
