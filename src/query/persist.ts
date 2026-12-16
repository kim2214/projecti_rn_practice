import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client';

/** 기기에 저장한 조회 결과를 믿는 기간. 이보다 `gcTime`이 짧은 쿼리는 저장해도 일찍 지워진다. */
export const PERSIST_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * 쿼리 캐시를 AsyncStorage에 저장했다가 앱을 켤 때 되살린다. YouTube 영상만 저장한다 —
 * Firestore는 자체 오프라인 캐시가 있고, 라이브 현황은 옛값을 보여 주면 안 된다.
 */
export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister: createAsyncStoragePersister({ storage: AsyncStorage, key: 'query-cache' }),
  maxAge: PERSIST_MAX_AGE_MS,
  // 저장하는 모델의 모양이 바뀌면 올린다 (전에 저장한 값을 버린다).
  buster: 'v1',
  dehydrateOptions: {
    // 기본 조건(성공한 쿼리만)이면 갱신에 한 번 실패했을 때 갖고 있던 목록까지 빠진다.
    shouldDehydrateQuery: (query) =>
      query.queryKey[0] === 'youtube' && query.state.data !== undefined,
  },
};
