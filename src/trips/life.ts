// "일본 생활": every Japanese conversation of the Mylingo course (75), one
// trip per Mylingo section, played in places around a made-up Japanese town
// (みどり市). Unlike the Fukuoka trip this is not a real journey: Mylingo's
// "me" (김, a Korean who comes to live and work in Japan) is the one talking.
// Each conversation belongs to exactly one person, and every person must be
// talked to before moving on, so finishing a trip plays its whole section.
import type { Chapter, Trip } from '../trip';
import type { Look } from '../world/kit';
import { buildAirport } from '../world/places/airport';
import { buildApartment, buildApartmentEvening } from '../world/places/life/apartment';
import { buildCafe } from '../world/places/life/cafe';
import { buildCityHall } from '../world/places/life/cityhall';
import { buildClinic } from '../world/places/life/clinic';
import { buildHome, buildHomeEvening } from '../world/places/life/home';
import { buildHotel } from '../world/places/life/hotel';
import { buildLobby } from '../world/places/life/lobby';
import { buildMuseum } from '../world/places/life/museum';
import { buildOffice, buildOfficeRain } from '../world/places/life/office';
import { buildPark } from '../world/places/life/park';
import { buildShokudo } from '../world/places/life/shokudo';
import { buildStation } from '../world/places/life/station';
import { buildStreet } from '../world/places/life/street';

/** You: Mylingo's "me" (white shirt and glasses, as said in unit 34). */
const me: Look = { shirt: 0xf8fafc, pants: 0x334155, hairStyle: 'short', hair: 0x1c1917, glasses: true, backpack: 0x1e3a8a };

// people who come back in several places
const COWORKER: Look = { shirt: 0xdbeafe, pants: 0x1e293b, tie: 0x1d4ed8, hairStyle: 'short', hair: 0x2b1a12 };
const COWORKER2: Look = { shirt: 0xfce7f3, pants: 0x334155, hairStyle: 'bob', hair: 0x3b2417 };
const SENIOR: Look = { shirt: 0xf8fafc, pants: 0x1f2937, tie: 0x7f1d1d, hairStyle: 'short', hair: 0x57534e, glasses: true };
const BOSS: Look = { shirt: 0xf8fafc, pants: 0x111827, tie: 0x111827, hairStyle: 'short', hair: 0x9ca3af, glasses: true };
const FRIEND: Look = { shirt: 0xf97316, pants: 0x1e293b, hairStyle: 'spiky', hair: 0x1c1917 };
const FRIEND2: Look = { shirt: 0xa855f7, pants: 0x334155, hairStyle: 'long', hair: 0x2b1a12 };
const NEIGHBOR: Look = { shirt: 0x65a30d, pants: 0x57534e, hairStyle: 'bun', hair: 0x9ca3af };
const CLERK = (apron: number, hair: Look['hairStyle'] = 'bun'): Look => ({ shirt: 0xf8fafc, pants: 0x1f2937, apron, hairStyle: hair, hair: 0x2b1a12 });
const COUNTER: Look = { shirt: 0xf8fafc, pants: 0x1e293b, tie: 0x166534, hairStyle: 'short', hair: 0x1c1917 };
const PHONE: Look = { shirt: 0x111827, pants: 0x111827 };

/** The Fukuoka airport, used here as the airport you arrive at, with a phone in the arrival hall. */
const buildArrival = () => {
  const p = buildAirport();
  return { ...p, start: { x: 8, z: 0.8, facing: Math.PI }, spots: { ...p.spots, phone: { x: -10.6, z: 4.4, facing: 0.4 } } };
};

const travelLife = (title: string, sub: string, ending: string, chapters: Chapter[], id: string, flag: string, section: string): Trip => ({
  id,
  lang: 'ja',
  flag,
  title,
  langLabel: `일본어 · ${section}`,
  sub,
  micTest: '“こんにちは”(콘니치와)',
  chapters,
  party: [],
  me,
  ending: { kicker: 'よくできました!', title: ending, stay: '동네 더 돌아다니기' },
});

// ───────── 섹션 1. 생존 회화 (유닛 1~5) ─────────

