# Project I Fan App — React Native 학습판

Flutter로 만든 Project I(프로젝트아이) 비공식 팬앱(`../honeyz_fanapp`)을 React Native로 다시 만들어 보는 **학습용** 프로젝트입니다. 스토어 출시 대상이 아닙니다.

- Expo SDK 58 · Expo Router · TypeScript
- 상태 관리: Zustand (설정은 AsyncStorage에 저장)
- 서버 데이터: TanStack Query (라이브 현황 2분 폴링, 앱이 보일 때만. 끊겼다 다시 연결되면 오래된 값만 다시 읽는다. YouTube 영상 목록은 기기에도 저장)
- 차트: `react-native-svg`(팔로워 선 그래프)와 View(시청자 막대)
- 홈 위젯: `react-native-android-widget`. 30분마다 서버 집계 문서 1건만 읽고(위젯을 놓은 기기만), 앱을 쓰는 동안에는 앱이 받은 현황을 그대로 쓴다
- Firebase: React Native Firebase의 Firestore (읽기 전용). `google-services.json`은 저장소에 올리지 않으므로 Firebase 콘솔에서 받아 프로젝트 루트에 둔다
- Android 패키지명: `com.devkim.projecti_rn` (출시된 앱과 나란히 설치 가능)

## 실행

```bash
export ANDROID_HOME=~/Android/Sdk
npx expo run:android   # 개발 빌드를 만들어 기기·에뮬레이터에 설치
npx expo start         # 이후에는 개발 서버만 띄우면 된다
```

개발 빌드는 개발 서버가 꺼져 있으면 홈 위젯도 갱신되지 않는다. 위젯을 계속 써 보려면 릴리스 빌드(`npx expo run:android --variant release`)를 설치한다.

## 검사

```bash
npm run typecheck
npm run lint
npm test
```

## 구조

| 경로 | 내용 |
|---|---|
| `src/app/` | 화면(파일 = 경로). `index` 진입 분기, `group-select`, `(tabs)/` 하단 탭, `live` 통합 LIVE, `member` 멤버 프로필, `schedule-detail` 스케줄 확대, `+not-found` 없는 주소 안내. 화면에서 난 오류는 `_layout`에 지정한 `components/error-screens.tsx`가 보여 준다 |
| `src/model/` | 그룹·멤버 카탈로그·라이브 상태와 폴링 결과 병합, 프로필·스케줄·지난 방송·최애, 영상·차트 계산 (순수 함수) |
| `src/services/` | 외부 호출 (`chzzk.ts` 치지직 라이브 상태, `firestore.ts` Firestore 읽기, `youtube.ts` YouTube RSS 피드) |
| `src/query/` | TanStack Query 훅 (라이브 폴링·앱 포커스 연결, Firestore·YouTube 조회와 캐시 유효 시간, `persist.ts` 기기 저장) |
| `src/utils/` | 날짜·숫자 표기, 외부 링크 열기, 스케줄 이미지 저장·공유, 현재 시각 훅(`use-now.ts`) |
| `src/store/` | 기기에 저장되는 값 (선택한 그룹·테마 모드, 최애 멤버)와 YouTube 탭의 선택(저장 안 함) |
| `src/theme/` | 색·테마 모드 |
| `src/components/` | 공용 컴포넌트, `home/` 홈 화면의 섹션 |
| `src/widget/` | Android 홈 위젯의 모양과 갱신 (백그라운드 작업 등록은 루트 `index.ts`) |
| `src/testing/`, `src/__tests__/` | 화면 테스트와 공통 준비 (가짜 네이티브 모듈). `src/app/`에 두면 화면으로 잡히므로 밖에 둔다 |
| `modules/system-bars/` | 하단 내비게이션 바 버튼 색을 정하는 Android 로컬 모듈 (Kotlin) |

## 진행 단계

1. [x] 뼈대 · 그룹 선택 · 하단 탭 · 테마 전환
2. [x] 통합 LIVE (치지직 폴링)
3. [x] 멤버 · 프로필 · 스케줄 (Firestore)
4. [x] YouTube 탭 · 차트
5. [x] 홈 대시보드 (방송 중 · 최애 · 오늘 방송 · 생일 · 최신 영상)
6. [x] 세 번째 그룹 라임솔트 추가
7. [x] 홈 위젯 "지금 방송 중" (Android)

푸시 알림은 서버에 직접 부담이 가는 기능이라 넣지 않습니다.

음악 기능은 원본 앱에서 저작권 문제로 제거했으므로 여기에도 넣지 않습니다.
