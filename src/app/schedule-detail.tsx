import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RoundIconButton, ScreenHeader } from '@/components/screen-header';
import { StatusMessage } from '@/components/status-message';
import { ZoomableImage } from '@/components/zoomable-image';
import { groupFromId } from '@/model/group';
import { useReconnectCount } from '@/query/reconnect';
import { groupInk } from '@/theme/colors';
import { useAppColors } from '@/theme/use-app-colors';
import { saveScheduleImage, shareScheduleImage } from '@/utils/schedule-image';

/**
 * 스케줄 이미지 확대 화면 (Flutter 앱의 `components/schedule_detail.dart`).
 *
 * 이미지 주소는 `?`·`&`를 포함할 수 있지만(Storage의 `?alt=media&token=…`),
 * Expo Router가 params 객체의 값을 알아서 인코딩·디코딩하므로 그대로 넘겨도 된다.
 */
export default function ScheduleDetailScreen() {
  const colors = useAppColors();
  const params = useLocalSearchParams<{ url?: string; name?: string; group?: string }>();
  const url = params.url;
  const name = params.name ?? '';
  const ink = groupInk(groupFromId(params.group)?.id ?? 'honeyz', colors.isDark);

  const reconnects = useReconnectCount();
  const [loaded, setLoaded] = useState(false);
  // 실패했을 때의 재연결 횟수. 그 뒤로 다시 연결됐으면 이미지를 다시 불러온다.
  const [failedAt, setFailedAt] = useState<number | null>(null);
  // 처리 중에는 두 버튼 모두 잠근다 — 연타로 같은 이미지가 여러 장 저장되거나
  // 공유 창이 겹쳐 뜨지 않게 한다.
  const [busy, setBusy] = useState(false);

  const run = async (action: (url: string, name: string) => Promise<void>) => {
    if (!url || busy) return;
    setBusy(true);
    try {
      await action(url, name);
    } finally {
      setBusy(false);
    }
  };

  const canAct = !!url && loaded && !busy;

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]}>
      <ScreenHeader
        title={name || '스케줄'}
        subtitle="주간 스케줄"
        accent={ink}
        right={
          <View style={styles.actions}>
            <RoundIconButton
              icon="download"
              label="스케줄 이미지 저장"
              color={ink}
              disabled={!canAct}
              onPress={() => run(saveScheduleImage)}
            />
            <RoundIconButton
              icon="share"
              label="스케줄 이미지 공유"
              color={ink}
              disabled={!canAct}
              onPress={() => run(shareScheduleImage)}
            />
          </View>
        }
      />
      {!url ? (
        // 인자 없이 들어온 경우(딥링크 등)
        <View style={styles.center}>
          <StatusMessage
            icon="image-not-supported"
            iconColor={colors.textFaint}
            title="스케줄 정보를 불러올 수 없습니다"
          />
        </View>
      ) : failedAt === reconnects ? (
        <View style={styles.center}>
          <StatusMessage
            icon="image-not-supported"
            iconColor={colors.textFaint}
            title="이미지를 불러올 수 없습니다"
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => setFailedAt(null)}
            style={({ pressed }) => [styles.retry, { opacity: pressed ? 0.6 : 1 }]}>
            <MaterialIcons name="refresh" size={18} color={ink} />
            <Text style={[styles.retryText, { color: ink }]}>다시 시도</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {/* 확대한 이미지가 헤더·안내 위로 넘치지 않게 잘라 낸다. */}
          <View style={styles.viewer}>
            <ZoomableImage
              uri={url}
              onLoad={() => setLoaded(true)}
              onError={() => setFailedAt(reconnects)}
            />
            {!loaded ? (
              <View style={styles.loading} pointerEvents="none">
                <ActivityIndicator size="large" color={ink} />
                <Text style={[styles.hintText, { color: colors.textSub }]}>
                  스케줄을 불러오는 중...
                </Text>
              </View>
            ) : null}
          </View>
          <View style={styles.hint}>
            <MaterialIcons name="pinch" size={16} color={colors.textFaint} />
            <Text style={[styles.hintText, { color: colors.textFaint }]}>
              핀치하여 확대/축소 · 두 번 탭
            </Text>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 16,
  },
  retryText: { fontSize: 14, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 8 },
  viewer: { flex: 1, overflow: 'hidden' },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 12 },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  hintText: { fontSize: 12, fontWeight: '500' },
});
