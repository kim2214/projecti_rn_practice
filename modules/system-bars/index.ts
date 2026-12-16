import { requireOptionalNativeModule } from 'expo';

type SystemBarsModule = { setNavigationBarButtons: (dark: boolean) => Promise<void> };

// Android에만 있는 모듈이라 iOS·웹에서는 null이다.
const native = requireOptionalNativeModule<SystemBarsModule>('SystemBars');

/**
 * Android 하단 내비게이션 바의 버튼 색을 정한다 (바탕은 투명).
 *
 * `expo-navigation-bar`를 쓰지 않는 이유: 앱 테마가 기기 테마와 다를 때 Galaxy S10
 * (Android 12)에서 `setStyle`이 성공해도 바가 밝은 채로 남았다 (SDK 58에서 확인).
 */
export function setNavigationBarButtons(style: 'light' | 'dark') {
  native?.setNavigationBarButtons(style === 'dark').catch(() => {
    // 화면이 막 닫히는 중이면 창이 없다. 꾸밈일 뿐이라 무시한다.
  });
}
