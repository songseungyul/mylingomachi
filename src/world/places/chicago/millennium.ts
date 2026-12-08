// 4/5 오전, 밀레니엄 파크: 클라우드 게이트(“더 빈”) 앞 시카고 시민 → 관광객 사진 → 핫도그 수레 → 강가 길로.
// 하늘과 빌딩을 비추는 거울 콩 조형물, 뒤로 노란 택시가 다니는 미시간 애비뉴와 빌딩 숲, 봄 잔디와 나무.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { bench, box, car, cyl, ground, group, lampPost, mat, paint, sign, tree } from '../../kit';
import { Builder, type Place } from '../../place';

// ───────── Chicago buildings (also used by the river and the Skydeck) ─────────

export type Facade = 'glass' | 'stone' | 'dark' | 'white' | 'night';

const CELL = 1.25; // one window cell (about a floor) in world units
const TILE = 8 * CELL; // a facade texture holds 8 x 8 cells

/**
 * A box whose walls repeat the window texture at real size (one cell = CELL units).
 * Roof and bottom sample one plain spot of the texture (a wall or spandrel colour):
 * the world's unloading expects one material per mesh, so no material arrays.
 */
export function windowBox(w: number, h: number, d: number): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const spans = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++)
    for (let i = f * 4; i < f * 4 + 4; i++)
      if (f === 2 || f === 3) uv.setXY(i, 10 / 256, 2 / 256);
      else uv.setXY(i, (uv.getX(i) * spans[f][0]) / TILE, (uv.getY(i) * spans[f][1]) / TILE);
  return geo;
}

/** Facade materials drawn on canvases; one set per place (the world disposes them with the place). */
export function facades(): (style: Facade) => THREE.MeshStandardMaterial {
  const cache = new Map<Facade, THREE.MeshStandardMaterial>();
  return (style) => {
    const known = cache.get(style);
    if (known) return known;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    const bg = { glass: '#7da6c7', stone: '#d6cab2', dark: '#17191d', white: '#eceef0', night: '#10131c' }[style];
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < 8; col++) {
        const x = col * 32;
        const y = row * 32;
        if (style === 'glass') {
          g.fillStyle = `rgba(255,255,255,${0.05 + Math.random() * 0.18})`;
          g.fillRect(x, y, 32, 26);
          g.fillStyle = '#4d6f8c';
          g.fillRect(x, y + 26, 32, 6);
          g.fillStyle = '#dbe7f0';
          g.fillRect(x, y, 2, 32);
        } else if (style === 'stone') {
          g.fillStyle = '#3f5164';
          g.fillRect(x + 7, y + 6, 18, 21);
          g.fillStyle = '#b9ab90';
          g.fillRect(x + 5, y + 27, 22, 3);
        } else if (style === 'dark') {
          g.fillStyle = Math.random() < 0.15 ? '#6b5a45' : '#3e3529'; // bronze glass
          g.fillRect(x + 3, y + 3, 26, 25);
          g.fillStyle = '#0b0c0e';
          g.fillRect(x + 14, y, 4, 32);
        } else if (style === 'white') {
          g.fillStyle = '#8fa9bf';
          g.fillRect(x + 4, y + 4, 9, 24);
          g.fillRect(x + 19, y + 4, 9, 24);
        } else {
          const r = Math.random();
          g.fillStyle = r < 0.32 ? '#ffd98a' : r < 0.42 ? '#fff3c4' : r < 0.47 ? '#9ec5ff' : '#232838';
          g.fillRect(x + 5, y + 6, 22, 18);
        }
      }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    const side = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: style === 'glass' ? 0.25 : 0.8,
      metalness: style === 'glass' ? 0.35 : 0,
      ...(style === 'night' ? { emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.1 } : {}),
    });
    cache.set(style, side);
    return side;
  };
}

/** A tower standing on y=0, centred on (x, z). */
export function skyscraper(skin: THREE.Material, w: number, h: number, d: number, x: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(windowBox(w, h, d), skin);
  m.position.set(x, h / 2, z);
  m.receiveShadow = true;
  return m;
}

// ───────── Cloud Gate ─────────

