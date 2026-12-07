// 天神 쇼핑 거리: 옷 가게, 명란 기념품, 카페, 드러그스토어, 과일 가게, 포장마차(屋台).
import * as THREE from 'three';
import { bench, box, cyl, ground, group, glass, glow, hill, lampPost, lantern, mat, noren, pottedPlant, sign, tree, vendingMachine } from '../kit';
import { Builder, type Place } from '../place';

interface Shop {
  x: number;
  wall: number;
  trim: number;
  ja: string;
  en: string;
  signBg: string;
  inside: number;
  noren?: { color: number; text: string };
}

const SHOP_W = 6.2;
const FRONT = -6.4; // z of the shop fronts

function shopFront(b: Builder, s: Shop) {
  const d = 5;
  const z = FRONT - d / 2;
  b.block(box(SHOP_W, 6.2, d, s.wall, { x: s.x, z }), s.x, z, SHOP_W, d);
  // upper floor windows
  for (const dx of [-1.6, 0, 1.6]) b.add(box(1.1, 1.1, 0.06, glass(0xbfdbfe, 0.85), { x: s.x + dx, y: 4.4, z: FRONT + 0.02, shadow: false }));
  // shop window / open front with a lit inside
  b.add(box(SHOP_W - 1, 2.5, 0.06, glow(s.inside, 0.55), { x: s.x, y: 0.05, z: FRONT + 0.03, shadow: false }));
  b.add(box(SHOP_W - 0.8, 0.12, 0.2, s.trim, { x: s.x, y: 2.55, z: FRONT + 0.1 }));
  // awning
  const awning = box(SHOP_W - 0.4, 0.1, 1.3, s.trim, { x: s.x, y: 2.75, z: FRONT + 0.6 });
  awning.rotation.x = 0.18;
  b.add(awning);
  b.add(sign(SHOP_W - 1.2, 0.95, [
    { text: s.ja, size: 0.46 },
    { text: s.en, size: 0.22, weight: 600 },
  ], s.signBg, { x: s.x, y: 3.15, z: FRONT + 0.08 }));
  if (s.noren) b.add(noren(2.4, s.noren.color, s.noren.text, { x: s.x, y: 2.5, z: FRONT + 0.18 }));
}

function yatai(b: Builder, x: number, z: number) {
  const g = group({ x, z });
  g.add(box(4.2, 1.0, 1.2, 0x8b5a2b, { round: 0.04 }));
  g.add(box(4.4, 0.1, 1.5, 0x6b3f1d, { y: 1.0 }));
  for (const sx of [-2.05, 2.05]) g.add(cyl(0.06, 0.06, 2.6, 0x5b3a1e, { x: sx, z: -0.5 }, 8));
  const roof = box(4.8, 0.12, 2.4, 0xb91c1c, { y: 2.6, z: -0.1 });
  roof.rotation.x = 0.12;
  g.add(roof);
  g.add(noren(4.4, 0x7f1d1d, '博多ラーメン  屋台', { y: 2.55, z: 0.95 }));
  for (const sx of [-1.8, 1.8]) g.add(lantern({ x: sx, y: 2.1, z: 1.05 }, true));
  for (const sx of [-1.4, 0, 1.4]) {
    g.add(cyl(0.22, 0.22, 0.06, 0xdc2626, { x: sx, y: 0.6, z: 1.15 }, 12), cyl(0.04, 0.04, 0.6, 0x374151, { x: sx, z: 1.15 }, 6));
    g.add(cyl(0.16, 0.12, 0.12, 0xf8fafc, { x: sx, y: 1.05, z: 0.4 }, 12));
  }
  g.add(cyl(0.3, 0.3, 0.5, 0x9ca3af, { x: -1.2, y: 1.05, z: -0.3 }, 14));
  b.block(g, x, z, 4.4, 1.4);
}

function bicycle(x: number, z: number, color: number) {
  const g = group({ x, z, ry: 0.15 });
  for (const dz of [-0.5, 0.5]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 20), mat(0x1f2937));
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(0, 0.34, dz);
    wheel.castShadow = true;
    g.add(wheel);
  }
  g.add(box(0.05, 0.05, 1.0, color, { y: 0.55 }), box(0.05, 0.5, 0.05, color, { y: 0.35, z: -0.2 }), box(0.3, 0.06, 0.15, 0x111827, { y: 0.85, z: -0.2 }));
  g.add(box(0.5, 0.05, 0.05, 0x374151, { y: 0.9, z: 0.45 }), box(0.32, 0.22, 0.26, 0x9ca3af, { y: 0.75, z: 0.62 }));
  return g;
}

