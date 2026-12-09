import { stringOrNull } from '@/utils/timestamp';

/** Firestore 멤버 프로필 문서 (`honeyz/{key}`, `acaxia/{key}`). Flutter 앱의 `StreamerModel`. */
export type Streamer = {
  name: string | null;
  profileName: string | null;
  youtube: string | null;
  chzzk: string | null;
  twitter: string | null;
  /** 생일 "MM-DD". 연도는 없고 매년 반복한다. */
  birthday: string | null;
  /** 팬 커뮤니티 링크 (선택). 값이 있는 멤버만 프로필에 카드가 나타난다. */
  cafe: string | null;
  discord: string | null;
};

/** 문서가 없는 멤버용 빈 프로필. */
export const EMPTY_STREAMER: Streamer = {
  name: null,
  profileName: null,
  youtube: null,
  chzzk: null,
  twitter: null,
  birthday: null,
  cafe: null,
  discord: null,
};

/**
 * 프로필 문서를 읽는다. 문서는 콘솔에서 손으로 고치므로 필드 타입이 틀릴 수 있어
 * (예: birthday를 숫자로 입력) 문자열이 아닌 값은 없는 것으로 본다.
 */
export function parseStreamer(json: Record<string, unknown>): Streamer {
  return {
    name: stringOrNull(json.name),
    profileName: stringOrNull(json.profile_name),
    youtube: stringOrNull(json.youtube),
    chzzk: stringOrNull(json.chzzk),
    twitter: stringOrNull(json.twitter),
    birthday: stringOrNull(json.birthday),
    cafe: stringOrNull(json.cafe),
    discord: stringOrNull(json.discord),
  };
}

/** "MM-DD"를 월·일로 읽는다. 형식이 틀리거나 그 달에 없는 날이면 null. */
function monthDay(birthday: string | null): { month: number; day: number } | null {
  if (birthday == null) return null;
  const parts = birthday.split('-');
  if (parts.length !== 2 || !parts.every((p) => /^\d+$/.test(p))) return null;
  const month = Number(parts[0]);
  const day = Number(parts[1]);
  if (month < 1 || month > 12 || day < 1) return null;
  // "02-30"·"04-31"은 다음 달로 넘어가 라벨과 D-day가 어긋나므로 오류로 본다.
  // 윤년(2000)으로 검사해 2월 29일은 허용한다.
  if (new Date(2000, month - 1, day).getMonth() !== month - 1) return null;
  return { month, day };
}

/** `year`의 생일. 2월 29일생은 평년엔 2월 28일로 친다 (그대로 만들면 3월 1일이 된다). */
function birthdayIn(year: number, month: number, day: number): Date {
  if (month === 2 && day === 29 && new Date(year, 1, 29).getMonth() !== 1) {
    return new Date(year, 1, 28);
  }
  return new Date(year, month - 1, day);
}

/** 오늘 포함, 가장 가까운 미래의 생일 (기기 로컬 자정). 미설정·오류면 null. */
export function nextBirthday(streamer: Streamer, now: Date = new Date()): Date | null {
  const md = monthDay(streamer.birthday);
  if (md == null) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisYear = birthdayIn(now.getFullYear(), md.month, md.day);
  return thisYear < today ? birthdayIn(now.getFullYear() + 1, md.month, md.day) : thisYear;
}

/** 생일까지 남은 일수 (오늘 0, 내일 1 …). 미설정·오류면 null. */
export function daysUntilBirthday(streamer: Streamer, now: Date = new Date()): number | null {
  const date = nextBirthday(streamer, now);
  if (date == null) return null;
  // 날짜 차이는 UTC로 센다 — 로컬 시각끼리 빼면 서머타임 경계에서 하루가 모자란다.
  const from = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const to = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((to - from) / 86_400_000);
}

/** 표시용 생일 (예: "3월 15일"). 미설정·오류면 null. */
export function birthdayLabel(streamer: Streamer): string | null {
  const md = monthDay(streamer.birthday);
  return md == null ? null : `${md.month}월 ${md.day}일`;
}
