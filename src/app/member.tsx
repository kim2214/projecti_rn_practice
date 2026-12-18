import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FollowerTrendChart } from '@/components/follower-trend-chart';
import { LiveThumbnail } from '@/components/live-thumbnail';
import { PeakViewerChart } from '@/components/peak-viewer-chart';
import { RoundIconButton, ScreenHeader } from '@/components/screen-header';
import { StatusMessage } from '@/components/status-message';
import { YoutubeVideoCard } from '@/components/youtube-video-card';
import { groupFromId, GROUPS } from '@/model/group';
import {
  durationLabel,
  peakViewerText,
  sessionDateLabel,
  type LiveSession,
} from '@/model/live-session';
import { isLive, thumbnailUrl, uptimeText, viewerCountText, type LiveStatus } from '@/model/live-status';
import { MEMBERS, type Member } from '@/model/member';
import { PROFILE_IMAGES } from '@/model/member-images';
import { birthdayLabel, daysUntilBirthday, EMPTY_STREAMER, type Streamer } from '@/model/streamer';
import { useFollowerTrend, useRecentSessions, useStreamers } from '@/query/firestore';
import { useLiveSnapshot } from '@/query/live';
import { useChannelVideos } from '@/query/youtube';
import { useFavorites, useIsFavorite } from '@/store/favorites';
import { useSettings } from '@/store/settings';
import { useYoutubeSelection } from '@/store/youtube-selection';
import { AppColors, groupColor, groupInk } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';
import { openChzzkLive, openChzzkReplay, openExternalUrl } from '@/utils/external-link';
import { showToast } from '@/utils/toast';
import { useToday } from '@/utils/use-now';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

const BRAND_ICONS = {
  chzzk: require('@/assets/images/icons/chzzk_icon.png'),
  youtube: require('@/assets/images/icons/youtube_icon.png'),
  x: require('@/assets/images/icons/x_icon.png'),
} as const;

/**
 * 멤버 프로필 (Flutter 앱의 `components/streamer_detail.dart`).
 * 경로의 `group`·`key`만으로 완결된다 — 화면 사이에 데이터를 넘기지 않고
 * 프로필·라이브 현황을 쿼리 캐시에서 읽는다.
 */
export default function MemberScreen() {
  const colors = useAppColors();
  const params = useLocalSearchParams<{ group?: string; key?: string }>();
  const group = groupFromId(params.group)?.id ?? 'honeyz';
  const member = MEMBERS[group].find((m) => m.key === params.key);

  if (member == null) {
    // 잘못된 주소로 들어온 경우
    return (
      <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]}>
        <ScreenHeader title="멤버 프로필" accent={groupInk(group, colors.isDark)} />
        <View style={styles.center}>
          <StatusMessage
            icon="person-off"
            iconColor={colors.textFaint}
            title="멤버 정보를 찾을 수 없습니다"
          />
        </View>
      </SafeAreaView>
    );
  }
  return <MemberProfile member={member} />;
}

