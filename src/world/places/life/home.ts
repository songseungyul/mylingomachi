// 일본 집 안(친구 집·동료 집): 현관(玄関)과 신발장, 거실의 소파와 TV, 다다미 방의 낮은 상,
// 부엌 카운터와 식탁. 저녁이면 창밖이 어둡고 불이 따뜻하다.
import { box, cyl, glow, group, mat, sign } from '../../kit';
import { Builder, type Place } from '../../place';
import { backWindow, bigPlant, chairAt, clock, room, roomLight, shelf, sofa, tableSet } from './common';

/** [western]: no tatami room, a rug, armchairs and a bookcase instead (a Seoul flat in the English trips). */
export function buildHome(evening = false, western = false): Place {
  const b = new Builder();
  const bounds = room(b, { w: 20, d: 12, floor: '#c19a6b', floorLine: '#a98457', wall: 0xf7f3ea, trim: 0x8b6a4a, door: { x: 8.2, w: 2.6 }, tile: 0.45 });

  // genkan: a lower tiled step and a shoe cabinet at the door (right front)
  b.add(box(3, 0.02, 2.2, 0x9ca3af, { x: 8.2, z: 4.9, shadow: false }));
  b.block(box(0.5, 1.0, 2.0, 0x8b6a4a, { x: 9.6, z: 3.6, round: 0.03 }), 9.6, 3.6, 0.5, 2.0);
  for (const [dx, c] of [
    [-0.3, 0x1f2937],
    [0.3, 0xf8fafc],
  ] as const)
    b.add(box(0.22, 0.1, 0.4, c, { x: 7.8 + dx, z: 5.1, round: 0.04 }));

  const tx = -6.4;
  if (western) {
    // a reading corner: a rug, two armchairs round a low table, a bookcase and a lamp
    b.add(box(5.0, 0.02, 3.6, 0x9f1239, { x: tx, z: -2.2, shadow: false }), box(4.6, 0.025, 3.2, 0xfecdd3, { x: tx, z: -2.2, shadow: false }));
    b.block(box(1.2, 0.42, 0.8, 0x7c522b, { x: tx, z: -2.2, round: 0.04 }), tx, -2.2, 1.2, 0.8);
    b.add(tableSet(tx, 0.42, -2.2, 0x1d4ed8));
    b.block(sofa(tx - 1.7, -2.2, 0x0f766e, Math.PI / 2, 1.0), tx - 1.7, -2.2, 0.9, 1.0);
    b.block(sofa(tx + 1.7, -2.2, 0x0f766e, -Math.PI / 2, 1.0), tx + 1.7, -2.2, 0.9, 1.0);
    shelf(b, tx - 1.2, -5.6, 2.2, 2.2, 0x8b6a4a, [0x1d4ed8, 0xdc2626, 0xfacc15, 0x16a34a, 0x7c3aed]);
    b.add(cyl(0.05, 0.05, 1.7, 0x111827, { x: tx + 1.6, z: -5.2 }, 6), group({ x: tx + 1.6, y: 1.75, z: -5.2 }, cyl(0.18, 0.3, 0.35, mat(0xfff7e0, { emissive: 0xfff1c1, emissiveIntensity: 0.7 }), {}, 12)));
  } else {
    // tatami room on the left: mats, a low table (chabudai), cushions, a sliding paper door
    for (let i = 0; i < 4; i++) b.add(box(2.2, 0.06, 3.2, i % 2 ? 0xc9c08a : 0xd2c993, { x: tx - 2.2 + (i % 2) * 2.2, z: -3.4 + Math.floor(i / 2) * 3.2, shadow: false }));
    for (let i = 0; i < 4; i++) b.add(box(0.05, 0.065, 3.2, 0x3f3f2a, { x: tx - 3.3 + i * 2.2, z: -1.8, shadow: false }));
    b.block(box(1.8, 0.36, 1.1, 0x6b3f1d, { x: tx, z: -1.8, round: 0.05 }), tx, -1.8, 1.8, 1.1);
    b.add(tableSet(tx, 0.36, -1.8, 0x3f6212));
    for (const [dx, dz] of [
      [-1.3, 0],
      [1.3, 0],
      [0, -1.0],
    ] as const)
      b.add(box(0.7, 0.1, 0.7, 0x9f1239, { x: tx + dx, z: -1.8 + dz, round: 0.04 }));
    b.add(box(4.2, 2.6, 0.08, 0xf8f5ec, { x: tx, z: -5.8 }));
    for (let i = 0; i <= 6; i++) b.add(box(0.05, 2.6, 0.1, 0x8b6a4a, { x: tx - 2.1 + i * 0.7, z: -5.76 }));
    for (let r = 1; r < 4; r++) b.add(box(4.2, 0.04, 0.1, 0x8b6a4a, { x: tx, y: r * 0.65, z: -5.76 }));
    b.add(sign(0.7, 1.6, [{ text: '和', size: 0.4, color: '#111827' }], '#f5f0e1', { x: -9.6 + 0.4, y: 1.2, z: -5.78 }));
  }

  // living room in the middle: sofa, low table, TV on a stand
  b.block(box(2.6, 0.5, 0.5, 0x3f3f46, { x: 0.8, z: -5.4 }), 0.8, -5.4, 2.6, 0.5);
  b.add(box(2.2, 1.2, 0.08, 0x111827, { x: 0.8, y: 0.6, z: -5.4, round: 0.02 }), box(2.05, 1.05, 0.02, glow(evening ? 0x93c5fd : 0x7dd3fc, 0.6), { x: 0.8, y: 0.67, z: -5.35, shadow: false }));
  b.block(sofa(0.8, -1.2, 0x64748b, Math.PI, 2.6), 0.8, -1.2, 2.6, 0.9);
  b.block(box(1.4, 0.4, 0.7, 0xa16207, { x: 0.8, z: -3.0, round: 0.04 }), 0.8, -3.0, 1.4, 0.7);
  b.add(box(1.8, 0.02, 1.2, 0xe5e7eb, { x: 0.8, z: -3.0, shadow: false }));
  b.add(clock({ x: 0.8, y: 2.7, z: -5.8 }));
  shelf(b, 3.6, -5.6, 1.6, 1.8, 0xf5f5f4, [0x1d4ed8, 0xdc2626, 0xfacc15, 0x16a34a]);
  // photos on the shelf top
  for (let i = 0; i < 3; i++) b.add(box(0.3, 0.36, 0.04, [0xfef3c7, 0xdbeafe, 0xfce7f3][i], { x: 3.1 + i * 0.5, y: 1.8, z: -5.5 }));

  // kitchen on the right: counter with a sink and stove, fridge, dining table
  b.block(box(4.6, 0.95, 0.7, 0xf5f5f4, { x: 7.0, z: -5.4 }), 7.0, -5.4, 4.6, 0.7);
  b.add(box(4.7, 0.05, 0.75, 0x9ca3af, { x: 7.0, y: 0.95, z: -5.4 }), box(0.8, 0.05, 0.5, 0x6b7280, { x: 6.0, y: 0.98, z: -5.4 }));
  for (const dx of [7.6, 8.2]) b.add(cyl(0.16, 0.16, 0.03, 0x111827, { x: dx, y: 0.98, z: -5.4 }, 12));
  b.add(box(0.6, 0.5, 0.4, 0x1f2937, { x: 7.9, y: 1.05, z: -5.4 }));
  b.block(box(0.9, 2.0, 0.8, 0xe5e7eb, { x: 9.5, z: -5.3, round: 0.04 }), 9.5, -5.3, 0.9, 0.8);
  b.block(box(2.2, 0.74, 1.1, 0xb07a45, { x: 6.4, z: -2.2, round: 0.04 }), 6.4, -2.2, 2.2, 1.1);
  for (const [dx, dz, ry] of [
    [-0.55, -0.85, 0],
    [0.55, -0.85, 0],
    [-0.55, 0.85, Math.PI],
    [0.55, 0.85, Math.PI],
  ] as const)
    b.add(chairAt(6.4 + dx, -2.2 + dz, ry, 0x7c522b));
  // dinner on the table: rice bowls, a pot in the middle
  for (const dx of [-0.6, 0, 0.6]) b.add(cyl(0.11, 0.08, 0.1, 0xf8fafc, { x: 6.4 + dx, y: 0.74, z: -2.5 }, 10));
  b.add(cyl(0.3, 0.25, 0.22, 0x7c2d12, { x: 6.4, y: 0.74, z: -2.0 }, 14));
  b.add(group({ x: 6.4, y: 2.9, z: -2.2 }, cyl(0.35, 0.2, 0.25, mat(0xfff7e0, { emissive: 0xfff1c1, emissiveIntensity: 0.6 }), {}, 14)));

  backWindow(b, -2.2, -6, 2.0, 1.4, evening ? 0x1e293b : 0xcfe9f5, 1.2);
  b.add(bigPlant(-1.6, -4.9), bigPlant(4.8, 4.8));
  roomLight(b, -2, -1, evening ? 0xffd9a8 : 0xfff1d6, evening ? 16 : 12);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds,
    start: { x: 8.2, z: 4.8, facing: Math.PI },
    cameraAhead: 2,
    spots: {
      friend: { x: 2.6, z: 0.4, facing: -0.6 },
      guest: { x: -6.4, z: -0.4, facing: 0 },
      phone: { x: -1.6, z: 1.6, facing: 0.3 },
      host: { x: 7.0, z: -4.5, facing: 0 },
      coworker: { x: 5.4, z: 0.4, facing: 0.4 },
    },
    exit: { x: 8.2, z: 5.3, r: 0.9 },
    env: {
      sky: 0x1f1b17,
      fog: { color: 0x1f1b17, near: 40, far: 90 },
      hemi: { sky: 0xfff3df, ground: 0x8a6a4a, intensity: evening ? 1.35 : 1.55 },
      sun: { color: 0xfff1d6, intensity: 1.5, dir: [-4, 14, 6] },
      exposure: 1.1,
    },
    walkers: [{ look: { shirt: 0xfde047, pants: 0x1d4ed8, hairStyle: 'short', scale: 0.7 }, path: [[-0.6, -4.3], [2.4, -4.3]], speed: 0.6 }],
  };
}

export const buildHomeEvening = () => buildHome(true);
