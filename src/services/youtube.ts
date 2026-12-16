import { XMLParser } from 'fast-xml-parser';

import type { YoutubeVideo } from '@/model/youtube-video';
import { isRecord, stringOrNull } from '@/utils/timestamp';

/**
 * YouTube 공식 RSS 피드로 채널의 최신 영상 15개를 읽는다 (API 키 불필요).
 * Flutter 앱의 `lib/services/youtube_service.dart`.
 */

export const feedUrl = (channelId: string) =>
  `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;

const REQUEST_TIMEOUT_MS = 8000;
const RETRIES = 2;
const RETRY_BASE_DELAY_MS = 300;

/** 서비스가 쓰는 `fetch`의 최소 모양. 테스트에서 가짜를 넣기 쉽게 좁혀 둔다. */
export type FeedFetch = (
  url: string,
  init: { signal: AbortSignal },
) => Promise<{ status: number; text: () => Promise<string> }>;

// RN(Hermes)에는 DOMParser가 없어 순수 JS 파서를 쓴다.
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  // "2026" 같은 제목이나 숫자로만 된 영상 ID가 숫자로 바뀌지 않게 한다.
  parseTagValue: false,
  // 제목의 `&#39;` 같은 숫자 참조도 글자로 푼다.
  htmlEntities: true,
  // 영상이 하나뿐이어도 배열로 받는다.
  isArray: (name) => name === 'entry',
});

/** 피드 XML → 영상 목록. videoId가 없는 항목은 뺀다. 피드가 아닌 응답이면 던진다. */
export function parseFeed(xml: string): YoutubeVideo[] {
  const root: unknown = parser.parse(xml);
  if (!isRecord(root) || !('feed' in root)) throw new TypeError('YouTube 피드 형식이 아니다');
  const entries = isRecord(root.feed) && Array.isArray(root.feed.entry) ? root.feed.entry : [];
  return entries.flatMap((entry: unknown) => {
    const video = isRecord(entry) ? parseEntry(entry) : null;
    return video ? [video] : [];
  });
}

function parseEntry(entry: Record<string, unknown>): YoutubeVideo | null {
  const videoId = stringOrNull(entry['yt:videoId']);
  if (!videoId) return null;
  const media = isRecord(entry['media:group']) ? entry['media:group'] : {};
  const thumbnail = isRecord(media['media:thumbnail']) ? media['media:thumbnail'] : {};
  const author = isRecord(entry.author) ? entry.author : {};
  const published = Date.parse(stringOrNull(entry.published) ?? '');
  return {
    videoId,
    title: stringOrNull(entry.title),
    // 피드에 썸네일이 빠지면 영상 ID로 기본 썸네일 주소를 만든다.
    thumbnailUrl:
      stringOrNull(thumbnail['@url']) || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    channelTitle: stringOrNull(author.name),
    publishedAt: Number.isNaN(published) ? null : published,
  };
}

async function requestFeed(channelId: string, fetchFn: FeedFetch, timeoutMs: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // User-Agent를 따로 붙이지 않는다 — 이 피드는 모바일 UA에 404를 주는 경우가 있다.
    const response = await fetchFn(feedUrl(channelId), { signal: controller.signal });
    if (response.status !== 200) throw new Error(`YouTube feed HTTP ${response.status}`);
    return parseFeed(await response.text());
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 채널의 최신 영상. 피드는 정상 채널에도 간헐적으로 404·5xx를 주므로
 * 300ms → 600ms 간격으로 두 번까지 다시 시도하고, 그래도 안 되면 던진다.
 */
export async function fetchChannelVideos(
  channelId: string,
  options: { fetchFn?: FeedFetch; timeoutMs?: number; retryDelayMs?: number } = {},
): Promise<YoutubeVideo[]> {
  const {
    fetchFn = (url, init) => fetch(url, init),
    timeoutMs = REQUEST_TIMEOUT_MS,
    retryDelayMs = RETRY_BASE_DELAY_MS,
  } = options;

  for (let attempt = 0; ; attempt++) {
    try {
      return await requestFeed(channelId, fetchFn, timeoutMs);
    } catch (error) {
      if (attempt >= RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs * 2 ** attempt));
    }
  }
}
