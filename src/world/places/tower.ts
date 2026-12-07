// 오후, 후쿠오카 타워와 모모치 해변: 매표소에서 전망대 표 사기 → 광장에서 가족사진 부탁 → 바닷가 카페.
// 타워는 거울 유리로 덮인 삼각기둥, 앞에는 돌계단 광장과 알록달록한 장갑 벽화.
import * as THREE from 'three';
import { box, cyl, glass, ground, group, mat, palm, paint, pottedPlant, sign } from '../kit';
import { Builder, type Place } from '../place';

/** The tower's half-mirror glass: a grid of panels that catch the sky. */
function towerGlass(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 64, 64);
  grad.addColorStop(0, '#9cc8e6');
  grad.addColorStop(1, '#6e9fc4');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#e6eef5';
  g.lineWidth = 3;
  g.strokeRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 60);
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.18, metalness: 0.55 });
}

/** The colourful glove mural near the tower, painted on a canvas. */
function mural(w: number, h: number): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * h) / w);
  const g = c.getContext('2d')!;
  g.fillStyle = '#fef9ef';
  g.fillRect(0, 0, c.width, c.height);
  const colors = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6', '#facc15'];
  for (let i = 0; i < 9; i++) {
    const x = 40 + (i % 5) * 108 + (i > 4 ? 54 : 0);
    const y = i > 4 ? c.height * 0.7 : c.height * 0.32;
    g.save();
    g.translate(x, y);
    g.rotate((i % 3) * 0.35 - 0.35);
    g.fillStyle = colors[i % colors.length];
    g.beginPath();
    g.roundRect(-26, -10, 52, 46, 16); // palm
    for (let f = 0; f < 4; f++) g.roundRect(-26 + f * 13.5, -46, 11, 40, 6); // fingers
    g.roundRect(20, 0, 24, 11, 6); // thumb
    g.fill();
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  return m;
}

