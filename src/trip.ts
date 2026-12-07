// The trip: the stops of a family trip to Fukuoka, in order. Each stop is a
// 3D place (src/world/places) with people to talk to. A person plays one or
// more conversations in turn: trip-dN are this app's trip lines
// (content/trip/ja.json), ja-uNN-dK are Mylingo's own.
import type { Look } from './world/kit';
import type { Place } from './world/place';
import { buildAirport } from './world/places/airport';
import { buildGolf } from './world/places/golf';
import { buildIzakaya } from './world/places/izakaya';
import { buildMinpaku } from './world/places/minpaku';
import { buildRental } from './world/places/rental';
import { buildSeaside } from './world/places/seaside';
import { buildSushi } from './world/places/sushi';
import { buildTenjin } from './world/places/tenjin';
import { buildTower } from './world/places/tower';
import { buildYufuin } from './world/places/yufuin';

export interface NpcDef {
  /** Also the key of their spot in the place. */
  id: string;
  name: string;
  look: Look;
  dialogues: string[];
  /** Must be talked to before moving on. */
  required?: boolean;
  /** TTS voice pitch for variety (1 = normal). */
  pitch?: number;
}

export interface Chapter {
  ja: string;
  ko: string;
  pron: string;
  day: string;
  build: () => Place;
  npcs: NpcDef[];
  /** Conversations (counted per dialogue) needed before the exit opens. 'required': every required NPC. */
  toLeave: 'required' | number;
  exit: { label: string; icon: string; travel: string };
  /** One line shown on the transition card when arriving. */
  arrive: string;
  /** A shorter name for the route list, when the real one is long. */
  short?: { ja: string; ko: string };
  /** Who walks behind you here, if not the whole family. */
  party?: Look[];
}

/** My wife (walks behind you; alone with you at the golf course). */
const WIFE: Look = { shirt: 0xfda4af, pants: 0x1e3a8a, hairStyle: 'long', hair: 0x2b1a12 };

const OFFICER: Look = { shirt: 0x1e3a8a, pants: 0x1e3a8a, hat: { color: 0x1e3a8a, kind: 'officer' }, tie: 0x111827 };

