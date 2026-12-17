import {
  collection,
  disableNetwork,
  doc,
  enableNetwork,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
} from '@react-native-firebase/firestore';

/**
 * 운영 Firestore 읽기. **이 파일에는 읽기 함수만 둔다** — 팬앱은 읽기 전용이고
 * 서버 규칙도 클라이언트 쓰기를 막는다. 문서 구조는 원본 저장소의
 * `.claude/skills/firestore-data`에 정리돼 있다.
 */

/** 문서 한 건의 필드. 값의 타입은 모델의 parse 함수가 확인한다. */
export type DocData = Record<string, unknown>;

/**
 * 오프라인이라 서버에 닿지 못했고 로컬 캐시도 비어 있는 조회 결과.
 *
 * 이때 Firestore는 예외 없이 "빈 결과"를 성공으로 돌려준다. 그대로 통과시키면
 * 네트워크 실패가 "데이터 없음"으로 둔갑하므로 오류로 바꿔 던진다.
 */
export class OfflineEmptyResultError extends Error {
  constructor() {
    super('오프라인이고 캐시가 비어 있다');
    this.name = 'OfflineEmptyResultError';
  }
}

/** 조회 타임아웃. 불안정한 네트워크에서 화면이 "불러오는 중"에 갇히지 않게 한다 (치지직 조회와 같은 값). */
const REQUEST_TIMEOUT_MS = 8000;

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`Firestore timeout ${REQUEST_TIMEOUT_MS}ms`)),
      REQUEST_TIMEOUT_MS,
    );
  });
  return Promise.race([promise, timedOut]).finally(() => clearTimeout(timer));
}

const RECONNECT_DELAYS_MS = [0, 500, 1000, 2000, 4000, 8000];

/**
 * 인터넷이 돌아온 뒤 Firestore가 서버와 다시 통할 때까지 기다린다. 통하면 true.
 *
 * Firestore는 연결 복구를 기기보다 몇 초 늦게 알아차리고, 그동안은 조회에 서버를 거치지
 * 않고 캐시로 답한다. 바로 다시 읽으면 또 옛값이나 빈 결과가 오므로, 연결을 새로 시작하고
 * 문서 한 건을 서버에서 읽어 확인한다. `isCancelled`가 true면(다시 끊김) 그만둔다.
 */
export async function waitForFirestoreServer(isCancelled: () => boolean): Promise<boolean> {
  const firestore = getFirestore();
  for (const delay of RECONNECT_DELAYS_MS) {
    await new Promise((resolve) => setTimeout(resolve, delay));
    if (isCancelled()) return false;
    try {
      // 껐다 켜야 늘어난 재시도 간격이 처음으로 돌아간다.
      await disableNetwork(firestore);
      await enableNetwork(firestore);
      await withTimeout(getDocFromServer(doc(firestore, 'live_status', 'current')));
      return true;
    } catch {
      // 아직 통하지 않는다. 다음 차례에 다시 해 본다.
    }
  }
  return false;
}

/**
 * 컬렉션의 모든 문서를 문서 ID(= 멤버 key) 기준으로 돌려준다.
 * `fromCache`가 true면 오프라인이라 로컬 캐시로 답한 것이다 — 화면에는 쓰되
 * "방금 서버에서 읽음"으로 치지 않는다.
 */
export async function fetchDocsByKey(
  collectionName: string,
): Promise<{ docs: Record<string, DocData>; fromCache: boolean }> {
  const snapshot = await withTimeout(getDocs(collection(getFirestore(), collectionName)));
  if (snapshot.empty && snapshot.metadata.fromCache) throw new OfflineEmptyResultError();
  const docs: Record<string, DocData> = {};
  snapshot.forEach((d) => {
    docs[d.id] = d.data();
  });
  return { docs, fromCache: snapshot.metadata.fromCache };
}

/** 서버가 1분 주기로 쓰는 라이브 집계 문서(`live_status/current`). 문서가 없으면 null. */
export async function fetchLiveAggregate(): Promise<DocData | null> {
  const snapshot = await withTimeout(getDoc(doc(getFirestore(), 'live_status', 'current')));
  return snapshot.data() ?? null;
}

/** 멤버의 지난 방송 세션을 최신순으로 (`live_history/{key}/sessions`, 종료 시각 내림차순). */
export async function fetchRecentSessionDocs(memberKey: string, max = 5): Promise<DocData[]> {
  const sessions = collection(getFirestore(), 'live_history', memberKey, 'sessions');
  const snapshot = await withTimeout(getDocs(query(sessions, orderBy('endedAt', 'desc'), limit(max))));
  if (snapshot.empty && snapshot.metadata.fromCache) throw new OfflineEmptyResultError();
  const docs: DocData[] = [];
  snapshot.forEach((d) => {
    docs.push(d.data());
  });
  return docs;
}

/**
 * 멤버의 일별 팔로워 기록을 최신순으로 (`follower_history/{key}/daily`). 날짜가 문서
 * ID(yyyyMMdd)라 ID도 함께 돌려준다. ID로 정렬하면 별도 인덱스가 필요해 `recordedAt`을 쓴다.
 */
export async function fetchFollowerDocs(
  memberKey: string,
  max = 30,
): Promise<{ id: string; data: DocData }[]> {
  const daily = collection(getFirestore(), 'follower_history', memberKey, 'daily');
  const snapshot = await withTimeout(getDocs(query(daily, orderBy('recordedAt', 'desc'), limit(max))));
  if (snapshot.empty && snapshot.metadata.fromCache) throw new OfflineEmptyResultError();
  const docs: { id: string; data: DocData }[] = [];
  snapshot.forEach((d) => {
    docs.push({ id: d.id, data: d.data() });
  });
  return docs;
}