export function buildTenjin(): Place {
  const b = new Builder();

  b.add(ground(220, 220, '#b8b2a6', { y: -0.02 }));
  b.add(ground(44, 18, '#eadfcb', { z: -0.5 }, { size: 1, line: '#d9cbb2', jitter: 0.04 }));
  b.add(hill(40, 0x8fb57c, { x: -10, z: -110 }));

  // station entrance (天神駅) on the left
  const sx = -16.4;
  b.block(box(SHOP_W, 6.2, 5, 0xd6d3d1, { x: sx, z: FRONT - 2.5 }), sx, FRONT - 2.5, SHOP_W, 5);
  b.add(box(3.6, 2.6, 0.1, mat(0x0f172a), { x: sx, z: FRONT + 0.02, shadow: false }));
  b.add(sign(4.6, 1.1, [{ text: '天神駅', size: 0.5 }, { text: 'Tenjin Sta.  地下鉄 Subway', size: 0.22, weight: 600 }], '#1d4ed8', { x: sx, y: 3.0, z: FRONT + 0.08 }));
  for (let i = 0; i < 5; i++) b.add(box(3.4, 0.08, 0.3, 0x9ca3af, { x: sx, y: 1.8 - i * 0.4, z: FRONT + 0.1 - i * 0.02 }));
  b.add(sign(0.9, 0.9, [{ text: '🚇', size: 0.6 }], '#1d4ed8', { x: sx + 2.6, y: 1.6, z: FRONT + 0.6 }));

  const shops: Shop[] = [
    { x: -10.2, wall: 0xf1f5f9, trim: 0x4f46e5, ja: '洋服', en: 'Fashion', signBg: '#4f46e5', inside: 0xe0e7ff },
    { x: -4.0, wall: 0xfef3c7, trim: 0xb45309, ja: 'おみやげ  明太子', en: 'Souvenirs', signBg: '#b45309', inside: 0xfde68a, noren: { color: 0x92400e, text: '博多みやげ' } },
    { x: 2.2, wall: 0xecfccb, trim: 0x15803d, ja: 'カフェ', en: 'Café', signBg: '#15803d', inside: 0xfef9c3 },
    { x: 8.4, wall: 0xe0f2fe, trim: 0x0284c7, ja: 'ドラッグストア', en: 'Drugstore', signBg: '#0284c7', inside: 0xf0f9ff },
    { x: 14.6, wall: 0xffedd5, trim: 0xea580c, ja: '果物', en: 'Fruit', signBg: '#ea580c', inside: 0xfff7ed },
  ];
  for (const s of shops) shopFront(b, s);

  // displays in front of the shops
  const rack = group({ x: -11.8, z: -5.2 }, box(1.6, 0.05, 0.05, 0x9ca3af, { y: 1.5 }), cyl(0.03, 0.03, 1.5, 0x9ca3af, { x: -0.8 }, 6), cyl(0.03, 0.03, 1.5, 0x9ca3af, { x: 0.8 }, 6));
  for (const [i, c] of [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xf8fafc].entries()) rack.add(box(0.26, 0.6, 0.4, c, { x: -0.6 + i * 0.3, y: 0.85, round: 0.04 }));
  b.block(rack, -11.8, -5.2, 1.8, 0.6);
  b.block(box(1.6, 0.95, 0.7, 0xffffff, { x: -8.4, z: -5.3, round: 0.06 }), -8.4, -5.3, 1.6, 0.7); // cashier
  b.add(box(0.4, 0.3, 0.3, 0x1f2937, { x: -8.6, y: 0.95, z: -5.3 }));
  b.block(box(2.4, 0.9, 0.9, 0x92400e, { x: -2.4, z: -5.3, round: 0.06 }), -2.4, -5.3, 2.4, 0.9);
  for (let i = 0; i < 5; i++) b.add(box(0.36, 0.16, 0.28, [0xdc2626, 0xf97316, 0xfacc15][i % 3], { x: -3.2 + i * 0.4, y: 0.9, z: -5.3, round: 0.04 }));
  for (const dx of [-1.2, 1.2]) {
    b.add(cyl(0.45, 0.45, 0.05, 0xf8fafc, { x: 2.2 + dx, y: 0.75, z: -4.7 }, 16), cyl(0.05, 0.05, 0.75, 0x374151, { x: 2.2 + dx, z: -4.7 }, 6));
    b.solid(2.2 + dx, -4.7, 0.9, 0.9);
  }
  b.add(group({ x: 4.0, z: -5.6 }, sign(0.8, 1.0, [{ text: 'COFFEE', size: 0.24, color: '#14532d' }, { text: '¥400', size: 0.3, color: '#14532d' }], '#f0fdf4')));
  b.block(box(2.8, 0.7, 1.0, 0x9a6b3e, { x: 16.2, z: -5.2, round: 0.04 }), 16.2, -5.2, 2.8, 1.0);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 2; j++) b.add(box(0.4, 0.16, 0.4, 0x7c5a3a, { x: 15.2 + i * 0.4, y: 0.7, z: -5.45 + j * 0.5 }), group({ x: 15.2 + i * 0.4, y: 0.95, z: -5.45 + j * 0.5 }, new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat([0xdc2626, 0xf97316, 0xfacc15][(i + j) % 3]))));

  // street: trees in planters, benches, lamps, bicycles, the photo-spot letters, the yatai
  for (const x of [-12, -2, 11]) {
    b.block(box(1.6, 0.5, 1.6, 0x9ca3af, { x, z: 0.4, round: 0.05 }), x, 0.4, 1.6, 1.6);
    b.add(tree({ x, y: 0.5, z: 0.4 }, 0.95));
  }
  b.block(bench({ x: -7, z: 0.6 }, 0x92400e, 2.2), -7, 0.6, 2.2, 0.6);
  b.block(bench({ x: 6.5, z: 0.6 }, 0x92400e, 2.2), 6.5, 0.6, 2.2, 0.6);
  for (const x of [-15, -4.5, 5, 18]) b.add(lampPost({ x, z: -3.4 }));
  for (const [i, x] of [-13.5, -13, -12.5].entries()) b.add(bicycle(x, 5.6, [0x2563eb, 0xf8fafc, 0xdc2626][i]));
  const letters = 'TENJIN';
  for (let i = 0; i < letters.length; i++) {
    const s = sign(0.9, 1.1, [{ text: letters[i], size: 0.85 }], ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'][i], { x: -6.9 + i * 1.0, y: 0, z: 6.3 });
    b.add(s);
  }
  b.solid(-4.4, 6.3, 6.2, 0.5);
  yatai(b, 8.2, 5.8);
  b.block(vendingMachine({ x: 19.2, z: -5.6, ry: -Math.PI / 2 }), 19.2, -5.6, 0.8, 1.1);
  for (const [x, z] of [
    [-19.2, 5.6],
    [19.2, 6.2],
  ] as const) b.block(pottedPlant({ x, z }), x, z, 0.7, 0.7);

  // lanterns under the awnings
  for (const s of shops) for (const dx of [-2.4, 2.4]) b.add(lantern({ x: s.x + dx, y: 2.25, z: FRONT + 1.15 }, false, s.x === -4.0 ? 0xdc2626 : 0xf97316));

  // tall buildings closing both ends of the street
  for (const [x, color] of [
    [-22.6, 0xfbcfe8],
    [22.6, 0xc7d2fe],
  ] as const) {
    b.block(box(6, 3.2, 18, color, { x, z: -1 }), x, -1, 6, 18);
    b.add(box(6.2, 0.25, 18.2, 0x94a3b8, { x, y: 3.2, z: -1 }));
    for (let k = 0; k < 3; k++) b.add(box(0.06, 1.4, 4, glass(0x93c5fd, 0.85), { x: x - Math.sign(x) * 3.02, y: 1.4, z: -6 + k * 5.5, shadow: false }));
  }

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -19.4, z1: -6.0, x2: 19.4, z2: 7.4 },
    start: { x: 15, z: 2.4, facing: -Math.PI / 2 },
    spots: {
      clothes: { x: -10.2, z: -5.2, facing: 0 },
      souvenir: { x: -4.2, z: -5.85, facing: 0 },
      cafe: { x: 3.4, z: -5.4, facing: 0 },
      drugstore: { x: 8.4, z: -5.4, facing: 0.2 },
      fruit: { x: 13.8, z: -5.0, facing: 0.3 },
      yatai: { x: 10.9, z: 4.8, facing: -2.3 },
      lost: { x: 15.6, z: 1.6, facing: -1.2 },
    },
    exit: { x: sx, z: -5.4, r: 1.5 },
    env: {
      sky: 0xd9efff,
      fog: { color: 0xd9efff, near: 45, far: 110 },
      hemi: { sky: 0xe0f2fe, ground: 0xeadfcb, intensity: 1.4 },
      sun: { color: 0xfff1db, intensity: 2.5, dir: [-7, 14, 9] },
    },
    walkers: [
      { look: { shirt: 0xf472b6, pants: 0x1e293b, hairStyle: 'long', hair: 0x3b2417 }, path: [[-18, 2.6], [18, 2.6]], speed: 1.2 },
      { look: { shirt: 0x334155, pants: 0x111827, tie: 0xdc2626 }, path: [[17, -2.4], [-17, -2.4]], speed: 1.6 },
      { look: { shirt: 0xfacc15, pants: 0x1d4ed8, hairStyle: 'bob', scale: 0.72 }, path: [[-9, 3.6], [3, 3.6]], speed: 1.4 },
      { look: { shirt: 0x10b981, pants: 0x57534e, hairStyle: 'bun', hair: 0x9ca3af }, path: [[0, -2.0], [12, -2.0]], speed: 0.8 },
    ],
  };
}
