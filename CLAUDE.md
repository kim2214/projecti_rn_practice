# CLAUDE.md

Flutter 팬앱(`../honeyz_fanapp`)을 React Native로 옮겨 보는 학습용 프로젝트. 소개·단계는 `README.md` 참고.

@AGENTS.md

## 규칙

- 사용자에게 보여주는 출력은 한국어로 쓴다.
- 원본 동작이 궁금하면 `../honeyz_fanapp/lib/`의 대응 파일을 먼저 읽는다.
- 운영 Firebase는 읽기만 한다. Firestore에 쓰거나 푸시를 보내지 않는다.
- 음악 기능은 넣지 않는다 (원본에서 저작권 문제로 제거).
- 끝내기 전에 `npm run typecheck`, `npm run lint`, `npm test`를 돌린다.