const section1: Chapter[] = [
  {
    local: 'みどり商店街',
    ko: '동네 상점가',
    pron: '미도리 쇼-뗀가이',
    short: { local: '商店街', ko: '상점가' },
    day: '유닛 1 · 3 · 5',
    build: buildStreet,
    arrive: '일본 동네에 처음 와서 상점가를 걸어요. 사람과 부딪히기도 하고, 기념품과 옷도 사요.',
    npcs: [
      { id: 'bump', name: '부딪힌 사람', portrait: 30, look: { shirt: 0x334155, pants: 0x111827, tie: 0xdc2626, hairStyle: 'short' }, dialogues: ['ja-u01-d1'], required: true, pitch: 1.0 },
      { id: 'souvenir', name: '기념품 가게 사장님', portrait: 31, look: { ...CLERK(0x92400e, 'short'), hair: 0x9ca3af }, dialogues: ['ja-u03-d1', 'ja-u03-d2'], required: true, pitch: 0.85 },
      { id: 'clothes', name: '옷 가게 점원', portrait: 21, look: { shirt: 0x4f46e5, pants: 0x1f2937, hairStyle: 'bob', hair: 0x5b3a26 }, dialogues: ['ja-u05-d1', 'ja-u05-d2'], required: true, pitch: 1.25 },
    ],
    toLeave: 'required',
    exit: { label: '카페에서 쉬기', icon: '☕', travel: '쇼핑 봉투를 들고 상점가 끝 카페로' },
  },
  {
    local: '喫茶店',
    ko: '동네 카페',
    pron: '킷사뗑',
    short: { local: '喫茶店', ko: '카페' },
    day: '유닛 2 · 4',
    build: buildCafe,
    arrive: '조용한 동네 카페. 커피를 주문하고, 옆자리 사람과 인사해요.',
    npcs: [
      { id: 'staff', name: '카페 점원', portrait: 23, look: CLERK(0x166534), dialogues: ['ja-u04-d2'], required: true, pitch: 1.3 },
      { id: 'stranger', name: '옆자리 손님', portrait: 32, look: { shirt: 0x0f766e, pants: 0x1f2937, hairStyle: 'short', hair: 0x1c1917 }, dialogues: ['ja-u02-d1', 'ja-u02-d2'], required: true, pitch: 1.05 },
    ],
    toLeave: 'required',
    exit: { label: '저녁 먹으러 가기', icon: '🍚', travel: '배가 고파져서 근처 정식집으로' },
  },
  {
    local: 'まんぷく食堂',
    ko: '정식집',
    pron: '만뿌꾸 쇼꾸도-',
    short: { local: '食堂', ko: '식당' },
    day: '유닛 4',
    build: buildShokudo,
    arrive: '동네 정식집. 자리를 잡고 먹은 다음 계산까지 해 봐요.',
    npcs: [
      { id: 'staff', name: '식당 직원', portrait: 33, look: CLERK(0x1e3a8a, 'short'), dialogues: ['ja-u04-d1'], required: true, pitch: 1.15 },
      { id: 'cashier', name: '계산대 직원', portrait: 34, look: CLERK(0xb91c1c), dialogues: ['ja-u04-d3'], required: true, pitch: 1.3 },
    ],
    toLeave: 'required',
    exit: { label: '집으로 돌아가기', icon: '🏠', travel: '배부르게 먹고 어둑어둑한 길을 걸어 아파트로' },
  },
  {
    local: 'さくら荘',
    ko: '우리 아파트 앞',
    pron: '사꾸라소-',
    short: { local: 'さくら荘', ko: '아파트' },
    day: '유닛 1',
    build: buildApartmentEvening,
    arrive: '저녁, 아파트 앞. 이웃과 마주쳤어요.',
    npcs: [{ id: 'neighbor', name: '이웃', portrait: 35, look: NEIGHBOR, dialogues: ['ja-u01-d2'], required: true, pitch: 1.2 }],
    toLeave: 'required',
    exit: { label: '섹션 1 마치기', icon: '🎓', travel: '' },
  },
];

// ───────── 섹션 2. N5 기초 (유닛 6~20) ─────────

