import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppColors } from '@/theme/use-app-colors';

type Props = {
  icon: ComponentProps<typeof MaterialIcons>['name'];
  iconColor: string;
  title: string;
  subtitle?: string;
};

/** 비어 있음·불러오기 실패 안내 (아이콘 + 제목 + 보조 문구). */
export function StatusMessage({ icon, iconColor, title, subtitle }: Props) {
  const colors = useAppColors();
  return (
    <View style={styles.container}>
      <MaterialIcons name={icon} size={48} color={iconColor} />
      <Text style={[styles.title, { color: colors.textFaint }]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: colors.textFaint }]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', padding: 24 },
  title: { marginTop: 14, fontSize: 15, fontWeight: '500', textAlign: 'center' },
  subtitle: { marginTop: 6, fontSize: 12, textAlign: 'center' },
});
