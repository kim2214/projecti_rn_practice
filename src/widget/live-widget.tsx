'use no memo';
// 위젯은 화면이 아니라 그림으로 변환된다. 라이브러리가 컴포넌트를 일반 함수로 부르므로
// 훅을 쓸 수 없고, 훅을 끼워 넣는 React Compiler도 이 파일에서는 꺼야 한다.

import { FlexWidget, TextWidget, type HexColor, type WidgetInfo } from 'react-native-android-widget';

import {
  fitWidgetRows,
  WIDGET_PADDING,
  widgetUpdatedLabel,
  type LiveWidgetData,
  type LiveWidgetRow,
} from '@/model/live-widget';
import { AppColors, darkPalette, lightPalette, type Palette } from '@/theme/colors';
import { formatCount } from '@/utils/number-format';

type Props = {
  /** null이면 아직 한 번도 조회하지 못했다. */
  data: LiveWidgetData | null;
  info: Pick<WidgetInfo, 'height' | 'screenInfo'>;
  nowMs: number;
};

const hex = (color: string) => color as HexColor;

const openLive = (url: string) => ({ clickAction: 'OPEN_URI', clickActionData: { uri: url } });

/**
 * "지금 방송 중" 홈 화면 위젯 (원본의 `LiveStatusWidgetProvider.kt`).
 * 앱 테마가 아니라 기기의 라이트·다크를 따른다 — 홈 화면의 일부라서.
 */
export const renderLiveWidget = (props: Props) => ({
  light: <LiveWidget {...props} colors={lightPalette} />,
  dark: <LiveWidget {...props} colors={darkPalette} />,
});

function LiveWidget({ data, info, nowMs, colors }: Props & { colors: Palette }) {
  const rows = data?.rows ?? [];
  const { visible, hidden } = fitWidgetRows(rows.length, info.height, info.screenInfo.fontScale);
  const message = emptyMessage(data);
  // 빈 곳을 누르면: 방송이 하나뿐이면 그 방송으로, 아니면 앱으로 (원본과 같다).
  const rootClick = rows.length === 1 ? openLive(rows[0].url) : { clickAction: 'OPEN_APP' };

  return (
    <FlexWidget
      {...rootClick}
      accessibilityLabel={message ?? `지금 ${rows.length}명 방송 중`}
      style={{
        width: 'match_parent',
        height: 'match_parent',
        padding: WIDGET_PADDING,
        borderRadius: 20,
        backgroundColor: hex(colors.surface),
      }}>
      <FlexWidget
        clickAction="OPEN_APP"
        accessibilityLabel="앱 열기"
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 4,
          paddingBottom: 6,
        }}>
        <TextWidget text="●" style={{ fontSize: 10, color: AppColors.live, marginRight: 6 }} />
        <FlexWidget style={{ flex: 1 }}>
          <TextWidget
            text="지금 방송 중"
            maxLines={1}
            style={{ fontSize: 13, fontWeight: 'bold', color: hex(colors.textMain) }}
          />
        </FlexWidget>
        <TextWidget
          text={data ? widgetUpdatedLabel(data.updatedAt, nowMs) : '갱신 대기'}
          style={{ fontSize: 11, color: hex(colors.textFaint) }}
        />
      </FlexWidget>

      {message ? (
        <FlexWidget
          style={{
            flex: 1,
            width: 'match_parent',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <TextWidget
            text={message}
            style={{ fontSize: 13, textAlign: 'center', color: hex(colors.textSub) }}
          />
        </FlexWidget>
      ) : null}

      {rows.slice(0, visible).map((row) => (
        <Row key={row.url} row={row} colors={colors} />
      ))}

      {hidden > 0 ? (
        <TextWidget
          text={`+${hidden}명 더 방송 중`}
          style={{ fontSize: 11, marginTop: 2, marginLeft: 4, color: hex(colors.textFaint) }}
        />
      ) : null}
    </FlexWidget>
  );
}

function Row({ row, colors }: { row: LiveWidgetRow; colors: Palette }) {
  return (
    <FlexWidget
      {...openLive(row.url)}
      accessibilityLabel={`${row.name} 방송 치지직에서 보기`}
      style={{
        width: 'match_parent',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 4,
        paddingVertical: 5,
      }}>
      <TextWidget
        text={row.name}
        maxLines={1}
        style={{ fontSize: 14, fontWeight: 'bold', marginRight: 8, color: hex(colors.textMain) }}
      />
      <FlexWidget style={{ flex: 1 }}>
        <TextWidget
          text={row.title}
          maxLines={1}
          truncate="END"
          style={{ fontSize: 12, color: hex(colors.textSub) }}
        />
      </FlexWidget>
      {row.viewers != null ? (
        <TextWidget
          text={`${formatCount(row.viewers)}명`}
          style={{ fontSize: 12, marginLeft: 8, color: hex(colors.textFaint) }}
        />
      ) : null}
    </FlexWidget>
  );
}

function emptyMessage(data: LiveWidgetData | null): string | null {
  if (data == null) return '불러오는 중…';
  if (data.rows == null) return '상태를 확인할 수 없어요';
  return data.rows.length === 0 ? '지금은 모두 휴식 중 💤' : null;
}