/** What the mirror reflects: blue sky with clouds, the skyline around the horizon, the plaza below. */
function reflection(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#2f78cc');
  sky.addColorStop(1, '#d4e9f9');
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 256);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 16; i++) {
    g.beginPath();
    g.ellipse(Math.random() * 1024, 50 + Math.random() * 130, 30 + Math.random() * 50, 9 + Math.random() * 8, 0, 0, Math.PI * 2);
    g.fill();
  }
  const tones = ['#5b6b7c', '#8ea6bd', '#b9ad96', '#2a2e35', '#cfd5db', '#6f8fae'];
  for (let x = 0; x < 1024; ) {
    const bw = 16 + Math.random() * 34;
    const bh = 30 + Math.random() * 140 * (0.5 + 0.5 * Math.sin((x / 1024) * Math.PI * 2) ** 2);
    g.fillStyle = tones[Math.floor(Math.random() * tones.length)];
    g.fillRect(x, 258 - bh, bw, bh);
    g.fillStyle = 'rgba(20,30,45,0.35)';
    for (let y = 262 - bh; y < 250; y += 7) g.fillRect(x + 3, y, bw - 6, 3);
    x += bw + Math.random() * 5;
  }
  const floor = g.createLinearGradient(0, 256, 0, 512);
  floor.addColorStop(0, '#5f5c57');
  floor.addColorStop(0.3, '#8a857c');
  floor.addColorStop(1, '#aaa499');
  g.fillStyle = floor;
  g.fillRect(0, 256, 1024, 256);
  g.fillStyle = '#6a9a4f';
  for (let x = 0; x < 1024; x += 22) g.fillRect(x, 256, 14, 6 + Math.random() * 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

/** The Bean: a polished steel ellipsoid with the arch (omphalos) underneath, feet on the ground. */
function cloudGate(x: number, z: number): THREE.Mesh {
  let geo: THREE.BufferGeometry = new THREE.SphereGeometry(1, 72, 44);
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo); // weld the seam so the mirror has no crease
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    let py = pos.getY(i);
    const pz = pos.getZ(i);
    if (py < 0) {
      const t = Math.max(0, Math.min(1, 1 - (px / 0.72) ** 2 - (pz / 1.6) ** 2));
      py *= 1 - 0.95 * t * t * (3 - 2 * t);
    } else py *= 0.94;
    pos.setY(i, py);
  }
  geo.scale(4.6, 2.7, 3.0);
  geo.computeVertexNormals();
  const steel = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06, envMap: reflection(), envMapIntensity: 1.15 });
  const bean = new THREE.Mesh(geo, steel);
  bean.position.set(x, 0.69 * 2.7, z);
  bean.castShadow = true;
  return bean;
}

/** A striped red-and-yellow umbrella on a pole, top at y. */
function umbrella(x: number, y: number, z: number, r: number): THREE.Group {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 8;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#facc15' : '#dc2626';
    g.fillRect(i * 32, 0, 32, 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(r, 0.5, 16, 1, true), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 }));
  canopy.position.y = y - 0.25;
  canopy.castShadow = true;
  return group({ x, z }, cyl(0.035, 0.035, y, 0x9ca3af, {}, 6), canopy);
}

/** A steel hot dog cart, front toward +z, with a tilted sign so it reads from above. */
function hotDogCart(b: Builder, x: number, z: number) {
  const steel = mat(0xd4d4d8, { metal: 0.6, rough: 0.3 });
  const g = group({ x, z });
  g.add(box(2.4, 0.75, 1.1, steel, { y: 0.3, round: 0.05 }));
  g.add(box(2.42, 0.22, 1.12, 0xdc2626, { y: 0.32 }));
  g.add(box(2.5, 0.06, 1.2, 0xe5e7eb, { y: 1.05 }));
  g.add(box(0.9, 0.18, 0.6, steel, { x: -0.6, y: 1.11, z: -0.1, round: 0.04 })); // steamer
  g.add(cyl(0.06, 0.06, 0.24, 0xfacc15, { x: 0.35, y: 1.11, z: -0.25 }, 8), cyl(0.06, 0.06, 0.24, 0xdc2626, { x: 0.52, y: 1.11, z: -0.25 }, 8), cyl(0.08, 0.08, 0.14, 0x22c55e, { x: 0.72, y: 1.11, z: -0.25 }, 8));
  for (let i = 0; i < 3; i++) g.add(box(0.34, 0.08, 0.12, 0xf5d08a, { x: 0.1 + i * 0.4, y: 1.11, z: 0.05, round: 0.04 })); // buns
  for (const sx of [-1.24, 1.24]) {
    const wheel = cyl(0.32, 0.32, 0.08, 0x1f2937, {}, 14);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(sx, 0.32, 0);
    g.add(wheel);
  }
  const header = sign(2.5, 0.56, [{ text: 'Chicago Style Hot Dogs', size: 0.56, color: '#b91c1c' }], '#fde047', { y: 1.12, z: 0.52 }, '#b91c1c');
  header.rotation.x = -0.45;
  g.add(header);
  b.block(g, x, z, 2.6, 1.2);
  b.add(umbrella(x + 1.0, 2.9, z - 0.45, 1.15));
  // menu board on a stand next to the cart
  const menu = sign(1.1, 0.9, [{ text: 'MENU', size: 0.2, color: '#fde047' }, { text: 'Hot Dog  $5', size: 0.16 }, { text: 'Polish  $7', size: 0.16 }, { text: 'Soda  $2', size: 0.16 }], '#7f1d1d', { x: x + 2.0, y: 0.7, z: z + 0.1 });
  menu.rotation.x = -0.3;
  b.add(menu);
  b.block(box(0.08, 0.75, 0.08, 0x374151, { x: x + 2.0, z: z + 0.1 }), x + 2.0, z + 0.1, 1.1, 0.3);
}

