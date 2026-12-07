// 아침, 후쿠오카 국제 컨트리클럽: 프런트에서 체크인 → 1번 홀에서 출발 안내 → 티샷하고 라운딩.
// 아내와 둘이 친 라운딩이라 이 장소에서는 아내만 따라온다(trip.ts의 party).
import { box, cedar, shrub, cyl, flag, gableRoof, glass, golfCart, ground, group, hill, oval, paint, pottedPlant, sign } from '../kit';
import { Builder, type Place } from '../place';

export function buildGolf(): Place {
  const b = new Builder();

  // rough, fairway into the distance, hills of cedar behind
  b.add(ground(260, 260, '#5c8f45', { y: -0.02 }));
  b.add(ground(9, 70, '#7dbb5a', { x: 10, z: -36 }));
  for (let z = -70; z < -2; z += 4) b.add(ground(9, 2, '#86c463', { x: 10, z, y: 0.004 })); // mowing stripes
  b.add(oval(5, 3.6, 0x93d16d, { x: 10, z: -62 }, 0.012), flag({ x: 10.6, z: -62 }));
  b.add(oval(2.4, 1.3, 0xe8d9a8, { x: 6.2, z: -40 }, 0.016), oval(1.8, 1.1, 0xe8d9a8, { x: 13.6, z: -52 }, 0.016));
  b.add(oval(3.2, 1.6, 0x5b9bd5, { x: 4.5, z: -24 }, 0.016));
  b.add(hill(34, 0x2f5d3a, { x: -30, z: -80 }), hill(46, 0x356640, { x: 22, z: -95 }), hill(30, 0x2a5534, { x: 60, z: -70 }));
  for (let z = -8; z > -72; z -= 3.4) {
    b.add(cedar({ x: 3.6 + Math.sin(z) * 0.6, z }, 1.1 + ((z * 7) % 3) * 0.08));
    b.add(cedar({ x: 16.6 + Math.cos(z) * 0.6, z: z - 1.5 }, 1.15));
  }
  for (const [x, z, s] of [
    [-18, -14, 1.3],
    [-14, -15, 1.2],
    [-1, -15, 1.25],
    [20, -4, 1.2],
    [21, 3, 1.3],
    [-20, -2, 1.2],
    [-21, 5, 1.1],
    [19.5, 8, 1.2],
  ] as const)
    b.add(cedar({ x, z }, s));

  // clubhouse: long low building, tiled roof, glass front, porch on pillars
  b.block(box(16, 3.4, 6, 0xe9dfcc, { x: -8, z: -10, round: 0.05 }), -8, -10, 16, 6);
  b.add(gableRoof(17, 7.2, 1.8, 0x5b4636, { x: -8, y: 3.4, z: -10 }));
  b.add(box(10, 2.2, 0.08, glass(0xbfdbfe, 0.6), { x: -9, y: 0.4, z: -6.96, shadow: false }));
  b.add(sign(7.4, 1.0, [{ text: '福岡国際カントリークラブ', size: 0.5, color: '#14532d' }, { text: 'FUKUOKA KOKUSAI COUNTRY CLUB', size: 0.2, color: '#365314' }], '#fbf7ee', { x: -8, y: 3.55, z: -6.85 }));
  b.add(box(9, 0.3, 3.4, 0x5b4636, { x: -11, y: 3.0, z: -5.3 })); // porch roof
  for (const x of [-15.2, -6.8]) b.block(cyl(0.16, 0.16, 3.0, 0xd6c6a5, { x, z: -3.8 }, 10), x, -3.8, 0.4, 0.4);
  // front desk under the porch
  b.block(box(3.6, 1.05, 0.8, 0x8a5a35, { x: -11, z: -5.0, round: 0.06 }), -11, -5.0, 3.6, 0.8);
  b.add(box(3.8, 0.08, 1.0, 0x5b3a21, { x: -11, y: 1.05, z: -5.0 }));
  b.add(box(0.9, 0.02, 0.6, 0xf8fafc, { x: -10.4, y: 1.1, z: -4.9, shadow: false }), box(0.12, 0.25, 0.12, 0x111827, { x: -11.9, y: 1.1, z: -4.9 }));
  b.add(sign(2.4, 0.5, [{ text: 'フロント  Front', size: 0.55 }], '#14532d', { x: -11, y: 1.7, z: -4.6 }));
  for (const x of [-13.6, -8.2]) b.block(pottedPlant({ x, z: -6.2 }), x, -6.2, 0.7, 0.7);

  // restaurant terrace beside the clubhouse
  b.add(ground(6, 4.4, '#c9b79a', { x: -1.5, z: -5.6 }, { size: 0.5, line: '#b5a283', jitter: 0.04 }));
  b.add(sign(2.6, 0.6, [{ text: 'レストラン', size: 0.56, color: '#7c2d12' }], '#fef3c7', { x: -1.5, y: 2.6, z: -7.0 }));
  for (const [x, z] of [
    [-3.2, -4.6],
    [0.4, -4.4],
  ] as const) {
    b.block(group({ x, z }, cyl(0.5, 0.5, 0.06, 0xf8fafc, { y: 0.72 }, 16), cyl(0.05, 0.05, 0.72, 0x6b7280, {}, 6)), x, z, 1.0, 1.0);
    b.add(cyl(0.03, 0.03, 2.2, 0x6b7280, { x, z }, 6));
    b.add(cyl(0.02, 1.3, 0.45, 0x15803d, { x, y: 2.0, z }, 8));
    for (const dx of [-0.8, 0.8]) b.add(box(0.4, 0.45, 0.4, 0x8a5a35, { x: x + dx, z, round: 0.05 }));
  }

  // cart line-up by the clubhouse
  for (let i = 0; i < 4; i++) b.block(golfCart({ x: -16.4 + i * 1.7, z: -1.0, ry: Math.PI }, i % 2 ? [0x111827, 0xf59e0b] : [0x1e3a8a, 0xdb2777]), -16.4 + i * 1.7, -1.0, 1.4, 2.4);
  b.add(sign(1.6, 0.5, [{ text: 'カート  Cart', size: 0.55 }], '#1e3a8a', { x: -19.2, y: 1.2, z: -2.4 }));
  b.add(cyl(0.05, 0.05, 1.2, 0x6b7280, { x: -19.2, z: -2.4 }, 6));

  // practice putting green
  b.add(oval(3.6, 2.4, 0x93d16d, { x: -8, z: 3.2 }));
  for (const [x, z, c] of [
    [-9.6, 2.6, 0xfacc15],
    [-6.6, 3.8, 0x38bdf8],
    [-8.2, 4.6, 0xf43f5e],
  ] as const)
    b.add(flag({ x, z }, c));

  for (const [x, z] of [
    [-16, 8.4],
    [-11, 8.8],
    [-3, 8.6],
    [5, 8.8],
    [12, 8.4],
    [2.6, -6.2],
  ] as const)
    b.add(shrub({ x, z }, 1.3));

  // the 1st tee: tee box, markers, ball washer, starter's hut
  b.add(ground(6, 4, '#9bd97a', { x: 10, z: 0.6, y: 0.006 }));
  for (const x of [8.2, 11.8]) b.add(cyl(0.14, 0.14, 0.24, 0xdc2626, { x, z: -0.6 }, 10));
  b.add(group({ x: 13.6, z: 2.4 }, cyl(0.05, 0.05, 1.0, 0x4b5563, {}, 6), box(0.3, 0.32, 0.2, 0x1e3a8a, { y: 1.0, round: 0.05 })));
  b.block(box(3, 2.4, 2.4, 0xe9dfcc, { x: 4.6, z: -3.2, round: 0.04 }), 4.6, -3.2, 3, 2.4);
  b.add(gableRoof(3.6, 3.0, 0.9, 0x5b4636, { x: 4.6, y: 2.4, z: -3.2 }));
  b.add(box(1.4, 0.9, 0.06, glass(0xbfdbfe, 0.7), { x: 4.6, y: 1.0, z: -1.97, shadow: false }));
  b.add(sign(2.8, 0.6, [{ text: '1番ホール  スタート', size: 0.56, color: '#14532d' }], '#fbf7ee', { x: 6.9, y: 1.4, z: 2.6 }));
  b.add(cyl(0.05, 0.05, 1.4, 0x6b7280, { x: 6.9, z: 2.6 }, 6));
  b.add(sign(1.6, 1.0, [{ text: 'No.1', size: 0.4, color: '#ffffff' }, { text: 'PAR 4  360y', size: 0.26, color: '#d9f99d' }], '#14532d', { x: 14.6, y: 0.6, z: -1.4 }));
  b.add(cyl(0.05, 0.05, 0.6, 0x6b7280, { x: 14.6, z: -1.4 }, 6));

  // our cart waits by the tee
  b.block(golfCart({ x: 13.6, z: 5.0, ry: Math.PI / 2 }, [0x111827, 0xf8fafc]), 13.6, 5.0, 2.4, 1.4);
  b.add(paint(0.12, 18, { x: 6.0, z: 4.0, ry: Math.PI / 2 }, 0xd6d3d1)); // cart path edge
  b.add(ground(26, 2.2, '#b9b4a8', { x: 1, z: 6.4 }));

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -19.5, z1: -6.4, x2: 17.5, z2: 7.4 },
    start: { x: -3.2, z: 4.4, facing: Math.PI * 0.8 },
    spots: {
      front: { x: -11, z: -5.8, facing: 0 },
      starter: { x: 6.6, z: -1.4, facing: 0.5 },
      restaurant: { x: -1.6, z: -6.2, facing: 0.2 },
    },
    exit: { x: 10, z: 1.4, r: 1.2 },
    env: {
      sky: 0xbfe3f5,
      fog: { color: 0xcfe6ef, near: 45, far: 120 },
      hemi: { sky: 0xe6f4ff, ground: 0x5c7a43, intensity: 1.15 },
      sun: { color: 0xfff1d6, intensity: 2.6, dir: [10, 14, 8] },
      exposure: 1.05,
    },
    walkers: [
      { look: { shirt: 0xf8fafc, pants: 0x1f2937, hat: { color: 0xf8fafc, kind: 'cap' }, hair: 0x9ca3af }, path: [[-9.5, 3.0]], facing: 0.9 },
      { look: { shirt: 0x0ea5e9, pants: 0xf8fafc, hat: { color: 0x0ea5e9, kind: 'cap' } }, path: [[-6.6, 2.4], [-9, 4.2]], speed: 0.5 },
      { look: { shirt: 0xf472b6, pants: 0xf8fafc, hairStyle: 'bob', hair: 0x3b2417 }, path: [[-18, 6.2], [12, 6.2]], speed: 1.4 },
    ],
  };
}
