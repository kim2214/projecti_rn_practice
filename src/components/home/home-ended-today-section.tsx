import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HOME_PADDING, HomeSection } from '@/components/home/home-section';
import type { GroupId } from '@/model/group';
import { endedTodaySessions } from '@/model/live-poll';
import { durationLabel, endedAgoLabel } from '@/model/live-session';
import { PROFILE_IMAGES } from '@/model/member-images';
import { useLiveSnapshot } from '@/query/live';
import { groupInk } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';
import { openChzzkReplay } from '@/utils/external-link';

/**
 * 홈 "오늘 방송했어요" — 놓친 방송을 알려 주고, 누르면 치지직 다시보기로 간다.
 * 라이브 현황에 함께 실려 오는 기록이라 따로 조회하지 않는다. 없으면 섹션째 숨긴다.
 */
export function HomeEndedTodaySection({ group }: { group: GroupId }) {
  const colors = useAppColors();
  const { data, dataUpdatedAt } = useLiveSnapshot();
  const entries = data ? endedTodaySessions(group, data, dataUpdatedAt) : [];
  if (entries.length === 0) return null;

  return (
    <HomeSection
      icon="history"
      iconColor={groupInk(group, colors.isDark)}
      title="오늘 방송했어요">
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.divider }]}>
        {entries.map(({ member, session }, i) => (
          <Pressable
            key={member.key}
            accessibilityRole="link"
            accessibilityLabel={`${member.name} 다시보기`}
            onPress={() => openChzzkReplay(member.chzzkBroadcastId)}
            style={({ pressed }) => [
              styles.row,
              { borderTopColor: colors.divider, opacity: pressed ? 0.6 : 1 },
              i === 0 && styles.firstRow,
            ]}>
            <Image source={PROFILE_IMAGES[member.key]} contentFit="cover" style={styles.avatar} />
            <View style={styles.text}>
              <Text style={[styles.name, { color: colors.textMain }]}>{member.name}</Text>
              {session.liveTitle ? (
                <Text numberOfLines={1} style={[styles.title, { color: colors.textSub }]}>
                  {session.liveTitle}
                </Text>
              ) : null}
              <Text style={[styles.meta, { color: colors.textFaint }]}>
                {[durationLabel(session), endedAgoLabel(session, dataUpdatedAt)]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            <MaterialIcons name="play-circle-outline" size={22} color={colors.textFaint} />
          </Pressable>
        ))}
      </View>
    </HomeSection>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: HOME_PADDING, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  firstRow: { borderTopWidth: 0 },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  text: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: 'bold' },
  title: { fontSize: 12 },
  meta: { fontSize: 11 },
});