const section2: Chapter[] = [
  {
    local: '会社',
    ko: '회사 사무실',
    pron: '카이샤',
    day: '유닛 6 · 8 · 15 · 16',
    build: buildOfficeRain,
    arrive: '일본 회사에서 일하기 시작했어요. 동료들과 하루 일과, 주말, 저녁 이야기를 해요. 밖엔 비가 와요.',
    npcs: [
      { id: 'desk', name: '옆자리 동료', portrait: 36, look: COWORKER, dialogues: ['ja-u06-d1', 'ja-u08-d1'], required: true, pitch: 1.0 },
      { id: 'pantry', name: '탕비실 동료', portrait: 37, look: COWORKER2, dialogues: ['ja-u16-d1'], required: true, pitch: 1.25 },
      { id: 'entrance', name: '퇴근하는 동료', portrait: 38, look: { ...SENIOR, glasses: false }, dialogues: ['ja-u15-d1'], required: true, pitch: 0.95 },
    ],
    toLeave: 'required',
    exit: { label: '퇴근하기', icon: '🚶', travel: '하루가 지나고, 쉬는 날 역 앞으로' },
  },
  {
    local: 'みどり中央駅',
    ko: '역 앞',
    pron: '미도리 츄-오-에끼',
    short: { local: '駅前', ko: '역 앞' },
    day: '유닛 7 · 9 · 17',
    build: buildStation,
    arrive: '쉬는 날 역 앞. 길을 묻고, 가게 영업시간을 묻고, 친구와 영화 약속을 잡아요.',
    npcs: [
      { id: 'lost', name: '길에서 만난 사람', portrait: 27, look: { shirt: 0x7c3aed, pants: 0x334155, hairStyle: 'long', hair: 0x1c1917 }, dialogues: ['ja-u07-d1'], required: true, pitch: 1.25 },
      { id: 'shop', name: '약국 점원', portrait: 24, look: { shirt: 0x0284c7, pants: 0x1f2937, hairStyle: 'short' }, dialogues: ['ja-u09-d1'], required: true, pitch: 1.05 },
      { id: 'friend', name: '친구', portrait: 39, look: FRIEND, dialogues: ['ja-u17-d1'], required: true, pitch: 1.1 },
    ],
    toLeave: 'required',
    exit: { label: '친구 집에 놀러 가기', icon: '🏠', travel: '전철을 타고 친구 집으로' },
  },
  {
    local: '友達の家',
    ko: '친구 집',
    pron: '토모다찌노 이에',
    short: { local: '友達の家', ko: '친구 집' },
    day: '유닛 11 · 12 · 14 · 19',
    build: buildHome,
    arrive: '친구 집에 놀러 왔어요. 새 집 이야기, 가족 이야기를 하고, 걸려 온 전화도 받아요.',
    npcs: [
      { id: 'friend', name: '집에 초대한 친구', portrait: 40, look: FRIEND, dialogues: ['ja-u12-d1', 'ja-u11-d1'], required: true, pitch: 1.1 },
      { id: 'guest', name: '친구의 친구', portrait: 41, look: FRIEND2, dialogues: ['ja-u14-d1'], required: true, pitch: 1.3 },
      { id: 'phone', name: '📱 전화 온 친구', look: PHONE, phone: true, dialogues: ['ja-u19-d1'], required: true, pitch: 1.2 },
    ],
    toLeave: 'required',
    exit: { label: '미술관 구경 가기', icon: '🖼️', travel: '다음 날, 정원이 예쁜 미술관으로' },
  },
  {
    local: 'みどり美術館',
    ko: '미술관과 정원',
    pron: '미도리 비쥬쯔깡',
    short: { local: '美術館', ko: '미술관' },
    day: '유닛 13 · 18 · 20',
    build: buildMuseum,
    arrive: '미술관과 일본 정원. 사진을 부탁하고, 미술관 규칙도 물어봐요.',
    npcs: [
      { id: 'tourist', name: '지나가는 사람', portrait: 17, look: { shirt: 0x0f766e, pants: 0x1e293b, hairStyle: 'spiky', backpack: 0x334155 }, dialogues: ['ja-u18-d1'], required: true, pitch: 1.0 },
      { id: 'local', name: '정원의 할아버지', portrait: 42, look: { shirt: 0x78716c, pants: 0x44403c, hairStyle: 'short', hair: 0xd6d3d1, hat: { color: 0x57534e, kind: 'cap' } }, dialogues: ['ja-u13-d1'], required: true, pitch: 0.8 },
      { id: 'staff', name: '미술관 직원', portrait: 12, look: { shirt: 0x1e293b, pants: 0x1e293b, hairStyle: 'bob', hair: 0x2b1a12, glasses: true }, dialogues: ['ja-u20-d1'], required: true, pitch: 1.2 },
    ],
    toLeave: 'required',
    exit: { label: '호텔로 가기', icon: '🏨', travel: '한국에 잠깐 다녀오기 전날, 공항 버스가 서는 호텔로' },
  },
  {
    local: 'ホテル みどり',
    ko: '호텔 로비',
    pron: '호테루 미도리',
    short: { local: 'ホテル', ko: '호텔' },
    day: '유닛 10',
    build: buildHotel,
    arrive: '호텔 프런트에서 공항 가는 방법을 물어봐요.',
    npcs: [{ id: 'front', name: '프런트 직원', portrait: 43, look: COUNTER, dialogues: ['ja-u10-d1'], required: true, pitch: 1.0 }],
    toLeave: 'required',
    exit: { label: '섹션 2 마치기', icon: '🎓', travel: '' },
  },
];

