import { parseChzzkOpenDate } from '@/utils/chzzk-date';
import { shortDateLabel } from '@/utils/date-label';
import { formatCount } from '@/utils/number-format';
import { millisOf, stringOrNull } from '@/utils/timestamp';

/**
 * 서버가 방송 종료 시 기록하는 지난 방송 세션
 * (`live_history/{memberKey}/sessions/{id}`). Flutter 앱의 `LiveSessionModel`.
 */
export type LiveSession = {
  liveTitle: string | null;
  liveCategoryValue: string | null;
  /** 방송 시작 시각 (epoch ms). */
  startedAt: number | null;
  /** 방송 종료 시각 (epoch ms) — 서버 폴링 관측의 근사값. */
  endedAt: number | null;
  /** 방송 중 최고 동시 시청자 수. */
  peakConcurrentUserCount: number | null;
};

export function parseLiveSession(json: Record<string, unknown>): LiveSession {
  const openDate = stringOrNull(json.openDate);
  const peak = json.peakConcurrentUserCount;
  return {
    liveTitle: stringOrNull(json.liveTitle),
    liveCategoryValue: stringOrNull(json.liveCategoryValue),
    // 서버가 저장한 절대 시각을 우선하고, 구버전 기록에는 없으므로 치지직
    // openDate(KST 문자열)로 폴백한다.
    startedAt:
      millisOf(json.startedAt) ??
      (openDate == null ? null : (parseChzzkOpenDate(openDate)?.getTime() ?? null)),
    endedAt: millisOf(json.endedAt),
    peakConcurrentUserCount: typeof peak === 'number' ? Math.trunc(peak) : null,
  };
}

/** 방송 길이 "3시간 12분" / "45분". 시각이 없거나 음수(시계 불일치)면 빈 문자열. */
export function durationLabel(session: LiveSession): string {
  if (session.startedAt == null || session.endedAt == null) return '';
  const diff = session.endedAt - session.startedAt;
  if (diff < 0) return '';
  const minutes = Math.floor(diff / 60_000);
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}시간 ${minutes % 60}분` : `${minutes}분`;
}

/** 방송 날짜 "8/23" (다른 해면 "25.8.23"). 시작 시각이 없으면 빈 문자열. */
export function sessionDateLabel(session: LiveSession, nowMs: number = Date.now()): string {
  return session.startedAt == null ? '' : shortDateLabel(session.startedAt, nowMs);
}

/** "최고 1,384명". 기록이 없으면 빈 문자열. */
export function peakViewerText(session: LiveSession): string {
  const count = session.peakConcurrentUserCount;
  return count == null ? '' : `최고 ${formatCount(count)}명`;
}

/** "2시간 전 종료". 종료 시각이 없으면 빈 문자열. */
export function endedAgoLabel(session: LiveSession, nowMs: number): string {
  if (session.endedAt == null) return '';
  const minutes = Math.floor((nowMs - session.endedAt) / 60_000);
  if (minutes >= 60) return `${Math.floor(minutes / 60)}시간 전 종료`;
  return minutes > 0 ? `${minutes}분 전 종료` : '방금 종료';
}
