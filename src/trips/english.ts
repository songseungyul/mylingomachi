// "영어 섹션 1~4": every English conversation of the Mylingo course (47), one
// trip per Mylingo section. As in the course itself, Mylingo's "me" (김민수,
// who lives and works in Seoul) talks English with foreign coworkers, a
// roommate and friends in Seoul, and travels abroad to a made-up American
// city (Maple Bay). Places in Seoul have Korean signs, places abroad English
// ones: the same place builders are reused with their sign words swapped.
// Each conversation belongs to exactly one person, and every person must be
// talked to before moving on, so finishing a trip plays its whole section.
import type { Chapter, Trip } from '../trip';
import { withSigns, type Look } from '../world/kit';
import { buildOhareArrival } from '../world/places/chicago/ohare-arrival';
import { buildOhareDeparture } from '../world/places/chicago/ohare-departure';
import { buildAirplane } from '../world/places/english/airplane';
import { buildCafe } from '../world/places/life/cafe';
import { buildHome } from '../world/places/life/home';
import { buildHotel } from '../world/places/life/hotel';
import { buildOffice } from '../world/places/life/office';
import { buildPark } from '../world/places/life/park';
import { buildShokudo } from '../world/places/life/shokudo';
import { buildStreet } from '../world/places/life/street';

// ───────── places ─────────

// abroad: Maple Bay (made up), an American city
const arrivalWords = {
  'Welcome to Chicago': 'Welcome to Maple Bay',
  'Taxi  ·  Rideshare  ·  CTA Blue Line  →': 'Taxi  ·  Rideshare  ·  Train  →',
};
const buildArrival = () => withSigns(arrivalWords, buildOhareArrival);
/** The same arrival hall, with the customs desk as the baggage service office (lost bags). */
const buildLostFound = () =>
  withSigns(
    {
      ...arrivalWords,
      Customs: 'Lost & Found',
      'Nothing to Declare  →  Exit': 'Baggage Service Office',
      'U.S. Customs and Border Protection': 'Lost Items  ·  Baggage Service',
    },
    buildOhareArrival,
  );
const buildDeparture = () => withSigns({}, buildOhareDeparture);

const buildHarborHotel = () =>
  withSigns(
    {
      'HOTEL みどり': 'HARBOR HOTEL',
      'フロント  Front Desk': 'Front Desk',
      'お荷物 お預かり': 'Luggage Storage',
      エレベーター: 'Elevators',
      朝食: 'Breakfast',
      '7:00〜9:30': '7:00 – 10:00',
      '2F レストラン': '2F Restaurant',
      空港バス: 'Airport Bus',
      '毎時 00分': 'Every hour',
      約30分: 'About 30 min',
    },
    buildHotel,
  );

const buildMarketStreet = () =>
  withSigns(
    {
      おみやげ: 'SOUVENIRS',
      '和菓子・手ぬぐい': 'Gifts · Postcards',
      みやげ: 'GIFTS',
      洋服: 'CLOTHING',
      本屋: 'BOOKS',
      薬局: 'PHARMACY',
      くすり: 'Drugstore',
      お惣菜: 'MINI MART',
      'コロッケ・お弁当': 'Open 24 Hours',
      惣菜: 'SNACKS',
      花屋: 'FLOWERS',
      みどり商店街: 'MARKET STREET',
      'MIDORI SHOPPING STREET': 'MAPLE BAY  ·  SHOPS & CAFES',
      夏: 'BIG',
      祭: 'SALE',
      '¥300〜': 'from $3',
    },
    buildStreet,
  );

const buildHarborCafe = () =>
  withSigns(
    {
      'コーヒー 400円  紅茶 400円': 'Coffee $3     Tea $3',
      'カフェラテ 480円  ケーキ 450円': 'Latte $4     Cake $5',
      'サンドイッチ 550円': 'Sandwich $7',
      本日の: "TODAY'S",
      ケーキ: 'CAKE',
      '450円': '$5',
      '珈琲 こもれび': 'Harbor Coffee',
    },
    buildCafe,
  );

