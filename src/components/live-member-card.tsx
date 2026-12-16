import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { LiveThumbnail } from '@/components/live-thumbnail';
import { GROUPS } from '@/model/group';
import type { LiveMemberEntry } from '@/model/live-poll';
import { thumbnailUrl, uptimeText, viewerCountText } from '@/model/live-status';
import { PROFILE_IMAGES } from '@/model/member-images';
import { AppColors, groupColor, groupInk } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';

type IconName = ComponentProps<typeof MaterialIcons>['name'];

/**
 * 통합 LIVE 화면과 홈의 카드. 그룹 배지로 소속을 구분하고 시청자 수·경과 시간·방송 제목을 보여준다.
 * 썸네일은 서버 집계로 받은 현황에만 있다 (치지직 직접 조회로 폴백했을 때는 없음).
 */
export function LiveMemberCard({
  entry,
  isFavorite,
  nowMs,
  onPress,
  style,
}: {
  entry: LiveMemberEntry;
  isFavorite: boolean;
  /**
   * 경과 시간을 계산할 기준 시각. 시청자 수·제목이 그대로면 `entry`가 같은 객체로
   * 유지돼 카드가 다시 그려지지 않으므로, 갱신 시각을 따로 받아 경과 시간을 맞춘다.
   */
  nowMs: number;
  onPress: () => void;
  /** 바깥 크기·여백 (홈의 가로 줄에서 폭을 정할 때). */
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useAppColors();
  const { member, status } = entry;
  const brand = groupColor(member.group);
  const viewers = viewerCountText(status);
  const uptime = uptimeText(status, nowMs);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${isFavorite ? '최애 ' : ''}${member.name} 방송 치지직에서 보기`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: isFavorite ? `${AppColors.favorite}A0` : `${AppColors.live}3C`,
          borderWidth: isFavorite ? 2 : 1.5,
          boxShadow: `0 5 14 0 ${isFavorite ? AppColors.favorite : AppColors.live}14`,
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}>
      <LiveThumbnail url={thumbnailUrl(status, nowMs)} />
      <View style={styles.header}>
        <View style={styles.avatarRing}>
          <Image
            source={PROFILE_IMAGES[member.key]}
            contentFit="cover"
            style={[styles.avatar, { backgroundColor: `${brand}1E` }]}
          />
        </View>
        <View style={styles.headerText}>
          <View style={styles.nameRow}>
            {isFavorite ? (
              <MaterialIcons name="star" size={18} color={AppColors.favorite} />
            ) : null}
            <Text numberOfLines={1} style={[styles.name, { color: colors.textMain }]}>
              {member.name}
            </Text>
          </View>
          {/* 그룹 배지는 이름과 같은 줄에 두면 글꼴을 키웠을 때 이름이 잘려서 카테고리 줄에 둔다. */}
          <View style={styles.metaRow}>
            <View style={[styles.groupBadge, { backgroundColor: `${brand}28` }]}>
              <Text
                style={[styles.groupBadgeText, { color: groupInk(member.group, colors.isDark) }]}>
                {GROUPS[member.group].label}
              </Text>
            </View>
            {status.liveCategoryValue ? (
              <Text numberOfLines={1} style={[styles.category, { color: colors.textFaint }]}>
                {status.liveCategoryValue}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={styles.liveBadge}>
          <MaterialIcons name="circle" size={6} color="#FFFFFF" />
          <Text style={styles.liveBadgeText}>LIVE</Text>
        </View>
      </View>

      {status.liveTitle ? (
        <Text numberOfLines={2} style={[styles.title, { color: colors.textMain }]}>
          {status.liveTitle}
        </Text>
      ) : null}

      {/* 한 줄에 다 들어가면 양 끝에 두고, 큰 글꼴·좁은 폭이면 다음 줄로 내린다. */}
      <View style={styles.footer}>
        <View style={styles.stats}>
          {viewers ? <Stat icon="visibility" text={viewers} bold /> : null}
          {uptime ? <Stat icon="schedule" text={uptime} /> : null}
        </View>
        <View style={styles.cta}>
          <Text style={[styles.ctaText, { color: colors.textFaint }]}>치지직에서 보기</Text>
          <MaterialIcons name="arrow-forward-ios" size={11} color={colors.textFaint} />
        </View>
      </View>
    </Pressable>
  );
}

function Stat({ icon, text, bold }: { icon: IconName; text: string; bold?: boolean }) {
  const colors = useAppColors();
  return (
    <View style={styles.stat}>
      <MaterialIcons name={icon} size={14} color={colors.textFaint} />
      <Text style={[styles.statText, { color: colors.textSub, fontWeight: bold ? '600' : '500' }]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 14, padding: 16, borderRadius: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarRing: {
    padding: 2,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: AppColors.live,
  },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  headerText: { flex: 1, gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { flexShrink: 1, fontSize: 17, fontWeight: 'bold' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  groupBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  groupBadgeText: { fontSize: 10, fontWeight: '700' },
  category: { flexShrink: 1, fontSize: 12, fontWeight: '500' },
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
  title: { marginTop: 12, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 8,
    rowGap: 4,
    marginTop: 10,
  },
  stats: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statText: { fontSize: 12 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  ctaText: { fontSize: 11, fontWeight: '600' },
});
