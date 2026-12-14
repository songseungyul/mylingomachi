// 동네 병원(クリニック): 접수 창구, 대기실 의자, 칸막이 안 진료실(의사 책상·진찰대·모니터),
// 옆 약 받는 창구. 하얀 벽, 초록 십자.
import { box, cyl, glass, glow, group, sign } from '../../kit';
import { Builder, type Place } from '../../place';
import { bigPlant, chairAt, clock, counterAt, glassDoors, room, roomLight, shelf } from './common';

export function buildClinic(): Place {
  const b = new Builder();
  const bounds = room(b, { w: 20, d: 12, floor: '#dfe7e4', floorLine: '#cbd5d1', wall: 0xf8fafc, trim: 0x0f766e, door: { x: -7.6, w: 3 }, tile: 0.6 });
  glassDoors(b, -7.6, 6, 3);
  b.add(sign(4.4, 0.8, [{ text: 'みどりクリニック', size: 0.5, color: '#ffffff' }, { text: '内科・小児科', size: 0.24, color: '#ccfbf1', weight: 600 }], '#0f766e', { x: -5.6, y: 2.5, z: -5.82 }));
  b.add(group({ x: -2.6, y: 2.6, z: -5.82 }, box(0.7, 0.22, 0.04, 0x16a34a), box(0.22, 0.7, 0.04, 0x16a34a, { y: -0.24 })));

  // reception and pharmacy windows along the back left
  counterAt(b, -6.4, -4.4, 4.4, 0xf8fafc, 0x0f766e);
  b.add(box(4.2, 1.0, 0.05, glass(0xe0f2fe, 0.35), { x: -6.4, y: 1.05, z: -4.6, shadow: false }));
  b.add(sign(1.6, 0.5, [{ text: '受付', size: 0.6, color: '#ffffff' }], '#0f766e', { x: -7.6, y: 2.2, z: -4.7 }));
  b.add(sign(1.6, 0.5, [{ text: 'お薬', size: 0.6, color: '#ffffff' }], '#16a34a', { x: -5.2, y: 2.2, z: -4.7 }));
  b.add(box(0.5, 0.3, 0.3, 0x111827, { x: -7.8, y: 1.0, z: -4.3 }), box(0.3, 0.04, 0.4, 0xf8fafc, { x: -6.6, y: 1.03, z: -4.25, shadow: false }));
  shelf(b, -6.4, -5.6, 3.6, 1.8, 0xf8fafc, [0xf8fafc, 0x60a5fa, 0xf472b6, 0xfacc15, 0x34d399]);

  // waiting room: rows of chairs, a TV, magazines, a plant
  for (const z of [0.4, 2.2]) for (let i = 0; i < 5; i++) b.add(chairAt(-8.6 + i * 0.6, z, Math.PI, 0x5eead4));
  b.solid(-7.4, 0.4, 3.2, 0.6).solid(-7.4, 2.2, 3.2, 0.6);
  b.block(box(1.4, 0.5, 0.5, 0xd6d3d1, { x: -3.6, z: 2.4 }), -3.6, 2.4, 1.4, 0.5);
  for (let i = 0; i < 4; i++) b.add(box(0.3, 0.04, 0.4, [0xf472b6, 0x60a5fa, 0xfacc15, 0xf8fafc][i], { x: -4.1 + i * 0.32, y: 0.5, z: 2.4, shadow: false }));
  b.add(box(1.4, 0.8, 0.06, 0x111827, { x: -9.85, y: 1.6, z: 1.3, ry: Math.PI / 2 }), box(1.3, 0.7, 0.02, glow(0x7dd3fc, 0.5), { x: -9.8, y: 1.65, z: 1.3, ry: Math.PI / 2, shadow: false }));
  b.add(clock({ x: 0.2, y: 2.6, z: -5.82 }), bigPlant(-9.2, -2.2));
  b.add(sign(1.6, 1.0, [{ text: '診察時間', size: 0.18, color: '#0f766e' }, { text: '9:00〜12:00', size: 0.16, color: '#111827' }, { text: '15:00〜18:00', size: 0.16, color: '#111827' }, { text: '日曜休診', size: 0.16, color: '#b91c1c' }], '#f0fdfa', { x: 0.6, y: 1.2, z: -5.82 }));

  // exam room on the right behind a low partition with a curtain
  b.block(box(0.15, 2.2, 5.6, 0xe2e8f0, { x: 2.6, z: -0.4 }), 2.6, -0.4, 0.15, 5.6);
  b.add(box(0.1, 2.0, 1.6, 0x99f6e4, { x: 2.6, z: -4.6 }));
  b.add(sign(1.4, 0.4, [{ text: '診察室 1', size: 0.6, color: '#ffffff' }], '#0f766e', { x: 2.7, y: 2.3, z: -5.0, ry: Math.PI / 2 }));
  b.block(box(1.8, 0.74, 0.8, 0xf8fafc, { x: 5.4, z: -4.6 }), 5.4, -4.6, 1.8, 0.8);
  b.add(box(0.7, 0.42, 0.04, 0x111827, { x: 5.4, y: 0.98, z: -4.85 }), box(0.62, 0.34, 0.02, glow(0x93c5fd, 0.55), { x: 5.4, y: 1.02, z: -4.82, shadow: false }));
  b.add(cyl(0.26, 0.26, 0.08, 0x1f2937, { x: 5.4, y: 0.46, z: -3.6 }, 12), cyl(0.24, 0.24, 0.08, 0x334155, { x: 4.4, y: 0.46, z: -3.0 }, 12), cyl(0.04, 0.04, 0.46, 0x6b7280, { x: 4.4, z: -3.0 }, 6));
  b.block(group({ x: 8.6, z: -2.0 }, box(0.9, 0.7, 2.2, 0x0f766e, { round: 0.05 }), box(0.85, 0.12, 2.1, 0xf8fafc, { y: 0.7, round: 0.05 }), box(0.7, 0.1, 0.4, 0xf8fafc, { y: 0.82, z: -0.8, round: 0.05 })), 8.6, -2.0, 0.9, 2.2);
  b.add(group({ x: 7.6, z: -5.6 }, box(1.0, 1.4, 0.04, 0x111827, { y: 1.0 }), box(0.9, 1.3, 0.02, glow(0xe0f2fe, 0.6), { y: 1.05, z: 0.03, shadow: false })));
  b.add(bigPlant(9.2, 4.6));
  roomLight(b, -4, 0, 0xf8fafc, 12, 16);
  roomLight(b, 6, -2, 0xf8fafc, 7, 10);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds,
    start: { x: -7.6, z: 5.2, facing: Math.PI },
    cameraAhead: 2,
    spots: {
      doctor: { x: 5.4, z: -3.55, facing: -0.6 },
      reception: { x: -7.6, z: -5.0, facing: 0 },
      pharmacist: { x: -5.2, z: -5.0, facing: 0 },
      nurse: { x: 4.4, z: 1.6, facing: -0.8 },
    },
    exit: { x: -7.6, z: 5.4, r: 0.9 },
    env: {
      sky: 0x1e2a28,
      fog: { color: 0x1e2a28, near: 40, far: 90 },
      hemi: { sky: 0xf8fafc, ground: 0x7a8a86, intensity: 1.6 },
      sun: { color: 0xf8fafc, intensity: 1.6, dir: [-4, 14, 6] },
      exposure: 1.05,
    },
    walkers: [
      { look: { shirt: 0xf8fafc, pants: 0xf8fafc, hairStyle: 'bun', hair: 0x1c1917 }, path: [[-6.4, -5.0]], facing: 0 },
      { look: { shirt: 0x6b7280, pants: 0x334155, hairStyle: 'short', hair: 0xd6d3d1 }, seat: 0.52, portrait: 27, path: [[-7.4, 0.4]], facing: Math.PI },
      { look: { shirt: 0xfde047, pants: 0x1d4ed8, hairStyle: 'short', scale: 0.7 }, seat: 0.52, portrait: 30, path: [[-6.2, 2.2]], facing: Math.PI },
      { look: { shirt: 0xf472b6, pants: 0x334155, hairStyle: 'long' }, seat: 0.52, portrait: 35, path: [[-8.0, 2.2]], facing: Math.PI },
    ],
  };
}
