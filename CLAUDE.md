# MylingoMachi — 작업 안내

여행지를 3D로 걸어 다니며 만나는 사람들과 **마이크로 직접 대화**를 하는 웹 학습 공간. 시작 화면에서 여행을 고른다:
- **후쿠오카 가족여행**(일본어, 작년에 다녀온 실제 여행)
- **시카고 HIMSS 출장**(영어, 2027년 4월 예정)
- **일본 생활 섹션 1~4**(일본어, 2026-12-10 사용자 요청): Mylingo 일본어 과정의 회화 75개를 섹션마다 여행 하나로 전부. 실제 여행이 아니라 지어낸 동네(みどり市)에서 Mylingo 회화 속 "나"(일본에서 일하는 한국인 김)로 말한다
- **영어 섹션 1~4**(영어, 2026-12-11 사용자 요청 "이제 영어 회화 작업"): Mylingo 영어 과정의 회화 47개를 섹션마다 여행 하나로 전부. 회화 내용대로 "나"(김민수)는 서울에 살며 일하고(외국인 동료·룸메이트·언어 교환 모임), 해외로는 지어낸 미국 도시 Maple Bay에 간다

형제 프로젝트 **Mylingo**(Flutter 안드로이드 앱, https://github.com/songseungyul/mylingo)의 레슨 콘텐츠(일본어 회화·영어 문장)를 쓴다.

## 사용자와 일하는 방식

- 사용자는 한국어로 대화한다. 답도 한국어로, 짧고 분명하게
- 사용자 본인이 학습자다: 히라가나 없이(한글 발음으로) 일본어 회화를 배우고, 영어는 단어는 알지만 문장 만들기가 약함
- 여행 순서는 사용자가 작년에 실제로 다녀온 후쿠오카 가족여행 동선이다: 공항 → 렌터카 → 초밥집 → 에어비앤비 숙소 → (2일차) 유후인 → (3일차) 후쿠오카 국제 컨트리클럽(아내와 2인 라운딩) → 후쿠오카 타워 → (4일차) 비 오는 바닷가 식당 → (5일차) 텐진 쇼핑 → 이자카야(마지막 밤). 사진상 여행은 6/21~6/26(6일). 텐진 날짜는 사진이 없어 정한 값 세부(이름·출발지 등)는 모르니 지어내지 않는다
- `photo/`에 사용자가 그 여행 사진을 두었다(git 제외). **생김새 참고용으로만** 보고, 게임·저장소·배포에 넣지 않는다. 사진 속 얼굴·번호판·서류 내용은 파일에 옮기지 않는다. 사진에서 확인한 것: 숙소는 하얀 2층 현대식 집(발코니·나무 데크·잔디), 렌터카는 검은 SUV, 골프장은 삼나무 사이 페어웨이, 타워는 거울 유리 삼각기둥과 돌계단 광장·장갑 벽화, 근처 모모치 해변. 사진 날짜로 본 순서: 6/21 초밥집(綾月寿司)·숙소, 6/22 유후인 삼나무 숲길·긴린코, 6/23 오전 골프·오후 타워, 6/24 바닷가 식당(비, 海鮮丼 2,100円), 6/25 저녁 이자카야, 6/26 출발
- 시카고 출장(영어): HIMSS27(2027-04-05~08, McCormick Place)에 **병원 동료 둘**과 간다. 4/4 오헤어 도착 → 학회장과 이어진 **Hyatt Regency McCormick Place**(사용자가 고름, 아직 예약 전. 공식 예약 창구는 onPeak)에서 **5박** → 4/5 밀레니엄 파크·건축 보트 투어 → 4/6 등록·전시장 → 4/7 세션·윌리스 타워 스카이덱 → 4/9 출국. 관광지(밀레니엄 파크·건축 크루즈·스카이덱)는 사용자가 골랐다. 항공편·터미널·직업 세부는 모르니 지어내지 않는다(대사는 "한국의 병원에서 일해요" 수준)
- 사용자는 2D 도형 그래픽을 "구리다"며 싫어했다 → 3D. 보기 좋은지가 중요하다: 바꾼 뒤엔 `npm run shots` 스크린샷을 직접 보고 확인
- 사용자는 고르기보다 **실제로 말하는 대화**를 좋아한다 → 내 차례의 기본은 마이크
- **비용 0원 원칙**: 유료 API·구독·유료 서버를 쓰지 않는다. 로컬 LLM도 불가(사내망). 무료 정적 호스팅(GitHub Pages, Cloudflare Pages)과 브라우저 내장 기능(Web Speech API: TTS·음성 인식)만
- 사용자가 Mobbin 유료 플랜을 쓰고 있어 UI 레퍼런스가 필요하면 Mobbin MCP를 써도 된다
- 커밋·푸시는 사용자가 요청할 때만. 저장소가 공개일 수 있으니 이름·이메일·로컬 경로 같은 개인 정보를 파일에 넣지 않는다
- "됐다"고 말하기 전에 직접 확인한다: 타입체크·빌드 + 브라우저 확인(아래 e2e). 확인 못 한 것은 못 했다고 말한다

## 콘텐츠 규칙 (중요)

- **Mylingo 콘텐츠의 원본은 Mylingo 저장소**다. `vendor/mylingo`(git submodule)는 읽기 전용으로 쓰고 여기서 고치지 않는다. Mylingo 문장을 고치려면 Mylingo에서 고치고 그쪽 검증 도구(`tools/validate_content.py`)를 통과시킨 뒤 푸시 → `git submodule update --remote vendor/mylingo`
- **시카고 출장 전용 회화**는 `content/trip/en.json`(Mylingo 영어 형식 `docs/영어-레슨-형식.md`, 유닛 id `trip-chicago`, 회화 id `chi-dN`). 내 차례는 블록(`|`)과 역할(`roles`: S V O C P T A J X SV)로 쓰고 `npm run check-trip-en`(Mylingo `validate_en.py`로 검사). Mylingo 영어 문장은 id로 가리킨다(예: `e11.passport`, `e01.korea`). 하이픈 단어(Chicago-style)는 음성 인식이 띄어 써서 채점이 깨지니 피한다
- **일본 생활 섹션 1~4**(`src/trips/life.ts`)는 Mylingo 일본어 회화 `ja-uNN-dK` 75개를 **한 번씩 전부** 쓴다. 모든 사람이 필수라 끝까지 가면 섹션 전부를 한 것. Mylingo에 회화가 늘거나 바뀌면 여기에도 넣는다(빠진 것 확인: 75개 목록과 `life.ts`의 id 비교). 진행 기록은 여행마다 따로라 후쿠오카에서 쓴 회화를 다시 써도 된다. 후쿠오카 여행에는 섞지 않는다(실제 여행에 없던 일을 지어내게 됨)
- **영어 섹션 1~4**(`src/trips/english.ts`, 여행 id `eng1`~`eng4`)는 Mylingo 영어 회화 `en-uNN-d1` 47개를 한 번씩 전부 쓴다(규칙은 일본 생활과 같음). 서울 장소는 한글 간판, 해외(Maple Bay) 장소는 영어 간판. 장소는 일본 생활·시카고 장소를 `withSigns(바꿀 글자, 만들기)`로 간판 글자만 바꿔 다시 쓴다(`kit.ts`: 간판 텍스처가 `signText`를 거친다). 바꿀 글자가 빠진 일본어 간판은 콘솔 경고 → `npm run shots`가 실패한다. 실제 브랜드가 보이는 장소(하얏트 등)는 다시 쓰지 않는다(지어낸 장면에 실제 회사를 넣게 됨). 시카고 여행 자체는 그대로
- 전화 회화는 `NpcDef.phone: true`: 사람 대신 울리는 휴대폰(`PhoneProp`)이 그 자리에 선다. 이름은 '📱 …'로
- **후쿠오카 여행 전용 회화**(입국 심사·세관·렌터카·숙소 체크인·초밥집·유후인·골프장·타워 매표소·바닷가 식당·이자카야)는 Mylingo에 없어서 `content/trip/ja.json`에 둔다(Mylingo 형식, 유닛 id `trip-fukuoka`, 회화 id `trip-dN`, 문장 id `trip.*`). `kana`로 쓰고 `npm run build-trip`을 돌리면 Mylingo의 도구(`vendor/mylingo/tools`)로 `pron`·`tts`를 채우고 검사한다. 한글 발음을 손으로 쓰지 않는다. Mylingo에 이미 있는 문장은 그 id를 그대로 가리킨다(예: `u01.arigatou`, `u22.waifaino`)
- Mylingo 저장소는 비공개라 Vercel 같은 호스팅 빌드는 서브모듈을 못 받는다. 그때 `sync-content.mjs`가 `vendor/mylingo`를 직접 받아온다(서브모듈이 고정한 커밋, 환경변수 `MYLINGO_TOKEN` = Mylingo 읽기 권한 GitHub 토큰)
- `scripts/sync-content.mjs`가 Mylingo `content/{ja,en}/unit*.json` + `content/trip/{ja,en}.json` → `public/content/{ja,en}.json`(생성물, git 제외)로 묶는다. dev/build 전에 자동 실행
- 콘텐츠 형식: Mylingo의 `docs/레슨-형식.md`(일본어: `pron` 한글 발음·`ja`·`tts` 가나·`ko`·`avoid`), `docs/영어-레슨-형식.md`(영어: `en` 블록·`roles`·`alt`·`ko`). `src/content.ts`가 둘 다 한 모양(`Item`: `text`·`tts`·`pron?`·`blocks?`·`roles?`)으로 읽는다

## 명령

```bash
npm install                 # 처음 한 번 (submodule이 비어 있으면 git submodule update --init)
npm run dev                 # http://localhost:5173 (PC는 localhost라 마이크 됨)
npm run dev:phone           # https (자체 서명 인증서) → 같은 와이파이 폰에서 마이크까지
npm run typecheck           # tsc --noEmit
npm run build               # 타입체크 + dist/ 정적 사이트
npm run build-trip          # content/trip/ja.json 발음 채우기·검사 (Python)
npm run check-trip-en       # content/trip/en.json 검사 (Python, Mylingo validate_en)
npm run e2e -- http://localhost:5173/   # 후쿠오카 전체 진행 확인 (PC 화면), dev 서버가 떠 있어야 함
npm run e2e -- http://localhost:5173/ --trip chicago   # 시카고 전체 진행 확인
npm run e2e -- http://localhost:5173/ --trip life1     # 일본 생활 섹션 1 (life1~life4): 모든 사람·모든 회화
npm run e2e -- http://localhost:5173/ --trip eng1      # 영어 섹션 1 (eng1~eng4): 모든 사람·모든 회화
npm run e2e:mobile                       # 같은 확인을 폰 화면(412x915, 터치)으로 (-- --trip chicago)
npm run e2e:link -- http://localhost:5173/   # 앱 링크(?trip=lifeN|engN&dialogue=…): 장소·표시·그 회화가 열리는지 (폰 화면)
npm run shots -- http://localhost:5173/ # 장소 스크린샷 (PC·폰). --trip chicago|life1~4|eng1~4, --only 2,3, --pc|--mobile. 장소 수는 게임에서 읽음
```

- e2e는 설치된 Chrome을 puppeteer-core로 조종한다(브라우저 다운로드 없음). 다른 경로면 `CHROME` 환경변수. 스크린샷은 `e2e-out/`(git 제외)
- e2e는 가짜 음성 인식기(`window.SpeechRecognition` 대체)를 넣어 내 차례의 정답(`[data-expect]`)을 "들은" 것으로 만든다. 한 번은 일부러 잘못 들어 다시 말하기도 확인한다. `window.__machiFast = true`면 TTS·대기를 건너뛴다
- e2e 흐름(후쿠오카): 시작 화면 마이크 확인 → 공항 3 → 렌터카 2 → 초밥집 2 → 숙소 1 → 유후인 3 → 골프장 2 → 타워 2 → 바닷가 식당 3 → 텐진 5 → 이자카야 1 → 여행 완료 화면. 시카고: 시작 화면에서 여행 고르기 → 오헤어 4 → 호텔 2 → 밀레니엄 파크 3 → 강 2 → 등록 2 → 전시장 2 → 세션 2 → 스카이덱 2 → 출국 2 → 완료. 일본 생활(`--trip lifeN`): 장소마다 `window.__machi.pending()`이 빌 때까지 모든 사람과 모든 회화 → 완료(섹션 1~4: 11·15·17·32개). 영어 섹션(`--trip engN`)도 같은 방식(11·12·15·9개). 사람·출구는 화면 좌표(`window.__machi.npcScreen(id)`, `exitScreen()`)를 탭해서 간다. 페이지 오류가 있으면 실패
- `?trip=chicago&chapter=N`(후쿠오카 0~9, 시카고 0~8, life1 0~3, life2 0~4, life3 0~7, life4 0~8, eng1 0~3, eng2 0~6, eng3 0~6, eng4 0~4)으로 장소를 바로 열 수 있다. `trip`이 없으면 마지막에 고른 여행
- **Mylingo 앱 연결**: 앱 일본어 과정의 섹션 N = `lifeN`, 영어 과정의 섹션 N = `engN`(2026-12-11부터, 영어는 `dialogue=en-uNN-d1`). 앱은 섹션 제목의 '실전 회화'(도착 전 섹션은 🔒)로 `?trip=lifeN`(시작 화면)을, 끝낸 회화 레슨의 '실전'과 회화 결과 화면의 '실전 회화로 말해 보기'로 `?trip=lifeN&dialogue=ja-uNN-dK`를 크롬 탭(Custom Tabs)으로 연다. 앱 안 WebView는 음성 인식이 없어서 쓰지 않는다. `dialogue`가 있으면 그 회화가 있는 장소를 열고 할 일 목록을 펼쳐 그 줄을 표시하고(아래 안내 줄도), 그 사람에게 말을 걸면 다른 회화보다 그 회화를 먼저 한다. 저절로 걸어가 말을 걸지 않는다: 크롬은 페이지를 한 번 누르기 전에는 TTS를 막는다. 그래서 `life.ts`·`english.ts`에서 회화를 다른 섹션(여행)으로 옮기면 앱 링크가 깨진다. 같은 섹션 안에서 장소·사람을 옮기는 건 괜찮다
- 진행 기록은 앱(SharedPreferences)과 여기(localStorage)가 따로다
- 한 회화 id는 한 사람에게만 준다(끝낸 기록이 회화 id로 저장되어 두 번째 사람은 이미 끝난 것으로 보임)
- 콘텐츠(`content/trip/ja.json`·`en.json`)를 바꾸면 dev 서버가 떠 있어도 `npm run sync-content`를 다시 돌린다(안 하면 "dialogues not found" 오류)
- 헤드리스 Chrome은 프레임이 느리다: 이동은 "조건이 될 때까지 기다리기"로 확인
- Windows: cmd에서는 드라이브 이동에 `cd /d`가 필요하다

## 구조

| 파일 | 역할 |
|---|---|
| `src/main.ts` | 시작 화면(여행 고르기·마이크 확인), 장소 이동 카드, HUD·할 일 목록, 설정(다른 여행 고르기), 여행 완료 |
| `src/trip.ts` | 여행 형식(`Trip`·`Chapter`·`NpcDef`)과 목록(`trips`) |
| `src/trips/fukuoka.ts`, `src/trips/chicago.ts`, `src/trips/life.ts`(일본 생활 섹션 1~4), `src/trips/english.ts`(영어 섹션 1~4, 장소마다 바꿀 간판 글자) | 여행별 장소: 사람(이름, 생김새, 회화 id 목록, 필수 여부, 목소리 높이), 떠나는 조건(`toLeave`), 따라오는 사람(`party`, 골프장은 아내만), 목록용 짧은 이름(`short`), 장소 이름(`local`, 그 나라 말)과 한글 읽기(`pron`), 시작·완료 문구 |
| `src/lang.ts` | 지금 여행의 언어. 음성 인식(`ja-JP`/`en-US`)·TTS·채점이 따른다 |
| `src/world/world.ts` | Three.js 세계: 조명·그림자, 이동(키·탭), 충돌, 가족 따라오기, 지나가는 사람, NPC 이름표(CSS2D), 출구, 대화 카메라 |
| `src/world/nav.ts` | 격자 A* 길찾기(탭한 곳·사람까지 장애물 돌아가기) |
| `src/world/kit.ts` | 코드로 만드는 로우폴리 소품(이미지·모델 파일 없음). 간판 글자는 캔버스 텍스처 |
| `src/world/place.ts` | 장소 형식(`Place`): 물체, 충돌 사각형, 경계, 시작점, 사람 자리(`spots`), 출구, 조명(`env`), 높은 건물을 화면에 담는 `cameraAhead` |
| `src/world/places/*.ts` | `airport`, `rental`, `sushi`(가게 안), `minpaku`(저녁), `yufuin`(흐림, 호수), `golf`(아침), `tower`(오후, 모모치 해변), `seaside`(비), `tenjin`, `izakaya`(밤, 가게 안) |
| `src/world/places/chicago/*.ts` | `ohare-arrival`, `hyatt`(저녁 로비), `millennium`(클라우드 게이트), `river`(보트 투어 선착장), `registration`, `expo`, `session`, `skydeck`(밤), `ohare-departure` |
| `src/world/places/life/*.ts` | 일본 생활 13곳: `street`, `cafe`, `shokudo`, `apartment`(낮·저녁), `home`(낮·저녁), `office`(비 옵션), `station`, `hotel`, `museum`, `clinic`, `park`, `lobby`, `cityhall`. `common.ts`: 방 껍데기(`room`, 카메라 쪽 벽은 낮게)·책상·의자·선반 등. 같은 장소를 여러 섹션이 쓰므로 `spots`는 넉넉히 두고 여행마다 일부만 쓴다. 공항은 후쿠오카 `airport`를 `life.ts`에서 시작점·전화 자리만 바꿔 다시 씀. `home(evening, western)`: western이면 다다미 방 대신 러그·안락의자(서울 집). `shokudo(menu)`: 메뉴를 바꿀 수 있고 `wide`면 영어용 큰 메뉴판 |
| `src/world/places/english/airplane.ts` | 비행기 안(왼쪽이 앞, 가운데 통로, 3-3 좌석, 앉은 승객은 서 있는 walker를 좌석 사이에 둠) |
| `src/dialogue.ts` | 회화 창: 상대 대사(TTS) → 내 차례 🎤 말하기(3번까지) / 보기에서 고르기 → 결과. 영어는 문장을 블록+역할(누가·한다·무엇을)로 보여 주고, 도전 모드는 블록 뼈대만 |
| `src/listen.ts` | 음성 인식(Web Speech API, 여행 언어). https·localhost에서만 |
| `src/match.ts` | 채점. 일본어: Mylingo `lib/engine/speech_match.dart`와 같은 규칙(정규화 후 유사도 75%) + 숫자→한자, Wi-Fi 표기. 영어: `english_speech_match.dart`와 같은 규칙(축약형·숫자 풀어 쓰기, 단어 단위 80%) |
| `src/content.ts` | 콘텐츠 타입·불러오기, `distractors`(오답 보기: Mylingo 앱과 같은 규칙) |
| `src/speech.ts` | TTS (Web Speech API, 여행 언어, 사람마다 pitch) |
| `src/progress.ts` | 여행마다 끝낸 회화(최고 정확도)·도달한 장소, 공통 설정, 마지막에 고른 여행을 localStorage에 저장 (`mylingomachi:v3`, 예전 `v2`는 후쿠오카로 옮겨 옴) |

- 스택: Vite 8, TypeScript 7, Three.js r187 (`PCFSoftShadowMap`·`Clock`은 r187에서 없어지거나 경고 → `PCFShadowMap`, 직접 계산한 dt)
- 좌표: x 오른쪽, z 카메라 쪽(+z가 화면 아래), y 위. 카메라는 고정 방향으로 위에서 비스듬히 따라간다. 사람은 +z를 볼 때 rotation.y = 0
- CSS2D 이름표는 `transform`으로 위치가 잡히므로 애니메이션은 `translate` 속성으로 한다
- 회화 화면 흐름과 문구는 Mylingo 앱의 회화 화면(`lib/screens/dialogue_screen.dart`)과 맞춘다

## 현재 상태와 다음 후보

- 완료: 후쿠오카 3D 장소 10곳(공항·렌터카·초밥집·숙소·유후인·골프장·타워·바닷가 식당·텐진·이자카야), 시카고 3D 장소 9곳(오헤어 도착·하얏트·밀레니엄 파크·강 보트 투어·등록·전시장·세션·스카이덱·오헤어 출국)과 영어 회화 18개(`chi-d1`~`chi-d18`), 시작 화면 여행 고르기, 가족·동료 따라오기, 마이크 대화, 길찾기, 진행 저장. 두 여행 모두 e2e PC·폰 통과. 일본 생활 섹션 1~4(Mylingo 일본어 회화 75개 전부, 장소 13곳, 전화 소품). 영어 섹션 1~4(Mylingo 영어 회화 47개 전부, 간판만 바꾼 장소 + 비행기 안)
- GitHub Pages 배포: `.github/workflows/pages.yml`(main에 푸시하면 빌드·배포, Actions 비밀 `MYLINGO_TOKEN` 필요). 회사망은 `*.vercel.app`·`pages.dev`를 막고 `github.io`는 열림
- 전시장 부스 회사(MediMind AI, CareChart EMR, VitalSync, Nexa Health Cloud, PulseIQ Analytics)는 지어낸 이름이다. 실제 회사 이름을 쓰지 않는다. 일본 생활의 みどり市·みどり商事·さくら荘·まんぷく食堂 등도 지어낸 이름. 영어 섹션의 Maple Bay·Harbor Hotel·Harbor Coffee·Maple Diner·한솥 식당·카페 나무그늘도 지어낸 이름(Mylingo 회화의 Bella's Kitchen은 원문 그대로)
- 일본 생활의 단어(약 2,000개)는 3D에 넣지 않았다(회화에 나오는 것만). 검토 때 제안한 것(아직 정하지 않음): 구체적인 물건 이름은 "소품을 눌러 이름 말하기"로 일부 넣고, 나머지는 Mylingo 앱에 맡긴다
- 확인 못 한 것: 실제 소리와 실제 마이크 인식(헤드리스는 음소거·가짜 인식기). 사용자 기기에서 확인 필요
- 다음 후보:
  1. 장소 사이 이동 장면(셔틀버스·운전·택시) 애니메이션
  2. 장소 추가: 후쿠오카 6일차 출발(렌터카 반납·출국 공항), 다자이후, 하카타역, 편의점 / 시카고 호텔 조식·식당, 딥디시 피자
  3. 여행 회화를 Mylingo 앱에도 유닛으로 넣을지 사용자와 정하기
