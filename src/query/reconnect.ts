import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

let count = 0;
onlineManager.subscribe((online) => {
  if (online) count++;
});

const subscribe = (listener: () => void) => onlineManager.subscribe(listener);

/**
 * 앱을 켠 뒤 다시 연결된 횟수. 쿼리가 아닌 것(이미지)도 재연결 때 다시 시도하게 한다 —
 * 실패했을 때의 횟수를 적어 두고, 지금 값과 달라졌으면 실패를 잊는다.
 */
export const useReconnectCount = () => useSyncExternalStore(subscribe, () => count);
