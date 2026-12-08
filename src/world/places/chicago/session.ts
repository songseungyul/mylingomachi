// HIMSS27 education session room S103 and the foyer outside: the talk just ended → ask the speaker a
// question at the front of the stage → coffee break, chat with another attendee at a cocktail table →
// out through the glass doors to the taxi line (evening: Willis Tower).
import * as THREE from 'three';
import { ball, bench, box, car, cyl, glass, glow, ground, group, mat, paint, pottedPlant, sign } from '../../kit';
import { Builder, type Place } from '../../place';

const SKIN = [0xf3cfb3, 0xffdbac, 0xe0ac69, 0xc68642, 0x8d5524];
const WALL = 0x334155;

/** The slide on the big screen, drawn on a canvas. */
function slide(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * h) / w);
  const g = c.getContext('2d')!;
  const H = c.height;
  g.fillStyle = '#f8fafc';
  g.fillRect(0, 0, 1024, H);
  g.fillStyle = '#0b2545';
  g.fillRect(0, 0, 1024, H * 0.3);
  g.fillStyle = '#14b8a6';
  g.fillRect(0, H * 0.3, 1024, H * 0.025);
  g.fillStyle = '#ffffff';
  g.font = `800 ${H * 0.1}px sans-serif`;
  g.fillText('AI in Hospital Operations:', 48, H * 0.14);
  g.fillStyle = '#5eead4';
  g.fillText('Lessons from One Year', 48, H * 0.26);
  g.fillStyle = '#0f172a';
  g.font = `700 ${H * 0.055}px sans-serif`;
  ['• Bed management: AI forecasts', '• ED wait time  −18%', '• Bed turnover  +12%', '• Start small, measure, then scale'].forEach((t, i) => g.fillText(t, 48, H * (0.45 + i * 0.12)));
  const bars = [0.35, 0.5, 0.45, 0.62, 0.7, 0.82];
  bars.forEach((v, i) => {
    g.fillStyle = i === bars.length - 1 ? '#0d9488' : '#94a3b8';
    g.fillRect(620 + i * 62, H * (0.9 - v * 0.5), 44, H * v * 0.5);
  });
  g.fillStyle = '#64748b';
  g.font = `600 ${H * 0.04}px sans-serif`;
  g.fillText('HIMSS27 · Education Session · Room S103', 48, H * 0.95);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}

/** Rows of conference chairs facing the stage (-z), drawn as two instanced meshes. */
function chairs(b: Builder, xs: number[], zs: number[]) {
  const n = xs.length * zs.length;
  const seat = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.1, 0.48), mat(0x1e3a5f), n);
  const back = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.55, 0.08), mat(0x1e3a5f), n);
  const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.42, 0.04), mat(0x9ca3af, { metal: 0.5, rough: 0.4 }), n);
  const m = new THREE.Matrix4();
  let i = 0;
  for (const z of zs)
    for (const x of xs) {
      seat.setMatrixAt(i, m.makeTranslation(x, 0.47, z));
      back.setMatrixAt(i, m.makeTranslation(x, 0.8, z + 0.22));
      legs.setMatrixAt(i, m.makeTranslation(x, 0.21, z));
      i++;
    }
  for (const im of [seat, back, legs]) {
    im.castShadow = im.receiveShadow = true;
    b.add(im);
  }
  for (const z of zs) b.solid((xs[0] + xs[xs.length - 1]) / 2, z, xs[xs.length - 1] - xs[0] + 0.5, 0.6);
}

/** A tall cocktail table with a white stretch cover. */
function cocktail(b: Builder, x: number, z: number) {
  b.block(group({ x, z }, cyl(0.24, 0.42, 1.02, 0xf8fafc, {}, 16), cyl(0.42, 0.42, 0.04, 0xf1f5f9, { y: 1.02 }, 16), cyl(0.06, 0.05, 0.13, 0xf8fafc, { x: 0.15, y: 1.06 }, 8)), x, z, 0.9, 0.9);
}

