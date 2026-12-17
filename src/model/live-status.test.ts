import {
  CLOSED,
  isLive,
  parseLiveStatus,
  thumbnailUrl,
  uptimeText,
  viewerCountText,
  type LiveStatus,
} from './live-status';

const status = (over: Partial<LiveStatus>): LiveStatus => ({ ...CLOSED, ...over });

describe('parseLiveStatus', () => {
  it('필드를 읽고 없는 값은 null로 둔다', () => {
    const s = parseLiveStatus({ status: 'OPEN', liveTitle: '제목', concurrentUserCount: 12.0 });
    expect(isLive(s)).toBe(true);
    expect(s).toEqual({
      status: 'OPEN',
      liveTitle: '제목',
      concurrentUserCount: 12,
      liveCategoryValue: null,
      openDate: null,
      liveImageUrl: null,
    });
  });

  it('타입이 어긋나면 던진다 (형식 변경 신호)', () => {
    expect(() => parseLiveStatus({ status: 1 })).toThrow(TypeError);
    expect(() => parseLiveStatus({ concurrentUserCount: '12' })).toThrow(TypeError);
    expect(() => parseLiveStatus('OPEN')).toThrow(TypeError);
    expect(() => parseLiveStatus([])).toThrow(TypeError);
  });

  it('상태가 없으면 방송 중이 아니다', () => {
    expect(isLive(undefined)).toBe(false);
    expect(isLive(CLOSED)).toBe(false);
  });
});

describe('thumbnailUrl', () => {
  const tenMinutes = 10 * 60 * 1000;
  const now = tenMinutes * 7 + 1;

  it('{type}을 480으로 치환하고 10분 단위 캐시 버스터를 붙인다', () => {
    const s = status({ status: 'OPEN', liveImageUrl: 'https://cdn/a/image_{type}.jpg' });
    expect(thumbnailUrl(s, now)).toBe('https://cdn/a/image_480.jpg?t=7');
    // 같은 10분 안에서는 URL이 같아 이미지 캐시가 재사용된다.
    expect(thumbnailUrl(s, now + 9 * 60 * 1000)).toBe('https://cdn/a/image_480.jpg?t=7');
    expect(thumbnailUrl(s, now + tenMinutes)).toBe('https://cdn/a/image_480.jpg?t=8');
  });

  it('템플릿이 없거나(직접 폴링) 자리표시자가 없으면 null', () => {
    expect(thumbnailUrl(status({ status: 'OPEN' }), 0)).toBeNull();
    expect(thumbnailUrl(status({ status: 'OPEN', liveImageUrl: 'https://cdn/a.jpg' }), 0)).toBeNull();
  });
});

describe('uptimeText', () => {
  // openDate는 KST 벽시계 — now는 절대 시각으로 줘서 기기 타임존과 무관하게 검증.
  const s = status({ openDate: '2026-08-23 20:00:00' });

  it('KST 시작 시각 기준 경과 시간', () => {
    expect(uptimeText(s, Date.UTC(2026, 7, 23, 13, 30))).toBe('2시간 30분');
    expect(uptimeText(s, Date.UTC(2026, 7, 23, 11, 45))).toBe('45분');
  });

  it('시작 전(시계 불일치)이거나 시작 시각을 모르면 빈 문자열', () => {
    expect(uptimeText(s, Date.UTC(2026, 7, 23, 10, 59))).toBe('');
    expect(uptimeText(status({}), Date.UTC(2026, 7, 23, 13))).toBe('');
    expect(uptimeText(status({ openDate: 'not-a-date' }), Date.UTC(2026, 7, 23, 13))).toBe('');
  });
});

describe('viewerCountText', () => {
  it('천 단위 쉼표 + "명", 값이 없으면 빈 문자열', () => {
    expect(viewerCountText(status({ concurrentUserCount: 1384 }))).toBe('1,384명');
    expect(viewerCountText(status({ concurrentUserCount: 0 }))).toBe('0명');
    expect(viewerCountText(status({}))).toBe('');
  });
});