export const trip: Chapter[] = [
  {
    ja: '福岡空港',
    ko: '후쿠오카 공항',
    pron: '후꾸오까 쿠-꼬-',
    short: { ja: '福岡空港', ko: '공항' },
    day: '1일차 오후',
    build: buildAirport,
    arrive: '후쿠오카 공항 국제선에 도착했어요. 입국 심사부터 해요.',
    npcs: [
      { id: 'immigration', name: '입국 심사관', look: { ...OFFICER, glasses: true }, dialogues: ['trip-d1'], required: true, pitch: 0.9 },
      { id: 'customs', name: '세관 직원', look: { ...OFFICER, shirt: 0x4c1d95, pants: 0x1f2937, hat: { color: 0x4c1d95, kind: 'officer' }, hairStyle: 'bun' }, dialogues: ['trip-d2'], required: true, pitch: 1.15 },
      { id: 'info', name: '안내 데스크', look: { shirt: 0xf59e0b, pants: 0x1f2937, hairStyle: 'bob', hair: 0x3b2417, tie: 0xffffff }, dialogues: ['trip-d3'], required: true, pitch: 1.25 },
    ],
    toLeave: 'required',
    exit: { label: '렌터카 셔틀버스 타기', icon: '🚌', travel: '셔틀버스를 타고 렌터카 영업소로' },
  },
  {
    ja: 'レンタカー',
    ko: '렌터카 영업소',
    pron: '렌따까-',
    short: { ja: 'レンタカー', ko: '렌터카' },
    day: '1일차 오후',
    build: buildRental,
    arrive: '셔틀버스로 5분, 렌터카 영업소예요. 예약한 차를 빌려요.',
    npcs: [
      { id: 'counter', name: '렌터카 카운터', look: { shirt: 0xdc2626, pants: 0x1f2937, hairStyle: 'short', tie: 0xffffff }, dialogues: ['trip-d4'], required: true, pitch: 1.1 },
      { id: 'handover', name: '주차장 직원', look: { shirt: 0xdc2626, pants: 0x374151, hat: { color: 0xdc2626, kind: 'cap' } }, dialogues: ['trip-d5'], required: true, pitch: 0.95 },
    ],
    toLeave: 'required',
    exit: { label: '차 타고 출발', icon: '🚗', travel: '좌측통행! 렌터카로 달리다 초밥집에 들러요' },
  },
  {
    ja: 'お寿司屋さん',
    ko: '초밥집',
    pron: '오스시야상',
    short: { ja: '寿司', ko: '초밥집' },
    day: '1일차 오후',
    build: buildSushi,
    arrive: '숙소 가는 길에 들른 초밥집. 가족 셋이 카운터에 앉아요.',
    npcs: [
      { id: 'staff', name: '초밥집 점원', look: { shirt: 0xf8fafc, pants: 0x1f2937, apron: 0x1e3a8a, hairStyle: 'bun', hair: 0x2b1a12 }, dialogues: ['trip-d10'], required: true, pitch: 1.25 },
      { id: 'chef', name: '초밥 장인', look: { shirt: 0xf8fafc, pants: 0x1f2937, hat: { color: 0xffffff, kind: 'bandana' }, hair: 0x6b7280 }, dialogues: ['ja-u13-d1'], required: true, pitch: 0.85 },
    ],
    toLeave: 'required',
    exit: { label: '잘 먹고 숙소로', icon: '🚗', travel: '배부르게 먹고 숙소까지 운전' },
  },
  {
    ja: '民泊',
    ko: '에어비앤비 숙소',
    pron: '밈빠꾸',
    short: { ja: '民泊', ko: '숙소' },
    day: '1일차 저녁',
    build: buildMinpaku,
    arrive: '해 질 무렵 숙소에 도착했어요. 집주인이 기다리고 있어요.',
    npcs: [
      { id: 'host', name: '집주인', look: { shirt: 0x65a30d, pants: 0x57534e, hairStyle: 'short', hair: 0x9ca3af, glasses: true, apron: 0xd6c6a5 }, dialogues: ['trip-d6'], required: true, pitch: 0.95 },
      { id: 'neighbor', name: '옆집 사람', look: { shirt: 0xfb7185, pants: 0x334155, hairStyle: 'long', hair: 0x2b1a12 }, dialogues: ['ja-u01-d2'], pitch: 1.2 },
    ],
    toLeave: 'required',
    exit: { label: '숙소에 들어가 하룻밤 자기', icon: '🏠', travel: '푹 자고, 다음 날은 차로 1시간 반 걸려 유후인까지' },
  },
  {
    ja: '湯布院',
    ko: '유후인 · 긴린코 호수',
    pron: '유후잉',
    short: { ja: '湯布院', ko: '유후인' },
    day: '2일차',
    build: buildYufuin,
    arrive: '산 아래 온천 마을 유후인. 차를 세우고, 거리를 구경하며 긴린코 호수까지 걸어요.',
    npcs: [
      { id: 'parking', name: '주차장 직원', look: { shirt: 0x1d4ed8, pants: 0x1f2937, hat: { color: 0x1d4ed8, kind: 'cap' }, hair: 0x9ca3af }, dialogues: ['trip-d11'], required: true, pitch: 0.85 },
      { id: 'korokke', name: '고로케 가게', look: { shirt: 0xf8fafc, pants: 0x44403c, apron: 0x7c2d12, hat: { color: 0x7c2d12, kind: 'bandana' } }, dialogues: ['trip-d12'], required: true, pitch: 1.1 },
      { id: 'local', name: '동네 할머니', look: { shirt: 0xa78bfa, pants: 0x57534e, hairStyle: 'bun', hair: 0xd6d3d1 }, dialogues: ['trip-d13'], required: true, pitch: 1.35 },
      { id: 'gallery', name: '갤러리 직원', look: { shirt: 0x1e293b, pants: 0x1e293b, hairStyle: 'bob', hair: 0x2b1a12, glasses: true }, dialogues: ['ja-u20-d1'], pitch: 1.2 },
    ],
    toLeave: 'required',
    exit: { label: '긴린코 호수 한 바퀴 걷기', icon: '🌫️', travel: '호수를 걷고 삼나무 숲길을 지나 숙소로… 다음 날 아침엔 아내와 둘이 골프장으로' },
  },
  {
    ja: '福岡国際カントリークラブ',
    ko: '후쿠오카 국제 컨트리클럽',
    pron: '후꾸오까 코꾸사이 칸또리- 쿠라부',
    short: { ja: 'ゴルフ場', ko: '골프장' },
    day: '3일차 아침',
    build: buildGolf,
    arrive: '아내와 둘이 라운딩하는 날! 프런트에서 체크인하고 1번 홀로 가요.',
    party: [WIFE],
    npcs: [
      { id: 'front', name: '골프장 프런트', look: { shirt: 0x14532d, pants: 0x1f2937, hairStyle: 'bob', hair: 0x3b2417, tie: 0xfacc15 }, dialogues: ['trip-d7'], required: true, pitch: 1.2 },
      { id: 'starter', name: '출발 안내 직원', look: { shirt: 0xf8fafc, pants: 0x14532d, hat: { color: 0x14532d, kind: 'cap' }, hair: 0x9ca3af }, dialogues: ['trip-d8'], required: true, pitch: 0.9 },
      { id: 'restaurant', name: '레스토랑 직원', look: { shirt: 0xf8fafc, pants: 0x1f2937, apron: 0x7c2d12, hairStyle: 'bun', hair: 0x2b1a12 }, dialogues: ['ja-u35-d3'], pitch: 1.25 },
    ],
    toLeave: 'required',
    exit: { label: '1번 홀 티샷하고 라운딩', icon: '⛳', travel: '18홀을 돌고, 오후엔 가족과 후쿠오카 타워로' },
  },
  {
    ja: '福岡タワー',
    ko: '후쿠오카 타워',
    pron: '후꾸오까 타와-',
    short: { ja: 'タワー', ko: '타워' },
    day: '3일차 오후',
    build: buildTower,
    arrive: '바닷가에 선 거울 유리 타워! 전망대 표를 사고, 가족사진도 찍어요.',
    npcs: [
      { id: 'ticket', name: '타워 매표소', look: { shirt: 0x0ea5e9, pants: 0x1e293b, hairStyle: 'bun', hair: 0x2b1a12, tie: 0xffffff }, dialogues: ['trip-d9'], required: true, pitch: 1.25 },
      { id: 'photo', name: '지나가는 사람', look: { shirt: 0x0f766e, pants: 0x1e293b, hairStyle: 'spiky', backpack: 0x334155 }, dialogues: ['ja-u18-d1'], required: true, pitch: 1.0 },
      { id: 'cafe', name: '바닷가 카페 점원', look: { shirt: 0xf8fafc, pants: 0x0c4a6e, apron: 0x0ea5e9, hairStyle: 'short' }, dialogues: ['ja-u60-d1'], pitch: 1.1 },
    ],
    toLeave: 'required',
    exit: { label: '엘리베이터로 전망대 올라가기', icon: '🗼', travel: '전망대에서 하카타 바다를 내려다보고… 다음 날 점심은 바닷가 식당에서' },
  },
  {
    ja: '海辺の 食堂',
    ko: '바닷가 식당',
    pron: '우미베노 쇼꾸도-',
    short: { ja: '海辺の店', ko: '바닷가' },
    day: '4일차 점심',
    build: buildSeaside,
    arrive: '비 오는 날, 야자수 너머 바다가 보이는 식당. 명물 해산물 덮밥을 먹어요.',
    npcs: [
      { id: 'staff', name: '식당 점원', look: { shirt: 0xf8fafc, pants: 0x1e293b, apron: 0x1e3a8a, hairStyle: 'bob', hair: 0x3b2417 }, dialogues: ['trip-d14', 'trip-d15'], required: true, pitch: 1.2 },
      { id: 'cashier', name: '계산대 사장님', look: { shirt: 0x0e7490, pants: 0x1f2937, hairStyle: 'short', hair: 0x6b7280, glasses: true }, dialogues: ['trip-d16'], required: true, pitch: 0.9 },
    ],
    toLeave: 'required',
    exit: { label: '잘 먹고 나가기', icon: '☔', travel: '비 그친 다음 날은 텐진으로 쇼핑' },
  },
  {
    ja: '天神',
    ko: '텐진 쇼핑 거리',
    pron: '텐진',
    short: { ja: '天神', ko: '텐진' },
    day: '5일차',
    build: buildTenjin,
    arrive: '후쿠오카 최대 번화가 텐진! 쇼핑하고 맛있는 것도 먹어요. 대화 5개를 하면 저녁 먹으러 갈 수 있어요.',
    npcs: [
      { id: 'clothes', name: '옷 가게 점원', look: { shirt: 0x4f46e5, pants: 0x1f2937, hairStyle: 'bob', hair: 0x5b3a26 }, dialogues: ['ja-u05-d1', 'ja-u05-d2'], pitch: 1.2 },
      { id: 'souvenir', name: '명란 가게 사장님', look: { shirt: 0xfef3c7, pants: 0x44403c, apron: 0x92400e, hat: { color: 0xffffff, kind: 'bandana' } }, dialogues: ['ja-u03-d1', 'ja-u03-d2'], pitch: 0.9 },
      { id: 'cafe', name: '카페 점원', look: { shirt: 0xf8fafc, pants: 0x1f2937, apron: 0x15803d, hairStyle: 'bun', hair: 0x3b2417 }, dialogues: ['ja-u04-d2'], pitch: 1.3 },
      { id: 'drugstore', name: '드러그스토어 점원', look: { shirt: 0x0284c7, pants: 0x1f2937, hairStyle: 'short' }, dialogues: ['ja-u09-d1'], pitch: 1.05 },
      { id: 'fruit', name: '과일 가게 할머니', look: { shirt: 0xf97316, pants: 0x57534e, apron: 0xfef3c7, hairStyle: 'bun', hair: 0xd6d3d1 }, dialogues: ['ja-u31-d1'], pitch: 1.35 },
      { id: 'yatai', name: '포장마차 사장님', look: { shirt: 0xf8fafc, pants: 0x1f2937, hat: { color: 0x1f2937, kind: 'bandana' }, apron: 0x1f2937 }, dialogues: ['ja-u04-d1', 'ja-u04-d3'], pitch: 0.8 },
      { id: 'lost', name: '길에서 만난 사람', look: { shirt: 0xa855f7, pants: 0x334155, hairStyle: 'long', hair: 0x1c1917 }, dialogues: ['ja-u07-d1'], pitch: 1.25 },
    ],
    toLeave: 5,
    exit: { label: '저녁 먹으러 이자카야로', icon: '🏮', travel: '여행 마지막 밤, 이자카야로' },
  },
  {
    ja: '居酒屋',
    ko: '이자카야',
    pron: '이자까야',
    day: '5일차 저녁',
    build: buildIzakaya,
    arrive: '여행 마지막 밤! 손글씨 메뉴가 가득한 이자카야 카운터에 앉아요.',
    npcs: [
      { id: 'master', name: '이자카야 사장님', look: { shirt: 0x111827, pants: 0x1f2937, apron: 0x1f2937, hat: { color: 0xffffff, kind: 'bandana' }, hair: 0x6b7280 }, dialogues: ['trip-d17'], required: true, pitch: 0.8 },
      { id: 'neighbor', name: '옆자리 손님', look: { shirt: 0x0f766e, pants: 0x1f2937, hairStyle: 'short', hair: 0x1c1917 }, dialogues: ['ja-u02-d1'], pitch: 1.05 },
    ],
    toLeave: 'required',
    exit: { label: '여행 마치기', icon: '✈️', travel: '' },
  },
];

/** Family members who walk behind you (no names: any family). */
export const family: Look[] = [
  WIFE,
  { shirt: 0xfde047, pants: 0x2563eb, hairStyle: 'short', scale: 0.7, backpack: 0xef4444 },
];

/** You. */
export const me: Look = { shirt: 0x4f46e5, pants: 0x334155, hairStyle: 'short', hair: 0x1c1917, backpack: 0xf59e0b };