const buildDiner = () =>
  withSigns({ 厨房: 'KITCHEN', まんぷく食堂: 'MAPLE DINER', 本日の: "TODAY'S", 日替わり: 'SPECIAL', '800円': '$14', お会計: 'PAY HERE' }, () =>
    buildShokudo({
      wide: true,
      items: [
        ['Burger & Fries', '$14'],
        ['Fish & Chips', '$16'],
        ['Chicken Salad', '$12'],
        ['Pancakes', '$10'],
        ['Soup of the Day', '$8'],
        ['Coffee', '$3'],
        ['Lemonade', '$4'],
      ],
    }),
  );

const buildOldTown = () => withSigns({ 'みどり大学  1号館': 'OLD TOWN HALL', 売店: 'SNACKS', '← 駅   大学 ↑': '← Station   Old Town ↑' }, buildPark);

// Seoul: Korean signs
const buildSeoulOffice = () => withSigns({ 営業部: '해외영업팀', 部長: '팀장', '会議室 A': '회의실 A', 給湯室: '탕비실' }, () => buildOffice());

const buildSeoulCafe = () =>
  withSigns(
    {
      'コーヒー 400円  紅茶 400円': '커피 4,500  차 4,000',
      'カフェラテ 480円  ケーキ 450円': '카페라테 5,000  케이크 6,000',
      'サンドイッチ 550円': '샌드위치 7,000',
      本日の: '오늘의',
      ケーキ: '케이크',
      '450円': '6,000원',
      '珈琲 こもれび': '카페 나무그늘',
    },
    buildCafe,
  );

const buildSeoulRestaurant = () =>
  withSigns({ 厨房: '주방', まんぷく食堂: '한솥 식당', 本日の: '오늘의', 日替わり: '백반', '800円': '8,000원', お会計: '계산' }, () =>
    buildShokudo({
      items: [
        ['김치찌개', '9,000'],
        ['된장찌개', '9,000'],
        ['제육볶음', '10,000'],
        ['비빔밥', '9,000'],
        ['불고기', '12,000'],
        ['냉면', '10,000'],
        ['맥주', '5,000'],
        ['공깃밥', '1,000'],
      ],
    }),
  );

const buildSeoulStreet = () =>
  withSigns(
    {
      おみやげ: '선물 가게',
      '和菓子・手ぬぐい': '선물 · 잡화',
      みやげ: '선물',
      洋服: '옷 가게',
      本屋: '서점',
      薬局: '약국',
      くすり: '약',
      お惣菜: '반찬 가게',
      'コロッケ・お弁当': '반찬 · 도시락',
      惣菜: '반찬',
      花屋: '꽃집',
      みどり商店街: '골목 시장',
      'MIDORI SHOPPING STREET': 'SEOUL  ·  MARKET STREET',
      夏: '축',
      祭: '제',
      '¥300〜': '3,000원~',
    },
    buildStreet,
  );

/** Your flat in Seoul (shared with a roommate) and friends' flats: no tatami room. */
const buildFlat = () => buildHome(false, true);
const buildFlatEvening = () => buildHome(true, true);

// ───────── people ─────────

const SKIN = { light: 0xf3cfb3, fair: 0xffdbac, tan: 0xe0ac69, brown: 0xc68642, deep: 0x8d5524 };

/** You: 김민수 (Mylingo's "me", who says his name at the hotel in unit 11). */
const me: Look = { shirt: 0x1e3a8a, pants: 0x334155, hairStyle: 'short', hair: 0x1c1917, backpack: 0x0f766e };

// people who come back
const COWORKER: Look = { shirt: 0xdbeafe, pants: 0x1e293b, tie: 0x1d4ed8, hairStyle: 'short', hair: 0x2b1a12 };
const COWORKER2: Look = { shirt: 0xfce7f3, pants: 0x334155, hairStyle: 'bob', hair: 0x3b2417 };
/** A foreign coworker at the Seoul office. */
const MIKE: Look = { shirt: 0xf8fafc, pants: 0x1f2937, tie: 0x7f1d1d, skin: SKIN.fair, hairStyle: 'short', hair: 0xb45309 };
/** Your roommate. */
const ROOMMATE: Look = { shirt: 0x16a34a, pants: 0x1e293b, skin: SKIN.brown, hairStyle: 'spiky', hair: 0x1c1917 };
const FRIEND: Look = { shirt: 0xf97316, pants: 0x1e293b, hairStyle: 'spiky', hair: 0x1c1917 };
const FRIEND2: Look = { shirt: 0xa855f7, pants: 0x334155, hairStyle: 'long', hair: 0x2b1a12 };
const FRIEND3: Look = { shirt: 0x0ea5e9, pants: 0xf8fafc, skin: SKIN.light, hairStyle: 'bun', hair: 0xd6a35a };
const CLERK = (apron: number, skin = SKIN.fair, hair: Look['hairStyle'] = 'bun'): Look => ({ shirt: 0xf8fafc, pants: 0x1f2937, apron, skin, hairStyle: hair, hair: 0x2b1a12 });
const PHONE: Look = { shirt: 0x111827, pants: 0x111827 };

