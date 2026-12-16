import { useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { HOME_PADDING, HomeSection } from '@/components/home/home-section';
import { LiveMemberCard } from '@/components/live-member-card';
import { StatusMessage } from '@/components/status-message';
import { favoriteId, favoritesFirst } from '@/model/favorites';
import type { GroupId } from '@/model/group';
import { liveMembersAcrossGroups, type LiveMemberEntry } from '@/model/live-poll';
import { useLiveSnapshot } from '@/query/live';
import { useFavorites } from '@/store/favorites';
import { AppColors } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';
import { openChzzkLive } from '@/utils/external-link';

const entryId = (e: LiveMemberEntry) => favoriteId(e.member.group, e.member.key);

/** 홈 "지금 방송 중" — 이 그룹의 방송 중 멤버를 최애 먼저 가로로 늘어놓는다. */
export function HomeLiveSection({ group }: { group: GroupId }) {
  const colors = useAppColors();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { data, dataUpdatedAt } = useLiveSnapshot();
  const favoriteIds = useFavorites((s) => s.ids);

  const entries = data
    ? favoritesFirst(
        liveMembersAcrossGroups(data.statuses).filter((e) => e.member.group === group),
        favoriteIds,
        entryId,
      )
    : [];
  // 그룹 전원의 상태를 받지 못했으면 "없음"이 사실이 아닐 수 있다.
  const unavailable = data?.unavailableGroups.includes(group) ?? false;
  // 여럿이면 다음 카드가 살짝 보이게 해 옆으로 넘길 수 있음을 알린다.
  const cardWidth = entries.length === 1 ? width - HOME_PADDING * 2 : Math.min(300, width - 72);

  return (
    <HomeSection
      icon="podcasts"
      iconColor={AppColors.live}
      title="지금 방송 중"
      more={{ label: '전체보기', onPress: () => router.push('/live') }}>
      {entries.length > 0 ? (
        <>
          {unavailable ? (
            <Text style={[styles.notice, { color: colors.textFaint }]}>
              연결이 불안정해 최신 상태가 아닐 수 있어요
            </Text>
          ) : null}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.row}>
            {entries.map((entry) => (
              <LiveMemberCard
                key={entry.member.key}
                entry={entry}
                isFavorite={favoriteIds.includes(entryId(entry))}
                nowMs={dataUpdatedAt}
                onPress={() => openChzzkLive(entry.member.chzzkBroadcastId)}
                style={{ width: cardWidth, marginBottom: 0 }}
              />
            ))}
          </ScrollView>
        </>
      ) : (
        <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.divider }]}>
          {data == null ? (
            <ActivityIndicator color={AppColors.live} />
          ) : (
            <StatusMessage
              icon={unavailable ? 'wifi-off' : 'nightlight-round'}
              iconColor={colors.textFaint}
              title={unavailable ? '방송 상태를 확인하지 못했어요' : '지금은 방송 중인 멤버가 없어요'}
              subtitle={unavailable ? '연결을 확인한 뒤 당겨서 새로고침해 주세요' : undefined}
            />
          )}
        </View>
      )}
    </HomeSection>
  );
}

const styles = StyleSheet.create({
  notice: { paddingHorizontal: HOME_PADDING + 4, paddingBottom: 8, fontSize: 12 },
  row: { gap: 12, paddingHorizontal: HOME_PADDING },
  empty: {
    minHeight: 120,
    justifyContent: 'center',
    marginHorizontal: HOME_PADDING,
    borderRadius: 20,
    borderWidth: 1,
  },
});
