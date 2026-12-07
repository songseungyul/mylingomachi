# Mylingo Machi

일본 거리를 걸어 다니며 사람들과 일본어로 대화하는 2D 웹 학습 공간.
[Mylingo](https://github.com/songseungyul/mylingo) 앱의 레슨 콘텐츠(한글 발음·TTS·회화)를 그대로 씁니다. 서버 없이 동작하고 비용은 0원.

- 첫 장소: **駅前(역 앞 거리)** — 역 창구, 호텔, 카페, 라멘집, 옷 가게, 지나가는 사람 (회화 8개)
- 조작: 방향키·WASD, 또는 가고 싶은 곳을 누르기 / 사람 가까이에서 Space·E·"말 걸기" 버튼
- 회화: 상대 말은 음성 + 한글 발음 + 일본어 + 뜻, 내 차례는 4개 중 고르기 (Mylingo 회화 화면과 같은 방식)
- 진행 상황은 이 브라우저에만 저장(localStorage)

## 시작하기

```bash
git clone --recurse-submodules https://github.com/songseungyul/mylingomachi.git
cd mylingomachi
npm install
npm run dev        # http://localhost:5173 (같은 와이파이의 폰에서도 열림)
npm run build      # dist/ 에 정적 사이트 생성 (GitHub Pages 등에 그대로 올리면 됨)
```

이미 받은 저장소에서 `vendor/mylingo`가 비어 있으면: `git submodule update --init`

## 콘텐츠 연결 (Mylingo가 원본)

```
vendor/mylingo/            Mylingo 저장소 (git submodule, 읽기 전용으로 사용)
scripts/sync-content.mjs   vendor/mylingo/content/{ja,en} → public/content/{ja,en}.json
public/content/            웹이 읽는 묶음 (자동 생성, git에 안 올림)
```

- `npm run dev` / `npm run build` 전에 `sync-content`가 자동으로 실행됩니다
- 문장을 고치려면 **Mylingo 저장소에서** 고치고 검증·커밋·푸시 → 여기서 최신으로 갱신:

```bash
git submodule update --remote vendor/mylingo
git add vendor/mylingo && git commit -m "Update Mylingo content"
```

## 구조

| 파일 | 역할 |
|---|---|
| `src/town.ts` | 장소 데이터: 건물 위치, NPC와 각자의 회화 id(Mylingo `ja-uNN-dK`) |
| `src/TownScene.ts` | Phaser 4 장면: 거리 그리기(이미지 없이 코드로), 이동, 충돌, 말 걸기 |
| `src/dialogue.ts` | 회화 창(HTML): 상대 대사 재생, 내 차례 4지선다, 정답·오답, 결과 |
| `src/content.ts` | 콘텐츠 타입과 불러오기, 오답 보기 고르기(Mylingo 규칙과 같음) |
| `src/speech.ts` | 일본어 음성(브라우저 Web Speech API, 무료) |
| `src/progress.ts` | 끝낸 회화·설정 저장 |

새 NPC를 추가하려면 `src/town.ts`의 `npcs`에 위치와 Mylingo 회화 id를 넣으면 됩니다.

## 기술

Vite 8 + TypeScript + Phaser 4.2. 그래픽은 아직 코드로 그린 단순한 도형이고, 나중에 무료(CC0) 타일셋으로 바꿀 수 있습니다.
