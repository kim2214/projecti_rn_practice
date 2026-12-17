/**
 * 소속 그룹. 그룹별로 달라지는 값(이름·컬렉션)을 한곳에 둔다.
 *
 * 기기 저장값·Firestore 컬렉션·FCM 토픽 등 밖으로 나가는 값에는 `id` 문자열을 쓴다
 * (Flutter 앱의 `lib/model/group.dart`와 같은 값).
 */
export const GROUPS = {
  honeyz: {
    id: 'honeyz',
    label: '허니즈',
    labelEn: 'HONEYZ',
    scheduleCollection: 'schedule',
  },
  acaxia: {
    id: 'acaxia',
    label: '아카시아',
    labelEn: 'ACAXIA',
    scheduleCollection: 'schedule_acaxia',
  },
  lymslt: {
    id: 'lymslt',
    label: '라임솔트',
    labelEn: 'LYMSLT',
    scheduleCollection: 'schedule_lymslt',
  },
} as const;

export type GroupId = keyof typeof GROUPS;
export type Group = (typeof GROUPS)[GroupId];

/** 화면에 보여 주는 순서. */
export const GROUP_IDS: readonly GroupId[] = ['honeyz', 'acaxia', 'lymslt'];

/** `id` 문자열로 그룹을 찾는다. 없거나 모르는 값이면 null. */
export function groupFromId(id: string | null | undefined): Group | null {
  return id != null && Object.hasOwn(GROUPS, id) ? GROUPS[id as GroupId] : null;
}
