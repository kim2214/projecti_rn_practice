import type { GroupId } from '@/model/group';

/**
 * 최애 멤버 식별자 'group:memberKey' (예: 'honeyz:ohwayo').
 * 기기에 저장되는 값이라 형식을 바꾸지 않는다 (Flutter 앱과 같은 형식).
 */
export const favoriteId = (group: GroupId, key: string) => `${group}:${key}`;

/** 최애 지정·해제를 뒤집은 새 목록. */
export function toggleFavorite(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}

/**
 * 최애를 앞으로, 나머지는 뒤로 재배치한다 (각 묶음 안의 순서는 유지).
 * 통합 LIVE는 시청자순으로 정렬된 목록을 받아 최애만 맨 위로 올린다.
 */
export function favoritesFirst<T>(
  items: readonly T[],
  ids: readonly string[],
  idOf: (item: T) => string,
): T[] {
  const isFavorite = (item: T) => ids.includes(idOf(item));
  return [...items.filter(isFavorite), ...items.filter((item) => !isFavorite(item))];
}
