# Mylingo Machi · 후쿠오카 가족여행

3D로 만든 후쿠오카 여행지를 걸어 다니며, 만나는 사람들과 **마이크로 직접 일본어로 대화**하는 웹 학습 공간입니다.
[Mylingo](https://github.com/songseungyul/mylingo) 앱의 레슨 콘텐츠(한글 발음·TTS·회화)를 씁니다. 서버 없이 동작하고 비용은 0원입니다.

## 여행 순서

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

- 조작: 방향키·WASD, 또는 바닥·사람을 누르면 길을 찾아 걸어감. 사람 가까이에서 Space·E·"말 걸기"
- 📋 할 일 목록의 항목을 누르면 그 사람에게 걸어감
- 회화: 상대 말은 음성 + 한글 발음 + 일본어 + 뜻. 내 차례에는 **🎤를 누르고 말하면** 음성 인식으로 확인(Mylingo 앱과 같은 채점 규칙). 세 번 틀리거나 마이크를 못 쓰면 4지선다로 고르기
- 설정: 한글 발음 바로 보이기(끄면 도전 모드), 일본어 글자, 마이크 저절로 켜기, 장소 바로 가기
- 가족이 뒤를 따라 걸어요. 진행 상황은 이 브라우저에만 저장(localStorage)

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
content/trip/ja.json       여행 장면 전용 회화 (공항·렌터카·숙소·식당·유후인·골프장·타워·이자카야). Mylingo 형식
scripts/build-trip.py      위 파일의 한글 발음·TTS를 Mylingo 도구로 채우고 검사
scripts/sync-content.mjs   Mylingo + 여행 회화 → public/content/{ja,en}.json (자동 생성, git 제외)
```

- 텐진 거리, 숙소 이웃, 초밥 장인, 유후인 갤러리, 골프장 레스토랑, 사진 부탁, 바닷가 카페, 이자카야 옆자리 손님은 Mylingo 회화를 그대로 씁니다. 같은 회화를 두 사람에게 주지 않습니다(끝낸 기록이 회화 id로 저장됨) Mylingo 문장을 고치려면 **Mylingo 저장소에서** 고치고 푸시한 뒤:
  ```bash
  git submodule update --remote vendor/mylingo
  ```
- 여행 회화를 고치거나 더하려면 `content/trip/ja.json`에 `kana`와 함께 쓰고 `npm run build-trip` (Python 3 필요)

## 구조

| 파일 | 역할 |
|---|---|
| `src/trip.ts` | 여행 순서: 장소별 사람(이름·생김새·회화 id·필수 여부), 떠나는 조건, 따라오는 사람(골프장은 아내만), 가족과 나의 생김새 |
| `src/world/world.ts` | Three.js 세계: 렌더링, 이동(키·탭), 길찾기, 가족 따라오기, 지나가는 사람, 이름표, 카메라 |
| `src/world/nav.ts` | 탭한 곳까지 장애물을 돌아가는 길찾기(격자 A*) |
| `src/world/kit.ts` | 코드로 만드는 3D 소품: 사람, 차·SUV, 버스, 비행기, 집, 골프 카트, 삼나무, 야자수, 자판기, 전봇대, 일본어 간판 등 |
| `src/world/places/*.ts` | 장소 10곳: `airport`, `rental`, `sushi`, `minpaku`, `yufuin`, `golf`, `tower`, `seaside`, `tenjin`, `izakaya` |
| `src/dialogue.ts` | 회화 창: 상대 대사 → 내 차례(마이크로 말하기 / 고르기) → 결과 |
| `src/listen.ts`, `src/match.ts` | 음성 인식과 채점(Mylingo `speech_match.dart`와 같은 규칙 + 숫자·Wi-Fi 표기 맞춤) |
| `src/speech.ts` | 일본어 TTS (사람마다 목소리 높이 다르게) |
| `src/main.ts` | 시작 화면, 장소 이동, 할 일, 설정, 여행 완료 |

## 확인 (브라우저 자동 점검)

```bash
npm run dev
npm run e2e -- http://localhost:5173/    # 공항부터 이자카야, 여행 완료까지 대화하며 전체 진행 (PC 화면)
npm run e2e:mobile                       # 같은 확인을 폰 화면·터치로
npm run shots -- http://localhost:5173/  # 장소 10곳 스크린샷 (e2e-out/)
```

## 기술

Vite 8 + TypeScript + Three.js. 그래픽은 이미지·모델 파일 없이 코드로 만든 로우폴리 도형입니다.
