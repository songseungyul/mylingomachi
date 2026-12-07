// 福岡空港 국제선 도착 로비: 입국 심사 → 짐 찾기·세관 → 안내 데스크 → 출구(렌터카 셔틀).
import * as THREE from 'three';
import { airplane, bench, box, bus, cyl, ground, group, glass, glow, hill, pottedPlant, sign, suitcase, vendingMachine } from '../kit';
import { Builder, type Place } from '../place';

const WALL = 0xf5f5f4;
const STEEL = 0x64748b;

function hangingSign(b: Builder, x: number, z: number, w: number, ja: string, en: string, bg: string, y = 3.3) {
  const s = sign(w, 0.8, [
    { text: ja, size: 0.42 },
    { text: en, size: 0.24, weight: 600 },
  ], bg, { x, y, z });
  b.add(s, box(0.04, 1.4, 0.04, STEEL, { x: x - w / 2 + 0.3, y: y + 0.8, z }), box(0.04, 1.4, 0.04, STEEL, { x: x + w / 2 - 0.3, y: y + 0.8, z }));
}

function stanchions(b: Builder, x1: number, x2: number, z: number) {
  const n = Math.round(Math.abs(x2 - x1) / 1.6);
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x2 - x1) * i) / n;
    b.add(cyl(0.05, 0.05, 0.95, 0x9ca3af, { x, z }, 8), cyl(0.18, 0.2, 0.05, 0x6b7280, { x, z }, 12));
    if (i < n) b.add(box(Math.abs(x2 - x1) / n, 0.08, 0.03, 0x2563eb, { x: x + (x2 - x1) / n / 2, y: 0.82, z, shadow: false }));
  }
}

