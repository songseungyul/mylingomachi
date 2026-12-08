// The Chicago business trip (English): HIMSS27 at McCormick Place, April
// 5-8, 2027. Arrive at O'Hare on 4/4, stay five nights at the Hyatt Regency
// McCormick Place (connected to the venue), see the city with two hospital
// colleagues, then the conference, and fly home on 4/9.
// chi-dN are this app's trip lines (content/trip/en.json), en-uNN-dK are
// Mylingo's own English conversations.
import type { Chapter, Trip } from '../trip';
import type { Look } from '../world/kit';
import { buildExpo } from '../world/places/chicago/expo';
import { buildHyatt } from '../world/places/chicago/hyatt';
import { buildMillennium } from '../world/places/chicago/millennium';
import { buildOhareArrival } from '../world/places/chicago/ohare-arrival';
import { buildOhareDeparture } from '../world/places/chicago/ohare-departure';
import { buildRegistration } from '../world/places/chicago/registration';
import { buildRiver } from '../world/places/chicago/river';
import { buildSession } from '../world/places/chicago/session';
import { buildSkydeck } from '../world/places/chicago/skydeck';

const SKIN = { light: 0xf3cfb3, fair: 0xffdbac, tan: 0xe0ac69, brown: 0xc68642, deep: 0x8d5524 };

/** US Customs and Border Protection: navy uniform. */
const CBP: Look = { shirt: 0x1e3a8a, pants: 0x1e293b, tie: 0x0f172a };

/** Conference staff: a teal HIMSS polo. */
const STAFF: Look = { shirt: 0x0d9488, pants: 0x1f2937 };