const travelEnglish = (id: string, flag: string, section: string, title: string, sub: string, ending: string, chapters: Chapter[]): Trip => ({
  id,
  lang: 'en',
  flag,
  title,
  langLabel: `영어 · ${section}`,
  sub,
  micTest: '“Hello, nice to meet you”',
  chapters,
  party: [],
  me,
  ending: { kicker: 'Well done!', title: ending, stay: '더 돌아다니기' },
});

// ───────── 섹션 1. 문장의 뼈대 (유닛 1~11): 첫 해외여행 ─────────

const section1: Chapter[] = [
  {
    local: 'Maple Bay Airport',
    ko: '메이플 베이 공항',
    pron: '메이플 베이 에어포트',
    short: { local: 'Airport', ko: '공항' },
    day: '유닛 1 · 9',
    build: buildArrival,
    arrive: '휴가를 내고 처음 혼자 온 해외여행. 입국 심사부터 해요.',
    npcs: [
      { id: 'officer', name: '입국 심사관', look: { shirt: 0x1e3a8a, pants: 0x1e293b, tie: 0x0f172a, skin: SKIN.brown, hairStyle: 'short', hair: 0x1c1917 }, dialogues: ['en-u01-d1'], required: true, pitch: 0.85 },
      { id: 'bagclaim', name: '짐 찾는 여행객', look: { shirt: 0xf97316, pants: 0x334155, skin: SKIN.tan, hairStyle: 'long', hair: 0x2b1a12 }, dialogues: ['en-u09-d1'], required: true, pitch: 1.2 },
    ],
    toLeave: 'required',
    exit: { label: '호텔로 가기', icon: '🚕', travel: '택시를 타고 바닷가 호텔로' },
  },
  {
    local: 'Harbor Hotel',
    ko: '하버 호텔',
    pron: '하버 호텔',
    short: { local: 'Hotel', ko: '호텔' },
    day: '유닛 3 · 4 · 8 · 10 · 11',
    build: buildHarborHotel,
    arrive: '체크인하고 이것저것 물어봐요. 로비에서 다른 여행객과도 이야기하고, 방이 마음에 안 들면 프런트에 전화해요.',
    npcs: [
      // unit 11 (the section review) is a check-in too: the same desk, after the first one
      { id: 'front', name: '프런트 직원', look: { shirt: 0x111827, pants: 0x111827, tie: 0xb91c1c, skin: SKIN.fair, hairStyle: 'bob', hair: 0xd6a35a }, dialogues: ['en-u03-d1', 'en-u11-d1'], required: true, pitch: 1.2 },
      { id: 'bell', name: '호텔 직원', look: { shirt: 0x7f1d1d, pants: 0x111827, skin: SKIN.tan, hairStyle: 'short', hair: 0x1c1917, hat: { color: 0x7f1d1d, kind: 'cap' } }, dialogues: ['en-u08-d1'], required: true, pitch: 1.05 },
      { id: 'guest', name: '로비의 여행객', look: { ...FRIEND3, backpack: 0xdc2626 }, dialogues: ['en-u04-d1'], required: true, pitch: 1.25 },
      { id: 'phone', name: '📞 프런트에 전화', look: PHONE, dialogues: ['en-u10-d1'], required: true, pitch: 1.15, phone: true },
    ],
    toLeave: 'required',
    exit: { label: '동네 구경 가기', icon: '🛍️', travel: '하룻밤 자고, 다음 날 아침 시장 거리로' },
  },
  {
    local: 'Market Street',
    ko: '시장 거리',
    pron: '마켓 스트리트',
    short: { local: 'Market St.', ko: '거리' },
    day: '유닛 6 · 7',
    build: buildMarketStreet,
    arrive: '가게가 늘어선 거리. 편의점에서 필요한 걸 찾고, 이 도시에 사는 친구와 약속도 잡아요.',
    npcs: [
      { id: 'deli', name: '편의점 직원', look: CLERK(0xc2410c, SKIN.light, 'short'), dialogues: ['en-u06-d1'], required: true, pitch: 1.05 },
      { id: 'neighbor', name: '이 도시에 사는 친구', look: FRIEND3, dialogues: ['en-u07-d1'], required: true, pitch: 1.3 },
    ],
    toLeave: 'required',
    exit: { label: '카페에서 쉬기', icon: '☕', travel: '거리 끝 카페로' },
  },
  {
    local: 'Harbor Coffee',
    ko: '하버 커피',
    pron: '하버 커피',
    short: { local: 'Café', ko: '카페' },
    day: '유닛 2 · 5',
    build: buildHarborCafe,
    arrive: '커피를 주문하고, 카페에서 열린 영어 회화 모임에 끼어 봐요.',
    npcs: [
      { id: 'staff', name: '카페 직원', look: CLERK(0x15803d, SKIN.tan), dialogues: ['en-u02-d1'], required: true, pitch: 1.25 },
      { id: 'friend', name: '회화 모임 사람', look: { shirt: 0x65a30d, pants: 0x334155, skin: SKIN.deep, hairStyle: 'short', hair: 0x1c1917, glasses: true }, dialogues: ['en-u05-d1'], required: true, pitch: 0.95 },
    ],
    toLeave: 'required',
    exit: { label: '섹션 1 마치기', icon: '🎓', travel: '' },
  },
];

