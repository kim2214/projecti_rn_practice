import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { isLive, type LiveStatus } from '@/model/live-status';
import type { Member } from '@/model/member';
import { PROFILE_IMAGES } from '@/model/member-images';
import { useFavorites, useIsFavorite } from '@/store/favorites';
import { AppColors, groupColor } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';

type Props = {
  /** 카드 폭 (격자 칸 크기는 화면이 정한다). */
  width: number;
  member: Member;
  status: LiveStatus | undefined;
  /** 생일까지 남은 일수. 7일 이내일 때만 배지를 보인다. */
  birthdayDays: number | null;
  onPress: () => void;
};

/** 멤버 탭의 격자 카드: 프로필 사진 + 이름, 방송 중·생일·최애 표시. */
export function MemberCard({ width, member, status, birthdayDays, onPress }: Props) {
  const colors = useAppColors();
  const live = isLive(status);
  const isFavorite = useIsFavorite(member.group, member.key);
  const toggle = useFavorites((s) => s.toggle);
  const brand = groupColor(member.group);
  const showBirthday = birthdayDays != null && birthdayDays <= 7;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${member.name}${live ? ', 방송 중' : ''} 프로필 보기`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          width,
          backgroundColor: colors.surface,
          borderColor: live ? AppColors.live : colors.divider,
          borderWidth: live ? 2 : 1,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      <View style={[styles.photo, { backgroundColor: `${brand}1E` }]}>
        <Image source={PROFILE_IMAGES[member.key]} contentFit="cover" style={styles.fill} />
        {/* 방송 중이면 사진 아래쪽에 방송 제목을 겹쳐 보여 준다. */}
        {live && status?.liveTitle ? (
          <View style={styles.titleStrip}>
            <Text numberOfLines={1} style={styles.titleStripText}>
              {status.liveTitle}
            </Text>
          </View>
        ) : null}
        {showBirthday ? (
          <View style={styles.birthday}>
            <MaterialIcons name="cake" size={12} color={AppColors.onBirthday} />
            <Text style={styles.birthdayText}>
              {birthdayDays === 0 ? '오늘' : `D-${birthdayDays}`}
            </Text>
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isFavorite ? '최애 해제' : '최애 지정'}
          onPress={() => toggle(member.group, member.key)}
          hitSlop={8}
          style={styles.star}>
          <MaterialIcons
            name={isFavorite ? 'star' : 'star-outline'}
            size={20}
            color={isFavorite ? AppColors.favorite : '#FFFFFF'}
          />
        </Pressable>
      </View>
      <View style={styles.footer}>
        <Text numberOfLines={1} style={[styles.name, { color: colors.textMain }]}>
          {member.name}
        </Text>
        {live ? (
          <View style={styles.liveBadge}>
            <MaterialIcons name="circle" size={6} color="#FFFFFF" />
            <Text style={styles.liveBadgeText}>LIVE</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { borderRadius: 20, overflow: 'hidden' },
  photo: { aspectRatio: 1 },
  titleStrip: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#000000A0',
  },
  titleStripText: { fontSize: 11, fontWeight: '600', color: '#FFFFFF' },
  birthday: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: AppColors.birthday,
  },
  birthdayText: { fontSize: 10, fontWeight: '700', color: AppColors.onBirthday },
  star: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00000059',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  name: { flex: 1, fontSize: 15, fontWeight: 'bold' },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: AppColors.live,
  },
  liveBadgeText: { fontSize: 9, fontWeight: '800', letterSpacing: 1, color: '#FFFFFF' },
});
