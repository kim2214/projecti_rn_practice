import { StyleSheet, Text, View } from 'react-native';

import { useAppColors } from '@/theme/use-app-colors';

/** 아직 만들지 않은 탭의 자리 표시 화면. */
export function PlaceholderScreen({ title, note }: { title: string; note: string }) {
  const colors = useAppColors();
  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Text style={[styles.title, { color: colors.textMain }]}>{title}</Text>
      <Text style={[styles.note, { color: colors.textSub }]}>{note}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
  title: { fontSize: 22, fontWeight: '600' },
  note: { fontSize: 14, textAlign: 'center' },
});