function MemberProfile({ member }: { member: Member }) {
  const colors = useAppColors();
  const { group, key } = member;
  const ink = groupInk(group, colors.isDark);
  const streamers = useStreamers(group);
  const streamer = streamers.data?.byKey[key] ?? EMPTY_STREAMER;
  const live = useLiveSnapshot();
  const status = live.data?.statuses[group][key];
  const sessions = useRecentSessions(key);
  const followers = useFollowerTrend(key);
  const isFavorite = useIsFavorite(group, key);
  const toggle = useFavorites((s) => s.toggle);
  const [pulling, setPulling] = useState(false);

  // 영상은 넣지 않는다 — YouTube 피드는 요청이 잦으면 막혀 10분 캐시를 지킨다.
  const onRefresh = async () => {
    setPulling(true);
    try {
      await Promise.all([
        streamers.refetch(),
        live.refetch(),
        sessions.refetch(),
        followers.refetch(),
      ]);
    } finally {
      setPulling(false);
    }
  };

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]}>
      <ScreenHeader
        title={member.name}
        subtitle="멤버 프로필"
        accent={ink}
        right={
          <RoundIconButton
            icon={isFavorite ? 'star' : 'star-outline'}
            label={isFavorite ? '최애 해제' : '최애 지정'}
            color={isFavorite ? AppColors.favorite : ink}
            onPress={() => toggle(group, key)}
          />
        }
      />
      <ScrollView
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
        <ProfileCard member={member} streamer={streamer} />
        {status && isLive(status) ? (
          <LiveCard member={member} status={status} nowMs={live.dataUpdatedAt} />
        ) : null}
        {/* 팔로워·지난 방송은 보조 정보라 기록이 없거나 조회에 실패하면 섹션째 숨긴다. */}
        {followers.data && followers.data.length > 0 ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.divider }]}>
            <FollowerTrendChart points={followers.data} color={groupColor(group)} ink={ink} />
          </View>
        ) : null}
        <SocialSection
          member={member}
          streamer={streamer}
          // 받은 값이 없을 때만 따진다. 전에 받은 프로필이 있으면 실패해도 그 링크를 보여 준다.
          state={streamers.data ? 'ready' : streamers.isError ? 'error' : 'loading'}
          onRetry={() => streamers.refetch()}
        />
        {sessions.data && sessions.data.length > 0 ? (
          <HistorySection member={member} sessions={sessions.data} />
        ) : null}
        <VideosSection member={member} />
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileCard({ member, streamer }: { member: Member; streamer: Streamer }) {
  const colors = useAppColors();
  const brand = groupColor(member.group);
  const today = useToday();
  const label = birthdayLabel(streamer);
  const days = daysUntilBirthday(streamer, new Date(today));
  const isToday = days === 0;

  return (
    <View style={[styles.card, styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.divider }]}>
      <Image
        source={PROFILE_IMAGES[member.key]}
        contentFit="cover"
        style={[styles.avatar, { backgroundColor: `${brand}1E`, borderColor: brand }]}
      />
      <Text style={[styles.profileName, { color: colors.textMain }]}>{member.name}</Text>
      <Text style={[styles.profileGroup, { color: colors.textSub }]}>
        {GROUPS[member.group].label} 소속
      </Text>
      {label != null && days != null ? (
        <View
          style={[
            styles.birthdayChip,
            { backgroundColor: isToday ? AppColors.birthday : `${AppColors.birthday}1E` },
          ]}>
          <MaterialIcons
            name="cake"
            size={14}
            color={isToday ? AppColors.onBirthday : AppColors.birthday}
          />
          <Text
            style={[
              styles.birthdayText,
              { color: isToday ? AppColors.onBirthday : colors.textMain },
            ]}>
            {isToday ? '오늘 생일! 🎂' : `${label} · D-${days}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** 실시간 LIVE 카드 — 방송 중일 때만 보이고, 누르면 치지직 라이브로 이동한다. */
function LiveCard({ member, status, nowMs }: { member: Member; status: LiveStatus; nowMs: number }) {
  const colors = useAppColors();
  const viewers = viewerCountText(status);
  const uptime = uptimeText(status, nowMs);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${member.name} 방송 치지직에서 보기`}
      onPress={() => openChzzkLive(member.chzzkBroadcastId)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: `${AppColors.live}78`,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      <LiveThumbnail url={thumbnailUrl(status, nowMs)} />
      <View style={styles.liveHeader}>
        <View style={styles.liveBadge}>
          <MaterialIcons name="circle" size={6} color="#FFFFFF" />
          <Text style={styles.liveBadgeText}>LIVE</Text>
        </View>
        <Text style={[styles.faint, { color: colors.textFaint }]}>
          {[viewers, uptime].filter(Boolean).join(' · ')}
        </Text>
        <View style={styles.fill} />
        <Text style={[styles.faint, { color: colors.textFaint }]}>치지직에서 보기</Text>
        <MaterialIcons name="arrow-forward-ios" size={11} color={colors.textFaint} />
      </View>
      {status.liveTitle ? (
        <Text numberOfLines={2} style={[styles.liveTitle, { color: colors.textMain }]}>
          {status.liveTitle}
        </Text>
      ) : null}
    </Pressable>
  );
}

type SocialLink = {
  name: string;
  description: string;
  url: string | null;
  icon: ReactNode;
};

/**
 * SNS & 채널 — 치지직·YouTube·X는 항상, 카페·디스코드는 프로필에 값이 있는
 * 멤버만 보인다 (없는 멤버가 대부분이라 빈 카드를 늘어놓지 않는다).
 *
 * 프로필을 아직 못 받았거나 받지 못했으면 링크가 없는 게 아니므로
 * "등록된 링크가 없어요" 대신 그 상태를 알린다.
 */
function SocialSection({
  member,
  streamer,
  state,
  onRetry,
}: {
  member: Member;
  streamer: Streamer;
  state: 'loading' | 'error' | 'ready';
  onRetry: () => void;
}) {
  const colors = useAppColors();
  const ink = groupInk(member.group, colors.isDark);
  const brandIcon = (source: number) => (
    <Image source={source} contentFit="contain" style={styles.brandIcon} />
  );
  const materialIcon = (name: IconName) => <MaterialIcons name={name} size={22} color={ink} />;

  const links: SocialLink[] = [
    { name: '치지직', description: '라이브 방송 시청', url: streamer.chzzk, icon: brandIcon(BRAND_ICONS.chzzk) },
    { name: 'YouTube', description: '영상 콘텐츠', url: streamer.youtube, icon: brandIcon(BRAND_ICONS.youtube) },
    { name: 'X', description: '소식 및 업데이트', url: streamer.twitter, icon: brandIcon(BRAND_ICONS.x) },
  ];
  if (streamer.cafe) {
    links.push({ name: '네이버 카페', description: '팬 커뮤니티', url: streamer.cafe, icon: materialIcon('forum') });
  }
  if (streamer.discord) {
    links.push({ name: '디스코드', description: '팬 디스코드 서버', url: streamer.discord, icon: materialIcon('discord') });
  }

  const open = (link: SocialLink) => {
    // 콘솔에서 손으로 넣는 값이라 주소가 아닐 수 있다.
    if (!link.url || !/^https?:\/\//i.test(link.url)) {
      showToast('링크 주소가 올바르지 않습니다.');
      return;
    }
    openExternalUrl(link.url);
  };

  const emptyText = {
    loading: '불러오는 중…',
    error: '링크를 불러오지 못했어요',
    ready: '등록된 링크가 없어요',
  }[state];

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.divider }]}>
      <SectionTitle icon="link" title="SNS & 채널" color={ink} />
      {links.map((link) => (
        <Pressable
          key={link.name}
          accessibilityRole="link"
          accessibilityLabel={`${link.name} 열기`}
          accessibilityState={{ disabled: !link.url }}
          disabled={!link.url}
          onPress={() => open(link)}
          style={({ pressed }) => [
            styles.linkRow,
            { backgroundColor: colors.surfaceAlt, opacity: !link.url ? 0.45 : pressed ? 0.7 : 1 },
          ]}>
          <View style={styles.linkIcon}>{link.icon}</View>
          <View style={styles.fill}>
            <Text style={[styles.linkName, { color: colors.textMain }]}>{link.name}</Text>
            <Text style={[styles.faint, { color: colors.textFaint }]}>
              {link.url ? link.description : emptyText}
            </Text>
          </View>
          <MaterialIcons name="arrow-forward" size={18} color={colors.textFaint} />
        </Pressable>
      ))}
      {state === 'error' ? (
        <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
          <MaterialIcons name="refresh" size={18} color={ink} />
          <Text style={[styles.more, { color: ink }]}>다시 시도</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** 지난 방송 — 최근 10회 시청자 추이와 최근 5개 세션. 각 줄을 누르면 치지직 다시보기 목록으로 이동한다. */
function HistorySection({ member, sessions }: { member: Member; sessions: LiveSession[] }) {
  const colors = useAppColors();
  const today = useToday();
  const ink = groupInk(member.group, colors.isDark);
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.divider }]}>
      <SectionTitle icon="history" title="지난 방송" color={ink} />
      <PeakViewerChart sessions={sessions} color={groupColor(member.group)} ink={ink} />
      {sessions.slice(0, 5).map((session, index) => {
        const meta = [
          sessionDateLabel(session, today),
          durationLabel(session),
          peakViewerText(session),
          session.liveCategoryValue,
        ].filter(Boolean);
        return (
          <Pressable
            // 세션 문서에 ID를 싣지 않으므로 종료 시각으로 구분한다.
            key={session.endedAt ?? index}
            accessibilityRole="link"
            accessibilityLabel={`${session.liveTitle ?? '지난 방송'} 다시보기`}
            onPress={() => openChzzkReplay(member.chzzkBroadcastId)}
            style={({ pressed }) => [
              styles.sessionRow,
              { borderTopColor: colors.divider, opacity: pressed ? 0.6 : 1 },
              index === 0 && styles.sessionRowFirst,
            ]}>
            <View style={styles.fill}>
              <Text numberOfLines={1} style={[styles.sessionTitle, { color: colors.textMain }]}>
                {session.liveTitle ?? '(제목 없음)'}
              </Text>
              <Text numberOfLines={1} style={[styles.faint, { color: colors.textFaint }]}>
                {meta.join(' · ')}
              </Text>
            </View>
            <MaterialIcons name="play-circle-outline" size={22} color={colors.textFaint} />
          </Pressable>
        );
      })}
    </View>
  );
}

