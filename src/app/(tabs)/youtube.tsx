import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MemberChips } from '@/components/member-chips';
import { StatusMessage } from '@/components/status-message';
import { YoutubeVideoCard } from '@/components/youtube-video-card';
import { memberOrFirst, MEMBERS } from '@/model/member';
import { channelVideosUrlOf, type YoutubeVideo } from '@/model/youtube-video';
import { useChannelVideos } from '@/query/youtube';
import { useSettings } from '@/store/settings';
import { useYoutubeSelection } from '@/store/youtube-selection';
import { AppColors } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';
import { openExternalUrl } from '@/utils/external-link';

/**
 * YouTube 탭 (Flutter 앱의 `lib/widget/youtube_page.dart`).
 * 멤버를 고르면 그 채널의 최신 영상 15개를 보여 준다.
 */
export default function YoutubeScreen() {
  const colors = useAppColors();
  const group = useSettings((s) => s.selectedGroup) ?? 'honeyz';
  const member = memberOrFirst(group, useYoutubeSelection((s) => s.memberKey));
  const select = useYoutubeSelection((s) => s.select);
  const videos = useChannelVideos(member.youtubeChannelId);
  const [pulling, setPulling] = useState(false);
  const list = useRef<FlatList<YoutubeVideo>>(null);

  const onRefresh = async () => {
    setPulling(true);
    try {
      await videos.refetch();
    } finally {
      setPulling(false);
    }
  };

  const count = videos.data?.length ?? 0;
  const channelLink = (
    <LinkButton
      icon="open-in-new"
      label={count > 0 ? 'YouTube에서 전체 영상 보기' : 'YouTube에서 보기'}
      onPress={() => openExternalUrl(channelVideosUrlOf(member.youtubeChannelId))}
    />
  );

  return (
    <FlatList
      ref={list}
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.content}
      data={videos.data ?? []}
      keyExtractor={(v) => v.videoId}
      renderItem={({ item }) => (
        <View style={styles.item}>
          <YoutubeVideoCard video={item} />
        </View>
      )}
      refreshControl={
        <RefreshControl
          refreshing={pulling}
          onRefresh={onRefresh}
          colors={[AppColors.youtube]}
          tintColor={AppColors.youtube}
        />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <MemberChips
            // 그룹이 바뀌면 칩 위치를 처음부터 다시 잰다.
            key={group}
            members={MEMBERS[group]}
            selectedKey={member.key}
            accent={AppColors.youtube}
            onSelect={(key) => {
              select(key);
              list.current?.scrollToOffset({ offset: 0, animated: false });
            }}
          />
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.textMain }]}>{member.name} 최신 영상</Text>
            {count > 0 ? (
              <Text style={[styles.count, { color: colors.textFaint }]}>{count}개</Text>
            ) : null}
          </View>
        </View>
      }
      ListEmptyComponent={
        videos.isPending ? (
          <ActivityIndicator size="large" color={AppColors.youtube} style={styles.loading} />
        ) : videos.isError ? (
          <View>
            <StatusMessage
              icon="error-outline"
              iconColor={colors.textFaint}
              title="영상을 불러오지 못했어요"
              subtitle={'YouTube에서 영상 목록을 받아오지 못했어요.\n잠시 후 다시 시도해 주세요.'}
            />
            <LinkButton icon="refresh" label="다시 시도" onPress={() => videos.refetch()} />
            {/* 피드가 막혀도 채널 페이지는 열린다. */}
            {channelLink}
          </View>
        ) : (
          <View>
            <StatusMessage
              icon="videocam-off"
              iconColor={colors.textFaint}
              title="아직 올라온 영상이 없어요"
            />
            {channelLink}
          </View>
        )
      }
      ListFooterComponent={count > 0 ? channelLink : undefined}
    />
  );
}

function LinkButton(props: { icon: 'open-in-new' | 'refresh'; label: string; onPress: () => void }) {
  const colors = useAppColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      style={({ pressed }) => [styles.link, { opacity: pressed ? 0.6 : 1 }]}>
      <MaterialIcons name={props.icon} size={18} color={AppColors.youtube} />
      <Text style={[styles.linkText, { color: colors.textMain }]}>{props.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: 16, gap: 8 },
  item: { paddingHorizontal: 16 },
  header: { gap: 16, marginBottom: 4 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  title: { fontSize: 15, fontWeight: 'bold' },
  count: { fontSize: 12, fontWeight: '500' },
  loading: { paddingVertical: 48 },
  link: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 16,
  },
  linkText: { fontSize: 13, fontWeight: '600' },
});
