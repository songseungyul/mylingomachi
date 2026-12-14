# Mylingo Machi

3D로 만든 여행지를 걸어 다니며, 만나는 사람들과 **마이크로 직접 말하며** 배우는 웹 학습 공간입니다. 시작 화면에서 여행을 고릅니다.

- 🏮 **텐진의 밤** (일본어 1인칭 포장마차 체험)
- 🗾 **후쿠오카 가족여행** (일본어)
- 🏙️ **시카고 HIMSS 출장** (영어)
- 🏪🏠🚉🏢 **일본 생활 섹션 1~4** (일본어): Mylingo 일본어 과정의 회화 75개 전부
- 🧳🗽🗣️💬 **영어 섹션 1~4** (영어): Mylingo 영어 과정의 회화 47개 전부

[Mylingo](https://github.com/songseungyul/mylingo) 앱의 레슨 콘텐츠(일본어 회화·영어 문장)를 씁니다. 서버 없이 동작하고 비용은 0원입니다.

## 텐진의 밤 (일본어 1인칭 체험)

시작 화면에서 텐진의 밤을 선택하거나 `?trip=night&chapter=0`으로 입장합니다. 기존 회화 두 편의 문장 연습 과정은 `?trip=night&chapter=0&practice=1`로 열 수 있습니다.

- WASD로 걷고 방향키 ← → 또는 드래그로 시선을 돌립니다. R로 뒤돌고, 바닥이나 사장님을 눌러 이동할 수 있습니다.
- 라멘집 미닫이문을 클릭하거나 문 앞에서 E를 눌러 엽니다. W로 안에 들어가거나 ‘카운터로 들어가기’를 누르면 사장님이 말을 겁니다. 대화 종료 후 R로 뒤돌아 문 앞에서 E를 눌러 나갑니다. 한글 자막은 상단에서 켤 수 있습니다.
- 인원 1~4명과 메뉴 다섯 가지를 지원합니다. 메뉴판에서 합계 4개까지 선택하거나 “豚骨ラーメンを二つと餃子を一つお願いします”처럼 말합니다. 주문을 확인한 후 “お会計をお願いします”로 계산을 요청하고 현금 또는 카드를 선택합니다. 실제 결제는 없습니다.
- 대화는 정해진 상황과 표현을 인식하는 방식입니다. 마이크 없이도 보기와 메뉴판으로 진행할 수 있습니다. 직접 말한 횟수와 재시도 횟수는 회화 참여 기록입니다.
- 사장님의 얼굴 영상과 일본어 대사는 로컬 파일로 재생합니다. 자동 음성 인식은 브라우저 설정에 따라 외부 서비스를 이용할 수 있습니다.
- 개발 서버 실행 후 `node scripts/e2e/yatai.mjs http://localhost:5173/`로 테스트합니다. `--mobile`은 휴대폰 화면을, `--sound`는 실제 대사 파일 재생을 확인합니다. 테스트의 마이크 입력은 모의 값입니다.

## 일본어와 영어 코스의 1인칭 조작과 대화

후쿠오카 가족여행 10곳, 일본 생활 26곳, 시카고 출장 9곳, 영어 섹션 23곳에서 같은 조작을 사용합니다.

- 미닫이문을 누르거나 E를 누르면 문 앞으로 이동해 문을 엽니다. W로 걸어 들어가거나 E를 한 번 더 눌러 첫 대화 상대에게 갑니다. 거리와 공원은 바로 걸을 수 있습니다.
- WASD 또는 바닥을 눌러 이동하고, ← → 또는 드래그로 방향을 바꿉니다. R이나 ‘뒤돌기’ 버튼으로 뒤를 봅니다.
- 사람을 누르거나 가까이서 상대를 보고 E를 누르면 대화합니다. 상대가 먼저 말을 거는 장면에서는 처음에 정면으로 걸어가도 대화가 시작됩니다. ‘할 일’에서 원하는 회화를 고르면 해당 상대에게 이동합니다. 앱에서 특정 회화로 연결하면 입구를 건너뜁니다.
- 대화 중에도 3D 장면이 이어집니다. 상단에서 한글 자막을 끄거나 대화 기록을 열어 다시 들을 수 있습니다. 소품은 눌러서 살펴보세요.
- 일본어 인물 48명과 영어권 인물 16명을 사용합니다. 대화 중에는 인물별 얼굴의 3D 좌표를 사용해 고개, 눈꺼풀, 턱과 입술을 실시간으로 움직입니다. 전화는 영상 통화로 열립니다.
- 상대방 대사는 프로젝트에 저장한 합성 음성을 재생합니다. 일본어 427개, 영어 361개 파일에 발음별 시작 시각과 25ms 단위의 소리 크기가 들어 있는 시간표를 연결했습니다. 다시 듣기와 느린 재생도 오디오의 재생 위치에 맞춥니다. 입 모양은 몇 가지 대표 형태를 섞어 근사합니다.
- 해당 파일이 없으면 브라우저 음성 합성으로 읽습니다. 이때만 일본어 가나와 영어 CMUdict 발음 사전, 브라우저가 알려 주는 단어 경계를 기준으로 발음 시간을 추정합니다.
- 68개 장소의 회화 157편에 선택에 따라 상대의 다음 말이나 결말이 달라지는 분기 181개가 있습니다. 그중 18개에서는 다시 질문을 받습니다. 표시된 두 답변 중 하나를 말하거나 보기에서 고르세요. ‘또는’ 버튼으로 다른 답변의 발음과 뜻을 확인할 수 있습니다. 주소 끝에 `&practice=1`을 붙이면 원래 순서로 연습합니다.
- 바닷가 식당에서는 같은 방문 중에 주문을 마치고 계산하면 덮밥 수량과 커피 선택이 금액에 반영됩니다. 커피는 회화 연습용으로 330엔을 책정했습니다.
- `npm run dev` 실행 후 `node scripts/e2e/japan.mjs http://127.0.0.1:5173/`로 경로와 대표 장면을 확인할 수 있습니다. 개발 서버 포트에 맞춰 주소를 변경하세요.

## 후쿠오카 가족여행 (일본어)

| | 장소 | 대화 |
|---|---|---|
| 1 | 福岡空港 후쿠오카 공항 | 입국 심사 → 세관 → 안내 데스크(렌터카 타는 곳) |
| 2 | レンタカー 렌터카 영업소 | 카운터에서 빌리기(보험·내비) → 주차장에서 차 받기(ETC·카시트) |
| 3 | お寿司屋さん 초밥집 (1일차) | 인원 말하고 카운터 자리 → 추천 주문 · 초밥 장인과 이야기 |
| 4 | 民泊 에어비앤비 숙소 (저녁) | 집주인과 체크인(와이파이·쓰레기·체크아웃) · 옆집 사람과 인사 |
| 5 | 湯布院 유후인 · 긴린코 호수 (2일차) | 주차장 → 고로케 사 먹기 → 호수 가는 길 묻기 · 갤러리 |
| 6 | 福岡国際カントリークラブ 골프장 (3일차, 아내와 2인 라운딩) | 프런트 체크인(인원·출발 시간) → 1번 홀 출발 안내 · 클럽하우스 레스토랑 |
| 7 | 福岡タワー 후쿠오카 타워 · 모모치 해변 | 전망대 표 사기 → 가족사진 부탁 · 바닷가 카페 |
| 8 | 海辺の食堂 바닷가 식당 (4일차, 비) | 창가 자리 → 해산물 덮밥 주문 → 카드로 계산 |
| 9 | 天神 텐진 쇼핑 거리 (5일차) | 옷 가게, 명란 가게, 카페, 드러그스토어, 과일 가게, 포장마차, 길 묻기 (5개 하면 다음으로) |
| 10 | 居酒屋 이자카야 (마지막 밤) | 마실 것 주문, 벽 메뉴 묻기(ごまさば) · 옆자리 손님과 인사 → 여행 완료 |

## 시카고 HIMSS 출장 (영어)

HIMSS27(2027년 4월 5~8일, McCormick Place)에 병원 동료 둘과 가는 출장. 4/4 도착, 학회장과 이어진 Hyatt Regency McCormick Place에서 5박.

| | 장소 | 대화 |
|---|---|---|
| 1 | O'Hare 오헤어 공항 (4/4) | 입국 심사(출장·HIMSS·5박·호텔·병원) → 세관 → 택시 · 짐 찾다 헷갈린 가방 |
| 2 | Hyatt Regency 호텔 (저녁) | 체크인(예약·여권·조식) → 컨시어지에게 관광 묻기 · 로비 카페 |
| 3 | Millennium Park (4/5 오전) | 클라우드 게이트 앞에서 말 걸기 → 사진 부탁 → 핫도그(케첩 빼고) · 지하철역 묻기 |
| 4 | Chicago River 건축 보트 투어 | 표 사기(인원·가격·바깥 자리) → 가이드에게 윌리스 타워 묻기 |
| 5 | McCormick Place 학회 등록 (4/6) | 배지 받기 → 전시장 묻기 · 커피 카트 |
| 6 | 전시장 | 의료 AI 부스(한국어 되나요·데모) → EMR 부스 명함 교환 |
| 7 | 세션 (4/7) | 발표자에게 질문 → 커피 브레이크에 다른 참가자와 스몰토크 |
| 8 | Willis Tower Skydeck (저녁) | 표 사기 → 유리 발코니(레지)에 서기 |
| 9 | O'Hare 출국 (4/9) | 탑승 수속(짐·통로 자리) → 보안 검색 · 탑승구(지연 안내) → 출장 완료 |

- 내 차례에는 뜻과 함께 영어 문장을 **블록(누가·한다·무엇을·어디서…)**으로 보여 줍니다(Mylingo 영어 과정과 같은 이름). 도전 모드에서는 블록 뼈대만 보이고 💡로 문장을 엽니다
- 채점은 Mylingo 앱의 영어 규칙과 같습니다(대소문자·문장부호 무시, I'm = I am, 숫자 = 단어, 단어 80%)

## 일본 생활 섹션 1~4 (일본어, Mylingo 회화 전부)

Mylingo 일본어 과정의 섹션마다 여행 하나. 지어낸 일본 동네(みどり市)에서 Mylingo 회화 속 "나"(일본에서 지내며 일하는 한국인 김)로 말합니다. 장소의 사람과 모두 이야기해야 다음 장소로 가므로, 끝까지 가면 그 섹션의 회화를 전부 한 것입니다.

| 섹션 | 유닛 | 회화 | 장소 |
|---|---|---|---|
| 🏪 1 생존 회화 | 1~5 | 11 | 상점가 → 카페 → 정식집 → 아파트 앞(저녁) |
| 🏠 2 N5 기초 | 6~20 | 15 | 회사(비) → 역 앞 → 친구 집 → 미술관·정원 → 호텔 |
| 🚉 3 N5 확장 | 21~35 | 17 | 공항 → 중앙역(매표 창구·파출소) → 호텔 → 병원 → 새 동네 → 대학 공원 → 회사 → 정식집 |
| 🏢 4 N4 | 36~65 | 32 | 대학 공원 → 역 → 회사(아침) → 회사(오후) → 거래처·면접 → 시청·우체국 → 상점가 → 카페 → 동료 집 |

- 전화 회화(유닛 19·34·42·46·54·62)는 사람 대신 **울리는 휴대폰**이 서 있고, 다가가서 받으면 대화가 시작됩니다
- 공항은 후쿠오카 공항 장소를 다시 씁니다

## 영어 섹션 1~4 (영어, Mylingo 회화 전부)

Mylingo 영어 과정의 섹션마다 여행 하나. Mylingo 회화 속 "나"(서울에 살며 일하는 김민수)로, 서울에서는 외국인 동료·룸메이트·친구와, 해외에서는 지어낸 미국 도시(Maple Bay)에서 영어로 말합니다. 서울 장소는 한글 간판, 해외 장소는 영어 간판입니다. 일본 생활처럼 모든 사람과 이야기해야 다음 장소로 갑니다.

| 섹션 | 유닛 | 회화 | 장소 |
|---|---|---|---|
| 🧳 1 문장의 뼈대 | 1~11 | 11 | (해외) 공항 → 호텔 → 시장 거리 → 카페 |
| 🗽 2 시간과 태도 | 12~23 | 12 | (서울) 회사 → 카페 → 식당 → (해외) 공항 분실물 센터 → 구시가지 광장 → 다이너 → 시장 거리 |
| 🗣️ 3 문장 잇기 | 24~38 | 15 | (서울) 회사 → 집(룸메이트) → 언어 교환 모임 → 골목 시장 → 친구 생일 파티 → (해외) 시장 거리 → 공항 출국장 |
| 💬 4 대화 이어 가기 | 39~47 | 9 | (서울) 집(아침) → 회사 → 골목 시장 → 카페 → 출장 가는 비행기 안 |

- 장소는 일본 생활·시카고 장소를 간판 글자만 바꿔 다시 씁니다(`kit.ts`의 `withSigns`). 비행기 안은 새로 만든 장소입니다
- 전화 회화(유닛 10·16·26·39)는 울리는 전화기로

## 공통

첫 클릭이나 키 입력 후 장소에 맞는 환경음이 재생됩니다. 문을 열고 안으로 들어가면 거리 소리에서 실내 소리로 전환됩니다. 대화 중에는 음량이 낮아지고 마이크가 켜지면 한 번 더 낮아집니다. 화면의 환경음 버튼으로 끄거나 다시 켤 수 있으며 선택은 브라우저에 저장됩니다. 텐진의 밤은 기존의 빗소리와 주방 효과음을 유지합니다. 그 외 장소에서는 [현장 녹음 16종](public/ambience/CREDITS.txt)을 조합합니다.

- 조작: 방향키·WASD, 또는 바닥·사람을 누르면 길을 찾아 걸어감. 사람 가까이에서 Space·E·"말 걸기"
- 📋 할 일 목록의 항목을 누르면 그 사람에게 걸어감
- 회화: 상대 말은 음성 + 한글 발음 + 일본어 + 뜻. 내 차례에는 **🎤를 누르고 말하면** 음성 인식으로 확인(Mylingo 앱과 같은 채점 규칙). 세 번 틀리거나 마이크를 못 쓰면 4지선다로 고르기
- 설정: 한글 발음 바로 보이기(끄면 도전 모드), 일본어 글자, 마이크 저절로 켜기, 장소 바로 가기
- 가족(시카고는 동료, 일본 생활·영어 섹션은 혼자)이 뒤를 따라 걸어요. 진행 상황은 여행마다 이 브라우저에만 저장(localStorage)

## 시작하기

```bash
git clone --recurse-submodules https://github.com/songseungyul/mylingomachi.git
cd mylingomachi
npm install
npm run dev          # http://localhost:5173  (PC에서 마이크 사용 가능)
npm run dev:phone    # https://<PC 주소>:5173 같은 와이파이 폰에서 마이크까지 (인증서 경고는 한 번 넘기기)
npm run build        # dist/ 에 정적 사이트 (GitHub Pages 등은 https라 마이크가 바로 됨)
```

이미 받은 저장소에서 `vendor/mylingo`가 비어 있으면: `git submodule update --init`

**마이크**: 브라우저의 음성 인식(Web Speech API)을 씁니다. Chrome·Edge·안드로이드 Chrome에서 되고, https 또는 localhost에서만 켜집니다.

## 콘텐츠

```
vendor/mylingo/            Mylingo 저장소 (git submodule, 읽기 전용으로 사용)
content/trip/ja.json       후쿠오카 여행 전용 회화 (공항·렌터카·숙소·식당·유후인·골프장·타워·이자카야). Mylingo 일본어 형식
content/trip/en.json       시카고 출장 전용 회화 (입국·호텔·관광·학회·출국). Mylingo 영어 형식
content/branches/          일본어·영어 회화별 대체 답변, 상대 대사, 후속 질문과 마무리
public/films/              카페 직원 및 초밥집 점원의 발화와 경청 영상
src/films.json             배역과 대사 음성 키별 영상 목록 및 크기
scripts/render-films.py    기존 인물과 대사 음성으로 영상을 만드는 오프라인 도구
public/cast/               일본어 및 영어 인물의 텍스처와 얼굴별 3D 좌표
scripts/face-rig.py        인물별 3D 좌표 재생성 (필요한 Python 패키지는 파일 상단 참조)
scripts/pronunciations.py  영어 콘텐츠 변경 후 발음 사전 갱신 (Python cmudict, public/cmudict-license.txt)
scripts/build-trip.py      여행 및 분기 일본어의 한글 발음·TTS를 Mylingo 도구로 채우고 검사
scripts/check-trip-en.py   en.json을 Mylingo의 영어 검사 도구로 검사
scripts/sync-content.mjs   Mylingo + 여행 회화 → public/content/{ja,en}.json (자동 생성, git 제외)
```

- 텐진 거리, 숙소 이웃, 초밥 장인, 유후인 갤러리, 골프장 레스토랑, 사진 부탁, 바닷가 카페, 이자카야 옆자리 손님은 Mylingo 회화를 그대로 씁니다. 같은 회화를 두 사람에게 주지 않습니다(끝낸 기록이 회화 id로 저장됨) Mylingo 문장을 고치려면 **Mylingo 저장소에서** 고치고 푸시한 뒤:
  ```bash
  git submodule update --remote vendor/mylingo
  ```
- 여행 회화를 고치거나 더하려면 `content/trip/ja.json`에 `kana`와 함께 쓰고 `npm run build-trip`, 영어는 `content/trip/en.json`에 블록(`|`)·역할(`roles`)과 함께 쓰고 `npm run check-trip-en` (Python 3 필요)

## 구조

| 파일 | 역할 |
|---|---|
| `src/trip.ts` | 여행 형식(장소·사람·떠나는 조건)과 여행 목록 |
| `src/trips/fukuoka.ts`, `src/trips/chicago.ts`, `src/trips/life.ts`, `src/trips/english.ts` | 여행들: 장소별 사람(이름·생김새·회화 id·필수 여부·전화), 따라오는 사람, 나의 생김새, 시작·완료 화면 문구. `life.ts`는 일본 생활 섹션 1~4, `english.ts`는 영어 섹션 1~4(장소마다 바꿀 간판 글자 포함) |
| `src/lang.ts` | 지금 여행의 언어(일본어·영어): 음성 인식·TTS·채점이 따름 |
| `src/world/world.ts` | Three.js 세계: 렌더링, 이동(키·탭), 길찾기, 가족 따라오기, 지나가는 사람, 이름표, 카메라 |
| `src/world/nav.ts` | 탭한 곳까지 장애물을 돌아가는 길찾기(격자 A*) |
| `src/world/kit.ts` | 코드로 만드는 3D 소품: 사람, 차·SUV, 버스, 비행기, 집, 골프 카트, 삼나무, 야자수, 자판기, 전봇대, 일본어 간판 등 |
| `src/world/places/*.ts` | 후쿠오카 10곳: `airport`, `rental`, `sushi`, `minpaku`, `yufuin`, `golf`, `tower`, `seaside`, `tenjin`, `izakaya` |
| `src/world/places/chicago/*.ts` | 시카고 9곳: `ohare-arrival`, `hyatt`, `millennium`, `river`, `registration`, `expo`, `session`, `skydeck`, `ohare-departure` |
| `src/world/places/life/*.ts` | 일본 생활 13곳: `street`(상점가), `cafe`, `shokudo`(정식집), `apartment`(낮·저녁), `home`(낮·저녁), `office`(비), `station`, `hotel`, `museum`, `clinic`, `park`, `lobby`(거래처·면접), `cityhall`(시청·우체국). `common.ts`는 방 껍데기·책상·의자 같은 공통 소품 |
| `src/world/places/english/airplane.ts` | 영어 섹션 4의 비행기 안(통로와 3-3 좌석) |
| `src/dialogue.ts` | 회화 창: 상대 대사 → 내 차례(마이크로 말하기 / 고르기) → 결과 |
| `src/listen.ts`, `src/match.ts` | 음성 인식과 채점(일본어: Mylingo `speech_match.dart` + 숫자·Wi-Fi 표기, 영어: `english_speech_match.dart`와 같은 규칙) |
| `src/speech.ts` | 상대 대사 재생과 브라우저 음성 합성 |
| `src/main.ts` | 시작 화면, 장소 이동, 할 일, 설정, 여행 완료 |

## 확인 (브라우저 자동 점검)

```bash
npm run dev
npm run e2e -- http://localhost:5173/                  # 후쿠오카: 공항부터 이자카야, 여행 완료까지 대화하며 전체 진행 (PC 화면)
npm run e2e -- http://localhost:5173/ --trip chicago    # 시카고: 오헤어부터 출국까지
npm run e2e -- http://localhost:5173/ --trip life1      # 일본 생활 섹션 1 (life1~life4): 모든 사람과 모든 회화
npm run e2e -- http://localhost:5173/ --trip eng1       # 영어 섹션 1 (eng1~eng4): 모든 사람과 모든 회화
npm run e2e:mobile                                      # 같은 확인을 폰 화면·터치로 (--trip chicago, --trip life3 도 됨)
npm run e2e:link -- http://localhost:5173/              # Mylingo 앱이 여는 링크(?trip=lifeN·engN&dialogue=…)로 그 회화가 열리는지
npm run e2e:ambience -- http://localhost:5173/         # 장소별 환경음과 대화, 마이크, 음소거 전환 검사
npm run e2e:films -- http://localhost:5173/            # 카페와 초밥집에서 대화, 경청, 천천히 반복 듣기와 종료 검사
npm run e2e:cast -- http://localhost:5173/             # 모의 음성으로 분기 진행, 인물 64명의 입 모양 및 음성 시점 검사
npm run render:cast                                    # 일본어 텍스처 재생성 (Chrome 필요). 이후 python scripts/face-rig.py ja 실행
npm run shots -- http://localhost:5173/                 # 장소 스크린샷 (e2e-out/), --trip chicago --only 2,3 --pc (번역 안 된 간판이 있으면 실패)
```

## 기술

Vite 8 + TypeScript + Three.js. 일본어와 영어 코스의 3D 장소에 실사풍 3D 인물, 재질, 소품 이미지를 결합합니다. 내 문장 듣기는 브라우저 음성 합성으로 읽습니다. 텐진의 밤은 기존의 별도 영상과 오디오를 사용합니다.


### 영어 카페 직원과 일본 초밥집 점원의 영상

영어 1의 Harbor Coffee 직원(`en9`, `en-u02-d1`)과 후쿠오카 초밥집 점원(`ja5`, `trip-d10`)은 분기 대사를 포함해 각각 6개와 15개의 음성 포함 MP4를 사용합니다. 각 배역의 `listen.mp4`는 답을 기다리는 동안 소리 없이 반복됩니다. 원래 인물 이미지와 합성 음성을 입력으로 만든 AI 영상입니다. 현장 환경음은 별도로 재생합니다.

초밥집 점원은 매장과 대화 화면에서 같은 전용 인물 이미지(`public/cast/sushi-staff.webp`)를 사용합니다. 귀와 턱선이 잘리지 않도록 이 이미지를 영상 제작에 직접 사용하고, 재생 중에는 3D 얼굴에 고개 움직임을 추가하지 않습니다. 이미지를 교체하면 `python scripts/face-rig.py sushi-staff`로 얼굴 좌표도 다시 추출하고 `src/films.json`의 크기와 얼굴 위치를 확인하세요.

재생 속도를 바꿀 때도 영상과 음성은 같은 재생 위치를 사용합니다. 영상 디코딩이 안 되거나 대사가 변경되면 기존 MP3와 얼굴 애니메이션으로 전환합니다. 대사 문구가 그대로인 상태에서 발음이나 녹음을 바꿀 경우 영상도 다시 만드세요. 얼굴의 움직임은 음성을 분석해 생성하며 중간 프레임은 양방향 광학 흐름으로 보간해 초당 25장으로 저장합니다. 경청 영상은 고개가 움직이고 눈이 감기는 시점을 정한 뒤 같은 방식으로 만듭니다.

오프라인 재생성은 다음 절차를 따릅니다. 앱을 실행할 때는 이 도구가 필요 없습니다.

1. Python 3.12 환경에 NumPy, SciPy, PyTorch, OpenCV, ONNX Runtime을 설치하고 FFmpeg를 경로에 추가합니다.
2. [Ditto 소스](https://github.com/antgroup/ditto-talkinghead/tree/c3e47eee2e626500017a0556b470d6d4182f85e8)를 `e2e-out/ditto`에 둡니다. [모델 저장소](https://huggingface.co/digital-avatar/ditto-talkinghead/tree/main)에서 `ditto_cfg/v0.4_hubert_cfg_trt.pkl`과 `ditto_onnx`의 appearance_extractor, motion_extractor, hubert, lmdm_v0.4_hubert, stitch_network, warp_network_ori, decoder ONNX 파일을 원래 폴더 구조대로 `e2e-out/neural`에 둡니다.
3. 예를 들어 `python scripts/render-films.py en9 en1-2484e49c --output e2e-out/review`로 한 대사를 다시 만들 수 있습니다. 대사 키를 생략하면 해당 인물의 전체 분량을 생성합니다. 출력 경로의 기존 파일은 보존합니다. 이 스크립트는 CPU에서도 작동하도록 구성되어 오래 걸릴 수 있습니다.
4. 결과를 확인한 다음 `public/films/<배역>/`에 반영합니다. `npm run e2e:cast`로 두 장면의 기본 대사, 분기 응답과 영상 재생 시간을 확인합니다.

### 대사 음성 재생성

실행과 빌드에는 별도 음성 도구가 필요 없습니다. 상대 대사를 바꾼 경우에만 아래 순서로 다시 만듭니다. 영어는 Piper의 LibriTTS-R 두 음성, 일본어는 Open JTalk의 Mei를 두 가지 음높이로 사용합니다. 출처와 이용 조건은 [음성 크레딧](public/voice/CREDITS.txt)에 있습니다.

1. 개발 서버를 켠 후 `node scripts/voice-lines.mjs`를 실행해 `e2e-out/lines.json`을 만듭니다.
2. 별도 Python 환경에 numpy, lameenc, pyopenjtalk-plus 0.4.1.post10, piper-tts 1.4.2, onnx 1.17, onnxruntime을 설치합니다.
3. 일본어는 pyopenjtalk-plus 소스에 포함된 `lib/hts_engine_API/src`의 include와 lib/*.c를 사용해 `scripts/hts-frames.c`를 컴파일합니다. Windows에서는 winmm을 링크합니다. 실행 파일을 `e2e-out/hts-frames.exe`에 놓고 `python scripts/render-voice.py ja`를 실행합니다.
4. 영어는 [Piper 모델과 설정](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/libritts_r/medium)을 `e2e-out/en.onnx`, `e2e-out/en.onnx.json`으로 저장하고 `python scripts/render-voice.py en`을 실행합니다.
5. `npm run e2e:cast`로 회화에 쓰인 모든 음성의 재생과 시간표를 검사합니다.
