import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { MemberCard } from '@/components/member-card';
import { MEMBERS } from '@/model/member';
import { daysUntilBirthday } from '@/model/streamer';
import { useStreamers } from '@/query/firestore';
import { useLiveSnapshot } from '@/query/live';
import { useSettings } from '@/store/settings';
import { groupInk } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';
import { useToday } from '@/utils/use-now';

/**
 * 멤버 탭 (Flutter 앱의 `lib/widget/group_page.dart`).
 * 이름·사진·순서는 카탈로그가 정하고, Firestore 프로필(생일)과 라이브 현황을 key로 붙인다.
 */
export default function MembersScreen() {
  const colors = useAppColors();
  const router = useRouter();
  // 탭 레이아웃이 그룹 없이는 들어오지 못하게 막으므로 여기서는 항상 있다.
  const group = useSettings((s) => s.selectedGroup) ?? 'honeyz';
  const streamers = useStreamers(group);
  const live = useLiveSnapshot();
  const today = useToday();
  const [pulling, setPulling] = useState(false);

  const members = MEMBERS[group];
  // 두 칸 격자의 카드 폭. 폭을 직접 주지 않고 flex로 나누면 홀수 번째 마지막 카드가
  // 한 줄을 다 차지한다.
  const { width } = useWindowDimensions();
  const cardWidth = (width - PADDING * 2 - GAP) / 2;
  const ink = groupInk(group, colors.isDark);

  const onRefresh = async () => {
    setPulling(true);
    try {
      await Promise.all([streamers.refetch(), live.refetch()]);
    } finally {
      setPulling(false);
    }
  };

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.content}
      data={members}
      keyExtractor={(m) => m.key}
      numColumns={2}
      columnWrapperStyle={styles.row}
      extraData={[streamers.dataUpdatedAt, live.dataUpdatedAt, today]}
      refreshControl={
        <RefreshControl
          refreshing={pulling}
          onRefresh={onRefresh}
          colors={[ink]}
          tintColor={ink}
          progressBackgroundColor={colors.surface}
        />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={[styles.count, { color: colors.textMain }]}>멤버 {members.length}명</Text>
          {streamers.isPending ? (
            <ActivityIndicator size="small" color={ink} />
          ) : (
            <Text style={[styles.hint, { color: colors.textFaint }]}>
              {/* 프로필을 못 읽어도 카드는 카탈로그로 그려지므로 안내만 한다. */}
              {streamers.data ? '탭하여 상세 정보' : '프로필을 불러오지 못했어요'}
            </Text>
          )}
        </View>
      }
      renderItem={({ item }) => {
        const streamer = streamers.data?.byKey[item.key];
        return (
          <MemberCard
            width={cardWidth}
            member={item}
            status={live.data?.statuses[group][item.key]}
            birthdayDays={streamer ? daysUntilBirthday(streamer, new Date(today)) : null}
            onPress={() => router.push({ pathname: '/member', params: { group, key: item.key } })}
          />
        );
      }}
    />
  );
}

const PADDING = 16;
const GAP = 12;

const styles = StyleSheet.create({
  content: { padding: PADDING, gap: GAP },
  row: { gap: GAP },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  count: { fontSize: 15, fontWeight: 'bold' },
  hint: { fontSize: 11, fontWeight: '500' },
});
