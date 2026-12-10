// 동네 상점가(商店街): 입구 아치 간판, 기념품 가게·옷 가게·서점·약국·반찬 가게가
// 늘어선 길. 가게 앞에 매대와 옷걸이, 길 위에는 깃발 장식.
import * as THREE from 'three';
import { bench, box, cyl, ground, group, glass, glow, hill, house, lampPost, lantern, mat, noren, pottedPlant, sign, tree, vendingMachine } from '../../kit';
import { Builder, type Place } from '../../place';

interface Shop {
  x: number;
  w: number;
  wall: number;
  trim: number;
  ja: string;
  sub: string;
  signBg: string;
  inside: number;
  noren?: { color: number; text: string };
}

const FRONT = -5.6;

function shop(b: Builder, s: Shop) {
  const d = 5;
  const z = FRONT - d / 2;
  b.block(box(s.w, 5.6, d, s.wall, { x: s.x, z }), s.x, z, s.w, d);
  b.add(box(s.w + 0.2, 0.3, d + 0.2, 0x6b7280, { x: s.x, y: 5.6, z }));
  for (const dx of [-s.w / 4, s.w / 4]) b.add(box(1.2, 1.0, 0.06, glass(0xbfdbfe, 0.85), { x: s.x + dx, y: 3.9, z: FRONT + 0.02, shadow: false }));
  b.add(box(s.w - 0.8, 2.5, 0.06, glow(s.inside, 0.55), { x: s.x, y: 0.05, z: FRONT + 0.03, shadow: false }));
  const awning = box(s.w - 0.3, 0.1, 1.2, s.trim, { x: s.x, y: 2.75, z: FRONT + 0.55 });
  awning.rotation.x = 0.2;
  b.add(awning);
  b.add(sign(s.w - 1.0, 0.85, [{ text: s.ja, size: 0.5 }, { text: s.sub, size: 0.2, weight: 600 }], s.signBg, { x: s.x, y: 3.05, z: FRONT + 0.08 }));
  if (s.noren) b.add(noren(2.2, s.noren.color, s.noren.text, { x: s.x, y: 2.5, z: FRONT + 0.16 }));
}

