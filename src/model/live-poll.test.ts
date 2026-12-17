import {
  EMPTY_SNAPSHOT,
  endedTodaySessions,
  isAggregateStale,
  lastSessionsFromAggregate,
  liveMembersAcrossGroups,
  liveStatusesFromAggregate,
  mergeDirectPoll,
  pollAllGroups,
  refreshLive,
  snapshotFromAggregate,
  STATUS_MAX_AGE_MS,
  type LiveStatusMap,
} from './live-poll';
import { CLOSED, isLive, type LiveStatus } from './live-status';
import { MEMBERS } from './member';

const ALL_MEMBERS = Object.values(MEMBERS).flat();

const live = (over: { status?: string; viewers?: number | null } = {}): LiveStatus => ({
  ...CLOSED,
  status: over.status ?? 'CLOSE',
  concurrentUserCount: over.viewers ?? null,
});

// honeyz: [허니츄러스, 아야, 담유이, 디디디용, 오화요]
// acaxia: [포포포포, 비올레타 모네, 블레어 로즈, 하시요, 류시호]
// lymslt: [지유, 채린, 카야, 영영]

describe('liveMembersAcrossGroups', () => {
  const names = (honeyz: LiveStatusMap, acaxia: LiveStatusMap = {}) =>
    liveMembersAcrossGroups({ honeyz, acaxia, lymslt: {} }).map((e) => e.member.name);

  it('방송 중(OPEN)인 멤버만 포함하고 시청자 수 내림차순 정렬', () => {
    const result = liveMembersAcrossGroups({
      honeyz: {
        honeychurros: live({ status: 'OPEN', viewers: 100 }),
        damyui: live({ status: 'OPEN', viewers: 500 }),
      },
      acaxia: { popopopo: live({ status: 'OPEN', viewers: 300 }) },
      lymslt: { kaya: live({ status: 'OPEN', viewers: 200 }) },
    });

    expect(result.map((e) => e.member.name)).toEqual(['담유이', '포포포포', '카야', '허니츄러스']);
    expect(result.map((e) => e.member.group)).toEqual([
      'honeyz',
      'acaxia',
      'lymslt',
      'honeyz',
    ]);
  });

  it('폴링 전(빈 맵)이면 빈 목록', () => {
    expect(liveMembersAcrossGroups(EMPTY_SNAPSHOT.statuses)).toEqual([]);
  });

  it('CLOSE 상태가 섞여 있어도 OPEN만 포함', () => {
    expect(
      names({ honeychurros: live(), ayauke: live({ status: 'OPEN', viewers: 50 }) }),
    ).toEqual(['아야']);
  });

  it('시청자 수가 없으면 0으로 보아 뒤로 정렬', () => {
    expect(
      names({
        honeychurros: live({ status: 'OPEN', viewers: null }),
        ayauke: live({ status: 'OPEN', viewers: 50 }),
      }),
    ).toEqual(['아야', '허니츄러스']);
  });
});

describe('mergeDirectPoll (직접 폴링 실패 처리)', () => {
  const members = MEMBERS.honeyz;
  const now = Date.UTC(2026, 9, 29, 12);
  // 모든 멤버를 방금 확인한 상태 (직전 값 유지 대상)
  const fresh = Object.fromEntries(members.map((m) => [m.key, now]));
  const allNull: null[] = members.map(() => null);

  const merge = (
    results: (LiveStatus | null)[],
    previous: LiveStatusMap,
    observedAt: Record<string, number> = fresh,
  ) => mergeDirectPoll(members, results, previous, { observedAt, now });

  it('성공한 멤버는 새 값, 실패한 멤버는 직전 값 유지', () => {
    // 일시 오류로 방송 중인 멤버가 목록에서 사라졌다 나타나지 않게 한다.
    const previous = { ayauke: live({ status: 'OPEN', viewers: 50 }) };
    const results = [live({ status: 'OPEN', viewers: 10 }), null, live(), null, live()];

    const merged = merge(results, previous);
    expect(merged.allFailed).toBe(false);
    expect(isLive(merged.statuses.honeychurros)).toBe(true);
    expect(merged.statuses.ayauke.concurrentUserCount).toBe(50);
    // 실패했고 직전 값도 없으면 CLOSE
    expect(isLive(merged.statuses.ddddragon)).toBe(false);
    expect(Object.keys(merged.statuses)).toHaveLength(members.length);
  });

  it('전원 실패면 allFailed — 직전 값이 그대로 남는다', () => {
    const previous: LiveStatusMap = Object.fromEntries(members.map((m) => [m.key, live()]));
    previous.damyui = live({ status: 'OPEN', viewers: 7 });

    const merged = merge(allNull, previous);
    expect(merged.allFailed).toBe(true);
    expect(isLive(merged.statuses.damyui)).toBe(true);
  });

  it('첫 폴링부터 전원 실패면 전원 CLOSE + allFailed (확인 불가 표시용)', () => {
    const merged = merge(allNull, {}, {});
    expect(merged.allFailed).toBe(true);
    expect(Object.values(merged.statuses).some(isLive)).toBe(false);
    expect(Object.keys(merged.statuses)).toHaveLength(members.length);
  });

  it('하나라도 성공하면 allFailed가 아니다', () => {
    const results: (LiveStatus | null)[] = [...allNull];
    results[0] = live();
    expect(merge(results, {}).allFailed).toBe(false);
  });

  it('마지막 확인이 오래된 멤버의 직전 값은 CLOSE로 만료', () => {
    // 한 멤버만 계속 실패하면 끝난 방송이 "방송 중"으로 남지 않게 한다.
    const previous = {
      ayauke: live({ status: 'OPEN', viewers: 50 }),
      damyui: live({ status: 'OPEN', viewers: 7 }),
    };
    const observedAt = {
      ayauke: now - STATUS_MAX_AGE_MS - 1, // 기준을 막 넘김 → 만료
      damyui: now - STATUS_MAX_AGE_MS, // 기준 안 → 유지
    };

    const merged = merge(allNull, previous, observedAt);
    expect(isLive(merged.statuses.ayauke)).toBe(false);
    expect(isLive(merged.statuses.damyui)).toBe(true);
  });
});

