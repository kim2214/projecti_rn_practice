import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppColors } from '@/theme/use-app-colors';

/** 홈 좌우 여백. 가로로 넘기는 줄은 화면 끝까지 닿도록 섹션마다 직접 준다. */
export const HOME_PADDING = 20;

type Props = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
  iconColor: string;
  title: string;
  /** 제목 오른쪽 링크 ("전체보기" 등). */
  more?: { label: string; onPress: () => void };
  children: ReactNode;
};

/** 홈 대시보드의 한 섹션: 아이콘 + 제목 + 오른쪽 링크 + 내용. */
export function HomeSection({ icon, iconColor, title, more, children }: Props) {
  const colors = useAppColors();
  return (
    <View>
      <View style={styles.header}>
        <MaterialIcons name={icon} size={20} color={iconColor} />
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textMain }]}>
          {title}
        </Text>
        {more ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${title} ${more.label}`}
            onPress={more.onPress}
            style={({ pressed }) => [styles.more, { opacity: pressed ? 0.6 : 1 }]}>
            <Text style={[styles.moreText, { color: colors.textSub }]}>{more.label}</Text>
            <MaterialIcons name="chevron-right" size={18} color={colors.textSub} />
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // 링크가 있든 없든 제목 줄 높이를 터치 영역(48)에 맞춘다.
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: HOME_PADDING + 4,
  },
  title: { flex: 1, fontSize: 17, fontWeight: 'bold' },
  more: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingLeft: 12 },
  moreText: { fontSize: 13, fontWeight: '600' },
});
