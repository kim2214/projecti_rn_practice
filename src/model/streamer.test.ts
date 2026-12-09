// 생일 파생 로직 — "MM-DD"를 다음 생일·남은 일수·표시 라벨로 바꾼다.
import {
  birthdayLabel,
  daysUntilBirthday,
  EMPTY_STREAMER,
  nextBirthday,
  parseStreamer,
} from './streamer';

const withBirthday = (birthday: string | null) => ({ ...EMPTY_STREAMER, birthday });
const ymd = (d: Date | null) => (d ? [d.getFullYear(), d.getMonth() + 1, d.getDate()] : null);

describe('birthdayLabel', () => {
  it('정상 "MM-DD" → "M월 D일"', () => {
    expect(birthdayLabel(withBirthday('03-15'))).toBe('3월 15일');
    expect(birthdayLabel(withBirthday('12-01'))).toBe('12월 1일');
  });

  it('미설정·형식 오류 → null', () => {
    for (const bad of [null, '0315', '13-01', '00-15', '03-40', 'aa-bb', '03-15-01', '-3-15']) {
      expect(birthdayLabel(withBirthday(bad))).toBeNull();
    }
  });
});

describe('nextBirthday / daysUntilBirthday', () => {
  it('아직 안 지난 올해 생일', () => {
    const now = new Date(2026, 0, 1);
    expect(ymd(nextBirthday(withBirthday('03-15'), now))).toEqual([2026, 3, 15]);
    expect(daysUntilBirthday(withBirthday('03-15'), now)).toBe(73);
  });

  it('이미 지난 생일은 내년으로 넘어간다', () => {
    const now = new Date(2026, 11, 31);
    expect(ymd(nextBirthday(withBirthday('01-01'), now))).toEqual([2027, 1, 1]);
    expect(daysUntilBirthday(withBirthday('01-01'), now)).toBe(1);
  });

  it('오늘이 생일이면 남은 일수 0 (시각이 있어도 날짜 기준)', () => {
    const now = new Date(2026, 5, 7, 15, 30);
    expect(ymd(nextBirthday(withBirthday('06-07'), now))).toEqual([2026, 6, 7]);
    expect(daysUntilBirthday(withBirthday('06-07'), now)).toBe(0);
  });

  it('미설정·오류면 null', () => {
    const now = new Date(2026, 0, 1);
    expect(nextBirthday(withBirthday(null), now)).toBeNull();
    expect(daysUntilBirthday(withBirthday(null), now)).toBeNull();
    expect(daysUntilBirthday(withBirthday('13-01'), now)).toBeNull();
  });
});

describe('그 달에 없는 날짜', () => {
  it('"02-30"·"04-31"은 다음 달로 넘기지 않고 오류(null)', () => {
    expect(birthdayLabel(withBirthday('02-30'))).toBeNull();
    expect(birthdayLabel(withBirthday('04-31'))).toBeNull();
    expect(daysUntilBirthday(withBirthday('02-30'), new Date(2026, 0, 1))).toBeNull();
  });

  it('2월 29일생은 평년엔 2월 28일, 윤년엔 2월 29일', () => {
    const m = withBirthday('02-29');
    expect(birthdayLabel(m)).toBe('2월 29일');
    expect(ymd(nextBirthday(m, new Date(2026, 0, 1)))).toEqual([2026, 2, 28]);
    expect(ymd(nextBirthday(m, new Date(2027, 2, 1)))).toEqual([2028, 2, 29]);
  });
});

describe('parseStreamer 타입 방어', () => {
  it('문자열이 아닌 필드는 없는 것으로 본다', () => {
    const m = parseStreamer({
      name: '이름',
      profile_name: '프로필',
      birthday: 315, // 숫자로 잘못 입력
      youtube: ['잘못된', '값'],
      chzzk: 'https://chzzk.naver.com/x',
    });
    expect(m).toEqual({
      ...EMPTY_STREAMER,
      name: '이름',
      profileName: '프로필',
      chzzk: 'https://chzzk.naver.com/x',
    });
  });
});