export function buildAirport(): Place {
  const b = new Builder();

  // outside: apron, planes, hills
  b.add(ground(220, 220, '#a3acb5', { y: -0.02 }));
  b.add(ground(40, 23, '#eeece8', { z: -1.5 }, { size: 1.5, line: '#dad6cf', jitter: 0.03 }));
  b.add(airplane({ x: -6, z: -24 }), airplane({ x: 22, z: -40, ry: 0.4 }));
  b.add(cyl(1.2, 1.6, 10, 0xe5e7eb, { x: 30, z: -34 }, 12), cyl(2.4, 2.0, 1.6, glass(0x1e293b, 0.9), { x: 30, y: 10, z: -34 }, 12));
  b.add(hill(26, 0x7fae6b, { x: -50, z: -80 }), hill(34, 0x86b673, { x: 10, z: -95 }), hill(22, 0x79a866, { x: 55, z: -75 }));

  // back: the big window onto the apron
  b.block(box(36, 5, 0.15, glass(0xbfdbfe, 0.35), { z: -12, shadow: false }), 0, -12.2, 36, 0.6);
  for (let x = -18; x <= 18; x += 3) b.add(box(0.18, 5, 0.3, STEEL, { x, z: -12 }));
  b.add(box(36.4, 0.3, 0.5, STEEL, { y: 5, z: -12 }), box(36.4, 0.2, 0.4, STEEL, { y: 0, z: -12 }));
  b.add(sign(9, 1.1, [{ text: 'ようこそ 福岡へ', size: 0.5 }, { text: 'Welcome to Fukuoka', size: 0.26, weight: 600 }], '#0f766e', { x: 2, y: 5.2, z: -11.8 }));

  // left: arrival gate and the flight board
  b.block(box(0.4, 5, 23, WALL, { x: -18, z: -1.5 }), -18.2, -1.5, 0.8, 23);
  b.add(sign(4.2, 1.6, [
    { text: '到着便  ARRIVALS', size: 0.22, color: '#facc15' },
    { text: 'KE787  仁川   到着', size: 0.17, weight: 600 },
    { text: 'OZ132  仁川   到着', size: 0.17, weight: 600 },
    { text: '7C1401 仁川   遅延', size: 0.17, weight: 600, color: '#fca5a5' },
  ], '#0f172a', { x: -15.2, y: 2.6, z: -11.7 }));
  hangingSign(b, -15, -9.5, 3, '到着口', 'Arrival Gate', '#334155', 3.6);

  // right: wall with the automatic doors out to the shuttle stop
  b.block(box(0.4, 5, 13.5, WALL, { x: 18, z: -5.25 }), 18.2, -5.25, 0.8, 13.5);
  b.block(box(0.4, 5, 3.5, WALL, { x: 18, z: 8.25 }), 18.2, 8.25, 0.8, 3.5);
  b.add(box(0.12, 2.6, 2.4, glass(0xd1fae5, 0.3), { x: 18, z: 2.3, shadow: false }), box(0.12, 2.6, 2.4, glass(0xd1fae5, 0.3), { x: 18, z: 5.7, shadow: false }));
  b.add(box(0.5, 2.4, 6.6, WALL, { x: 18, y: 2.6, z: 4 }));
  b.add(sign(3.2, 0.9, [{ text: '出口  Exit', size: 0.4 }, { text: 'レンタカー送迎バス →', size: 0.26, weight: 700 }], '#16a34a', { x: 16.6, y: 3.2, z: 1.2 }));
  // outside the doors
  b.add(ground(10, 14, '#d6d3d1', { x: 24, z: 3 }, { size: 1, line: '#bfbab3' }));
  b.add(bus({ x: 25, z: 0.5 }));
  b.add(box(3, 0.1, 1.4, 0x9ca3af, { x: 21.5, y: 2.6, z: 7 }), cyl(0.05, 0.05, 2.6, STEEL, { x: 20.3, z: 7 }, 8), cyl(0.05, 0.05, 2.6, STEEL, { x: 22.7, z: 7 }, 8));

  // 1. immigration booths (入国審査)
  hangingSign(b, -8, -9, 5.5, '入国審査', 'Immigration', '#1d4ed8');
  for (const x of [-12, -8, -4]) {
    b.block(box(0.6, 1.05, 1.8, 0xe2e8f0, { x: x - 0.3, z: -6, round: 0.05 }), x - 0.3, -6, 0.6, 1.8);
    b.add(box(0.06, 0.8, 1.6, glass(0xdbeafe, 0.4), { x: x - 0.55, y: 1.05, z: -6, shadow: false }));
    b.block(box(1.6, 2.3, 0.1, 0xcbd5e1, { x: x + 0.3, z: -7.05 }), x + 0.3, -7.05, 1.6, 0.2);
    b.add(sign(0.7, 0.5, [{ text: String((x + 16) / 4), size: 0.7 }], '#1d4ed8', { x: x - 0.3, y: 2.1, z: -6.9 }));
    b.add(cyl(0.04, 0.04, 2.1, STEEL, { x: x - 0.3, z: -6.95 }, 6));
    b.add(box(0.7, 0.04, 0.5, 0x0f172a, { x: x - 0.3, y: 1.05, z: -6.2, shadow: false })); // passport reader
  }
  stanchions(b, -14, -2.5, -9.4);

  // 2. baggage carousel and customs (手荷物受取所・税関)
  hangingSign(b, 2.5, -9.6, 5.5, '手荷物受取所', 'Baggage Claim', '#ca8a04');
  b.block(box(9, 0.45, 2.6, 0x94a3b8, { x: 2.5, z: -6.8, round: 0.3 }), 2.5, -6.8, 9.2, 2.8);
  b.add(box(9.2, 0.08, 2.8, 0x334155, { x: 2.5, y: 0.45, z: -6.8, round: 0.04 }));
  b.add(box(8, 0.25, 0.6, 0xcbd5e1, { x: 2.5, y: 0.45, z: -6.8, round: 0.1 }));
  const bags = new THREE.Group();
  const colors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0x111827, 0xec4899, 0x64748b];
  for (let i = 0; i < 8; i++) {
    const s = suitcase(colors[i]);
    s.rotation.x = -Math.PI / 2 + 0.15;
    s.scale.setScalar(0.9);
    bags.add(s);
  }
  b.add(bags);
  hangingSign(b, 10.5, -6.5, 3.6, '税関', 'Customs', '#7c3aed');
  b.block(box(3.4, 1.0, 0.8, 0xe9d5ff, { x: 10.5, z: -3.4, round: 0.08 }), 10.5, -3.4, 3.4, 0.8);
  b.add(box(3.6, 0.08, 1.0, 0x7c3aed, { x: 10.5, y: 1.0, z: -3.4 }));
  b.solid(10.5, -4.8, 3.4, 0.4).add(box(3.4, 0.9, 0.3, 0xddd6fe, { x: 10.5, z: -4.9 }));

  // 3. information desk (案内所)
  b.block(box(3.4, 1.05, 0.9, 0xfef3c7, { x: 4, z: 4.0, round: 0.2 }), 4, 4.0, 3.4, 0.9);
  b.add(box(3.6, 0.08, 1.1, 0xf59e0b, { x: 4, y: 1.05, z: 4.0, round: 0.03 }));
  b.add(sign(1.3, 1.3, [{ text: 'i', size: 0.8 }], '#f59e0b', { x: 4, y: 2.4, z: 2.7 }), sign(3.2, 0.7, [{ text: '案内所  Information', size: 0.42 }], '#b45309', { x: 4, y: 1.55, z: 2.7 }));
  b.add(box(0.5, 0.4, 0.04, glow(0x93c5fd, 0.8), { x: 3.2, y: 1.12, z: 3.7, shadow: false }));

  // furniture
  for (const [x, z] of [
    [-14, 1],
    [-2, 1],
    [14, -9],
  ] as const) b.block(cyl(0.5, 0.5, 5, 0xe7e5e4, { x, z }, 20), x, z, 1, 1);
  for (const x of [-13, -8.5]) {
    b.block(bench({ x, z: 6.3 }, 0x60a5fa, 3), x, 6.3, 3, 0.6);
    b.block(bench({ x, z: 7.7, ry: Math.PI }, 0x60a5fa, 3), x, 7.7, 3, 0.6);
  }
  for (const [x, z] of [
    [-16.8, -2],
    [-16.8, 8.8],
    [11, 8.8],
    [16.5, -1.4],
    [-4.8, 4.8],
  ] as const) b.block(pottedPlant({ x, z }), x, z, 0.7, 0.7);
  b.block(vendingMachine({ x: -17.4, z: 4, ry: Math.PI / 2 }, 0x2563eb), -17.4, 4, 0.8, 1.1);
  b.add(group({ x: -6.5, z: 7 }, suitcase(0x0ea5e9, { x: 0 }), suitcase(0xf472b6, { x: 0.5, ry: 0.3 })));

  // moving bags on the carousel (an oval loop)
  const loop = (u: number) => {
    const L = 7.2;
    const r = 0.9;
    const per = 2 * L + 2 * Math.PI * r;
    let d = (((u % 1) + 1) % 1) * per;
    if (d < L) return [2.5 - L / 2 + d, -6.8 + r, 0] as const;
    d -= L;
    if (d < Math.PI * r) return [2.5 + L / 2 + Math.sin(d / r) * r, -6.8 + Math.cos(d / r) * r, d / r] as const;
    d -= Math.PI * r;
    if (d < L) return [2.5 + L / 2 - d, -6.8 - r, Math.PI] as const;
    d -= L;
    return [2.5 - L / 2 - Math.sin(d / r) * r, -6.8 - Math.cos(d / r) * r, Math.PI + d / r] as const;
  };

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -17.5, z1: -11.6, x2: 17.6, z2: 9.4 },
    start: { x: -15, z: -10.2, facing: Math.PI / 2 },
    spots: {
      immigration: { x: -7.55, z: -6, facing: -Math.PI / 2 },
      customs: { x: 10.5, z: -4.2, facing: 0 },
      info: { x: 4, z: 3.15, facing: 0 },
    },
    exit: { x: 17, z: 4, r: 1.6 },
    env: {
      sky: 0xcfe8ff,
      fog: { color: 0xcfe8ff, near: 45, far: 110 },
      hemi: { sky: 0xe0f2fe, ground: 0xe7e5e4, intensity: 1.5 },
      sun: { color: 0xffffff, intensity: 2.4, dir: [-6, 14, 8] },
    },
    walkers: [
      { look: { shirt: 0x0ea5e9, pants: 0x1f2937, hairStyle: 'short' }, path: [[-12, 8.6], [14, 8.6]], suitcase: 0xf97316 },
      { look: { shirt: 0xf472b6, pants: 0x334155, hairStyle: 'long', hair: 0x4a2c1d }, path: [[12, -10], [-10, -10]], suitcase: 0x6366f1, speed: 1.1 },
      { look: { shirt: 0x1e3a8a, pants: 0x1e3a8a, hat: { color: 0x1e3a8a, kind: 'officer' } }, path: [[-11.55, -6]], facing: -Math.PI / 2 },
      { look: { shirt: 0x1e3a8a, pants: 0x1e3a8a, hat: { color: 0x1e3a8a, kind: 'officer' }, hairStyle: 'bun' }, path: [[-3.55, -6]], facing: -Math.PI / 2 },
      { look: { shirt: 0x22c55e, pants: 0x78350f, hairStyle: 'bob', backpack: 0x92400e }, path: [[0, -3.2], [7, -3.2], [7, 0.4], [0, 0.4]], speed: 1.0 },
    ],
    update: (t) => {
      bags.children.forEach((bag, i) => {
        const [x, z, a] = loop(t * 0.03 + i / bags.children.length);
        bag.position.set(x, 0.62, z);
        bag.rotation.z = a;
      });
    },
  };
}

