import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { relativeTime, videoUrlOf, type YoutubeVideo } from '@/model/youtube-video';
import { AppColors } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';
import { openExternalUrl } from '@/utils/external-link';
import { useNow } from '@/utils/use-now';

/** 영상 한 줄: 썸네일 + 제목 + 게시 시각·채널. 누르면 YouTube로 연다. */
export function YoutubeVideoCard({ video }: { video: YoutubeVideo }) {
  const colors = useAppColors();
  const now = useNow();
  const title = video.title ?? '(제목 없음)';
  const meta = [relativeTime(video.publishedAt, now), video.channelTitle].filter(Boolean).join(' · ');

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[title, meta, 'YouTube에서 재생'].filter(Boolean).join(', ')}
      onPress={() => openExternalUrl(videoUrlOf(video.videoId))}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.divider, opacity: pressed ? 0.7 : 1 },
      ]}>
      <View style={[styles.thumbnail, { backgroundColor: colors.surfaceAlt }]}>
        <Image
          source={{ uri: video.thumbnailUrl }}
          contentFit="cover"
          transition={150}
          // 목록을 스크롤하며 재사용될 때 이전 영상 그림이 잠깐 보이지 않게 한다.
          recyclingKey={video.videoId}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.play}>
          <MaterialIcons name="play-arrow" size={20} color="#FFFFFF" />
        </View>
      </View>
      <View style={styles.info}>
        <Text numberOfLines={2} style={[styles.title, { color: colors.textMain }]}>
          {title}
        </Text>
        <Text numberOfLines={1} style={[styles.meta, { color: colors.textSub }]}>
          {meta}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  thumbnail: {
    width: 128,
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    overflow: 'hidden',
  },
  play: { padding: 4, borderRadius: 14, backgroundColor: `${AppColors.youtube}D9` },
  info: { flex: 1, gap: 6 },
  title: { fontSize: 14, fontWeight: '600', lineHeight: 19 },
  meta: { fontSize: 12, fontWeight: '500' },
});
