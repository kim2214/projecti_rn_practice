import { upcomingBirthdays } from './birthday';
import { EMPTY_STREAMER } from './streamer';

it('가까운 순으로 정렬하고, 프로필이나 생일이 없는 멤버는 뺀다', () => {
  const born = (birthday: string | null) => ({ ...EMPTY_STREAMER, birthday });
  const entries = upcomingBirthdays(
    'honeyz',
    {
      honeychurros: born('03-15'),
      ayauke: born('12-16'), // 오늘
      damyui: born('12-01'), // 지나서 내년
      ddddragon: born(null),
    },
    new Date(2026, 11, 16, 15),
  );
  expect(entries.map((e) => [e.member.name, e.label, e.daysUntil])).toEqual([
    ['아야', '12월 16일', 0],
    ['허니츄러스', '3월 15일', 89],
    ['담유이', '12월 1일', 350],
  ]);
});
