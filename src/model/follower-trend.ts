import { shortDateLabel } from '@/utils/date-label';
import { formatCount } from '@/utils/number-format';

/**
 * 서버가 매일 기록하는 치지직 팔로워 수 한 점
 * (`follower_history/{memberKey}/daily/{yyyyMMdd}`).
 */
export type FollowerPoint = {
  /** 기록일 0시 (기기 로컬, epoch ms). 문서 ID에서 얻는다. */
  date: number;
  followerCount: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;
// 서머타임이 있는 지역에서는 하루가 23·25시간일 수 있어 반올림한다.
const daysBetween = (from: number, to: number) => Math.round((to - from) / DAY_MS);

/** 문서 ID와 필드에서 만든다. 형식이 맞지 않으면 null (그 점만 건너뛴다). */
export function parseFollowerPoint(
  id: string,
  json: Record<string, unknown>,
): FollowerPoint | null {
  const match = /^(\d{4})(\d{2})(\d{2})$/.exec(id);
  const count = json.followerCount;
  if (!match || typeof count !== 'number' || !Number.isFinite(count)) return null;
  return {
    date: new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime(),
    followerCount: Math.trunc(count),
  };
}

/**
 * 구간 증감 "최근 30일 +1,234" (오래된 → 최신 순 입력). 마지막 기록이 이틀 이상
 * 지났으면(서버 기록 중단) "최근"이 거짓이 되므로 날짜로 쓴다: "9/1–9/14 +1,234".
 */
export function followerDeltaLabel(points: FollowerPoint[], nowMs: number = Date.now()): string {
  if (points.length < 2) return '';
  const first = points[0];
  const last = points[points.length - 1];
  const delta = last.followerCount - first.followerCount;
  const sign = delta > 0 ? '+' : delta < 0 ? '-' : '±';
  const value = `${sign}${formatCount(Math.abs(delta))}`;
  const today = new Date(nowMs).setHours(0, 0, 0, 0);
  if (daysBetween(last.date, today) >= 2) {
    return `${shortDateLabel(first.date, nowMs)}–${shortDateLabel(last.date, nowMs)} ${value}`;
  }
  return `최근 ${daysBetween(first.date, last.date)}일 ${value}`;
}

export type ChartPoint = { x: number; y: number };

/**
 * 선 그래프 좌표 (오래된 → 최신 순 입력).
 *
 * 가로는 날짜에 비례한다 — 등간격이면 기록이 끊긴 구간이 하루처럼 그려져 급등으로
 * 보인다. 세로는 최소~최대만 담는다: 팔로워는 누적값이라 0부터 그리면 변화가
 * 안 보인다. 모든 값이 같으면 가운데 수평선.
 */
export function followerChartPoints(
  points: FollowerPoint[],
  size: { width: number; height: number; padding: number },
): ChartPoint[] {
  if (points.length === 0) return [];
  const { width, height, padding } = size;
  const counts = points.map((p) => p.followerCount);
  const min = Math.min(...counts);
  const range = Math.max(...counts) - min;
  const start = points[0].date;
  const span = points[points.length - 1].date - start;
  return points.map((p, i) => {
    const tx = span > 0 ? (p.date - start) / span : i / Math.max(points.length - 1, 1);
    const ty = range > 0 ? (p.followerCount - min) / range : 0.5;
    return {
      x: padding + (width - padding * 2) * tx,
      y: padding + (height - padding * 2) * (1 - ty),
    };
  });
}

/** 점들을 잇는 SVG 경로 ("M0 0 L10 5 …"). */
export const linePath = (points: ChartPoint[]): string =>
  points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