// ───────── 섹션 2. 시간과 태도 (유닛 12~23) ─────────

const section2: Chapter[] = [
  {
    local: '해외영업팀 사무실',
    ko: '서울 회사',
    pron: '',
    short: { local: '회사', ko: '회사' },
    day: '유닛 12 · 14 · 17',
    build: buildSeoulOffice,
    arrive: '여행에서 돌아온 월요일 아침. 동료들, 외국인 동료 마이크와 영어로 이야기해요.',
    npcs: [
      { id: 'desk', name: '옆자리 동료 (외국인)', look: { ...COWORKER, skin: SKIN.light, hair: 0x8b5a2b }, dialogues: ['en-u12-d1'], required: true, pitch: 1.0 },
      { id: 'desk2', name: '월요일 아침 동료', look: { ...COWORKER2, skin: SKIN.tan }, dialogues: ['en-u14-d1'], required: true, pitch: 1.25 },
      { id: 'pantry', name: '외국인 동료 마이크', look: MIKE, dialogues: ['en-u17-d1'], required: true, pitch: 0.9 },
    ],
    toLeave: 'required',
    exit: { label: '퇴근하고 카페로', icon: '☕', travel: '퇴근길, 친구와 만나기로 한 카페로' },
  },
  {
    local: '카페 나무그늘',
    ko: '서울 카페',
    pron: '',
    short: { local: '카페', ko: '카페' },
    day: '유닛 15 · 16',
    build: buildSeoulCafe,
    arrive: '외국인 친구들과 만나기로 한 카페. 늦는 친구에게 전화하고, 다음 달 여행 계획도 이야기해요.',
    npcs: [
      { id: 'phone', name: '📱 늦는 친구', look: PHONE, dialogues: ['en-u16-d1'], required: true, pitch: 1.2, phone: true },
      { id: 'friend', name: '외국인 친구', look: FRIEND3, dialogues: ['en-u15-d1'], required: true, pitch: 1.25 },
    ],
    toLeave: 'required',
    exit: { label: '저녁 먹으러 가기', icon: '🍚', travel: '다른 친구와 저녁 약속, 근처 식당으로' },
  },
  {
    local: '한솥 식당',
    ko: '서울 식당',
    pron: '',
    short: { local: '식당', ko: '식당' },
    day: '유닛 18',
    build: buildSeoulRestaurant,
    arrive: '친구보다 먼저 도착했어요. 직원이 주문을 받으러 와요.',
    npcs: [{ id: 'friend', name: '직원과 늦게 온 친구', look: { ...FRIEND, skin: SKIN.fair, hair: 0xb45309 }, dialogues: ['en-u18-d1'], required: true, pitch: 1.1 }],
    toLeave: 'required',
    exit: { label: '다시 여행 떠나기', icon: '✈️', travel: '다음 휴가, 다시 메이플 베이로' },
  },
  {
    local: 'Maple Bay Airport',
    ko: '메이플 베이 공항',
    pron: '메이플 베이 에어포트',
    short: { local: 'Airport', ko: '공항' },
    day: '유닛 13',
    build: buildLostFound,
    arrive: '다시 온 메이플 베이. 그런데 가방이 없어졌어요. 분실물 센터에 신고해요.',
    npcs: [{ id: 'customs', name: '분실물 센터 직원', look: { shirt: 0xf8fafc, pants: 0x1f2937, tie: 0x047857, skin: SKIN.brown, hairStyle: 'bun', hair: 0x1c1917, glasses: true }, dialogues: ['en-u13-d1'], required: true, pitch: 1.15 }],
    toLeave: 'required',
    exit: { label: '구시가지 구경', icon: '📷', travel: '짐은 호텔로 보내 주기로 하고, 구시가지 광장으로' },
  },
  {
    local: 'Old Town Square',
    ko: '구시가지 광장',
    pron: '올드 타운 스퀘어',
    short: { local: 'Old Town', ko: '광장' },
    day: '유닛 19 · 20',
    build: buildOldTown,
    arrive: '시계탑이 있는 광장. 사진을 부탁하고, 현지 친구에게 내일 일정을 물어봐요.',
    npcs: [
      { id: 'senior', name: '지나가는 사람', look: { shirt: 0x0ea5e9, pants: 0xf8fafc, skin: SKIN.light, hairStyle: 'long', hair: 0x8b5a2b, hat: { color: 0xf8fafc, kind: 'cap' } }, dialogues: ['en-u19-d1'], required: true, pitch: 1.25 },
      { id: 'friend2', name: '현지 친구', look: FRIEND3, dialogues: ['en-u20-d1'], required: true, pitch: 1.3 },
    ],
    toLeave: 'required',
    exit: { label: '점심 먹으러 가기', icon: '🍔', travel: '광장 옆 식당으로' },
  },
  {
    local: 'Maple Diner',
    ko: '메이플 다이너',
    pron: '메이플 다이너',
    short: { local: 'Diner', ko: '식당' },
    day: '유닛 21',
    build: buildDiner,
    arrive: '현지 식당. 직원에게 정중하게 주문해요.',
    npcs: [{ id: 'staff', name: '식당 직원', look: CLERK(0xdc2626, SKIN.fair, 'short'), dialogues: ['en-u21-d1'], required: true, pitch: 1.0 }],
    toLeave: 'required',
    exit: { label: '쇼핑하러 가기', icon: '🛍️', travel: '배부르게 먹고 시장 거리로' },
  },
  {
    local: 'Market Street',
    ko: '시장 거리',
    pron: '마켓 스트리트',
    short: { local: 'Market St.', ko: '거리' },
    day: '유닛 22 · 23',
    build: buildMarketStreet,
    arrive: '가방을 고르고, 기차역 가는 길을 물어봐요.',
    npcs: [
      { id: 'clothes', name: '가방 가게 점원', look: { shirt: 0x4f46e5, pants: 0x1f2937, skin: SKIN.tan, hairStyle: 'bob', hair: 0x5b3a26 }, dialogues: ['en-u22-d1'], required: true, pitch: 1.25 },
      { id: 'bump', name: '지나가는 사람', look: { shirt: 0x334155, pants: 0x111827, skin: SKIN.deep, hairStyle: 'short', hair: 0x1c1917 }, dialogues: ['en-u23-d1'], required: true, pitch: 0.95 },
    ],
    toLeave: 'required',
    exit: { label: '섹션 2 마치기', icon: '🎓', travel: '' },
  },
];

