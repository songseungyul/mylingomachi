// 동네 정식집(定食屋) 안: 입구 계산대, 벽 가득한 메뉴 쪽지, 주방 카운터, 4인 테이블.
import { box, cyl, glow, group, lantern, noren, pottedPlant, sign } from '../../kit';
import { Builder, type Place } from '../../place';
import { menuTag } from '../sushi';
import { counterAt, diningTable, room, roomLight } from './common';

/** The wall menu: Japanese by default; another trip can give its own (wide: one board of lines, for English). */
export interface ShokudoMenu {
  items: [name: string, price: string][];
  wide?: boolean;
}

const JA_MENU: ShokudoMenu = {
  items: [
    ['からあげ定食', '850円'],
    ['焼き魚定食', '900円'],
    ['とんかつ定食', '950円'],
    ['カレーライス', '700円'],
    ['ラーメン', '750円'],
    ['うどん', '600円'],
    ['ビール', '500円'],
    ['お茶', '無料'],
  ],
};

export function buildShokudo(menu: ShokudoMenu = JA_MENU): Place {
  const b = new Builder();
  const bounds = room(b, { w: 20, d: 12, floor: '#a8a29e', floorLine: '#8f8a84', wall: 0xf3ead8, trim: 0x5b3a21, door: { x: -7.8, w: 3 }, tile: 0.5 });

  // kitchen counter along the back with a noren to the kitchen
  b.block(box(10, 1.05, 0.8, 0xb07a45, { x: 3, z: -4.2, round: 0.04 }), 3, -4.2, 10, 0.8);
  b.add(box(10.2, 0.06, 0.9, 0x8a5a35, { x: 3, y: 1.05, z: -4.2 }));
  for (let i = 0; i < 5; i++) b.add(cyl(0.2, 0.17, 0.12, i % 2 ? 0x1e3a8a : 0xf8fafc, { x: -0.8 + i * 1.8, y: 1.1, z: -4.2 }, 12));
  b.add(noren(3, 0x1e3a8a, '厨房', { x: 6.4, y: 2.6, z: -5.6 }));
  b.add(box(3.2, 2.4, 0.06, glow(0xfde7c0, 0.35), { x: 6.4, z: -5.82, shadow: false }));
  // menu strips across the back wall (or one wide board)
  if (menu.wide)
    b.add(sign(4.6, 1.5, menu.items.map(([n, p]) => ({ text: `${n}   ${p}`, size: 0.08, color: '#111111', weight: 700 })), '#fbfaf5', { x: -4.4, y: 0.7, z: -5.82 }));
  else menu.items.forEach(([n, p], i) => b.add(menuTag(n, p, { x: -6.6 + i * 0.62, y: 1.9, z: -5.82 }, '#fbfaf5', '#111111')));
  b.add(sign(3.2, 0.7, [{ text: 'まんぷく食堂', size: 0.55, color: '#ffffff' }], '#b91c1c', { x: -4.4, y: 2.95, z: -5.82 }));
  b.add(sign(1.6, 0.9, [{ text: '本日の', size: 0.2, color: '#111827' }, { text: '日替わり', size: 0.3, color: '#b91c1c' }, { text: '800円', size: 0.26, color: '#111827' }], '#fef9c3', { x: 0.6, y: 1.8, z: -5.82 }));
  // register by the door
  counterAt(b, -6.4, 3.6, 1.8, 0x5b3a21, 0x8a5a35);
  b.add(box(0.5, 0.36, 0.3, 0x111827, { x: -6.6, y: 1.0, z: 3.6 }), sign(1.4, 0.45, [{ text: 'お会計', size: 0.6, color: '#7c2d12' }], '#fef3c7', { x: -6.4, y: 2.4, z: 3.3 }));
  // tables
  for (const [x, z] of [
    [-4.2, -0.8],
    [0.6, -0.8],
    [5.4, -0.8],
    [0.6, 2.8],
    [5.4, 2.8],
  ] as const) {
    diningTable(b, x, z, 2.0, 1.0, 0xc8a06a, 0x7c522b, 2);
    b.add(cyl(0.05, 0.05, 0.2, 0x7c2d12, { x: x + 0.7, y: 0.74, z }, 8), box(0.22, 0.12, 0.12, 0x111827, { x: x + 0.4, y: 0.74, z }));
  }
  b.add(group({ x: -1.8, y: 0.74, z: -0.8 }, cyl(0.2, 0.15, 0.08, 0xf8fafc, {}, 14)));
  b.block(pottedPlant({ x: -9.2, z: 4.8 }), -9.2, 4.8, 0.7, 0.7);
  b.add(box(0.8, 0.5, 0.5, 0x111827, { x: 9.2, y: 1.9, z: -4.6 }), box(0.7, 0.4, 0.04, glow(0x60a5fa, 0.5), { x: 9.2, y: 1.95, z: -4.33, shadow: false })); // TV in the corner
  for (const x of [-4, 1, 6]) b.add(lantern({ x, y: 2.9, z: -2 }, true, 0xfef3c7));
  roomLight(b, 0, 0, 0xfff1d6, 14);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds,
    start: { x: -7.8, z: 5.0, facing: Math.PI },
    cameraAhead: 2,
    spots: {
      staff: { x: -2.6, z: 1.6, facing: 0.4 },
      cashier: { x: -6.4, z: 2.75, facing: 0 },
      friend: { x: 0.6, z: 3.95, facing: Math.PI },
      cook: { x: 3, z: -5.0, facing: 0 },
      friend2: { x: -3.7, z: 0.35, facing: Math.PI },
      phone: { x: 8.4, z: 1.0, facing: 0 },
    },
    exit: { x: -7.8, z: 5.3, r: 0.9 },
    env: {
      sky: 0x24201c,
      fog: { color: 0x24201c, near: 40, far: 90 },
      hemi: { sky: 0xfff3df, ground: 0x8a6a4a, intensity: 1.5 },
      sun: { color: 0xfff1d6, intensity: 1.6, dir: [-4, 14, 6] },
      exposure: 1.1,
    },
    walkers: [
      { look: { shirt: 0xf8fafc, pants: 0x1f2937, apron: 0x1e3a8a, hat: { color: 0xffffff, kind: 'bandana' } }, path: [[-1, -5.0], [8, -5.0]], speed: 0.7 },
      { look: { shirt: 0x334155, pants: 0x1f2937, tie: 0x7f1d1d }, path: [[-4.7, -1.65]], facing: 0 },
      { look: { shirt: 0xf472b6, pants: 0x334155, hairStyle: 'bob' }, path: [[5.9, 1.95]], facing: Math.PI },
      { look: { shirt: 0x65a30d, pants: 0x57534e, hairStyle: 'short', hair: 0x9ca3af }, path: [[4.9, 1.95]], facing: Math.PI },
    ],
  };
}
