import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

const clients = new Set<QueryClient>();

// 캐시 정리 타이머가 남으면 Jest가 끝나지 않는다. 기본값은 끄지만(gcTime: Infinity)
// 직접 정한 쿼리(YouTube 영상은 7일)도 있어, 화면을 내린 뒤 캐시를 비워 타이머를 없앤다.
afterEach(() => {
  cleanup();
  clients.forEach((client) => client.clear());
  clients.clear();
});

/** 화면을 새 쿼리 캐시와 함께 그린다. 테스트끼리 조회 결과가 섞이지 않게 한다. */
export function renderScreen(element: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  clients.add(client);
  return render(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
}

/** 화면에 그려진 네트워크 이미지. 없으면 undefined. */
export const queryImage = (uri: string) =>
  screen.container.queryAll((e) => e.type === 'Image' && e.props.source?.uri === uri)[0];