// ───────── 섹션 3. 문장 잇기 (유닛 24~38) ─────────

const section3: Chapter[] = [
  {
    local: '해외영업팀 사무실',
    ko: '서울 회사',
    pron: '',
    short: { local: '회사', ko: '회사' },
    day: '유닛 25 · 26 · 37',
    build: buildSeoulOffice,
    arrive: '회의에 늦었어요. 휴가 다녀온 이야기도 하고, 서울에 놀러 올 친구의 전화도 받아요.',
    npcs: [
      { id: 'desk', name: '옆자리 동료 (외국인)', look: { ...COWORKER, skin: SKIN.light, hair: 0x8b5a2b }, dialogues: ['en-u25-d1'], required: true, pitch: 1.0 },
      { id: 'pantry', name: '외국인 동료 마이크', look: MIKE, dialogues: ['en-u37-d1'], required: true, pitch: 0.9 },
      { id: 'phone', name: '📱 외국에 사는 친구', look: PHONE, dialogues: ['en-u26-d1'], required: true, pitch: 1.25, phone: true },
    ],
    toLeave: 'required',
    exit: { label: '퇴근하기', icon: '🏠', travel: '바쁜 하루 끝, 집으로' },
  },
  {
    local: '우리 집',
    ko: '룸메이트와 사는 집',
    pron: '',
    short: { local: '집', ko: '집' },
    day: '유닛 36',
    build: buildFlatEvening,
    arrive: '저녁, 집에 왔어요. 룸메이트가 하루가 어땠는지 물어요.',
    npcs: [{ id: 'friend', name: '룸메이트', look: ROOMMATE, dialogues: ['en-u36-d1'], required: true, pitch: 1.0 }],
    toLeave: 'required',
    exit: { label: '언어 교환 모임 가기', icon: '☕', travel: '주말, 카페에서 열리는 언어 교환 모임으로' },
  },
  {
    local: '카페 나무그늘',
    ko: '언어 교환 모임',
    pron: '',
    short: { local: '카페', ko: '카페' },
    day: '유닛 24 · 28 · 29 · 38',
    build: buildSeoulCafe,
    arrive: '카페에서 열린 언어 교환 모임. 주문하고, 처음 온 사람들과 취미·목표 이야기를 해요.',
    npcs: [
      { id: 'staff', name: '카페 직원', look: CLERK(0x15803d, SKIN.light), dialogues: ['en-u24-d1'], required: true, pitch: 1.25 },
      { id: 'stranger', name: '모임 사람', look: { shirt: 0x0f766e, pants: 0x1f2937, skin: SKIN.deep, hairStyle: 'short', hair: 0x1c1917 }, dialogues: ['en-u29-d1'], required: true, pitch: 0.95 },
      { id: 'friend', name: '처음 온 엠마', look: { shirt: 0xf43f5e, pants: 0x334155, skin: SKIN.fair, hairStyle: 'long', hair: 0xd6a35a }, dialogues: ['en-u38-d1'], required: true, pitch: 1.3 },
      { id: 'friend2', name: '모임 친구', look: FRIEND2, dialogues: ['en-u28-d1'], required: true, pitch: 1.2 },
    ],
    toLeave: 'required',
    exit: { label: '친구와 걷기', icon: '🚶', travel: '모임이 끝나고 친구들과 골목 시장으로' },
  },
  {
    local: '골목 시장',
    ko: '서울 거리',
    pron: '',
    short: { local: '거리', ko: '거리' },
    day: '유닛 27 · 32',
    build: buildSeoulStreet,
    arrive: '친구들과 걸으며 주말 계획을 세우고, 새 시계 이야기도 해요.',
    npcs: [
      { id: 'neighbor', name: '등산 좋아하는 친구', look: FRIEND3, dialogues: ['en-u27-d1'], required: true, pitch: 1.3 },
      { id: 'flower', name: '시계를 알아본 친구', look: { ...FRIEND, skin: SKIN.brown }, dialogues: ['en-u32-d1'], required: true, pitch: 1.05 },
    ],
    toLeave: 'required',
    exit: { label: '생일 파티 가기', icon: '🎂', travel: '저녁, 친구 생일 파티에 조금 늦게' },
  },
  {
    local: '친구 집',
    ko: '생일 파티',
    pron: '',
    short: { local: '친구 집', ko: '파티' },
    day: '유닛 31 · 34 · 35',
    build: buildFlatEvening,
    arrive: '친구의 생일 파티. 늦어서 사과하고, 손님들이 누군지 묻고, 주말 계획도 정해요.',
    npcs: [
      { id: 'host', name: '생일인 친구', look: { shirt: 0xfacc15, pants: 0x1e293b, skin: SKIN.light, hairStyle: 'bob', hair: 0x8b5a2b }, dialogues: ['en-u34-d1'], required: true, pitch: 1.3 },
      { id: 'friend', name: '파티에 초대한 친구', look: { ...FRIEND, skin: SKIN.fair, hair: 0xb45309 }, dialogues: ['en-u31-d1'], required: true, pitch: 1.05 },
      { id: 'coworker', name: '바다 가자는 친구', look: FRIEND2, dialogues: ['en-u35-d1'], required: true, pitch: 1.2 },
    ],
    toLeave: 'required',
    exit: { label: '여행 떠나기', icon: '✈️', travel: '휴가, 다시 메이플 베이로' },
  },
  {
    local: 'Market Street',
    ko: '시장 거리',
    pron: '마켓 스트리트',
    short: { local: 'Market St.', ko: '거리' },
    day: '유닛 33',
    build: buildMarketStreet,
    arrive: '지하철역을 찾아요. 지나가는 사람에게 정중하게 물어봐요.',
    npcs: [{ id: 'bump', name: '지나가는 사람', look: { shirt: 0x7c3aed, pants: 0x1e293b, skin: SKIN.brown, hairStyle: 'short', hair: 0x1c1917, backpack: 0x0f766e }, dialogues: ['en-u33-d1'], required: true, pitch: 1.0 }],
    toLeave: 'required',
    exit: { label: '공항으로', icon: '✈️', travel: '여행 마지막 날, 공항으로' },
  },
  {
    local: 'Departures',
    ko: '메이플 베이 공항 출국장',
    pron: '디파처스',
    short: { local: 'Departures', ko: '출국' },
    day: '유닛 30',
    build: buildDeparture,
    arrive: '서울 가는 비행기가 늦어졌대요. 탑승구 직원에게 물어봐요.',
    npcs: [{ id: 'gate', name: '탑승구 직원', look: { shirt: 0x1e3a8a, pants: 0x1e293b, tie: 0xdc2626, skin: SKIN.fair, hairStyle: 'bun', hair: 0x8b5a2b }, dialogues: ['en-u30-d1'], required: true, pitch: 1.2 }],
    toLeave: 'required',
    exit: { label: '섹션 3 마치기', icon: '🎓', travel: '' },
  },
];

