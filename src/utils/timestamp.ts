/**
 * Firestore `Timestamp`를 epoch ms로 바꾼다. Timestamp가 아니면 null.
 *
 * Firebase 타입을 직접 가져오지 않고 모양(`toMillis()`)만 본다 — 모델과 테스트가
 * 네이티브 모듈 없이 돌아가게 하기 위해서다.
 */
export function millisOf(value: unknown): number | null {
  if (typeof value !== 'object' || value === null) return null;
  const toMillis = (value as { toMillis?: unknown }).toMillis;
  if (typeof toMillis !== 'function') return null;
  const ms: unknown = toMillis.call(value);
  return typeof ms === 'number' && Number.isFinite(ms) ? ms : null;
}

/** 값이 문자열이면 그대로, 아니면 null. 콘솔에서 손으로 넣은 필드의 타입 오류를 흡수한다. */
export const stringOrNull = (value: unknown): string | null =>
  typeof value === 'string' ? value : null;

/** 값이 배열이 아닌 객체인지. */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
