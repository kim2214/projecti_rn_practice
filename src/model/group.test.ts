import { groupFromId, GROUP_IDS, GROUPS } from './group';

describe('groupFromId', () => {
  it('아는 id는 그룹을 돌려준다', () => {
    expect(groupFromId('honeyz')).toBe(GROUPS.honeyz);
    expect(groupFromId('acaxia')?.scheduleCollection).toBe('schedule_acaxia');
  });

  it('모르는 값·빈 값은 null', () => {
    expect(groupFromId('unknown')).toBeNull();
    expect(groupFromId(null)).toBeNull();
    expect(groupFromId(undefined)).toBeNull();
    // 객체 기본 속성 이름에 속지 않는다
    expect(groupFromId('toString')).toBeNull();
  });

  it('표시 순서에 모든 그룹이 들어 있다', () => {
    expect([...GROUP_IDS].sort()).toEqual(Object.keys(GROUPS).sort());
  });
});
