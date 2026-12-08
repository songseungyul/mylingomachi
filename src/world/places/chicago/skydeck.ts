// 4/7 저녁, 윌리스 타워 103층 스카이덱: 매표소에서 표 사기 → 유리 상자 “레지” 앞 안내 직원 → 엘리베이터로 내려가기.
// 어두운 전망층, 바닥부터 천장까지 유리창 너머 442m 아래로 반짝이는 시카고 야경과 검은 미시간 호수.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, glass, glow, ground, group, mat, sign } from '../../kit';
import { Builder, type Place } from '../../place';
import { facades, windowBox } from './millennium';

const WZ = -5; // z of the window wall
const H = 3.8; // floor-to-ceiling height
const CITY_Y = -90; // the streets far below
const LEDGES = [-2.0, 2.6]; // x of the glass boxes
const LW = 2.4; // ledge width
const LD = 1.3; // how far a ledge sticks out

/** The city at night far below: a glowing street grid, lit towers merged into one mesh, the dark lake. */
function nightCity(b: Builder, skin: THREE.MeshStandardMaterial) {
  const BLOCK = 36;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 768;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0c101c';
  g.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = Math.random() < 0.7 ? 'rgba(255,214,150,0.7)' : 'rgba(170,200,255,0.6)';
    g.fillRect(Math.random() * 1024, Math.random() * 768, 2, 2);
  }
  for (let k = 0; k <= 16; k++) {
    const wide = k % 4 === 0;
    g.fillStyle = wide ? '#ffd27a' : '#d98a3a';
    g.fillRect(k * 64 - (wide ? 5 : 3), 0, wide ? 10 : 7, 768);
    if (k <= 12) g.fillRect(0, k * 64 - (wide ? 5 : 3), 1024, wide ? 10 : 7);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const streets = new THREE.Mesh(new THREE.PlaneGeometry(16 * BLOCK, 12 * BLOCK), new THREE.MeshBasicMaterial({ map: tex }));
  streets.rotation.x = -Math.PI / 2;
  streets.position.set(0, CITY_Y, -6 * BLOCK - 40);
  b.add(streets);

  // Lake Michigan on the right (east), with the lit shore drive and a pier
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(400, 700), new THREE.MeshBasicMaterial({ color: 0x050816 }));
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(2 * BLOCK + 200, CITY_Y + 0.3, -200);
  b.add(lake);
  b.add(box(2, 0.6, 700, glow(0xffc46b, 1.4), { x: 2 * BLOCK + 1, y: CITY_Y, z: -200, shadow: false }));
  b.add(box(70, 1, 5, glow(0xfff1c1, 1.2), { x: 2 * BLOCK + 36, y: CITY_Y, z: -160, shadow: false }));

  // towers: random sizes, taller toward the Loop in the middle; roofs dark
  const geos: THREE.BufferGeometry[] = [];
  const tops: [number, number, number][] = [];
  for (let bx = -9; bx < 2; bx++)
    for (let bz = 1; bz < 12; bz++) {
      const cx = (bx + 0.5) * BLOCK;
      const cz = -40 - (bz + 0.5) * BLOCK;
      const loop = Math.max(0, 1 - Math.hypot(cx + 20, cz + 150) / 170);
      for (let i = 0; i < 3; i++) {
        if (Math.random() < 0.25) continue;
        const w = 9 + Math.random() * 9;
        const d = 9 + Math.random() * 9;
        const h = 5 + Math.random() * (8 + loop * 34);
        const x = cx + (i - 1) * 10 + (Math.random() - 0.5) * 4;
        const z = cz + (Math.random() - 0.5) * 16;
        const geo = windowBox(w, h, d);
        const uv = geo.attributes.uv as THREE.BufferAttribute;
        for (const k of [0, 1, 2, 3, 4, 5, 6, 7, 16, 17, 18, 19, 20, 21, 22, 23]) uv.setXY(k, uv.getX(k) * 2.5, uv.getY(k) * 2.5); // small windows: far away
        geo.translate(x, CITY_Y + h / 2, z);
        geos.push(geo);
        if (h > 30) tops.push([x, CITY_Y + h, z]);
      }
    }
  skin.emissiveIntensity = 1.9;
  const city = new THREE.Mesh(mergeGeometries(geos.map((g) => (g.clearGroups(), g))), skin);
  b.add(city);
  const red = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  for (const [x, y, z] of tops) b.add(box(1.2, 1.2, 1.2, red, { x, y, z, shadow: false }));
  return red;
}

