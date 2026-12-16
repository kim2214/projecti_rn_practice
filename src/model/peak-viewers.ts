import type { LiveSession } from '@/model/live-session';
import { formatCount } from '@/utils/number-format';

/** 최고 동시 시청자 수가 있는 세션. */
export type PeakSession = LiveSession & { peakConcurrentUserCount: number };

/**
 * 차트에 그릴 세션만 골라 오래된 → 최신 순으로 돌려준다 (최신순 입력, 최대 `max`개).
 * 시청자 수가 없는 세션은 빈 막대 대신 뺀다.
 */
export const peakSessions = (sessions: LiveSession[], max = 10): PeakSession[] =>
  sessions
    .filter((s): s is PeakSession => s.peakConcurrentUserCount != null)
    .slice(0, max)
    .reverse();

/** "평균 1,234명". 세션이 없으면 빈 문자열. */
export function averagePeakLabel(sessions: PeakSession[]): string {
  if (sessions.length === 0) return '';
  const sum = sessions.reduce((total, s) => total + s.peakConcurrentUserCount, 0);
  return `평균 ${formatCount(Math.floor(sum / sessions.length))}명`;
}
