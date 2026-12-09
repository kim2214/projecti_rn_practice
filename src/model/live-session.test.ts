import { durationLabel, parseLiveSession, peakViewerText, sessionDateLabel } from './live-session';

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
