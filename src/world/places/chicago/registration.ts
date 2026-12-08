// McCormick Place grand concourse, HIMSS27 morning: come in over the skybridge from the Hyatt →
// pick up your badge at registration → (coffee from the cart) → escalator up to the Exhibition Hall.
// A bright hall: glass curtain wall onto the city, trusses, big conference banners, kiosks and a crowd.
import * as THREE from 'three';
import { bench, box, cyl, glass, glow, ground, group, paint, pottedPlant, sign } from '../../kit';
import { Builder, type Place } from '../../place';

const NAVY = '#0b2545';
const TEAL = '#0d9488';
const SKIN = [0xf3cfb3, 0xffdbac, 0xe0ac69, 0xc68642, 0x8d5524];

/** A banner hanging from the roof truss on two cables. */
function banner(b: Builder, w: number, h: number, lines: Parameters<typeof sign>[2], bg: string, x: number, y: number, z: number) {
  b.add(sign(w, h, lines, bg, { x, y, z }));
  for (const dx of [-w / 2 + 0.2, w / 2 - 0.2]) b.add(box(0.02, 10.4 - y - h, 0.02, 0x334155, { x: x + dx, y: y + h, z, shadow: false }));
}

/** A self-service badge kiosk, screen toward +z. */
function kiosk(x: number, z: number) {
  const screen = box(0.62, 0.46, 0.05, glow(0x38bdf8, 0.75), { y: 1.05, z: 0.05, shadow: false });
  screen.rotation.x = -0.45;
  return group({ x, z }, box(0.55, 1.0, 0.42, 0xf8fafc, { round: 0.06 }), box(0.7, 0.08, 0.5, 0x0f766e, { y: 1.0, round: 0.03 }), screen, box(0.3, 0.05, 0.04, 0x111827, { y: 0.62, z: 0.22, shadow: false }));
}

/** Lanyards and printed badges on a pegboard (drawn, not modelled). */
function lanyardBoard(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * h) / w);
  const g = c.getContext('2d')!;
  g.fillStyle = '#e2e8f0';
  g.fillRect(0, 0, c.width, c.height);
  const cols = ['#0d9488', '#0b2545', '#be185d', '#0d9488', '#f59e0b'];
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 14; i++) {
      const x = 20 + i * 34;
      const y = 14 + row * (c.height / 2);
      g.strokeStyle = cols[(i + row) % cols.length];
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 8, y + c.height * 0.28);
      g.lineTo(x + 16, y);
      g.stroke();
      g.fillStyle = '#ffffff';
      g.fillRect(x - 4, y + c.height * 0.28, 24, 30);
      g.fillStyle = cols[(i + row) % cols.length];
      g.fillRect(x - 4, y + c.height * 0.28, 24, 7);
    }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}

/** An escalator rising toward -z from (x, z0) to a landing [rise] up. */
function escalator(b: Builder, x: number, z0: number, run: number, rise: number) {
  const len = Math.hypot(run, rise);
  const tilt = new THREE.Group();
  tilt.position.set(x, rise / 2, z0 - run / 2);
  tilt.rotation.x = Math.atan2(rise, run);
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const g = c.getContext('2d')!;
  g.fillStyle = '#4b5563';
  g.fillRect(0, 0, 16, 16);
  g.fillStyle = '#9ca3af';
  g.fillRect(0, 0, 16, 3);
  const steps = new THREE.CanvasTexture(c);
  steps.wrapS = steps.wrapT = THREE.RepeatWrapping;
  steps.repeat.set(1, len * 2.5);
  const tread = new THREE.Mesh(new THREE.PlaneGeometry(1.2, len), new THREE.MeshStandardMaterial({ map: steps, roughness: 0.5, metalness: 0.4 }));
  tread.rotation.x = -Math.PI / 2;
  tread.position.y = 0.32;
  tilt.add(box(1.9, 0.3, len, 0xcbd5e1, { round: 0.08 }), tread);
  for (const s of [-1, 1]) tilt.add(box(0.08, 0.9, len, glass(0xe0f2fe, 0.35), { x: 0.75 * s, y: 0.3, shadow: false }), box(0.12, 0.1, len + 0.3, 0x111827, { x: 0.75 * s, y: 1.2, round: 0.04 }));
  b.add(tilt);
  // upper landing on a column, and the comb plate at the bottom
  b.add(box(3, 0.35, 3, 0xe5e7eb, { x, y: rise - 0.35, z: z0 - run - 1.4 }), cyl(0.3, 0.3, rise - 0.35, 0xe5e7eb, { x, z: z0 - run - 1.4 }, 12));
  b.add(box(1.6, 0.04, 1.0, 0x9ca3af, { x, z: z0 + 0.5, shadow: false }));
  b.solid(x, z0 - (run + 2.8) / 2, 2.0, run + 2.8);
}

