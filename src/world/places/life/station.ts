// 역 앞: 큰 역 건물(시계, 역 이름), 표 사는 기계(券売機), 매표 창구(みどりの窓口), 개찰구,
// 승강장 가는 계단, 옆에 파출소(交番)와 약국, 앞 광장에는 버스 정류장과 택시.
import * as THREE from 'three';
import { bench, box, bus, car, cyl, ground, group, glass, glow, lampPost, mat, sign, tree } from '../../kit';
import { Builder, type Place } from '../../place';

export function buildStation(): Place {
  const b = new Builder();
  b.add(ground(240, 240, '#9ca3af', { y: -0.02 }));
  b.add(ground(46, 9, '#d6d3d1', { z: -1.6 }, { size: 1.0, line: '#c4c0bb', jitter: 0.04 })); // plaza
  b.add(ground(46, 7, '#6b7280', { z: 6.4 })); // rotary road

  // station building across the back
  const front = -6.2;
  b.block(box(22, 7.5, 7, 0xe7e5e4, { x: -2, z: front - 3.5 }), -2, front - 3.5, 22, 7);
  b.add(box(22.4, 0.4, 7.4, 0x64748b, { x: -2, y: 7.5, z: front - 3.5 }));
  b.add(box(22, 0.5, 1.8, 0x94a3b8, { x: -2, y: 3.6, z: front + 0.8 })); // canopy
  for (const x of [-12.6, -2, 8.6]) b.add(cyl(0.12, 0.12, 3.6, 0x64748b, { x, z: front + 1.6 }, 8));
  for (let i = 0; i < 7; i++) b.add(box(2.6, 2.2, 0.06, glass(0xbfdbfe, 0.85), { x: -11 + i * 3, y: 4.6, z: front + 0.02, shadow: false }));
  b.add(sign(9, 1.3, [{ text: 'みどり中央駅', size: 0.55, color: '#ffffff' }, { text: 'MIDORI CHUO STATION', size: 0.2, color: '#dbeafe', weight: 600 }], '#1e3a8a', { x: -2, y: 4.3, z: front + 1.75 }));
  b.add(group({ x: -2, y: 6.6, z: front + 0.1 }, cyl(0.55, 0.55, 0.12, 0xf8fafc, {}, 24).rotateX(Math.PI / 2), box(0.05, 0.36, 0.04, 0x111827, { y: -0.05, z: 0.08 }), box(0.04, 0.46, 0.04, 0x111827, { x: 0.12, y: -0.25, z: 0.09 }).rotateZ(-0.9)));

  // gates (改札) in the middle
  b.add(box(6.4, 2.6, 0.06, glow(0xf8fafc, 0.35), { x: -2, z: front + 0.03, shadow: false }));
  for (let i = 0; i < 6; i++) b.block(box(0.25, 1.0, 1.4, 0x94a3b8, { x: -4.5 + i, z: front + 0.9 }), -4.5 + i, front + 0.9, 0.25, 1.4);
  for (let i = 0; i < 5; i++) b.add(box(0.3, 0.06, 0.2, i % 2 ? 0x22c55e : 0x22c55e, { x: -4.0 + i, y: 1.0, z: front + 0.4 }));
  b.add(sign(3, 0.5, [{ text: '改札口  Gates', size: 0.5, color: '#ffffff' }], '#0f172a', { x: -2, y: 2.75, z: front + 0.06 }));

  // ticket machines on the left of the gates, ticket office further left
  for (let i = 0; i < 4; i++) {
    const x = -8.6 + i * 1.0;
    b.block(group({ x, z: front + 0.4 }, box(0.85, 1.7, 0.6, 0xe2e8f0, { round: 0.04 }), box(0.6, 0.5, 0.02, glow(0x60a5fa, 0.7), { y: 1.0, z: 0.31, shadow: false })), x, front + 0.4, 0.9, 0.6);
  }
  b.add(sign(3.8, 0.9, [{ text: 'きっぷうりば', size: 0.42, color: '#ffffff' }, { text: '運賃表  Fares', size: 0.24, color: '#e0f2fe', weight: 600 }], '#0369a1', { x: -7.1, y: 2.15, z: front + 0.06 }));
  b.block(box(3.6, 1.1, 0.7, 0x15803d, { x: -12.0, z: front + 1.1, round: 0.04 }), -12.0, front + 1.1, 3.6, 0.7);
  b.add(box(3.4, 1.0, 0.05, glass(0xf0fdf4, 0.5), { x: -12.0, y: 1.1, z: front + 0.9, shadow: false }));
  for (const sx of [-13.85, -10.15]) b.add(box(0.12, 2.6, 1.2, 0x15803d, { x: sx, z: front + 0.6 }));
  b.add(sign(3.6, 0.7, [{ text: 'みどりの窓口', size: 0.42, color: '#ffffff' }, { text: '新幹線  Shinkansen', size: 0.22, color: '#dcfce7', weight: 600 }], '#15803d', { x: -12.0, y: 2.55, z: front + 0.06 }));

  // stairs up to the platforms on the right
  for (let i = 0; i < 8; i++) b.add(box(3, 0.2, 0.4, 0xa8a29e, { x: 5.6, y: i * 0.25, z: front + 0.4 - i * 0.32 }));
  b.solid(5.6, front - 0.6, 3, 2.6);
  b.add(box(0.08, 0.9, 2.8, 0x64748b, { x: 4.1, y: 0.9, z: front - 0.7 }), box(0.08, 0.9, 2.8, 0x64748b, { x: 7.1, y: 0.9, z: front - 0.7 }));
  b.add(sign(2.6, 0.6, [{ text: 'ホーム 1・2番線', size: 0.42, color: '#ffffff' }], '#334155', { x: 5.6, y: 2.75, z: front + 0.06 }));

  // koban (police box) on the far left
  const kx = -18;
  b.block(box(4, 3.2, 4, 0xf5f5f4, { x: kx, z: -6.8 }), kx, -6.8, 4, 4);
  b.add(gable(kx, -6.8));
  b.add(box(1.6, 2.2, 0.06, glass(0xbfdbfe, 0.5), { x: kx, z: -4.78, shadow: false }));
  b.add(sign(2.4, 0.6, [{ text: '交番', size: 0.55, color: '#ffffff' }, { text: 'KOBAN', size: 0.25, color: '#dbeafe' }], '#1e3a8a', { x: kx, y: 2.5, z: -4.74 }));
  b.add(group({ x: kx + 1.5, y: 3.2, z: -4.7 }, new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.8 }))));

  // drugstore on the right end
  const dx = 14.6;
  b.block(box(7, 4, 5, 0xe0f2fe, { x: dx, z: -7.6 }), dx, -7.6, 7, 5);
  b.add(box(5.6, 2.4, 0.06, glow(0xf0f9ff, 0.6), { x: dx, z: -5.07, shadow: false }));
  b.add(sign(5.4, 0.9, [{ text: 'ドラッグストア', size: 0.46, color: '#ffffff' }, { text: '営業時間 9:00〜21:00', size: 0.24, color: '#e0f2fe', weight: 600 }], '#0284c7', { x: dx, y: 2.7, z: -5.0 }));
  b.block(box(2.6, 0.8, 0.8, 0xf8fafc, { x: dx - 1.2, z: -4.4, round: 0.05 }), dx - 1.2, -4.4, 2.6, 0.8);
  for (let i = 0; i < 4; i++) b.add(box(0.5, 0.2, 0.5, [0xf472b6, 0x60a5fa, 0xfacc15, 0x34d399][i], { x: dx - 2.0 + i * 0.55, y: 0.8, z: -4.4, round: 0.04 }));

  // plaza: clock tower meeting spot, benches, trees, lamps; road: bus stop, bus, taxi
  b.block(group({ x: 1.6, z: 0.2 }, cyl(0.12, 0.12, 3.2, 0x334155, {}, 8), group({ y: 3.4 }, box(0.9, 0.9, 0.2, 0x334155, { round: 0.05 }), cyl(0.36, 0.36, 0.05, 0xf8fafc, { y: 0.45, z: 0.11 }, 20).rotateX(Math.PI / 2))), 1.6, 0.2, 0.4, 0.4);
  for (const x of [-10, -4, 9]) b.block(bench({ x, z: 1.4, ry: Math.PI }, 0x92400e, 2.0), x, 1.4, 2.0, 0.6);
  for (const x of [-14, 12]) {
    b.block(cyl(0.9, 0.9, 0.5, 0x9ca3af, { x, z: 0.8 }, 14), x, 0.8, 1.8, 1.8);
    b.add(tree({ x, y: 0.5, z: 0.8 }, 1.0));
  }
  for (const x of [-7, 5, 16]) b.add(lampPost({ x, z: 2.6 }));
  b.add(group({ x: -8, z: 3.0 }, cyl(0.05, 0.05, 2.2, 0x6b7280, {}, 6), sign(0.9, 0.6, [{ text: 'バス', size: 0.36, color: '#ffffff' }, { text: '空港行き', size: 0.22, color: '#ffffff' }], '#0f766e', { y: 1.6 })));
  b.add(bus({ x: -16, z: 6.4, ry: Math.PI / 2 }));
  b.add(car(0xfacc15, { x: 10, z: 6.6, ry: -Math.PI / 2 }), car(0x1f2937, { x: 15, z: 6.6, ry: -Math.PI / 2 }));

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -20.4, z1: -6.0, x2: 18.6, z2: 3.4 },
    start: { x: 7.0, z: 1.8, facing: -Math.PI / 2 },
    spots: {
      lost: { x: 12.0, z: -1.8, facing: -1.6 },
      shop: { x: dx - 1.2, z: -5.05, facing: 0 },
      friend: { x: 2.6, z: 0.6, facing: 0.4 },
      window: { x: -12.0, z: front + 0.35, facing: 0 },
      police: { x: kx, z: -4.1, facing: 0 },
      staff: { x: -6.8, z: -4.8, facing: -0.5 },
      granny: { x: 5.0, z: -4.9, facing: 0.6 },
      phone: { x: -1.0, z: 1.6, facing: 0 },
    },
    exit: { x: -2, z: front + 2.2, r: 1.1 },
    env: {
      sky: 0xd6ecfb,
      fog: { color: 0xd6ecfb, near: 50, far: 120 },
      hemi: { sky: 0xe0f2fe, ground: 0xd6d3d1, intensity: 1.45 },
      sun: { color: 0xfff3dc, intensity: 2.4, dir: [-6, 14, 9] },
    },
    walkers: [
      { look: { shirt: 0x334155, pants: 0x111827, tie: 0x1d4ed8 }, path: [[16, -1.0], [-2, -4.6]], speed: 1.6 },
      { look: { shirt: 0xf472b6, pants: 0x1e293b, hairStyle: 'long', hair: 0x3b2417 }, path: [[-16, -2.2], [10, -2.2]], speed: 1.2 },
      { look: { shirt: 0x0ea5e9, pants: 0x334155, hairStyle: 'short', backpack: 0x1f2937 }, path: [[-2, -4.6], [-12, 0.6]], speed: 1.3, suitcase: 0x6366f1 },
      { look: { shirt: 0x1e3a8a, pants: 0x1e3a8a, hat: { color: 0x1e3a8a, kind: 'officer' } }, path: [[-1.2, -5.0]], facing: 0 },
    ],
  };
}

/** A low roof on the koban. */
function gable(x: number, z: number) {
  const roof = box(4.6, 0.3, 4.6, 0x334155, { x, y: 3.2, z });
  return roof;
}
