// 피드 형식 변경이 가장 잘 터지는 지점이라 파싱과 재시도를 네트워크 없이 검증한다.
import { feedUrl, fetchChannelVideos, parseFeed } from './youtube';

const feed = (entries = '') => `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015"
      xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
  <title>채널 피드</title>
${entries}
</feed>`;

function entry({
  videoId = 'VIDEO_1' as string | null,
  title = '첫 번째 영상',
  published = '2026-07-18T10:00:00+00:00',
  thumbnail = true,
} = {}) {
  return `<entry>
    ${videoId == null ? '' : `<yt:videoId>${videoId}</yt:videoId>`}
    <title>${title}</title>
    <author><name>채널명</name><uri>https://youtube.com/channel/x</uri></author>
    <published>${published}</published>
    <media:group>
      ${thumbnail ? `<media:thumbnail url="https://i.ytimg.com/vi/${videoId}/hq720.jpg" width="480" height="360"/>` : ''}
    </media:group>
  </entry>`;
}

describe('parseFeed', () => {
  it('영상 하나짜리 피드의 모든 필드를 읽는다', () => {
    expect(parseFeed(feed(entry()))).toEqual([
      {
        videoId: 'VIDEO_1',
        title: '첫 번째 영상',
        thumbnailUrl: 'https://i.ytimg.com/vi/VIDEO_1/hq720.jpg',
        channelTitle: '채널명',
        publishedAt: Date.UTC(2026, 6, 18, 10),
      },
    ]);
  });

  it('피드 순서를 지키고 videoId가 없는 항목은 뺀다', () => {
    const xml = feed(entry({ videoId: 'A' }) + entry({ videoId: null }) + entry({ videoId: 'B' }));
    expect(parseFeed(xml).map((v) => v.videoId)).toEqual(['A', 'B']);
  });

  it('제목의 특수 문자를 풀고, 숫자뿐인 값도 문자열로 둔다', () => {
    const xml = feed(entry({ title: 'Q&amp;A &#39;질문&#39; &lt;1부&gt;' }) + entry({ videoId: '00123', title: '2026' }));
    const videos = parseFeed(xml);
    expect(videos[0].title).toBe("Q&A '질문' <1부>");
    expect(videos[1]).toMatchObject({ videoId: '00123', title: '2026' });
  });

  it('썸네일이 없으면 기본 주소, 날짜가 잘못되면 null', () => {
    const [video] = parseFeed(feed(entry({ videoId: 'V2', thumbnail: false, published: 'x' })));
    expect(video.thumbnailUrl).toBe('https://i.ytimg.com/vi/V2/hqdefault.jpg');
    expect(video.publishedAt).toBeNull();
  });

  it('영상이 없는 피드는 빈 목록, 피드가 아니면 던진다', () => {
    expect(parseFeed(feed())).toEqual([]);
    expect(() => parseFeed('<html><body>Error</body></html>')).toThrow();
  });
});

describe('fetchChannelVideos', () => {
  const ok = { status: 200, text: async () => feed(entry()) };
  const unavailable = { status: 503, text: async () => '' };

  it('일시적인 오류는 다시 시도해 복구한다', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValueOnce(unavailable)
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValue(ok);
    await expect(fetchChannelVideos('abc', { fetchFn, retryDelayMs: 0 })).resolves.toHaveLength(1);
    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(fetchFn.mock.calls[0][0]).toBe(feedUrl('abc'));
  });

  it('세 번 모두 실패하면 던진다', async () => {
    const fetchFn = jest.fn().mockResolvedValue(unavailable);
    await expect(fetchChannelVideos('abc', { fetchFn, retryDelayMs: 0 })).rejects.toThrow('503');
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });
});
