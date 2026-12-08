// Hyatt Regency McCormick Place, the lobby in the evening: check in at the front desk →
// ask the concierge about the city → a drink at the lobby café → the elevators up to the room.
// Warm lamps inside, a dark blue sky and the lit skyline in the windows, a corridor to the convention center.
import * as THREE from 'three';
import { box, cyl, glass, glow, ground, group, mat, pottedPlant, sign, suitcase } from '../../kit';
import { Builder, type Place } from '../../place';

const WOOD = 0x6b4226;
const WALL = 0xe8dccb;
const BRONZE = 0x8a6a3f;
const FONT = '"Segoe UI","Helvetica Neue",Arial,sans-serif';

/** The view out of the windows: night sky over the lit skyline (unlit, so it glows). */
function nightWindow(w: number, h: number): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * h) / w);
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, c.height);
  sky.addColorStop(0, '#0b1433');
  sky.addColorStop(0.7, '#1e3a8a');
  sky.addColorStop(1, '#3b5bb5');
  g.fillStyle = sky;
  g.fillRect(0, 0, c.width, c.height);
  const rnd = (i: number) => ((Math.sin(i * 91.17) * 43758.5453) % 1 + 1) % 1;
  for (let i = 0; i < 40; i++) g.fillRect(rnd(i) * c.width, rnd(i + 99) * c.height * 0.4, 2, 2); // a few stars
  let x = 0;
  for (let i = 0; x < c.width; i++) {
    const bw = 40 + rnd(i * 2) * 60;
    const bh = c.height * (0.25 + rnd(i * 3 + 1) * 0.45);
    g.fillStyle = '#0a1024';
    g.fillRect(x, c.height - bh, bw - 6, bh);
    g.fillStyle = '#fcd34d';
    for (let wy = c.height - bh + 8; wy < c.height - 6; wy += 12)
      for (let wx = x + 5; wx < x + bw - 12; wx += 10) if (rnd(wx * 7 + wy) > 0.55) g.fillRect(wx, wy, 4, 5);
    x += bw;
  }
  g.fillStyle = '#ef4444';
  for (let i = 0; i < 5; i++) g.fillRect(rnd(i + 50) * c.width, c.height * 0.3 + rnd(i + 60) * 40, 4, 4); // aircraft lights on tops
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}

/** Gold letters on a dark wood band (the hotel's name over the front desk). */
function nameBoard(w: number, h: number, text: string, sub: string): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * h) / w);
  const g = c.getContext('2d')!;
  g.fillStyle = '#3b2414';
  g.fillRect(0, 0, c.width, c.height);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#e9c46a';
  g.font = `600 ${c.height * 0.36}px ${FONT}`;
  g.fillText(text, c.width / 2, c.height * 0.38);
  g.font = `500 ${c.height * 0.2}px ${FONT}`;
  g.fillText(sub, c.width / 2, c.height * 0.75);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}

function sofa(color: number, p: { x: number; z: number; ry?: number }, len = 2.4): THREE.Group {
  return group(
    { x: p.x, z: p.z, ry: p.ry },
    box(len, 0.42, 0.95, color, { round: 0.1 }),
    box(len, 0.6, 0.25, color, { y: 0.35, z: -0.36, round: 0.1 }),
    box(0.22, 0.62, 0.95, color, { x: -len / 2 + 0.11, round: 0.08 }),
    box(0.22, 0.62, 0.95, color, { x: len / 2 - 0.11, round: 0.08 }),
    box(0.4, 0.4, 0.14, 0xe9c46a, { x: -len / 2 + 0.5, y: 0.42, z: -0.18, round: 0.06 }),
  );
}

function floorLamp(x: number, z: number): THREE.Group {
  return group({ x, z }, cyl(0.2, 0.22, 0.05, BRONZE, {}, 12), cyl(0.03, 0.03, 1.6, BRONZE, {}, 6), cyl(0.2, 0.3, 0.4, glow(0xffe1a8, 0.9), { y: 1.5 }, 14));
}