// ───────── 섹션 4. 대화 이어 가기 (유닛 39~47) ─────────

const section4: Chapter[] = [
  {
    local: '우리 집',
    ko: '룸메이트와 사는 집 (아침)',
    pron: '',
    short: { local: '집', ko: '집' },
    day: '유닛 39 · 44',
    build: buildFlat,
    arrive: '바쁜 아침. 룸메이트와 서둘러 나갈 준비를 하고, 저녁에 갈 식당을 전화로 예약해요.',
    npcs: [
      { id: 'friend', name: '룸메이트', look: ROOMMATE, dialogues: ['en-u44-d1'], required: true, pitch: 1.0 },
      { id: 'phone', name: '📞 식당에 전화', look: PHONE, dialogues: ['en-u39-d1'], required: true, pitch: 1.3, phone: true },
    ],
    toLeave: 'required',
    exit: { label: '출근하기', icon: '🏢', travel: '지하철을 타고 회사로' },
  },
  {
    local: '해외영업팀 사무실',
    ko: '서울 회사',
    pron: '',
    short: { local: '회사', ko: '회사' },
    day: '유닛 42',
    build: buildSeoulOffice,
    arrive: '엘리베이터에서 내린 외국인 동료와 마주쳤어요.',
    npcs: [{ id: 'entrance', name: '외국인 동료 마이크', look: MIKE, dialogues: ['en-u42-d1'], required: true, pitch: 0.9 }],
    toLeave: 'required',
    exit: { label: '퇴근하기', icon: '🚶', travel: '퇴근길, 골목 시장을 지나서' },
  },
  {
    local: '골목 시장',
    ko: '서울 거리',
    pron: '',
    short: { local: '거리', ko: '거리' },
    day: '유닛 45',
    build: buildSeoulStreet,
    arrive: '길에서 오랜만에 친구를 만났어요.',
    npcs: [{ id: 'bump', name: '오랜만에 만난 친구', look: { ...FRIEND3, skin: SKIN.tan, hair: 0x1c1917 }, dialogues: ['en-u45-d1'], required: true, pitch: 1.25 }],
    toLeave: 'required',
    exit: { label: '카페 가기', icon: '☕', travel: '친구들과 만나기로 한 카페로' },
  },
  {
    local: '카페 나무그늘',
    ko: '붐비는 카페',
    pron: '',
    short: { local: '카페', ko: '카페' },
    day: '유닛 40 · 41 · 43 · 46',
    build: buildSeoulCafe,
    arrive: '사람이 많은 카페. 빈자리를 찾아 옆 사람에게 말을 걸고, 친구들의 소식을 들어요.',
    npcs: [
      { id: 'stranger', name: '옆자리 사람', look: { shirt: 0x0f766e, pants: 0x1f2937, skin: SKIN.light, hairStyle: 'short', hair: 0x8b5a2b, glasses: true }, dialogues: ['en-u46-d1'], required: true, pitch: 1.0 },
      { id: 'friend', name: '새 직장 얻은 친구', look: { ...FRIEND, skin: SKIN.fair, hair: 0xb45309 }, dialogues: ['en-u40-d1'], required: true, pitch: 1.05 },
      { id: 'friend2', name: '여행 다녀온 친구', look: FRIEND2, dialogues: ['en-u41-d1'], required: true, pitch: 1.2 },
      { id: 'sofa', name: '휴가 같이 갈 친구', look: FRIEND3, dialogues: ['en-u43-d1'], required: true, pitch: 1.3 },
    ],
    toLeave: 'required',
    exit: { label: '출장 떠나기', icon: '✈️', travel: '며칠 뒤, 해외 출장 가는 비행기 안' },
  },
  {
    local: 'In the Air',
    ko: '비행기 안',
    pron: '인 디 에어',
    short: { local: 'Plane', ko: '비행기' },
    day: '유닛 47',
    build: buildAirplane,
    arrive: '긴 비행. 옆자리 승객과 이야기를 시작하고, 잘 마무리해 봐요. 내 자리는 통로 쪽 승객 옆 가운데 자리.',
    npcs: [{ id: 'seatmate', name: '옆자리 승객', look: { shirt: 0x334155, pants: 0x1f2937, skin: SKIN.light, hairStyle: 'short', hair: 0x9ca3af, glasses: true }, dialogues: ['en-u47-d1'], required: true, pitch: 0.95 }],
    toLeave: 'required',
    exit: { label: '섹션 4 마치기', icon: '🎓', travel: '' },
  },
];