// ───────── 섹션 3. N5 확장 (유닛 21~35) ─────────

const section3: Chapter[] = [
  {
    local: '空港',
    ko: '공항 도착',
    pron: '쿠-꼬-',
    day: '유닛 34',
    build: buildArrival,
    arrive: '다시 일본에 왔어요. 마중 나온 사람이 내 옷차림을 묻는 전화를 걸어 와요.',
    npcs: [{ id: 'phone', name: '📱 마중 나온 사람', look: PHONE, phone: true, dialogues: ['ja-u34-d1'], required: true, pitch: 1.1 }],
    toLeave: 'required',
    exit: { label: '역으로 가기', icon: '🚆', travel: '공항 버스를 타고 중앙역으로' },
  },
  {
    local: 'みどり中央駅',
    ko: '중앙역',
    pron: '미도리 츄-오-에끼',
    short: { local: '中央駅', ko: '역' },
    day: '유닛 21 · 23',
    build: buildStation,
    arrive: '신칸센 표를 사요. 그런데 지갑이 없어요! 옆 파출소에 가 봐요.',
    npcs: [
      { id: 'window', name: '매표 창구 직원', portrait: 44, look: { shirt: 0xf8fafc, pants: 0x14532d, tie: 0x15803d, hat: { color: 0x14532d, kind: 'officer' } }, dialogues: ['ja-u21-d1'], required: true, pitch: 1.0 },
      { id: 'police', name: '파출소 경찰', portrait: 45, look: { shirt: 0x93c5fd, pants: 0x1e3a8a, tie: 0x1e3a8a, hat: { color: 0x1e3a8a, kind: 'officer' } }, dialogues: ['ja-u23-d1'], required: true, pitch: 0.9 },
    ],
    toLeave: 'required',
    exit: { label: '호텔 찾아가기', icon: '🏨', travel: '지갑 신고를 하고 예약한 호텔로' },
  },
  {
    local: 'ホテル みどり',
    ko: '호텔 체크인',
    pron: '호테루 미도리',
    short: { local: 'ホテル', ko: '호텔' },
    day: '유닛 22',
    build: buildHotel,
    arrive: '2박 예약한 호텔. 조식 시간을 묻고 짐을 맡겨요.',
    npcs: [{ id: 'front2', name: '프런트 직원', portrait: 46, look: { ...COUNTER, hairStyle: 'bun', tie: 0x7f1d1d }, dialogues: ['ja-u22-d1'], required: true, pitch: 1.25 }],
    toLeave: 'required',
    exit: { label: '병원 가기', icon: '🏥', travel: '다음 날 아침, 열이 나고 머리가 아파서 동네 병원으로' },
  },
  {
    local: 'みどりクリニック',
    ko: '동네 병원',
    pron: '미도리 쿠리닉꾸',
    short: { local: '病院', ko: '병원' },
    day: '유닛 24',
    build: buildClinic,
    arrive: '어제부터 열이 나요. 진료실에서 의사 선생님께 증상을 말해요.',
    npcs: [{ id: 'doctor', name: '의사 선생님', portrait: 47, look: { shirt: 0xf8fafc, pants: 0xf8fafc, tie: 0x0f766e, hairStyle: 'short', hair: 0x57534e, glasses: true }, dialogues: ['ja-u24-d1'], required: true, pitch: 0.9 }],
    toLeave: 'required',
    exit: { label: '새 동네로 이사하기', icon: '📦', travel: '몸이 나은 뒤, 일본에서 살 아파트로 이사' },
  },
  {
    local: 'さくら荘',
    ko: '새 동네',
    pron: '사꾸라소-',
    short: { local: 'さくら荘', ko: '새 동네' },
    day: '유닛 27 · 31 · 32',
    build: buildApartment,
    arrive: '이사 온 아파트. 옆집에 인사하고, 과일 가게에서 장을 보고, 친구와 마주쳐요.',
    npcs: [
      { id: 'neighbor', name: '옆집 사람', portrait: 35, look: NEIGHBOR, dialogues: ['ja-u32-d1'], required: true, pitch: 1.2 },
      { id: 'fruit', name: '과일 가게 할머니', portrait: 25, look: { shirt: 0xf97316, pants: 0x57534e, apron: 0xfef3c7, hairStyle: 'bun', hair: 0xd6d3d1 }, dialogues: ['ja-u31-d1'], required: true, pitch: 1.35 },
      { id: 'friend', name: '친한 친구', portrait: 48, look: FRIEND, dialogues: ['ja-u27-d1'], required: true, pitch: 1.1 },
    ],
    toLeave: 'required',
    exit: { label: '대학 공원 가기', icon: '🌸', travel: '주말에 친구들이 있는 대학 공원으로' },
  },
  {
    local: 'みどり大学',
    ko: '대학 공원',
    pron: '미도리 다이가꾸',
    short: { local: '大学', ko: '공원' },
    day: '유닛 26 · 28 · 29',
    build: buildPark,
    arrive: '벚꽃이 핀 대학 공원. 친구들과 취미, 시험, 일본어 이야기를 해요.',
    npcs: [
      { id: 'friend', name: '새로 사귄 친구', portrait: 49, look: FRIEND2, dialogues: ['ja-u26-d1', 'ja-u29-d1'], required: true, pitch: 1.3 },
      { id: 'classmate', name: '시험 끝난 친구', portrait: 50, look: { shirt: 0x0ea5e9, pants: 0x334155, hairStyle: 'short', backpack: 0x1f2937 }, dialogues: ['ja-u28-d1'], required: true, pitch: 1.05 },
    ],
    toLeave: 'required',
    exit: { label: '회사 가기', icon: '🏢', travel: '월요일, 다시 회사로' },
  },
  {
    local: '会社',
    ko: '회사',
    pron: '카이샤',
    day: '유닛 25 · 30 · 33 · 35',
    build: buildOffice,
    arrive: '회사에서 동료들과 휴가 계획, 새 동네, 여행 이야기를 하고 퇴근 인사를 해요.',
    npcs: [
      { id: 'desk', name: '옆자리 동료', portrait: 36, look: COWORKER, dialogues: ['ja-u25-d1', 'ja-u30-d1'], required: true, pitch: 1.0 },
      { id: 'pantry', name: '여행 가는 동료', portrait: 37, look: COWORKER2, dialogues: ['ja-u35-d2'], required: true, pitch: 1.25 },
      { id: 'desk2', name: '아직 일하는 동료', portrait: 51, look: SENIOR, dialogues: ['ja-u33-d1'], required: true, pitch: 0.9 },
    ],
    toLeave: 'required',
    exit: { label: '친구 만나러 가기', icon: '🍚', travel: '퇴근 후, 1년 만에 만나는 친구와 정식집에서' },
  },
  {
    local: 'まんぷく食堂',
    ko: '정식집',
    pron: '만뿌꾸 쇼꾸도-',
    short: { local: '食堂', ko: '식당' },
    day: '유닛 35',
    build: buildShokudo,
    arrive: '오랜만에 만난 친구와 정식집. 처음부터 끝까지 일본어로 주문해요.',
    npcs: [
      { id: 'friend', name: '오랜만에 만난 친구', portrait: 52, look: FRIEND, dialogues: ['ja-u35-d1'], required: true, pitch: 1.1 },
      { id: 'staff', name: '식당 직원', portrait: 33, look: CLERK(0x1e3a8a, 'short'), dialogues: ['ja-u35-d3'], required: true, pitch: 1.15 },
    ],
    toLeave: 'required',
    exit: { label: '섹션 3 마치기', icon: '🎓', travel: '' },
  },
];