describe('pollAllGroups', () => {
  const open = live({ status: 'OPEN', viewers: 1 });
  const idOf = (key: string) =>
    ALL_MEMBERS.find((m) => m.key === key)!.chzzkBroadcastId;

  it('전원을 조회해 그룹별로 채우고 성공한 멤버의 확인 시각을 남긴다', async () => {
    const snapshot = await pollAllGroups(
      async (id) => (id === idOf('ohwayo') ? open : id === idOf('ryushiho') ? null : CLOSED),
      EMPTY_SNAPSHOT,
      () => 1000,
    );

    expect(isLive(snapshot.statuses.honeyz.ohwayo)).toBe(true);
    expect(Object.keys(snapshot.statuses.acaxia)).toHaveLength(MEMBERS.acaxia.length);
    expect(snapshot.observedAt.ohwayo).toBe(1000);
    expect(snapshot.observedAt.ryushiho).toBeUndefined();
    expect(snapshot.unavailableGroups).toEqual([]);
  });

  it('한 그룹만 전원 실패하면 그 그룹만 확인 불가로 표시하고 직전 값을 유지한다', async () => {
    const acaxiaIds = new Set(MEMBERS.acaxia.map((m) => m.chzzkBroadcastId));
    const first = await pollAllGroups(
      async (id) => (id === idOf('popopopo') ? open : CLOSED),
      EMPTY_SNAPSHOT,
      () => 0,
    );
    const second = await pollAllGroups(
      async (id) => (acaxiaIds.has(id) ? null : CLOSED),
      first,
      () => 2 * 60 * 1000,
    );

    expect(second.unavailableGroups).toEqual(['acaxia']);
    expect(isLive(second.statuses.acaxia.popopopo)).toBe(true);
    // 직전 현황 객체는 건드리지 않는다 (쿼리 캐시에 들어 있는 값).
    expect(first.unavailableGroups).toEqual([]);
    expect(first.observedAt.honeychurros).toBe(0);

    // 계속 실패해 기준(5분)을 넘기면 CLOSE로 만료한다.
    const third = await pollAllGroups(async () => null, second, () => STATUS_MAX_AGE_MS + 1);
    expect(isLive(third.statuses.acaxia.popopopo)).toBe(false);
    expect(third.unavailableGroups).toEqual(['honeyz', 'acaxia', 'lymslt']);
  });
});

