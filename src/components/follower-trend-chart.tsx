import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import {
  followerChartPoints,
  followerDeltaLabel,
  linePath,
  type FollowerPoint,
} from '@/model/follower-trend';
import { useAppColors } from '@/theme/use-app-colors';
import { shortDateLabel } from '@/utils/date-label';
import { formatCount } from '@/utils/number-format';
import { useToday } from '@/utils/use-now';

const PLOT_HEIGHT = 56;
/** 끝점 마커(반지름 4 + 테두리 2)가 잘리지 않을 여백. */
const PADDING = 6;

type Props = {
  /** 오래된 → 최신 순. */
  points: FollowerPoint[];
  /** 면 색 (옅게 깔린다). */
  color: string;
  /** 선 색. */
  ink: string;
};

/**
 * 치지직 팔로워 추이: 현재 수 + 구간 증감 + 선 그래프 (Flutter 앱의 `CustomPaint` 차트).
 * 기록이 하나뿐이면 숫자만 보인다.
 */
export function FollowerTrendChart({ points, color, ink }: Props) {
  const colors = useAppColors();
  const today = useToday();
  // SVG 좌표를 화면 픽셀과 1:1로 두려고 실제 폭을 잰다 (viewBox로 늘이면 선 굵기도 늘어난다).
  const [width, setWidth] = useState(0);
  if (points.length === 0) return null;

  const first = points[0];
  const last = points[points.length - 1];
  const total = `${formatCount(last.followerCount)}명`;
  const delta = followerDeltaLabel(points, today);

  return (
    <View accessible accessibilityLabel={['치지직 팔로워', total, delta].filter(Boolean).join(' ')}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: colors.textSub }]}>팔로워</Text>
        <Text style={[styles.total, { color: colors.textMain }]}>{total}</Text>
        <Text numberOfLines={1} style={[styles.delta, { color: colors.textFaint }]}>
          {delta}
        </Text>
      </View>
      {points.length >= 2 ? (
        <>
          <View style={styles.plot} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
            {width > 0 ? (
              <TrendLine points={points} width={width} color={color} ink={ink} ring={colors.surface} />
            ) : null}
          </View>
          <View style={styles.dates}>
            <Text style={[styles.date, { color: colors.textFaint }]}>{shortDateLabel(first.date, today)}</Text>
            <Text style={[styles.date, { color: colors.textFaint }]}>{shortDateLabel(last.date, today)}</Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

function TrendLine(props: {
  points: FollowerPoint[];
  width: number;
  color: string;
  ink: string;
  ring: string;
}) {
  const { points, width, color, ink, ring } = props;
  const plotted = followerChartPoints(points, { width, height: PLOT_HEIGHT, padding: PADDING });
  const start = plotted[0];
  const end = plotted[plotted.length - 1];
  const line = linePath(plotted);
  return (
    <Svg width={width} height={PLOT_HEIGHT}>
      <Path
        d={`${line} L${end.x} ${PLOT_HEIGHT} L${start.x} ${PLOT_HEIGHT} Z`}
        fill={color}
        fillOpacity={0.2}
      />
      <Path
        d={line}
        fill="none"
        stroke={ink}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Circle cx={end.x} cy={end.y} r={5} fill={ink} stroke={ring} strokeWidth={2} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  label: { fontSize: 12, fontWeight: '600' },
  total: { fontSize: 18, fontWeight: '800' },
  delta: { flex: 1, fontSize: 12, textAlign: 'right' },
  plot: { height: PLOT_HEIGHT, marginTop: 10 },
  dates: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  date: { fontSize: 11 },
});
