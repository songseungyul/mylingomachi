// 대학 캠퍼스 옆 공원: 뒤로 벽돌 강의동(시계탑), 잔디밭과 벚나무, 분수, 벤치,
// 돗자리 소풍, 작은 매점과 자판기. 친구들과 이야기하는 곳.
import * as THREE from 'three';
import { bench, box, cyl, ground, group, glass, hill, lampPost, mat, sign, tree, vendingMachine } from '../../kit';
import { Builder, type Place } from '../../place';

function sakura(x: number, z: number, size = 1) {
  const g = group({ x, z }, cyl(0.12 * size, 0.18 * size, 1.6 * size, 0x5b3a21, {}, 7));
  for (const [dx, dy, dz, r] of [
    [0, 2.2, 0, 1.1],
    [0.8, 1.9, 0.3, 0.8],
    [-0.8, 2.0, -0.2, 0.85],
    [0.2, 2.6, -0.5, 0.7],
  ] as const) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * size, 0), mat(0xfbcfe8, { flat: true }));
    m.position.set(dx * size, dy * size, dz * size);
    m.castShadow = true;
    g.add(m);
  }
  g.userData.treeSlot = 2;
  g.userData.treeHeight = 3.5 * size;
  return g;
}

export function buildPark(): Place {
  const b = new Builder();
  b.add(ground(240, 240, '#7fb069', { y: -0.02 }));
  b.add(ground(40, 3.2, '#d6c7ae', { z: 1.4 }, { size: 0.8, line: '#c4b393', jitter: 0.04 })); // path
  b.add(ground(3.2, 12, '#d6c7ae', { x: 0, z: -4 }, { size: 0.8, line: '#c4b393', jitter: 0.04 }));
  b.add(hill(40, 0x7aa56a, { x: -30, z: -110 }));

  // the lecture hall: red brick with a clock tower
  b.block(box(26, 6.6, 6, 0xb45843, { z: -13 }), 0, -13, 26, 6);
  b.add(box(26.4, 0.3, 6.4, 0x78716c, { y: 6.6, z: -13 }));
  for (let f = 0; f < 2; f++) for (let i = 0; i < 9; i++) if (i !== 4) b.add(box(1.4, 1.4, 0.06, glass(0xdbeafe, 0.85), { x: -11.2 + i * 2.8, y: 1.0 + f * 3, z: -9.97, shadow: false }));
  b.add(box(3, 2.6, 0.06, 0x57534e, { z: -9.97 }), sign(3.6, 0.6, [{ text: 'みどり大学  1号館', size: 0.55, color: '#ffffff' }], '#57534e', { y: 2.9, z: -9.9 }));
  b.add(box(3.2, 4.6, 3.2, 0xb45843, { y: 6.6, z: -12 }), box(3.6, 0.3, 3.6, 0x78716c, { y: 11.2, z: -12 }));
  b.add(group({ y: 9.6, z: -10.35 }, cyl(1.0, 1.0, 0.1, 0xf8fafc, {}, 24).rotateX(Math.PI / 2), box(0.08, 0.6, 0.05, 0x111827, { y: -0.1, z: 0.08 }), box(0.06, 0.8, 0.05, 0x111827, { y: -0.55, z: 0.09 })));

  // fountain in the middle of the path
  b.block(group({ x: 0, z: -4.6 }, cyl(1.8, 1.9, 0.5, 0x9ca3af, {}, 24), cyl(1.6, 1.6, 0.04, mat(0x60a5fa, { opacity: 0.8 }), { y: 0.45 }, 24), cyl(0.3, 0.4, 1.2, 0x9ca3af, {}, 12), cyl(0.06, 0.02, 0.8, mat(0xbfdbfe, { opacity: 0.6 }), { y: 1.2 }, 8)), 0, -4.6, 3.8, 3.8);

  // lawn: sakura, a picnic sheet, benches along the path
  for (const [x, z, s] of [
    [-14, -5.6, 1.2],
    [-8, -7.4, 1.1],
    [8, -7.2, 1.15],
    [14.6, -5.4, 1.2],
    [-17, -1.6, 1.0],
    [16, 5.0, 1.1],
  ] as const)
    b.block(sakura(x, z, s), x, z, 0.5, 0.5);
  b.add(box(2.6, 0.02, 2.0, 0x60a5fa, { x: -10.6, z: -2.0, shadow: false }));
  b.add(box(0.5, 0.3, 0.4, 0xfacc15, { x: -11.2, z: -2.4, round: 0.05 }), cyl(0.1, 0.1, 0.25, 0xf8fafc, { x: -10.2, z: -1.8 }, 10), cyl(0.07, 0.07, 0.28, 0x16a34a, { x: -9.9, z: -2.2 }, 8));
  for (const x of [-6, 6, 11]) b.block(bench({ x, z: -0.6 }, 0x8b5a2b, 2.0), x, -0.6, 2.0, 0.6);
  for (const x of [-12, -3, 3, 12]) b.add(lampPost({ x, z: 3.4 }));
  for (const [x, z] of [
    [-4.6, 5.6],
    [4.8, 5.8],
  ] as const)
    b.add(tree({ x, z }, 1.1, 0x3f8f46));

  // a small kiosk with a vending machine
  b.block(box(3, 2.4, 2.2, 0xfef3c7, { x: 16.4, z: -1.6 }), 16.4, -1.6, 3, 2.2);
  b.add(box(3.4, 0.14, 2.6, 0xdc2626, { x: 16.4, y: 2.4, z: -1.6 }), sign(2.4, 0.5, [{ text: '売店', size: 0.6, color: '#ffffff' }], '#dc2626', { x: 16.4, y: 1.8, z: -0.45 }));
  b.block(vendingMachine({ x: 14.2, z: -2.0 }, 0x2563eb), 14.2, -2.0, 1.0, 0.7);
  b.add(sign(1.6, 0.6, [{ text: '← 駅   大学 ↑', size: 0.4, color: '#1f2937' }], '#f8fafc', { x: -2.4, y: 1.0, z: 3.2 }), cyl(0.05, 0.05, 1.0, 0x6b7280, { x: -2.4, z: 3.2 }, 6));

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -17.6, z1: -9.2, x2: 17.6, z2: 6.4 },
    start: { x: -12.6, z: 1.4, facing: Math.PI / 2 },
    spots: {
      friend: { x: -10.0, z: -1.0, facing: 0.6 },
      classmate: { x: -2.6, z: -2.2, facing: 0.4 },
      senior: { x: 6, z: 0.15, facing: 0 },
      friend2: { x: 11, z: 0.15, facing: -0.3 },
      picnic: { x: -11.6, z: -3.4, facing: 0.4 },
      kiosk: { x: 16.4, z: -0.1, facing: 0 },
    },
    exit: { x: 16.6, z: 2.6, r: 1.2 },
    env: {
      sky: 0xd4ecfa,
      fog: { color: 0xd4ecfa, near: 50, far: 120 },
      hemi: { sky: 0xe0f2fe, ground: 0x7fb069, intensity: 1.45 },
      sun: { color: 0xfff3dc, intensity: 2.5, dir: [-6, 14, 9] },
    },
    walkers: [
      { look: { shirt: 0xf8fafc, pants: 0x1e293b, hairStyle: 'long', hair: 0x3b2417, backpack: 0x7c3aed }, path: [[-14, 1.0], [14, 1.8]], speed: 1.1 },
      { look: { shirt: 0x0ea5e9, pants: 0x334155, hairStyle: 'spiky', backpack: 0x1f2937 }, path: [[2.4, -7.8], [2.4, 4.6]], speed: 1.3 },
      { look: { shirt: 0xf97316, pants: 0x1f2937, hairStyle: 'short' }, path: [[14, 2.2], [-12, 2.2]], speed: 1.6 },
      { look: { shirt: 0xfde047, pants: 0x57534e, hairStyle: 'bob' }, path: [[-9.8, -2.6]], facing: 0.4 },
    ],
  };
}
