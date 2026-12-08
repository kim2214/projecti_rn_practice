import { CLOSED, parseLiveStatus, type LiveStatus } from '@/model/live-status';

/** 계약 변경이 의심되는 오류를 기록하는 함수. */
export type ChzzkErrorReporter = (error: unknown, reason: string) => void;

/** 서비스가 쓰는 `fetch`의 최소 모양. 테스트에서 가짜를 넣기 쉽게 좁혀 둔다. */
export type FetchLike = (
  url: string,
  init: { signal: AbortSignal },
) => Promise<{ status: number; text: () => Promise<string> }>;

export type ChzzkService = {
  /**
   * 단일 채널의 라이브 상태. null은 **조회 실패**만 뜻한다 — 정상 응답의
   * 비방송(content null 포함)은 CLOSE 상태로 돌려준다.
   */
  fetchLiveStatus: (broadcastId: string) => Promise<LiveStatus | null>;
};

/**
 * 요청 타임아웃. 멈춘 요청이 다음 폴링(2분)과 겹쳐 쌓이지 않도록 폴링 주기보다
 * 충분히 짧게 둔다.
 */
export const DEFAULT_TIMEOUT_MS = 8000;

export const liveStatusUrl = (broadcastId: string) =>
  `https://api.chzzk.naver.com/polling/v2/channels/${broadcastId}/live-status`;

// Crashlytics는 Firebase를 붙이는 3단계에서 연결한다. 그때까지는 콘솔 경고로 남긴다.
const reportToConsole: ChzzkErrorReporter = (error, reason) => console.warn(reason, error);

/**
 * 치지직 비공식 polling 엔드포인트로 멤버 라이브 상태를 조회한다
 * (Flutter 앱의 `lib/services/chzzk_service.dart`).
 *
 * 에러 정책: 일시적 연결 오류(타임아웃·네트워크 끊김)는 노이즈라 기록하지 않고,
 * HTTP 비정상 응답·파싱 실패는 엔드포인트 계약이 바뀐 신호라 기록한다.
 * 200인데 content가 null이면(채널 정지·삭제 가능성) 별도 사유로 채널당 한 번만
 * 기록한다 — 파싱 실패와 섞여 2분마다 쌓이면 진짜 신호가 묻힌다.
 */
export function createChzzkService(
  options: { fetchFn?: FetchLike; reportError?: ChzzkErrorReporter; timeoutMs?: number } = {},
): ChzzkService {
  const {
    fetchFn = (url, init) => fetch(url, init),
    reportError = reportToConsole,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options;

  /** content가 null로 온 채널 (서비스 하나당 채널별 한 번만 기록). */
  const nullContentReported = new Set<string>();

  /** 응답 본문까지 받는다. 시간 안에 끝나지 않으면 요청을 끊고 던진다. */
  async function request(broadcastId: string): Promise<{ status: number; body: string }> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // 중단 신호를 무시하는 fetch여도 기다림이 끝나도록 타이머와 경주시킨다.
    const timedOut = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error(`timeout ${timeoutMs}ms`));
      }, timeoutMs);
    });
    const load = async () => {
      const response = await fetchFn(liveStatusUrl(broadcastId), { signal: controller.signal });
      return { status: response.status, body: await response.text() };
    };
    try {
      return await Promise.race([load(), timedOut]);
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchLiveStatus(broadcastId: string): Promise<LiveStatus | null> {
    // 1) 전송 단계 — 여기서 나는 오류는 전부 일시적 연결 문제로 본다.
    let status: number;
    let body: string;
    try {
      ({ status, body } = await request(broadcastId));
    } catch {
      return null;
    }

    if (status !== 200) {
      reportError(
        new Error(`chzzk live-status HTTP ${status}`),
        'chzzk 라이브 상태 엔드포인트 비정상 응답',
      );
      return null;
    }

    // 2) 해석 단계 — 여기서 나는 오류는 응답 형식이 바뀐 신호다.
    try {
      const data: unknown = JSON.parse(body);
      if (typeof data !== 'object' || data === null || Array.isArray(data)) {
        throw new TypeError('응답이 객체가 아니다');
      }
      const content = (data as Record<string, unknown>).content;
      if (content == null) {
        if (!nullContentReported.has(broadcastId)) {
          nullContentReported.add(broadcastId);
          reportError(
            new Error(`chzzk live-status content null: ${broadcastId}`),
            'chzzk 라이브 상태 content 없음 (채널 정지·삭제 가능성)',
          );
        }
        return CLOSED;
      }
      return parseLiveStatus(content);
    } catch (error) {
      reportError(error, 'chzzk 라이브 상태 응답 파싱 실패 (형식 변경 가능성)');
      return null;
    }
  }

  return { fetchLiveStatus };
}
