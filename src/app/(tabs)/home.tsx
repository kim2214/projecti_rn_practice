import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { HomeBirthdaySection } from '@/components/home/home-birthday-section';
import { HomeEndedTodaySection } from '@/components/home/home-ended-today-section';
import { HomeFavoritesSection } from '@/components/home/home-favorites-section';
import { HomeLiveSection } from '@/components/home/home-live-section';
import { HOME_PADDING } from '@/components/home/home-section';
import { HomeVideosSection } from '@/components/home/home-videos-section';
import type { GroupId } from '@/model/group';
import { refreshHome } from '@/query/home';
import { useSettings } from '@/store/settings';
import { AppColors, groupColor, groupInk, onGroupColor } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';

/**
 * 홈 탭 (Flutter 앱의 `lib/widget/home_dashboard_page.dart`).
 * 데이터는 섹션이 각자 구독한다 — 이 화면이 들고 있으면 라이브가 갱신될 때마다
 * 영상·생일까지 전부 다시 그려진다.
 */
export default function HomeScreen() {
  const colors = useAppColors();
  const client = useQueryClient();
  const group = useSettings((s) => s.selectedGroup) ?? 'honeyz';
  const [pulling, setPulling] = useState(false);
  const ink = groupInk(group, colors.isDark);

  const onRefresh = async () => {
    setPulling(true);
    try {
      await refreshHome(client, group);
    } finally {
      setPulling(false);
    }
  };

  return (
    <ScrollView
      // 그룹을 바꾸면 맨 위에서 다시 시작한다.
      key={group}
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={pulling}
          onRefresh={onRefresh}
          colors={[ink]}
          tintColor={ink}
          progressBackgroundColor={colors.surface}
        />
      }>
      <HomeLiveSection group={group} />
      <HomeFavoritesSection group={group} />
      <HomeEndedTodaySection group={group} />
      <HomeBirthdaySection group={group} />
      <ScheduleBanner group={group} />
      <HomeVideosSection group={group} />
    </ScrollView>
  );
}

const BANNER_END: Record<GroupId, string> = {
  honeyz: AppColors.honeyzDark,
  acaxia: AppColors.acaxiaDark,
  lymslt: AppColors.lymsltDark,
};

function ScheduleBanner({ group }: { group: GroupId }) {
  const router = useRouter();
  const onBrand = onGroupColor(group);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="주간 스케줄 보기"
      onPress={() => router.navigate('/schedule')}
      style={({ pressed }) => [styles.bannerOuter, { opacity: pressed ? 0.85 : 1 }]}>
      <LinearGradient
        colors={[groupColor(group), BANNER_END[group]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.banner}>
        <MaterialIcons name="calendar-month" size={24} color={onBrand} />
        <View style={styles.bannerText}>
          <Text style={[styles.bannerTitle, { color: onBrand }]}>주간 스케줄</Text>
          <Text style={[styles.bannerSubtitle, { color: onBrand }]}>멤버들의 이번 주 방송 일정</Text>
        </View>
        <MaterialIcons name="chevron-right" size={24} color={onBrand} />
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, paddingTop: 8, paddingBottom: 32 },
  bannerOuter: { marginHorizontal: HOME_PADDING, marginTop: 8 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 18,
  },
  bannerText: { flex: 1, gap: 2 },
  bannerTitle: { fontSize: 15, fontWeight: 'bold' },
  bannerSubtitle: { fontSize: 12, fontWeight: '500' },
});
