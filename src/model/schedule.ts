import { shortDateLabel } from '@/utils/date-label';
import { millisOf, stringOrNull } from '@/utils/timestamp';

/** 멤버의 주간 스케줄 문서 (`schedule/{key}`, `schedule_acaxia/{key}`). */
export type Schedule = {
  imageUrl: string | null;
  /**
   * 스케줄 이미지가 등록된(바뀐) 시각 (epoch ms). 서버가 이미지 변경 때 남기며,
   * 그 전에 등록된 문서에는 없다.
   */
  updatedAt: number | null;
};

export function parseSchedule(json: Record<string, unknown>): Schedule {
  return {
    // 콘솔에서 잘못된 타입을 넣어도 전체 로드가 실패하지 않게 문자열만 받는다.
    imageUrl: stringOrNull(json.schedule_image),
    updatedAt: millisOf(json.schedule_updated_at),
  };
}

/** 스케줄 이미지가 실제로 있는지 (문서는 있는데 주소가 빈 경우 포함). */
export const hasScheduleImage = (schedule: Schedule | undefined): schedule is Schedule & {
  imageUrl: string;
} => !!schedule?.imageUrl;

/**
 * 카드 헤더의 상태 문구. 등록 시각이 있으면 "11/18 등록"처럼 날짜를 보여 줘
 * 지난주 스케줄이 이번 주 것처럼 읽히지 않게 한다.
 */
export function scheduleStatusLabel(
  schedule: Schedule | undefined,
  nowMs: number = Date.now(),
): string {
  if (!hasScheduleImage(schedule)) return '스케줄 등록 전';
  if (schedule.updatedAt == null) return '스케줄 등록됨';
  return `${shortDateLabel(schedule.updatedAt, nowMs)} 등록`;
}
