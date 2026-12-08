import { GROUP_IDS, type GroupId } from '@/model/group';
import { CLOSED, isLive, type LiveStatus } from '@/model/live-status';
import { MEMBERS, type Member } from '@/model/member';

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
};

export const EMPTY_SNAPSHOT: LiveSnapshot = {
  statuses: { honeyz: {}, acaxia: {} },
  observedAt: {},
  unavailableGroups: [],
};

/**
 * 두 그룹 전원을 동시에 조회해 직전 현황(`previous`)과 합친 새 현황을 만든다.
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
 * 두 그룹을 합친 현재 방송 중 멤버 목록. 카탈로그를 돌며 key로 상태를 찾으므로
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