export function buildStreet(): Place {
  const b = new Builder();
  b.add(ground(220, 220, '#a8a29e', { y: -0.02 }));
  b.add(ground(42, 15, '#e7dccb', { z: 0 }, { size: 0.8, line: '#d6c7ae', jitter: 0.05 }));
  b.add(hill(40, 0x93b98a, { x: 10, z: -110 }));

  const shops: Shop[] = [
    { x: -14.4, w: 6, wall: 0xfef3c7, trim: 0xb45309, ja: 'おみやげ', sub: '和菓子・手ぬぐい', signBg: '#b45309', inside: 0xfde68a, noren: { color: 0x92400e, text: 'みやげ' } },
    { x: -8.0, w: 6.4, wall: 0xf1f5f9, trim: 0x4f46e5, ja: '洋服', sub: 'FASHION', signBg: '#4f46e5', inside: 0xe0e7ff },
    { x: -1.8, w: 5.6, wall: 0xe7e5e4, trim: 0x166534, ja: '本屋', sub: 'BOOKS', signBg: '#166534', inside: 0xfef9c3 },
    { x: 4.2, w: 6, wall: 0xe0f2fe, trim: 0x0284c7, ja: '薬局', sub: 'くすり', signBg: '#0284c7', inside: 0xf0f9ff },
    { x: 10.4, w: 6, wall: 0xffedd5, trim: 0xc2410c, ja: 'お惣菜', sub: 'コロッケ・お弁当', signBg: '#c2410c', inside: 0xfff7ed, noren: { color: 0x9a3412, text: '惣菜' } },
    { x: 16.4, w: 5.6, wall: 0xfce7f3, trim: 0xbe185d, ja: '花屋', sub: 'FLOWERS', signBg: '#be185d', inside: 0xfdf2f8 },
  ];
  for (const s of shops) shop(b, s);

  // souvenir counter with boxes of sweets, a cashier at the clothes shop, racks
  b.block(box(2.6, 0.95, 0.8, 0x92400e, { x: -14.4, z: -4.6, round: 0.05 }), -14.4, -4.6, 2.6, 0.8);
  for (let i = 0; i < 6; i++) b.add(box(0.36, 0.14, 0.28, [0xdc2626, 0xf8fafc, 0x16a34a][i % 3], { x: -15.4 + i * 0.4, y: 0.95, z: -4.6, round: 0.03 }));
  b.add(sign(1.0, 0.5, [{ text: '¥300〜', size: 0.5, color: '#7c2d12' }], '#fef3c7', { x: -12.6, y: 0.9, z: -4.3 }));
  for (const rx of [-10, -6.2]) {
    const rack = group({ x: rx, z: -4.5 }, box(1.6, 0.05, 0.05, 0x9ca3af, { y: 1.5 }), cyl(0.03, 0.03, 1.5, 0x9ca3af, { x: -0.8 }, 6), cyl(0.03, 0.03, 1.5, 0x9ca3af, { x: 0.8 }, 6));
    for (const [i, c] of [0xf8fafc, 0x3b82f6, 0x111827, 0xf43f5e, 0x84cc16].entries()) rack.add(box(0.26, 0.62, 0.42, c, { x: -0.6 + i * 0.3, y: 0.84, round: 0.04 }));
    b.block(rack, rx, -4.5, 1.8, 0.6);
  }
  b.add(sign(1.1, 0.5, [{ text: 'SALE', size: 0.55, color: '#ffffff' }], '#dc2626', { x: -8.1, y: 1.8, z: -4.4 }));
  // books in boxes, drugstore baskets, deli case, flower buckets
  for (let i = 0; i < 3; i++) b.block(box(0.9, 0.7, 0.6, 0x8b5a2b, { x: -2.9 + i * 1.1, z: -4.6 }), -2.9 + i * 1.1, -4.6, 0.9, 0.6);
  for (let i = 0; i < 12; i++) b.add(box(0.14, 0.22, 0.5, [0x1d4ed8, 0xdc2626, 0xfacc15, 0x0f766e][i % 4], { x: -3.25 + i * 0.27, y: 0.7, z: -4.6, shadow: false }));
  b.block(box(2.4, 0.8, 0.7, 0xf8fafc, { x: 3.4, z: -4.6, round: 0.05 }), 3.4, -4.6, 2.4, 0.7);
  for (let i = 0; i < 4; i++) b.add(box(0.5, 0.2, 0.5, [0xf472b6, 0x60a5fa, 0xfacc15, 0x34d399][i], { x: 2.6 + i * 0.55, y: 0.8, z: -4.6, round: 0.04 }));
  b.block(box(2.8, 1.0, 0.8, 0xe7e5e4, { x: 10.4, z: -4.6, round: 0.05 }), 10.4, -4.6, 2.8, 0.8);
  b.add(box(2.6, 0.3, 0.6, glass(0xf8fafc, 0.4), { x: 10.4, y: 1.0, z: -4.6 }));
  for (let i = 0; i < 6; i++) b.add(box(0.26, 0.1, 0.18, 0xc2833a, { x: 9.5 + i * 0.36, y: 1.04, z: -4.6, round: 0.04 }));
  for (let i = 0; i < 5; i++) {
    const fx = 15.0 + i * 0.6;
    b.add(cyl(0.2, 0.17, 0.4, 0x94a3b8, { x: fx, z: -4.5 }, 10), group({ x: fx, y: 0.55, z: -4.5 }, new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), mat([0xf43f5e, 0xfacc15, 0xf8fafc, 0xa855f7, 0xfb923c][i], { flat: true }))));
  }
  b.solid(16.2, -4.5, 3.2, 0.5);

  // the entrance arch at the left end
  for (const z of [-3.6, 5.2]) b.block(cyl(0.22, 0.26, 5.6, 0x9ca3af, { x: -19.6, z }, 10), -19.6, z, 0.5, 0.5);
  b.add(sign(9.6, 1.2, [{ text: 'みどり商店街', size: 0.62, color: '#ffffff' }, { text: 'MIDORI SHOPPING STREET', size: 0.18, color: '#d1fae5', weight: 600 }], '#15803d', { x: -19.6, y: 4.6, z: 0.8, ry: Math.PI / 2 }));

  // street things: flag decorations on lamp posts, benches, planters, vending machines, bikes
  for (const x of [-16, -6, 4, 14]) {
    b.add(lampPost({ x, z: -3.2 }));
    b.add(sign(0.5, 1.2, [{ text: '夏', size: 0.4, color: '#ffffff' }, { text: '祭', size: 0.4, color: '#ffffff' }], '#dc2626', { x: x + 0.3, y: 1.9, z: -3.1 }));
  }
  for (const x of [-11, 1, 13]) {
    b.block(box(1.4, 0.5, 1.4, 0x9ca3af, { x, z: 3.6, round: 0.05 }), x, 3.6, 1.4, 1.4);
    b.add(tree({ x, y: 0.5, z: 3.6 }, 0.85));
  }
  b.block(bench({ x: -5, z: 4.2, ry: Math.PI }, 0x92400e, 2.2), -5, 4.2, 2.2, 0.6);
  b.block(bench({ x: 7, z: 4.2, ry: Math.PI }, 0x92400e, 2.2), 7, 4.2, 2.2, 0.6);
  b.block(vendingMachine({ x: 19.4, z: -4.4, ry: -Math.PI / 2 }), 19.4, -4.4, 0.8, 1.1);
  b.block(vendingMachine({ x: 19.4, z: -3.2, ry: -Math.PI / 2 }, 0x2563eb), 19.4, -3.2, 0.8, 1.1);
  for (const [x, z] of [
    [-18.6, 6.2],
    [18.8, 6.2],
  ] as const)
    b.block(pottedPlant({ x, z }), x, z, 0.7, 0.7);
  for (const s of shops) if (s.noren) for (const dx of [-2.2, 2.2]) b.add(lantern({ x: s.x + dx, y: 2.2, z: FRONT + 1.0 }, false, 0xdc2626));
  // low walls across the street (camera side)
  for (let i = 0; i < 5; i++) b.add(box(7, 0.4, 0.6, 0x78716c, { x: -16 + i * 8, z: 7.6 }));
  // outside the arch: a crossing road and houses on both ends of the street
  b.add(ground(10, 40, '#6b7280', { x: -26, z: 0 }));
  for (let i = 0; i < 6; i++) b.add(box(1.4, 0.01, 0.5, 0xf8fafc, { x: -26, z: -3 + i * 1.1, shadow: false }));
  for (const [x, z, wall, roof] of [
    [-35, -6, 0xf5f5f4, 0x334155],
    [-35, 4, 0xe7e0d3, 0x7c2d12],
    [27, -7, 0xfef3c7, 0x334155],
  ] as const)
    b.add(house(7, 6, wall, roof, { x, z }));
  b.block(box(6, 6.4, 6, 0xe2e8f0, { x: 22.6, z: -7.6 }), 22.6, -7.6, 6, 6);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -19.2, z1: -5.2, x2: 19.0, z2: 7.0 },
    start: { x: -16.2, z: 1.2, facing: Math.PI / 2 },
    spots: {
      bump: { x: -12.2, z: 1.0, facing: -Math.PI / 2 },
      souvenir: { x: -14.4, z: -5.15, facing: 0 },
      clothes: { x: -8.1, z: -3.7, facing: 0.2 },
      neighbor: { x: 2.4, z: 1.6, facing: -0.6 },
      deli: { x: 10.4, z: -5.2, facing: 0 },
      flower: { x: 16.4, z: -3.6, facing: 0 },
    },
    exit: { x: 17.6, z: 2.0, r: 1.3 },
    env: {
      sky: 0xd8ecfa,
      fog: { color: 0xd8ecfa, near: 45, far: 110 },
      hemi: { sky: 0xe0f2fe, ground: 0xe7dccb, intensity: 1.45 },
      sun: { color: 0xfff3dc, intensity: 2.4, dir: [-6, 14, 9] },
    },
    walkers: [
      { look: { shirt: 0xf97316, pants: 0x1e293b, hairStyle: 'bun', hair: 0x9ca3af }, path: [[-16, 2.4], [16, 2.4]], speed: 0.8 },
      { look: { shirt: 0x334155, pants: 0x111827, tie: 0x1d4ed8 }, path: [[16, -1.8], [-16, -1.8]], speed: 1.5 },
      { look: { shirt: 0xfde047, pants: 0x1d4ed8, hairStyle: 'short', scale: 0.7, backpack: 0xdc2626 }, path: [[-4, 5.6], [10, 5.6]], speed: 1.3 },
      { look: { shirt: 0xf8fafc, pants: 0x1f2937, apron: 0x9a3412, hat: { color: 0xffffff, kind: 'bandana' } }, path: [[12.2, -4.0]], facing: 0 },
    ],
  };
}
