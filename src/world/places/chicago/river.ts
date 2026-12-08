// 4/5 오후, 시카고 강 리버워크: 매표소에서 건축 보트 투어 표 사기 → 가이드와 인사 → 트랩 건너 배에 타기.
// 초록빛 강을 사이에 두고 맞은편에 검은 윌리스 타워·옥수수 모양 마리나 시티 빌딩, 왼쪽엔 빨간 철골 도개교.
import * as THREE from 'three';
import { bench, box, cyl, ground, group, lampPost, mat, paint, Person, pottedPlant, sign, tree, car } from '../../kit';
import { Builder, type Place } from '../../place';
import { facades, skyscraper } from './millennium';

const WATER_Y = -0.7;
const EDGE = -3.6; // z of the riverwalk edge
const FAR = -11.4; // z of the far bank

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** The ticket booth poster: the skyline at sunset with the Willis Tower and its two antennas. */
function poster(): THREE.Mesh {
  const tex = canvasTex(512, 240, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 240);
    sky.addColorStop(0, '#1e3a8a');
    sky.addColorStop(0.55, '#f59e0b');
    sky.addColorStop(1, '#fde68a');
    g.fillStyle = sky;
    g.fillRect(0, 0, 512, 240);
    g.fillStyle = '#111827';
    for (const [x, w, h] of [[20, 40, 70], [64, 30, 110], [98, 44, 80], [300, 36, 120], [340, 50, 90], [395, 30, 140], [430, 44, 100], [478, 34, 75]]) g.fillRect(x, 200 - h, w, h);
    // Willis Tower: stepped tubes and two antennas
    for (const [x, w, h] of [[170, 66, 120], [180, 46, 150], [190, 26, 168]]) g.fillRect(x, 200 - h, w, h);
    g.fillRect(193, 8, 4, 30);
    g.fillRect(209, 14, 4, 24);
    for (const x of [250, 276]) {
      g.beginPath();
      g.roundRect(x, 92, 20, 108, 8); // Marina City
      g.fill();
    }
    g.fillStyle = '#0f766e';
    g.fillRect(0, 200, 512, 40);
    g.fillStyle = '#f8fafc';
    g.fillRect(120, 204, 120, 12);
    g.fillRect(150, 196, 70, 8);
    g.font = '800 28px sans-serif';
    g.textAlign = 'center';
    g.fillText('SEE CHICAGO FROM THE RIVER', 256, 36);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.4), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  return m;
}

/** A red steel truss along z at x (one side of the bridge). */
function truss(b: Builder, x: number, z1: number, z2: number, y: number) {
  const red = mat(0xa52a2a, { rough: 0.6 });
  const len = z2 - z1;
  b.add(box(0.22, 0.22, len, red, { x, y: y + 1.7, z: (z1 + z2) / 2 }), box(0.22, 0.3, len, red, { x, y, z: (z1 + z2) / 2 }));
  const step = 2.4;
  for (let i = 0; i * step <= len; i++) {
    const z = z1 + i * step;
    b.add(box(0.18, 1.7, 0.18, red, { x, y, z }));
    if (z + step > z2) break;
    const d = box(0.12, Math.hypot(step, 1.7), 0.12, red, { x, z: z + step / 2 });
    d.position.y = y + 0.85;
    d.rotation.x = (i % 2 ? 1 : -1) * Math.atan2(step, 1.7);
    b.add(d);
  }
}

