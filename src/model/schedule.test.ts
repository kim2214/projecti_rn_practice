import { hasScheduleImage, parseSchedule, scheduleStatusLabel } from './schedule';

const timestamp = (ms: number) => ({ toMillis: () => ms });

describe('parseSchedule', () => {
  it('이미지 주소와 등록 시각을 읽는다', () => {
    expect(
      parseSchedule({ schedule_image: 'https://x/a.png', schedule_updated_at: timestamp(1234) }),
    ).toEqual({ imageUrl: 'https://x/a.png', updatedAt: 1234 });
  });

  it('타입이 틀린 값은 없는 것으로 본다', () => {
    expect(parseSchedule({ schedule_image: 42, schedule_updated_at: '2026-01-01' })).toEqual({
      imageUrl: null,
      updatedAt: null,
    });
  });
});

describe('scheduleStatusLabel', () => {
  const now = new Date(2026, 10, 20).getTime();

  it('문서가 없거나 주소가 비면 "스케줄 등록 전"', () => {
    expect(scheduleStatusLabel(undefined, now)).toBe('스케줄 등록 전');
    expect(scheduleStatusLabel({ imageUrl: '', updatedAt: null }, now)).toBe('스케줄 등록 전');
    expect(hasScheduleImage({ imageUrl: null, updatedAt: 1 })).toBe(false);
  });

  it('등록 시각이 없으면 날짜 없이, 있으면 날짜와 함께', () => {
    expect(scheduleStatusLabel({ imageUrl: 'u', updatedAt: null }, now)).toBe('스케줄 등록됨');
    expect(
      scheduleStatusLabel({ imageUrl: 'u', updatedAt: new Date(2026, 10, 18).getTime() }, now),
    ).toBe('11/18 등록');
  });
});
