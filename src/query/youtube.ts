import {
  queryOptions,
  useQueries,
  useQuery,
  type QueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';

import type { GroupId } from '@/model/group';
import { MEMBERS } from '@/model/member';
import { latestVideos, type YoutubeVideo } from '@/model/youtube-video';
import { PERSIST_MAX_AGE_MS } from '@/query/persist';
import { fetchChannelVideos } from '@/services/youtube';

/** 이 피드는 요청이 잦으면 막히므로 채널마다 10분에 한 번만 읽는다. */
const VIDEOS_MAX_AGE_MS = 10 * 60 * 1000;

const channelVideosQuery = (channelId: string) =>
  queryOptions({
    queryKey: ['youtube', channelId],
    queryFn: async ({ client, queryKey }) => {
      const videos = await fetchChannelVideos(channelId);
      // 있던 영상이 한꺼번에 사라진 응답은 일시적인 오류로 보고 전 목록을 지킨다.
      if (videos.length === 0 && client.getQueryData<YoutubeVideo[]>(queryKey)?.length) {
        throw new Error('YouTube 피드가 비어 있다');
      }
      return videos;
    },
    staleTime: VIDEOS_MAX_AGE_MS,
    gcTime: PERSIST_MAX_AGE_MS,
    networkMode: 'always',
    // 'always'면 기본으로 꺼진다. 재연결 때 10분이 지났거나 못 받은 채널만 다시 읽는다.
    refetchOnReconnect: true,
    // 재시도는 서비스가 한다.
    retry: false,
  });

/**
 * 채널의 최신 영상. 홈·YouTube 탭·멤버 프로필이 같은 캐시를 쓰고, 기기에도 저장돼
 * (`query/persist.ts`) 앱을 다시 켜면 지난 목록이 먼저 보인다.
 *
 * 조회에 실패해도 전에 받은 목록은 `data`에 남는다.
 */
export const useChannelVideos = (channelId: string) => useQuery(channelVideosQuery(channelId));

const HOME_VIDEO_COUNT = 5;

// 컴포넌트 밖에 두어야 결과가 그대로일 때 다시 합치지 않는다.
const combineLatest = (results: UseQueryResult<YoutubeVideo[]>[]) => ({
  videos: latestVideos(
    results.map((r) => r.data ?? []),
    HOME_VIDEO_COUNT,
  ),
  isPending: results.some((r) => r.isPending),
  isError: results.some((r) => r.isError),
});

/**
 * 그룹 전원의 최신 영상 5개. 채널별 캐시를 합치기만 하므로 YouTube 탭과 요청이
 * 겹치지 않는다. 먼저 도착한 채널부터 보이고, 일부 채널이 실패해도 나머지로 채운다.
 */
export const useGroupLatestVideos = (group: GroupId) =>
  useQueries({
    queries: MEMBERS[group].map((m) => channelVideosQuery(m.youtubeChannelId)),
    combine: combineLatest,
  });

/** 화면에 쓰이는 채널 중 10분이 지났거나 실패한 것만 다시 읽는다. */
export const refreshStaleVideos = (client: QueryClient) =>
  client.refetchQueries({ queryKey: ['youtube'], type: 'active', stale: true });
