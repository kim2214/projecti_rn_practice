import { StyleSheet, Text, View } from 'react-native';

import { sessionDateLabel, type LiveSession } from '@/model/live-session';
import { averagePeakLabel, peakSessions } from '@/model/peak-viewers';
import { useAppColors } from '@/theme/use-app-colors';
import { formatCount } from '@/utils/number-format';
import { useToday } from '@/utils/use-now';

const MAX_BAR_HEIGHT = 54;

type Props = {
  /** 최신순 세션 목록. */
  sessions: LiveSession[];
  color: string;
  /** 최신 방송 막대의 색. */
  ink: string;
};

/**
 * 최근 방송의 최고 동시 시청자 막대 차트. 막대는 사각형뿐이라 SVG 없이 View로 그린다.
 * 숫자는 최고점에만, 날짜는 양 끝에만 붙인다 — 개별 값은 아래 목록에 있다.
 */
export function PeakViewerChart({ sessions, color, ink }: Props) {
  const colors = useAppColors();
  const today = useToday();
  const bars = peakSessions(sessions);
  // 하나로는 추세가 아니다.
  if (bars.length < 2) return null;

  const max = Math.max(...bars.map((s) => s.peakConcurrentUserCount));
  const maxIndex = bars.findIndex((s) => s.peakConcurrentUserCount === max);
  const average = averagePeakLabel(bars);

  return (
    <View
      accessible
      accessibilityLabel={`최근 ${bars.length}회 방송 최고 동시 시청자 추이, 최고 ${formatCount(max)}명, ${average}`}
      style={styles.container}>
      <View style={styles.header}>
        <Text numberOfLines={1} style={[styles.title, { color: colors.textSub }]}>
          최고 동시 시청자 · 최근 {bars.length}회
        </Text>
        <Text style={[styles.average, { color: colors.textFaint }]}>{average}</Text>
      </View>
      <View style={styles.bars}>
        {bars.map((session, i) => (
          <View key={session.endedAt ?? i} style={styles.column}>
            {i === maxIndex ? (
              <Text style={[styles.value, { color: colors.textMain }]}>{formatCount(max)}</Text>
            ) : null}
            <View
              style={[
                styles.bar,
                {
                  // 시청자가 모두 0명이어도 나눗셈이 깨지지 않게 한다.
                  height: Math.max(3, (MAX_BAR_HEIGHT * session.peakConcurrentUserCount) / (max || 1)),
                  backgroundColor: i === bars.length - 1 ? ink : `${color}78`,
                },
              ]}
            />
          </View>
        ))}
      </View>
      <View style={styles.header}>
        <Text style={[styles.date, { color: colors.textFaint }]}>{sessionDateLabel(bars[0], today)}</Text>
        <Text style={[styles.date, { color: colors.textFaint }]}>
          {sessionDateLabel(bars[bars.length - 1], today)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  title: { flex: 1, fontSize: 12, fontWeight: '600' },
  average: { fontSize: 12 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 10, marginBottom: 4 },
  column: { flex: 1, alignItems: 'center' },
  // 막대 칸보다 긴 숫자("123,456")가 줄바꿈되지 않게 칸 밖으로 넘친다.
  value: { width: 70, marginBottom: 2, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  bar: { width: '90%', maxWidth: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  date: { fontSize: 11 },
});