describe('서버 집계 문서', () => {
  const timestamp = (ms: number) => ({ toMillis: () => ms });
  const now = Date.UTC(2026, 9, 29, 12);
  // 서버는 매 주기 전원을 기록한다.
  const fullMembers = () =>
    Object.fromEntries(
      ALL_MEMBERS.map((m) => [m.key, { status: 'CLOSE' }]),
    ) as Record<string, unknown>;

  it('isAggregateStale: Timestamp가 기준보다 오래되면 true, Timestamp가 아니면 false', () => {
    expect(isAggregateStale(timestamp(now - STATUS_MAX_AGE_MS - 1), now)).toBe(true);
    expect(isAggregateStale(timestamp(now - STATUS_MAX_AGE_MS), now)).toBe(false);
    expect(isAggregateStale(undefined, now)).toBe(false);
    expect(isAggregateStale('2026-10-29', now)).toBe(false);
  });

  it('key로 매칭해 상태를 읽고, 형식이 틀린 멤버는 뺀다', () => {
    const members = fullMembers();
    members.damyui = {
      status: 'OPEN',
      liveTitle: '방송',
      concurrentUserCount: 7,
      liveImageUrl: 'https://cdn/{type}.jpg',
    };
    members.ayauke = 'OPEN'; // 형식 오류
    members.unknown = { status: 'OPEN' }; // 카탈로그에 없는 멤버

    const statuses = liveStatusesFromAggregate(members)!;
    expect(isLive(statuses.honeyz.damyui)).toBe(true);
    expect(statuses.honeyz.damyui.liveImageUrl).toBe('https://cdn/{type}.jpg');
    expect(statuses.honeyz.ayauke).toBeUndefined();
    expect(Object.keys(statuses.acaxia)).toHaveLength(MEMBERS.acaxia.length);
  });

  it('한 그룹이라도 비면 null (직접 조회로 폴백)', () => {
    const withoutLymslt = fullMembers();
    for (const m of MEMBERS.lymslt) delete withoutLymslt[m.key];
    expect(liveStatusesFromAggregate(withoutLymslt)).toBeNull();
    expect(liveStatusesFromAggregate({})).toBeNull();
    expect(liveStatusesFromAggregate(undefined)).toBeNull();
  });

  it('snapshotFromAggregate: 신선하면 전원 확인 시각을 찍고, 없거나 오래되면 null', () => {
    const fresh = snapshotFromAggregate({ updatedAt: timestamp(now), members: fullMembers() }, now);
    expect(fresh?.source).toBe('server');
    expect(fresh?.unavailableGroups).toEqual([]);
    expect(fresh?.observedAt.ryushiho).toBe(now);

    const stale = { updatedAt: timestamp(now - STATUS_MAX_AGE_MS - 1), members: fullMembers() };
    expect(snapshotFromAggregate(stale, now)).toBeNull();
    expect(snapshotFromAggregate(null, now)).toBeNull();
  });

  describe('refreshLive', () => {
    const open = live({ status: 'OPEN', viewers: 3 });

    it('집계가 신선하면 치지직을 조회하지 않는다', async () => {
      const fetchLiveStatus = jest.fn(async () => open);
      const snapshot = await refreshLive({
        fetchAggregate: async () => ({ updatedAt: timestamp(now), members: fullMembers() }),
        fetchLiveStatus,
        previous: EMPTY_SNAPSHOT,
        clock: () => now,
      });
      expect(snapshot.source).toBe('server');
      expect(fetchLiveStatus).not.toHaveBeenCalled();
    });

    it('집계가 없거나 읽기에 실패하면 직접 조회로 폴백한다', async () => {
      const failures = [
        async () => null,
        async () => {
          throw new Error('unavailable');
        },
      ];
      for (const fetchAggregate of failures) {
        const snapshot = await refreshLive({
          fetchAggregate,
          fetchLiveStatus: async () => open,
          previous: EMPTY_SNAPSHOT,
          clock: () => now,
        });
        expect(snapshot.source).toBe('direct');
        expect(isLive(snapshot.statuses.acaxia.hasiyo)).toBe(true);
      }
    });
  });
});

describe('오늘 방송했어요', () => {
  const now = new Date(2026, 7, 28, 22).getTime();
  const endedAt = (day: number, hour: number) => ({
    endedAt: { toMillis: () => new Date(2026, 7, day, hour).getTime() },
  });

  it('집계의 lastSessions를 읽고, 없거나 형식이 다르면 뺀다', () => {
    const parsed = lastSessionsFromAggregate({ damyui: endedAt(28, 21), weird: 'x' });
    expect(Object.keys(parsed)).toEqual(['damyui']);
    expect(lastSessionsFromAggregate(null)).toEqual({});
    expect(lastSessionsFromAggregate('x')).toEqual({});
  });

  it('오늘 끝난 방송만 최신순으로, 다시 방송 중이거나 다른 그룹이면 뺀다', () => {
    const snapshot = {
      ...EMPTY_SNAPSHOT,
      statuses: { honeyz: { honeychurros: live({ status: 'OPEN' }) }, acaxia: {}, lymslt: {} },
      lastSessions: lastSessionsFromAggregate({
        ayauke: endedAt(28, 15),
        damyui: endedAt(28, 21),
        ohwayo: endedAt(27, 23), // 어제
        honeychurros: endedAt(28, 12), // 다시 방송 중
        popopopo: endedAt(28, 20), // 다른 그룹
        ddddragon: {}, // 종료 시각 없음
      }),
    };
    const names = endedTodaySessions('honeyz', snapshot, now).map((e) => e.member.name);
    expect(names).toEqual(['담유이', '아야']);
  });

  it('직접 조회로 폴백해도 전에 받은 기록을 유지한다', async () => {
    const lastSessions = lastSessionsFromAggregate({ damyui: endedAt(28, 21) });
    const next = await pollAllGroups(async () => CLOSED, { ...EMPTY_SNAPSHOT, lastSessions });
    expect(next.lastSessions).toBe(lastSessions);
  });
});
