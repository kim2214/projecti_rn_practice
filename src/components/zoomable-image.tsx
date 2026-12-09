import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const MIN_SCALE = 1;
const MAX_SCALE = 5;
/** 두 번 탭했을 때의 배율. */
const DOUBLE_TAP_SCALE = 2.5;

type Props = {
  uri: string;
  onLoad?: () => void;
  onError?: () => void;
};

/**
 * 핀치로 1~5배 확대하고 끌어서 옮기는 이미지. 두 번 탭하면 확대·원래 크기를 오간다.
 *
 * 제스처 콜백은 UI 스레드에서 돈다(`'worklet'`) — 손가락을 따라가는 동안 JS
 * 스레드를 거치지 않아 끊기지 않는다. Flutter의 `ExtendedImage` gesture 모드 자리.
 */
export function ZoomableImage({ uri, onLoad, onError }: Props) {
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  // 이미지가 놓인 칸의 크기. 끌 수 있는 범위를 정하는 데 쓴다.
  const width = useSharedValue(0);
  const height = useSharedValue(0);

  const pinch = usePinchGesture({
    onUpdate: (e) => {
      'worklet';
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale.get() * e.scaleChange));
      scale.set(next);
      // 축소하면 끌 수 있는 범위도 줄어든다 — 범위를 벗어난 위치를 당겨 온다.
      const maxX = (width.get() * (next - 1)) / 2;
      const maxY = (height.get() * (next - 1)) / 2;
      x.set(Math.min(maxX, Math.max(-maxX, x.get())));
      y.set(Math.min(maxY, Math.max(-maxY, y.get())));
    },
  });

  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      const s = scale.get();
      if (s <= 1) return; // 확대하지 않았으면 옮길 곳이 없다.
      const maxX = (width.get() * (s - 1)) / 2;
      const maxY = (height.get() * (s - 1)) / 2;
      x.set(Math.min(maxX, Math.max(-maxX, x.get() + e.changeX)));
      y.set(Math.min(maxY, Math.max(-maxY, y.get() + e.changeY)));
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      'worklet';
      const zoomIn = scale.get() <= 1;
      scale.set(withTiming(zoomIn ? DOUBLE_TAP_SCALE : 1));
      x.set(withTiming(0));
      y.set(withTiming(0));
    },
  });

  const gesture = useSimultaneousGestures(pinch, pan, doubleTap);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[styles.fill, animatedStyle]}
        onLayout={(e) => {
          width.set(e.nativeEvent.layout.width);
          height.set(e.nativeEvent.layout.height);
        }}>
        <Image
          source={{ uri }}
          contentFit="contain"
          onLoad={onLoad}
          onError={onError}
          style={styles.fill}
        />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