export function buildTower(): Place {
  const b = new Builder();

  b.add(ground(260, 260, '#8fae73', { y: -0.02 }));
  b.add(ground(34, 30, '#d9d4c9', { x: -2, z: 3 }, { size: 0.8, line: '#c9c3b6', jitter: 0.05 }));
  // Momochi beach on the right, the sea beyond it
  b.add(ground(60, 120, '#ecdcb0', { x: 40, z: -20, y: 0.003 }));
  const sea = ground(200, 240, '#2f7fc1', { x: 117, z: -20, y: 0.006 });
  (sea.material as THREE.MeshStandardMaterial).roughness = 0.25;
  b.add(sea);
  const foam = box(0.5, 0.02, 240, mat(0xf8fafc, { opacity: 0.8 }), { x: 17, z: -20, shadow: false });
  b.add(foam);
  // Marizon-like chapel out on a pier
  b.add(box(10, 0.4, 1.6, 0xd6d3d1, { x: 22, z: -12 }));
  b.add(box(4, 3, 4, 0xf8fafc, { x: 29, z: -12, round: 0.1 }));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.4, 4), mat(0xea7a3b, { flat: true }));
  roof.position.set(29, 4.2, -12);
  roof.rotation.y = Math.PI / 4;
  b.add(roof);

  // Fukuoka Tower: a mirror-glass triangular prism with a spire
  // (close to the plaza so its mirror wall rises up the screen from the entrance)
  const T = { x: 0, z: -13.2 };
  const H = 80;
  b.add(cyl(5, 5, H, towerGlass(), { x: T.x, z: T.z, ry: Math.PI / 3 }, 3));
  b.solid(T.x, T.z - 1.2, 8.6, 7.4);
  for (const a of [Math.PI, Math.PI / 3, -Math.PI / 3]) {
    // white edges at the three corners
    b.add(box(0.35, H, 0.35, 0xf1f5f9, { x: T.x + Math.sin(a) * 5, z: T.z + Math.cos(a) * 5 }));
  }
  b.add(cyl(5.3, 5.3, 3, glass(0x1e293b, 0.9), { x: T.x, y: 40, z: T.z, ry: Math.PI / 3 }, 3)); // observation floor
  b.add(cyl(0.2, 0.6, 16, 0xe2e8f0, { x: T.x, y: H, z: T.z }, 8));
  b.add(box(1.2, 4, 1.2, 0xcbd5e1, { x: T.x, y: H, z: T.z }));

  // low entrance hall at the tower's foot, with the ticket counter in front
  b.block(box(11, 3.0, 2.4, 0xf8fafc, { x: 0, z: -9.4, round: 0.06 }), 0, -9.4, 11, 2.4);
  b.add(box(11.2, 0.3, 2.6, 0x94a3b8, { x: 0, y: 3.0, z: -9.4 }));
  b.add(box(3.2, 2.4, 0.08, glass(0xbfdbfe, 0.6), { x: 2.2, z: -8.17, shadow: false }));
  b.add(box(3.4, 0.12, 0.12, 0x334155, { x: 2.2, y: 2.4, z: -8.13 }));
  b.add(sign(5.2, 1.0, [{ text: '福岡タワー', size: 0.5, color: '#0c4a6e' }, { text: 'FUKUOKA TOWER', size: 0.24, color: '#0369a1' }], '#ffffff', { x: 0, y: 3.4, z: -8.3 }, '#0ea5e9'));
  b.block(box(2.6, 1.05, 0.7, 0x0ea5e9, { x: -3.0, z: -7.2, round: 0.06 }), -3.0, -7.2, 2.6, 0.7);
  b.add(box(2.8, 0.08, 0.9, 0xf8fafc, { x: -3.0, y: 1.05, z: -7.2 }));
  b.add(sign(2.4, 0.5, [{ text: 'チケット  Tickets', size: 0.55 }], '#0c4a6e', { x: -3.0, y: 1.9, z: -8.15 }));
  for (const x of [-6.2, 6.2]) b.block(pottedPlant({ x, z: -7.6 }), x, -7.6, 0.7, 0.7);

  // stone amphitheatre steps on the left of the plaza
  for (let i = 0; i < 4; i++) b.add(box(9, 0.3 * (i + 1), 0.9, 0xbdb7aa, { x: -10.5, z: -1.2 - i * 0.9 }));
  b.solid(-10.5, -2.55, 9, 3.6);
  // glove mural wall behind the steps
  b.block(box(8, 3, 0.4, 0xe7e5e4, { x: -11, z: -7.2 }), -11, -7.2, 8, 0.4);
  const art = mural(7.6, 2.6);
  art.position.set(-11, 1.5, -6.99);
  b.add(art);

  // palms, benches, lamps
  for (const [x, z, s] of [
    [-5.4, -6.4, 1.1],
    [7.2, -6.2, 1.2],
    [-16, 3.4, 1.0],
    [9.4, 3.8, 1.15],
    [-6, 6.8, 1.0],
    [4.6, 7.0, 1.1],
  ] as const) {
    b.block(palm({ x, z }, s), x, z, 0.5, 0.5);
  }
  for (const x of [-2.6, 2.2])
    b.block(group({ x, z: 4.2 }, box(2, 0.45, 0.6, 0xbdb7aa, { round: 0.05 }), box(2, 0.06, 0.62, 0xa0703f, { y: 0.45 })), x, 4.2, 2, 0.6);

  // beach café on the sand
  b.block(box(3.4, 2.5, 1.4, 0xa0703f, { x: 12.4, z: -6.6, round: 0.05 }), 12.4, -6.6, 3.4, 1.4);
  b.add(box(3.8, 0.12, 2.6, 0xf8fafc, { x: 12.4, y: 2.5, z: -5.9 }));
  for (let i = 0; i < 6; i++) b.add(box(0.63, 0.1, 0.5, i % 2 ? 0xf8fafc : 0x0ea5e9, { x: 10.8 + i * 0.63, y: 2.36, z: -4.5, shadow: false }));
  b.block(box(3.2, 1.05, 0.6, 0xc08a52, { x: 12.4, z: -4.9, round: 0.05 }), 12.4, -4.9, 3.2, 0.6);
  b.add(sign(2.6, 0.6, [{ text: 'BEACH CAFE  カフェ', size: 0.55, color: '#0c4a6e' }], '#fef3c7', { x: 12.4, y: 2.7, z: -5.8 }));
  for (const [x, z] of [
    [10.4, -1.6],
    [13.6, -0.6],
  ] as const) {
    b.block(group({ x, z }, cyl(0.45, 0.45, 0.06, 0xf8fafc, { y: 0.72 }, 14), cyl(0.05, 0.05, 0.72, 0x6b7280, {}, 6)), x, z, 0.9, 0.9);
    b.add(cyl(0.03, 0.03, 2.1, 0x6b7280, { x, z }, 6), cyl(0.02, 1.2, 0.4, z < -1 ? 0xef4444 : 0xfacc15, { x, y: 2.0, z }, 10));
  }
  b.add(paint(0.12, 30, { x: 8.2, z: -2 }, 0xb9b4a8)); // edge of the promenade

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -17, z1: -8.1, x2: 16, z2: 8.4 },
    start: { x: -1.6, z: 1.2, facing: Math.PI },
    spots: {
      ticket: { x: -3.0, z: -7.8, facing: 0 },
      photo: { x: 3.4, z: -2.6, facing: -0.5 },
      cafe: { x: 12.4, z: -5.5, facing: 0 },
    },
    exit: { x: 2.2, z: -7.3, r: 1.0 },
    env: {
      sky: 0x8fcdf2,
      fog: { color: 0xb9def2, near: 50, far: 140 },
      hemi: { sky: 0xe0f2fe, ground: 0x9a8b6a, intensity: 1.2 },
      sun: { color: 0xfff4dc, intensity: 2.7, dir: [-8, 14, 10] },
      exposure: 1.05,
    },
    walkers: [
      { look: { shirt: 0xfacc15, pants: 0x1e293b, hairStyle: 'bob', hair: 0x3b2417 }, path: [[-14, 5.4], [6, 5.4], [6, -5.2], [-5, -5.2]], speed: 1.2 },
      { look: { shirt: 0x38bdf8, pants: 0xf8fafc, hairStyle: 'short', scale: 0.72 }, path: [[11, 4], [14.6, -2], [11, -8]], speed: 1.6 },
      { look: { shirt: 0xf8fafc, pants: 0x475569, hairStyle: 'long', hair: 0x1c1917 }, path: [[-6.4, 1.0]], facing: -0.9 },
      { look: { shirt: 0x84cc16, pants: 0x334155, hat: { color: 0x84cc16, kind: 'cap' } }, path: [[-7.4, 1.7]], facing: 2.2 },
    ],
    cameraAhead: 3.5,
    update: (t) => {
      foam.position.x = 17 + Math.sin(t * 0.9) * 0.4;
    },
  };
}
