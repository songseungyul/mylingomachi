// 거래처 회사 1층: 회사 이름 벽과 접수 데스크, 손님 소파, 유리 칸막이 안 면접실
// (면접관 책상과 빈 의자 하나).
import { box, glass, glow, group, sign } from '../../kit';
import { Builder, type Place } from '../../place';
import { bigPlant, chairAt, counterAt, glassDoors, room, roomLight, sofa, standSign } from './common';

export function buildLobby(): Place {
  const b = new Builder();
  const bounds = room(b, { w: 22, d: 12, floor: '#e5e7eb', floorLine: '#d1d5db', wall: 0xf8fafc, trim: 0x1e3a8a, door: { x: -8.4, w: 3 }, tile: 0.9, outside: '#1f2937' });
  glassDoors(b, -8.4, 6, 3);

  // reception: logo wall and a curved white desk
  b.add(box(8, 3.4, 0.1, 0x1e3a8a, { x: -4.4, z: -5.82 }));
  b.add(sign(5.6, 1.1, [{ text: 'みどり商事株式会社', size: 0.42, color: '#ffffff' }, { text: 'MIDORI TRADING CO., LTD.', size: 0.2, color: '#bfdbfe', weight: 600 }], '#1e3a8a', { x: -4.4, y: 2.0, z: -5.74 }));
  counterAt(b, -4.4, -3.4, 4.6, 0xf8fafc, 0xe5e7eb);
  b.add(box(4.6, 0.08, 0.06, glow(0x60a5fa, 0.8), { x: -4.4, y: 0.4, z: -3.04, shadow: false }));
  b.add(box(0.5, 0.3, 0.3, 0x111827, { x: -3.2, y: 1.0, z: -3.5 }), box(0.3, 0.2, 0.2, 0xf8fafc, { x: -5.6, y: 1.0, z: -3.3 }));
  b.add(standSign(-0.6, -2.6, [{ text: '受付', size: 0.3, color: '#1e3a8a' }, { text: 'Reception', size: 0.16, color: '#334155' }], '#f8fafc', -0.3));

  // visitor sofas
  b.block(sofa(-6.0, 2.4, 0x334155, 0, 3), -6.0, 2.6, 3, 0.9);
  b.block(box(1.6, 0.4, 0.8, 0xf8fafc, { x: -6.0, z: 1.2, round: 0.04 }), -6.0, 1.2, 1.6, 0.8);
  b.add(bigPlant(-10.2, -4.8), bigPlant(1.2, -5.2), bigPlant(10.2, 4.8));

  // interview room on the right behind glass
  const ix = 6.6;
  b.add(box(0.08, 2.6, 7, glass(0xdbeafe, 0.3), { x: 2.6, z: -2.0, shadow: false }));
  b.solid(2.6, -2.0, 0.2, 7);
  b.add(box(6.4, 2.6, 0.08, glass(0xdbeafe, 0.3), { x: ix + 0.8, z: 1.5, shadow: false }));
  b.solid(ix + 0.8, 1.5, 6.4, 0.2);
  b.add(sign(1.8, 0.4, [{ text: '面接会場', size: 0.6, color: '#ffffff' }], '#1e3a8a', { x: ix + 0.8, y: 2.3, z: 1.56 }));
  b.block(box(3.4, 0.74, 0.9, 0xf8fafc, { x: ix + 0.6, z: -3.6, round: 0.03 }), ix + 0.6, -3.6, 3.4, 0.9);
  for (const dx of [-0.8, 0.6, 2.0]) b.add(chairAt(ix + dx, dx===.6 ? -5.12 : -4.5, 0, 0x1f2937));
  for (let i = 0; i < 3; i++) b.add(box(0.3, 0.02, 0.4, 0xf8fafc, { x: ix - 0.4 + i * 1.0, y: 0.75, z: -3.5, shadow: false }));
  b.add(chairAt(ix + 0.6, -1.0, Math.PI, 0x1f2937));
  b.add(group({ x: ix + 3.6, z: -5.6 }, box(1.4, 2.0, 0.3, 0x94a3b8)));
  roomLight(b, -4, -1, 0xf8fafc, 12, 16);
  roomLight(b, ix, -2, 0xf8fafc, 6, 10);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds,
    start: { x: -8.4, z: 5.2, facing: Math.PI },
    cameraAhead: 2,
    spots: {
      reception: { x: -4.4, z: -4.2, facing: 0 },
      interviewer: { x: ix + 0.6, z: -4.5, facing: 0 },
      staff: { x: 0.2, z: 0.6, facing: -0.4 },
    },
    exit: { x: -8.4, z: 5.4, r: 0.9 },
    env: {
      sky: 0x1f2937,
      fog: { color: 0x1f2937, near: 40, far: 90 },
      hemi: { sky: 0xf8fafc, ground: 0x64748b, intensity: 1.6 },
      sun: { color: 0xf8fafc, intensity: 1.6, dir: [-4, 14, 6] },
      exposure: 1.05,
    },
    walkers: [
      { look: { shirt: 0xf8fafc, pants: 0x1e293b, tie: 0x1e3a8a, hairStyle: 'bun', hair: 0x1c1917 }, path: [[-5.6, -4.2]], facing: 0 },
      { look: { shirt: 0x334155, pants: 0x1f2937, tie: 0x7f1d1d, glasses: true }, seat: 0.52, portrait: 30, path: [[ix - 0.8, -4.5]], facing: 0 },
      { look: { shirt: 0x1f2937, pants: 0x1f2937, tie: 0x0f766e }, seat: 0.52, portrait: 36, path: [[ix + 2.0, -4.5]], facing: 0 },
      { look: { shirt: 0x1f2937, pants: 0x1f2937, tie: 0x334155, hairStyle: 'short' }, seat: 0.42, portrait: 38, path: [[-6.6, 2.56]], facing: 0 },
    ],
  };
}
