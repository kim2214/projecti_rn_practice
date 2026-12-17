import { screen } from '@testing-library/react-native';

import LiveScreen from '@/app/live';
import { MEMBERS } from '@/model/member';
import { fetchLiveAggregate } from '@/services/firestore';
import { renderScreen } from '@/testing/render-screen';

const NOTICE = '연결이 불안정해 최신 상태가 아닐 수 있어요';

const mockFetchLiveStatus = jest.fn();

jest.mock('@/services/chzzk', () => ({
  createChzzkService: () => ({ fetchLiveStatus: (id: string) => mockFetchLiveStatus(id) }),
}));

const CLOSED = { status: 'CLOSE' };
const LIVE = { status: 'OPEN', liveTitle: '테스트 방송' };
const idsOf = (group: keyof typeof MEMBERS) => MEMBERS[group].map((m) => m.chzzkBroadcastId);

beforeEach(() => {
  // 서버 집계를 쓸 수 없어 치지직을 직접 조회하는 상황.
  jest.mocked(fetchLiveAggregate).mockResolvedValue(null);
});

describe('통합 LIVE', () => {
  it('일부 그룹만 확인하지 못했으면 목록과 함께 알린다', async () => {
    mockFetchLiveStatus.mockImplementation(async (id: string) => {
      if (idsOf('acaxia').includes(id)) return null;
      return id === idsOf('honeyz')[0] ? LIVE : CLOSED;
    });
    await renderScreen(<LiveScreen />);
    expect(await screen.findByText('테스트 방송')).toBeTruthy();
    expect(screen.getByText(NOTICE)).toBeTruthy();
  });

  it('모두 확인했으면 알리지 않는다', async () => {
    mockFetchLiveStatus.mockImplementation(async (id: string) =>
      id === idsOf('honeyz')[0] ? LIVE : CLOSED,
    );
    await renderScreen(<LiveScreen />);
    expect(await screen.findByText('테스트 방송')).toBeTruthy();
    expect(screen.queryByText(NOTICE)).toBeNull();
  });

  it('아무도 확인하지 못했으면 "방송 중인 멤버 없음"이라고 하지 않는다', async () => {
    mockFetchLiveStatus.mockResolvedValue(null);
    await renderScreen(<LiveScreen />);
    expect(await screen.findByText('방송 상태를 확인하지 못했어요')).toBeTruthy();
    expect(screen.queryByText('방송 중인 멤버 없음')).toBeNull();
  });
});
