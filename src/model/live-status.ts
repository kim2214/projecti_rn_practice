import { parseChzzkOpenDate } from '@/utils/chzzk-date';
import { formatCount } from '@/utils/number-format';

/** 멤버 한 명의 라이브 상태 (Flutter 앱의 `LiveCheckModel`). */
export type LiveStatus = {
  liveTitle: string | null;
  /** 'OPEN'이면 방송 중. */
  status: string | null;
  concurrentUserCount: number | null;
  liveCategoryValue: string | null;
  /** 방송 시작 시각. 시간대 없는 KST 문자열이라 `parseChzzkOpenDate`로만 읽는다. */
  openDate: string | null;
  /**
   * 방송 썸네일 URL 템플릿 (`{type}` 자리에 가로 크기). 서버 집계에서만 오며
   * 치지직 직접 폴링 응답에는 없다.
   */
  liveImageUrl: string | null;
};

/** 비방송 상태. 조회에 실패했고 직전 값도 없는 멤버를 채울 때도 쓴다. */
export const CLOSED: LiveStatus = {
  liveTitle: null,
  status: 'CLOSE',
  concurrentUserCount: null,
  liveCategoryValue: null,
  openDate: null,
  liveImageUrl: null,
};

export const isLive = (status: LiveStatus | undefined): boolean => status?.status === 'OPEN';

/**
 * 치지직 응답의 `content` 객체를 읽는다.
 *
 * 타입이 어긋나면 던진다 — 비공식 API라 형식이 예고 없이 바뀔 수 있고, 조용히
 * null로 넘기면 "방송 없음"과 구분되지 않는다. 호출부(`chzzk.ts`)가 잡아서 기록한다.
 */
export function parseLiveStatus(json: unknown): LiveStatus {
  if (typeof json !== 'object' || json === null || Array.isArray(json)) {
    throw new TypeError('live status가 객체가 아니다');
  }
  const obj = json as Record<string, unknown>;
  const str = (key: string): string | null => {
    const value = obj[key];
    if (value == null) return null;
    if (typeof value !== 'string') throw new TypeError(`${key}가 문자열이 아니다`);
    return value;
  };
  const count = obj.concurrentUserCount;
  if (count != null && typeof count !== 'number') {
    throw new TypeError('concurrentUserCount가 숫자가 아니다');
  }
  return {
    liveTitle: str('liveTitle'),
    status: str('status'),
    concurrentUserCount: count == null ? null : Math.trunc(count),
    liveCategoryValue: str('liveCategoryValue'),
    openDate: str('openDate'),
    liveImageUrl: str('liveImageUrl'),
  };
}

const THUMBNAIL_BUCKET_MS = 10 * 60 * 1000;

/**
 * 카드용 썸네일 URL (가로 480). 템플릿이 없으면 null.
 * 같은 방송은 URL이 고정이고 CDN 이미지만 바뀌므로, 이미지 캐시가 첫 장면에
 * 머물지 않게 10분 단위 쿼리를 붙인다.
 */
export function thumbnailUrl(status: LiveStatus, nowMs: number = Date.now()): string | null {
  const template = status.liveImageUrl;
  if (template == null || !template.includes('{type}')) return null;
  const bucket = Math.floor(nowMs / THUMBNAIL_BUCKET_MS);
  return `${template.split('{type}').join('480')}?t=${bucket}`;
}

/** 방송 경과 시간 (예: "2시간 30분"). 알 수 없으면 빈 문자열. */
export function uptimeText(status: LiveStatus, nowMs: number = Date.now()): string {
  if (status.openDate == null) return '';
  const start = parseChzzkOpenDate(status.openDate);
  if (start == null) return '';
  const diff = nowMs - start.getTime();
  if (diff < 0) return '';
  const minutes = Math.floor(diff / 60_000);
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}시간 ${minutes % 60}분` : `${minutes}분`;
}

/** 시청자 수 표기 (예: "1,384명"). 값이 없으면 빈 문자열. */
export function viewerCountText(status: LiveStatus): string {
  return status.concurrentUserCount == null ? '' : `${formatCount(status.concurrentUserCount)}명`;
}
