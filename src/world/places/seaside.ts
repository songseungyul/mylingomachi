// 4일차 점심, 비 오는 날 바닷가 식당: 창가 자리 → 명물 해산물 덮밥(海鮮丼) 주문 → 계산.
// 사진처럼 큰 창 너머로 야자수와 바다, 비. 입구에는 '名物 海鮮丼 2,100円' 포스터.
import * as THREE from 'three';
import { box, cyl, glass, ground, group, noren, palm, pottedPlant, sign } from '../kit';
import { Builder, type Place } from '../place';

/** The 海鮮丼 poster: a bowl of sashimi drawn on a canvas, with the price. */
function donPoster(): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 360;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1e3a8a';
  g.fillRect(0, 0, 256, 360);
  g.fillStyle = '#fbf7ee';
  g.fillRect(10, 10, 236, 340);
  g.fillStyle = '#2b2f36';
  g.beginPath();
  g.ellipse(128, 150, 100, 84, 0, 0, Math.PI * 2);
  g.fill();
  const bits = ['#ef4444', '#fb923c', '#f8fafc', '#dc2626', '#fde047', '#f97316', '#fca5a5', '#16a34a'];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const r = 30 + (i % 3) * 20;
    g.fillStyle = bits[i % bits.length];
    g.beginPath();
    g.ellipse(128 + Math.cos(a) * r, 150 + Math.sin(a) * r * 0.8, 22, 11, a, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#b91c1c';
  g.fillRect(16, 250, 60, 90);
  g.fillStyle = '#ffffff';
  g.font = '800 26px "Yu Gothic","Meiryo","Noto Sans JP",sans-serif';
  g.fillText('名', 32, 288);
  g.fillText('物', 32, 322);
  g.fillStyle = '#111827';
  g.font = '900 44px "Yu Gothic","Meiryo","Noto Sans JP",sans-serif';
  g.fillText('海鮮丼', 92, 290);
  g.fillStyle = '#b91c1c';
  g.font = '900 34px "Yu Gothic","Meiryo","Noto Sans JP",sans-serif';
  g.fillText('2,100円', 96, 332);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.55), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}

