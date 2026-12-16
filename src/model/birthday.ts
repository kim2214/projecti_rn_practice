import type { GroupId } from '@/model/group';
import { MEMBERS, type Member } from '@/model/member';
import { birthdayLabel, daysUntilBirthday, type Streamer } from '@/model/streamer';

export type BirthdayEntry = {
  member: Member;
  /** "3월 15일" */
  label: string;
  /** 오늘 0, 내일 1 … */
  daysUntil: number;
};

/** 그룹 멤버의 생일을 가까운 순으로 돌려준다. 생일이 없거나 형식이 틀린 멤버는 뺀다. */
export function upcomingBirthdays(
  group: GroupId,
  byKey: Record<string, Streamer>,
  now: Date = new Date(),
): BirthdayEntry[] {
  return MEMBERS[group]
    .flatMap((member) => {
      const streamer = byKey[member.key];
      if (!streamer) return [];
      const daysUntil = daysUntilBirthday(streamer, now);
      const label = birthdayLabel(streamer);
      return daysUntil == null || label == null ? [] : [{ member, label, daysUntil }];
    })
    .sort((a, b) => a.daysUntil - b.daysUntil);
}
