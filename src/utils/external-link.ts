import { Linking } from 'react-native';

import { liveUrlOf, replayUrlOf } from '@/model/member';
import { showToast } from '@/utils/toast';

/**
 * 외부 앱·브라우저로 URL을 연다. 열 수 있는 앱이 없는 기기에서는 `openURL`이
 * 던지므로 잡아서 안내만 띄운다.
 */
export async function openExternalUrl(url: string, message = '링크를 열 수 있는 앱이 없습니다.') {
  try {
    await Linking.openURL(url);
  } catch {
    showToast(message);
  }
}

/** 치지직 라이브 시청 페이지를 연다. */
export const openChzzkLive = (broadcastId: string) => openExternalUrl(liveUrlOf(broadcastId));

/** 치지직 채널의 다시보기 목록을 연다. */
export const openChzzkReplay = (broadcastId: string) => openExternalUrl(replayUrlOf(broadcastId));