// ───────── 섹션 4. N4 (유닛 36~65) ─────────

const section4: Chapter[] = [
  {
    local: 'みどり大学',
    ko: '대학 공원',
    pron: '미도리 다이가꾸',
    short: { local: '大学', ko: '공원' },
    day: '유닛 36 · 37 · 43 · 48 · 56',
    build: buildPark,
    arrive: '대학 공원에서 선배와 친구들을 만나요. 경험, 계획, 목표, 날씨, 합격 소식.',
    npcs: [
      { id: 'senior', name: '선배', portrait: 53, look: { ...SENIOR, tie: undefined, shirt: 0x1e3a8a }, dialogues: ['ja-u37-d1'], required: true, pitch: 0.95 },
      { id: 'friend', name: '일본 친구', portrait: 54, look: FRIEND, dialogues: ['ja-u36-d1', 'ja-u48-d1'], required: true, pitch: 1.1 },
      { id: 'friend2', name: '같은 반 친구', portrait: 49, look: FRIEND2, dialogues: ['ja-u43-d1', 'ja-u56-d1'], required: true, pitch: 1.3 },
    ],
    toLeave: 'required',
    exit: { label: '역으로 가기', icon: '🚆', travel: '공원을 나와 중앙역으로' },
  },
  {
    local: 'みどり中央駅',
    ko: '중앙역',
    pron: '미도리 츄-오-에끼',
    short: { local: '駅', ko: '역' },
    day: '유닛 41 · 42 · 46 · 47',
    build: buildStation,
    arrive: '시끄러운 역. 발권기 쓰는 법을 묻고, 짐이 무거운 할머니를 돕고, 전화도 해요.',
    npcs: [
      { id: 'staff', name: '역무원', portrait: 44, look: { shirt: 0xf8fafc, pants: 0x14532d, tie: 0x15803d, hat: { color: 0x14532d, kind: 'officer' } }, dialogues: ['ja-u41-d1'], required: true, pitch: 1.0 },
      { id: 'granny', name: '짐이 무거운 할머니', portrait: 55, look: { shirt: 0xa16207, pants: 0x44403c, hairStyle: 'bun', hair: 0xe7e5e4, scale: 0.9 }, dialogues: ['ja-u47-d1'], required: true, pitch: 1.4 },
      { id: 'phone', name: '📱 친구와 통화', look: PHONE, phone: true, dialogues: ['ja-u42-d1', 'ja-u46-d1'], required: true, pitch: 1.15 },
    ],
    toLeave: 'required',
    exit: { label: '회사로 출근', icon: '🏢', travel: '전철이 늦어서 헐레벌떡 회사로' },
  },
  {
    local: '会社',
    ko: '회사 (아침)',
    pron: '카이샤',
    short: { local: '会社', ko: '회사 아침' },
    day: '유닛 38 · 39 · 51 · 55',
    build: buildOffice,
    arrive: '조금 늦게 도착했어요. 부장님께 사정을 말하고, 회의에서 의견도 말해요.',
    npcs: [
      { id: 'boss', name: '부장님', portrait: 56, look: BOSS, dialogues: ['ja-u39-d1'], required: true, pitch: 0.8 },
      { id: 'desk', name: '옆자리 동료', portrait: 36, look: COWORKER, dialogues: ['ja-u51-d1', 'ja-u55-d1'], required: true, pitch: 1.0 },
      { id: 'meeting', name: '회의실 동료', portrait: 57, look: SENIOR, dialogues: ['ja-u38-d1'], required: true, pitch: 0.95 },
    ],
    toLeave: 'required',
    exit: { label: '점심 먹고 오기', icon: '🍱', travel: '점심을 먹고 오후 업무로' },
  },
  {
    local: '会社',
    ko: '회사 (오후)',
    pron: '카이샤',
    short: { local: '会社', ko: '회사 오후' },
    day: '유닛 40 · 44 · 45 · 54 · 61 · 62 · 63',
    build: buildOffice,
    arrive: '오후 사무실. 선물을 건네고, 동료 고민을 듣고, 전화를 걸어요.',
    npcs: [
      { id: 'desk', name: '옆자리 동료', portrait: 36, look: COWORKER, dialogues: ['ja-u40-d1', 'ja-u44-d1'], required: true, pitch: 1.0 },
      { id: 'pantry', name: '탕비실 동료', portrait: 37, look: COWORKER2, dialogues: ['ja-u45-d1', 'ja-u61-d1'], required: true, pitch: 1.25 },
      { id: 'friend', name: '친한 동료', portrait: 58, look: { shirt: 0x0f766e, pants: 0x1f2937, hairStyle: 'short', hair: 0x1c1917 }, dialogues: ['ja-u63-d1'], required: true, pitch: 1.05 },
      { id: 'phone', name: '📞 회사 전화', look: PHONE, phone: true, dialogues: ['ja-u54-d1', 'ja-u62-d1'], required: true, pitch: 1.1 },
    ],
    toLeave: 'required',
    exit: { label: '거래처 방문', icon: '💼', travel: '다음 날, 거래처 회사와 면접장으로' },
  },
  {
    local: 'みどり商事',
    ko: '거래처 회사',
    pron: '미도리 쇼-지',
    short: { local: '商事', ko: '거래처' },
    day: '유닛 52 · 53',
    build: buildLobby,
    arrive: '존경어와 겸양어를 쓰는 곳. 접수처에서 사장님을 찾고, 면접에서 정중하게 자기소개를 해요.',
    npcs: [
      { id: 'reception', name: '접수처 직원', portrait: 59, look: { shirt: 0xf8fafc, pants: 0x1e293b, tie: 0x1e3a8a, hairStyle: 'long', hair: 0x1c1917 }, dialogues: ['ja-u52-d1'], required: true, pitch: 1.3 },
      { id: 'interviewer', name: '면접관', portrait: 60, look: BOSS, dialogues: ['ja-u53-d1'], required: true, pitch: 0.85 },
    ],
    toLeave: 'required',
    exit: { label: '시청에 가기', icon: '🏛️', travel: '이사 신고와 소포를 보내러 시청으로' },
  },
  {
    local: 'みどり市役所',
    ko: '시청과 우체국',
    pron: '미도리 시야꾸쇼',
    short: { local: '市役所', ko: '시청' },
    day: '유닛 57 · 58',
    build: buildCityHall,
    arrive: '시청 1층. 전입 신고를 하고, 안쪽 우체국에서 한국으로 소포를 보내요.',
    npcs: [
      { id: 'cityhall', name: '시청 직원', portrait: 61, look: COUNTER, dialogues: ['ja-u58-d1'], required: true, pitch: 1.0 },
      { id: 'post', name: '우체국 직원', portrait: 62, look: { shirt: 0xf8fafc, pants: 0x1e3a8a, tie: 0xdc2626, hairStyle: 'bob', hair: 0x2b1a12 }, dialogues: ['ja-u57-d1'], required: true, pitch: 1.25 },
    ],
    toLeave: 'required',
    exit: { label: '상점가 들르기', icon: '🛍️', travel: '어제 산 셔츠를 바꾸러 상점가로' },
  },
  {
    local: 'みどり商店街',
    ko: '동네 상점가',
    pron: '미도리 쇼-뗀가이',
    short: { local: '商店街', ko: '상점가' },
    day: '유닛 49 · 59',
    build: buildStreet,
    arrive: '사이즈가 안 맞는 셔츠를 바꾸러 왔어요. 동네 이웃도 만나요.',
    npcs: [
      { id: 'clothes', name: '옷 가게 점원', portrait: 21, look: { shirt: 0x4f46e5, pants: 0x1f2937, hairStyle: 'bob', hair: 0x5b3a26 }, dialogues: ['ja-u59-d1'], required: true, pitch: 1.25 },
      { id: 'neighbor', name: '동네 이웃', portrait: 35, look: NEIGHBOR, dialogues: ['ja-u49-d1'], required: true, pitch: 1.2 },
    ],
    toLeave: 'required',
    exit: { label: '카페 가기', icon: '☕', travel: '친구와 약속한 카페로' },
  },
  {
    local: '喫茶店',
    ko: '동네 카페',
    pron: '킷사뗑',
    short: { local: '喫茶店', ko: '카페' },
    day: '유닛 60 · 64 · 65',
    build: buildCafe,
    arrive: '카페에서 메뉴를 비교해 고르고, 1년 만에 만난 친구와 교토 여행을 계획해요.',
    npcs: [
      { id: 'staff', name: '카페 점원', portrait: 23, look: CLERK(0x166534), dialogues: ['ja-u60-d1'], required: true, pitch: 1.3 },
      { id: 'friend', name: '1년 만에 만난 친구', portrait: 63, look: FRIEND, dialogues: ['ja-u65-d3', 'ja-u64-d1'], required: true, pitch: 1.1 },
    ],
    toLeave: 'required',
    exit: { label: '동료 집에 가기', icon: '🎁', travel: '저녁, 선물을 들고 초대받은 동료 집으로' },
  },
  {
    local: '同僚の家',
    ko: '동료 집',
    pron: '도-료-노 이에',
    short: { local: '同僚の家', ko: '동료 집' },
    day: '유닛 50 · 65',
    build: buildHomeEvening,
    arrive: '동료 집에 초대받았어요. 선물을 건네고, 저녁 먹기 전 집안 순서를 듣고, 등산 제안은 정중히 거절해요.',
    npcs: [
      { id: 'coworker', name: '집에 초대한 동료', portrait: 64, look: COWORKER2, dialogues: ['ja-u65-d1', 'ja-u65-d2'], required: true, pitch: 1.25 },
      { id: 'host', name: '동료의 어머니', portrait: 65, look: { shirt: 0xfef3c7, pants: 0x57534e, apron: 0xf472b6, hairStyle: 'bun', hair: 0x9ca3af }, dialogues: ['ja-u50-d1'], required: true, pitch: 1.35 },
    ],
    toLeave: 'required',
    exit: { label: '섹션 4 마치기', icon: '🎓', travel: '' },
  },
];

