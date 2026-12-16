import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { YoutubeVideo } from '@/model/youtube-video';
import { PERSIST_MAX_AGE_MS } from '@/query/persist';
import { fetchChannelVideos } from '@/services/youtube';

/** 이 피드는 요청이 잦으면 막히므로 채널마다 10분에 한 번만 읽는다. */
const VIDEOS_MAX_AGE_MS = 10 * 60 * 1000;

/**
 * 채널의 최신 영상. YouTube 탭과 멤버 프로필이 같은 캐시를 쓰고, 기기에도 저장돼
 * (`query/persist.ts`) 앱을 다시 켜면 지난 목록이 먼저 보인다.
 *
 * 조회에 실패해도 전에 받은 목록은 `data`에 남는다.
 */
export function useChannelVideos(channelId: string) {
  const client = useQueryClient();
  const queryKey = ['youtube', channelId];
  return useQuery({
    queryKey,
    queryFn: async () => {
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
    // 재시도는 서비스가 한다.
    retry: false,
  });
}