function cafeTable(x: number, z: number): THREE.Group {
  const g = group({ x, z }, cyl(0.4, 0.4, 0.05, 0xf5f5f4, { y: 0.74 }, 16), cyl(0.05, 0.05, 0.74, 0x1f2937, {}, 8), cyl(0.25, 0.25, 0.04, 0x1f2937, {}, 12));
  for (const s of [-1, 1]) g.add(box(0.42, 0.06, 0.42, 0x15803d, { x: 0.65 * s, y: 0.45, round: 0.03 }), box(0.06, 0.45, 0.42, 0x1f2937, { x: 0.65 * s + 0.2 * s, y: 0.45 }), cyl(0.03, 0.03, 0.45, 0x1f2937, { x: 0.65 * s }, 6));
  g.add(cyl(0.05, 0.04, 0.1, 0xf8fafc, { x: 0.12, y: 0.79 }, 8));
  return g;
}

export function buildHyatt(): Place {
  const b = new Builder();

  b.add(ground(200, 200, '#0f1424', { y: -0.04 }));
  b.add(ground(29.6, 16.6, '#e4dccf', { z: -0.7 }, { size: 1.2, line: '#cbbfa9', jitter: 0.04 }));
  b.add(box(9, 0.02, 5.4, 0x7f1d1d, { x: -2, z: 2.6, shadow: false }), box(8.6, 0.025, 5.0, 0x9a3412, { x: -2, z: 2.6, shadow: false })); // rug
  b.add(box(5, 0.02, 2.2, 0x1e3a8a, { x: -12.2, z: -1, shadow: false })); // runner to the corridor

  // back wall: the big windows (concierge side), wood behind the front desk, the elevator bank
  b.block(box(29.6, 5, 0.4, WALL, { z: -9.2 }), 0, -9.2, 29.6, 0.6);
  const view = nightWindow(6.6, 3.8);
  view.position.set(-11.3, 2.4, -8.98);
  b.add(view);
  for (let x = -14.6; x <= -7.9; x += 1.65) b.add(box(0.12, 3.8, 0.12, 0x1f2937, { x, y: 0.5, z: -8.95 }));
  b.add(box(6.8, 0.14, 0.2, 0x1f2937, { x: -11.3, y: 4.3, z: -8.95 }), box(6.8, 0.5, 0.2, 0x3b2414, { x: -11.3, z: -8.95 }));
  // front desk backdrop
  b.block(box(7.2, 4, 0.3, WOOD, { x: -4.5, z: -7.6 }), -4.5, -7.6, 7.2, 0.4);
  for (let x = -7.8; x <= -1.2; x += 0.6) b.add(box(0.05, 4, 0.04, 0x4a2c17, { x, z: -7.44 }));
  const name = nameBoard(6.2, 1.0, 'Hyatt Regency McCormick Place', 'CHICAGO');
  name.position.set(-4.5, 3.0, -7.42);
  b.add(name);
  for (const x of [-8.0, -1.0]) b.block(box(0.3, 4, 1.6, WOOD, { x, z: -8.4 }), x, -8.4, 0.3, 1.6);

  // 1. front desk
  b.block(box(5.6, 1.1, 1.0, 0x3b2414, { x: -4.5, z: -5.6, round: 0.04 }), -4.5, -5.6, 5.6, 1.0);
  b.add(box(5.8, 0.08, 1.2, 0xf1ead9, { x: -4.5, y: 1.1, z: -5.6 }));
  b.add(box(5.6, 0.12, 0.04, glow(0xffc46b, 0.8), { x: -4.5, y: 0.1, z: -5.08, shadow: false }));
  for (const x of [-6.4, -4.5, -2.6]) {
    b.add(box(0.55, 0.36, 0.05, 0x111827, { x, y: 1.25, z: -5.75 }), box(0.5, 0.31, 0.02, glow(0x93c5fd, 0.5), { x, y: 1.28, z: -5.78, shadow: false }));
    b.add(box(0.06, 0.15, 0.06, 0x111827, { x, y: 1.14, z: -5.75 }));
  }
  b.add(sign(1.4, 0.4, [{ text: 'Front Desk', size: 0.6, color: '#3b2414' }], '#e9c46a', { x: -4.5, y: 0.45, z: -5.08 }));
  b.add(cyl(0.12, 0.12, 0.04, 0xe9c46a, { x: -3.5, y: 1.14, z: -5.3 }, 10), cyl(0.05, 0.12, 0.08, 0xe9c46a, { x: -3.5, y: 1.18, z: -5.3 }, 10)); // bell
  for (const x of [-6.4, -2.6]) b.add(cyl(0.01, 0.01, 1.2, 0x111827, { x, y: 3.0, z: -5.6 }, 4), cyl(0.12, 0.22, 0.32, glow(0xffd28a, 1.1), { x, y: 2.7, z: -5.6 }, 12));

  // 2. concierge podium in front of the windows
  b.block(box(2.2, 1.1, 0.8, 0x3b2414, { x: -10.8, z: -3.2, round: 0.04 }), -10.8, -3.2, 2.2, 0.8);
  b.add(box(2.4, 0.07, 1.0, 0xf1ead9, { x: -10.8, y: 1.1, z: -3.2 }));
  b.add(sign(1.6, 0.42, [{ text: 'Concierge', size: 0.62, color: '#3b2414' }], '#e9c46a', { x: -10.8, y: 0.5, z: -2.78 }));
  b.add(box(0.5, 0.02, 0.35, 0xf8fafc, { x: -10.4, y: 1.18, z: -3.2, shadow: false })); // city map
  b.add(group({ x: -12.8, z: -3.6 }, box(0.6, 1.4, 0.3, WOOD), ...[0, 1, 2].map((i) => box(0.5, 0.3, 0.04, [0x0ea5e9, 0xf59e0b, 0x16a34a][i], { y: 0.4 + i * 0.36, z: 0.16, shadow: false }))));
  b.solid(-12.8, -3.6, 0.6, 0.3);

  // 3. elevator bank: the way up to the room
  b.add(box(8.6, 4.4, 0.2, 0x3b2414, { x: 5.6, z: -9.0 }));
  for (const x of [3.3, 5.6, 7.9]) {
    b.add(box(1.7, 2.7, 0.12, BRONZE, { x, z: -8.88 }));
    b.add(box(0.7, 2.5, 0.06, mat(0xc9ccd2, { metal: 0.7, rough: 0.3 }), { x: x - 0.36, z: -8.8 }), box(0.7, 2.5, 0.06, mat(0xc9ccd2, { metal: 0.7, rough: 0.3 }), { x: x + 0.36, z: -8.8 }));
    b.add(box(0.5, 0.22, 0.04, glow(0xf59e0b, 0.9), { x, y: 2.85, z: -8.85, shadow: false }));
    b.add(box(0.12, 0.3, 0.04, 0x1f2937, { x: x + 1.0, y: 1.05, z: -8.85 }), box(0.06, 0.06, 0.02, glow(0xfef3c7, 1.5), { x: x + 1.0, y: 1.12, z: -8.82, shadow: false }));
  }
  b.add(sign(3.2, 0.55, [{ text: 'Elevators  ·  Guest Rooms', size: 0.5, color: '#3b2414' }], '#e9c46a', { x: 5.6, y: 3.3, z: -8.85 }));
  b.block(pottedPlant({ x: 0.15, z: -8.3 }), 0.15, -8.3, 0.7, 0.7);

  // 4. lobby café on the right
  b.block(box(0.3, 4, 3.0, WALL, { x: 9.6, z: -7.6 }), 9.6, -7.6, 0.3, 3.0);
  b.block(box(5, 4, 0.3, 0x14532d, { x: 12.1, z: -6.2 }), 12.1, -6.2, 5, 0.4);
  b.add(sign(3.6, 1.3, [
    { text: 'Café', size: 0.3, color: '#fef3c7' },
    { text: 'Latte 5.75   ·   Cappuccino 5.50', size: 0.15, weight: 600 },
    { text: 'Drip Coffee 3.95   ·   Tea 3.50', size: 0.15, weight: 600 },
    { text: 'Croissant 4.25   ·   Muffin 3.95', size: 0.15, weight: 600 },
  ], '#1c1917', { x: 12.1, y: 2.0, z: -6.0 }));
  b.add(box(4.4, 0.05, 0.3, 0x4a2c17, { x: 12.1, y: 1.5, z: -5.9 }));
  for (let i = 0; i < 8; i++) b.add(cyl(0.06, 0.05, 0.14, [0xf8fafc, 0x15803d][i % 2], { x: 10.3 + i * 0.5, y: 1.55, z: -5.9 }, 8));
  b.block(box(4.6, 1.05, 0.9, 0x14532d, { x: 12.1, z: -3.6, round: 0.04 }), 12.1, -3.6, 4.6, 0.9);
  b.add(box(4.8, 0.07, 1.05, 0xd6d3d1, { x: 12.1, y: 1.05, z: -3.6 }));
  b.add(box(0.7, 0.55, 0.5, mat(0xc0c4ca, { metal: 0.7, rough: 0.3 }), { x: 13.6, y: 1.1, z: -3.75 })); // espresso machine
  b.add(box(1.3, 0.42, 0.6, glass(0xfef3c7, 0.4), { x: 10.8, y: 1.1, z: -3.55, shadow: false }));
  for (let i = 0; i < 4; i++) b.add(ball2(10.35 + i * 0.3, 1.2, -3.55));
  b.add(sign(1.4, 0.5, [{ text: 'Café', size: 0.7, color: '#fef3c7' }], '#14532d', { x: 12.1, y: 0.35, z: -3.12 }));
  for (const [x, z] of [[10.6, 0.6], [13.4, 0.6], [12, 3.6]] as const) b.block(cafeTable(x, z), x, z, 2.0, 0.9);

  // lobby seats: two sofas around a low table, lamps and plants
  b.block(sofa(0x1e3a5f, { x: -2, z: 0.7 }), -2, 0.7, 2.4, 1.0);
  b.block(sofa(0x1e3a5f, { x: -2, z: 4.5, ry: Math.PI }), -2, 4.5, 2.4, 1.0);
  b.block(sofa(0x9a3412, { x: -5.4, z: 2.6, ry: Math.PI / 2 }, 1.2), -5.4, 2.6, 1.0, 1.2);
  b.block(group({ x: -2, z: 2.6 }, box(1.8, 0.4, 0.9, 0x3b2414, { round: 0.04 }), box(1.9, 0.04, 1.0, glass(0xe0f2fe, 0.6), { y: 0.4 }), cyl(0.1, 0.08, 0.2, 0xf8fafc, { x: 0.4, y: 0.44 }, 10)), -2, 2.6, 1.8, 0.9);
  for (const [x, z] of [[-4.6, 0.5], [0.6, 4.7]] as const) b.block(floorLamp(x, z), x, z, 0.4, 0.4);
  for (const [x, z] of [[-14, -7.9], [-14, 6.8], [9.2, -5.6], [14, 6.8], [1.2, 0.2], [-8.6, -6.6]] as const) b.block(pottedPlant({ x, z }), x, z, 0.7, 0.7);
  b.add(sign(1.4, 1.6, [{ text: 'Welcome', size: 0.18, color: '#0f766e' }, { text: 'HIMSS27', size: 0.24, color: '#111827' }, { text: 'Attendees', size: 0.16, color: '#0f766e' }, { text: '← Registration at', size: 0.12, weight: 600, color: '#334155' }, { text: 'McCormick Place', size: 0.12, weight: 600, color: '#334155' }], '#f8fafc', { x: -8.0, y: 0.3, z: 0.9 }));
  b.add(cyl(0.03, 0.03, 0.3, BRONZE, { x: -8.0, z: 0.88 }, 6));
  b.solid(-8.0, 0.9, 1.4, 0.3);
  // a brass bellhop cart by the entrance
  b.block(group({ x: 4.2, z: 5.6 }, box(1.4, 0.08, 0.7, 0x7f1d1d, { y: 0.2 }), cyl(0.03, 0.03, 1.7, 0xd4a017, { x: -0.65, y: 0.2 }, 6), cyl(0.03, 0.03, 1.7, 0xd4a017, { x: 0.65, y: 0.2 }, 6), box(1.36, 0.05, 0.05, 0xd4a017, { y: 1.9 }), suitcase(0x111827, { x: -0.3, y: 0.24 }), suitcase(0x7c3aed, { x: 0.25, y: 0.24 })), 4.2, 5.6, 1.5, 0.8);

  // right wall with tall dark windows
  b.block(box(0.4, 4, 16.8, WALL, { x: 14.95, z: -0.8 }), 14.95, -0.8, 0.6, 16.8);
  for (const z of [-2.2, 1.6, 5.4]) b.add(box(0.06, 3.0, 2.6, glass(0x1e3a8a, 0.85), { x: 14.72, y: 0.5, z, shadow: false }));

  // left: the corridor to McCormick Place
  b.block(box(0.4, 4, 4.4, WALL, { x: -14.8, z: -5.3 }), -14.8, -5.3, 0.6, 4.4);
  b.block(box(0.4, 4, 6.4, WALL, { x: -14.8, z: 4.4 }), -14.8, 4.4, 0.6, 6.4);
  b.add(ground(8, 4, '#cbbfa9', { x: -19, z: -1.1 }), box(8, 0.02, 2.0, 0x1e3a8a, { x: -19, z: -1.1, shadow: false }));
  b.add(box(8, 3, 0.2, WALL, { x: -19, z: -3.2 }), box(8, 3, 0.2, WALL, { x: -19, z: 1.0 }));
  b.add(box(8.2, 0.25, 4.6, 0xbfb29c, { x: -19.1, y: 3, z: -1.1 }), box(0.3, 0.3, 4.6, BRONZE, { x: -15.0, y: 3, z: -1.1 })); // the covered walkway
  b.add(sign(3.2, 0.9, [{ text: '← McCormick Place', size: 0.42 }, { text: 'Convention Center  ·  Skybridge', size: 0.24, weight: 600 }], '#0f766e', { x: -12.6, y: 1.3, z: 1.9 }));
  for (const x of [-13.9, -11.3]) b.block(box(0.08, 1.3, 0.08, BRONZE, { x, z: 1.9 }), x, 1.9, 0.12, 0.12);

  // front: the entrance mat, then the sidewalk and the street at night
  b.add(box(3.2, 0.02, 1.4, 0x3b2414, { x: -2, z: 6.9, shadow: false }), box(29.6, 0.06, 0.2, 0xd4a017, { z: 7.6, shadow: false }));
  b.add(ground(60, 8, '#565c69', { z: 11.6 }, { size: 1, line: '#474c57' }), ground(60, 12, '#1c1f26', { z: 21.6 }));
  b.add(box(30, 0.2, 0.3, 0x9ca3af, { z: 15.6 }));
  for (const x of [-5.2, 1.2]) b.add(pottedPlant({ x, z: 8.6 }));

  // warm light pools
  for (const [x, z, i] of [[-4.5, -3.6, 10], [-10.8, -1.5, 7], [-2, 2.6, 9], [12, -1.5, 9], [5.6, -6.2, 7]] as const) {
    const l = new THREE.PointLight(0xffc98a, i, 11, 1.4);
    l.position.set(x, 3.2, z);
    b.add(l);
  }

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -14.5, z1: -8.8, x2: 14.6, z2: 7.4 },
    start: { x: -3.4, z: 5.6, facing: Math.PI },
    cameraAhead: 4.2,
    spots: {
      front: { x: -4.5, z: -6.6, facing: 0 },
      concierge: { x: -10.8, z: -4.1, facing: 0 },
      cafe: { x: 12.1, z: -4.6, facing: 0 },
    },
    exit: { x: 5.6, z: -7.9, r: 1.1 },
    env: {
      sky: 0x0b1433,
      fog: { color: 0x0b1433, near: 45, far: 100 },
      hemi: { sky: 0xffe9c7, ground: 0x6b5440, intensity: 1.35 },
      sun: { color: 0xffe2b0, intensity: 1.5, dir: [-4, 14, 7] },
      exposure: 1.1,
    },
    walkers: [
      { look: { shirt: 0x111827, pants: 0x111827, tie: 0xb91c1c, skin: 0xc68642, hairStyle: 'short', hair: 0x1c1917 }, path: [[-6.6, -6.6]], facing: 0 },
      { look: { shirt: 0xf8fafc, pants: 0x334155, skin: 0xf3cfb3, hairStyle: 'long', hair: 0x8b5a2b }, path: [[-6.4, -4.5]], facing: Math.PI, suitcase: 0x0ea5e9 },
      { look: { shirt: 0x7f1d1d, pants: 0x111827, skin: 0x8d5524, hat: { color: 0x7f1d1d, kind: 'officer' } }, path: [[5.6, 5.9]], facing: -Math.PI / 2 },
      { look: { shirt: 0x334155, pants: 0x1f2937, tie: 0x0e7490, skin: 0xffdbac, hairStyle: 'short', hair: 0x6b7280, glasses: true }, path: [[0.4, 2.2]], facing: -Math.PI / 2 },
      { look: { shirt: 0xbe185d, pants: 0x1e293b, skin: 0xe0ac69, hairStyle: 'bob', hair: 0x1c1917 }, path: [[13.4, 1.5]], facing: Math.PI },
      { look: { shirt: 0x0d9488, pants: 0x1f2937, skin: 0xf3cfb3, hairStyle: 'spiky', hair: 0xd6a35a, backpack: 0x334155 }, path: [[-13.8, -1.1], [3, -1.6], [5.6, -6.8], [3, -1.6]], speed: 1.0 },
    ],
  };
}

/** A pastry in the café case. */
function ball2(x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(0xd97706));
  m.scale.set(1.3, 0.7, 1);
  m.position.set(x, y, z);
  return m;
}
