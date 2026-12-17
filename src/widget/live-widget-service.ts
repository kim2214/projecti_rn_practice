import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { requestWidgetUpdate, type WidgetTaskHandlerProps } from 'react-native-android-widget';

import { snapshotFromAggregate, type LiveSnapshot } from '@/model/live-poll';
import {
  isWidgetDataFresh,
  liveWidgetData,
  liveWidgetDataFromSnapshot,
  parseLiveWidgetData,
  type LiveWidgetData,
} from '@/model/live-widget';
import { fetchLiveAggregate } from '@/services/firestore';
import { renderLiveWidget } from '@/widget/live-widget';

/** `app.json`의 위젯 이름과 같아야 한다. */
const WIDGET_NAME = 'LiveStatus';
const STORAGE_KEY = 'live-widget';

const readStored = async () => parseLiveWidgetData(await AsyncStorage.getItem(STORAGE_KEY));

/** 앱이 방금 받은 현황으로 위젯을 다시 그린다 (추가 조회 없음). 위젯은 보조 화면이라 실패해도 넘어간다. */
export async function pushLiveWidget(snapshot: LiveSnapshot) {
  if (Platform.OS !== 'android') return;
  const now = Date.now();
  const data = liveWidgetDataFromSnapshot(snapshot, now);
  if (data == null) return;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    await requestWidgetUpdate({
      widgetName: WIDGET_NAME,
      renderWidget: (info) => renderLiveWidget({ data, info, nowMs: now }),
    });
  } catch (error) {
    console.warn('위젯 갱신 실패', error);
  }
}

/**
 * 서버 집계 문서 한 건만 읽는다. 앱과 달리 치지직 직접 조회로 폴백하지 않는다 —
 * 서버가 멈추면 위젯을 둔 모든 기기가 멤버 수만큼 요청을 보내게 되기 때문이다.
 */
async function fetchWidgetData(stored: LiveWidgetData | null): Promise<LiveWidgetData | null> {
  try {
    const aggregate = await fetchLiveAggregate();
    const now = Date.now();
    const snapshot = snapshotFromAggregate(aggregate, now);
    const data = snapshot ? liveWidgetData(snapshot.statuses, now) : { updatedAt: now, rows: null };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return data;
  } catch (error) {
    // 응답을 못 받았을 뿐이면 갖고 있던 현황을 확인 시각과 함께 그대로 보여 준다. (오프라인에서
    // Firestore가 옛 캐시로 답하면 여기로 오지 않고 위에서 "확인 불가"가 된다.)
    console.warn('위젯 현황 조회 실패', error);
    return stored ?? { updatedAt: Date.now(), rows: null };
  }
}

// 위젯을 여러 개 놓으면 같은 때에 위젯마다 호출된다 — 조회는 하나로 합친다.
let inFlight: Promise<LiveWidgetData | null> | null = null;

async function loadWidgetData(): Promise<LiveWidgetData | null> {
  const stored = await readStored();
  if (isWidgetDataFresh(stored, Date.now())) return stored;
  inFlight ??= fetchWidgetData(stored).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/**
 * Android가 위젯을 놓거나·크기를 바꾸거나·30분 주기가 됐을 때 부른다 (앱이 꺼져 있어도
 * 화면 없이 JS만 실행된다). 위젯이 없는 기기에서는 불리지 않아 조회도 없다.
 */
export async function liveWidgetTaskHandler({
  widgetAction,
  widgetInfo,
  renderWidget,
}: WidgetTaskHandlerProps) {
  const draw = (data: LiveWidgetData | null) =>
    renderWidget(renderLiveWidget({ data, info: widgetInfo, nowMs: Date.now() }));

  switch (widgetAction) {
    case 'WIDGET_ADDED':
      // 조회하는 동안 빈칸으로 보이지 않게 갖고 있는 것부터 그린다.
      draw(await readStored());
      draw(await loadWidgetData());
      break;
    case 'WIDGET_UPDATE':
      draw(await loadWidgetData());
      break;
    case 'WIDGET_RESIZED':
      draw(await readStored());
      break;
  }
}
