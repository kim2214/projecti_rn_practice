import { useQuery } from '@tanstack/react-query';

import { parseFollowerPoint } from '@/model/follower-trend';
import { GROUPS, type GroupId } from '@/model/group';
import { parseLiveSession } from '@/model/live-session';
import { MEMBERS } from '@/model/member';
import { parseSchedule, type Schedule } from '@/model/schedule';
import { parseStreamer, type Streamer } from '@/model/streamer';
import {
  fetchDocsByKey,
  fetchFollowerDocs,
  fetchRecentSessionDocs,
  type DocData,
} from '@/services/firestore';

/** 프로필(생일·SNS 링크)은 거의 바뀌지 않아 길게 믿는다. */
const STREAMER_MAX_AGE_MS = 60 * 60 * 1000;
/** 앱이 며칠씩 켜져 있어도 지난 주 스케줄이 남지 않게 짧게 믿는다. */
const SCHEDULE_MAX_AGE_MS = 10 * 60 * 1000;
/** 지난 방송은 방송이 끝날 때만 바뀐다. */
const SESSIONS_MAX_AGE_MS = 10 * 60 * 1000;
/** 팔로워 수는 서버가 하루 한 번 기록한다. */
const FOLLOWERS_MAX_AGE_MS = 10 * 60 * 1000;

type ByKey<T> = { byKey: Record<string, T>; fromCache: boolean };

/**
 * 그룹 컬렉션을 읽어 `member.key` → 모델 맵으로 만든다. 카탈로그를 기준으로
 * 맞추므로 문서가 없는 멤버는 맵에 없을 뿐이고, 화면은 카탈로그 순서로 그린다.
 */
async function loadByKey<T>(
  group: GroupId,
  collectionName: string,
  parse: (json: DocData) => T,
): Promise<ByKey<T>> {
  const { docs, fromCache } = await fetchDocsByKey(collectionName);
  const byKey: Record<string, T> = {};
  for (const member of MEMBERS[group]) {
    const json = docs[member.key];
    if (json != null) byKey[member.key] = parse(json);
  }
  return { byKey, fromCache };
}

/**
 * 오프라인 캐시로 받은 결과는 바로 오래된 것으로 친다 — 그래야 네트워크가
 * 돌아왔을 때 다시 읽는다. 서버에서 읽었으면 `maxAgeMs` 동안 다시 읽지 않는다.
 */
const freshUnlessCached =
  (maxAgeMs: number) =>
  (q: { state: { data?: { fromCache: boolean } } }) =>
    q.state.data?.fromCache ? 0 : maxAgeMs;

/**
 * Firestore가 자체 오프라인 캐시로 답하므로 연결 여부와 상관없이 실행한다. 그러면 재연결
 * 때의 재조회가 기본으로 꺼지므로 다시 켠다 (오래된 값만 다시 읽는다).
 */
const OFFLINE_OK = { networkMode: 'always', refetchOnReconnect: true } as const;

/** 그룹의 멤버 프로필. 조회에 실패해도 전에 받은 값은 `data`에 남는다. */
export function useStreamers(group: GroupId) {
  return useQuery<ByKey<Streamer>>({
    queryKey: ['streamers', group],
    queryFn: () => loadByKey(group, GROUPS[group].id, parseStreamer),
    staleTime: freshUnlessCached(STREAMER_MAX_AGE_MS),
    ...OFFLINE_OK,
    retry: 1,
  });
}

/** 그룹의 주간 스케줄. */
export function useSchedules(group: GroupId) {
  return useQuery<ByKey<Schedule>>({
    queryKey: ['schedules', group],
    queryFn: () => loadByKey(group, GROUPS[group].scheduleCollection, parseSchedule),
    staleTime: freshUnlessCached(SCHEDULE_MAX_AGE_MS),
    ...OFFLINE_OK,
    retry: 1,
  });
}

/**
 * 멤버의 지난 방송 10건 (목록은 5건만, 시청자 추이 차트가 10건을 쓴다).
 * 보조 정보라 실패하면 화면이 섹션을 숨긴다.
 */
export function useRecentSessions(memberKey: string) {
  return useQuery({
    queryKey: ['live-history', memberKey],
    queryFn: async () => (await fetchRecentSessionDocs(memberKey, 10)).map(parseLiveSession),
    staleTime: SESSIONS_MAX_AGE_MS,
    ...OFFLINE_OK,
    retry: false,
  });
}

/** 멤버의 최근 30일 팔로워 수 (오래된 → 최신 순). 실패하면 화면이 섹션을 숨긴다. */
export function useFollowerTrend(memberKey: string) {
  return useQuery({
    queryKey: ['follower-history', memberKey],
    queryFn: async () =>
      (await fetchFollowerDocs(memberKey))
        .flatMap(({ id, data }) => parseFollowerPoint(id, data) ?? [])
        .reverse(),
    staleTime: FOLLOWERS_MAX_AGE_MS,
    ...OFFLINE_OK,
    retry: false,
  });
}
