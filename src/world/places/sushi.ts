// 1일차 오후, 렌터카를 받고 들른 초밥집(綾月寿司, 여행 사진의 간판): 자리 잡고 주문 → 초밥 장인과 이야기.
// 지붕을 걷어 낸 가게 안: 카운터 위로 접시가 도는 레인, 벽의 빨간 부채와 나무 메뉴판, 파란 노렌 입구.
import * as THREE from 'three';
import { box, cyl, glass, ground, group, lantern, noren, pottedPlant, sign } from '../kit';
import { Builder, type Place } from '../place';

/** A wooden menu tag (お品書き): name on top, price below, read top to bottom. */
export function menuTag(name: string, price: string, p: { x: number; y: number; z: number }, bg = '#f3e6c8', ink = '#2b1a12'): THREE.Group {
  const lines = [...name].map((ch) => ({ text: ch, size: 0.62 / Math.max(3, name.length), color: ink }));
  lines.push({ text: price, size: 0.12, color: '#b91c1c' });
  return sign(0.42, 1.2, lines, bg, p);
}

/** A red round fan (団扇) with a character on it, hung on a wall facing +z. */
function fan(ch: string, x: number, y: number, z: number) {
  const face = sign(0.7, 0.7, [{ text: ch, size: 0.5, color: '#ffffff' }], '#c81e1e', { x, y, z });
  return group({}, face, box(0.06, 0.4, 0.04, 0x7c4a2d, { x, y: y - 0.4, z }));
}

