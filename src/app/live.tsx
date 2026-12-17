import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LiveMemberCard } from '@/components/live-member-card';
import { StatusMessage } from '@/components/status-message';
import { favoriteId, favoritesFirst } from '@/model/favorites';
import { liveMembersAcrossGroups, type LiveMemberEntry } from '@/model/live-poll';
import { useLiveSnapshot } from '@/query/live';
import { useFavorites } from '@/store/favorites';
import { AppColors } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';
import { openChzzkLive } from '@/utils/external-link';

/**
 * 통합 LIVE 현황 화면 (Flutter 앱의 `lib/widget/live_page.dart`).
 * 그룹 전환 없이 지금 방송 중인 모든 멤버를 한 화면에 보여준다.
 */
export default function LiveScreen() {
  const colors = useAppColors();
  const router = useRouter();
  // dataUpdatedAt은 내용이 같아도 갱신할 때마다 바뀐다 — 카드의 경과 시간 기준으로 쓴다.
  const { data, dataUpdatedAt, refetch } = useLiveSnapshot();
  // 2분마다 도는 자동 갱신 때는 당김 표시가 뜨지 않게, 직접 당겼을 때만 켠다.
  const [pulling, setPulling] = useState(false);

  const favoriteIds = useFavorites((s) => s.ids);
  const entryId = (e: LiveMemberEntry) => favoriteId(e.member.group, e.member.key);

  // 시청자순으로 정렬된 목록에서 최애만 맨 위로 올린다.
  const liveMembers = data
    ? favoritesFirst(liveMembersAcrossGroups(data.statuses), favoriteIds, entryId)
    : [];
  const unavailable = (data?.unavailableGroups.length ?? 0) > 0;

  const onRefresh = async () => {
    setPulling(true);
    try {
      await refetch();
    } finally {
      setPulling(false);
    }
  };

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  return (
    <LinearGradient
      colors={[`${AppColors.live}14`, colors.bg, `${AppColors.acaxia}14`, `${AppColors.lymslt}14`]}
      locations={[0, 0.4, 0.7, 1]}
      style={[styles.fill, { backgroundColor: colors.bg }]}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.appBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="뒤로"
            onPress={goBack}
            hitSlop={8}
            style={[styles.backButton, { backgroundColor: `${AppColors.live}1E` }]}>
            <MaterialIcons name="arrow-back" size={22} color={AppColors.live} />
          </Pressable>
          <View style={styles.fill}>
            <Text accessibilityRole="header" style={[styles.title, { color: colors.textMain }]}>
              통합 LIVE
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSub }]}>
              지금 방송 중인 모든 멤버
            </Text>
          </View>
          <View style={[styles.liveBadge, { backgroundColor: `${AppColors.live}1E` }]}>
            <MaterialIcons name="podcasts" size={14} color={AppColors.live} />
            <Text style={styles.liveBadgeText}>LIVE</Text>
          </View>
        </View>

        {data == null ? (
          // 첫 폴링이 끝나기 전
          <View style={styles.center}>
            <ActivityIndicator size="large" color={AppColors.live} />
          </View>
        ) : (
          <FlatList
            data={liveMembers}
            keyExtractor={(entry) => entry.member.key}
            extraData={[dataUpdatedAt, favoriteIds]}
            renderItem={({ item }) => (
              <LiveMemberCard
                entry={item}
                isFavorite={favoriteIds.includes(entryId(item))}
                nowMs={dataUpdatedAt}
                onPress={() => openChzzkLive(item.member.chzzkBroadcastId)}
              />
            )}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={pulling}
                onRefresh={onRefresh}
                colors={[AppColors.live]}
                tintColor={AppColors.live}
              />
            }
            ListHeaderComponent={<Summary count={liveMembers.length} unavailable={unavailable} />}
            ListEmptyComponent={
              // 한 그룹이라도 상태를 못 받았으면 "없음"이 사실이 아닐 수 있다.
              <View style={styles.center}>
                <StatusMessage
                  icon={unavailable ? 'wifi-off' : 'nightlight-round'}
                  iconColor={`${AppColors.honeyz}78`}
                  title={
                    unavailable ? '방송 상태를 확인하지 못했어요' : '지금은 방송 중인 멤버가 없어요'
                  }
                  subtitle={
                    unavailable
                      ? '연결을 확인한 뒤 당겨서 새로고침해 주세요'
                      : '방송이 시작되면 여기에 표시됩니다'
                  }
                />
              </View>
            }
          />
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

/** `unavailable`: 상태를 받지 못한 그룹이 있어 인원이 정확하지 않을 수 있다. */
function Summary({ count, unavailable }: { count: number; unavailable: boolean }) {
  const colors = useAppColors();
  const none = unavailable ? '방송 상태 확인 불가' : '방송 중인 멤버 없음';
  return (
    <View style={styles.summary}>
      <View style={styles.summaryCount}>
        <MaterialIcons
          name={count > 0 ? 'fiber-manual-record' : 'nightlight-round'}
          size={16}
          color={count > 0 ? AppColors.live : colors.textFaint}
        />
        <Text numberOfLines={1} style={[styles.summaryText, { color: colors.textMain }]}>
          {count > 0 ? `지금 ${count}명 방송 중` : none}
        </Text>
      </View>
      <Text style={[styles.summaryHint, { color: colors.textFaint }]}>당겨서 새로고침</Text>
      {unavailable && count > 0 ? (
        <Text style={[styles.notice, { color: colors.textFaint }]}>
          연결이 불안정해 최신 상태가 아닐 수 있어요
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 18, fontWeight: 'bold' },
  subtitle: { fontSize: 12, fontWeight: '500' },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  liveBadgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: AppColors.live },
  // flexGrow: 목록이 비었을 때 안내가 남은 높이의 가운데에 오게 한다.
  listContent: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 40 },
  summary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 8,
    rowGap: 4,
    paddingHorizontal: 4,
    paddingTop: 8,
    paddingBottom: 12,
  },
  summaryCount: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  summaryText: { flexShrink: 1, fontSize: 15, fontWeight: 'bold' },
  notice: { width: '100%', fontSize: 12 },
  summaryHint: { fontSize: 11, fontWeight: '500' },
});