export function buildSeaside(): Place {
  const b = new Builder();
  const wood = 0xc8a06a;

  // outside: wet sand, palms, the grey sea
  b.add(ground(260, 260, '#a89e86', { y: -0.04 }));
  const sea = ground(260, 120, '#56707e', { z: -75, y: -0.02 });
  (sea.material as THREE.MeshStandardMaterial).roughness = 0.2;
  b.add(sea);
  for (const [x, z, s] of [
    [-8, -10, 1.3],
    [-2.5, -11.5, 1.4],
    [3.5, -10.2, 1.25],
    [9, -11, 1.35],
    [14, -9.5, 1.2],
    [-14, -9.4, 1.2],
  ] as const)
    b.add(palm({ x, z }, s));

  // the restaurant: floor, a back wall that is mostly window, low side walls
  b.add(ground(22, 13, '#d6c3a1', { z: -0.5 }, { size: 0.6, line: '#c4ae89', jitter: 0.04 }));
  b.block(box(22, 0.8, 0.3, 0xf1ece2, { z: -7 }), 0, -7, 22, 0.3);
  b.add(box(22, 2.2, 0.06, glass(0xb8c8d2, 0.3), { y: 0.8, z: -7, shadow: false }));
  for (let x = -11; x <= 11; x += 2.75) b.add(box(0.14, 2.2, 0.2, 0xf8fafc, { x, y: 0.8, z: -7 }));
  b.add(box(22.2, 0.5, 0.34, 0xf1ece2, { y: 3.0, z: -7 }));
  for (const x of [-11, 11]) b.block(box(0.3, 1.3, 13, 0xf1ece2, { x, z: -0.5 }), x, -0.5, 0.3, 13);
  b.block(box(15, 0.9, 0.3, 0xf1ece2, { x: 3.5, z: 6.0 }), 3.5, 6.0, 15, 0.3);

  // window tables (the family's is the middle one), a long table, the register
  for (const x of [-7.4, -2.6, 2.2, 7.0]) {
    b.block(box(2.2, 0.75, 1.1, wood, { x, z: -5.4, round: 0.04 }), x, -5.4, 2.2, 1.1);
    for (const dx of [-0.6, 0.6]) b.add(box(0.5, 0.48, 0.5, 0x9a6b3f, { x: x + dx, z: -4.4, round: 0.06 }));
    b.add(cyl(0.12, 0.1, 0.22, 0xf8fafc, { x: x - 0.4, y: 0.75, z: -5.4 }, 10), box(0.4, 0.3, 0.2, 0xfde68a, { x: x + 0.5, y: 0.75, z: -5.6 }));
  }
  b.block(box(6, 0.75, 1.2, wood, { x: -3, z: 0.6, round: 0.04 }), -3, 0.6, 6, 1.2);
  for (let i = 0; i < 4; i++) for (const dz of [-0.95, 0.95]) b.add(box(0.5, 0.48, 0.5, 0x9a6b3f, { x: -5.2 + i * 1.45, z: 0.6 + dz, round: 0.06 }));
  b.block(box(2.4, 1.05, 0.8, 0x7c522b, { x: 8, z: 3.2, round: 0.05 }), 8, 3.2, 2.4, 0.8);
  b.add(box(0.5, 0.36, 0.3, 0x111827, { x: 7.5, y: 1.05, z: 3.2 }), box(0.34, 0.06, 0.24, 0x374151, { x: 8.5, y: 1.05, z: 3.3 }));
  b.add(sign(2.0, 0.5, [{ text: 'お会計', size: 0.6, color: '#7c2d12' }], '#fef3c7', { x: 8, y: 1.7, z: 2.8 }));
  // kitchen pass on the right wall
  b.block(box(1.0, 1.1, 4.4, 0xe7e5e4, { x: 10.2, z: -2.2 }), 10.2, -2.2, 1.0, 4.4);
  b.add(noren(2.4, 0x1e3a8a, '厨房', { x: 9.6, y: 2.6, z: -0.2 }));

  // entrance: the poster on a stand, a plant, an umbrella stand
  const poster = donPoster();
  poster.position.set(-7.6, 1.3, 3.8);
  poster.rotation.y = 0.3;
  b.add(poster, group({ x: -7.6, z: 3.76, ry: 0.3 }, box(1.2, 0.5, 0.06, 0x1f2937)));
  b.solid(-7.6, 3.76, 1.2, 0.4);
  b.block(pottedPlant({ x: -10, z: 4.8 }), -10, 4.8, 0.7, 0.7);
  b.block(group({ x: -6.4, z: 5.4 }, cyl(0.28, 0.28, 0.6, 0x475569, {}, 10), cyl(0.02, 0.02, 0.9, 0x1d4ed8, { x: 0.08 }, 6), cyl(0.02, 0.02, 0.9, 0xdc2626, { x: -0.08 }, 6)), -6.4, 5.4, 0.6, 0.6);

  // rain: short streaks falling everywhere around
  const N = 900;
  const pos = new Float32Array(N * 6);
  const drops: { x: number; y: number; z: number; v: number }[] = [];
  for (let i = 0; i < N; i++) drops.push({ x: (Math.random() - 0.5) * 60, y: Math.random() * 14, z: -6 - Math.random() * 30, v: 12 + Math.random() * 6 });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xd6e2ea, transparent: true, opacity: 0.55 }));
  rain.frustumCulled = false;
  b.add(rain);

  const light = new THREE.PointLight(0xfff1d6, 12, 16, 1.4);
  light.position.set(0, 3.2, -1);
  b.add(light);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -10.6, z1: -6.6, x2: 10.6, z2: 5.7 },
    start: { x: -5.2, z: 3.8, facing: Math.PI },
    cameraAhead: 2,
    spots: {
      staff: { x: -2.6, z: -3.4, facing: 0.4 },
      cashier: { x: 8, z: 2.4, facing: 0 },
    },
    exit: { x: -9.0, z: 5.0, r: 0.9 },
    env: {
      sky: 0x9aa6ad,
      fog: { color: 0x9ea9b0, near: 25, far: 80 },
      hemi: { sky: 0xdde5ea, ground: 0x7a7060, intensity: 1.5 },
      sun: { color: 0xe9eef2, intensity: 1.1, dir: [-4, 14, 8] },
      exposure: 1.1,
    },
    walkers: [
      { look: { shirt: 0x1e293b, pants: 0x1f2937, apron: 0xf8fafc, hairStyle: 'bun', hair: 0x2b1a12 }, path: [[9.2, -4.4], [-8, -3.6], [6, -3.6]], speed: 0.9 },
      { look: { shirt: 0xfacc15, pants: 0x334155, hairStyle: 'short', hair: 0x6b7280 }, path: [[-4.5, 2.3]], facing: Math.PI },
      { look: { shirt: 0x60a5fa, pants: 0x334155, hairStyle: 'long', hair: 0x2b1a12 }, path: [[-1.6, -1.1]], facing: 0 },
    ],
    update: (_t, dt) => {
      for (let i = 0; i < N; i++) {
        const d = drops[i];
        d.y -= d.v * dt;
        if (d.y < 0) d.y += 14;
        pos.set([d.x, d.y, d.z, d.x - 0.05, d.y + 0.5, d.z + 0.05], i * 6);
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
