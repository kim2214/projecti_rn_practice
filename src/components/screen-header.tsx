import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppColors } from '@/theme/use-app-colors';

type Props = {
  title: string;
  subtitle?: string;
  /** 뒤로 버튼과 강조에 쓰는 색 (그룹색 등). */
  accent: string;
  /** 제목 오른쪽에 놓는 버튼들. */
  right?: ReactNode;
};

/** 탭 밖 화면(프로필·스케줄 상세)의 상단 줄: 둥근 뒤로 버튼 + 제목 + 오른쪽 버튼. */
export function ScreenHeader({ title, subtitle, accent, right }: Props) {
  const colors = useAppColors();
  const router = useRouter();
  // 딥링크로 바로 들어와 돌아갈 화면이 없으면 홈으로 보낸다.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  return (
    <View style={styles.row}>
      <RoundIconButton icon="arrow-back" label="뒤로" color={accent} onPress={goBack} />
      <View style={styles.titles}>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          style={[styles.title, { color: colors.textMain }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={[styles.subtitle, { color: colors.textSub }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

/** 옅은 색 원 안의 아이콘 버튼. */
export function RoundIconButton(props: {
  icon: IconName;
  label: string;
  color: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: props.disabled }}
      disabled={props.disabled}
      onPress={props.onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: `${props.color}1E`, opacity: props.disabled ? 0.4 : pressed ? 0.6 : 1 },
      ]}>
      <MaterialIcons name={props.icon} size={22} color={props.color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  titles: { flex: 1 },
  title: { fontSize: 18, fontWeight: 'bold' },
  subtitle: { fontSize: 12, fontWeight: '500' },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
