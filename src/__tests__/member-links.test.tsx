import { fireEvent, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import MemberScreen from '@/app/member';
import {
  fetchDocsByKey,
  fetchFollowerDocs,
  fetchLiveAggregate,
  fetchRecentSessionDocs,
} from '@/services/firestore';
import { renderScreen } from '@/testing/render-screen';

jest.mock('@/services/chzzk', () => ({
  createChzzkService: () => ({ fetchLiveStatus: async () => ({ status: 'CLOSE' }) }),
}));
jest.mock('@/services/youtube', () => ({ fetchChannelVideos: async () => [] }));

const NONE = '등록된 링크가 없어요';
const FAILED = '링크를 불러오지 못했어요';

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useLocalSearchParams).mockReturnValue({ group: 'honeyz', key: 'ayauke' });
  jest.mocked(fetchLiveAggregate).mockResolvedValue(null);
  jest.mocked(fetchRecentSessionDocs).mockResolvedValue([]);
  jest.mocked(fetchFollowerDocs).mockResolvedValue([]);
});

describe('멤버 프로필의 SNS 링크', () => {
  it('프로필을 받지 못했으면 링크가 없다고 하지 않고 다시 시도하게 한다', async () => {
    jest.mocked(fetchDocsByKey).mockRejectedValue(new Error('오프라인'));
    await renderScreen(<MemberScreen />);
    // 첫 실패 뒤 한 번 더 시도하므로(retry: 1) 조금 늦게 나타난다.
    expect(await screen.findAllByText(FAILED, {}, { timeout: 3000 })).toHaveLength(3);
    expect(screen.queryByText(NONE)).toBeNull();

    jest.mocked(fetchDocsByKey).mockResolvedValue({
      docs: { ayauke: { chzzk: 'https://chzzk.naver.com/test' } },
      fromCache: false,
    });
    await fireEvent.press(screen.getByText('다시 시도'));
    expect(await screen.findByText('라이브 방송 시청')).toBeTruthy();
    // 정말 등록되지 않은 YouTube·X만 "없음"으로 남는다.
    expect(screen.getAllByText(NONE)).toHaveLength(2);
    expect(screen.queryByText(FAILED)).toBeNull();
  });

  it('받는 동안에는 불러오는 중이라고 알린다', async () => {
    jest.mocked(fetchDocsByKey).mockReturnValue(new Promise(() => {}));
    await renderScreen(<MemberScreen />);
    expect(screen.getAllByText('불러오는 중…')).toHaveLength(3);
    expect(screen.queryByText(NONE)).toBeNull();
  });
});