const chapters: Chapter[] = [
  {
    local: "O'Hare International Airport",
    ko: '오헤어 국제공항',
    pron: '오헤어 인터내셔널 에어포트',
    short: { local: "O'Hare", ko: '공항' },
    day: '4/4(일) 오후',
    build: buildOhareArrival,
    arrive: '긴 비행 끝에 시카고 오헤어 공항에 내렸어요. 입국 심사부터 해요.',
    npcs: [
      { id: 'officer', name: '입국 심사관', look: { ...CBP, skin: SKIN.brown, hairStyle: 'short', hair: 0x1c1917, glasses: true }, dialogues: ['chi-d1'], required: true, pitch: 0.85 },
      { id: 'customs', name: '세관 직원', look: { ...CBP, skin: SKIN.fair, hairStyle: 'bun', hair: 0x8b5a2b }, dialogues: ['chi-d2'], required: true, pitch: 1.15 },
      { id: 'bagclaim', name: '짐 찾는 여행객', look: { shirt: 0xf97316, pants: 0x334155, skin: SKIN.tan, hairStyle: 'long', hair: 0x2b1a12 }, dialogues: ['en-u09-d1'], pitch: 1.2 },
      { id: 'taxi', name: '택시 기사', look: { shirt: 0xfacc15, pants: 0x1f2937, skin: SKIN.deep, hat: { color: 0x111827, kind: 'cap' } }, dialogues: ['chi-d3'], required: true, pitch: 0.9 },
    ],
    toLeave: 'required',
    exit: { label: '택시 타고 호텔로', icon: '🚕', travel: '택시로 40분, 학회장과 이어진 호텔로' },
  },
  {
    local: 'Hyatt Regency McCormick Place',
    ko: '하얏트 리젠시 맥코믹 플레이스',
    pron: '하이엇 리전시 맥코믹 플레이스',
    short: { local: 'Hyatt', ko: '호텔' },
    day: '4/4(일) 저녁',
    build: buildHyatt,
    arrive: '학회장과 바로 이어진 호텔. 체크인하고, 내일 어디를 구경할지 물어봐요.',
    npcs: [
      { id: 'front', name: '프런트 직원', look: { shirt: 0x111827, pants: 0x111827, tie: 0xb91c1c, skin: SKIN.fair, hairStyle: 'bob', hair: 0xd6a35a }, dialogues: ['chi-d4'], required: true, pitch: 1.2 },
      { id: 'concierge', name: '컨시어지', look: { shirt: 0x1f2937, pants: 0x1f2937, tie: 0xfacc15, skin: SKIN.deep, hairStyle: 'short', hair: 0x6b7280, glasses: true }, dialogues: ['chi-d5'], required: true, pitch: 0.85 },
      { id: 'cafe', name: '로비 카페 직원', look: { shirt: 0xf8fafc, pants: 0x1f2937, apron: 0x15803d, skin: SKIN.tan, hairStyle: 'bun', hair: 0x1c1917 }, dialogues: ['en-u24-d1'], pitch: 1.25 },
    ],
    toLeave: 'required',
    exit: { label: '방에 올라가 쉬기', icon: '🛏️', travel: '긴 비행 끝에 푹 자고, 다음 날 아침 그린 라인을 타고 시내로' },
  },
  {
    local: 'Millennium Park',
    ko: '밀레니엄 파크',
    pron: '밀레니엄 파크',
    short: { local: 'Millennium', ko: '공원' },
    day: '4/5(월) 오전',
    build: buildMillennium,
    arrive: '도심 한가운데 공원. 하늘과 빌딩을 비추는 거울 조형물 “클라우드 게이트”가 있어요.',
    npcs: [
      { id: 'local', name: '시카고 시민', look: { shirt: 0x7c3aed, pants: 0x1e293b, skin: SKIN.brown, hairStyle: 'short', hair: 0x1c1917, backpack: 0x0f766e }, dialogues: ['chi-d6'], required: true, pitch: 1.0 },
      { id: 'photo', name: '지나가는 관광객', look: { shirt: 0x0ea5e9, pants: 0xf8fafc, skin: SKIN.light, hairStyle: 'long', hair: 0x8b5a2b, hat: { color: 0xf8fafc, kind: 'cap' } }, dialogues: ['en-u19-d1'], required: true, pitch: 1.25 },
      { id: 'hotdog', name: '핫도그 가게', look: { shirt: 0xdc2626, pants: 0x1f2937, apron: 0xf8fafc, skin: SKIN.fair, hat: { color: 0xdc2626, kind: 'cap' } }, dialogues: ['chi-d7'], required: true, pitch: 0.9 },
      { id: 'walker', name: '산책하는 사람', look: { shirt: 0x65a30d, pants: 0x334155, skin: SKIN.deep, hairStyle: 'bob', hair: 0x1c1917 }, dialogues: ['en-u33-d1'], pitch: 1.15 },
    ],
    toLeave: 'required',
    exit: { label: '강가 선착장으로 걷기', icon: '🚶', travel: '미시간 애비뉴를 따라 걸어 시카고 강으로' },
  },
  {
    local: 'Chicago River',
    ko: '시카고 강 · 건축 보트 투어',
    pron: '시카고 리버',
    short: { local: 'River', ko: '보트 투어' },
    day: '4/5(월) 오후',
    build: buildRiver,
    arrive: '마천루 사이로 흐르는 시카고 강. 선착장에서 표를 사고 건축 투어 배를 타요.',
    npcs: [
      { id: 'ticket', name: '매표소 직원', look: { shirt: 0x1d4ed8, pants: 0x1f2937, skin: SKIN.tan, hairStyle: 'bob', hair: 0x2b1a12 }, dialogues: ['chi-d8'], required: true, pitch: 1.2 },
      { id: 'guide', name: '투어 가이드', look: { shirt: 0xf8fafc, pants: 0x1e3a8a, skin: SKIN.light, hairStyle: 'short', hair: 0xb45309, hat: { color: 0x1e3a8a, kind: 'cap' } }, dialogues: ['chi-d9'], required: true, pitch: 1.0 },
    ],
    toLeave: 'required',
    exit: { label: '배 타고 건축 투어', icon: '🛥️', travel: '90분 동안 강 위에서 마천루를 구경하고… 다음 날 아침, 드디어 학회장으로' },
  },
  {
    local: 'McCormick Place',
    ko: '맥코믹 플레이스 · 학회 등록',
    pron: '맥코믹 플레이스',
    short: { local: 'HIMSS', ko: '학회 등록' },
    day: '4/6(화) 아침',
    build: buildRegistration,
    arrive: 'HIMSS27 학회장! 호텔에서 복도로 바로 와요. 등록 데스크에서 배지를 받아요.',
    npcs: [
      { id: 'registration', name: '등록 데스크', look: { ...STAFF, skin: SKIN.brown, hairStyle: 'long', hair: 0x1c1917 }, dialogues: ['chi-d10'], required: true, pitch: 1.2 },
      { id: 'coffee', name: '커피 카트 직원', look: { shirt: 0x1f2937, pants: 0x1f2937, apron: 0x92400e, skin: SKIN.fair, hairStyle: 'spiky', hair: 0xd6a35a }, dialogues: ['en-u02-d1'], pitch: 1.05 },
    ],
    toLeave: 'required',
    exit: { label: '에스컬레이터로 전시장 가기', icon: '🪪', travel: '배지를 목에 걸고 전시장으로' },
  },
  {
    local: 'Exhibition Hall',
    ko: '전시장',
    pron: '익스히비션 홀',
    short: { local: 'Expo', ko: '전시장' },
    day: '4/6(화)',
    build: buildExpo,
    arrive: '끝이 안 보이는 전시장. 의료 AI와 전자의무기록 회사 부스를 둘러봐요.',
    npcs: [
      { id: 'aibooth', name: 'AI 회사 직원', look: { shirt: 0x4f46e5, pants: 0x1f2937, skin: SKIN.light, hairStyle: 'short', hair: 0x2b1a12, glasses: true }, dialogues: ['chi-d11'], required: true, pitch: 1.05 },
      { id: 'emrbooth', name: 'EMR 회사 담당자', look: { shirt: 0xf8fafc, pants: 0x1e293b, tie: 0x0e7490, skin: SKIN.tan, hairStyle: 'bob', hair: 0x1c1917 }, dialogues: ['chi-d12'], required: true, pitch: 1.2 },
    ],
    toLeave: 'required',
    exit: { label: '세션 들으러 가기', icon: '🎤', travel: '부스를 다 돌고, 다음 날은 아침부터 세션' },
  },
  {
    local: 'Education Sessions',
    ko: '세션 · 커피 브레이크',
    pron: '에듀케이션 세션',
    short: { local: 'Session', ko: '세션' },
    day: '4/7(수)',
    build: buildSession,
    arrive: '병원 AI 도입 사례 발표가 막 끝났어요. 발표자에게 질문하고, 쉬는 시간엔 다른 참가자와 이야기해요.',
    npcs: [
      { id: 'speaker', name: '발표자', look: { shirt: 0x1f2937, pants: 0x1f2937, tie: 0x2563eb, skin: SKIN.deep, hairStyle: 'short', hair: 0x9ca3af, glasses: true }, dialogues: ['chi-d13'], required: true, pitch: 0.85 },
      { id: 'attendee', name: '다른 참가자', look: { shirt: 0xbe185d, pants: 0x334155, skin: SKIN.fair, hairStyle: 'long', hair: 0x8b5a2b }, dialogues: ['chi-d14'], required: true, pitch: 1.25 },
    ],
    toLeave: 'required',
    exit: { label: '윌리스 타워로 출발', icon: '🌆', travel: '세션이 끝나고 동료들과 택시로 윌리스 타워에' },
  },
  {
    local: 'Willis Tower Skydeck',
    ko: '윌리스 타워 스카이덱',
    pron: '윌리스 타워 스카이덱',
    short: { local: 'Skydeck', ko: '전망대' },
    day: '4/7(수) 저녁',
    build: buildSkydeck,
    arrive: '높이 442m, 103층 전망대. 유리 상자 “레지”에 서면 발아래로 시카고 야경이 펼쳐져요.',
    npcs: [
      { id: 'ticket', name: '스카이덱 매표소', look: { shirt: 0x111827, pants: 0x111827, skin: SKIN.brown, hairStyle: 'bun', hair: 0x1c1917, tie: 0x0ea5e9 }, dialogues: ['chi-d15'], required: true, pitch: 1.2 },
      { id: 'ledge', name: '레지 안내 직원', look: { shirt: 0x0ea5e9, pants: 0x1f2937, skin: SKIN.light, hairStyle: 'spiky', hair: 0x2b1a12 }, dialogues: ['chi-d16'], required: true, pitch: 1.0 },
    ],
    toLeave: 'required',
    exit: { label: '야경 보고 호텔로', icon: '🌃', travel: '반짝이는 야경을 내려다보고… 4/8 마지막 학회 날까지 보내고, 다음 날 아침 귀국길' },
  },
  {
    local: "O'Hare International Airport",
    ko: '오헤어 국제공항 · 출국',
    pron: '오헤어 인터내셔널 에어포트',
    short: { local: 'Departure', ko: '출국' },
    day: '4/9(금) 아침',
    build: buildOhareDeparture,
    arrive: '호텔을 체크아웃하고 다시 오헤어 공항. 탑승 수속을 하고 보안 검색을 지나요.',
    npcs: [
      { id: 'checkin', name: '항공사 카운터', look: { shirt: 0x1e40af, pants: 0x1e293b, tie: 0xdc2626, skin: SKIN.light, hairStyle: 'bun', hair: 0x2b1a12 }, dialogues: ['chi-d17'], required: true, pitch: 1.2 },
      { id: 'security', name: '보안 검색 요원', look: { shirt: 0xe2e8f0, pants: 0x1e293b, tie: 0x0f172a, skin: SKIN.deep, hairStyle: 'short', hair: 0x1c1917 }, dialogues: ['chi-d18'], required: true, pitch: 0.85 },
      { id: 'gate', name: '탑승구 직원', look: { shirt: 0x1e40af, pants: 0x1e293b, skin: SKIN.tan, hairStyle: 'bob', hair: 0x1c1917 }, dialogues: ['en-u30-d1'], pitch: 1.15 },
    ],
    toLeave: 'required',
    exit: { label: '비행기 타고 귀국', icon: '✈️', travel: '' },
  },
];

