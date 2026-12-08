// HIMSS27 exhibition hall floor: booths in rows along carpet aisles → a medical AI booth (MediMind AI)
// → swap business cards at an EMR booth (CareChart EMR) → down the hallway to the education sessions.
// Companies are made up. Tall branded backwalls, hanging banners, glowing demo screens, a busy crowd.
import * as THREE from 'three';
import { box, cyl, glow, ground, group, mat, pottedPlant, sign } from '../../kit';
import { Builder, type Place } from '../../place';

const SKIN = [0xf3cfb3, 0xffdbac, 0xe0ac69, 0xc68642, 0x8d5524];

/** A demo screen picture: an AI scribe transcript, an EMR chart or a dashboard. */
function screen(kind: 'scribe' | 'chart' | 'dash', w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = Math.round((384 * h) / w);
  const g = c.getContext('2d')!;
  const H = c.height;
  g.fillStyle = kind === 'chart' ? '#f8fafc' : '#0f172a';
  g.fillRect(0, 0, 384, H);
  g.fillStyle = kind === 'scribe' ? '#4f46e5' : kind === 'chart' ? '#0369a1' : '#b45309';
  g.fillRect(0, 0, 384, H * 0.16);
  g.fillStyle = '#ffffff';
  g.font = `800 ${H * 0.09}px sans-serif`;
  g.fillText(kind === 'scribe' ? 'MediMind  ·  Live Visit Note' : kind === 'chart' ? 'CareChart  ·  Patient Summary' : 'PulseIQ  ·  Bed Capacity', 14, H * 0.11);
  if (kind === 'scribe') {
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? '#334155' : '#312e81';
      g.fillRect(i % 2 ? 120 : 14, H * (0.22 + i * 0.12), 250, H * 0.08);
    }
    g.fillStyle = '#22d3ee';
    for (let i = 0; i < 40; i++) g.fillRect(14 + i * 9, H * 0.88 - (Math.sin(i * 1.3) + 1.2) * H * 0.04, 5, (Math.sin(i * 1.3) + 1.2) * H * 0.08);
  } else if (kind === 'chart') {
    g.fillStyle = '#e0f2fe';
    g.fillRect(14, H * 0.22, 356, H * 0.14);
    g.fillStyle = '#0f172a';
    g.font = `700 ${H * 0.07}px sans-serif`;
    g.fillText('DOE, JANE  ·  F 54  ·  MRN 000-12', 24, H * 0.31);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? '#e2e8f0' : '#f1f5f9';
      g.fillRect(14, H * (0.42 + i * 0.1), 356, H * 0.09);
      g.fillStyle = ['#16a34a', '#0369a1', '#dc2626', '#0369a1', '#16a34a'][i];
      g.fillRect(290, H * (0.44 + i * 0.1), 60, H * 0.05);
    }
  } else {
    const bars = [0.5, 0.8, 0.65, 0.9, 0.4, 0.7, 0.85];
    bars.forEach((v, i) => {
      g.fillStyle = v > 0.8 ? '#f87171' : '#fbbf24';
      g.fillRect(24 + i * 50, H * (0.92 - v * 0.65), 34, H * v * 0.65);
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  m.position.z = 0.05;
  return group({}, box(w + 0.12, h + 0.12, 0.08, 0x111827, { y: -h / 2 - 0.06 }), m);
}

/** A booth in a row: brand carpet, a tall backwall with the brand, a hanging banner above. */
function booth(b: Builder, x: number, w: number, z: number, d: number, brand: string, tagline: string, color: string, carpet: string, number: string) {
  b.add(ground(w, d, carpet, { x, y: 0.01, z }, { size: 0.5, line: '#00000022', jitter: 0.06 }));
  const back = z - d / 2 + 0.2;
  b.block(box(w, 3.8, 0.3, 0xf8fafc, { x, z: back }), x, back, w, 0.4);
  b.add(sign(w * 0.7, 1.2, [{ text: brand, size: 0.5 }, { text: tagline, size: 0.2, weight: 600 }], color, { x, y: 2.05, z: back + 0.16 }));
  b.add(sign(1.4, 0.36, [{ text: `Booth ${number}`, size: 0.55, color: '#0f172a' }], '#f8fafc', { x: x + w / 2 - 0.9, y: 3.35, z: back + 0.16 }));
  // the square hanging banner on four cables
  const hang = group({ x, y: 6.2, z: back + 1.4 });
  hang.add(box(w * 0.5, 1.1, 1.6, mat(Number('0x' + color.slice(1))), {}));
  hang.add(sign(w * 0.48, 1.0, [{ text: brand, size: 0.6 }], color, { y: 0.05, z: 0.81 }));
  for (const dx of [-w * 0.22, w * 0.22]) hang.add(box(0.02, 3.2, 0.02, 0x9ca3af, { x: dx, y: 1.1, shadow: false }));
  b.add(hang);
}

/** A brand counter with a top in [accent] colour, staff stand behind it (toward -z). */
function counter(b: Builder, x: number, z: number, w: number, body: number, top: number, logo: string, bg: string) {
  b.block(box(w, 1.05, 0.7, body, { x, z, round: 0.05 }), x, z, w, 0.7);
  b.add(box(w + 0.1, 0.06, 0.8, top, { x, y: 1.05, z }), sign(w * 0.8, 0.4, [{ text: logo, size: 0.6 }], bg, { x, y: 0.35, z: z + 0.36 }));
}

const stool = (x: number, z: number, c = 0x111827) => group({ x, z }, cyl(0.03, 0.03, 0.72, 0x9ca3af, {}, 6), cyl(0.2, 0.2, 0.06, c, { y: 0.72 }, 12), cyl(0.22, 0.22, 0.02, 0x9ca3af, {}, 12));

export function buildExpo(): Place {
  const b = new Builder();

  // the hall: dark ceiling far away, grey-blue aisle carpet with seams
  b.add(ground(260, 260, '#2b313c', { y: -0.03 }));
  b.add(ground(40, 34, '#5b6678', { z: -2 }, { size: 2, line: '#535e70' }));
  // far back: more rows of booths, banners and the back wall of Hall A
  b.add(box(44, 9, 0.4, 0x4b5563, { z: -26 }), sign(10, 1.6, [{ text: 'HALL A', size: 0.6 }, { text: 'Booths 1100 – 1999', size: 0.24, weight: 600 }], '#0b2545', { x: -6, y: 5.6, z: -25.7 }));
  const far: [number, number, string][] = [[-14, -15, '#be185d'], [-4, -17, '#0f766e'], [6, -15, '#1d4ed8'], [15, -18, '#7c3aed'], [-10, -20, '#ea580c'], [10, -21, '#0369a1']];
  for (const [x, z, c] of far) {
    b.add(box(6, 3.6, 0.3, 0xe5e7eb, { x, z }), box(4.2, 0.9, 0.06, mat(Number('0x' + c.slice(1))), { x, y: 2.2, z: z + 0.17 }));
    b.add(box(3, 1.0, 3, mat(Number('0x' + c.slice(1))), { x, y: 6.6, z: z + 1.5 }));
  }
  for (const z of [-13, -19, -25]) b.add(box(44, 0.25, 0.25, 0x94a3b8, { y: 10, z }));
  b.add(sign(5.2, 0.7, [{ text: 'Hall A  ·  Booths 1200 – 1299', size: 0.45 }], '#0b2545', { x: 0, y: 5.2, z: -11.2 }));
  b.add(box(0.02, 4, 0.02, 0x9ca3af, { x: -2.4, y: 5.9, z: -11.2, shadow: false }), box(0.02, 4, 0.02, 0x9ca3af, { x: 2.4, y: 5.9, z: -11.2, shadow: false }));

  // back row: MediMind AI (left), VitalSync (middle), CareChart EMR (right)
  booth(b, -8.5, 9, -7.9, 5.2, 'MediMind AI', 'Clinical AI Scribe — notes that write themselves', '#4338ca', '#312e6b', '1214');
  counter(b, -8.5, -6.4, 2.2, 0xf8fafc, 0x6366f1, 'MediMind AI', '#4338ca');
  b.add(cyl(0.05, 0.05, 1.0, 0x111827, { x: -11.9, z: -8.6 }, 8), box(0.8, 0.05, 0.5, 0x111827, { x: -11.9, z: -8.6 }), group({ x: -11.9, y: 1.75, z: -8.55 }, screen('scribe', 2.2, 1.3)));
  b.add(box(0.4, 0.3, 0.04, glow(0xa5b4fc, 0.8), { x: -8.1, y: 1.1, z: -6.55, shadow: false }), box(0.22, 0.03, 0.15, 0x111827, { x: -9, y: 1.08, z: -6.35 }));
  b.block(group({ x: -5.2, z: -7.2 }, cyl(0.04, 0.04, 1.05, 0x9ca3af, {}, 8), cyl(0.4, 0.4, 0.05, 0xf8fafc, { y: 1.05 }, 16), box(0.36, 0.02, 0.26, 0x1f2937, { y: 1.08 })), -5.2, -7.2, 0.8, 0.8);
  b.add(stool(-5.9, -6.6, 0x4338ca), stool(-4.5, -6.6, 0x4338ca), pottedPlant({ x: -12.6, z: -6.0 }));

  booth(b, 0, 5, -7.9, 5.2, 'VitalSync', 'Remote Patient Monitoring', '#be123c', '#7f1d3a', '1230');
  b.block(group({ x: -0.6, z: -8.2 }, box(1.0, 0.5, 2.0, 0xe5e7eb, { round: 0.05 }), box(0.9, 0.15, 1.9, 0xf8fafc, { y: 0.5, round: 0.06 }), box(0.7, 0.12, 0.4, 0xffffff, { y: 0.62, z: -0.7, round: 0.05 })), -0.6, -8.2, 1.0, 2.0);
  b.add(cyl(0.04, 0.04, 1.7, 0x9ca3af, { x: 0.8, z: -8.6 }, 6), box(0.7, 0.5, 0.1, 0x111827, { x: 0.8, y: 1.5, z: -8.55 }), box(0.6, 0.4, 0.02, glow(0x22c55e, 0.9), { x: 0.8, y: 1.55, z: -8.49, shadow: false }));

  booth(b, 8.5, 9, -7.9, 5.2, 'CareChart EMR', 'One chart. Every care team.', '#0369a1', '#164e6e', '1250');
  counter(b, 8.5, -6.4, 2.2, 0xf8fafc, 0x0ea5e9, 'CareChart', '#0369a1');
  b.add(group({ x: 11.4, y: 1.3, z: -10.1 }, screen('chart', 2.0, 1.15)), box(0.25, 0.02, 0.15, 0xf8fafc, { x: 7.8, y: 1.08, z: -6.3 }), box(0.25, 0.02, 0.15, 0xf8fafc, { x: 8.0, y: 1.08, z: -6.25 }));
  b.block(box(0.7, 1.4, 0.3, 0x0c4a6e, { x: 5.2, z: -6.4 }), 5.2, -6.4, 0.7, 0.3);
  for (let i = 0; i < 3; i++) b.add(box(0.5, 0.3, 0.04, [0x38bdf8, 0xf8fafc, 0x7dd3fc][i], { x: 5.2, y: 0.4 + i * 0.35, z: -6.23, shadow: false }));
  b.add(pottedPlant({ x: 12.6, z: -6.0 }));

  // island row: Nexa Health Cloud (left), info desk (middle), PulseIQ Analytics (right)
  b.add(ground(8, 4.2, '#24346b', { x: -9, y: 0.01, z: 0.6 }, { size: 0.5, line: '#00000022', jitter: 0.06 }));
  b.block(box(1.4, 3.0, 1.4, 0xf8fafc, { x: -9, z: 0.4 }), -9, 0.4, 1.4, 1.4);
  b.add(sign(1.3, 0.9, [{ text: 'Nexa', size: 0.4 }, { text: 'Health Cloud', size: 0.2, weight: 600 }], '#1e3a8a', { x: -9, y: 1.9, z: 1.12 }));
  for (const dx of [-2.6, 2.6]) {
    b.block(box(1.4, 1.0, 0.7, 0xf8fafc, { x: -9 + dx, z: 0.6, round: 0.05 }), -9 + dx, 0.6, 1.4, 0.7);
    const s = box(0.9, 0.55, 0.05, glow(0x93c5fd, 0.8), { x: -9 + dx, y: 1.15, z: 0.55, shadow: false });
    s.rotation.x = -0.3;
    b.add(s);
  }
  b.add(ground(8, 4.2, '#7c3f17', { x: 9, y: 0.01, z: 0.6 }, { size: 0.5, line: '#00000022', jitter: 0.06 }));
  b.block(box(4.4, 2.5, 0.25, 0xf8fafc, { x: 9, z: -0.9 }), 9, -0.9, 4.4, 0.3);
  b.add(group({ x: 9, y: 1.5, z: -0.75 }, screen('dash', 2.6, 1.3)), sign(2.4, 0.5, [{ text: 'PulseIQ Analytics', size: 0.55 }], '#b45309', { x: 9, y: 0.1, z: -0.74 }));
  b.block(box(1.6, 1.0, 0.6, 0x78350f, { x: 11.4, z: 1.6, round: 0.05 }), 11.4, 1.6, 1.6, 0.6);
  b.add(sign(1.4, 0.3, [{ text: 'Free Espresso', size: 0.6 }], '#451a03', { x: 11.4, y: 0.5, z: 1.92 }), cyl(0.1, 0.1, 0.2, 0xf8fafc, { x: 11.0, y: 1.0, z: 1.6 }, 8));
  for (const dx of [-1.6, 0]) b.block(group({ x: 6.6 + dx, z: 1.4 }, box(0.8, 0.45, 0.7, 0xfbbf24, { round: 0.12 }), box(0.8, 0.45, 0.15, 0xfbbf24, { y: 0.4, z: -0.3, round: 0.06 })), 6.6 + dx, 1.4, 0.8, 0.7);
  b.block(box(1.8, 1.05, 0.8, 0x0b2545, { x: 0, z: 0.8, round: 0.08 }), 0, 0.8, 1.8, 0.8);
  b.add(cyl(0.04, 0.04, 2.4, 0x475569, { x: 0, z: 0.7 }, 6), sign(1.8, 0.6, [{ text: 'HIMSS27 Info', size: 0.4 }, { text: 'Maps · Lost & Found', size: 0.22, weight: 600 }], '#0d9488', { x: 0, y: 2.3, z: 0.72 }));

  b.block(box(0.4, 4.5, 22, 0xe5e7eb, { x: -17.4, z: -1 }), -17.5, -1, 0.6, 22);

  // right side: the hallway out to the education sessions
  b.block(box(0.4, 4.5, 6, 0xe5e7eb, { x: 17.2, z: -8.2 }), 17.3, -8.2, 0.6, 6);
  b.block(box(0.4, 4.5, 8, 0xe5e7eb, { x: 17.2, z: 3.2 }), 17.3, 3.2, 0.6, 8);
  b.add(ground(8, 3.4, '#e7e5e4', { x: 21, y: 0.01, z: -3.5 }, { size: 1, line: '#d6d3d1' }), box(0.4, 0.6, 3.6, 0xe5e7eb, { x: 17.2, y: 3.9, z: -3.5 }));
  b.add(cyl(0.04, 0.04, 1.2, 0x475569, { x: 14.6, y: 3.6, z: -1.6 }, 6), cyl(0.04, 0.04, 1.2, 0x475569, { x: 17, y: 3.6, z: -1.6 }, 6));
  b.add(sign(2.8, 0.85, [{ text: 'Education Sessions →', size: 0.38 }, { text: 'Rooms S100 – S106', size: 0.22, weight: 600, color: '#99f6e4' }], '#0b2545', { x: 15.8, y: 2.8, z: -1.6 }));

  // front: low booth counters across the aisle (toward the camera), plants
  const fronts: [number, string, string, string][] = [[-12, 'SecureMed ID', '#334155', '#2a3342'], [-3.5, 'Kindred Telehealth', '#15803d', '#1f4d33'], [5, 'OrbitRx', '#7c3aed', '#3f2a6b'], [13, 'Lumen Imaging', '#0e7490', '#164a57']];
  for (const [x, name, c, floor] of fronts) {
    b.add(ground(6.5, 3.6, floor, { x, y: 0.01, z: 12.2 }, { size: 0.5, line: '#00000022', jitter: 0.06 }), box(4.6, 1.05, 0.7, 0xf8fafc, { x, z: 10.9, round: 0.05 }));
    b.add(sign(3.4, 0.45, [{ text: name, size: 0.6 }], c, { x, y: 1.15, z: 10.9 }), box(0.7, 0.45, 0.05, glow(0xbae6fd, 0.7), { x: x + 1.6, y: 1.1, z: 10.95, shadow: false }));
    b.add(pottedPlant({ x: x - 2.9, z: 11 }));
  }
  for (const [x, z] of [[-16.3, -4.5], [-16.3, 6.6], [4.0, -1.4], [-3.6, -0.4]] as const) b.block(pottedPlant({ x, z }), x, z, 0.7, 0.7);

  // the show floor is lit by rows of high lamps: a few warm-white pools
  for (const x of [-9, 0, 9]) {
    const l = new THREE.PointLight(0xfff4e0, 10, 16, 1.4);
    l.position.set(x, 6, -5);
    b.add(l);
  }

  const look = (i: number, shirt: number, pants: number, more: object = {}) => ({ shirt, pants, skin: SKIN[i % 5], ...more });
  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -17, z1: -9.6, x2: 17.2, z2: 9.2 },
    start: { x: -4, z: 4.6, facing: Math.PI },
    cameraAhead: 3,
    spots: {
      aibooth: { x: -8.5, z: -7.15, facing: 0 },
      emrbooth: { x: 8.5, z: -7.15, facing: 0 },
    },
    exit: { x: 16.2, z: -3.5, r: 1.3 },
    env: {
      sky: 0x2b313c,
      fog: { color: 0x2b313c, near: 40, far: 95 },
      hemi: { sky: 0xf1f5f9, ground: 0x6b7280, intensity: 1.7 },
      sun: { color: 0xffffff, intensity: 1.9, dir: [3, 16, 5] },
      exposure: 1.1,
    },
    walkers: [
      // booth staff and visitors standing at booths
      { look: look(2, 0xbe123c, 0x1f2937, { hairStyle: 'bun', hair: 0x1c1917 }), path: [[1.2, -7.4]], facing: -0.4 },
      { look: look(0, 0x334155, 0x1f2937, { hairStyle: 'short', hair: 0xb45309, backpack: 0x1e293b }), path: [[0.2, -6.0]], facing: Math.PI },
      { look: look(4, 0x1e3a8a, 0x1f2937, { hairStyle: 'short' }), path: [[-11.6, 0.15]], facing: 0 },
      { look: look(1, 0xf8fafc, 0x334155, { hairStyle: 'long', hair: 0x8b5a2b, backpack: 0x0f766e }), path: [[-6.4, 1.6]], facing: Math.PI },
      { look: look(3, 0xb45309, 0x1f2937, { hairStyle: 'short', hair: 0x1c1917 }), path: [[11.4, 0.9]], facing: 0 },
      { look: look(0, 0x0f766e, 0x1e293b, { hairStyle: 'bob', hair: 0xd6a35a }), path: [[11.4, 2.5]], facing: Math.PI },
      { look: look(2, 0x64748b, 0x111827, { hairStyle: 'short', tie: 0x7c2d12, glasses: true }), path: [[-5.2, -6.3]], facing: Math.PI },
      { look: look(3, 0xf8fafc, 0x1e293b, { hairStyle: 'short', tie: 0x0369a1 }), path: [[11.6, -7.6]], facing: 0.4 },
      // walking the aisles
      { look: look(1, 0x0ea5e9, 0x1f2937, { hairStyle: 'short', backpack: 0x111827 }), path: [[-15, -3.6], [14, -3.6]], speed: 1.2 },
      { look: look(4, 0xdb2777, 0x334155, { hairStyle: 'long', hair: 0x1c1917, backpack: 0x475569 }), path: [[14, -2.8], [-15, -2.8]], speed: 1.0 },
      { look: look(0, 0x65a30d, 0x1e293b, { hairStyle: 'spiky', hair: 0x8b5a2b }), path: [[-15, 4.5], [15, 4.5]], speed: 1.3 },
      { look: look(2, 0xf97316, 0x1f2937, { hairStyle: 'bob', hair: 0x2b1a12, backpack: 0x7c2d12 }), path: [[15, 6.8], [-15, 6.8]], speed: 1.1 },
      { look: look(3, 0x7c3aed, 0x111827, { hairStyle: 'short', hair: 0x1c1917, glasses: true }), path: [[-2.6, 7.5], [-2.6, -3.2], [2.6, -3.2], [2.6, 7.5]], speed: 1.0 },
      { look: look(1, 0xfacc15, 0x334155, { hairStyle: 'long', hair: 0xb45309 }), path: [[3, 3.5], [-3, 3.5]], speed: 0.9 },
      { look: look(4, 0xf8fafc, 0x1f2937, { hairStyle: 'short', hair: 0x9ca3af, tie: 0xbe185d }), path: [[-14, -4.2]], facing: 0.6 },
      { look: look(0, 0x1e40af, 0x1e293b, { hairStyle: 'bun', hair: 0x4a2c1d }), path: [[-13.3, -4.6]], facing: -2.4 },
      { look: look(2, 0x15803d, 0x1f2937, { hairStyle: 'short' }), path: [[-4.2, 11.8]], facing: Math.PI },
      { look: look(4, 0x7c3aed, 0x1f2937, { hairStyle: 'bob', hair: 0x1c1917 }), path: [[5.6, 11.8]], facing: Math.PI },
      { look: look(1, 0xe11d48, 0x334155, { hairStyle: 'short', hair: 0x8b5a2b, backpack: 0x0f172a }), path: [[5.2, 9.4]], facing: 0 },
    ],
  };
}