export function buildSushi(): Place {
  const b = new Builder();
  const wood = 0xc8a06a;
  const dark = 0x5b3a21;

  b.add(ground(200, 200, '#2a2420', { y: -0.04 }));
  b.add(ground(21, 13.4, '#b98b57', { z: -0.5 }, { size: 0.5, line: '#a67a49', jitter: 0.05 }));

  // walls: back wall full height, low side walls so the camera sees in
  b.block(box(21, 3.4, 0.3, 0xefe6d6, { z: -7.2 }), 0, -7.2, 21, 0.3);
  b.add(box(21, 0.9, 0.32, dark, { z: -7.2 }));
  for (const x of [-10.5, 10.5]) b.block(box(0.3, 1.4, 13.4, 0xefe6d6, { x, z: -0.5 }), x, -0.5, 0.3, 13.4);
  b.add(box(21.4, 0.3, 0.3, dark, { y: 3.4, z: -7.2 }));
  // the low front wall with a gap at the entrance (left)
  b.block(box(16, 0.9, 0.3, 0xefe6d6, { x: 2.5, z: 6.1 }), 2.5, 6.1, 16, 0.3);

  // entrance: blue noren like the photo, the shop's vertical sign, a register
  b.add(box(0.2, 2.6, 0.2, dark, { x: -10.4, z: 6.1 }), box(0.2, 2.6, 0.2, dark, { x: -6.2, z: 6.1 }), box(4.4, 0.24, 0.3, dark, { x: -8.3, y: 2.5, z: 6.1 }));
  b.add(noren(3.6, 0x1e3a8a, '綾月寿司', { x: -8.3, y: 2.45, z: 6.2 }));
  b.add(sign(0.9, 3.0, [...'綾月寿司'].map((ch) => ({ text: ch, size: 0.17 })), '#1d4ed8', { x: -7.65, y: 0.4, z: -6.98 }, '#ffffff'));
  b.block(box(1.6, 1.0, 0.8, dark, { x: -7.6, z: 1.6, round: 0.05 }), -7.6, 1.6, 1.6, 0.8);
  b.add(box(0.5, 0.36, 0.3, 0x111827, { x: -7.9, y: 1.0, z: 1.6 }), box(0.3, 0.3, 0.3, 0x57412e, { x: -7.2, y: 1.0, z: 1.55, round: .025 }));
  b.block(pottedPlant({ x: -9.6, z: 4.6 }), -9.6, 4.6, 0.7, 0.7);

  // the counter with a moving belt of plates, stools in front, the chef's side behind
  const CZ = -2.6;
  b.block(box(13, 1.0, 0.9, wood, { x: 0.5, z: CZ, round: 0.04 }), 0.5, CZ, 13, 0.9);
  b.add(box(13.2, 0.06, 1.0, 0xe9d3a8, { x: 0.5, y: 1.0, z: CZ }));
  b.add(box(13, 0.06, 0.34, 0x9ca3af, { x: 0.5, y: 1.06, z: CZ + 0.1, shadow: false })); // the belt
  b.add(box(5, 0.36, 0.5, glass(0xe0f2fe, 0.5), { x: 0.5, y: 1.06, z: CZ - 0.3, shadow: false })); // neta case
  const plates: THREE.Group[] = [];
  const plateColors = [0xdc2626, 0x1d4ed8, 0xfacc15, 0xf8fafc, 0x16a34a];
  const fish = [0xb43c37, 0xec7846, 0xeee2cc, 0xe6b646, 0xd98370];
  function nigiri(x:number, colour:number) {
    const rice=box(.076,.042,.138,0xf3e8d5,{y:.024,x,round:.021});
    const slice=box(.081,.023,.163,colour,{y:.061,x,round:.011});
    const pos=slice.geometry.attributes.position;
    for(let k=0;k<pos.count;k++) pos.setY(k,pos.getY(k)-.021*(pos.getZ(k)/.082)**4);
    slice.geometry.computeVertexNormals();
    const pair=group({ry:-.16},rice,slice);
    return pair;
  }
  for (let i = 0; i < 16; i++) {
    const p = group(
      { y: 1.12, z: CZ + 0.1 },
      cyl(0.15, 0.11, 0.025, plateColors[i % plateColors.length], {}, 36),
      cyl(0.135, 0.133, 0.003, 0xfffaf0, {y:.024}, 36),
      nigiri(-.05,fish[i % fish.length]),
      nigiri(.05,fish[(i + 2) % fish.length]),
    );
    plates.push(p);
    b.add(p);
  }
  for (let x = -5; x <= 6; x += 1.4) b.add(cyl(0.24, 0.2, 0.7, 0x7f1d1d, { x, z: CZ + 1.0 }, 12), cyl(0.06, 0.06, 0.1, 0x374151, { x, y: 0, z: CZ + 1.0 }));
  // stacked plates and tea cups at a few seats
  for (const x of [-3.6, 2.0]) {
    for (let k = 0; k < 4; k++) b.add(cyl(0.15, 0.13, 0.03, plateColors[k], { x, y: 1.03 + k * 0.035, z: CZ + 0.38 }, 14));
    b.add(cyl(0.07, 0.06, 0.14, 0x3f6212, { x: x + 0.35, y: 1.03, z: CZ + 0.35 }, 10));
  }
  // chef's side: a back counter, fans, menu tags, sake shelf, lanterns
  b.block(box(13, 0.95, 0.7, 0xe7e5e4, { x: 0.5, z: -6.5 }), 0.5, -6.5, 13, 0.7);
  for (const [i, ch] of [...'鮨旨魚'].entries()) b.add(fan(ch, -6 + i * 1.1, 2.5, -7.0));
  const menu: [string, string][] = [
    ['まぐろ', '¥330'],
    ['サーモン', '¥220'],
    ['えび', '¥220'],
    ['いか', '¥165'],
    ['アジ', '¥220'],
    ['たまご', '¥110'],
    ['うに', '¥550'],
  ];
  menu.forEach(([n, pr], i) => b.add(menuTag(n, pr, { x: -1.6 + i * 0.6, y: 1.65, z: -7.0 })));
  b.add(box(3, 0.08, 0.36, dark, { x: 6.8, y: 1.9, z: -6.9 }), box(3, 0.08, 0.36, dark, { x: 6.8, y: 2.5, z: -6.9 }));
  for (let i = 0; i < 6; i++) b.add(cyl(0.1, 0.1, 0.42, i % 2 ? 0x14532d : 0x7c2d12, { x: 5.6 + i * 0.48, y: 1.98, z: -6.9 }, 8));
  for (const x of [-4, 0.5, 5]) {
    b.add(lantern({ x, y: 3.0, z: CZ - 1.4 }, true));
    b.add(cyl(0.01, 0.01, 0.4, 0x111827, { x, y: 3.3, z: CZ - 1.4 }, 4));
  }

  // tables on the right
  for (const z of [1.4, 4.2]) {
    b.block(box(1.6, 0.75, 1.1, wood, { x: 7.6, z, round: 0.04 }), 7.6, z, 1.6, 1.1);
    b.add(box(1.8, 0.45, 0.5, 0x7f1d1d, { x: 7.6, z: z - 1.0, round: 0.08 }), box(1.8, 0.45, 0.5, 0x7f1d1d, { x: 7.6, z: z + 1.0, round: 0.08 }));
    b.add(cyl(0.07, 0.06, 0.14, 0x3f6212, { x: 7.3, y: 0.75, z }, 10), box(0.3, 0.02, 0.3, 0xf8fafc, { x: 7.9, y: 0.76, z, shadow: false }));
  }

  const warm = new THREE.PointLight(0xffd7a0, 14, 14, 1.4);
  warm.position.set(0, 3.2, -1);
  b.add(warm);

  return {
    castAtlas: './japan/sushi-cast.webp',
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -10.1, z1: -6.9, x2: 10.1, z2: 5.8 },
    start: { x: -5.4, z: 3.4, facing: Math.PI * 0.8 },
    cameraAhead: 2.5,
    spots: {
      staff: { x: -6.2, z: 1.6, facing: 0.6 },
      chef: { x: 0.2, z: -3.7, facing: 0 },
    },
    exit: { x: -8.6, z: 5.0, r: 0.9 },
    env: {
      sky: 0x2a2420,
      fog: { color: 0x2a2420, near: 40, far: 90 },
      hemi: { sky: 0xfff3df, ground: 0x8a6a4a, intensity: 1.5 },
      sun: { color: 0xfff1d6, intensity: 1.6, dir: [-4, 14, 6] },
      exposure: 1.1,
    },
    walkers: [
      { look: { shirt: 0x334155, pants: 0x1f2937, hairStyle: 'short', hair: 0x6b7280 }, path: [[-1.9, CZ + 1.6]], facing: Math.PI },
      { look: { shirt: 0xf472b6, pants: 0x334155, hairStyle: 'bob' }, path: [[4.8, CZ + 1.6]], facing: Math.PI },
      { look: { shirt: 0xf8fafc, pants: 0x1f2937, apron: 0x1e3a8a, hat: { color: 0xffffff, kind: 'bandana' } }, path: [[-4.2, -4.4], [4.6, -4.4]], speed: 0.8 },
    ],
    update: (t) => {
      // plates ride the belt left to right and come round again
      plates.forEach((p, i) => {
        p.position.x = -5.8 + ((t * 0.45 + i * 0.78) % 12.5);
      });
    },
  };
}
