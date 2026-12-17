import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';

import * as TabsLayout from '@/app/(tabs)/_layout';
import NotFoundScreen from '@/app/+not-found';
import * as RootLayout from '@/app/_layout';
import { useSettings } from '@/store/settings';

// 오류를 잡아 주는 것이 Expo Router라서 여기서는 진짜를 쓴다.
jest.unmock('expo-router');

const MESSAGE = '화면을 표시하지 못했어요';

let broken = true;
function Fragile() {
  if (broken) throw new Error('일부러 낸 오류');
  return <Text>정상 화면</Text>;
}
const Fine = () => <Text>다른 탭</Text>;

/** 레이아웃은 앱의 것을 그대로 쓰고, 화면만 바꿔 끼운다. */
const open = (initialUrl: string, tabs: object = TabsLayout) =>
  renderRouter(
    {
      _layout: RootLayout,
      index: Fine,
      '+not-found': NotFoundScreen,
      member: Fragile,
      '(tabs)/_layout': tabs as typeof TabsLayout,
      '(tabs)/home': Fragile,
      '(tabs)/schedule': Fine,
      '(tabs)/members': Fine,
      '(tabs)/youtube': Fine,
    },
    { initialUrl },
  );

beforeEach(() => {
  broken = true;
  useSettings.setState({ hydrated: true, selectedGroup: 'honeyz' });
  // React가 잡은 오류를 콘솔에 남기는 것은 정상이라 출력만 막는다.
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

it('탭 화면이 깨져도 상단·하단 바가 남고, 다시 시도하면 돌아온다', async () => {
  await open('/home');
  expect(await screen.findByText(MESSAGE)).toBeTruthy();
  expect(screen.getByText('허니즈')).toBeTruthy();
  expect(screen.getByText('스케줄')).toBeTruthy();

  broken = false;
  await fireEvent.press(screen.getByText('다시 시도'));
  expect(await screen.findByText('정상 화면')).toBeTruthy();
  expect(screen.queryByText(MESSAGE)).toBeNull();
});

it('탭 밖 화면이 깨지면 뒤로 버튼을 보여 준다', async () => {
  await open('/member');
  expect(await screen.findByText(MESSAGE)).toBeTruthy();
  expect(screen.getByLabelText('뒤로')).toBeTruthy();
});

it('레이아웃이 깨지면 전체 화면으로 안내하고, 다시 시도하면 돌아온다', async () => {
  await open('/schedule', {
    default: () => {
      if (broken) throw new Error('일부러 낸 오류');
      return <TabsLayout.default />;
    },
  });
  expect(await screen.findByText(MESSAGE)).toBeTruthy();
  expect(screen.queryByText('허니즈')).toBeNull();

  broken = false;
  await fireEvent.press(screen.getByText('다시 시도'));
  expect(await screen.findByText('다른 탭')).toBeTruthy();
});

it('없는 주소로 들어오면 한국어로 안내한다', async () => {
  await open('/nowhere');
  expect(await screen.findByText('없는 화면이에요')).toBeTruthy();
});