export const life1 = travelLife(
  '생존 회화',
  'Mylingo 섹션 1(유닛 1~5)의 회화를 <b>동네 상점가·카페·식당·아파트</b>에서 직접 말해요.<br />인사, 자기소개, 숫자와 가격, 주문, 쇼핑.',
  '섹션 1 완료 🎉',
  section1,
  'life1',
  '🏪',
  '섹션 1',
);

export const life2 = travelLife(
  'N5 기초',
  'Mylingo 섹션 2(유닛 6~20)의 회화를 <b>회사·역 앞·친구 집·미술관·호텔</b>에서 직접 말해요.<br />하루 일과, 길 묻기, 약속, 부탁, 허락.',
  '섹션 2 완료 🎉',
  section2,
  'life2',
  '🏠',
  '섹션 2',
);

export const life3 = travelLife(
  'N5 확장',
  'Mylingo 섹션 3(유닛 21~35)의 회화를 <b>공항·역·호텔·병원·새 동네·대학·회사</b>에서 직접 말해요.<br />교통, 숙소, 도움 요청, 반말, 총복습.',
  '섹션 3 완료 🎉',
  section3,
  'life3',
  '🚉',
  '섹션 3',
);

export const life4 = travelLife(
  'N4 회화',
  'Mylingo 섹션 4(유닛 36~65)의 회화를 <b>대학·역·회사·거래처·시청·상점가·카페·동료 집</b>에서 직접 말해요.<br />경험, 의견, 존경어, 전화, 조언, 총복습.',
  '섹션 4 완료 🎉',
  section4,
  'life4',
  '🏢',
  '섹션 4',
);