/** One glass box sticking out of the window wall: floor, sides, front and roof of glass, thin black edges. */
function ledge(b: Builder, x: number) {
  const pane = glass(0xbfe3ff, 0.16);
  const edge = mat(0x0b0c10);
  const z = WZ - LD / 2;
  b.add(box(LW, 0.05, LD, glass(0xd7efff, 0.22), { x, y: -0.05, z, shadow: false }));
  b.add(box(LW, H - 0.6, 0.03, pane, { x, z: WZ - LD, shadow: false }), box(LW, 0.03, LD, pane, { x, y: H - 0.6, z, shadow: false }));
  for (const sx of [-1, 1]) {
    b.add(box(0.03, H - 0.6, LD, pane, { x: x + (sx * LW) / 2, z, shadow: false }));
    b.add(box(0.07, H - 0.6, 0.07, edge, { x: x + (sx * LW) / 2, z: WZ - LD }));
    b.add(box(0.07, 0.07, LD, edge, { x: x + (sx * LW) / 2, y: H - 0.63, z }), box(0.07, 0.07, LD, edge, { x: x + (sx * LW) / 2, z }));
  }
  b.add(box(LW, 0.07, 0.07, edge, { x, y: H - 0.63, z: WZ - LD }), box(LW, 0.07, 0.07, edge, { x, z: WZ - LD }));
}

