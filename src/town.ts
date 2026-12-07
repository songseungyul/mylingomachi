// The first place: 駅前 (in front of the station). Positions are in tiles.
// Each NPC plays one of Mylingo's Japanese dialogues (content/ja).

export const TILE = 32;
export const WORLD_W = 44;
export const WORLD_H = 30;

export interface Building {
  key: string;
  ja: string;
  ko: string;
  x: number;
  y: number;
  w: number;
  h: number;
  wall: number;
  roof: number;
  /** Which side the entrance faces: toward the street. */
  door: 'top' | 'bottom';
}

export interface Npc {
  id: string;
  /** Who they are, shown above their head and in the conversation title. */
  name: string;
  x: number;
  y: number;
  /** Shirt colour. */
  color: number;
  dialogue: string;
}

export const buildings: Building[] = [
  { key: 'hotel', ja: 'ホテル', ko: '호텔', x: 2, y: 1, w: 9, h: 6, wall: 0xfef3c7, roof: 0x92400e, door: 'bottom' },
  { key: 'station', ja: '駅', ko: '역', x: 15, y: 1, w: 14, h: 6, wall: 0xe5e7eb, roof: 0x334155, door: 'bottom' },
  { key: 'cafe', ja: 'カフェ', ko: '카페', x: 33, y: 2, w: 9, h: 5, wall: 0xecfccb, roof: 0x166534, door: 'bottom' },
  { key: 'ramen', ja: 'ラーメン', ko: '라멘집', x: 3, y: 20, w: 10, h: 5, wall: 0xfee2e2, roof: 0xb91c1c, door: 'top' },
  { key: 'clothes', ja: '服', ko: '옷 가게', x: 31, y: 20, w: 11, h: 5, wall: 0xe0e7ff, roof: 0x4338ca, door: 'top' },
];

export const npcs: Npc[] = [
  { id: 'station-staff', name: '역 창구 직원', x: 22, y: 8, color: 0x1e3a8a, dialogue: 'ja-u21-d1' },
  { id: 'hotel-front', name: '호텔 직원', x: 6.5, y: 8, color: 0x7c2d12, dialogue: 'ja-u22-d1' },
  { id: 'cafe-staff', name: '카페 점원', x: 37.5, y: 8, color: 0x15803d, dialogue: 'ja-u04-d2' },
  { id: 'ramen-staff', name: '라멘집 점원', x: 6, y: 18.6, color: 0xdc2626, dialogue: 'ja-u04-d1' },
  { id: 'ramen-owner', name: '라멘집 사장님', x: 10, y: 18.6, color: 0x991b1b, dialogue: 'ja-u04-d3' },
  { id: 'clothes-staff', name: '옷 가게 점원', x: 34.5, y: 18.6, color: 0x4f46e5, dialogue: 'ja-u05-d1' },
  { id: 'clothes-cashier', name: '옷 가게 계산대', x: 39, y: 18.6, color: 0x6366f1, dialogue: 'ja-u05-d2' },
  { id: 'passerby', name: '지나가는 사람', x: 26, y: 17.4, color: 0x0f766e, dialogue: 'ja-u07-d1' },
];

/** Where the learner starts: the south pavement, facing the station. */
export const START = { x: 22, y: 18 };
