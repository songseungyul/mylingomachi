// 2일차, 차로 간 유후인(湯布院): 주차장 → 유노쓰보 거리의 고로케 가게 → 긴린코(金鱗湖) 호수 가는 길 묻기.
// 사진처럼 삼나무 숲, 산(由布岳) 아래 잔잔한 호수와 호숫가 집들, 흐린 날씨.
import * as THREE from 'three';
import { bench, box, cedar, cyl, gableRoof, glass, ground, group, glow, house, mat, noren, oval, sign, suv, tree } from '../kit';
import { Builder, type Place } from '../place';

/** A dark wooden shop on the street, front toward +z, open front at z. */
function woodShop(b: Builder, x: number, z: number, w: number, curtain: { color: number; text: string }, signText: string, inside: number) {
  const d = 4;
  b.block(box(w, 3.2, d, 0x4a3424, { x, z: z - d / 2 }), x, z - d / 2, w, d);
  b.add(gableRoof(w + 0.6, d + 1.2, 1.4, 0x3f4752, { x, y: 3.2, z: z - d / 2 }));
  b.add(box(w - 0.8, 2.2, 0.06, glow(inside, 0.5), { x, z: z + 0.02, shadow: false }));
  for (let i = 0; i <= 6; i++) b.add(box(0.05, 2.2, 0.08, 0x2b1d12, { x: x - (w - 0.8) / 2 + (i * (w - 0.8)) / 6, z: z + 0.05 }));
  b.add(box(w + 0.2, 0.14, 1.2, 0x3f4752, { x, y: 2.5, z: z + 0.55 }));
  b.add(noren(Math.min(3, w - 1), curtain.color, curtain.text, { x, y: 2.42, z: z + 0.2 }));
  b.add(sign(w - 1.4, 0.6, [{ text: signText, size: 0.6, color: '#2b1d12' }], '#e9dcc0', { x, y: 2.64, z: z + 1.1 })); // standing on the eave
}

