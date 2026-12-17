import { act, screen } from '@testing-library/react-native';

import { HomeBirthdaySection } from '@/components/home/home-birthday-section';
import { fetchDocsByKey } from '@/services/firestore';
import { renderScreen } from '@/testing/render-screen';

afterEach(() => jest.useRealTimers());

it('켜 둔 채 자정을 넘기면 생일까지 남은 날이 바뀐다', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 17, 23, 59, 30) });
  jest.mocked(fetchDocsByKey).mockResolvedValue({
    docs: { ayauke: { birthday: '12-18' } },
    fromCache: false,
  });
  await renderScreen(<HomeBirthdaySection group="honeyz" />);
  expect(await screen.findByText('D-1')).toBeTruthy();
  await act(async () => jest.advanceTimersByTime(60_000));
  expect(screen.getByText('오늘 🎂')).toBeTruthy();
});
