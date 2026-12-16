import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { HOME_PADDING, HomeSection } from '@/components/home/home-section';
import { favoriteId } from '@/model/favorites';
import type { GroupId } from '@/model/group';
import { isLive } from '@/model/live-status';
import { MEMBERS } from '@/model/member';
import { PROFILE_IMAGES } from '@/model/member-images';
import { useLiveSnapshot } from '@/query/live';
import { useFavorites } from '@/store/favorites';
import { AppColors, groupColor } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';

/** 홈 "내 최애" — 누르면 프로필로 간다. 이 그룹에 최애가 없으면 섹션째 숨긴다. */
export function HomeFavoritesSection({ group }: { group: GroupId }) {
  const colors = useAppColors();
  const router = useRouter();
  const ids = useFavorites((s) => s.ids);
  const { data } = useLiveSnapshot();
  const brand = groupColor(group);

  const favorites = MEMBERS[group].filter((m) => ids.includes(favoriteId(group, m.key)));
  if (favorites.length === 0) return null;

  return (
    <HomeSection icon="star" iconColor={AppColors.favorite} title="내 최애">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {favorites.map((member) => {
          const live = isLive(data?.statuses[group][member.key]);
          return (
            <Pressable
              key={member.key}
              accessibilityRole="button"
              accessibilityLabel={`${member.name} 프로필${live ? ', 방송 중' : ''}`}
              onPress={() => router.push({ pathname: '/member', params: { group, key: member.key } })}
              style={({ pressed }) => [styles.tile, { opacity: pressed ? 0.7 : 1 }]}>
              <View style={[styles.ring, { borderColor: live ? AppColors.live : `${brand}8C` }]}>
                <Image
                  source={PROFILE_IMAGES[member.key]}
                  contentFit="cover"
                  style={[styles.avatar, { backgroundColor: `${brand}1E` }]}
                />
                {live ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>LIVE</Text>
                  </View>
                ) : null}
              </View>
              <Text numberOfLines={1} style={[styles.name, { color: colors.textMain }]}>
                {member.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </HomeSection>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: HOME_PADDING },
  tile: { minWidth: 76, alignItems: 'center', gap: 10 },
  ring: { alignItems: 'center', padding: 2.5, borderRadius: 32, borderWidth: 2 },
  avatar: { width: 54, height: 54, borderRadius: 27 },
  badge: {
    position: 'absolute',
    bottom: -7,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: AppColors.live,
  },
  badgeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  name: { fontSize: 12, fontWeight: '600' },
});
