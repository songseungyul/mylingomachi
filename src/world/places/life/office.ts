// 회사 사무실: 마주 보는 책상 줄, 부장님 자리, 유리 회의실, 탕비실(커피), 창밖 빌딩.
// 입구에는 우산꽂이. rain이면 창밖에 비가 내린다.
import * as THREE from 'three';
import { box, cyl, glass, glow, group, sign } from '../../kit';
import { Builder, type Place } from '../../place';
import { bigPlant, chairAt, clock, officeDesk, room, roomLight, shelf } from './common';

export function buildOffice(rain = false): Place {
  const b = new Builder();
  const bounds = room(b, { w: 22, d: 13, floor: '#9aa3ad', floorLine: '#8a939d', wall: 0xf1f5f9, trim: 0x475569, door: { x: -9.0, w: 2.6 }, tile: 0.5, outside: '#1f2937' });

  // windows on the back wall with the city outside
  for (let i = 0; i < 4; i++) {
    const x = -7.5 + i * 4.2;
    b.add(box(3.6, 1.8, 0.05, glow(rain ? 0x9fb2c2 : 0xbfe3f5, 0.55), { x, y: 1.0, z: -6.33, shadow: false }));
    for (let k = 0; k < 3; k++) b.add(box(0.7, 0.9 + ((i + k) % 3) * 0.3, 0.02, glow(rain ? 0x6b7f90 : 0x8fb6cf, 0.5), { x: x - 1.1 + k * 1.1, y: 1.0, z: -6.3, shadow: false }));
    b.add(box(3.7, 0.1, 0.14, 0xf8fafc, { x, y: 0.95, z: -6.28 }), box(3.7, 0.1, 0.14, 0xf8fafc, { x, y: 2.8, z: -6.28 }));
  }
  b.add(sign(3.4, 0.6, [{ text: '営業部', size: 0.55, color: '#1e293b' }], '#e2e8f0', { x: 2.4, y: 2.95, z: -6.32 }));
  b.add(clock({ x: -9.6, y: 2.6, z: -6.3 }));

  // two rows of facing desks
  for (const row of [-2.9, 1.1]) {
    for (let i = 0; i < 4; i++) {
      const x = -4.4 + i * 1.7;
      officeDesk(b, x, row - 0.45, Math.PI);
      officeDesk(b, x, row + 0.45, 0);
    }
    b.add(box(6.8, 0.36, 0.04, 0xcbd5e1, { x: -1.85, y: 0.78, z: row, shadow: false }));
  }
  // the manager's desk facing the rows
  officeDesk(b, 6.4, -4.6, Math.PI, 0x8b5a2b, false);
  b.add(sign(1.0, 0.3, [{ text: '部長', size: 0.7, color: '#1e293b' }], '#f8fafc', { x: 6.4, y: 0.78, z: -4.2 }));
  shelf(b, 9.6, -6.0, 1.8, 2.0, 0x94a3b8, [0x1d4ed8, 0xf8fafc, 0x0f766e, 0xdc2626]);

  // glass meeting room at the right front
  const mx = 7.4;
  const mz = 2.6;
  for (const [x, z, w, d] of [
    [mx, mz - 2.2, 6.4, 0.06],
    [mx - 3.2, mz, 0.06, 4.4],
  ] as const) {
    if (w > 1) {
      b.add(box(4.6, 2.4, d, glass(0xdbeafe, 0.28), { x: x + 0.9, z, shadow: false }));
      b.solid(x + 0.9, z, 4.6, 0.2);
    } else {
      b.add(box(w, 2.4, d, glass(0xdbeafe, 0.28), { x, z, shadow: false }));
      b.solid(x, z, 0.2, d);
    }
  }
  b.add(sign(1.6, 0.36, [{ text: '会議室 A', size: 0.6, color: '#1e293b' }], '#f8fafc', { x: mx + 0.9, y: 2.2, z: mz - 2.15 }));
  b.block(box(3.2, 0.74, 1.4, 0xf8fafc, { x: mx + 0.6, z: mz + 0.4, round: 0.05 }), mx + 0.6, mz + 0.4, 3.2, 1.4);
  for (const dx of [-1, 0, 1]) for (const s of [-1, 1]) b.add(chairAt(mx + 0.6 + dx, mz + 0.4 + s * 1.05, s < 0 ? 0 : Math.PI, 0x1f2937));
  b.add(box(1.6, 1.0, 0.06, glow(0xf8fafc, 0.5), { x: mx + 3.0, y: 1.0, z: mz + 0.4, ry: -Math.PI / 2, shadow: false }));
  for (let i = 0; i < 3; i++) b.add(box(0.3, 0.02, 0.4, 0xf8fafc, { x: mx - 0.4 + i, y: 0.75, z: mz + 0.3, shadow: false }));

  // pantry on the left: coffee machine, water, a small table
  b.block(box(2.6, 0.95, 0.7, 0xe2e8f0, { x: -10.3, z: -2.6, ry: Math.PI / 2 }), -10.3, -2.6, 0.7, 2.6);
  b.add(box(0.5, 0.6, 0.45, 0x111827, { x: -10.3, y: 0.95, z: -3.3, round: 0.04 }), cyl(0.16, 0.16, 0.7, 0x93c5fd, { x: -10.3, y: 0.95, z: -2.0 }, 12));
  b.add(sign(1.2, 0.36, [{ text: '給湯室', size: 0.6, color: '#1e293b' }], '#f8fafc', { x: -10.6, y: 2.0, z: -2.6, ry: Math.PI / 2 }));
  b.block(group({ x: -8.2, z: -0.4 }, cyl(0.5, 0.5, 0.05, 0xf8fafc, { y: 1.0 }, 16), cyl(0.05, 0.05, 1.0, 0x6b7280, {}, 8)), -8.2, -0.4, 0.9, 0.9);

  // entrance: umbrella stand, a mat, a coat rack
  b.block(group({ x: -10.2, z: 4.8 }, cyl(0.25, 0.25, 0.55, 0x475569, {}, 10), cyl(0.02, 0.02, 0.9, 0x1d4ed8, { x: 0.08 }, 6), cyl(0.02, 0.02, 0.9, 0x111827, { x: -0.06, z: 0.06 }, 6)), -10.2, 4.8, 0.6, 0.6);
  b.add(box(2.4, 0.02, 1.4, 0x334155, { x: -9.0, z: 5.6, shadow: false }));
  b.add(bigPlant(-2.6, 5.4), bigPlant(10.4, -1.4));

  roomLight(b, -2, -1, 0xf8fafc, 12, 18);
  roomLight(b, 6, 2, 0xf8fafc, 6, 10);

  let update: Place['update'];
  if (rain) {
    // rain outside the front door
    const N = 300;
    const pos = new Float32Array(N * 6);
    const drops = Array.from({ length: N }, () => ({ x: -16 + Math.random() * 32, y: Math.random() * 10, z: 7.2 + Math.random() * 6, v: 11 + Math.random() * 5 }));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x9fb2c2, transparent: true, opacity: 0.6 }));
    lines.frustumCulled = false;
    b.add(lines);
    update = (_t, dt) => {
      drops.forEach((d, i) => {
        d.y -= d.v * dt;
        if (d.y < 0) d.y += 10;
        pos.set([d.x, d.y, d.z, d.x - 0.04, d.y + 0.45, d.z], i * 6);
      });
      geo.attributes.position.needsUpdate = true;
    };
  }

  return {
    root: b.root,
    colliders: b.colliders,
    bounds,
    start: { x: -9.0, z: 5.6, facing: Math.PI },
    cameraAhead: 2,
    spots: {
      desk: { x: -2.0, z: -0.9, facing: 0.3 },
      desk2: { x: 0.7, z: 3.3, facing: Math.PI },
      boss: { x: 6.4, z: -5.65, facing: 0 },
      meeting: { x: 6.0, z: 1.25, facing: 0.2 },
      pantry: { x: -8.6, z: -2.2, facing: -1.2 },
      entrance: { x: -7.4, z: 4.6, facing: -0.6 },
      phone: { x: 3.4, z: -0.9, facing: 0 },
      friend: { x: 9.6, z: -2.2, facing: -0.4 },
    },
    exit: { x: -9.0, z: 5.9, r: 0.9 },
    env: {
      sky: 0x1f2937,
      fog: { color: 0x1f2937, near: 40, far: 90 },
      hemi: { sky: 0xf8fafc, ground: 0x64748b, intensity: 1.6 },
      sun: { color: 0xf8fafc, intensity: 1.6, dir: [-4, 14, 6] },
      exposure: 1.05,
    },
    walkers: [
      { look: { shirt: 0xf8fafc, pants: 0x1f2937, tie: 0x7f1d1d, hairStyle: 'short' }, seat: 0.54, portrait: 30, path: [[-4.4, -4.15]], facing: 0 },
      { look: { shirt: 0xfce7f3, pants: 0x334155, hairStyle: 'bob', hair: 0x3b2417 }, seat: 0.54, portrait: 27, path: [[-1.0, -1.65]], facing: Math.PI },
      { look: { shirt: 0xe0f2fe, pants: 0x1e293b, hairStyle: 'long', hair: 0x1c1917 }, seat: 0.54, portrait: 35, path: [[-2.7, 2.35]], facing: Math.PI },
      { look: { shirt: 0x334155, pants: 0x1f2937, tie: 0x1d4ed8, glasses: true }, path: [[-6.6, 5.0], [3.6, 5.0], [3.6, -1.0]], speed: 1.0 },
    ],
    update,
  };
}

export const buildOfficeRain = () => buildOffice(true);
