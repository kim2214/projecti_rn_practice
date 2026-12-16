import { parseLiveSession } from './live-session';
import { averagePeakLabel, peakSessions } from './peak-viewers';

const session = (peak: number | null) => parseLiveSession({ peakConcurrentUserCount: peak });
const peaks = (values: (number | null)[], max?: number) =>
  peakSessions(values.map(session), max).map((s) => s.peakConcurrentUserCount);

it('시청자 수 없는 세션은 빼고 오래된 → 최신 순으로 뒤집는다', () => {
  expect(peaks([300, null, 100])).toEqual([100, 300]);
});

it('최대 개수를 넘는 오래된 세션은 버린다', () => {
  expect(peaks([5, 4, 3, 2, 1], 3)).toEqual([3, 4, 5]);
});

it('평균은 천 단위 쉼표, 세션이 없으면 빈 문자열', () => {
  expect(averagePeakLabel([])).toBe('');
  expect(averagePeakLabel(peakSessions([session(1000), session(1500)]))).toBe('평균 1,250명');
});