export function buildYufuin(): Place {
  const b = new Builder();

  b.add(ground(260, 260, '#5f8a48', { y: -0.02 }));
  // the street (湯の坪街道): stone paving across the middle
  b.add(ground(36, 4.6, '#b8ae9c', { x: 1, z: 0.6 }, { size: 0.5, line: '#a69b88', jitter: 0.05 }));
  b.add(ground(4.4, 8, '#b8ae9c', { x: 7.6, z: 6.4 }, { size: 0.5, line: '#a69b88', jitter: 0.05 }));
  // parking lot
  b.add(ground(10, 5.6, '#6b7280', { x: 13, z: 6.6 }));
  for (let i = 0; i < 4; i++) b.add(box(0.1, 0.01, 4, 0xf8fafc, { x: 9.6 + i * 2.4, z: 6.8, shadow: false }));

  // Kinrin lake (金鱗湖) at the top left, with morning mist and houses on the far shore
  b.add(oval(11, 5.5, 0x6f97a3, { x: -9, z: -10.5 }, 0.01));
  b.add(oval(11.6, 6.1, 0x7c6a4f, { x: -9, z: -10.5 }, 0.006));
  const mist: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 12), mat(0xf1f5f9, { opacity: 0.052 }));
    m.scale.set(1.9, 0.12, 0.9);
    m.position.set(-15 + i * 3, 0.5, -10 - (i % 2) * 1.6);
    mist.push(m);
    b.add(m);
  }
  b.add(house(6, 4, 0xe7e0d3, 0x3f4756, { x: -14, z: -19 }), house(5, 4, 0xd6cbb8, 0x4b3a2e, { x: -5, z: -19 }));
  b.add(group({ x: 2, z: -18 }, box(4, 2.6, 3.2, 0x5b4636), gableRoof(4.6, 4, 1.4, 0x3f4752, { y: 2.6 })));
  // wooden rail on the lake path
  for (let x = -16; x <= -3.4; x += 1.4) b.add(box(0.1, 0.8, 0.1, 0x6b4a2f, { x, z: -4.6 }));
  b.add(box(12.6, 0.08, 0.1, 0x6b4a2f, { x: -9.8, y: 0.8, z: -4.6 }));
  b.solid(-9.8, -4.6, 12.6, 0.3); // gap at the viewpoint end (x ~ -2.5)

  // Mt. Yufu (由布岳) behind: twin peaks
  for (const [x, z, r, h] of [
    [-8, -70, 26, 1.0],
    [6, -72, 24, 1.1],
    [-30, -60, 30, 0.5],
    [30, -64, 32, 0.45],
  ] as const) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.1 * h, 9), mat(0x3d5f3c, { flat: true }));
    peak.position.set(x, (r * 1.1 * h) / 2 - 2, z);
    b.add(peak);
  }

  // cedar woods on the left and behind the shops
  for (const [x, z, s] of [
    [-17, -2, 1.3],
    [-17.5, 2.5, 1.2],
    [-16, 6.4, 1.3],
    [-12.5, 6.8, 1.1],
    [-19, -7, 1.4],
    [1, -13, 1.3],
    [4, -12, 1.2],
    [-1.5, -14.5, 1.4],
    [18, -6, 1.3],
    [19, 1, 1.2],
  ] as const)
    b.add(cedar({ x, z }, s));
  b.add(tree({ x: -7, z: 6.4 }, 1.1, 0x4d9a3f), tree({ x: -1.5, z: 7.2 }, 1.0, 0x6db554));

  // shops along the street
  woodShop(b, 2.2, -2.4, 5, { color: 0x7c2d12, text: 'コロッケ' }, '金賞コロッケ', 0xffd9a0);
  woodShop(b, 8.2, -2.4, 5, { color: 0x1e3a8a, text: '美術館' }, 'ギャラリー', 0xe0e7ff);
  woodShop(b, 14.2, -2.4, 5, { color: 0x166534, text: 'おみやげ' }, 'ゆふいん 民芸', 0xfde68a);
  b.block(box(2.6, 1.0, 0.7, 0x8b5a2b, { x: 2.2, z: -1.1, round: 0.04 }), 2.2, -1.1, 2.6, 0.7);
  b.add(box(2.4, 0.2, 0.5, glass(0xf8fafc), { x: 2.2, y: 1.0, z: -1.1 }));
  for (let i = 0; i < 6; i++) b.add(box(0.22, 0.08, 0.14, 0xc2833a, { x: 1.4 + i * 0.32, y: 1.04, z: -1.1, round: 0.04 }));
  b.block(bench({ x: -3.4, z: 3.4 }, 0x8b5a2b, 2.2), -3.4, 3.4, 2.2, 0.6);
  b.add(sign(1.8, 0.7, [{ text: '← 金鱗湖', size: 0.42, color: '#14532d' }, { text: 'Lake Kinrin', size: 0.22, color: '#365314' }], '#f0fdf4', { x: -4.2, y: 1.1, z: -2.0 }));
  b.add(cyl(0.05, 0.05, 1.1, 0x6b7280, { x: -4.2, z: -2.0 }, 6));

  // parking: attendant's booth, sign, our black SUV
  b.block(box(1.6, 2.2, 1.4, 0xf8fafc, { x: 10, z: 4.4, round: 0.05 }), 10, 4.4, 1.6, 1.4);
  b.add(box(1.8, 0.12, 1.6, 0x1e3a8a, { x: 10, y: 2.2, z: 4.4 }));
  b.add(sign(1.3, 0.9, [{ text: 'P', size: 0.5, color: '#ffffff' }, { text: '駐車場', size: 0.28, color: '#ffffff' }], '#1d4ed8', { x: 11.6, y: 1.2, z: 3.9 }));
  b.add(cyl(0.05, 0.05, 1.2, 0x6b7280, { x: 11.6, z: 3.9 }, 6));
  b.block(suv(0x111318, { x: 14.6, z: 6.8 }), 14.6, 6.8, 2.0, 4.7);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -16, z1: -5.6, x2: 17.4, z2: 8.6 },
    start: { x: 12.2, z: 7.2, facing: -Math.PI / 2 },
    cameraAhead: 4,
    spots: {
      parking: { x: 10, z: 5.6, facing: 0 },
      korokke: { x: 2.2, z: -1.85, facing: 0 },
      local: { x: -1.2, z: 1.2, facing: 0.8 },
      gallery: { x: 8.8, z: -1.6, facing: 0.2 },
    },
    exit: { x: -2.6, z: -4.6, r: 1.0 },
    env: {
      sky: 0xc7d0d6,
      fog: { color: 0xc9d1d6, near: 35, far: 110 },
      hemi: { sky: 0xe5ebef, ground: 0x5f6f4a, intensity: 1.35 },
      sun: { color: 0xf3f0e8, intensity: 1.5, dir: [-6, 14, 8] },
      exposure: 1.05,
    },
    walkers: [
      { look: { shirt: 0xf8fafc, pants: 0x1e293b, hairStyle: 'bob', hair: 0x3b2417, backpack: 0xa16207 }, path: [[-12, 0.2], [16, 0.2]], speed: 1.0 },
      { look: { shirt: 0x0f766e, pants: 0x334155, hat: { color: 0x0f766e, kind: 'cap' } }, path: [[15, 1.4], [-10, 1.4]], speed: 1.3 },
      { look: { shirt: 0xfde68a, pants: 0x57534e, hairStyle: 'bun', hair: 0xd6d3d1 }, path: [[-9, -3.6], [-14, -3.6]], speed: 0.5 },
    ],
    update: (t) => {
      mist.forEach((m, i) => {
        m.position.x = -15 + i * 3 + Math.sin(t * 0.2 + i) * 1.2;
      });
    },
  };
}
