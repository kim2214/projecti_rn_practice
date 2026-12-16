import { durationLabel, endedAgoLabel, parseLiveSession, peakViewerText, sessionDateLabel } from './live-session';

const timestamp = (ms: number) => ({ toMillis: () => ms });

describe('parseLiveSession', () => {
  it('startedAt Timestamp를 우선하고 없으면 openDate(KST)로 폴백한다', () => {
    const withTimestamp = parseLiveSession({
      startedAt: timestamp(1000),
      openDate: '2026-08-23 20:00:00',
    });
    expect(withTimestamp.startedAt).toBe(1000);

    const legacy = parseLiveSession({ openDate: '2026-08-23 20:00:00' });
    expect(legacy.startedAt).toBe(Date.UTC(2026, 7, 23, 11));
  });

  it('타입이 틀린 필드는 없는 것으로 본다', () => {
    expect(parseLiveSession({ liveTitle: 1, endedAt: 'x', peakConcurrentUserCount: '9' })).toEqual({
      liveTitle: null,
      liveCategoryValue: null,
      startedAt: null,
      endedAt: null,
      peakConcurrentUserCount: null,
    });
  });
});

describe('표시 문구', () => {
  const base = parseLiveSession({});
  const hour = 3_600_000;

  it('방송 길이', () => {
    expect(durationLabel({ ...base, startedAt: 0, endedAt: 3 * hour + 12 * 60_000 })).toBe(
      '3시간 12분',
    );
    expect(durationLabel({ ...base, startedAt: 0, endedAt: 45 * 60_000 })).toBe('45분');
    expect(durationLabel({ ...base, startedAt: hour, endedAt: 0 })).toBe('');
    expect(durationLabel({ ...base, startedAt: 0 })).toBe('');
  });

  it('날짜와 최고 시청자', () => {
    const now = new Date(2026, 9, 1).getTime();
    expect(sessionDateLabel({ ...base, startedAt: new Date(2026, 7, 23).getTime() }, now)).toBe(
      '8/23',
    );
    expect(sessionDateLabel(base, now)).toBe('');
    expect(peakViewerText({ ...base, peakConcurrentUserCount: 1384 })).toBe('최고 1,384명');
    expect(peakViewerText(base)).toBe('');
  });
});

it('endedAgoLabel은 시간·분 단위로 줄이고, 1분 안쪽이나 시계 오차는 방금', () => {
  const ended = { ...parseLiveSession({}), endedAt: 0 };
  const minute = 60_000;
  expect(endedAgoLabel(ended, 125 * minute)).toBe('2시간 전 종료');
  expect(endedAgoLabel(ended, 59 * minute)).toBe('59분 전 종료');
  expect(endedAgoLabel(ended, 1000)).toBe('방금 종료');
  expect(endedAgoLabel(ended, -5 * minute)).toBe('방금 종료');
  expect(endedAgoLabel(parseLiveSession({}), 0)).toBe('');
});
