import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

/**
 * 시간이 흐르면 바뀌는 글자("3분 전", "D-3")를 위한 현재 시각.
 *
 * 컴포넌트가 부르는 함수 안에서 `Date.now()`를 읽으면 안 된다 — React Compiler는 인자가
 * 같으면 전에 계산한 값을 다시 쓰므로 글자가 처음 값에 멈춘다. 그래서 시각도 인자로
 * 넘기고, 그 값은 여기서 얻는다.
 */

const TICK_MS = 60_000;

let nowMs = Date.now();
const listeners = new Set<() => void>();
let stop: (() => void) | undefined;

function tick() {
  nowMs = Date.now();
  listeners.forEach((listener) => listener());
}

// 타이머는 앱 전체에 하나만 두고, 쓰는 화면이 있을 때만 돌린다.
function start() {
  // 아무도 쓰지 않는 동안 멈춰 있던 시각을 맞춘다 (React가 구독 직후 값을 다시 확인한다).
  nowMs = Date.now();
  const timer = setInterval(tick, TICK_MS);
  // 백그라운드에서는 타이머가 멈추므로 돌아오면 바로 맞춘다.
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') tick();
  });
  return () => {
    clearInterval(timer);
    subscription.remove();
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  stop ??= start();
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    stop?.();
    stop = undefined;
  };
}

const getNow = () => nowMs;
const getToday = () => new Date(nowMs).setHours(0, 0, 0, 0);

/** 현재 시각 (epoch ms). 1분마다, 그리고 앱으로 돌아올 때 바뀐다. */
export const useNow = () => useSyncExternalStore(subscribe, getNow);

/** 오늘 0시 (기기 로컬, epoch ms). 날짜가 바뀔 때만 다시 그려진다. */
export const useToday = () => useSyncExternalStore(subscribe, getToday);
