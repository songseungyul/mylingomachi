// O'Hare International Airport, departures, morning (Terminal 5):
// airline check-in → TSA security checkpoint (bins, X-ray belt, walk-through arch) → gate M12 → the jet bridge.
import * as THREE from 'three';
import { airplane, bench, box, cyl, glass, glow, ground, group, mat, pottedPlant, sign, suitcase } from '../../kit';
import { Builder, type Place } from '../../place';

const WALL = 0xe7e5e4;
const STEEL = 0x64748b;
const TSA = '#1e3a8a';

function hangingSign(b: Builder, x: number, z: number, w: number, title: string, sub: string, bg: string, y = 3.0, fg = '#ffffff') {
  b.add(sign(w, 0.8, [{ text: title, size: 0.42, color: fg }, { text: sub, size: 0.24, weight: 600, color: fg }], bg, { x, y, z }));
  for (const dx of [-w / 2 + 0.3, w / 2 - 0.3]) b.add(box(0.04, 1.6, 0.04, STEEL, { x: x + dx, y: y + 0.8, z }));
}

function stanchions(b: Builder, x1: number, x2: number, z: number) {
  const n = Math.max(1, Math.round(Math.abs(x2 - x1) / 1.5));
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x2 - x1) * i) / n;
    b.add(cyl(0.05, 0.05, 0.95, 0x9ca3af, { x, z }, 8), cyl(0.18, 0.2, 0.05, 0x6b7280, { x, z }, 12));
    if (i < n) b.add(box(Math.abs(x2 - x1) / n, 0.07, 0.03, 0xb91c1c, { x: x + (x2 - x1) / n / 2, y: 0.82, z, shadow: false }));
  }
}

/** A grey TSA bin (open on top). */
function bin(p: { x?: number; y?: number; z?: number } = {}): THREE.Group {
  const c = 0x9ca3af;
  return group(p, box(0.62, 0.04, 0.44, c), box(0.62, 0.16, 0.04, c, { z: -0.2 }), box(0.62, 0.16, 0.04, c, { z: 0.2 }), box(0.04, 0.16, 0.44, c, { x: -0.29 }), box(0.04, 0.16, 0.44, c, { x: 0.29 }));
}