export function buildRegistration(): Place {
  const b = new Builder();

  // outside the glass: lakefront plaza and the skyline to the north
  b.add(ground(260, 260, '#8fa58c', { y: -0.03 }));
  b.add(ground(90, 60, '#5b8fb9', { z: -75 }));
  const towers: [number, number, number, number][] = [[-48, -78, 9, 38], [-36, -84, 7, 52], [-24, -76, 8, 30], [-12, -90, 10, 64], [2, -82, 6, 44], [14, -88, 9, 56], [28, -80, 7, 34], [40, -86, 9, 48], [-60, -88, 8, 26]];
  for (const [x, z, w, h] of towers) b.add(box(w, h, w, glass([0x64748b, 0x94a3b8, 0x475569][Math.abs(x) % 3], 0.95), { x, z, shadow: false }));

  // the hall floor: polished stone with a navy carpet runner and a teal border
  b.add(ground(36, 30, '#e7e5e4', { z: 3.5 }, { size: 2, line: '#d6d3d1', jitter: 0.03 }));
  b.add(paint(30, 3.2, { x: -2, z: 6 }, 0x1e3a5f), paint(30, 0.2, { x: -2, z: 4.3 }, 0x14b8a6), paint(30, 0.2, { x: -2, z: 7.7 }, 0x14b8a6));
  b.add(paint(3.2, 9, { x: -6.5, z: -0.3 }, 0x1e3a5f));

  // back: glass curtain wall, piers and a roof truss
  b.add(box(36, 10, 0.12, glass(0xcfe8ff, 0.3), { z: -10.8, shadow: false }));
  for (let x = -18; x <= 18; x += 3) b.add(box(0.16, 10, 0.3, 0xe2e8f0, { x, z: -10.8 }));
  for (const y of [3.4, 6.8]) b.add(box(36, 0.12, 0.25, 0xe2e8f0, { y, z: -10.8, shadow: false }));
  for (const z of [-10.3, -7.2]) {
    b.add(box(36, 0.2, 0.2, 0xf1f5f9, { y: 10.2, z }), box(36, 0.16, 0.16, 0xf1f5f9, { y: 11.1, z }));
    for (let i = 0; i < 30; i++) {
      const web = box(0.08, 1.2, 0.08, 0xf1f5f9, { x: -17.4 + i * 1.2, y: 10.05, z, shadow: false });
      web.rotation.z = i % 2 ? 0.55 : -0.55;
      b.add(web);
    }
  }
  for (let x = -16.5; x <= 16.5; x += 6) b.add(box(0.2, 0.2, 3.1, 0xf1f5f9, { x, y: 10.6, z: -8.75, shadow: false }));

  // side walls: skybridge from the Hyatt on the left, solid wall on the right
  b.block(box(0.4, 4.5, 13, 0xf5f5f4, { x: -17.8, z: -4.3 }), -17.9, -4.3, 0.6, 13);
  b.add(box(0.4, 1.0, 6, 0xf5f5f4, { x: -17.8, y: 3.5, z: 5.2 }), box(0.3, 3.5, 5.6, glass(0xbfdbfe, 0.4), { x: -17.9, z: 5.2, shadow: false }));
  // the glass skybridge corridor beyond the left wall
  b.add(ground(16, 5.6, '#cbd5e1', { x: -26, z: 5.2 }, { size: 1, line: '#b6c2cf' }));
  for (const z of [2.4, 8.0]) b.add(box(16, 3.4, 0.1, glass(0xbfdbfe, 0.35), { x: -26, z, shadow: false }), box(16, 0.2, 0.3, 0x94a3b8, { x: -26, y: 3.4, z }));
  for (let x = -33; x <= -19; x += 3.5) b.add(box(0.15, 3.5, 0.15, 0x94a3b8, { x, z: 2.4 }), box(0.15, 3.5, 0.15, 0x94a3b8, { x, z: 8.0 }), box(0.15, 0.2, 5.8, 0x94a3b8, { x, y: 3.5, z: 5.2 }));
  b.add(sign(4.2, 0.8, [{ text: '← Skybridge · Hyatt Regency', size: 0.4 }], NAVY, { x: -15.4, y: 3.9, z: 2.4 }));
  b.block(box(0.4, 6, 22, 0xf5f5f4, { x: 17.8, z: -0.5 }), 17.9, -0.5, 0.6, 22);
  b.add(box(0.5, 0.3, 22, 0x0d9488, { x: 17.75, y: 6, z: -0.5 }), box(0.5, 0.3, 19, 0x0d9488, { x: -17.75, y: 4.5, z: -1.3 }));

  // the big conference banners
  banner(b, 11, 3.2, [
    { text: 'HIMSS27', size: 0.36 },
    { text: 'Global Health Conference & Exhibition', size: 0.13, weight: 600 },
    { text: 'Chicago · April 5–8, 2027', size: 0.13, color: '#5eead4' },
  ], NAVY, 6.5, 3.6, -10.3);
  const vert: [number, string][] = [[-14.5, TEAL], [-6.5, '#be185d'], [12.5, TEAL]];
  for (const [x, bg] of vert)
    banner(b, 1.7, 3.8, [{ text: 'HIMSS', size: 0.11 }, { text: '27', size: 0.2 }, { text: 'CHICAGO', size: 0.06, weight: 600 }], bg, x, 3.9, -10.0);

  // 1. registration: navy backdrop, lanyard boards, a long counter with four stations
  b.block(box(14, 3.6, 0.3, 0x0b2545, { x: -8, z: -9.2 }), -8, -9.2, 14, 0.4);
  b.add(sign(7, 1.1, [{ text: 'REGISTRATION', size: 0.46 }, { text: 'Badge Pickup · Attendee Services', size: 0.22, weight: 600, color: '#99f6e4' }], TEAL, { x: -8, y: 2.3, z: -9.0 }));
  for (const x of [-13.2, -2.8]) b.add(group({ x, y: 1.6, z: -9.03 }, lanyardBoard(2.6, 1.3)));
  b.block(box(12, 1.05, 0.8, 0xf8fafc, { x: -8, z: -5.6, round: 0.04 }), -8, -5.6, 12, 0.8);
  b.add(box(12.2, 0.08, 1.05, 0x0d9488, { x: -8, y: 1.05, z: -5.6 }), box(12, 0.5, 0.04, 0x0b2545, { x: -8, y: 0.3, z: -5.14, shadow: false }));
  [-12.5, -9.5, -6.5, -3.5].forEach((x, i) => {
    const screen = box(0.5, 0.34, 0.04, 0x1f2937, { x: x + 0.75, y: 1.25, z: -5.75 });
    screen.rotation.y = 0.5;
    b.add(box(0.05, 0.2, 0.05, 0x111827, { x: x + 0.75, y: 1.08, z: -5.75 }), screen, box(0.4, 0.15, 0.28, 0x334155, { x: x - 0.75, y: 1.1, z: -5.7 }));
    b.add(box(0.22, 0.02, 0.3, 0xffffff, { x: x + 0.1, y: 1.12, z: -5.4, shadow: false }), box(0.3, 0.03, 0.2, 0x0d9488, { x: x - 0.25, y: 1.12, z: -5.45, shadow: false }));
    b.add(cyl(0.035, 0.035, 2.6, 0x475569, { x: x - 1.1, z: -5.9 }, 6), sign(0.6, 0.6, [{ text: String(i + 1), size: 0.62 }], TEAL, { x: x - 1.1, y: 2.6, z: -5.9 }));
  });
  b.add(sign(3.2, 0.7, [{ text: 'Pre-Registered Attendees', size: 0.32 }, { text: 'Have your QR code ready', size: 0.2, weight: 600 }], '#1e3a5f', { x: -10, y: 0.6, z: -3.8 }), cyl(0.05, 0.05, 0.6, 0x475569, { x: -10, z: -3.85 }, 6));

  // 2. self-service kiosks
  for (const x of [-15.2, -13.9, -12.6, -11.3]) b.block(kiosk(x, -0.4), x, -0.4, 0.7, 0.6);
  b.add(cyl(0.05, 0.05, 2.5, 0x475569, { x: -13.25, z: -0.9 }, 6), sign(4.6, 0.8, [{ text: 'Self-Service Badge Printing', size: 0.34 }, { text: 'Scan your QR code', size: 0.22, weight: 600, color: '#99f6e4' }], NAVY, { x: -13.25, y: 2.5, z: -0.9 }));

  // 3. coffee cart with an awning and a menu board
  b.block(box(2.8, 1.0, 0.9, 0x14532d, { x: 4, z: -6.3, round: 0.06 }), 4, -6.3, 2.8, 0.9);
  b.add(box(3.0, 0.08, 1.05, 0x78350f, { x: 4, y: 1.0, z: -6.3 }), sign(2.0, 0.42, [{ text: 'Lakeside Coffee Co.', size: 0.56 }], '#14532d', { x: 4, y: 0.35, z: -5.8 }));
  b.add(box(0.6, 0.55, 0.45, 0xb91c1c, { x: 3.0, y: 1.08, z: -6.45, round: 0.05 }), box(0.3, 0.3, 0.3, 0x9ca3af, { x: 5.0, y: 1.08, z: -6.4 }));
  for (let i = 0; i < 4; i++) b.add(cyl(0.07, 0.055, 0.16, 0xf8fafc, { x: 4.2 + i * 0.12, y: 1.08, z: -6.0 }, 8));
  // back board with a short canopy, behind the barista so it never hides them
  b.add(box(3.0, 2.9, 0.12, 0x14532d, { x: 4, z: -7.75 }), sign(2.6, 0.5, [{ text: 'COFFEE · ESPRESSO · TEA', size: 0.48 }], '#166534', { x: 4, y: 2.0, z: -7.66 }));
  b.add(box(3.2, 0.1, 0.7, 0x15803d, { x: 4, y: 2.9, z: -7.45, round: 0.03 }), box(3.2, 0.2, 0.05, 0xf8fafc, { x: 4, y: 2.75, z: -7.1, shadow: false }));
  b.add(sign(1.5, 1.3, [{ text: 'MENU', size: 0.16, color: '#fde68a' }, { text: 'Drip Coffee  $3', size: 0.11, weight: 600 }, { text: 'Latte  $5', size: 0.11, weight: 600 }, { text: 'Tea  $3 · Muffin  $4', size: 0.11, weight: 600 }], '#1c1917', { x: 6.3, y: 0.9, z: -6.6 }));
  b.add(cyl(0.05, 0.05, 0.9, 0x1c1917, { x: 6.3, z: -6.65 }, 6));
  for (const [x, z] of [[8.6, -4.4], [9.4, -1.6]] as const) b.block(group({ x, z }, cyl(0.05, 0.05, 1.05, 0x374151, {}, 8), cyl(0.35, 0.35, 0.05, 0xf8fafc, { y: 1.05 }, 16), cyl(0.3, 0.32, 0.04, 0x374151, {}, 16), cyl(0.06, 0.05, 0.14, 0xf8fafc, { x: 0.1, y: 1.1 }, 8)), x, z, 0.7, 0.7);

  // 4. escalator up to the halls
  escalator(b, 14.5, 2.2, 8, 6);
  b.add(cyl(0.05, 0.05, 1.6, 0x475569, { x: 13.1, y: 2.8, z: 2.9 }, 6), cyl(0.05, 0.05, 1.6, 0x475569, { x: 15.9, y: 2.8, z: 2.9 }, 6));
  b.add(sign(3.2, 0.9, [{ text: 'Exhibition Hall ↑', size: 0.4 }, { text: 'Halls A–B · Level 3', size: 0.22, weight: 600, color: '#99f6e4' }], TEAL, { x: 14.5, y: 3.4, z: 2.9 }));

  // furniture: welcome totem, benches, plants
  b.block(group({ x: -1, z: 1.6 }, box(2.2, 3.0, 0.35, 0x0b2545, { round: 0.06 })), -1, 1.6, 2.2, 0.4);
  b.add(sign(1.9, 2.4, [{ text: 'Welcome', size: 0.13 }, { text: 'HIMSS27', size: 0.17, color: '#5eead4' }, { text: 'Registration ←', size: 0.08, weight: 600 }, { text: 'Exhibition Hall →', size: 0.08, weight: 600 }, { text: 'Coffee ↑', size: 0.08, weight: 600 }], NAVY, { x: -1, y: 0.35, z: 1.83 }));
  for (const x of [3, 8]) b.block(bench({ x, z: 8.4, ry: Math.PI }, 0x475569, 3), x, 8.4, 3, 0.6);
  // front lounge (toward the camera, outside the walkable area): planters, sofas and a charging bar
  for (let x = -15; x <= 13; x += 4) b.add(box(2.6, 0.6, 0.8, 0x57534e, { x, z: 10.4, round: 0.05 }), box(2.4, 0.5, 0.6, 0x4d7c0f, { x, y: 0.6, z: 10.4, round: 0.2 }));
  for (const [x, c] of [[-10, 0x0d9488], [-4, 0x1e3a5f], [6, 0x0d9488]] as const) {
    b.add(box(2.4, 0.45, 0.9, c, { x, z: 12.2, round: 0.12 }), box(2.4, 0.55, 0.25, c, { x, y: 0.4, z: 12.6, round: 0.1 }));
    b.add(cyl(0.45, 0.45, 0.4, 0xf8fafc, { x, z: 11.3 }, 16));
  }
  b.add(box(3.2, 1.05, 0.6, 0x1e293b, { x: 1, z: 12.4, round: 0.05 }), sign(2.6, 0.4, [{ text: 'Charging Station', size: 0.55 }], TEAL, { x: 1, y: 0.4, z: 12.72 }));
  for (const [x, z] of [[-16.6, -8.4], [-0.6, -8.4], [11.2, -8.6], [16.6, 5.5], [-16.6, 8.6], [11.4, 8.5]] as const) b.block(pottedPlant({ x, z }), x, z, 0.7, 0.7);

  const look = (i: number, shirt: number, pants: number, more: object = {}) => ({ shirt, pants, skin: SKIN[i % 5], ...more });
  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -17.4, z1: -9.0, x2: 17.4, z2: 9.0 },
    start: { x: -10.5, z: 6.2, facing: Math.PI / 2 },
    cameraAhead: 2.5,
    spots: {
      registration: { x: -6.5, z: -6.35, facing: 0 },
      coffee: { x: 4, z: -7.05, facing: 0 },
    },
    exit: { x: 14.5, z: 3.9, r: 1.3 },
    env: {
      sky: 0xd6ecff,
      fog: { color: 0xd6ecff, near: 50, far: 130 },
      hemi: { sky: 0xf0f9ff, ground: 0xe7e5e4, intensity: 1.6 },
      sun: { color: 0xfff7e6, intensity: 2.5, dir: [-5, 14, -8] },
      exposure: 1.05,
    },
    walkers: [
      // staff at the other stations, and attendees at the counter
      { look: look(0, 0x0d9488, 0x1f2937, { hairStyle: 'short', hair: 0x2b1a12 }), path: [[-12.5, -6.35]] },
      { look: look(4, 0x0d9488, 0x1f2937, { hairStyle: 'bun', hair: 0x1c1917 }), path: [[-3.5, -6.35]] },
      { look: look(1, 0x475569, 0x1f2937, { hairStyle: 'long', hair: 0xd6a35a, backpack: 0x1e293b }), path: [[-12.5, -4.6]], facing: Math.PI },
      { look: look(3, 0xf8fafc, 0x1e293b, { hairStyle: 'short', tie: 0x9f1239 }), path: [[-3.5, -4.6]], facing: Math.PI },
      { look: look(2, 0x7c3aed, 0x334155, { hairStyle: 'bob', hair: 0x1c1917 }), path: [[-13.9, 0.4]], facing: Math.PI },
      // the coffee queue
      { look: look(1, 0xf97316, 0x1e293b, { hairStyle: 'spiky', hair: 0x8b5a2b, backpack: 0x0f766e }), path: [[5.9, -4.7]], facing: Math.PI },
      { look: look(4, 0x1e40af, 0x111827, { hairStyle: 'short', glasses: true }), path: [[6.3, -3.7]], facing: Math.PI * 0.95 },
      { look: look(0, 0xfde68a, 0x334155, { hairStyle: 'long', hair: 0x4a2c1d }), path: [[10.15, -1.6]], facing: -Math.PI / 2 },
      // walking through the concourse
      { look: look(2, 0x0ea5e9, 0x1f2937, { hairStyle: 'short', backpack: 0x111827 }), path: [[-14, 6.6], [11, 6.6]], speed: 1.3 },
      { look: look(3, 0xbe185d, 0x1e293b, { hairStyle: 'bob', hair: 0x1c1917, backpack: 0x334155 }), path: [[12, 5.2], [-12, 5.2]], speed: 1.1 },
      { look: look(0, 0x334155, 0x111827, { hairStyle: 'short', hair: 0x9ca3af, tie: 0x0d9488 }), path: [[-9, 2.6], [8, 2.6], [12.5, 3.6]], speed: 1.2 },
      { look: look(4, 0x65a30d, 0x334155, { hairStyle: 'long', hair: 0x1c1917, backpack: 0x7c2d12 }), path: [[2, -3.2], [10, 0.6], [2, 0.4]], speed: 1.0 },
      { look: look(1, 0xf8fafc, 0x1f2937, { hairStyle: 'short', hair: 0xb45309, glasses: true }), path: [[7, 8.3]], facing: Math.PI },
      { look: look(2, 0xdc2626, 0x1f2937, { hairStyle: 'bun', hair: 0x2b1a12 }), path: [[4.4, 4.6]], facing: -2.4 },
      { look: look(3, 0x0f766e, 0x1e293b, { hairStyle: 'short' }), path: [[3.6, 3.7]], facing: 0.9 },
    ],
  };
}