export function buildSkydeck(): Place {
  const b = new Builder();
  const skin = facades();
  const red = nightCity(b, skin('night'));

  // the deck: dark polished floor on a thick slab
  b.add(ground(27.6, 22, '#323646', { z: WZ + 11 }, { size: 0.9, line: '#23252f', jitter: 0.06 }));
  b.add(box(27.8, 1.6, 22.2, 0x111318, { y: -1.61, z: WZ + 11, shadow: false }));

  // floor-to-ceiling windows on three sides; the far wall opens into the two ledges
  const pane = glass(0x9fb8e8, 0.1);
  const frame = mat(0x0b0c10, { rough: 0.5 });
  const openings = LEDGES.map((x) => [x - LW / 2, x + LW / 2]);
  const solid: [number, number][] = [];
  let from = -13.8;
  for (const [a, c] of openings) {
    solid.push([from, a]);
    from = c;
  }
  solid.push([from, 13.8]);
  for (const [x1, x2] of solid) {
    b.add(box(x2 - x1, H, 0.04, pane, { x: (x1 + x2) / 2, z: WZ, shadow: false }));
    b.solid((x1 + x2) / 2, WZ - 0.7, x2 - x1, 1.6);
  }
  b.add(box(27.8, 0.3, 0.3, frame, { y: H, z: WZ }), box(27.8, 0.18, 0.3, frame, { z: WZ }));
  for (let x = -13.8; x <= 13.81; x += 1.53) if (!openings.some(([a, c]) => x > a - 0.1 && x < c + 0.1)) b.add(box(0.09, H, 0.12, frame, { x, z: WZ }));
  for (const sx of [-13.8, 13.8]) {
    b.add(box(0.04, H, 22, pane, { x: sx, z: WZ + 11, shadow: false }), box(0.3, 0.3, 22, frame, { x: sx, y: H, z: WZ + 11 }));
    for (let z = WZ; z <= WZ + 22; z += 1.45) b.add(box(0.12, H, 0.09, frame, { x: sx, z }));
  }
  for (const x of LEDGES) ledge(b, x);
  b.add(box(27.6, 0.03, 0.08, glow(0x38bdf8, 0.8), { z: WZ + 0.2, shadow: false })); // light strip along the glass
  b.add(sign(2.4, 0.5, [{ text: 'THE LEDGE', size: 0.62, color: '#e0f2fe' }], '#0b1020', { x: (LEDGES[0] + LEDGES[1]) / 2, y: 2.9, z: WZ + 0.12 }, '#38bdf8'));
  b.add(sign(1.5, 0.85, [{ text: 'THE LEDGE', size: 0.24, color: '#38bdf8' }, { text: 'Wait: about', size: 0.17 }, { text: '30 min', size: 0.24, color: '#fde047' }], '#0b1020', { x: 5.4, y: 0.9, z: WZ + 1.3 }));
  b.block(box(0.08, 0.9, 0.08, 0x9ca3af, { x: 5.4, z: WZ + 1.3 }), 5.4, WZ + 1.3, 1.5, 0.3);

  // queue lane with stanchions and blue belts, toward the ledges
  for (const z of [WZ + 1.4, WZ + 2.6]) {
    for (const x of [-4.9, -3.7]) b.add(box(0.1, 0.95, 0.1, 0xc0c4cc, { x, z }), box(0.32, 0.05, 0.32, 0x6b7280, { x, z }));
    b.add(box(1.2, 0.08, 0.03, 0x2563eb, { x: -4.3, y: 0.84, z, shadow: false }));
    b.solid(-4.3, z, 1.3, 0.16);
  }

  // ticket counter with the glowing Skydeck sign behind it
  const TX = -7.6;
  b.block(box(3.2, 1.05, 0.7, 0x1c1f27, { x: TX, z: -1.4, round: 0.04 }), TX, -1.4, 3.2, 0.7);
  b.add(box(3.3, 0.07, 0.85, 0xe5e7eb, { x: TX, y: 1.05, z: -1.4 }), box(3.0, 0.08, 0.02, glow(0x38bdf8, 1.4), { x: TX, y: 0.82, z: -1.04, shadow: false }));
  b.block(box(4.0, 2.6, 0.25, 0x15171e, { x: TX, z: -3.4 }), TX, -3.4, 4.0, 0.25);
  const logo = sign(3.8, 1.0, [{ text: 'SKYDECK CHICAGO', size: 0.38, color: '#e0f2fe' }, { text: '103', size: 0.36, color: '#38bdf8' }], '#0b1020', { x: TX, y: 2.62, z: -3.3 }, '#38bdf8');
  logo.rotation.x = -0.2;
  b.add(logo);
  b.add(sign(3.4, 1.3, [{ text: 'Tickets', size: 0.24, color: '#38bdf8' }, { text: '1,353 ft · 412 m up', size: 0.18 }, { text: 'The Ledge included', size: 0.16, color: '#cbd5e1' }], '#111827', { x: TX, y: 1.1, z: -3.26 }));

  // info panels
  b.block(box(0.1, 1.0, 0.1, 0x9ca3af, { x: -6.2, z: 2.0 }), -6.2, 2.0, 1.8, 0.3);
  const info = sign(1.8, 1.0, [{ text: 'WILLIS TOWER', size: 0.2, color: '#38bdf8' }, { text: '110 floors · 1973', size: 0.15 }, { text: 'On a clear day you can', size: 0.12, color: '#cbd5e1' }, { text: 'see 4 states!', size: 0.15, color: '#fde047' }], '#0b1020', { x: -6.2, y: 0.95, z: 2.0 });
  info.rotation.x = -0.35;
  b.add(info);
  b.add(sign(2.2, 0.45, [{ text: 'Lake Michigan →', size: 0.55, color: '#e0f2fe' }], '#0b1020', { x: 11.4, y: 2.9, z: WZ + 0.12 }));

  // low cushioned benches facing the view
  for (const x of [-2.4, 5.0]) b.block(group({ x, z: 0.9 }, box(2.6, 0.38, 0.8, 0x1c1f27, { round: 0.06 }), box(2.5, 0.08, 0.72, 0x475569, { y: 0.38, round: 0.03 })), x, 0.9, 2.6, 0.8);

  // elevator core on the right: two steel doors, the way down
  const EX = 10.9;
  b.block(box(5, H, 2.6, 0x23262f, { x: EX, z: -0.7 }), EX, -0.7, 5, 2.6);
  for (const dx of [-1.2, 1.2]) {
    b.add(box(1.3, 2.3, 0.06, mat(0xa1a1aa, { metal: 0.7, rough: 0.3 }), { x: EX + dx, z: 0.62 }));
    b.add(box(0.02, 2.3, 0.07, 0x3f3f46, { x: EX + dx, z: 0.63 }), box(0.3, 0.12, 0.04, glow(0xfde68a, 1.2), { x: EX + dx, y: 2.45, z: 0.62, shadow: false }));
  }
  b.add(sign(3.6, 0.6, [{ text: 'Elevators · Exit', size: 0.6, color: '#ffffff' }], '#0b1020', { x: EX, y: 2.8, z: 0.64 }, '#38bdf8'));

  const warm = new THREE.PointLight(0xffd9a8, 14, 12, 1.5);
  warm.position.set(TX, 3.2, -0.6);
  const cool = new THREE.PointLight(0xbfdbfe, 12, 14, 1.5);
  cool.position.set(1.5, 3.4, -2.6);
  b.add(warm, cool);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -13.5, z1: WZ - LD + 0.12, x2: 13.5, z2: 6.1 },
    start: { x: 1.6, z: 3.4, facing: Math.PI },
    cameraAhead: 3.5,
    spots: {
      ticket: { x: TX, z: -2.25, facing: 0 },
      ledge: { x: (LEDGES[0] + LEDGES[1]) / 2, z: WZ + 0.75, facing: 0.3 },
    },
    exit: { x: EX, z: 1.8, r: 1.0 },
    env: {
      sky: 0x272650,
      fog: { color: 0x272650, near: 70, far: 290 },
      hemi: { sky: 0xa3b0e6, ground: 0x3a3350, intensity: 1.3 },
      sun: { color: 0xc9d4ff, intensity: 1.0, dir: [-4, 14, 8] },
      exposure: 1.15,
    },
    walkers: [
      { look: { shirt: 0xf472b6, pants: 0x1f2937, skin: 0xffdbac, hairStyle: 'long', hair: 0x8b5a2b }, path: [[LEDGES[1] + 0.4, WZ - 0.75]], facing: Math.PI },
      { look: { shirt: 0xfacc15, pants: 0x1d4ed8, skin: 0x8d5524, hairStyle: 'short', scale: 0.7 }, path: [[LEDGES[1] - 0.5, WZ - 0.6]], facing: Math.PI - 0.3 },
      { look: { shirt: 0x6366f1, pants: 0x334155, skin: 0xe0ac69, hairStyle: 'bob', hair: 0x1c1917 }, path: [[-12.2, WZ + 0.7]], facing: Math.PI },
      { look: { shirt: 0xf8fafc, pants: 0x1f2937, skin: 0xc68642, hairStyle: 'short', hair: 0x1c1917, glasses: true }, path: [[7.4, WZ + 0.7]], facing: Math.PI + 0.25 },
      { look: { shirt: 0x14b8a6, pants: 0x334155, skin: 0xf3cfb3, hairStyle: 'bun', hair: 0xd6a35a }, path: [[-11, 4.4], [7, 4.4]], speed: 0.9 },
      { look: { shirt: 0xb91c1c, pants: 0x111827, skin: 0xffdbac, hairStyle: 'spiky', hair: 0x2b1a12 }, path: [[-4.3, WZ + 2.0]], facing: Math.PI / 2 },
    ],
    update: (t) => {
      red.color.setHex(Math.sin(t * 2.2) > 0 ? 0xff2a2a : 0x4a0d0d);
    },
  };
}
