import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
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

import { StatusMessage } from '@/components/status-message';
import type { Member } from '@/model/member';
import { MEMBERS } from '@/model/member';
import { PROFILE_IMAGES } from '@/model/member-images';
import { hasScheduleImage, scheduleStatusLabel, type Schedule } from '@/model/schedule';
import { useSchedules } from '@/query/firestore';
import { useReconnectCount } from '@/query/reconnect';
import { useSettings } from '@/store/settings';
import { groupInk } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';
import { useToday } from '@/utils/use-now';

/**
 * 스케줄 탭 (Flutter 앱의 `lib/widget/schedule_page.dart`).
 * 멤버별 주간 스케줄 이미지를 카탈로그 순서로 보여 주고, 누르면 확대 화면으로 간다.
 */
export default function ScheduleScreen() {
  const colors = useAppColors();
  const router = useRouter();
  const group = useSettings((s) => s.selectedGroup) ?? 'honeyz';
  const schedules = useSchedules(group);
  const [pulling, setPulling] = useState(false);
  // 새로고침하거나 다시 연결될 때마다 바뀌는 값. 실패한 이미지를 다시 시도할 때를 정한다.
  const attempt = `${schedules.dataUpdatedAt}/${useReconnectCount()}`;
  const ink = groupInk(group, colors.isDark);

  const onRefresh = async () => {
    setPulling(true);
    try {
      await schedules.refetch();
    } finally {
      setPulling(false);
    }
  };

  // 보여 줄 값이 하나도 없을 때만 전체 화면 안내를 띄운다. 전에 받은 값이 있으면
  // 새로고침에 실패해도 화면은 그대로 둔다.
  if (schedules.data == null) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        {schedules.isPending ? (
          <ActivityIndicator size="large" color={ink} />
        ) : (
          <>
            <StatusMessage
              icon="wifi-off"
              iconColor={colors.textFaint}
              title="스케줄을 불러오지 못했어요"
              subtitle="네트워크 연결을 확인한 뒤 다시 시도해 주세요"
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => schedules.refetch()}
              style={styles.retry}>
              <MaterialIcons name="refresh" size={18} color={ink} />
              <Text style={[styles.retryText, { color: ink }]}>다시 시도</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  const byKey = schedules.data.byKey;
  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.content}
      data={MEMBERS[group]}
      keyExtractor={(m) => m.key}
      extraData={attempt}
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
          <Text style={[styles.headerTitle, { color: colors.textMain }]}>주간 스케줄</Text>
          <Text style={[styles.headerHint, { color: colors.textFaint }]}>
            멤버 {MEMBERS[group].length}명
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <ScheduleCard
          member={item}
          schedule={byKey[item.key]}
          attempt={attempt}
          onOpen={(url) =>
            router.push({ pathname: '/schedule-detail', params: { url, name: item.name, group } })
          }
        />
      )}
    />
  );
}

function ScheduleCard(props: {
  member: Member;
  schedule: Schedule | undefined;
  /** 이 값이 바뀌면 실패했던 이미지를 다시 불러온다. */
  attempt: string;
  onOpen: (url: string) => void;
}) {
  const { member, schedule, attempt, onOpen } = props;
  const colors = useAppColors();
  const today = useToday();
  const ink = groupInk(member.group, colors.isDark);
  const url = hasScheduleImage(schedule) ? schedule.imageUrl : null;
  // 주소는 일주일 내내 같으므로 주소만 기억하면 한 번 실패한 이미지가 계속 막힌다.
  const [failed, setFailed] = useState<{ url: string; attempt: string } | null>(null);
  const imageFailed = failed != null && failed.url === url && failed.attempt === attempt;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        url ? `${member.name} 주간 스케줄 크게 보기` : `${member.name} 스케줄 등록 전`
      }
      disabled={url == null}
      onPress={() => url && onOpen(url)}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.divider, opacity: pressed ? 0.85 : 1 },
      ]}>
      <View style={styles.cardHeader}>
        <Image source={PROFILE_IMAGES[member.key]} contentFit="cover" style={styles.avatar} />
        <View style={styles.fill}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.textMain }]}>
            {member.name}
          </Text>
          <Text style={[styles.status, { color: url ? ink : colors.textFaint }]}>
            {scheduleStatusLabel(schedule, today)}
          </Text>
        </View>
        {url ? <MaterialIcons name="open-in-full" size={18} color={colors.textFaint} /> : null}
      </View>
      {url == null ? (
        <View style={[styles.placeholder, { backgroundColor: colors.surfaceAlt }]}>
          <MaterialIcons name="schedule" size={32} color={colors.textFaint} />
          <Text style={[styles.placeholderTitle, { color: colors.textSub }]}>
            이번 주 스케줄이{'\n'}아직 등록되지 않았어요
          </Text>
          <Text style={[styles.placeholderHint, { color: colors.textFaint }]}>
            스케줄이 올라오면 여기에 표시됩니다
          </Text>
        </View>
      ) : imageFailed ? (
        <View style={[styles.placeholder, { backgroundColor: colors.surfaceAlt }]}>
          <MaterialIcons name="image-not-supported" size={32} color={colors.textFaint} />
          <Text style={[styles.placeholderTitle, { color: colors.textSub }]}>
            이미지를 불러올 수 없습니다
          </Text>
        </View>
      ) : (
        <Image
          source={{ uri: url }}
          contentFit="cover"
          contentPosition="top"
          transition={150}
          onError={() => setFailed({ url, attempt })}
          style={[styles.image, { backgroundColor: colors.surfaceAlt }]}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  retry: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 12 },
  retryText: { fontSize: 14, fontWeight: '600' },
  content: { padding: 16, gap: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  headerTitle: { fontSize: 15, fontWeight: 'bold' },
  headerHint: { fontSize: 11, fontWeight: '500' },
  card: { padding: 14, borderRadius: 20, borderWidth: 1, gap: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  name: { fontSize: 15, fontWeight: 'bold' },
  status: { marginTop: 2, fontSize: 12, fontWeight: '600' },
  image: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12 },
  placeholder: {
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
  },
  placeholderTitle: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  placeholderHint: { fontSize: 11 },
});
