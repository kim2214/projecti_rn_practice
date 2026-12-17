import { GROUP_IDS, type GroupId } from '@/model/group';
import { parseLiveSession, type LiveSession } from '@/model/live-session';
import { CLOSED, isLive, parseLiveStatus, type LiveStatus } from '@/model/live-status';
import { MEMBERS, type Member } from '@/model/member';
import { isRecord, millisOf } from '@/utils/timestamp';

/** `member.key` → 라이브 상태. 맵에 없는 멤버는 비방송으로 다룬다. */
export type LiveStatusMap = Record<string, LiveStatus>;

/**
 * 조회에 실패한 멤버의 직전 값을 믿는 최대 시간. 2분 폴링이 두 번 실패할 때까지는
 * 유지하고, 그보다 오래 실패하면 CLOSE로 만료한다.
 */
export const STATUS_MAX_AGE_MS = 5 * 60 * 1000;

/**
 * 직접 폴링 결과(`results`, 실패는 null)를 기존 값(`previous`)과 합친다.
 *
 * 실패한 멤버는 직전 값을 유지하고(일시 오류로 방송 중인 멤버가 사라졌다 나타나지
 * 않게), 직전 값이 없거나 마지막 확인(`observedAt`)이 오래됐으면 CLOSE로 채운다 —
 * 한 멤버만 계속 실패할 때 끝난 방송이 "방송 중"으로 남지 않는다.
 * 전원 실패 여부는 `allFailed`로 알려 화면이 "확인 불가"를 표시하게 한다.
 */
export function mergeDirectPoll(
  members: readonly Member[],
  results: readonly (LiveStatus | null)[],
  previous: LiveStatusMap,
  { observedAt, now }: { observedAt: Record<string, number>; now: number },
): { statuses: LiveStatusMap; allFailed: boolean } {
  const carried = (key: string): LiveStatus | undefined => {
    const at = observedAt[key];
    if (at == null || now - at > STATUS_MAX_AGE_MS) return undefined;
    return previous[key];
  };
  const statuses: LiveStatusMap = {};
  members.forEach((member, i) => {
    statuses[member.key] = results[i] ?? carried(member.key) ?? CLOSED;
  });
  return { statuses, allFailed: results.every((r) => r == null) };
}

/** 한 번의 폴링이 끝난 뒤의 전체 라이브 현황. */
export type LiveSnapshot = {
  statuses: Record<GroupId, LiveStatusMap>;
  /** 멤버별로 조회에 마지막으로 성공한 시각 (epoch ms). */
  observedAt: Record<string, number>;
  /**
   * 이번 폴링에서 전원 조회에 실패한 그룹 (오프라인 등). 이때 전원 CLOSE를
   * "방송 없음"으로 단정하지 않도록 화면이 따로 안내한다.
   */
  unavailableGroups: GroupId[];
  /** 이 현황을 어디서 얻었는지 — 서버 집계 문서인지, 치지직 직접 조회인지. */
  source: 'server' | 'direct';
  /**
   * 멤버별 마지막 방송 (최근 48시간). 서버 집계에만 있어, 직접 조회로 폴백한 동안에는
   * 전에 받은 값을 유지한다.
   */
  lastSessions: Record<string, LiveSession>;
};

const emptyStatuses = (): Record<GroupId, LiveStatusMap> => ({
  honeyz: {},
  acaxia: {},
  lymslt: {},
});

export const EMPTY_SNAPSHOT: LiveSnapshot = {
  statuses: emptyStatuses(),
  observedAt: {},
  unavailableGroups: [],
  source: 'direct',
  lastSessions: {},
};

/**
 * 모든 그룹 전원을 동시에 조회해 직전 현황(`previous`)과 합친 새 현황을 만든다.
 * 직전 현황을 고치지 않고 새 객체를 돌려주므로 그대로 쿼리 캐시에 넣을 수 있다.
 */
export async function pollAllGroups(
  fetchLiveStatus: (broadcastId: string) => Promise<LiveStatus | null>,
  previous: LiveSnapshot,
  clock: () => number = Date.now,
): Promise<LiveSnapshot> {
  const polled = await Promise.all(
    GROUP_IDS.map(async (group) => ({
      group,
      results: await Promise.all(MEMBERS[group].map((m) => fetchLiveStatus(m.chzzkBroadcastId))),
    })),
  );

  const now = clock();
  const observedAt = { ...previous.observedAt };
  for (const { group, results } of polled) {
    MEMBERS[group].forEach((member, i) => {
      if (results[i] != null) observedAt[member.key] = now;
    });
  }

  const next: LiveSnapshot = {
    statuses: { ...previous.statuses },
    observedAt,
    unavailableGroups: [],
    source: 'direct',
    lastSessions: previous.lastSessions,
  };
  for (const { group, results } of polled) {
    const merged = mergeDirectPoll(MEMBERS[group], results, previous.statuses[group], {
      observedAt,
      now,
    });
    next.statuses[group] = merged.statuses;
    if (merged.allFailed) next.unavailableGroups.push(group);
  }
  return next;
}

/** 통합 LIVE 카드 하나에 필요한 정보. */
export type LiveMemberEntry = { member: Member; status: LiveStatus };

/**
 * 모든 그룹을 합친 현재 방송 중 멤버 목록. 카탈로그를 돌며 key로 상태를 찾으므로
 * 멤버 추가·순서 변경에도 어긋나지 않는다. 시청자 수 내림차순(없으면 0으로 보아 뒤로).
 */
