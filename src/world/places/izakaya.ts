// 5일차 저녁, 여행 마지막 밤의 이자카야: 카운터에서 주문하고 벽 메뉴를 묻기 → 옆자리 손님과 인사 → 여행 마치기.
// 사진처럼 어두운 나무 가게, 종이 등(行灯), 벽에 붙은 손글씨 메뉴, 카운터 위 유리 생선 진열장.
import * as THREE from 'three';
import { box, cyl, glass, glow, ground, group, lantern, noren, sign } from '../kit';
import { Builder, type Place } from '../place';
import { menuTag } from './sushi';

/** A square paper lamp hanging from the ceiling. */
function andon(x: number, z: number) {
  const g = group({ x, z });
  g.add(box(0.7, 0.8, 0.7, glow(0xfff1d0, 1.1), { y: 2.6, shadow: false }));
  for (const [dx, dz] of [
    [-0.35, -0.35],
    [0.35, -0.35],
    [-0.35, 0.35],
    [0.35, 0.35],
  ] as const)
    g.add(box(0.05, 0.84, 0.05, 0x2b1d12, { x: dx, y: 2.58, z: dz }));
  g.add(cyl(0.01, 0.01, 0.8, 0x111827, { y: 3.4 }, 4));
  return g;
}

export function buildIzakaya(): Place {
  const b = new Builder();
  const dark = 0x3b2a1e;
  const counterWood = 0xb07a45;

  b.add(ground(200, 200, '#16120f', { y: -0.04 }));
  b.add(ground(19, 10.6, '#6b4a2f', { z: 0 }, { size: 0.5, line: '#5b3d25', jitter: 0.05 }));
  // walls
  b.block(box(19, 3.6, 0.3, dark, { z: -5.3 }), 0, -5.3, 19, 0.3);
  for (const x of [-9.5, 9.5]) b.block(box(0.3, 1.4, 10.6, dark, { x }), x, 0, 0.3, 10.6);
  b.block(box(12, 0.9, 0.3, dark, { x: -3, z: 5.3 }), -3, 5.3, 12, 0.3);

  // handwritten menu strips across the back wall (Fukuoka favourites)
  const menu: [string, string][] = [
    ['ごまさば', '780'],
    ['もつ鍋', '1200'],
    ['焼き鳥', '150'],
    ['明太子', '600'],
    ['唐揚げ', '580'],
    ['刺身盛り', '1500'],
    ['ポテサラ', '420'],
    ['枝豆', '380'],
    ['冷やしトマト', '380'],
    ['ハイボール', '450'],
    ['生ビール', '550'],
    ['ウーロン茶', '300'],
  ];
  menu.forEach(([n, p], i) => b.add(menuTag(n, `${p}円`, { x: -7.2 + i * 0.95, y: 2.1, z: -5.13 }, '#fbfaf5', '#111111')));
  b.add(sign(0.9, 1.0, [{ text: '6月', size: 0.3, color: '#b91c1c' }, { text: '1 2 3 4 5', size: 0.12, color: '#111827' }, { text: '… 25 …', size: 0.14, color: '#111827' }], '#ffffff', { x: 7.8, y: 1.4, z: -5.13 }));

  // the counter: stools in front, glass fish case on top, the cook's side behind
  b.block(box(14, 1.05, 0.9, counterWood, { x: -1, z: -1.6, round: 0.04 }), -1, -1.6, 14, 0.9);
  b.add(box(14.2, 0.08, 1.05, 0x8a5a35, { x: -1, y: 1.05, z: -1.6 }));
  b.add(box(5, 0.245, 0.5, glass(0xe0f2fe, 0.45), { x: -2, y: 1.12, z: -1.85, shadow: false }));
  for (let i = 0; i < 9; i++) b.add(box(0.36, 0.06, 0.18, [0xef4444, 0xfb923c, 0xf8fafc, 0x93c5fd][i % 4], { x: -4.2 + i * 0.5, y: 1.16, z: -1.85, round: 0.03, shadow: false }));
  for (let x = -6.6; x <= 4.6; x += 1.4) b.add(cyl(0.22, 0.2, 0.72, 0x2b1d12, { x, z: -0.6 }, 12));
  // things on the counter: beer mugs, bottles, small plates
  b.add(cyl(0.1, 0.1, 0.24, glass(0xfbbf24, 0.85), { x: 1.1, y: 1.09, z: -1.3 }, 10), cyl(0.06, 0.07, 0.34, 0x7c2d12, { x: 1.5, y: 1.09, z: -1.35 }, 8));
  b.add(cyl(0.16, 0.12, 0.05, 0xf8fafc, { x: 0.6, y: 1.09, z: -1.25 }, 12), cyl(0.16, 0.12, 0.05, 0x1d4ed8, { x: -3.4, y: 1.09, z: -1.25 }, 12));
  b.block(box(14, 0.95, 0.6, 0x5b3d25, { x: -1, z: -4.8 }), -1, -4.8, 14, 0.6);
  for (let i = 0; i < 10; i++) b.add(cyl(0.1, 0.1, 0.45, [0x14532d, 0x7c2d12, 0x1e3a8a][i % 3], { x: -6.5 + i * 1.2, y: 0.95, z: -4.8 }, 8));
  for (const x of [-5.5, -1, 3.5]) b.add(andon(x, -1.6));

  // a table on the left for groups
  b.block(box(2.4, 0.72, 1.3, counterWood, { x: -6.4, z: 2.6, round: 0.04 }), -6.4, 2.6, 2.4, 1.3);
  for (const dz of [-1.0, 1.0]) b.add(box(2.4, 0.45, 0.5, 0x5b3d25, { x: -6.4, z: 2.6 + dz, round: 0.05 }));
  b.add(andon(-6.4, 2.6));
  b.add(box(0.04, 1.2, 0.3, 0x111827, { x: -9.3, y: 1.6, z: 1.4 }), box(0.04, 1.2, 0.3, 0x111827, { x: -9.3, y: 1.6, z: 2.4 })); // coats on hooks

  // entrance on the right: noren and a red lantern
  b.add(box(0.2, 2.5, 0.2, dark, { x: 3.2, z: 5.3 }), box(0.2, 2.5, 0.2, dark, { x: 9.4, z: 5.3 }), box(6.4, 0.22, 0.3, dark, { x: 6.3, y: 2.4, z: 5.3 }));
  b.add(noren(4.4, 0x111827, '居酒屋', { x: 6.3, y: 2.36, z: 5.4 }));
  b.add(lantern({ x: 2.6, y: 1.9, z: 5.6 }, true), lantern({ x: 10, y: 1.9, z: 5.6 }, true));

  const warm = new THREE.PointLight(0xffc98a, 16, 14, 1.4);
  warm.position.set(-1, 3.0, 0);
  b.add(warm);
  const door = new THREE.PointLight(0xff8a65, 6, 6, 1.6);
  door.position.set(6.3, 2.2, 5.8);
  b.add(door);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -9.1, z1: -5.0, x2: 9.1, z2: 5.0 },
    start: { x: 4.6, z: 2.4, facing: Math.PI },
    cameraAhead: 2,
    spots: {
      master: { x: -2.2, z: -3.0, facing: 0 },
      neighbor: { x: 3.4, z: 0.1, facing: -0.8 },
    },
    exit: { x: 7.4, z: 4.4, r: 0.9 },
    env: {
      sky: 0x16120f,
      fog: { color: 0x16120f, near: 40, far: 80 },
      hemi: { sky: 0xffe6c4, ground: 0x6b4a2f, intensity: 1.25 },
      sun: { color: 0xffd9a0, intensity: 1.3, dir: [-3, 14, 6] },
      exposure: 1.15,
    },
    walkers: [
      { look: { shirt: 0x111827, pants: 0x1f2937, apron: 0x1f2937, hat: { color: 0x111827, kind: 'bandana' } }, path: [[-6, -3.95], [3, -3.95]], speed: 0.8 },
      { look: { shirt: 0x6b7280, pants: 0x1f2937, hairStyle: 'short', glasses: true }, path: [[-5.2, -0.0]], facing: Math.PI },
      { look: { shirt: 0xf8fafc, pants: 0x334155, hairStyle: 'short', tie: 0x1e3a8a }, path: [[-6.4, 1.0]], facing: 0 },
      { look: { shirt: 0x7c3aed, pants: 0x334155, hairStyle: 'bob', hair: 0x2b1a12 }, path: [[-6.4, 4.0]], facing: Math.PI },
    ],
  };
}
