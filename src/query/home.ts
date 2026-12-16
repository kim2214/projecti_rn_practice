import type { QueryClient } from '@tanstack/react-query';

import type { GroupId } from '@/model/group';
import { LIVE_QUERY_KEY } from '@/query/live';
import { refreshStaleVideos } from '@/query/youtube';

/**
 * 홈을 당겨서 새로고침. 훅의 `refetch` 대신 키로 갱신해, 홈 화면 자체는 쿼리를
 * 구독하지 않는다 — 라이브가 2분마다 바뀌어도 해당 섹션만 다시 그려진다.
 */
export const refreshHome = (client: QueryClient, group: GroupId) =>
  Promise.all([
    client.refetchQueries({ queryKey: LIVE_QUERY_KEY }),
    client.refetchQueries({ queryKey: ['streamers', group] }),
    refreshStaleVideos(client),
  ]);
