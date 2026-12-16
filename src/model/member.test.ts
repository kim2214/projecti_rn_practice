import { GROUP_IDS } from './group';
import { liveUrlOf, memberOrFirst, MEMBERS, replayUrlOf } from './member';
import { PROFILE_IMAGES } from './member-images';

describe('member', () => {
  it('liveUrlOf는 치지직 라이브 시청 페이지', () => {
    expect(liveUrlOf('abc123')).toBe('https://chzzk.naver.com/live/abc123');
  });

  it('replayUrlOf는 치지직 채널 다시보기 목록 페이지', () => {
    expect(replayUrlOf('abc123')).toBe('https://chzzk.naver.com/abc123/videos');
  });

  it('카탈로그의 그룹 값이 들어 있는 목록과 같고, key는 그룹을 넘어 겹치지 않는다', () => {
    const all = GROUP_IDS.flatMap((g) => MEMBERS[g]);
    for (const g of GROUP_IDS) {
      expect(MEMBERS[g].every((m) => m.group === g)).toBe(true);
    }
    // 라이브 상태의 마지막 확인 시각을 key 하나로 보관하므로 겹치면 안 된다.
    expect(new Set(all.map((m) => m.key)).size).toBe(all.length);
  });

  it('모든 멤버에 프로필 이미지가 있다', () => {
    const keys = GROUP_IDS.flatMap((g) => MEMBERS[g]).map((m) => m.key);
    expect(Object.keys(PROFILE_IMAGES).sort()).toEqual([...keys].sort());
  });
});

it('memberOrFirst는 다른 그룹의 멤버나 빈 선택이면 첫 멤버를 돌려준다', () => {
  expect(memberOrFirst('honeyz', 'ohwayo').key).toBe('ohwayo');
  expect(memberOrFirst('acaxia', 'ohwayo')).toBe(MEMBERS.acaxia[0]);
  expect(memberOrFirst('acaxia', null)).toBe(MEMBERS.acaxia[0]);
});
