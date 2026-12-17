import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

/** 화면을 새 쿼리 캐시와 함께 그린다. 테스트끼리 조회 결과가 섞이지 않게 한다. */
export function renderScreen(element: ReactElement) {
  // 캐시 정리 타이머가 남으면 Jest가 끝나지 않는다.
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  return render(<QueryClientProvider client={client}>{element}</QueryClientProvider>);
}

/** 화면에 그려진 네트워크 이미지. 없으면 undefined. */
export const queryImage = (uri: string) =>
  screen.container.queryAll((e) => e.type === 'Image' && e.props.source?.uri === uri)[0];