export function buildSession(): Place {
  const b = new Builder();

  b.add(ground(240, 240, '#9aa3ad', { y: -0.03 }));
  // room S103: dark patterned carpet; the foyer: warm stone
  b.add(ground(24.6, 10.4, '#2c3a52', { x: -3, z: -6 }, { size: 0.6, line: '#27344a', jitter: 0.06 }));
  b.add(ground(32.6, 15, '#e2ddd5', { z: 6.5 }, { size: 1.5, line: '#d3ccc1', jitter: 0.03 }));
  b.add(ground(7, 10.4, '#d6d0c6', { x: 12.8, z: -6 }, { size: 1.5, line: '#c9c1b4', jitter: 0.03 }));

  // walls of the room (the front one is glass so you can see in)
  b.block(box(32.6, 6.5, 0.3, 0x1f2937, { z: -11.3 }), 0, -11.3, 32.6, 0.4);
  b.block(box(0.3, 5, 14.6, 0xe7e5e4, { x: -15.45, z: -3.9 }), -15.5, -3.9, 0.4, 14.6);
  b.block(box(0.3, 5, 2.6, 0xe7e5e4, { x: -15.45, z: 8.3 }), -15.5, 8.3, 0.4, 2.6);
  b.block(box(0.3, 5, 10.4, WALL, { x: 9.45, z: -6 }), 9.45, -6, 0.4, 10.4);
  b.block(box(0.3, 5, 20, 0xe7e5e4, { x: 16.45, z: -1 }), 16.5, -1, 0.4, 20);
  for (const [x1, x2] of [[-15.3, -4.7], [-2.5, 9.3]] as const) {
    const w = x2 - x1;
    const x = (x1 + x2) / 2;
    b.block(box(w, 0.9, 0.2, WALL, { x, z: -0.8 }), x, -0.8, w, 0.3);
    b.add(box(w, 1.5, 0.06, glass(0xdbeafe, 0.22), { x, y: 0.9, z: -0.8, shadow: false }), box(w, 0.1, 0.22, WALL, { x, y: 2.4, z: -0.8 }));
    for (let px = x1 + 1.8; px < x2 - 0.5; px += 2.4) b.add(box(0.08, 1.5, 0.12, WALL, { x: px, y: 0.9, z: -0.8, shadow: false }));
  }
  // the session poster on an easel by the door
  b.add(sign(1.5, 1.2, [{ text: 'Room S103', size: 0.2 }, { text: 'AI in Hospital', size: 0.12, weight: 700, color: '#99f6e4' }, { text: 'Operations', size: 0.12, weight: 700, color: '#99f6e4' }, { text: '10:00 – 11:00', size: 0.1, weight: 600 }], '#0b2545', { x: -6.2, y: 0.6, z: 0.0 }));
  for (const dx of [-0.6, 0.6]) b.add(box(0.05, 1.8, 0.05, 0x78350f, { x: -6.2 + dx, z: -0.1 }));

  // the stage, the big screen with the slide, the lectern
  b.block(box(12, 0.45, 2.6, 0x111827, { x: -3, z: -9.7 }), -3, -9.7, 12, 2.6);
  b.add(box(12, 0.05, 0.06, glow(0x2dd4bf, 0.9), { x: -3, y: 0.38, z: -8.38, shadow: false }), box(1.0, 0.22, 0.8, 0x1f2937, { x: 3.6, z: -8.9 }));
  b.add(box(9.4, 4.6, 0.12, 0x0f172a, { x: -3, y: 1.0, z: -11.05 }), group({ x: -3, y: 3.3, z: -10.97 }, slide(9, 4.2)));
  b.add(group({ x: 1.6, y: 0.45, z: -9.3 }, box(0.8, 1.1, 0.55, 0x3f2a1d, { round: 0.04 }), box(0.9, 0.06, 0.62, 0x2b1d12, { y: 1.1 }), cyl(0.012, 0.012, 0.35, 0x111827, { x: 0.2, y: 1.15, z: 0.15 }, 4)));
  b.add(sign(0.7, 0.25, [{ text: 'HIMSS27', size: 0.7 }], '#0d9488', { x: 1.6, y: 1.0, z: -9.02 }));
  b.add(pottedPlant({ x: -8.4, y: 0.45, z: -9.2 }), pottedPlant({ x: 2.4, y: 0.45, z: -10.4 }));
  b.add(sign(1.6, 3.6, [{ text: 'HIMSS', size: 0.09 }, { text: '27', size: 0.16 }, { text: 'EDUCATION', size: 0.05, weight: 600 }], '#0d9488', { x: -10.6, y: 1.2, z: -11.05 }));
  // light stands at both sides of the stage
  for (const x of [-10.2, 4.2]) {
    b.block(group({ x, z: -8.0 }, cyl(0.3, 0.35, 0.08, 0x111827, {}, 12), cyl(0.04, 0.04, 3.4, 0x111827, {}, 6), box(1.2, 0.08, 0.08, 0x111827, { y: 3.3 })), x, -8.0, 0.6, 0.6);
    for (const dx of [-0.45, 0.45]) {
      const can = cyl(0.13, 0.18, 0.36, 0x111827, { x: x + dx, y: 3.05, z: -7.95 }, 10);
      can.rotation.x = -0.5;
      b.add(can, ball(0.12, glow(0xfff1c1, 1.6), { x: x + dx, y: 3.1, z: -7.8 }, 8));
    }
  }
  const stage = new THREE.PointLight(0xffe1a8, 18, 11, 1.3);
  stage.position.set(-2, 4.2, -7.6);
  b.add(stage);

  // the audience: two blocks of chairs with a centre aisle, some bags left on seats
  const zs = [-5.8, -4.75, -3.7, -2.65];
  chairs(b, [-12.6, -11.8, -11.0, -10.2, -9.4, -8.6, -7.8, -7.0, -6.2, -5.4], zs);
  chairs(b, [-1.8, -1.0, -0.2, 0.6, 1.4, 2.2, 3.0, 3.8, 4.6, 5.4], zs);
  for (const [x, z, c] of [[-9.4, -4.75, 0x0f766e], [-0.2, -3.7, 0x7c2d12], [3.0, -5.8, 0x111827], [-6.2, -2.65, 0xbe185d]] as const) b.add(box(0.36, 0.3, 0.2, c, { x, y: 0.52, z: z - 0.05, round: 0.06 }));

  // foyer: the coffee break station in the alcove to the right of the room
  b.block(box(4.6, 0.95, 0.9, 0xf8fafc, { x: 12.8, z: -8.2, round: 0.04 }), 12.8, -8.2, 4.6, 0.9);
  b.add(box(4.7, 0.06, 1.0, 0x0d9488, { x: 12.8, y: 0.95, z: -8.2 }));
  for (const x of [11.0, 11.7, 12.4]) b.add(cyl(0.18, 0.18, 0.55, mat(0xcbd5e1, { metal: 0.7, rough: 0.3 }), { x, y: 1.0, z: -8.35 }, 14), cyl(0.05, 0.05, 0.06, 0x111827, { x, y: 1.4, z: -8.18 }, 8));
  for (let i = 0; i < 6; i++) b.add(cyl(0.06, 0.05, 0.12, 0xf8fafc, { x: 13.2 + (i % 3) * 0.14, y: 1.0 + Math.floor(i / 3) * 0.12, z: -8.0 }, 8));
  for (const [x, c] of [[14.2, 0xd97706], [14.8, 0xb45309]] as const) {
    b.add(box(0.5, 0.03, 0.4, 0xe5e7eb, { x, y: 1.0, z: -8.2 }));
    for (let k = 0; k < 4; k++) b.add(box(0.12, 0.07, 0.1, c, { x: x - 0.12 + (k % 2) * 0.24, y: 1.03, z: -8.3 + Math.floor(k / 2) * 0.2, round: 0.03 }));
  }
  b.add(sign(4.2, 0.9, [{ text: 'Coffee Break', size: 0.42 }, { text: 'Sponsored by Nexa Health Cloud', size: 0.2, weight: 600, color: '#99f6e4' }], '#0b2545', { x: 12.8, y: 2.6, z: -11.05 }));
  b.add(sign(3.2, 1.6, [{ text: "TODAY'S SESSIONS", size: 0.14, color: '#facc15' }, { text: '10:00  S103  AI in Hospital Ops', size: 0.1, weight: 600 }, { text: '11:30  S105  Interoperability 101', size: 0.1, weight: 600 }, { text: '14:00  S101  Cybersecurity in Care', size: 0.1, weight: 600 }], '#0f172a', { x: 12.8, y: 1.2, z: 0.3 }));
  b.block(box(3.3, 2.9, 0.2, 0x1f2937, { x: 12.8, z: 0.15 }), 12.8, 0.15, 3.3, 0.3);

  // cocktail tables, benches, plants
  for (const [x, z] of [[2, 4.2], [-6.5, 4.6], [7.6, 2.0], [-11, 2.4], [11.4, -4.0], [6.2, 6.8]] as const) cocktail(b, x, z);
  b.block(bench({ x: -1, z: 8.6, ry: Math.PI }, 0x475569, 3), -1, 8.6, 3, 0.6);
  b.block(bench({ x: 10, z: 8.6, ry: Math.PI }, 0x475569, 3), 10, 8.6, 3, 0.6);
  for (const [x, z] of [[-15, -0.1], [9.9, -0.2], [15.8, 8.6], [15.8, -10.4], [4.2, 8.6]] as const) b.block(pottedPlant({ x, z }), x, z, 0.7, 0.7);
  b.add(paint(2.4, 9.6, { x: -3.6, z: 4.4 }, 0x115e59));
  // front of the foyer (toward the camera): low planters along a window bay
  for (let x = -13; x <= 14; x += 4.5) b.add(box(3.2, 0.6, 0.8, 0x57534e, { x, z: 10.6, round: 0.05 }), box(3.0, 0.5, 0.6, 0x4d7c0f, { x, y: 0.6, z: 10.6, round: 0.2 }));

  // left: glass doors out to the taxi line
  b.add(box(0.12, 2.8, 3.6, glass(0xd1fae5, 0.3), { x: -15.45, z: 5.2, shadow: false }), box(0.35, 2.2, 3.8, 0xe7e5e4, { x: -15.45, y: 2.8, z: 5.2 }));
  for (const z of [3.5, 5.2, 6.9]) b.add(box(0.2, 2.8, 0.12, 0x1f2937, { x: -15.45, z }));
  b.add(box(0.2, 0.12, 3.6, 0x1f2937, { x: -15.45, y: 2.7, z: 5.2 }), box(0.06, 0.5, 0.06, 0xd1d5db, { x: -15.3, y: 1.0, z: 5.0 }), box(0.06, 0.5, 0.06, 0xd1d5db, { x: -15.3, y: 1.0, z: 5.4 }));
  b.add(sign(3.2, 0.8, [{ text: '← Exit · Taxi', size: 0.42 }, { text: 'Lakeside Center · Gate 4', size: 0.22, weight: 600 }], '#16a34a', { x: -13.4, y: 2.9, z: 3.0 }));
  b.add(cyl(0.04, 0.04, 2.9, 0x475569, { x: -13.4, z: 2.95 }, 6));
  b.add(ground(10, 12, '#a8a29e', { x: -21, z: 4 }, { size: 1, line: '#94908a' }), paint(0.2, 12, { x: -18.6, z: 4 }, 0xfacc15));
  b.add(car(0xfacc15, { x: -20.2, z: 2.2 }), car(0xfacc15, { x: -20.2, z: 7.4 }), sign(1.6, 0.5, [{ text: 'TAXI', size: 0.7, color: '#111827' }], '#facc15', { x: -17.6, y: 2.0, z: 5.2 }), cyl(0.04, 0.04, 2.0, 0x475569, { x: -17.6, z: 5.15 }, 6));

  const look = (i: number, shirt: number, pants: number, more: object = {}) => ({ shirt, pants, skin: SKIN[i % 5], ...more });
  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -15.4, z1: -10.6, x2: 16.3, z2: 9.2 },
    start: { x: -3.6, z: -3.2, facing: Math.PI },
    cameraAhead: 2.5,
    spots: {
      speaker: { x: -1.4, z: -7.5, facing: 0 },
      attendee: { x: 2.75, z: 4.1, facing: -1.3 },
    },
    exit: { x: -14.6, z: 5.2, r: 1.2 },
    env: {
      sky: 0xcbd5e1,
      fog: { color: 0xcbd5e1, near: 45, far: 110 },
      hemi: { sky: 0xf8fafc, ground: 0x78716c, intensity: 1.45 },
      sun: { color: 0xfff3dd, intensity: 2.0, dir: [-5, 15, 7] },
      exposure: 1.05,
    },
    walkers: [
      // audience still in the room
      { look: look(0, 0x475569, 0x1f2937, { hairStyle: 'short', hair: 0x8b5a2b, glasses: true }), path: [[-6.6, -7.3]], facing: Math.PI / 2 },
      { look: look(3, 0x0f766e, 0x1e293b, { hairStyle: 'bun', hair: 0x1c1917, backpack: 0x334155 }), path: [[-5.6, -7.1]], facing: -Math.PI / 2 },
      { look: look(1, 0xf8fafc, 0x334155, { hairStyle: 'short', tie: 0x1e3a8a }), path: [[-3.6, -2.0], [-3.6, 2.0], [-8, 2.0]], speed: 0.9 },
      { look: look(4, 0x9333ea, 0x1f2937, { hairStyle: 'long', hair: 0x1c1917 }), path: [[-14.2, -2.0], [-6, -2.0]], speed: 0.8 },
      { look: look(2, 0x0d9488, 0x1f2937, { hairStyle: 'short', hair: 0x2b1a12 }), path: [[6.6, -7.6]], facing: -0.5 },
      // coffee break crowd
      { look: look(1, 0xf8fafc, 0x111827, { apron: 0x111827, hairStyle: 'bun', hair: 0x4a2c1d }), path: [[12.8, -9.2]], facing: 0 },
      { look: look(3, 0x1e40af, 0x1f2937, { hairStyle: 'short', hair: 0x1c1917, backpack: 0x111827 }), path: [[11.6, -6.9]], facing: Math.PI },
      { look: look(0, 0xfacc15, 0x334155, { hairStyle: 'bob', hair: 0x8b5a2b }), path: [[13.5, -6.9]], facing: Math.PI },
      { look: look(4, 0x334155, 0x111827, { hairStyle: 'short', tie: 0xdc2626 }), path: [[-6.5, 5.3]], facing: Math.PI },
      { look: look(2, 0xec4899, 0x1e293b, { hairStyle: 'long', hair: 0x2b1a12 }), path: [[-7.2, 4.1]], facing: 2.2 },
      { look: look(1, 0x16a34a, 0x334155, { hairStyle: 'short', hair: 0xd6a35a, glasses: true }), path: [[8.3, 2.0]], facing: -Math.PI / 2 },
      { look: look(0, 0x7c2d12, 0x1f2937, { hairStyle: 'spiky', hair: 0x1c1917 }), path: [[-10.3, 2.4]], facing: -Math.PI / 2 },
      { look: look(3, 0x0ea5e9, 0x1f2937, { hairStyle: 'short', backpack: 0x9f1239 }), path: [[14, 7.8], [-12, 7.8]], speed: 1.2 },
      { look: look(4, 0xf97316, 0x334155, { hairStyle: 'bob', hair: 0x1c1917, backpack: 0x1e293b }), path: [[-12, 0.6], [15.2, 0.6], [15.2, -3]], speed: 1.0 },
      { look: look(2, 0x64748b, 0x111827, { hairStyle: 'short', hair: 0x9ca3af }), path: [[6.2, 6.0]], facing: Math.PI },
    ],
  };
}
