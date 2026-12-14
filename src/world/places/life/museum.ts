// 미술관과 정원: 유리 입구의 미술관(입구 안내 직원), 연못과 돌다리, 석등, 붉은 도리이,
// 단풍나무. 관광객이 사진을 찍는 곳.
import * as THREE from 'three';
import { bench, box, cyl, ground, group, glass, glow, hill, mat, oval, sign, tree } from '../../kit';
import { Builder, type Place } from '../../place';

function torii(x: number, z: number) {
  const red = 0xc2410c;
  return group(
    { x, z },
    cyl(0.16, 0.18, 3.2, red, { x: -1.3 }, 10),
    cyl(0.16, 0.18, 3.2, red, { x: 1.3 }, 10),
    box(3.2, 0.2, 0.3, red, { y: 2.6 }),
    box(3.9, 0.24, 0.4, 0x1f2937, { y: 3.15 }),
    box(3.6, 0.12, 0.36, red, { y: 3.02 }),
  );
}

function stoneLantern(x: number, z: number) {
  const s = 0x9ca3af;
  return group({ x, z }, box(0.6, 0.2, 0.6, s), cyl(0.12, 0.14, 0.7, s, { y: 0.2 }, 8), box(0.56, 0.44, 0.56, s, { y: 0.9 }), box(0.3, 0.2, 0.05, glow(0xfde68a, 0.4), { y: 1.0, z: 0.29, shadow: false }), cyl(0.05, 0.5, 0.35, s, { y: 1.34 }, 4));
}

function maple(x: number, z: number, size = 1) {
  const g = group({ x, z }, cyl(0.1 * size, 0.16 * size, 1.4 * size, 0x5b3a21, {}, 7));
  for (const [dx, dy, dz, r, c] of [
    [0, 2.0, 0, 1.0, 0xdc2626],
    [0.6, 1.7, 0.2, 0.7, 0xf97316],
    [-0.6, 1.8, -0.2, 0.7, 0xb91c1c],
  ] as const) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * size, 0), mat(c, { flat: true }));
    m.position.set(dx * size, dy * size, dz * size);
    m.castShadow = true;
    g.add(m);
  }
  g.userData.treeSlot = 3;
  g.userData.treeHeight = 3.3 * size;
  return g;
}

