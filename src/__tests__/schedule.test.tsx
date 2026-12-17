import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';

import ScheduleScreen from '@/app/(tabs)/schedule';
import ScheduleDetailScreen from '@/app/schedule-detail';
import { fetchDocsByKey } from '@/services/firestore';
import { queryImage, renderScreen } from '@/testing/render-screen';

const URL = 'https://cdn.test/schedule.png';
const FAILED = '이미지를 불러올 수 없습니다';

// 확대 제스처는 네이티브라 여기서는 이미지만 남긴다.
jest.mock('@/components/zoomable-image', () => ({
  ZoomableImage: ({ uri, ...props }: { uri: string }) => {
    const { Image: MockImage } = jest.requireMock('expo-image');
    return <MockImage source={{ uri }} {...props} />;
  },
}));

const scheduleImage = () => queryImage(URL);

async function failImage() {
  await waitFor(() => expect(scheduleImage()).toBeDefined());
  await fireEvent(scheduleImage(), 'error');
  expect(screen.getByText(FAILED)).toBeTruthy();
  expect(scheduleImage()).toBeUndefined();
}

async function reconnect() {
  await act(async () => onlineManager.setOnline(false));
  await act(async () => onlineManager.setOnline(true));
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useLocalSearchParams).mockReturnValue({ url: URL, name: '아야', group: 'honeyz' });
  jest.mocked(fetchDocsByKey).mockResolvedValue({
    docs: { ayauke: { schedule_image: URL } },
    fromCache: false,
  });
});

describe('스케줄 탭의 이미지', () => {
  it('불러오지 못했어도 당겨서 새로고침하면 같은 주소를 다시 시도한다', async () => {
    await renderScreen(<ScheduleScreen />);
    await failImage();
    await fireEvent(screen.container.queryAll((e) => e.type === 'RCTRefreshControl')[0], 'refresh');
    await waitFor(() => expect(scheduleImage()).toBeDefined());
    expect(screen.queryByText(FAILED)).toBeNull();
  });

  it('다시 연결되면 스스로 다시 시도한다', async () => {
    await renderScreen(<ScheduleScreen />);
    await failImage();
    await reconnect();
    expect(scheduleImage()).toBeDefined();
    // 방금 읽은 스케줄까지 다시 읽지는 않는다.
    expect(fetchDocsByKey).toHaveBeenCalledTimes(1);
  });
});

describe('스케줄 확대 화면', () => {
  it('"다시 시도"를 누르면 이미지를 다시 불러온다', async () => {
    await renderScreen(<ScheduleDetailScreen />);
    await failImage();
    await fireEvent.press(screen.getByText('다시 시도'));
    expect(scheduleImage()).toBeDefined();
  });

  it('다시 연결되면 스스로 다시 시도한다', async () => {
    await renderScreen(<ScheduleDetailScreen />);
    await failImage();
    await reconnect();
    expect(scheduleImage()).toBeDefined();
  });
});
