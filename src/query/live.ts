import { focusManager, QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { EMPTY_SNAPSHOT, refreshLive, type LiveSnapshot } from '@/model/live-poll';
import { createChzzkService } from '@/services/chzzk';
import { fetchLiveAggregate } from '@/services/firestore';
import { pushLiveWidget } from '@/widget/live-widget-service';

/** 앱 전체가 함께 쓰는 쿼리 캐시 (Flutter 앱에서는 GetX 컨트롤러가 들고 있던 캐시). */
export const queryClient = new QueryClient();

/**
 * 포그라운드 폴링 주기. 요청 타임아웃(8초)보다 충분히 길어야 한다 —
 * 두 값은 맞물려 있으니 함께 조정한다.
 */
export const LIVE_REFRESH_INTERVAL_MS = 2 * 60 * 1000;

export const LIVE_QUERY_KEY = ['live-status'] as const;

// 앱 수명 동안 하나만 쓴다 ("content 없음" 기록을 채널당 한 번으로 묶는 범위).
const chzzk = createChzzkService();

/**
 * 앱이 화면에 보일 때만 쿼리가 "포커스" 상태가 되게 한다. 루트 레이아웃에서 한 번 부른다.
 *
 * 웹과 달리 RN에는 창 포커스 이벤트가 없어 AppState를 직접 이어 줘야 한다.
 * 이것만 이으면 TanStack Query가 백그라운드에서는 주기 갱신을 건너뛰고
 * (`refetchIntervalInBackground` 기본값 false), 돌아오면 바로 다시 조회한다 —
 * 원본이 타이머와 AppLifecycleListener로 직접 하던 일이다.
 */
export function useAppFocusForQueries() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      focusManager.setFocused(state === 'active');
    });
    return () => subscription.remove();
  }, []);
}

/**
 * 모든 그룹의 라이브 현황. 화면에 보이는 동안 2분마다 갱신된다.
 * 서버 집계 문서를 먼저 읽고, 쓸 수 없으면 치지직을 직접 조회한다.
 *
 * 조회 실패는 던지지 않고 현황 안(`unavailableGroups`)에 담기므로 `isError`가
 * 되지 않는다. 여러 화면이 동시에 써도 진행 중인 요청은 하나로 합쳐진다.
 */
export function useLiveSnapshot() {
  const client = useQueryClient();
  return useQuery({
    queryKey: LIVE_QUERY_KEY,
    queryFn: async () => {
      const snapshot = await refreshLive({
        fetchAggregate: fetchLiveAggregate,
        fetchLiveStatus: chzzk.fetchLiveStatus,
        previous: client.getQueryData<LiveSnapshot>(LIVE_QUERY_KEY) ?? EMPTY_SNAPSHOT,
      });
      // 같은 현황을 홈 화면 위젯에도 보낸다. 화면이 기다릴 일은 아니다.
      void pushLiveWidget(snapshot);
      return snapshot;
    },
    refetchInterval: LIVE_REFRESH_INTERVAL_MS,
    // 오프라인이어도 실행해 "확인 불가" 현황을 만든다 (기본값은 연결될 때까지 대기).
    networkMode: 'always',
    retry: false,
  });
}
