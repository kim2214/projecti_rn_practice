// 파싱·에러 정책 단위 테스트. 가짜 fetch로 응답을 흉내 내고, 오류 기록은 배열에
// 모아 "무엇을 기록하는가"를 검증한다.
import { isLive } from '@/model/live-status';

import { createChzzkService, liveStatusUrl, type FetchLike } from './chzzk';

describe('ChzzkService.fetchLiveStatus', () => {
  let reported: string[];

  const serviceWith = (fetchFn: FetchLike, timeoutMs?: number) =>
    createChzzkService({ fetchFn, timeoutMs, reportError: (_, reason) => reported.push(reason) });

  const respond = (body: unknown, status = 200) => ({
    status,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  });

  beforeEach(() => {
    reported = [];
  });

  it('정상 응답이면 content를 파싱하고 아무것도 기록하지 않는다', async () => {
    const service = serviceWith(async (url) => {
      expect(url).toBe(liveStatusUrl('abc'));
      return respond({
        content: { status: 'OPEN', liveTitle: '한글 제목', concurrentUserCount: 123 },
      });
    });

    const status = await service.fetchLiveStatus('abc');
    expect(isLive(status ?? undefined)).toBe(true);
    expect(status?.liveTitle).toBe('한글 제목');
    expect(status?.concurrentUserCount).toBe(123);
    expect(reported).toEqual([]);
  });

  it('content가 null이면 CLOSE(실패 아님) + 채널당 한 번만 기록', async () => {
    const service = serviceWith(async () => respond({ content: null }));

    const first = await service.fetchLiveStatus('abc');
    const second = await service.fetchLiveStatus('abc');
    await service.fetchLiveStatus('other');

    expect(first).not.toBeNull();
    expect(isLive(first ?? undefined)).toBe(false);
    expect(isLive(second ?? undefined)).toBe(false);
    // 'abc' 1회 + 'other' 1회
    expect(reported).toHaveLength(2);
    expect(reported[0]).toContain('content 없음');
  });

  it('HTTP 비정상 응답은 실패(null) + 계약 변경으로 기록', async () => {
    const service = serviceWith(async () => respond('', 500));

    expect(await service.fetchLiveStatus('abc')).toBeNull();
    expect(reported).toEqual([expect.stringContaining('비정상 응답')]);
  });

  it('형식이 바뀐 응답(파싱 실패)은 실패(null) + 기록', async () => {
    for (const body of ['<html>', '[]', { content: { status: 1 } }, { content: 'OPEN' }]) {
      reported = [];
      const service = serviceWith(async () => respond(body));
      expect(await service.fetchLiveStatus('abc')).toBeNull();
      expect(reported).toEqual([expect.stringContaining('파싱 실패')]);
    }
  });

  it('일시적 연결 오류는 실패(null)지만 기록하지 않는다 (노이즈)', async () => {
    const failures: FetchLike[] = [
      async () => {
        throw new TypeError('Network request failed');
      },
      // 본문을 받다가 끊긴 경우
      async () => ({
        status: 200,
        text: async () => {
          throw new Error('connection reset');
        },
      }),
    ];
    for (const fetchFn of failures) {
      expect(await serviceWith(fetchFn).fetchLiveStatus('abc')).toBeNull();
    }
    expect(reported).toEqual([]);
  });

  it('타임아웃은 실패(null)지만 기록하지 않고, 요청을 끊는다', async () => {
    let aborted = false;
    const service = serviceWith((_, { signal }) => {
      signal.addEventListener('abort', () => {
        aborted = true;
      });
      return new Promise(() => {}); // 끝나지 않는 요청
    }, 10);

    expect(await service.fetchLiveStatus('abc')).toBeNull();
    expect(aborted).toBe(true);
    expect(reported).toEqual([]);
  });
});
