import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { HOME_PADDING, HomeSection } from '@/components/home/home-section';
import { StatusMessage } from '@/components/status-message';
import { YoutubeVideoCard } from '@/components/youtube-video-card';
import type { GroupId } from '@/model/group';
import { refreshStaleVideos, useGroupLatestVideos } from '@/query/youtube';
import { AppColors, groupInk } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';

/** 홈 "최신 영상" — 그룹 전원의 영상을 합친 최신 5개. */
export function HomeVideosSection({ group }: { group: GroupId }) {
  const colors = useAppColors();
  const router = useRouter();
  const client = useQueryClient();
  const { videos, isPending, isError } = useGroupLatestVideos(group);
  const ink = groupInk(group, colors.isDark);

  return (
    <HomeSection
      icon="play-circle-filled"
      iconColor={AppColors.youtube}
      title="최신 영상"
      more={{ label: '더보기', onPress: () => router.navigate('/youtube') }}>
      <View style={styles.list}>
        {videos.length > 0 ? (
          videos.map((video) => <YoutubeVideoCard key={video.videoId} video={video} />)
        ) : isPending ? (
          <ActivityIndicator color={AppColors.youtube} style={styles.loading} />
        ) : (
          <>
            <StatusMessage
              icon={isError ? 'wifi-off' : 'videocam-off'}
              iconColor={colors.textFaint}
              title={isError ? '최신 영상을 불러오지 못했어요' : '아직 올라온 영상이 없어요'}
            />
            {isError ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => refreshStaleVideos(client)}
                style={styles.retry}>
                <MaterialIcons name="refresh" size={18} color={ink} />
                <Text style={[styles.retryText, { color: ink }]}>다시 시도</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>
    </HomeSection>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8, paddingHorizontal: HOME_PADDING },
  loading: { paddingVertical: 32 },
  retry: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  retryText: { fontSize: 14, fontWeight: '600' },
});
