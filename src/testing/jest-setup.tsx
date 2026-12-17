/**
 * 모든 테스트에 앞서 실행된다 (`package.json`의 `jest.setupFiles`).
 * Jest에는 네이티브 모듈이 없으므로, 화면이 쓰는 것을 여기서 가짜로 바꾼다.
 */

// 운영 Firestore에 닿지 않는다. 테스트가 `jest.mocked(...)`로 결과를 정한다.
jest.mock('@/services/firestore', () => ({
  fetchDocsByKey: jest.fn(),
  fetchLiveAggregate: jest.fn(),
  fetchRecentSessionDocs: jest.fn(),
  fetchFollowerDocs: jest.fn(),
  waitForFirestoreServer: jest.fn(async () => true),
}));

jest.mock('@/widget/live-widget-service', () => ({ pushLiveWidget: jest.fn() }));

jest.mock('expo-network', () => ({
  addNetworkStateListener: () => ({ remove: () => {} }),
  getNetworkStateAsync: async () => ({ isInternetReachable: true }),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    navigate: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  }),
  useLocalSearchParams: jest.fn(() => ({})),
}));

// 주소와 onError를 그대로 볼 수 있게 RN 이미지로 바꾼다.
jest.mock('expo-image', () => ({ Image: jest.requireActual('react-native').Image }));
