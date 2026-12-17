import {
  followerChartPoints,
  followerDeltaLabel,
  linePath,
  parseFollowerPoint,
  type FollowerPoint,
} from './follower-trend';

const point = (day: number, followerCount: number): FollowerPoint => ({
  date: new Date(2026, 8, day).getTime(),
  followerCount,
});
const at = (day: number, hour = 0) => new Date(2026, 8, day, hour).getTime();

describe('parseFollowerPoint', () => {
  it('yyyyMMdd 문서 ID와 followerCount를 읽는다', () => {
    expect(parseFollowerPoint('20260911', { followerCount: 137187 })).toEqual(point(11, 137187));
  });

  it('ID나 값의 형식이 어긋나면 null', () => {
    expect(parseFollowerPoint('2026-09-11', { followerCount: 1 })).toBeNull();
    expect(parseFollowerPoint('20260911', { followerCount: 'x' })).toBeNull();
    expect(parseFollowerPoint('20260911', {})).toBeNull();
  });
});

describe('followerDeltaLabel', () => {
  it('마지막 기록이 오늘·어제면 "최근 N일"과 부호 있는 증감', () => {
    expect(followerDeltaLabel([point(1, 100), point(30, 1334)], at(30, 15))).toBe('최근 29일 +1,234');
    expect(followerDeltaLabel([point(1, 100), point(8, 88)], at(9))).toBe('최근 7일 -12');
    expect(followerDeltaLabel([point(1, 5), point(2, 5)], at(2))).toBe('최근 1일 ±0');
    expect(followerDeltaLabel([point(1, 5)], at(2))).toBe('');
  });

  it('기록이 이틀 이상 끊겼으면 구간 날짜로 쓴다', () => {
    expect(followerDeltaLabel([point(1, 100), point(14, 1334)], at(16))).toBe('9/1–9/14 +1,234');
  });
});

describe('followerChartPoints', () => {
  const size = { width: 120, height: 60, padding: 10 };

  it('가로는 날짜에 비례하고, 세로는 최소~최대를 채운다', () => {
    const points = followerChartPoints([point(10, 100), point(11, 150), point(30, 200)], size);
    expect(points[0]).toEqual({ x: 10, y: 50 });
    expect(points[1].x).toBeCloseTo(15);
    expect(points[1].y).toBeCloseTo(30);
    expect(points[2]).toEqual({ x: 110, y: 10 });
  });

  it('값이 모두 같으면 가운데 수평선, 날짜가 같으면 등간격', () => {
    expect(followerChartPoints([point(1, 5), point(1, 5), point(1, 5)], size)).toEqual([
      { x: 10, y: 30 },
      { x: 60, y: 30 },
      { x: 110, y: 30 },
    ]);
  });
});

it('linePath는 첫 점으로 옮긴 뒤 선으로 잇는다', () => {
  expect(linePath([{ x: 0, y: 1 }, { x: 2, y: 3 }])).toBe('M0 1 L2 3');
});
