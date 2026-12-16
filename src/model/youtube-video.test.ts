import { latestVideos, relativeTime, type YoutubeVideo } from './youtube-video';

describe('relativeTime', () => {
  const now = Date.UTC(2026, 11, 16, 12);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;

  it.each([
    [30_000, '방금 전'],
    [5 * minute, '5분 전'],
    [3 * hour, '3시간 전'],
    [day, '1일 전'],
    [7 * day, '7일 전'],
    [8 * day, '1주 전'],
    [31 * day, '1개월 전'],
    [366 * day, '1년 전'],
  ])('%d ms 전 → %s', (ago, label) => {
    expect(relativeTime(now - ago, now)).toBe(label);
  });

  it('게시 시각이 없으면 빈 문자열, 미래(시계 오차)면 방금 전', () => {
    expect(relativeTime(null, now)).toBe('');
    expect(relativeTime(now + hour, now)).toBe('방금 전');
  });
});

it('latestVideos는 여러 채널을 합쳐 최신순으로 자르고, 시각을 모르면 뒤로 보낸다', () => {
  const video = (videoId: string, publishedAt: number | null): YoutubeVideo => ({
    videoId,
    title: null,
    thumbnailUrl: '',
    channelTitle: null,
    publishedAt,
  });
  const lists = [[video('a', 30), video('b', null)], [], [video('c', 40), video('d', 10)]];
  expect(latestVideos(lists, 3).map((v) => v.videoId)).toEqual(['c', 'a', 'd']);
  expect(latestVideos(lists, 9).map((v) => v.videoId)).toEqual(['c', 'a', 'd', 'b']);
});
