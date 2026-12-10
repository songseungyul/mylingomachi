// 시청 1층: 번호표 기계와 번호 안내 화면, 번호가 붙은 창구(전입·전출, 주민표, 여권),
// 안쪽의 우체국 창구, 대기 의자 줄과 안내 데스크.
import { box, glow, group, sign } from '../../kit';
import { Builder, type Place } from '../../place';
import { bigPlant, chairAt, clock, counterAt, glassDoors, room, roomLight, standSign } from './common';

export function buildCityHall(): Place {
  const b = new Builder();
  const bounds = room(b, { w: 24, d: 13, floor: '#d9d4c7', floorLine: '#c6c0b1', wall: 0xf5f3ee, trim: 0x166534, door: { x: -9.6, w: 3 }, tile: 0.7 });
  glassDoors(b, -9.6, 6.5, 3);
  b.add(sign(6, 0.8, [{ text: 'みどり市役所', size: 0.5, color: '#ffffff' }, { text: '市民課  1F', size: 0.24, color: '#dcfce7', weight: 600 }], '#166534', { x: -4, y: 2.6, z: -6.32 }));
  b.add(clock({ x: 2.6, y: 2.7, z: -6.32 }));

  // numbered counters along the back
  const counters: [string, string, string][] = [
    ['1', '転入・転出', '#166534'],
    ['2', '住民票', '#166534'],
    ['3', '印鑑登録', '#166534'],
  ];
  counters.forEach(([n, label, bg], i) => {
    const x = -8 + i * 3.4;
    counterAt(b, x, -4.6, 3.0, 0xf8fafc, 0x94a3b8);
    b.add(box(0.08, 1.0, 0.7, 0xe5e7eb, { x: x + 1.55, y: 1.0, z: -4.6 }));
    b.add(sign(2.6, 0.7, [{ text: `${n}  ${label}`, size: 0.5, color: '#ffffff' }], bg, { x, y: 2.1, z: -5.7 }));
    b.add(box(0.4, 0.3, 0.3, 0x111827, { x: x - 0.8, y: 1.0, z: -4.7 }), box(0.3, 0.02, 0.4, 0xf8fafc, { x: x + 0.3, y: 1.03, z: -4.5, shadow: false }));
  });
  // post office corner on the right
  counterAt(b, 7.4, -4.6, 4.0, 0xf8fafc, 0xdc2626);
  b.add(sign(3.6, 0.9, [{ text: '〒 郵便局', size: 0.5, color: '#ffffff' }, { text: 'ゆうびん・ちょきん', size: 0.24, color: '#fee2e2', weight: 600 }], '#dc2626', { x: 7.4, y: 2.0, z: -5.7 }));
  b.add(box(0.6, 0.4, 0.5, 0xfde68a, { x: 6.4, y: 1.0, z: -4.5, round: 0.04 }), box(0.4, 0.06, 0.4, 0x374151, { x: 8.2, y: 1.0, z: -4.6 }));
  b.block(group({ x: 10.8, z: -1.6 }, box(0.7, 1.4, 0.7, 0xdc2626, { round: 0.08 }), box(0.4, 0.06, 0.04, 0x111827, { y: 1.1, z: 0.36 })), 10.8, -1.6, 0.7, 0.7); // post box

  // number ticket machine and the display
  b.block(group({ x: -6.4, z: -1.0 }, box(0.7, 1.3, 0.5, 0xe5e7eb, { round: 0.04 }), box(0.5, 0.3, 0.02, glow(0x60a5fa, 0.7), { y: 1.0, z: 0.26, shadow: false })), -6.4, -1.0, 0.7, 0.5);
  b.add(sign(0.9, 0.4, [{ text: '番号札', size: 0.6, color: '#111827' }], '#fef9c3', { x: -6.4, y: 1.5, z: -0.7 }));
  b.add(group({ x: 3.2, y: 2.8, z: -3.4 }, box(3.2, 0.8, 0.1, 0x111827), sign(3.0, 0.65, [{ text: 'お呼び出し番号  25', size: 0.5, color: '#4ade80' }], '#111827', { y: -0.325, z: 0.04 })));

  // waiting chairs
  for (const z of [0.6, 2.2]) for (let i = 0; i < 8; i++) b.add(chairAt(-3.6 + i * 0.6, z, Math.PI, 0x166534));
  b.solid(-1.5, 0.6, 5, 0.6).solid(-1.5, 2.2, 5, 0.6);
  b.block(box(1.8, 1.0, 0.8, 0x166534, { x: -9.8, z: 1.6, round: 0.05 }), -9.8, 1.6, 1.8, 0.8);
  b.add(sign(1.6, 0.4, [{ text: '総合案内', size: 0.6, color: '#ffffff' }], '#166534', { x: -9.8, y: 1.6, z: 2.05 }));
  b.add(standSign(4.6, 1.2, [{ text: '書類の', size: 0.18, color: '#111827' }, { text: '記入台', size: 0.26, color: '#166534' }], '#f0fdf4', -0.3));
  b.block(box(2.0, 1.0, 0.9, 0xe7e5e4, { x: 4.6, z: -0.4 }), 4.6, -0.4, 2.0, 0.9);
  b.add(bigPlant(11.2, 5.0), bigPlant(-11.2, -5.4));
  roomLight(b, -3, -1, 0xf8fafc, 13, 18);
  roomLight(b, 7, -2, 0xf8fafc, 6, 10);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds,
    start: { x: -9.6, z: 5.6, facing: Math.PI },
    cameraAhead: 2,
    spots: {
      cityhall: { x: -8, z: -5.4, facing: 0 },
      post: { x: 7.4, z: -5.4, facing: 0 },
      guide: { x: -9.8, z: 0.8, facing: 0.3 },
    },
    exit: { x: -9.6, z: 5.9, r: 0.9 },
    env: {
      sky: 0x1f2522,
      fog: { color: 0x1f2522, near: 40, far: 90 },
      hemi: { sky: 0xf8fafc, ground: 0x7a7a6a, intensity: 1.6 },
      sun: { color: 0xf8fafc, intensity: 1.6, dir: [-4, 14, 6] },
      exposure: 1.05,
    },
    walkers: [
      { look: { shirt: 0xf8fafc, pants: 0x1f2937, hairStyle: 'bob' }, path: [[-4.6, -5.4]], facing: 0 },
      { look: { shirt: 0xf8fafc, pants: 0x1f2937, hairStyle: 'short', glasses: true }, path: [[-1.2, -5.4]], facing: 0 },
      { look: { shirt: 0x6b7280, pants: 0x334155, hairStyle: 'short', hair: 0xd6d3d1 }, path: [[-2.4, 0.6]], facing: Math.PI },
      { look: { shirt: 0xf472b6, pants: 0x334155, hairStyle: 'long' }, path: [[0.6, 2.2]], facing: Math.PI },
      { look: { shirt: 0x0ea5e9, pants: 0x1e293b, hairStyle: 'short', scale: 0.7 }, path: [[-8, -3.6], [-1, -3.6]], speed: 0.8 },
    ],
  };
}
