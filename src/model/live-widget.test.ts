import { EMPTY_SNAPSHOT } from './live-poll';
import { CLOSED } from './live-status';
import {
  fitWidgetRows,
  isWidgetDataFresh,
  liveWidgetData,
  liveWidgetDataFromSnapshot,
  parseLiveWidgetData,
  WIDGET_FRESH_MS,
  widgetUpdatedLabel,
} from './live-widget';
import { liveUrlOf, MEMBERS } from './member';

const open = (viewers: number | null) => ({
  ...CLOSED,
  status: 'OPEN',
  liveTitle: '방송',
  concurrentUserCount: viewers,
});

describe('liveWidgetData', () => {
  it('모든 그룹의 방송 중 멤버를 시청자 많은 순으로 담는다', () => {
    const data = liveWidgetData(
      {
        honeyz: { ohwayo: open(10), damyui: CLOSED },
        acaxia: { hasiyo: open(null) },
        lymslt: { kaya: open(300) },
      },
      1000,
    );
    expect(data.updatedAt).toBe(1000);
    expect(data.rows?.map((r) => [r.name, r.viewers])).toEqual([
      ['카야', 300],
      ['오화요', 10],
      ['하시요', null],
    ]);
    const kaya = MEMBERS.lymslt.find((m) => m.key === 'kaya')!;
    expect(data.rows?.[0].url).toBe(liveUrlOf(kaya.chzzkBroadcastId));
  });

  it('전원 조회에 실패한 현황은 보내지 않고, 일부만 실패했으면 보낸다', () => {
    const all = { ...EMPTY_SNAPSHOT, unavailableGroups: ['honeyz', 'acaxia', 'lymslt'] as const };
    expect(liveWidgetDataFromSnapshot({ ...all, unavailableGroups: [...all.unavailableGroups] }, 1)).toBeNull();
    expect(
      liveWidgetDataFromSnapshot({ ...EMPTY_SNAPSHOT, unavailableGroups: ['acaxia'] }, 1),
    ).toEqual({ updatedAt: 1, rows: [] });
  });
});

it('parseLiveWidgetData는 저장한 값을 되살리고 형식이 다르면 null', () => {
  const data = liveWidgetData({ honeyz: { ohwayo: open(1) }, acaxia: {}, lymslt: {} }, 5);
  expect(parseLiveWidgetData(JSON.stringify(data))).toEqual(data);
  expect(parseLiveWidgetData('{"updatedAt":5,"rows":null}')).toEqual({ updatedAt: 5, rows: null });
  for (const bad of [null, '', '{', '[]', '{"rows":[]}', '{"updatedAt":5}']) {
    expect(parseLiveWidgetData(bad)).toBeNull();
  }
});

it('isWidgetDataFresh는 5분 안에 확인된 현황만 다시 쓴다', () => {
  const now = 10 * WIDGET_FRESH_MS;
  expect(isWidgetDataFresh({ updatedAt: now - WIDGET_FRESH_MS + 1, rows: [] }, now)).toBe(true);
  expect(isWidgetDataFresh({ updatedAt: now - WIDGET_FRESH_MS, rows: [] }, now)).toBe(false);
  expect(isWidgetDataFresh({ updatedAt: now + 1, rows: [] }, now)).toBe(false);
  expect(isWidgetDataFresh({ updatedAt: now, rows: null }, now)).toBe(false);
  expect(isWidgetDataFresh(null, now)).toBe(false);
});

it('widgetUpdatedLabel은 날짜가 바뀌면 날짜도 보여 준다', () => {
  const at = new Date(2026, 11, 17, 9, 5).getTime();
  expect(widgetUpdatedLabel(at, new Date(2026, 11, 17, 23).getTime())).toBe('09:05 기준');
  expect(widgetUpdatedLabel(at, new Date(2026, 11, 18, 0).getTime())).toBe('12/17 09:05 기준');
});

describe('fitWidgetRows', () => {
  it('다 들어가면 전부, 넘치면 "더 방송 중" 줄 자리를 남긴다', () => {
    // 168 - 24 - 28 = 116 → 4줄
    expect(fitWidgetRows(4, 168, 1)).toEqual({ visible: 4, hidden: 0 });
    expect(fitWidgetRows(5, 168, 1)).toEqual({ visible: 3, hidden: 2 });
  });

  it('글꼴이 크면 줄을 줄이고, 아무리 낮아도 한 줄은 보여 준다', () => {
    expect(fitWidgetRows(4, 168, 1.5)).toEqual({ visible: 1, hidden: 3 });
    expect(fitWidgetRows(3, 40, 1)).toEqual({ visible: 1, hidden: 2 });
    expect(fitWidgetRows(0, 110, 1)).toEqual({ visible: 0, hidden: 0 });
  });
});
