/** YouTube 영상 한 건 (Flutter 앱의 `YouTubeVideoModel`). 기기에 JSON으로 저장되므로 날짜도 숫자로 둔다. */
export type YoutubeVideo = {
  videoId: string;
  title: string | null;
  thumbnailUrl: string;
  channelTitle: string | null;
  /** 게시 시각 (epoch ms). */
  publishedAt: number | null;
};

export const videoUrlOf = (videoId: string) => `https://www.youtube.com/watch?v=${videoId}`;

/** 채널의 전체 영상 목록 페이지. */
export const channelVideosUrlOf = (channelId: string) =>
  `https://www.youtube.com/channel/${channelId}/videos`;

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** 상대 시간 표시 ("3일 전", "2주 전"). 게시 시각을 모르면 빈 문자열. */
export function relativeTime(publishedAt: number | null, nowMs: number = Date.now()): string {
  if (publishedAt == null) return '';
  const diff = nowMs - publishedAt;
  const days = Math.floor(diff / DAY_MS);
  if (days > 365) return `${Math.floor(days / 365)}년 전`;
  if (days > 30) return `${Math.floor(days / 30)}개월 전`;
  if (days > 7) return `${Math.floor(days / 7)}주 전`;
  if (days > 0) return `${days}일 전`;
  const hours = Math.floor(diff / HOUR_MS);
  if (hours > 0) return `${hours}시간 전`;
  const minutes = Math.floor(diff / MINUTE_MS);
  return minutes > 0 ? `${minutes}분 전` : '방금 전';
}

/** 여러 채널의 목록을 합쳐 최신순으로 `max`개 고른다. 게시 시각을 모르면 맨 뒤. */
export const latestVideos = (lists: readonly YoutubeVideo[][], max: number): YoutubeVideo[] =>
  lists
    .flat()
    .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0))
    .slice(0, max);
