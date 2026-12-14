// 공항 근처 렌터카 영업소: 카운터에서 빌리기 → 주차장에서 차 받기 → 차 타고 숙소로.
import { box, bus, car, suv, cyl, ground, group, glass, hill, lampPost, mat, paint, pottedPlant, sign, tree, vendingMachine } from '../kit';
import { Builder, type Place } from '../place';

/** A tall vertical shop flag (のぼり). */
function nobori(text: string, color: string, x: number, z: number) {
  return group(
    { x, z },
    cyl(0.04, 0.04, 3.2, 0x9ca3af, {}, 6),
    sign(0.7, 2.2, [...text].map((ch) => ({ text: ch, size: 0.8 / text.length })), color, { x: 0.4, y: 0.8, z: 0 }),
  );
}

export function buildRental(): Place {
  const b = new Builder();

  b.add(ground(220, 220, '#93c47d', { y: -0.02 }));
  b.add(ground(38, 21, '#6b7280', { z: -1.5 }));
  b.add(ground(220, 5, '#4b5563', { z: 13 }), ground(220, 1.4, '#d6d3d1', { z: 10.1 }));
  for (let x = -100; x < 100; x += 4) b.add(paint(2, 0.15, { x, z: 13 }));
  b.add(paint(220, 0.12, { z: 11.0 }), paint(220, 0.12, { z: 15.0 }));
  b.add(hill(30, 0x6e9e5c, { x: -40, z: -70 }), hill(42, 0x7aa967, { x: 15, z: -85 }), hill(28, 0x6a9a58, { x: 60, z: -60 }));

  // office with a canopy and the counter outside under it
  b.block(box(13, 3.6, 5.5, 0xfafaf9, { x: 2, z: -9.5, round: 0.06 }), 2, -9.5, 13, 5.5);
  b.add(box(13.1, 0.7, 5.6, 0xdc2626, { x: 2, y: 3.0, z: -9.5 }));
  b.add(box(10, 1.8, 0.08, glass(0xbfdbfe, 0.6), { x: 2, y: 0.6, z: -6.72, shadow: false }));
  b.add(sign(6, 1.3, [{ text: 'レンタカー', size: 0.46, color: '#dc2626' }, { text: 'RENT-A-CAR', size: 0.24, color: '#111827' }], '#ffffff', { x: 2, y: 3.8, z: -7.2 }, '#dc2626'));
  b.add(box(13, 0.22, 3.2, 0xdc2626, { x: 2, y: 3.0, z: -5.2 }));
  for (const x of [-4.2, 8.2]) b.block(cyl(0.12, 0.12, 3.0, 0xe5e7eb, { x, z: -3.8 }, 10), x, -3.8, 0.3, 0.3);
  b.block(box(4.4, 1.05, 0.8, 0xffffff, { x: 0, z: -4.6, round: 0.08 }), 0, -4.6, 4.4, 0.8);
  b.add(box(4.6, 0.08, 1.0, 0xdc2626, { x: 0, y: 1.05, z: -4.6 }));
  b.add(box(0.5, 0.36, 0.04, mat(0x1e293b), { x: -1.2, y: 1.1, z: -4.8 }), box(0.9, 0.02, 0.6, 0xf8fafc, { x: 0.8, y: 1.1, z: -4.5, shadow: false }));
  b.add(sign(2.2, 0.5, [{ text: '受付  Reception', size: 0.55 }], '#111827', { x: 0, y: 1.6, z: -4.2 }));
  b.block(vendingMachine({ x: 9.6, z: -6.4 }), 9.6, -6.4, 1.1, 0.8);
  b.block(vendingMachine({ x: 10.8, z: -6.4 }, 0xf8fafc), 10.8, -6.4, 1.1, 0.8);
  for (const [x, z] of [
    [-3.5, -6.2],
    [5.8, -6.2],
  ] as const) b.block(pottedPlant({ x, z }), x, z, 0.7, 0.7);
  for (const [i, x] of [-5.5, -6.6, 12.2, 13.3].entries()) b.add(nobori('レンタカー', i % 2 ? '#dc2626' : '#2563eb', x, -5.5));

  // parking lot: lines and parked rental cars
  const colors = [0xf8fafc, 0x1e293b, 0x94a3b8, 0xdc2626, 0xf8fafc, 0x2563eb, 0xfacc15];
  for (let i = 0; i < 7; i++) {
    const x = -15 + i * 3.2;
    b.add(paint(0.12, 5, { x: x - 1.6, z: 0.5 }));
    if (i !== 3) b.block(car(colors[i], { x, z: 0.5, ry: Math.PI }, i % 2 === 1), x, 0.5, 1.8, 3.9);
  }
  b.add(paint(0.12, 5, { x: -15 + 7 * 3.2 - 1.6, z: 0.5 }));
  b.add(paint(22.4, 0.12, { x: -5.4, z: -2 }));
  b.add(sign(2.2, 0.6, [{ text: '返却  Return', size: 0.55 }], '#16a34a', { x: -16.5, y: 1.4, z: -2.6 }));
  b.add(cyl(0.05, 0.05, 1.4, 0x6b7280, { x: -16.5, z: -2.6 }, 6));

  // our car, ready by the exit, with the staff member
  b.block(suv(0x111318, { x: 13.2, z: 2.2 }), 13.2, 2.2, 2.0, 4.7);
  b.add(paint(2.6, 4.6, { x: 13.2, z: 2.2 }, 0x0ea5e9));
  b.add(sign(1.8, 0.5, [{ text: 'お渡し  Pick-up', size: 0.55 }], '#0ea5e9', { x: 15.6, y: 1.3, z: -0.5 }));
  b.add(cyl(0.05, 0.05, 1.3, 0x6b7280, { x: 15.6, z: -0.5 }, 6));

  // the shuttle that brought us, by the road
  b.block(bus({ x: -10, z: 7.6 }), -10, 7.6, 6.6, 2.4);

  for (const [x, z] of [
    [-17, -9],
    [-17, -5],
    [-14, -10.8],
    [16.5, -10.5],
    [17, -6],
    [17, 7.5],
    [-17, 4],
  ] as const) b.block(tree({ x, z }), x, z, 1, 1);
  b.add(lampPost({ x: -2, z: 8.8 }), lampPost({ x: 8, z: 8.8 }));

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -17.5, z1: -11.5, x2: 17.5, z2: 9.6 },
    start: { x: -10.4, z: 6.6, facing: Math.PI },
    spots: {
      counter: { x: 0, z: -5.4, facing: 0 },
      handover: { x: 11.3, z: 0.6, facing: 0.4 },
    },
    exit: { x: 11.2, z: 3.4, r: 1.2 },
    env: {
      sky: 0xd6ecff,
      fog: { color: 0xd6ecff, near: 50, far: 120 },
      hemi: { sky: 0xe0f2fe, ground: 0x9ccc65, intensity: 1.35 },
      sun: { color: 0xfff4e0, intensity: 2.6, dir: [-8, 14, 9] },
    },
    walkers: [
      { look: { shirt: 0xdc2626, pants: 0x1f2937, hat: { color: 0xdc2626, kind: 'cap' } }, path: [[-14, -3.2], [6, -3.2]], speed: 1.3 },
      { look: { shirt: 0x7c3aed, pants: 0x334155, hairStyle: 'long' }, path: [[-3, 4.2], [8, 4.2]], speed: 1.0, suitcase: 0x0ea5e9 },
    ],
  };
}