/** Two colleagues from the hospital (no names: any colleagues). */
const colleagues: Look[] = [
  { shirt: 0xf8fafc, pants: 0x1f2937, tie: 0x7c2d12, glasses: true, hairStyle: 'short', hair: 0x1c1917, backpack: 0x334155 },
  { shirt: 0x0f766e, pants: 0x334155, hairStyle: 'bob', hair: 0x2b1a12, backpack: 0x9f1239 },
];

/** You, dressed for the conference. */
const me: Look = { shirt: 0x93c5fd, pants: 0x1f2937, tie: 0x1e3a8a, hairStyle: 'short', hair: 0x1c1917, backpack: 0xf59e0b };

export const chicago: Trip = {
  id: 'chicago',
  lang: 'en',
  flag: '🏙️',
  title: '시카고 HIMSS 출장',
  langLabel: '영어',
  sub: '오헤어 공항에 내려 호텔, 밀레니엄 파크, 건축 보트 투어, HIMSS27 학회장, 윌리스 타워를 거쳐 귀국까지.<br />병원 동료들과 다니며 <b>직접 영어로 말하며</b> 출장해요.',
  micTest: '“Hello, nice to meet you”',
  chapters,
  party: colleagues,
  me,
  ending: { kicker: 'Great job!', title: '시카고 출장 완료 🎉', stay: '더 둘러보기' },
};
