// 비즈니스호텔 로비: 프런트 카운터와 열쇠 보관함, 짐 맡기는 곳, 소파, 엘리베이터,
// 조식 안내판(朝食 7:00〜9:30)과 공항 버스 시간표.
import { box, cyl, glass, glow, group, sign, suitcase } from '../../kit';
import { Builder, type Place } from '../../place';
import { bigPlant, clock, counterAt, glassDoors, room, roomLight, sofa, standSign } from './common';

export function buildHotel(): Place {
  const b = new Builder();
  const bounds = room(b, { w: 20, d: 12, floor: '#d6cfc4', floorLine: '#c2b9ab', wall: 0xece6dc, trim: 0x57534e, door: { x: 0, w: 3.4 }, tile: 0.8 });
  glassDoors(b, 0, 6, 3.4);

  // front desk on the left with a wood wall and the hotel name
  b.add(box(7.4, 3.4, 0.1, 0x8b5a2b, { x: -5.6, z: -5.8 }));
  for (let i = 0; i < 12; i++) b.add(box(0.04, 3.3, 0.04, 0x6b4423, { x: -9.1 + i * 0.62, z: -5.74 }));
  b.add(sign(4.6, 0.8, [{ text: 'HOTEL みどり', size: 0.5, color: '#fef3c7' }, { text: 'フロント  Front Desk', size: 0.24, color: '#e7d3b1', weight: 600 }], '#3f2a17', { x: -5.6, y: 2.3, z: -5.7 }));
  counterAt(b, -5.6, -3.6, 6.4, 0xf5f5f4, 0x57534e);
  b.add(box(0.5, 0.36, 0.3, 0x111827, { x: -7.4, y: 1.0, z: -3.6 }), box(0.3, 0.02, 0.4, 0xf8fafc, { x: -5.2, y: 1.03, z: -3.5, shadow: false }), box(0.12, 0.1, 0.12, 0xd4a017, { x: -4.4, y: 1.03, z: -3.5 }));
  // key boxes behind the desk
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) b.add(box(0.3, 0.26, 0.06, 0xd6c3a1, { x: -7.2 + c * 0.36, y: 1.1 + r * 0.32, z: -5.7 }));
  b.add(clock({ x: -2.6, y: 2.4, z: -5.7 }));

  // luggage storage corner with bags, elevator on the right
  b.block(group({ x: 2.6, z: -5.0 }, box(2.4, 0.06, 1.2, 0x57534e)), 2.6, -5.0, 2.4, 1.2);
  for (const [dx, c] of [
    [-0.8, 0x6366f1],
    [-0.2, 0xf97316],
    [0.4, 0x111827],
    [0.9, 0x16a34a],
  ] as const)
    b.add(suitcase(c, { x: 2.6 + dx, z: -5.0 }));
  b.add(sign(2.2, 0.5, [{ text: 'お荷物 お預かり', size: 0.5, color: '#ffffff' }], '#57534e', { x: 2.6, y: 1.9, z: -5.75 }));
  for (const x of [6.6, 8.6]) {
    b.add(box(1.6, 2.4, 0.08, 0x9ca3af, { x, z: -5.82 }), box(0.04, 2.4, 0.1, 0x6b7280, { x, z: -5.78 }));
    b.add(box(0.4, 0.2, 0.06, glow(0xfacc15, 0.7), { x, y: 2.55, z: -5.8, shadow: false }));
  }
  b.add(sign(1.6, 0.4, [{ text: 'エレベーター', size: 0.55, color: '#ffffff' }], '#334155', { x: 7.6, y: 2.85, z: -5.78 }));

  // lounge: sofas and a low table, plants, signs for breakfast and the airport bus
  b.block(sofa(5.4, 0.4, 0x1e3a8a, Math.PI / 2, 2.4), 5.4, 0.4, 0.9, 2.4);
  b.block(sofa(8.6, 0.4, 0x1e3a8a, -Math.PI / 2, 2.4), 8.6, 0.4, 0.9, 2.4);
  b.block(box(1.2, 0.4, 1.6, 0x57534e, { x: 7.0, z: 0.4, round: 0.04 }), 7.0, 0.4, 1.2, 1.6);
  b.add(box(1.0, 0.02, 1.4, glass(0xf8fafc, 0.4), { x: 7.0, y: 0.42, z: 0.4, shadow: false }));
  b.add(bigPlant(-9.2, 4.8), bigPlant(9.2, 4.8), bigPlant(9.2, -3.6));
  b.add(standSign(-2.4, -1.0, [{ text: '朝食', size: 0.26, color: '#ffffff' }, { text: '7:00〜9:30', size: 0.18, color: '#fde68a' }, { text: '2F レストラン', size: 0.13, color: '#ffffff' }], '#57534e', 0.3));
  b.add(standSign(2.4, 3.6, [{ text: '空港バス', size: 0.22, color: '#ffffff' }, { text: '毎時 00分', size: 0.18, color: '#fde68a' }, { text: '約30分', size: 0.16, color: '#ffffff' }], '#0f766e', -0.3));
  b.add(cyl(0.8, 0.8, 0.02, 0x7c2d12, { x: 0, z: 3.8, shadow: false }, 24));
  roomLight(b, -3, -1, 0xfff1d6, 13);
  roomLight(b, 6, 1, 0xfff1d6, 6, 10);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds,
    start: { x: 0, z: 5.2, facing: Math.PI },
    cameraAhead: 2,
    spots: {
      front: { x: -5.6, z: -4.45, facing: 0 },
      front2: { x: -3.4, z: -4.45, facing: 0 },
      bell: { x: 3.2, z: -3.6, facing: 0.3 },
      guest: { x: 7.0, z: 2.2, facing: 0 },
      phone: { x: -6.6, z: 1.2, facing: 0.4 },
    },
    exit: { x: 0, z: 5.5, r: 0.9 },
    env: {
      sky: 0x1f1b17,
      fog: { color: 0x1f1b17, near: 40, far: 90 },
      hemi: { sky: 0xfff6e8, ground: 0x8a7a6a, intensity: 1.55 },
      sun: { color: 0xfff1d6, intensity: 1.6, dir: [-4, 14, 6] },
      exposure: 1.1,
    },
    walkers: [
      { look: { shirt: 0x0ea5e9, pants: 0x334155, hairStyle: 'short' }, path: [[-1, 3], [7.6, -4.8]], suitcase: 0xf97316, speed: 1.0 },
      { look: { shirt: 0xf472b6, pants: 0x1e293b, hairStyle: 'long' }, path: [[6.0, 0.4]], facing: Math.PI / 2 },
    ],
  };
}
