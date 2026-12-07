# MylingoMachi — 작업 안내

후쿠오카 가족여행을 3D로 걸어 다니며 만나는 사람들과 **마이크로 직접 일본어 대화**를 하는 웹 학습 공간.
형제 프로젝트 **Mylingo**(Flutter 안드로이드 앱, https://github.com/songseungyul/mylingo)의 레슨 콘텐츠를 쓴다.

## 사용자와 일하는 방식

- 사용자는 한국어로 대화한다. 답도 한국어로, 짧고 분명하게
- 사용자 본인이 학습자다: 히라가나 없이(한글 발음으로) 일본어 회화를 배우고, 영어는 단어는 알지만 문장 만들기가 약함
- 여행 순서는 사용자가 작년에 실제로 다녀온 후쿠오카 가족여행 동선이다: 공항 → 렌터카 → 초밥집 → 에어비앤비 숙소 → (2일차) 유후인 → (3일차) 후쿠오카 국제 컨트리클럽(아내와 2인 라운딩) → 후쿠오카 타워 → (4일차) 비 오는 바닷가 식당 → (5일차) 텐진 쇼핑 → 이자카야(마지막 밤). 사진상 여행은 6/21~6/26(6일). 텐진 날짜는 사진이 없어 정한 값 세부(이름·출발지 등)는 모르니 지어내지 않는다
- `photo/`에 사용자가 그 여행 사진을 두었다(git 제외). **생김새 참고용으로만** 보고, 게임·저장소·배포에 넣지 않는다. 사진 속 얼굴·번호판·서류 내용은 파일에 옮기지 않는다. 사진에서 확인한 것: 숙소는 하얀 2층 현대식 집(발코니·나무 데크·잔디), 렌터카는 검은 SUV, 골프장은 삼나무 사이 페어웨이, 타워는 거울 유리 삼각기둥과 돌계단 광장·장갑 벽화, 근처 모모치 해변. 사진 날짜로 본 순서: 6/21 초밥집(綾月寿司)·숙소, 6/22 유후인 삼나무 숲길·긴린코, 6/23 오전 골프·오후 타워, 6/24 바닷가 식당(비, 海鮮丼 2,100円), 6/25 저녁 이자카야, 6/26 출발
- 사용자는 2D 도형 그래픽을 "구리다"며 싫어했다 → 3D. 보기 좋은지가 중요하다: 바꾼 뒤엔 `npm run shots` 스크린샷을 직접 보고 확인
- 사용자는 고르기보다 **실제로 말하는 대화**를 좋아한다 → 내 차례의 기본은 마이크
- **비용 0원 원칙**: 유료 API·구독·유료 서버를 쓰지 않는다. 로컬 LLM도 불가(사내망). 무료 정적 호스팅(GitHub Pages, Cloudflare Pages)과 브라우저 내장 기능(Web Speech API: TTS·음성 인식)만
- 사용자가 Mobbin 유료 플랜을 쓰고 있어 UI 레퍼런스가 필요하면 Mobbin MCP를 써도 된다
- 커밋·푸시는 사용자가 요청할 때만. 저장소가 공개일 수 있으니 이름·이메일·로컬 경로 같은 개인 정보를 파일에 넣지 않는다
- "됐다"고 말하기 전에 직접 확인한다: 타입체크·빌드 + 브라우저 확인(아래 e2e). 확인 못 한 것은 못 했다고 말한다

## 콘텐츠 규칙 (중요)

- **Mylingo 콘텐츠의 원본은 Mylingo 저장소**다. `vendor/mylingo`(git submodule)는 읽기 전용으로 쓰고 여기서 고치지 않는다. Mylingo 문장을 고치려면 Mylingo에서 고치고 그쪽 검증 도구(`tools/validate_content.py`)를 통과시킨 뒤 푸시 → `git submodule update --remote vendor/mylingo`
- **여행 장면 전용 회화**(입국 심사·세관·렌터카·숙소 체크인·초밥집·유후인·골프장·타워 매표소·바닷가 식당·이자카야)는 Mylingo에 없어서 `content/trip/ja.json`에 둔다(Mylingo 형식, 유닛 id `trip-fukuoka`, 회화 id `trip-dN`, 문장 id `trip.*`). `kana`로 쓰고 `npm run build-trip`을 돌리면 Mylingo의 도구(`vendor/mylingo/tools`)로 `pron`·`tts`를 채우고 검사한다. 한글 발음을 손으로 쓰지 않는다. Mylingo에 이미 있는 문장은 그 id를 그대로 가리킨다(예: `u01.arigatou`, `u22.waifaino`)
- Mylingo 저장소는 비공개라 Vercel 같은 호스팅 빌드는 서브모듈을 못 받는다. 그때 `sync-content.mjs`가 `vendor/mylingo`를 직접 받아온다(서브모듈이 고정한 커밋, 환경변수 `MYLINGO_TOKEN` = Mylingo 읽기 권한 GitHub 토큰)
- `scripts/sync-content.mjs`가 Mylingo `content/{ja,en}/unit*.json` + `content/trip/ja.json` → `public/content/{ja,en}.json`(생성물, git 제외)로 묶는다. dev/build 전에 자동 실행
- 콘텐츠 형식: Mylingo의 `docs/레슨-형식.md`. 일본어 항목은 `pron`(한글 발음, 공백=조각), `ja`, `tts`(가나), `ko`(뜻), `avoid`(오답 보기 제외)

## 명령

```bash
npm install                 # 처음 한 번 (submodule이 비어 있으면 git submodule update --init)
npm run dev                 # http://localhost:5173 (PC는 localhost라 마이크 됨)
npm run dev:phone           # https (자체 서명 인증서) → 같은 와이파이 폰에서 마이크까지
npm run typecheck           # tsc --noEmit
npm run build               # 타입체크 + dist/ 정적 사이트
npm run build-trip          # content/trip/ja.json 발음 채우기·검사 (Python)
npm run e2e -- http://localhost:5173/   # 전체 여행 진행 확인 (PC 화면), dev 서버가 떠 있어야 함
npm run e2e:mobile                       # 같은 확인을 폰 화면(412x915, 터치)으로
npm run shots -- http://localhost:5173/ # 장소 10곳 스크린샷 (PC·폰)
```

- e2e는 설치된 Chrome을 puppeteer-core로 조종한다(브라우저 다운로드 없음). 다른 경로면 `CHROME` 환경변수. 스크린샷은 `e2e-out/`(git 제외)
- e2e는 가짜 음성 인식기(`window.SpeechRecognition` 대체)를 넣어 내 차례의 정답(`[data-expect]`)을 "들은" 것으로 만든다. 한 번은 일부러 잘못 들어 다시 말하기도 확인한다. `window.__machiFast = true`면 TTS·대기를 건너뛴다
- e2e 흐름: 시작 화면 마이크 확인 → 공항 3 → 렌터카 2 → 초밥집 2 → 숙소 1 → 유후인 3 → 골프장 2 → 타워 2 → 바닷가 식당 3 → 텐진 5 → 이자카야 1 → 여행 완료 화면. 사람·출구는 화면 좌표(`window.__machi.npcScreen(id)`, `exitScreen()`)를 탭해서 간다. 페이지 오류가 있으면 실패
- `?chapter=N`(0~9)으로 장소를 바로 열 수 있다
- 한 회화 id는 한 사람에게만 준다(끝낸 기록이 회화 id로 저장되어 두 번째 사람은 이미 끝난 것으로 보임)
- 콘텐츠(`content/trip/ja.json`)를 바꾸면 dev 서버가 떠 있어도 `npm run sync-content`를 다시 돌린다(안 하면 "dialogues not found" 오류)
- 헤드리스 Chrome은 프레임이 느리다: 이동은 "조건이 될 때까지 기다리기"로 확인
- Windows: cmd에서는 드라이브 이동에 `cd /d`가 필요하다

## 구조

| 파일 | 역할 |
|---|---|
| `src/main.ts` | 시작 화면(마이크 확인), 장소 이동 카드, HUD·할 일 목록, 설정, 여행 완료 |
| `src/trip.ts` | 여행 10장소: 사람(이름, 생김새, 회화 id 목록, 필수 여부, 목소리 높이), 떠나는 조건(`toLeave`), 따라오는 사람(`party`, 골프장은 아내만), 여행 목록용 짧은 이름(`short`), 가족·나의 생김새 |
| `src/world/world.ts` | Three.js 세계: 조명·그림자, 이동(키·탭), 충돌, 가족 따라오기, 지나가는 사람, NPC 이름표(CSS2D), 출구, 대화 카메라 |
| `src/world/nav.ts` | 격자 A* 길찾기(탭한 곳·사람까지 장애물 돌아가기) |
| `src/world/kit.ts` | 코드로 만드는 로우폴리 소품(이미지·모델 파일 없음). 간판 글자는 캔버스 텍스처 |
| `src/world/place.ts` | 장소 형식(`Place`): 물체, 충돌 사각형, 경계, 시작점, 사람 자리(`spots`), 출구, 조명(`env`), 높은 건물을 화면에 담는 `cameraAhead` |
| `src/world/places/*.ts` | `airport`, `rental`, `sushi`(가게 안), `minpaku`(저녁), `yufuin`(흐림, 호수), `golf`(아침), `tower`(오후, 모모치 해변), `seaside`(비), `tenjin`, `izakaya`(밤, 가게 안) |
| `src/dialogue.ts` | 회화 창: 상대 대사(TTS) → 내 차례 🎤 말하기(3번까지) / 보기에서 고르기 → 결과 |
| `src/listen.ts` | 음성 인식(Web Speech API, `ja-JP`). https·localhost에서만 |
| `src/match.ts` | 채점: Mylingo `lib/engine/speech_match.dart`와 같은 규칙(정규화 후 유사도 75%) + 숫자→한자, Wi-Fi 표기 |
| `src/content.ts` | 콘텐츠 타입·불러오기, `distractors`(오답 보기: Mylingo 앱과 같은 규칙) |
| `src/speech.ts` | 일본어 TTS (Web Speech API, 사람마다 pitch) |
| `src/progress.ts` | 끝낸 회화(최고 정확도)·도달한 장소·설정을 localStorage에 저장 (`mylingomachi:v2`) |

- 스택: Vite 8, TypeScript 7, Three.js r187 (`PCFSoftShadowMap`·`Clock`은 r187에서 없어지거나 경고 → `PCFShadowMap`, 직접 계산한 dt)
- 좌표: x 오른쪽, z 카메라 쪽(+z가 화면 아래), y 위. 카메라는 고정 방향으로 위에서 비스듬히 따라간다. 사람은 +z를 볼 때 rotation.y = 0
- CSS2D 이름표는 `transform`으로 위치가 잡히므로 애니메이션은 `translate` 속성으로 한다
- 회화 화면 흐름과 문구는 Mylingo 앱의 회화 화면(`lib/screens/dialogue_screen.dart`)과 맞춘다

## 현재 상태와 다음 후보

- 완료: 3D 장소 10곳(공항·렌터카·초밥집·숙소·유후인·골프장·타워·바닷가 식당·텐진·이자카야), 가족 따라오기, 마이크 대화, 길찾기, 진행 저장. e2e PC·폰 통과
- 확인 못 한 것: 실제 소리와 실제 마이크 인식(헤드리스는 음소거·가짜 인식기). 사용자 기기에서 확인 필요
- 다음 후보:
  1. 장소 사이 이동 장면(셔틀버스·운전) 애니메이션
  2. 장소 추가: 6일차 출발(렌터카 반납·출국 공항), 다자이후, 하카타역, 편의점
  3. GitHub Pages 배포 (https라 폰 마이크가 바로 됨. `vite.config.ts`의 `base: './'`는 이미 설정됨)
  4. 여행 회화를 Mylingo 앱에도 유닛으로 넣을지 사용자와 정하기
