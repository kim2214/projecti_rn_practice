import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { HOME_PADDING, HomeSection } from '@/components/home/home-section';
import { upcomingBirthdays } from '@/model/birthday';
import type { GroupId } from '@/model/group';
import { PROFILE_IMAGES } from '@/model/member-images';
import { useStreamers } from '@/query/firestore';
import { AppColors, groupInk } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';
import { useToday } from '@/utils/use-now';

/**
 * 홈 "다가오는 생일" — 가까운 순으로 그룹 전원을 가로로 늘어놓는다 (원본은 3명만
 * 보이고 나머지는 시트로 연다). 프로필을 못 읽었으면 섹션째 숨긴다.
 */
export function HomeBirthdaySection({ group }: { group: GroupId }) {
  const colors = useAppColors();
  const router = useRouter();
  const { data } = useStreamers(group);
  const today = useToday();
  const ink = groupInk(group, colors.isDark);
  const entries = data ? upcomingBirthdays(group, data.byKey, new Date(today)) : [];
  if (entries.length === 0) return null;

  return (
    <HomeSection icon="cake" iconColor={AppColors.birthday} title="다가오는 생일">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {entries.map(({ member, label, daysUntil }) => {
          const isToday = daysUntil === 0;
          return (
            <Pressable
              key={member.key}
              accessibilityRole="button"
              accessibilityLabel={`${member.name} 생일 ${label}, ${isToday ? '오늘' : `${daysUntil}일 남음`}`}
              onPress={() => router.push({ pathname: '/member', params: { group, key: member.key } })}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: isToday ? AppColors.birthday : colors.divider,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}>
              <Image source={PROFILE_IMAGES[member.key]} contentFit="cover" style={styles.avatar} />
              <View style={styles.text}>
                <Text style={[styles.name, { color: colors.textMain }]}>{member.name}</Text>
                <Text style={[styles.date, { color: colors.textSub }]}>{label}</Text>
              </View>
              <View style={[styles.chip, { backgroundColor: isToday ? AppColors.birthday : `${ink}1E` }]}>
                <Text style={[styles.chipText, { color: isToday ? AppColors.onBirthday : ink }]}>
                  {isToday ? '오늘 🎂' : `D-${daysUntil}`}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </HomeSection>
  );
}

const styles = StyleSheet.create({
  row: { gap: 10, paddingHorizontal: HOME_PADDING },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  avatar: { width: 46, height: 46, borderRadius: 23 },
  text: { gap: 2 },
  name: { fontSize: 15, fontWeight: 'bold' },
  date: { fontSize: 12, fontWeight: '500' },
  chip: { marginLeft: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  chipText: { fontSize: 12, fontWeight: '800' },
});