export function buildMuseum(): Place {
  const b = new Builder();
  b.add(ground(240, 240, '#7fa86a', { y: -0.02 }));
  b.add(ground(10, 30, '#d6cfc0', { x: 4, z: -2 }, { size: 0.6, line: '#c4bba8', jitter: 0.05 })); // approach path
  b.add(ground(30, 4, '#d6cfc0', { x: 0, z: -4.8 }, { size: 0.6, line: '#c4bba8', jitter: 0.05 }));
  b.add(hill(40, 0x7aa56a, { x: -20, z: -100 }), hill(30, 0x86b076, { x: 30, z: -90 }));

  // the museum: long low building with a glass entrance
  const mx = 6;
  b.block(box(16, 4.4, 7, 0xe7e5e4, { x: mx, z: -10.6 }), mx, -10.6, 16, 7);
  b.add(box(16.6, 0.4, 7.6, 0x57534e, { x: mx, y: 4.4, z: -10.6 }));
  b.add(box(5, 3.2, 0.06, glass(0xbfdbfe, 0.45), { x: mx - 2, z: -7.06, shadow: false }));
  b.add(box(4.6, 2.9, 0.04, glow(0xfef9e7, 0.4), { x: mx - 2, y: 0.05, z: -7.1, shadow: false }));
  b.add(box(5.4, 0.3, 2.4, 0x57534e, { x: mx - 2, y: 3.3, z: -6.2 }));
  for (const sx of [-4.4, 0.4]) b.add(cyl(0.1, 0.1, 3.3, 0x57534e, { x: mx + sx, z: -5.2 }, 8));
  b.add(sign(5, 1.0, [{ text: 'みどり美術館', size: 0.5, color: '#1f2937' }, { text: 'MIDORI ART MUSEUM', size: 0.2, color: '#57534e', weight: 600 }], '#f5f5f4', { x: mx + 4, y: 2.2, z: -7.0 }));
  b.add(sign(1.4, 1.9, [{ text: '特別展', size: 0.16, color: '#ffffff' }, { text: '浮世絵', size: 0.26, color: '#fde68a' }, { text: '〜8/31', size: 0.14, color: '#ffffff' }], '#7f1d1d', { x: mx + 2.6, y: 0.3, z: -6.4 }));
  b.add(group({ x: mx + 4.8, z: -6.4 }, sign(1.0, 1.0, [{ text: '📷✕', size: 0.4, color: '#b91c1c' }, { text: '撮影禁止', size: 0.2, color: '#111827' }], '#ffffff', { y: 0.6 })));

  // garden on the left: pond with a stone bridge, lanterns, maples, the torii
  b.add(oval(5.4, 3.0, 0x5b8fa3, { x: -8, z: -1.6 }, 0.012), oval(5.9, 3.5, 0x8c7a5b, { x: -8, z: -1.6 }, 0.008));
  b.solid(-8, -1.6, 10.4, 5.4);
  // a stone arch bridge across the short side of the pond
  const arch = new THREE.CylinderGeometry(6, 6, 1.2, 24, 1, false, -0.55, 1.1).rotateX(-Math.PI / 2).rotateY(Math.PI / 2);
  const bridge = new THREE.Mesh(arch, mat(0x9ca3af));
  bridge.position.set(-8, -5.3, -1.6);
  bridge.castShadow = true;
  b.add(bridge);
  for (let i = 0; i < 5; i++) b.add(group({ x: -10 + i, y: 0.05, z: -1 + Math.sin(i) * 0.6 }, new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat([0xf97316, 0xf8fafc, 0xdc2626][i % 3]))));
  b.add(torii(-8, -7.6));
  b.solid(-9.3, -7.6, 0.5, 0.5).solid(-6.7, -7.6, 0.5, 0.5);
  for (const [x, z] of [
    [-13.6, -3.6],
    [-2.6, -3.6],
    [-13.6, 1.6],
  ] as const)
    b.block(stoneLantern(x, z), x, z, 0.7, 0.7);
  for (const [x, z, s] of [
    [-14, -7, 1.2],
    [-3.6, -8.2, 1.0],
    [-15, 4, 1.1],
    [15, -4, 1.1],
  ] as const)
    b.add(maple(x, z, s));
  for (const [x, z] of [
    [16, 2],
    [-17, -1],
    [12, -14],
  ] as const)
    b.add(tree({ x, z }, 1.2, 0x3f8f46));
  b.block(bench({ x: -4.6, z: 3.0, ry: Math.PI }, 0x8b5a2b, 2.0), -4.6, 3.0, 2.0, 0.6);
  b.block(bench({ x: 13, z: -5.6 }, 0x8b5a2b, 2.0), 13, -5.6, 2.0, 0.6);
  b.add(sign(1.8, 0.7, [{ text: '← 庭園  美術館 →', size: 0.36, color: '#14532d' }], '#f0fdf4', { x: 1.0, y: 1.0, z: 2.4 }));
  b.add(cyl(0.05, 0.05, 1.0, 0x6b7280, { x: 1.0, z: 2.4 }, 6));

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -16, z1: -6.8, x2: 16, z2: 6.4 },
    start: { x: 4, z: 5.4, facing: Math.PI },
    cameraAhead: 2,
    spots: {
      staff: { x: mx - 3.4, z: -6.0, facing: 0 },
      tourist: { x: -8, z: -5.6, facing: 0.2 },
      local: { x: -3.2, z: 2.6, facing: -0.6 },
      guide: { x: 10, z: -4.4, facing: -0.4 },
    },
    exit: { x: mx - 2, z: -6.6, r: 0.9 },
    env: {
      sky: 0xcfe8fb,
      fog: { color: 0xcfe8fb, near: 50, far: 120 },
      hemi: { sky: 0xe0f2fe, ground: 0x7fa86a, intensity: 1.45 },
      sun: { color: 0xfff1db, intensity: 2.5, dir: [-6, 14, 9] },
    },
    walkers: [
      { look: { shirt: 0xf8fafc, pants: 0x1e293b, hairStyle: 'bob', hair: 0x3b2417, backpack: 0x0ea5e9 }, path: [[4, 4], [4, -4.6], [-4, -4.6]], speed: 1.0 },
      { look: { shirt: 0x7c3aed, pants: 0x334155, hairStyle: 'short', hair: 0x9ca3af, glasses: true }, path: [[-12, 3.6], [-4, 4.4]], speed: 0.6 },
      { look: { shirt: 0x1f2937, pants: 0x1f2937, tie: 0x7f1d1d, hairStyle: 'bun', hair: 0x1c1917 }, path: [[mx + 0.6, -6.0]], facing: 0 },
    ],
  };
}
