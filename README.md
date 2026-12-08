# Project I Fan App — React Native 학습판

Flutter로 만든 Project I(프로젝트아이) 비공식 팬앱(`../honeyz_fanapp`)을 React Native로 다시 만들어 보는 **학습용** 프로젝트입니다. 스토어 출시 대상이 아닙니다.

- Expo SDK 58 · Expo Router · TypeScript
- 상태 관리: Zustand (설정은 AsyncStorage에 저장)
- Android 패키지명: `com.devkim.projecti_rn` (출시된 앱과 나란히 설치 가능)

## 실행

```bash
export ANDROID_HOME=~/Android/Sdk
npx expo run:android   # 개발 빌드를 만들어 기기·에뮬레이터에 설치
npx expo start         # 이후에는 개발 서버만 띄우면 된다
```

## 검사

```bash
npm run typecheck
npm run lint
npm test
```

## 구조

| 경로 | 내용 |
|---|---|
| `src/app/` | 화면(파일 = 경로). `index` 진입 분기, `group-select`, `(tabs)/` 하단 탭 |
| `src/model/` | 그룹 등 도메인 모델 |
| `src/store/` | 기기에 저장되는 설정 (선택한 그룹·테마 모드) |
| `src/theme/` | 색·테마 모드 |
| `src/components/` | 공용 컴포넌트 |

## 진행 단계

1. [x] 뼈대 · 그룹 선택 · 하단 탭 · 테마 전환
2. [ ] 통합 LIVE (치지직 폴링)
3. [ ] 멤버 · 프로필 · 스케줄 (Firestore)
4. [ ] YouTube 탭 · 차트
5. [ ] 푸시 알림
6. [ ] 홈 위젯

음악 기능은 원본 앱에서 저작권 문제로 제거했으므로 여기에도 넣지 않습니다.
