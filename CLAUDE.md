# MylingoMachi — 작업 안내

일본 거리를 걸어 다니며 NPC와 일본어로 대화하는 2D 웹 학습 공간.
형제 프로젝트 **Mylingo**(Flutter 안드로이드 앱, https://github.com/songseungyul/mylingo)의 레슨 콘텐츠를 그대로 쓴다.

## 사용자와 일하는 방식

- 사용자는 한국어로 대화한다. 답도 한국어로, 짧고 분명하게
- 사용자 본인이 학습자다: 히라가나 없이(한글 발음으로) 일본어 회화를 배우고, 영어는 단어는 알지만 문장 만들기가 약함
- **비용 0원 원칙**: 유료 API·구독·유료 서버를 쓰지 않는다. 로컬 LLM도 불가(사내망). 무료 정적 호스팅(GitHub Pages, Cloudflare Pages)과 브라우저 내장 기능(Web Speech API)만
- 사용자가 Mobbin 유료 플랜을 쓰고 있어 UI 레퍼런스가 필요하면 Mobbin MCP를 써도 된다
- 커밋·푸시는 사용자가 요청할 때만. 저장소가 공개일 수 있으니 이름·이메일·로컬 경로 같은 개인 정보를 파일에 넣지 않는다
- "됐다"고 말하기 전에 직접 확인한다: 타입체크·빌드 + 브라우저 확인(아래 e2e). 확인 못 한 것은 못 했다고 말한다

## 콘텐츠 규칙 (중요)

- **콘텐츠 원본은 Mylingo 저장소**다. `vendor/mylingo`(git submodule)는 읽기 전용으로 쓰고 여기서 고치지 않는다
- 문장·회화를 고치려면 Mylingo에서 고치고 그쪽 검증 도구(`tools/validate_content.py`, `tools/validate_en.py`)를 통과시킨 뒤 푸시 → 여기서 갱신:
  ```bash
  git submodule update --remote vendor/mylingo
  git add vendor/mylingo && git commit -m "Update Mylingo content"
  ```
- `scripts/sync-content.mjs`가 `vendor/mylingo/content/{ja,en}/unit*.json` → `public/content/{ja,en}.json`(생성물, git 제외)으로 묶는다. dev/build 전에 자동 실행
- 콘텐츠 형식: Mylingo의 `docs/레슨-형식.md`(일본어), `docs/영어-레슨-형식.md`(영어). 일본어 항목은 `pron`(한글 발음, 공백=조각), `ja`, `tts`(가나), `ko`(뜻), `avoid`(오답 보기 제외)
- 회화 id는 `ja-uNN-dK` 형식. NPC는 이 id로 회화를 가리킨다(`src/town.ts`)

## 명령

```bash
npm install                 # 처음 한 번 (submodule이 비어 있으면 git submodule update --init)
npm run dev                 # http://localhost:5173 (같은 와이파이 폰은 Network 주소)
npm run typecheck           # tsc --noEmit
npm run build               # 타입체크 + dist/ 정적 사이트
npm run e2e -- http://localhost:5173/   # 브라우저 확인 (PC 화면), dev 서버가 떠 있어야 함
npm run e2e:mobile                       # 같은 확인을 폰 화면(412x915, 터치)으로
```

- e2e는 설치된 Chrome을 puppeteer-core로 조종한다(브라우저 다운로드 없음). 다른 경로면 `CHROME` 환경변수. 스크린샷은 `e2e-out/`(git 제외)
- e2e 흐름: 시작 → 지나가는 사람에게 걸어감 → 말 걸기 → 모든 차례 대답 → 결과 → "대화 1/8". 페이지 오류가 있으면 실패
- 헤드리스 Chrome은 프레임이 느리다: 이동은 "조건이 될 때까지 기다리기"로 확인하고, 키 입력은 프레임 폴링(JustDown) 대신 keydown 이벤트로 처리해야 빠른 탭도 놓치지 않는다
- Windows: cmd에서는 드라이브 이동에 `cd /d`가 필요하다

## 구조

| 파일 | 역할 |
|---|---|
| `src/main.ts` | 시작: 콘텐츠 불러오기, Phaser 게임, HUD·회화 창 연결 |
| `src/town.ts` | 장소 데이터: 건물(타일 좌표), NPC(이름, 위치, 옷 색, 회화 id), 시작 위치 |
| `src/TownScene.ts` | Phaser 4 장면: 코드로 그린 거리·사람(이미지 에셋 없음), 이동(키·탭), 충돌, 가까운 NPC 찾기, 말 걸기 |
| `src/dialogue.ts` | 회화 창(HTML 오버레이): 상대 대사 재생 → 내 차례 4지선다 → 정답·오답 → 결과 |
| `src/content.ts` | 콘텐츠 타입·불러오기, `distractors`(오답 보기: 같은 유닛 우선, `avoid`·의미 겹침 제외 — Mylingo 앱과 같은 규칙) |
| `src/speech.ts` | 일본어 TTS (Web Speech API, `ja-JP` 음성 선택) |
| `src/progress.ts` | 끝낸 회화(최고 정확도)·설정을 localStorage에 저장 |
| `src/style.css` | HUD·회화 창 스타일. 색은 Mylingo 앱과 같음(primary #4F46E5, accent #F59E0B) |

- 스택: Vite 8, TypeScript 7, Phaser 4.2 (v3과 다른 점은 `node_modules/phaser/skills/v3-to-v4-migration/SKILL.md`)
- 깊이(depth)는 y좌표로 정렬해 앞뒤가 자연스럽게 보이게 한다
- 회화 화면 흐름과 문구는 Mylingo 앱의 회화 화면(`lib/screens/dialogue_screen.dart`)과 맞춘다

## 현재 상태와 다음 후보

- 완료: 첫 장소 **駅前(역 앞 거리)** — 건물 5개, NPC 8명(회화 8개), PC·폰 조작, 진행 저장. e2e PC·폰 통과
- 확인 못 한 것: 실제 소리(헤드리스는 음소거). 사용자 기기에서 확인 필요
- 다음 후보:
  1. 그래픽을 무료(CC0) 타일셋·캐릭터로 교체 (예: Kenney), 라이선스 표기
  2. 장소 추가: 편의점, 공항, 호텔 안, 식당 안 (Mylingo 회화 75개 중 장소에 맞는 것 배치)
  3. GitHub Pages 배포 (무료, `vite.config.ts`의 `base: './'`는 이미 설정됨)
  4. 말하기 답변(Web Speech 음성인식, Chrome 계열) — Mylingo 앱의 말하기 채점 규칙 참고
