// 동네 카페(喫茶店) 안: 주문 카운터와 메뉴판, 케이크 진열장, 창가 자리, 둥근 테이블.
import { box, cyl, glass, group, mat, sign } from '../../kit';
import { Builder, type Place } from '../../place';
import { backWindow, bigPlant, chairAt, counterAt, room, roomLight, shelf, standSign, tableSet } from './common';

export function buildCafe(): Place {
  const b = new Builder();
  const wood = 0xb07a45;
  const bounds = room(b, { w: 20, d: 12, floor: '#c9a27a', floorLine: '#b88f66', wall: 0xf5efe6, trim: 0x6b4a2f, door: { x: -7.6, w: 3 }, tile: 0.4 });

  // counter on the right with the menu board, coffee machine and a cake case
  counterAt(b, 5.6, -3.4, 7, 0x6b4a2f, 0xe7d3b1);
  b.add(box(1.1, 0.7, 0.6, 0x9ca3af, { x: 3.4, y: 1.06, z: -3.6, round: 0.05 }), box(0.3, 0.1, 0.3, 0x111827, { x: 3.4, y: 1.06, z: -3.3 }));
  b.add(box(2.4, 0.5, 0.6, glass(0xf8fafc, 0.4), { x: 6.4, y: 1.06, z: -3.4 }));
  for (let i = 0; i < 5; i++) b.add(cyl(0.16, 0.16, 0.18, [0xfef3c7, 0x7c2d12, 0xfda4af, 0xf8fafc, 0x16a34a][i], { x: 5.5 + i * 0.45, y: 1.1, z: -3.4 }, 12));
  b.add(box(0.5, 0.3, 0.4, 0x111827, { x: 8.4, y: 1.06, z: -3.3 }));
  b.add(
    sign(5.6, 1.8, [
      { text: 'MENU', size: 0.16, color: '#fef3c7' },
      { text: 'コーヒー 400円  紅茶 400円', size: 0.15, color: '#ffffff' },
      { text: 'カフェラテ 480円  ケーキ 450円', size: 0.15, color: '#ffffff' },
      { text: 'サンドイッチ 550円', size: 0.15, color: '#ffffff' },
    ], '#1f2937', { x: 5.6, y: 1.6, z: -5.8 }, '#6b4a2f'),
  );
  shelf(b, 1.4, -5.6, 2.2, 1.4, 0x6b4a2f, [0xf8fafc, 0x7c2d12, 0xfef3c7, 0x1e3a8a]);

  // window seats on the left back wall, round tables in the middle
  backWindow(b, -5, -6, 8, 1.8, 0xcfe9d8);
  for (const x of [-7.4, -2.6]) {
    b.block(box(1.6, 0.74, 0.8, wood, { x, z: -4.8, round: 0.04 }), x, -4.8, 1.6, 0.8);
    b.add(tableSet(x, 0.74, -4.8), chairAt(x - 0.5, -3.95, Math.PI), chairAt(x + 0.5, -3.95, Math.PI));
  }
  for (const [x, z] of [
    [-6.2, -0.6],
    [-2.0, 0.4],
    [2.6, 1.4],
  ] as const) {
    b.block(group({ x, z }, cyl(0.6, 0.6, 0.06, wood, { y: 0.72 }, 20), cyl(0.06, 0.06, 0.72, 0x374151, {}, 8), cyl(0.3, 0.3, 0.04, 0x374151, {}, 12)), x, z, 1.2, 1.2);
    b.add(chairAt(x - 0.95, z, Math.PI / 2), chairAt(x + 0.95, z, -Math.PI / 2), tableSet(x, 0.75, z, 0xfef3c7));
  }
  // a sofa corner by the door
  b.block(group({ x: 7.6, z: 3.4 }, box(3.6, 0.42, 0.9, 0x166534, { round: 0.1 }), box(3.6, 0.6, 0.25, 0x166534, { y: 0.3, z: 0.4, round: 0.1 })), 7.6, 3.6, 3.6, 0.9);
  b.block(box(1.4, 0.5, 0.8, wood, { x: 7.6, z: 2.3, round: 0.04 }), 7.6, 2.3, 1.4, 0.8);
  b.add(bigPlant(-9.2, 4.6), bigPlant(9.2, -5.2));
  b.add(standSign(-5.4, 5.3, [{ text: '本日の', size: 0.14, color: '#fef3c7' }, { text: 'ケーキ', size: 0.24, color: '#ffffff' }, { text: '450円', size: 0.2, color: '#fde047' }], '#1f2937', 0.2));
  b.add(sign(4, 0.8, [{ text: '珈琲 こもれび', size: 0.5, color: '#fef3c7' }], '#6b4a2f', { x: -2, y: 2.4, z: -5.82 }));
  for (const x of [-5, 0, 5]) b.add(group({ x, y: 3.0, z: -1 }, cyl(0.25, 0.1, 0.25, mat(0xfde68a, { emissive: 0xfde68a, emissiveIntensity: 0.6 }), {}, 12), cyl(0.01, 0.01, 0.5, 0x111827, { y: 0.25 }, 4)));
  roomLight(b, 0, -1, 0xffe2b8, 14);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds,
    start: { x: -7.6, z: 5.0, facing: Math.PI },
    cameraAhead: 2,
    spots: {
      staff: { x: 5.6, z: -4.3, facing: 0 },
      stranger: { x: -2.6, z: -3.5, facing: 0.3 },
      friend: { x: -2.0, z: 1.45, facing: 0 },
      friend2: { x: 3.55, z: 1.4, facing: -1.2 },
      sofa: { x: 6.4, z: 1.7, facing: 0 },
      phone: { x: -4.6, z: 2.6, facing: 0.3 },
    },
    exit: { x: -7.6, z: 5.3, r: 0.9 },
    env: {
      sky: 0x2a2420,
      fog: { color: 0x2a2420, near: 40, far: 90 },
      hemi: { sky: 0xfff3df, ground: 0x8a6a4a, intensity: 1.55 },
      sun: { color: 0xfff1d6, intensity: 1.6, dir: [-4, 14, 6] },
      exposure: 1.1,
    },
    walkers: [
      { look: { shirt: 0xf8fafc, pants: 0x1f2937, apron: 0x166534, hairStyle: 'bun', hair: 0x3b2417 }, portrait: 5, path: [[2.4, -4.55], [4.4, -4.55]], speed: 0.7 },
      { look: { shirt: 0xa855f7, pants: 0x334155, hairStyle: 'long', hair: 0x1c1917 }, seat: .48, path: [[-7.9, -3.95]], facing: Math.PI },
      { look: { shirt: 0x0ea5e9, pants: 0x1e293b, hairStyle: 'short', glasses: true }, seat: .48, path: [[-7.15, -0.6]], facing: Math.PI / 2 },
    ],
  };
}