/** Marina City: a round tower of scalloped balconies over a spiral parking garage. */
function corncob(x: number, z: number, h: number): THREE.Mesh {
  const tex = canvasTex(256, 512, (g) => {
    g.fillStyle = '#e7e5e0';
    g.fillRect(0, 0, 256, 512);
    for (let y = 0; y < 400; y += 12) {
      g.fillStyle = '#3b4350';
      for (let x = 0; x < 256; x += 32) {
        g.beginPath();
        g.ellipse(x + 16, y + 7, 13, 4, 0, 0, Math.PI);
        g.fill();
      }
    }
    const cars = ['#dc2626', '#1d4ed8', '#f8fafc', '#111827', '#9ca3af', '#facc15'];
    for (let y = 400; y < 512; y += 14) {
      g.fillStyle = '#2a2f36';
      g.fillRect(0, y + 2, 256, 9);
      for (let x = 2; x < 256; x += 15) if (Math.random() < 0.7) {
        g.fillStyle = cars[Math.floor(Math.random() * cars.length)];
        g.fillRect(x, y + 4, 11, 6);
      }
    }
  });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, h, 28, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  m.position.set(x, h / 2, z);
  m.receiveShadow = true;
  return m;
}

export function buildRiver(): Place {
  const b = new Builder();
  const skin = facades();

  // the riverwalk: warm granite, planters and trees along the back wall
  b.add(ground(80, 14, '#cdbfa6', { x: 0, z: EDGE + 7 }, { size: 0.9, line: '#bba98c', jitter: 0.05 }));
  b.add(box(80, 0.25, 0.6, 0xb8a98f, { z: EDGE - 0.3, y: -0.05 })); // coping
  b.add(box(80, 0.9, 0.5, 0x8f8778, { z: EDGE - 0.35, y: WATER_Y - 0.2 })); // bank wall
  b.add(box(80, 3.2, 0.6, 0x9c9384, { z: EDGE + 13.4 })); // wall up to Wacker Drive
  for (let x = -8; x <= 16; x += 4.8) b.block(group({ x, z: 7.2 }, box(2.6, 0.6, 1.1, 0x6b6357, { round: 0.05 }), tree({ y: 0.6 }, 0.9, 0x86c26a)), x, 7.2, 2.6, 1.1);
  // black railing on the edge, open at the gangway
  const rail = mat(0x1f2937, { rough: 0.5 });
  for (const [x1, x2] of [[-9.2, 3.4], [5.0, 20]] as const) {
    b.add(box(x2 - x1, 0.08, 0.08, rail, { x: (x1 + x2) / 2, y: 1.05, z: EDGE + 0.05 }));
    for (let x = x1; x <= x2 + 0.01; x += 1.2) b.add(box(0.06, 1.05, 0.06, rail, { x, z: EDGE + 0.05 }));
  }

  // the river (Chicago green) and the far bank
  const waterTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#2d6e63';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(200,240,230,${0.06 + Math.random() * 0.12})`;
      g.fillRect(Math.random() * 256, Math.random() * 256, 20 + Math.random() * 50, 2);
    }
  });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.repeat.set(16, 3);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(160, 22), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.25, metalness: 0.15 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER_Y, (EDGE + FAR) / 2);
  b.add(water);
  b.add(box(160, 1.6, 1.0, 0x8f8778, { z: FAR - 0.5, y: WATER_Y }), ground(160, 2.6, '#c9bda7', { z: FAR - 2.3, y: 0.9 }));
  b.add(ground(160, 50, '#b9b2a4', { z: FAR - 28.6, y: 0.88 }));
  for (let x = -40; x <= 40; x += 8) b.add(tree({ x: x + 2, y: 0.9, z: FAR - 2.0 }, 0.8, 0x86c26a));

  // skyline on the far bank: the black Willis Tower, Marina City's twin corncobs, glass and stone towers
  const FZ = FAR - 3.6;
  const dark = skin('dark');
  for (const [dx, dz, h] of [[-3, -3, 62], [0, -3, 84], [3, -3, 62], [-3, 0, 84], [0, 0, 108], [3, 0, 108], [-3, 3, 50], [0, 3, 84], [3, 3, 50]] as const)
    b.add(skyscraper(dark, 3, h, 3, -3 + dx, FZ - 3.5 + dz));
  for (const dx of [-1, 1]) b.add(cyl(0.18, 0.3, 16, 0xe5e7eb, { x: -3 + dx * 0.8, y: 108, z: FZ - 3.5 }, 8));
  b.add(corncob(7.2, FZ - 1.6, 62), corncob(12, FZ - 1.6, 62));
  for (const [x, w, h, style] of [
    [-21, 7, 40, 'stone'],
    [-28, 7, 64, 'glass'],
    [18, 6, 48, 'white'],
    [24.5, 6.5, 70, 'glass'],
  ] as const)
    b.add(skyscraper(skin(style), w, h, 6, x, FZ - 3));
  b.add(box(2.2, 10, 2.2, 0xf1efe9, { x: 18, y: 48, z: FZ - 3 }), cyl(0.2, 1.3, 3, 0xf1efe9, { x: 18, y: 58, z: FZ - 3 }, 8)); // Wrigley-like clock tower

  // a red bascule bridge on the left, its deck over the river and the riverwalk
  const BX = -13;
  const DY = 3.0;
  b.add(box(7, 0.5, 26, 0x4b5563, { x: BX, y: DY - 0.5, z: -5 }), ground(6.4, 26, '#3f444b', { x: BX, y: DY + 0.01, z: -5 }));
  for (let z = -17; z < 8; z += 2.6) {
    const dash = paint(0.12, 1.2, { x: BX, z });
    dash.position.y = DY + 0.02;
    b.add(dash);
  }
  truss(b, BX - 3.4, -16.4, 6.8, DY);
  truss(b, BX + 3.4, -16.4, 6.8, DY);
  b.block(box(1.2, DY - 0.5, 12, 0x8f8778, { x: BX + 3.1, z: EDGE + 6 }), BX + 3.1, EDGE + 6, 1.2, 12); // abutment
  for (const sx of [-1, 1]) b.add(group({ x: BX + sx * 4.6, y: 0.9, z: FAR - 2.4 }, box(1.8, 2.6, 1.8, 0xc4b59a), box(2.1, 0.9, 2.1, 0x4d7c6b, { y: 2.6, round: 0.2 })));
  const bridgeCar = car(0x1d4ed8, { x: BX - 1.4, y: DY, z: -16, ry: Math.PI });
  b.add(bridgeCar);

  // the ticket booth: counter in front, poster and sign behind
  const TX = -5.6;
  const navy = 0x1e3a5f;
  b.block(box(3.2, 1.05, 0.7, navy, { x: TX, z: -0.8, round: 0.04 }), TX, -0.8, 3.2, 0.7);
  b.add(box(3.4, 0.08, 0.9, 0xf8fafc, { x: TX, y: 1.05, z: -0.8 }));
  const price = sign(2.6, 0.62, [{ text: 'Next tour 2:00 PM', size: 0.34, color: '#fde047' }, { text: '75 min · $50 per person', size: 0.26 }], '#0f2a4a', { x: TX, y: 0.25, z: -0.42 });
  b.add(price);
  b.block(box(3.6, 2.7, 0.25, navy, { x: TX, z: -2.75 }), TX, -2.75, 3.6, 0.25);
  const art = poster();
  art.position.set(TX, 1.75, -2.61);
  b.add(art);
  b.add(box(3.8, 0.12, 0.5, 0xf8fafc, { x: TX, y: 2.7, z: -2.6 }));
  const top = sign(4.0, 0.85, [{ text: 'Architecture River Cruise', size: 0.42, color: '#ffffff' }, { text: 'TICKETS', size: 0.28, color: '#fde047' }], '#0f2a4a', { x: TX, y: 2.84, z: -2.5 });
  top.rotation.x = -0.3;
  b.add(top);

  // the tour boat at the dock: navy hull, cabin, open top deck with blue seats
  const boat = group({ x: 3.4, y: WATER_Y, z: EDGE - 2.7 });
  const L = 13;
  boat.add(box(L, 1.0, 3.4, navy, { y: -0.3, round: 0.3 }));
  for (const sx of [-1, 1]) {
    const end = cyl(1.7, 1.5, 1.0, navy, { x: (sx * L) / 2, y: -0.3 }, 16);
    end.scale.x = sx > 0 ? 0.9 : 0.5;
    boat.add(end);
  }
  boat.add(box(L + 1.2, 0.14, 3.44, 0xf8fafc, { y: 0.66 }));
  boat.add(box(10, 1.2, 3.0, 0xf8fafc, { y: 0.8, round: 0.08 }));
  boat.add(box(9.6, 0.55, 3.04, mat(0x1e293b, { rough: 0.2 }), { y: 1.15, shadow: false }));
  boat.add(box(10.6, 0.1, 3.3, 0xd1d5db, { y: 2.0 }));
  for (let i = 0; i < 8; i++) {
    const x = -4.2 + i * 1.2;
    boat.add(box(0.42, 0.42, 2.4, 0x2563eb, { x, y: 2.1 }), box(0.1, 0.5, 2.4, 0x1d4ed8, { x: x - 0.2, y: 2.5 }));
  }
  for (const z of [-1.62, 1.62]) boat.add(box(10.6, 0.06, 0.06, 0xf8fafc, { y: 2.85, z }));
  const name = sign(4.4, 0.42, [{ text: 'ARCHITECTURE RIVER CRUISE', size: 0.6, color: '#ffffff' }], '#1e3a5f', { x: -2.6, y: 2.12, z: 1.66 });
  boat.add(name);
  for (const [x, z, look] of [
    [-2.6, 0.6, { shirt: 0xf97316, pants: 0x1f2937, skin: 0xffdbac, hairStyle: 'long' as const, hair: 0xd6a35a }],
    [1.0, -0.4, { shirt: 0x14b8a6, pants: 0x334155, skin: 0x8d5524, hairStyle: 'short' as const }],
    [3.4, 0.8, { shirt: 0xf8fafc, pants: 0x1e3a8a, skin: 0xe0ac69, hat: { color: 0xdc2626, kind: 'cap' as const } }],
  ] as const) {
    const p = new Person(look);
    p.root.position.set(x, 2.05, z);
    p.root.rotation.y = 0.4;
    boat.add(p.root);
  }
  b.add(boat);
  b.solid(3.4, EDGE - 2.7, L + 2, 3.4);

  // gangway from the riverwalk to the boat, under a boarding arch
  const GX = 4.2;
  b.add(box(1.2, 0.1, 1.6, 0x9ca3af, { x: GX, y: -0.05, z: EDGE - 0.75 }));
  for (const sx of [-0.6, 0.6]) b.add(box(0.04, 0.5, 1.6, 0xf8fafc, { x: GX + sx, y: 0.05, z: EDGE - 0.75 }), box(0.08, 2.6, 0.12, navy, { x: GX + sx * 1.6, z: EDGE + 0.3 }));
  b.add(sign(2.6, 0.5, [{ text: 'BOARDING · Architecture Tour', size: 0.5, color: '#ffffff' }], '#1e3a5f', { x: GX, y: 2.6, z: EDGE + 0.3 }));

  // riverwalk life: benches, lamps, a café, the Chicago flag
  b.block(bench({ x: -1.8, z: 3.8, ry: Math.PI }, 0x8b5a2b, 2.2), -1.8, 3.8, 2.2, 0.6);
  b.block(bench({ x: 9.4, z: 3.8, ry: Math.PI }, 0x8b5a2b, 2.2), 9.4, 3.8, 2.2, 0.6);
  for (const x of [-8.4, 1.2, 8.6, 15.6]) b.block(lampPost({ x, z: EDGE + 0.6 }), x, EDGE + 0.6, 0.3, 0.3);
  for (const [x, z, c] of [[12.8, 0.6, 0xdc2626], [15.4, 2.4, 0x1d4ed8]] as const) {
    b.block(group({ x, z }, cyl(0.45, 0.45, 0.06, 0xf8fafc, { y: 0.72 }, 14), cyl(0.05, 0.05, 0.72, 0x6b7280, {}, 6)), x, z, 0.9, 0.9);
    b.add(cyl(0.03, 0.03, 2.2, 0x6b7280, { x, z }, 6), cyl(0.02, 1.2, 0.4, c, { x, y: 2.1, z }, 10));
  }
  b.block(pottedPlant({ x: -8.6, z: 2.2 }), -8.6, 2.2, 0.7, 0.7);
  const flagTex = canvasTex(192, 128, (g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 192, 128);
    g.fillStyle = '#7ec8f5';
    g.fillRect(0, 18, 192, 20);
    g.fillRect(0, 90, 192, 20);
    g.fillStyle = '#e11d2e';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      for (let k = 0; k < 12; k++) {
        const r = k % 2 ? 6 : 15;
        const a = (k / 12) * Math.PI * 2;
        g.lineTo(33 + i * 42 + Math.sin(a) * r, 64 - Math.cos(a) * r);
      }
      g.fill();
    }
  });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.9 }));
  flag.position.set(7.2 + 0.78, 3.4, EDGE + 0.4);
  b.block(cyl(0.05, 0.06, 4, 0xe5e7eb, { x: 7.2, z: EDGE + 0.4 }, 8), 7.2, EDGE + 0.4, 0.2, 0.2).add(flag);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -9.4, z1: EDGE + 0.25, x2: 16.6, z2: 6.4 },
    start: { x: 0.8, z: 2.6, facing: Math.PI },
    cameraAhead: 5,
    spots: {
      ticket: { x: TX, z: -1.6, facing: 0 },
      guide: { x: 2.6, z: EDGE + 0.75, facing: 0.5 },
    },
    exit: { x: GX, z: EDGE + 0.8, r: 0.9 },
    env: {
      sky: 0x8ec5ee,
      fog: { color: 0xc8dff0, near: 60, far: 170 },
      hemi: { sky: 0xe0f0ff, ground: 0x8a8070, intensity: 1.2 },
      sun: { color: 0xffe8c8, intensity: 2.5, dir: [8, 12, 7] },
      exposure: 1.05,
    },
    walkers: [
      { look: { shirt: 0xfacc15, pants: 0x1e293b, skin: 0xc68642, hairStyle: 'bob', hair: 0x1c1917 }, path: [[-8, 1.4], [15.6, 1.4]], speed: 1.1 },
      { look: { shirt: 0x7c3aed, pants: 0x334155, skin: 0xf3cfb3, hairStyle: 'short', hair: 0x8b5a2b, backpack: 0x0f766e }, path: [[15, 4.6], [-7.6, 4.6]], speed: 1.3 },
      { look: { shirt: 0xef4444, pants: 0x1f2937, skin: 0x8d5524, hairStyle: 'short', hair: 0x1c1917 }, path: [[10.6, EDGE + 0.6]], facing: Math.PI },
      { look: { shirt: 0x38bdf8, pants: 0xf8fafc, skin: 0xffdbac, hairStyle: 'long', hair: 0xd6a35a }, path: [[11.4, EDGE + 0.6]], facing: Math.PI - 0.4 },
      { look: { shirt: 0x22c55e, pants: 0x1f2937, skin: 0xe0ac69, hairStyle: 'spiky', scale: 0.72 }, path: [[-3.8, -0.2]], facing: -0.6 },
    ],
    update: (t, dt) => {
      waterTex.offset.x += dt * 0.012;
      boat.position.y = WATER_Y + Math.sin(t * 1.3) * 0.04;
      boat.rotation.z = Math.sin(t * 0.9) * 0.008;
      bridgeCar.position.z = ((t * 4) % 24) - 17;
    },
  };
}
