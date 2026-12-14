// 비행기 안(장거리 국제선 이코노미): 왼쪽이 비행기 앞쪽. 가운데 통로를 따라 3-3 좌석이
// 줄지어 있고, 뒤 벽에는 둥근 창과 짐칸, 왼쪽 끝에는 갤리(승무원 공간)와 문.
import { box, glow, ground, group, sign, type Look } from '../../kit';
import { Builder, type Place, type Walker } from '../../place';

const FRONT = -Math.PI / 2; // facing the front of the plane (-x)
const ROW0 = -9;
const ROWS = 21;
const SEAT_Z = [-2.15, -1.55, -0.95, 0.95, 1.55, 2.15];

function seat(x: number, z: number, color: number) {
  return group(
    { x, z },
    box(0.5, 0.42, 0.52, 0x334155, { y: 0, round: 0.04 }),
    box(0.5, 0.1, 0.52, color, { y: 0.42, round: 0.04 }),
    box(0.12, 0.78, 0.52, color, { x: 0.24, y: 0.5, round: 0.04 }),
    box(0.13, 0.16, 0.4, 0xf8fafc, { x: 0.24, y: 1.14, shadow: false }),
    // the screen on the back of the seat, for the row behind
    box(0.02, 0.2, 0.3, glow(0x60a5fa, 0.5), { x: 0.31, y: 0.86, shadow: false }),
  );
}

export function buildAirplane(): Place {
  const b = new Builder();
  const x1 = -13.4;
  const x2 = 13.4;

  b.add(ground(200, 200, '#0b1220', { y: -0.04 }));
  b.add(ground(x2 - x1 + 0.6, 5.8, '#475569', {}, { size: 0.5, line: '#3f4b5e', jitter: 0.05 }));
  // the aisle carpet
  b.add(box(x2 - x1, 0.015, 0.9, 0x1e3a8a, { x: 0, shadow: false }));

  // Enclose the cabin on both sides at eye level.
  b.block(box(x2 - x1 + 0.6, 2.9, 0.2, 0xe5e7eb, { z: -2.95 }), 0, -2.95, x2 - x1 + 0.6, 0.2);
  b.block(box(x2 - x1 + 0.6, 2.9, 0.2, 0xd1d5db, { z: 2.95 }), 0, 2.95, x2 - x1 + 0.6, 0.2);
  b.block(box(0.2, 2.9, 6.1, 0xd1d5db, { x: x1 - 0.3 }), x1 - 0.3, 0, 0.2, 6.1);
  b.block(box(0.2, 2.9, 6.1, 0xd1d5db, { x: x2 + 0.3 }), x2 + 0.3, 0, 0.2, 6.1);
  b.add(box(x2 - x1 + .6, .1, 6, 0xf8fafc, { y: 2.9 }));
  // overhead bins and the windows under them
  b.add(box(x2 - x1 - 3, 0.5, 0.6, 0xf3f4f6, { x: 1.5, y: 2.1, z: -2.55, round: 0.05 }));
  for (let i = 0; i < ROWS; i++) {
    const x = ROW0 + i;
    b.add(box(0.3, 0.46, 0.03, glow(0xbfdbfe, 0.9), { x, y: 1.15, z: -2.84, round: 0.12, shadow: false }));
    b.add(box(0.02, 0.5, 0.58, 0xd1d5db, { x: x + 0.5, y: 2.1, z: -2.25, shadow: false }));
  }

  // rows of seats, 3 by the windows, 3 on the camera side
  for (let i = 0; i < ROWS; i++) {
    const x = ROW0 + i;
    for (const z of SEAT_Z) b.add(seat(x, z, i < 4 ? 0x1e40af : 0x1d4ed8));
  }
  b.solid(ROW0 + (ROWS - 1) / 2, -1.55, ROWS, 1.85);
  b.solid(ROW0 + (ROWS - 1) / 2, 1.55, ROWS, 1.85);

  // galley and door at the front (left)
  b.block(box(1.0, 1.0, 1.6, 0x9ca3af, { x: -12.8, z: -1.9, round: 0.03 }), -12.8, -1.9, 1.0, 1.6);
  b.add(box(1.0, 0.9, 1.6, 0xcbd5e1, { x: -12.8, y: 1.55, z: -1.9 }));
  b.block(box(0.8, 1.0, 0.5, 0x6b7280, { x: -11.6, z: -2.55, round: 0.03 }), -11.6, -2.55, 0.8, 0.5);
  b.add(box(1.2, 2.2, 0.06, 0xcbd5e1, { x: -12.4, z: 2.86 }), box(0.3, 0.3, 0.02, glow(0xbfdbfe, 0.8), { x: -12.4, y: 1.4, z: 2.82, round: 0.1, shadow: false }));
  b.add(sign(0.9, 0.3, [{ text: 'EXIT', size: 0.6, color: '#ffffff' }], '#b91c1c', { x: -12.4, y: 2.35, z: 2.8, ry: Math.PI }));
  b.add(sign(1.6, 0.4, [{ text: 'Fasten Seat Belt', size: 0.42, color: '#ffffff' }], '#111827', { x: -11.2, y: 2.45, z: -2.84 }));

  // fellow passengers: everyone in their seats (some seats left empty)
  const shirts = [0xf97316, 0x0ea5e9, 0x65a30d, 0xa855f7, 0xf43f5e, 0x334155, 0xfacc15, 0x14b8a6, 0xe5e7eb, 0x78350f];
  const hairs: Look['hairStyle'][] = ['short', 'long', 'bob', 'bun', 'spiky'];
  const walkers: Walker[] = [];
  let n = 0;
  for (let i = 0; i < ROWS; i++) {
    for (let s = 0; s < SEAT_Z.length; s++) {
      n++;
      // Spread passengers over all rows. A few pairs share a row.
      if (s !== (i * 5) % 6 && !(i % 4 === 0 && s === 4)) continue;
      // keep the row where you sit (and your neighbour) free
      if (i === 12 && s < 3) continue;
      const look: Look = { shirt: shirts[n % shirts.length], pants: 0x1f2937, hairStyle: hairs[n % hairs.length], hair: n % 4 ? 0x1c1917 : 0x8b5a2b, scale: 1 };
      walkers.push({ look, seat: .48, path: [[ROW0 + i - 0.05, SEAT_Z[s]]], facing: FRONT });
    }
  }
  // a flight attendant in the galley
  walkers.push({ look: { shirt: 0x1e3a8a, pants: 0x1e3a8a, tie: 0xdc2626, hairStyle: 'bun', hair: 0x1c1917 }, path: [[-12.6, -0.6], [-12.6, 1.6]], speed: 0.5 });

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: x1 + 0.2, z1: -2.6, x2: x2 - 0.2, z2: 2.6 },
    start: { x: -11.4, z: 0.2, facing: Math.PI / 2 },
    cameraAhead: 1,
    spots: {
      // the aisle seat of your row; you sit in the middle seat next to them
      seatmate: { x: ROW0 + 12 - 0.05, z: -0.95, facing: FRONT },
      attendant: { x: -11.8, z: 1.4, facing: 0.6 },
    },
    exit: { x: -12.4, z: 1.6, r: 0.9 },
    env: {
      sky: 0x0b1220,
      fog: { color: 0x0b1220, near: 40, far: 90 },
      hemi: { sky: 0xf8fafc, ground: 0x64748b, intensity: 1.6 },
      sun: { color: 0xffffff, intensity: 1.4, dir: [-3, 14, 6] },
      exposure: 1.1,
    },
    walkers,
  };
}