export function liveMembersAcrossGroups(
  statuses: Record<GroupId, LiveStatusMap>,
): LiveMemberEntry[] {
  const entries: LiveMemberEntry[] = [];
  for (const group of GROUP_IDS) {
    for (const member of MEMBERS[group]) {
      const status = statuses[group][member.key];
      if (status && isLive(status)) entries.push({ member, status });
    }
  }
  return entries.sort(
    (a, b) => (b.status.concurrentUserCount ?? 0) - (a.status.concurrentUserCount ?? 0),
  );
}

/**
 * 서버 집계 문서(`live_status/current`)가 오래됐는지. `updatedAt`이 Timestamp이고
 * 지금과의 차이가 `maxAgeMs`를 넘으면 true (= 서버 폴링 중단 의심 → 직접 조회로 폴백).
 * Timestamp가 아니면(누락·형식 오류) "오래되지 않음"으로 본다 — 원본과 같은 판정.
 */
export function isAggregateStale(
  updatedAt: unknown,
  nowMs: number,
  maxAgeMs: number = STATUS_MAX_AGE_MS,
): boolean {
  const at = millisOf(updatedAt);
  return at != null && nowMs - at > maxAgeMs;
}

/**
 * 서버 집계의 `members`(멤버 key → 상태)를 그룹별 상태 맵으로 바꾼다.
 *
 * 문서에 없거나 형식이 맞지 않는 멤버는 넣지 않는다(없음 = 비방송). 어느 한
 * 그룹이라도 비면 null — 정상 집계는 서버가 매번 전원을 기록하므로, 빈 그룹은
 * 문서 초기화·형식 오류로 보고 직접 조회로 폴백한다.
 */
export function liveStatusesFromAggregate(members: unknown): Record<GroupId, LiveStatusMap> | null {
  if (!isRecord(members)) return null;
  const statuses = emptyStatuses();
  for (const group of GROUP_IDS) {
    for (const member of MEMBERS[group]) {
      try {
        statuses[group][member.key] = parseLiveStatus(members[member.key]);
      } catch {
        // 이 멤버만 건너뛴다.
      }
    }
    if (Object.keys(statuses[group]).length === 0) return null;
  }
  return statuses;
}

/** 집계의 `lastSessions`(멤버 key → 세션). 필드가 없거나 형식이 다른 항목은 뺀다. */
export function lastSessionsFromAggregate(raw: unknown): Record<string, LiveSession> {
  if (!isRecord(raw)) return {};
  const sessions: Record<string, LiveSession> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (isRecord(value)) sessions[key] = parseLiveSession(value);
  }
  return sessions;
}

/**
 * 오늘(기기 로컬 날짜) 방송을 마친 그룹 멤버를 방금 끝난 순으로 돌려준다.
 * 이미 다시 방송 중이면 "지금 방송 중"에 나오므로 뺀다.
 */
export function endedTodaySessions(
  group: GroupId,
  snapshot: LiveSnapshot,
  nowMs: number,
): { member: Member; session: LiveSession }[] {
  const today = new Date(nowMs).toDateString();
  return MEMBERS[group]
    .flatMap((member) => {
      const session = snapshot.lastSessions[member.key];
      if (session?.endedAt == null || new Date(session.endedAt).toDateString() !== today) return [];
      return isLive(snapshot.statuses[group][member.key]) ? [] : [{ member, session }];
    })
    .sort((a, b) => (b.session.endedAt ?? 0) - (a.session.endedAt ?? 0));
}

/**
 * 서버 집계 문서로 현황을 만든다. 문서가 없거나 오래됐거나 비었으면 null —
 * 호출부가 치지직 직접 조회로 폴백한다.
 */
export function snapshotFromAggregate(data: unknown, nowMs: number): LiveSnapshot | null {
  if (!isRecord(data) || isAggregateStale(data.updatedAt, nowMs)) return null;
  const statuses = liveStatusesFromAggregate(data.members);
  if (statuses == null) return null;
  // 집계에 없는 멤버도 "비방송"으로 확인된 것이므로 전원의 확인 시각을 찍는다.
  const observedAt: Record<string, number> = {};
  for (const group of GROUP_IDS) {
    for (const member of MEMBERS[group]) observedAt[member.key] = nowMs;
  }
  return {
    statuses,
    observedAt,
    unavailableGroups: [],
    source: 'server',
    lastSessions: lastSessionsFromAggregate(data.lastSessions),
  };
}

/**
 * 라이브 현황을 한 번 갱신한다: 서버 집계 문서를 먼저 읽고, 쓸 수 없으면
 * (없음·오래됨·읽기 실패) 치지직을 직접 조회한다.
 *
 * 서버 집계를 쓰면 기기마다 멤버 수만큼 나가던 치지직 요청이 Firestore 읽기
 * 한 번으로 줄고, 직접 조회에는 없는 방송 썸네일도 함께 온다.
 */
export async function refreshLive(options: {
  fetchAggregate: () => Promise<unknown>;
  fetchLiveStatus: (broadcastId: string) => Promise<LiveStatus | null>;
  previous: LiveSnapshot;
  clock?: () => number;
}): Promise<LiveSnapshot> {
  const { fetchAggregate, fetchLiveStatus, previous, clock = Date.now } = options;
  try {
    const fromServer = snapshotFromAggregate(await fetchAggregate(), clock());
    if (fromServer != null) return fromServer;
  } catch {
    // 일시적 오류는 조용히 폴백한다 (직접 조회가 남아 있다).
  }
  return pollAllGroups(fetchLiveStatus, previous, clock);
}