export function buildMillennium(): Place {
  const b = new Builder();
  const skin = facades();

  b.add(ground(260, 260, '#6fa457', { y: -0.02 }));
  b.add(ground(25, 16.6, '#d8d3c8', { x: 1.5, z: -0.3 }, { size: 1.0, line: '#c6c0b3', jitter: 0.04 })); // AT&T Plaza granite
  b.add(ground(12, 1.6, '#cbbd9e', { x: -14, z: 4.2 }), ground(12, 1.8, '#cbbd9e', { x: 18.2, z: 3.6, y: 0.006 })); // lawn path, path out

  // Michigan Avenue at the back: sidewalks, road, yellow cabs, then the wall of towers
  b.add(ground(90, 1.4, '#c9c4b8', { z: -9.3 }), ground(90, 3.6, '#3f444b', { z: -11.8 }), ground(90, 1.6, '#c9c4b8', { z: -14.4 }));
  for (let x = -40; x < 40; x += 3) b.add(paint(1.4, 0.12, { x, z: -11.8 }));
  const cabs = [0, 1, 2].map((i) => {
    const cab = car(0xfacc15, { x: -18 + i * 15, z: i % 2 ? -12.7 : -10.9, ry: i % 2 ? -Math.PI / 2 : Math.PI / 2 });
    cab.add(box(0.5, 0.2, 0.25, 0xf8fafc, { y: 1.18, z: -0.25 }));
    b.add(cab);
    return cab;
  });
  for (const [x, w, h, style] of [
    [-25, 7, 38, 'stone'],
    [-17.5, 7.5, 60, 'glass'],
    [-10, 7, 34, 'stone'],
    [-2.4, 7.5, 72, 'dark'],
    [5.4, 7, 46, 'white'],
    [13, 7.5, 56, 'glass'],
    [20.5, 7, 40, 'stone'],
    [28, 7.5, 52, 'dark'],
  ] as const) {
    b.add(skyscraper(skin(style), w, h, 6, x, -18.2));
    if (style === 'stone') b.add(box(w - 0.4, 0.12, 0.9, 0x166534, { x, y: 2.6, z: -14.8 })); // awning
  }
  b.add(box(7.5, 8, 0.8, 0xb9ab90, { x: -10, y: 34, z: -18.2 })); // a crown on the old stone tower
  for (let x = -21; x <= 21; x += 6) b.add(tree({ x, z: -8.9 }, 0.9, 0x86c26a));

  // Cloud Gate in the middle of the plaza
  const BX = -1.5;
  const BZ = -4.2;
  b.add(cloudGate(BX, BZ));
  b.solid(BX, BZ, 9.0, 3.6).solid(BX, BZ, 6.4, 5.8);

  // the Great Lawn on the left, a spring lawn on the right
  b.add(ground(8, 16.6, '#79b35e', { x: -14.8, z: -0.3, y: 0.004 }), ground(6.2, 7, '#79b35e', { x: 17, z: -4.6, y: 0.004 }));
  for (const [x, z, s, leaf] of [
    [-15.5, -6, 1.2, 0x7cbf5f],
    [-12.4, -2.2, 1.0, 0xf2a7c9],
    [-15.6, 1.4, 1.1, 0x8fcf6b],
    [-12.6, 7.0, 1.0, 0x7cbf5f],
    [16.4, -6.8, 1.1, 0x8fcf6b],
    [18.4, -2.6, 1.0, 0xf2a7c9],
    [15.8, 7.4, 1.2, 0x7cbf5f],
  ] as const)
    b.block(tree({ x, z }, s, leaf), x, z, 0.5, 0.5);
  for (const z of [-2.2, 1.6]) b.block(bench({ x: -9.3, z, ry: Math.PI / 2 }, 0x2f5d3a, 2.2), -9.3, z, 0.6, 2.2);
  b.block(bench({ x: 4.6, z: 6.8, ry: Math.PI }, 0x2f5d3a, 2.2), 4.6, 6.8, 2.2, 0.6);
  for (const [x, z] of [
    [-14, -7.4],
    [-9.6, 5.6],
    [12.6, -1.4],
    [9.4, 6.4],
  ] as const)
    b.block(lampPost({ x, z }), x, z, 0.3, 0.3);
  const park = sign(3.4, 0.7, [{ text: 'MILLENNIUM PARK', size: 0.5, color: '#f8fafc' }, { text: 'City of Chicago', size: 0.22, color: '#93c5fd' }], '#0f2a4a', { x: -10.8, y: 0.3, z: -6.8 });
  park.rotation.x = -0.35;
  b.block(group({}, park, box(3.6, 0.3, 0.4, 0x9ca3af, { x: -10.8, z: -6.8 })), -10.8, -6.8, 3.6, 0.5);
  const plaque = sign(1.5, 0.55, [{ text: 'CLOUD GATE', size: 0.4, color: '#111827' }, { text: 'Anish Kapoor · 2006', size: 0.22, color: '#374151' }], '#e5e7eb', { x: BX - 4.6, y: 0.2, z: BZ + 3.2 });
  plaque.rotation.x = -0.6;
  b.block(group({}, plaque, box(1.6, 0.35, 0.3, 0x6b7280, { x: BX - 4.6, z: BZ + 3.2 })), BX - 4.6, BZ + 3.2, 1.6, 0.35);

  // hot dog cart at the right edge of the plaza
  hotDogCart(b, 9.8, -5.4);

  // the way out toward the river
  b.add(sign(2.8, 0.62, [{ text: 'To Chicago River →', size: 0.6, color: '#ffffff' }], '#1e3a5f', { x: 12.4, y: 1.5, z: 1.8 }));
  for (const dx of [-1.1, 1.1]) b.add(cyl(0.05, 0.05, 1.5, 0x374151, { x: 12.4 + dx, z: 1.8 }, 6));
  b.solid(12.4, 1.8, 2.8, 0.2);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -16.4, z1: -8.2, x2: 16.4, z2: 8.2 },
    start: { x: 1.5, z: 3.2, facing: Math.PI },
    cameraAhead: 5,
    spots: {
      local: { x: 4.4, z: -1.6, facing: -0.5 },
      photo: { x: -6.2, z: 1.2, facing: 0.5 },
      hotdog: { x: 9.3, z: -6.45, facing: 0 },
      walker: { x: -12.4, z: 4.3, facing: 0.7 },
    },
    exit: { x: 12.4, z: 3.7, r: 1.2 },
    env: {
      sky: 0x9cc9f0,
      fog: { color: 0xcfe3f2, near: 50, far: 130 },
      hemi: { sky: 0xe6f2ff, ground: 0x8a8f7a, intensity: 1.25 },
      sun: { color: 0xfff2da, intensity: 2.6, dir: [-7, 13, 9] },
      exposure: 1.05,
    },
    walkers: [
      { look: { shirt: 0xec4899, pants: 0x1f2937, skin: 0x8d5524, hairStyle: 'bun', hair: 0x1c1917 }, path: [[-15, 6.8], [15, 6.8]], speed: 2.2 },
      { look: { shirt: 0xf97316, pants: 0x334155, skin: 0xffdbac, hairStyle: 'long', hair: 0xd6a35a }, path: [[-4.2, -0.4]], facing: Math.PI - 0.3 },
      { look: { shirt: 0x1e40af, pants: 0xd6d3d1, skin: 0xe0ac69, hairStyle: 'short', hair: 0x1c1917, glasses: true }, path: [[1.2, -0.3]], facing: Math.PI + 0.25 },
      { look: { shirt: 0xfacc15, pants: 0x1d4ed8, skin: 0xf3cfb3, hairStyle: 'spiky', hair: 0x8b5a2b, scale: 0.7 }, path: [[-3.4, 1.5], [3.2, 1.3]], speed: 1.7 },
      { look: { shirt: 0x334155, pants: 0x1f2937, skin: 0xc68642, hairStyle: 'short', hat: { color: 0xb91c1c, kind: 'cap' } }, path: [[7.9, -5.0]], facing: Math.PI / 2 + 0.3 },
      { look: { shirt: 0xf8fafc, pants: 0x111827, skin: 0xf3cfb3, tie: 0x1e3a8a, hairStyle: 'short', hair: 0x6b7280 }, path: [[-24, -9.6], [24, -9.6]], speed: 1.3 },
    ],
    update: (t) => {
      cabs.forEach((cab, i) => {
        const dir = i % 2 ? -1 : 1;
        cab.position.x = ((((-18 + i * 15 + dir * t * 5) % 60) + 90) % 60) - 30;
      });
    },
  };
}