export const english1 = travelEnglish(
  'eng1',
  '🧳',
  '섹션 1',
  '문장의 뼈대',
  'Mylingo 영어 섹션 1(유닛 1~11)의 회화를 <b>해외여행의 공항·호텔·거리·카페</b>에서 직접 말해요.<br />be동사, 일반동사, 질문, 장소·시간, 총복습(공항·호텔).',
  '섹션 1 완료 🎉',
  section1,
);

export const english2 = travelEnglish(
  'eng2',
  '🗽',
  '섹션 2',
  '시간과 태도',
  'Mylingo 영어 섹션 2(유닛 12~23)의 회화를 <b>서울 회사·카페·식당과 다시 간 해외여행</b>에서 직접 말해요.<br />과거, 미래, 경험, 조동사, 정중한 부탁, 총복습(식당·쇼핑·길 묻기).',
  '섹션 2 완료 🎉',
  section2,
);

export const english3 = travelEnglish(
  'eng3',
  '🗣️',
  '섹션 3',
  '문장 잇기',
  'Mylingo 영어 섹션 3(유닛 24~38)의 회화를 <b>회사·집·언어 교환 모임·생일 파티·여행지</b>에서 직접 말해요.<br />and·because·when·if, to·-ing, 관계사, 간접 질문, 총복습.',
  '섹션 3 완료 🎉',
  section3,
);

export const english4 = travelEnglish(
  'eng4',
  '💬',
  '섹션 4',
  '대화 이어 가기',
  'Mylingo 영어 섹션 4(유닛 39~47)의 회화를 <b>집·회사·거리·카페·비행기 안</b>에서 직접 말해요.<br />되묻기, 맞장구, 스몰토크, 의견, 구동사, 총복습(비행기 옆자리).',
  '섹션 4 완료 🎉',
  section4,
);