/** 최신 YouTube 영상 3개. "더보기"는 이 멤버를 고른 YouTube 탭으로 간다. */
function VideosSection({ member }: { member: Member }) {
  const colors = useAppColors();
  const router = useRouter();
  const videos = useChannelVideos(member.youtubeChannelId);
  const ink = groupInk(member.group, colors.isDark);

  const openAll = () => {
    // 통합 LIVE에서는 다른 그룹 멤버의 프로필도 열리므로 그룹부터 맞춘다.
    useSettings.getState().selectGroup(member.group);
    useYoutubeSelection.getState().select(member.key);
    router.dismissTo('/youtube');
  };

  return (
    <View style={styles.videos}>
      <View style={styles.videosHeader}>
        <SectionTitle icon="play-circle-filled" title="최신 영상" color={AppColors.youtube} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${member.name} 영상 더보기`}
          hitSlop={12}
          onPress={openAll}>
          <Text style={[styles.more, { color: ink }]}>더보기</Text>
        </Pressable>
      </View>
      {videos.data && videos.data.length > 0 ? (
        videos.data.slice(0, 3).map((video) => <YoutubeVideoCard key={video.videoId} video={video} />)
      ) : videos.isPending ? (
        <ActivityIndicator color={AppColors.youtube} style={styles.videosLoading} />
      ) : videos.isError ? (
        <>
          <StatusMessage
            icon="wifi-off"
            iconColor={colors.textFaint}
            title="최신 영상을 불러오지 못했어요"
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => videos.refetch()}
            style={styles.retry}>
            <MaterialIcons name="refresh" size={18} color={ink} />
            <Text style={[styles.more, { color: ink }]}>다시 시도</Text>
          </Pressable>
        </>
      ) : (
        <StatusMessage
          icon="videocam-off"
          iconColor={colors.textFaint}
          title="아직 올라온 영상이 없어요"
        />
      )}
    </View>
  );
}

function SectionTitle({ icon, title, color }: { icon: IconName; title: string; color: string }) {
  const colors = useAppColors();
  return (
    <View style={styles.sectionTitle}>
      <MaterialIcons name={icon} size={18} color={color} />
      <Text style={[styles.sectionTitleText, { color: colors.textMain }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 14 },
  card: { padding: 16, borderRadius: 20, borderWidth: 1 },
  profileCard: { alignItems: 'center', paddingVertical: 24 },
  avatar: { width: 120, height: 120, borderRadius: 60, borderWidth: 3 },
  profileName: { marginTop: 14, fontSize: 24, fontWeight: 'bold' },
  profileGroup: { marginTop: 4, fontSize: 13, fontWeight: '500' },
  birthdayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  birthdayText: { fontSize: 12, fontWeight: '700' },
  liveHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: AppColors.live,
  },
  liveBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 1, color: '#FFFFFF' },
  liveTitle: { marginTop: 10, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  faint: { fontSize: 12, fontWeight: '500' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitleText: { fontSize: 15, fontWeight: 'bold' },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
    padding: 12,
    borderRadius: 14,
  },
  linkIcon: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  brandIcon: { width: 26, height: 26 },
  linkName: { fontSize: 14, fontWeight: '700' },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  sessionRowFirst: { borderTopWidth: 0, paddingTop: 0 },
  videos: { gap: 8 },
  videosHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  videosLoading: { paddingVertical: 24 },
  more: { fontSize: 13, fontWeight: '600' },
  retry: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 6, padding: 12 },
  sessionTitle: { fontSize: 14, fontWeight: '600', marginBottom: 2 },
});
