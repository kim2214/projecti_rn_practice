import { GROUP_IDS, type GroupId } from '@/model/group';
import { liveMembersAcrossGroups, type LiveSnapshot, type LiveStatusMap } from '@/model/live-poll';
import { liveUrlOf } from '@/model/member';
import { isRecord } from '@/utils/timestamp';

/** 홈 화면 위젯의 한 줄 (방송 중인 멤버 한 명). */
export type LiveWidgetRow = { name: string; title: string; viewers: number | null; url: string };

/** 위젯이 그릴 내용. 기기에 JSON으로 저장했다가 크기를 바꿀 때 다시 그린다. */
export type LiveWidgetData = {
  /** 이 현황을 확인한 시각 (epoch ms). */
  updatedAt: number;
  /**
   * 방송 중인 멤버 (시청자 많은 순). null이면 확인 불가 — 서버 집계가 멈췄을 때
   * 옛 목록도 "모두 휴식 중"도 사실이 아닐 수 있어 따로 안내한다.
   */
  rows: LiveWidgetRow[] | null;
};

/** 이 시간 안에 확인한 현황은 다시 조회하지 않는다 (위젯을 여러 개 놓았거나 방금 앱을 쓴 경우). */
export const WIDGET_FRESH_MS = 5 * 60 * 1000;

export function liveWidgetData(
  statuses: Record<GroupId, LiveStatusMap>,
  updatedAt: number,
): LiveWidgetData {
  const rows = liveMembersAcrossGroups(statuses).map(({ member, status }) => ({
    name: member.name,
    title: status.liveTitle ?? '',
    viewers: status.concurrentUserCount ?? null,
    url: liveUrlOf(member.chzzkBroadcastId),
  }));
  return { updatedAt, rows };
}

/** 앱이 받은 현황을 위젯에 보낼 내용으로 바꾼다. 전원 조회에 실패했으면 null (위젯을 그대로 둔다). */
export function liveWidgetDataFromSnapshot(
  snapshot: LiveSnapshot,
  updatedAt: number,
): LiveWidgetData | null {
  if (snapshot.unavailableGroups.length === GROUP_IDS.length) return null;
  return liveWidgetData(snapshot.statuses, updatedAt);
}

/** 저장해 둔 JSON을 읽는다. 없거나 형식이 다르면 null. */
export function parseLiveWidgetData(json: string | null): LiveWidgetData | null {
  if (json == null) return null;
  try {
    const data: unknown = JSON.parse(json);
    if (!isRecord(data) || typeof data.updatedAt !== 'number') return null;
    if (data.rows !== null && !Array.isArray(data.rows)) return null;
    return data as LiveWidgetData;
  } catch {
    return null;
  }
}

/** 다시 조회하지 않고 그대로 그려도 되는지. 시계가 뒤로 바뀌어 미래 시각이 됐으면 다시 조회한다. */
export function isWidgetDataFresh(data: LiveWidgetData | null, nowMs: number): boolean {
  if (data?.rows == null) return false;
  const age = nowMs - data.updatedAt;
  return age >= 0 && age < WIDGET_FRESH_MS;
}

/**
 * "14:05 기준". "N분 전"은 위젯을 다시 그릴 때만 바뀌어 멈춘 값이 보이므로 시각을 쓴다.
 * 날짜가 바뀌었으면 날짜도 넣어 어제 현황이 지금 것으로 읽히지 않게 한다.
 */
export function widgetUpdatedLabel(updatedAt: number, nowMs: number): string {
  const at = new Date(updatedAt);
  const time = [at.getHours(), at.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':');
  const sameDay = at.toDateString() === new Date(nowMs).toDateString();
  return `${sameDay ? '' : `${at.getMonth() + 1}/${at.getDate()} `}${time} 기준`;
}

/** 위젯 바깥 여백, 제목 줄·멤버 줄·"더 방송 중" 줄의 높이 (dp, 글꼴 크기 1배 기준). */
export const WIDGET_PADDING = 12;
const HEADER_HEIGHT = 28;
const ROW_HEIGHT = 29;
const MORE_HEIGHT = 20;

/** 위젯 높이에 맞춰 보여 줄 줄 수와, 다 못 보여 준 인원. 최소 한 줄은 보여 준다. */
export function fitWidgetRows(
  total: number,
  height: number,
  fontScale: number,
): { visible: number; hidden: number } {
  const room = height - WIDGET_PADDING * 2 - HEADER_HEIGHT * fontScale;
  const all = Math.floor(room / (ROW_HEIGHT * fontScale));
  if (total <= all) return { visible: total, hidden: 0 };
  const withMore = Math.floor((room - MORE_HEIGHT * fontScale) / (ROW_HEIGHT * fontScale));
  const visible = Math.min(total, Math.max(1, withMore));
  return { visible, hidden: total - visible };
}