export function buildOhareDeparture(): Place {
  const b = new Builder();

  // outside: the apron with a plane at the gate; the terminal floor (tiles landside, carpet airside)
  b.add(ground(240, 240, '#9aa3ad', { y: -0.03 }));
  b.add(ground(19.5, 20, '#eceae6', { x: -8.25, z: -0.6 }, { size: 1.5, line: '#d6d2cb', jitter: 0.03 }));
  b.add(ground(17, 20, '#62769a', { x: 9.5, z: -0.6 }, { size: 0.5, line: '#586b8e', jitter: 0.06 }));
  // our plane waiting at the gate, the jet bridge reaching its front door
  const plane = airplane({ x: 8.6, z: -17.6 });
  plane.scale.setScalar(0.9);
  plane.add(box(0.5, 0.3, 1.9, 0x1e293b, { x: 7.7, y: 2.75, shadow: false })); // cockpit windows
  b.add(plane, airplane({ x: -30, z: -34, ry: 0.5 }));
  b.add(box(2.4, 2.4, 5.6, 0xd4d4d8, { x: 15.6, y: 1.4, z: -13.2, round: 0.1 }), box(2.6, 0.2, 5.8, STEEL, { x: 15.6, y: 3.8, z: -13.2 }));
  b.add(cyl(0.25, 0.3, 1.4, 0x475569, { x: 15.6, z: -14.6 }, 8), box(1.2, 0.6, 0.8, 0x334155, { x: 15.6, y: 0.2, z: -14.6 }));
  for (let x = -14; x < 18; x += 4) b.add(box(2, 0.02, 0.15, 0xfacc15, { x, z: -26, shadow: false }));

  // back wall: landside wall with the departures board, airside a big window onto the apron
  b.block(box(19.5, 5, 0.4, WALL, { x: -8.25, z: -10.2 }), -8.25, -10.2, 19.5, 0.6);
  b.add(sign(7, 2.0, [
    { text: 'DEPARTURES', size: 0.17, color: '#facc15' },
    { text: 'Seoul/Incheon      M12    On Time', size: 0.12, weight: 600 },
    { text: 'Tokyo/Haneda       M9     On Time', size: 0.12, weight: 600 },
    { text: 'Frankfurt          M14    On Time', size: 0.12, weight: 600 },
    { text: 'London/Heathrow    M18    Delayed', size: 0.12, weight: 600, color: '#fca5a5' },
  ], '#0f172a', { x: -11.5, y: 2.5, z: -9.95 }));
  b.add(sign(3.4, 0.8, [{ text: 'Departures', size: 0.62 }], '#334155', { x: -3.2, y: 3.4, z: -9.95 }));
  b.block(box(17, 5, 0.12, glass(0xbfdbfe, 0.35), { x: 9.5, z: -10.2, shadow: false }), 9.5, -10.2, 17, 0.6);
  for (let x = 1.5; x <= 18; x += 2.5) b.add(box(0.18, 5, 0.3, STEEL, { x, z: -10.2 }));
  b.add(box(17.2, 0.3, 0.5, STEEL, { y: 5, z: -10.2, x: 9.5 }), box(17.2, 0.2, 0.4, STEEL, { x: 9.5, z: -10.2 }));
  b.block(box(0.4, 5, 20, WALL, { x: -17.3, z: -0.6 }), -17.3, -0.6, 0.6, 20);
  b.block(box(0.4, 5, 20, WALL, { x: 18.2, z: -0.6 }), 18.2, -0.6, 0.6, 20);

  // 1. airline check-in counters
  b.block(box(11.4, 3.6, 0.3, 0x1e3a8a, { x: -11.3, z: -7.7 }), -11.3, -7.7, 11.4, 0.4);
  b.add(sign(5.2, 0.7, [{ text: 'International Check-in', size: 0.5 }, { text: 'Bag Drop  ·  Boarding Passes', size: 0.26, weight: 600 }], '#1e40af', { x: -11.3, y: 2.65, z: -7.5 }));
  [-15, -11.5, -8].forEach((x, i) => {
    b.block(box(1.9, 1.05, 0.8, 0xe2e8f0, { x, z: -5.6, round: 0.05 }), x, -5.6, 1.9, 0.8);
    b.add(box(2.0, 0.07, 0.95, 0x1e40af, { x, y: 1.05, z: -5.6 }));
    b.add(box(0.5, 0.36, 0.05, 0x111827, { x: x + 0.3, y: 1.12, z: -5.8 }), box(0.45, 0.3, 0.02, glow(0x93c5fd, 0.6), { x: x + 0.3, y: 1.15, z: -5.83, shadow: false }));
    b.add(sign(1.2, 0.5, [{ text: String(i + 1), size: 0.5, color: '#facc15' }, { text: 'Seoul', size: 0.26, weight: 600 }], '#0f172a', { x, y: 1.1, z: -7.5 }));
    // bag scale and belt next to each counter
    b.block(box(1.0, 0.3, 0.9, 0x475569, { x: x + 1.45, z: -5.8 }), x + 1.45, -5.8, 1.0, 0.9);
    b.add(box(0.9, 0.04, 0.8, 0x111827, { x: x + 1.45, y: 0.3, z: -5.8, shadow: false }));
  });
  b.add(group({ x: -6.6, y: 0.34, z: -5.8 }, suitcase(0x0f766e)));
  stanchions(b, -16.2, -6.8, -3.6);
  stanchions(b, -16.2, -10.4, -2.0);

  // 2. TSA security checkpoint: a glass line between landside and airside, one way through
  b.block(box(0.12, 2.6, 6.8, glass(0xdbeafe, 0.4), { x: 1.0, z: -6.6, shadow: false }), 1.0, -6.6, 0.3, 6.8);
  b.block(box(0.12, 2.6, 5.0, glass(0xdbeafe, 0.4), { x: 1.0, z: 5.0, shadow: false }), 1.0, 5.0, 0.3, 5.0);
  b.block(box(0.12, 2.0, 1.6, glass(0xdbeafe, 0.4), { x: 1.0, z: 1.75, shadow: false }), 1.0, 1.75, 0.3, 1.6);
  for (const z of [-10, -3.2, 2.5, 7.5]) b.add(box(0.14, 2.6, 0.14, STEEL, { x: 1.0, z }));
  hangingSign(b, -1.2, -4.6, 5.2, 'TSA Security Checkpoint', 'Have your ID and boarding pass ready', TSA, 3.0);
  // bins table, the belt, the X-ray tunnel
  b.block(box(1.6, 0.8, 0.8, 0x94a3b8, { x: -4.9, z: -2.2 }), -4.9, -2.2, 1.6, 0.8);
  for (let i = 0; i < 4; i++) b.add(bin({ x: -5.2, y: 0.8 + i * 0.07, z: -2.2 }));
  b.add(bin({ x: -4.5, y: 0.8, z: -2.2 }));
  b.block(box(7.4, 0.72, 0.8, 0x475569, { x: -0.3, z: -2.2 }), -0.3, -2.2, 7.4, 0.8);
  b.add(box(7.4, 0.04, 0.7, 0x111827, { x: -0.3, y: 0.72, z: -2.2, shadow: false }));
  b.add(box(1.8, 1.7, 1.1, 0xcbd5e1, { x: -0.6, z: -2.2, round: 0.08 }));
  b.add(box(1.0, 0.55, 1.12, 0x111827, { x: -0.6, y: 0.75, z: -2.2, shadow: false }));
  b.add(sign(1.1, 0.3, [{ text: 'X-RAY', size: 0.7 }], TSA, { x: -0.6, y: 1.25, z: -1.6 }));
  b.add(box(0.7, 0.5, 0.5, 0x111827, { x: 0.55, y: 0.72, z: -3.0 }), box(0.6, 0.4, 0.02, glow(0x60a5fa, 0.6), { x: 0.55, y: 0.95, z: -2.74, shadow: false })); // screener's monitor
  // walk-through metal detector
  b.block(box(0.3, 2.2, 0.5, 0x94a3b8, { x: 1.0, z: -1.05, round: 0.04 }), 1.0, -1.3, 0.3, 1.0);
  b.add(box(0.2, 0.9, 0.5, 0x94a3b8, { x: 1.0, z: -1.55 }));
  b.block(box(0.3, 2.2, 0.3, 0x94a3b8, { x: 1.0, z: 0.85, round: 0.04 }), 1.0, 0.85, 0.3, 0.3);
  b.add(box(0.4, 0.34, 2.4, 0x1e3a8a, { x: 1.0, y: 2.2, z: -0.1, round: 0.05 }));
  b.add(box(0.06, 0.12, 0.3, glow(0x22c55e, 1.2), { x: 1.0, y: 2.3, z: 0.1, shadow: false }));
  b.add(sign(1.5, 0.55, [{ text: 'Shoes · Belts · Laptops', size: 0.3, color: '#111827' }, { text: 'in the bins, please', size: 0.24, weight: 600, color: '#334155' }], '#f8fafc', { x: -4.9, y: 0.95, z: -3.0 }));
  // after the belt: a bench to put shoes back on
  b.block(bench({ x: 4.6, z: -3.2 }, 0x94a3b8, 2.4), 4.6, -3.2, 2.4, 0.6);
  for (let i = 0; i < 3; i++) b.add(bin({ x: 3.5 - i * 0.05, y: 0.1 + i * 0.07, z: -1.4 }));
  const belt = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const g = bin();
    if (i % 2 === 0) g.add(box(0.4, 0.06, 0.3, [0x334155, 0x111827, 0x9f1239][i % 3], { y: 0.04, shadow: false }));
    belt.add(g);
  }
  b.add(belt);

  // 3. gate M12: seats facing the window, the podium, the jet bridge door
  hangingSign(b, 9.5, -8.4, 3.2, 'Gate M12', 'Seoul/Incheon', '#0f172a', 3.4, '#facc15');
  b.block(box(2.4, 1.1, 0.8, 0x1e40af, { x: 11, z: -6.0, round: 0.06 }), 11, -6.0, 2.4, 0.8);
  b.add(box(2.6, 0.07, 0.95, 0xe2e8f0, { x: 11, y: 1.1, z: -6.0 }));
  b.add(box(0.45, 0.3, 0.04, glow(0x93c5fd, 0.6), { x: 11.5, y: 1.2, z: -6.2, shadow: false }));
  b.add(cyl(0.05, 0.05, 2.4, STEEL, { x: 9.3, z: -7.6 }, 6), cyl(0.05, 0.05, 2.4, STEEL, { x: 12.7, z: -7.6 }, 6));
  b.add(sign(3.4, 1.0, [{ text: 'M12   Seoul/Incheon', size: 0.3, color: '#facc15' }, { text: 'Boarding  Group 1-3', size: 0.28, weight: 700, color: '#4ade80' }], '#0f172a', { x: 11, y: 2.4, z: -7.6 }));
  b.block(box(1.8, 2.6, 0.2, 0x475569, { x: 15.6, z: -9.9 }), 15.6, -9.9, 1.8, 0.4);
  b.add(box(1.2, 2.3, 0.05, mat(0xcbd5e1, { metal: 0.6, rough: 0.3 }), { x: 15.6, z: -9.77 }));
  b.add(sign(1.8, 0.5, [{ text: 'Boarding  →', size: 0.6, color: '#111827' }], '#4ade80', { x: 15.6, y: 2.7, z: -9.75 }));
  for (const [x, z, ry] of [[6.2, -0.2, Math.PI], [12.2, -0.2, Math.PI], [6.2, 0.5, 0], [12.2, 0.5, 0], [6.2, 3.6, Math.PI], [12.2, 3.6, Math.PI], [6.2, 4.3, 0], [12.2, 4.3, 0]] as const)
    b.add(bench({ x, z, ry }, 0x334155, 3.6));
  for (const x of [6.2, 12.2]) b.solid(x, 0.15, 3.6, 1.3).solid(x, 3.95, 3.6, 1.3);
  b.add(box(0.5, 1.1, 0.5, 0x111827, { x: 9.2, z: 0.15 }), box(0.4, 0.2, 0.02, glow(0x22c55e, 0.8), { x: 9.2, y: 0.8, z: 0.41, shadow: false })); // charging station
  b.solid(9.2, 0.15, 0.5, 0.5);
  b.add(group({ x: 7.8, z: 1.4 }, suitcase(0xdc2626)), group({ x: 13.4, z: -1.0 }, suitcase(0x0ea5e9)));

  // plants and columns
  for (const [x, z] of [[-16.4, 6.6], [-16.4, -9.2], [-0.6, 6.8], [2.0, 6.8], [17.2, 6.8], [2.2, -9.2]] as const) b.block(pottedPlant({ x, z }), x, z, 0.7, 0.7);

  // bins riding the belt through the X-ray
  const beltAt = (u: number) => -3.7 + (((u % 1) + 1) % 1) * 7.0;

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -16.9, z1: -9.7, x2: 17.8, z2: 7.4 },
    start: { x: -11.5, z: 3.2, facing: Math.PI },
    cameraAhead: 4.2,
    spots: {
      checkin: { x: -11.5, z: -6.6, facing: 0 },
      security: { x: 0.1, z: 1.8, facing: -Math.PI / 2 },
      gate: { x: 11, z: -6.9, facing: 0 },
    },
    exit: { x: 15.6, z: -8.9, r: 1.0 },
    env: {
      sky: 0xd6ecff,
      fog: { color: 0xd6ecff, near: 45, far: 120 },
      hemi: { sky: 0xeaf4ff, ground: 0xe7e5e4, intensity: 1.5 },
      sun: { color: 0xfff6e6, intensity: 2.5, dir: [8, 13, 9] },
    },
    walkers: [
      { look: { shirt: 0x1e40af, pants: 0x1e293b, tie: 0xdc2626, skin: 0xc68642, hairStyle: 'short', hair: 0x1c1917 }, path: [[-15, -6.6]], facing: 0 },
      { look: { shirt: 0x1e40af, pants: 0x1e293b, tie: 0xdc2626, skin: 0xffdbac, hairStyle: 'bob', hair: 0xd6a35a }, path: [[-8, -6.6]], facing: 0 },
      { look: { shirt: 0x7c3aed, pants: 0x1f2937, skin: 0x8d5524, hairStyle: 'long', hair: 0x1c1917 }, path: [[-8, -4.6]], facing: Math.PI, suitcase: 0xf59e0b },
      { look: { shirt: 0xe2e8f0, pants: 0x1e293b, tie: 0x0f172a, skin: 0xe0ac69, hairStyle: 'bun', hair: 0x2b1a12 }, path: [[-2.6, -3.2]], facing: 0 },
      { look: { shirt: 0x16a34a, pants: 0x334155, skin: 0xf3cfb3, hairStyle: 'spiky', hair: 0x8b5a2b, backpack: 0x1e3a8a }, path: [[-3.2, -1.2]], facing: Math.PI / 2 },
      { look: { shirt: 0xf8fafc, pants: 0x111827, tie: 0x111827, skin: 0xffdbac, hat: { color: 0x111827, kind: 'officer' } }, path: [[3.8, 6.0], [16.6, 6.0], [16.6, -2.4], [3.8, -2.4]], suitcase: 0x111827, speed: 1.0 },
      { look: { shirt: 0xf97316, pants: 0x1e3a8a, skin: 0xc68642, hairStyle: 'short' }, path: [[7.6, -8.8]], facing: Math.PI },
      { look: { shirt: 0xec4899, pants: 0x334155, skin: 0xe0ac69, hairStyle: 'bob', hair: 0x1c1917 }, path: [[-14.6, 5.8], [-3.4, 5.8]], suitcase: 0x6366f1 },
    ],
    update: (t) => {
      belt.children.forEach((g, i) => {
        g.position.set(beltAt(t * 0.06 + i / belt.children.length), 0.74, -2.2);
      });
    },
  };
}
