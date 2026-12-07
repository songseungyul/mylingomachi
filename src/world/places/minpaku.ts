// 저녁, 에어비앤비(民泊) 숙소(하얀 2층 집)가 있는 주택가: 집주인과 체크인 → 이웃과 인사 → 집에 들어가 하룻밤.
import * as THREE from 'three';
import { blockWall, box, cyl, ground, group, glass, glow, hill, house, lampPost, mat, modernHouse, paint, shrub, sign, suv, tree, utilityPole, vendingMachine, wires } from '../kit';
import { Builder, type Place } from '../place';

function cat(x: number, y: number, z: number, ry: number) {
  const c = 0xf59e0b;
  const tail = box(0.06, 0.06, 0.4, c, { y: 0.14, z: -0.32 });
  tail.rotation.x = -0.8;
  return group(
    { x, y, z, ry },
    box(0.34, 0.26, 0.5, c, { round: 0.1 }),
    box(0.3, 0.26, 0.26, c, { y: 0.24, z: 0.24, round: 0.1 }),
    box(0.07, 0.1, 0.05, c, { x: -0.09, y: 0.5, z: 0.26 }),
    box(0.07, 0.1, 0.05, c, { x: 0.09, y: 0.5, z: 0.26 }),
    tail,
  );
}

export function buildMinpaku(): Place {
  const b = new Builder();

  b.add(ground(220, 220, '#6f7d5c', { y: -0.02 }));
  b.add(ground(220, 5.2, '#5d6273', { z: 4.4 }));
  b.add(paint(220, 0.1, { z: 2.1 }), paint(220, 0.1, { z: 6.7 }));
  b.add(ground(38, 12, '#b9ae9a', { z: -4.6 }, { size: 0.6, line: '#a99e8a', jitter: 0.05 }), ground(38, 4, '#b9ae9a', { z: 9 }));
  b.add(hill(30, 0x2f3b4a, { x: -30, z: -60 }), hill(40, 0x34404f, { x: 20, z: -75 }));

  // back row: neighbour (left), our Airbnb (centre), another house (right)
  b.block(house(7, 5.5, 0xe7e0d3, 0x3f4756, { x: -11.5, z: -6 }, true), -11.5, -6, 7, 5.5);
  // ours: the white modern house with a balcony and a wooden deck, lawn in front (from the trip photos)
  b.block(modernHouse(7, 5.5, { x: 0, z: -6 }, true), 0, -6, 7, 5.5);
  b.add(ground(6.8, 4.4, '#6f9a4e', { x: 0, z: -0.9, y: 0.004 }));
  b.block(house(7, 5.5, 0xdcd6cb, 0x3b4a5a, { x: 12, z: -6 }, false), 12, -6, 7, 5.5);

  // block walls along the street with gates
  const W = 1.5;
  for (const [x1, x2] of [
    [-18, -14.1],
    [-12.4, -2.6],
    [-0.9, 4.3],
    [7.6, 10.6],
    [12.4, 18],
  ] as const) {
    b.add(blockWall(x1, W, x2, W));
    b.solid((x1 + x2) / 2, W, x2 - x1, 0.3);
  }
  for (const x of [-15, -3.5, 3.5]) {
    b.add(blockWall(x, W, x, -3.1));
    b.solid(x, (W - 3.1) / 2, 0.3, W + 3.1);
  }
  for (const [x, z] of [
    [-8, -0.6],
    [-15.6, -1.2],
    [2.6, -0.9],
    [16, -1.4],
  ] as const) b.add(shrub({ x, z }, 1.2));
  b.add(tree({ x: -16.5, z: -2.6 }, 0.9), tree({ x: 16.8, z: -3 }, 1.1));

  // our gate: plate, mailbox (ポスト) and a little lamp
  b.add(sign(1.3, 0.42, [{ text: '民泊  ゲストハウス', size: 0.5, color: '#3f2a1d' }], '#f5e6c8', { x: -3.2, y: 1.0, z: W + 0.12 }));
  b.add(box(0.42, 0.5, 0.28, 0xb91c1c, { x: -0.55, y: 0.75, z: W + 0.2, round: 0.04 }));
  b.add(box(0.2, 0.2, 0.2, glow(0xffe6a8, 1.4), { x: -3.2, y: 1.6, z: W }));

  // carport with our rental car
  b.add(box(3.6, 0.1, 5.4, glass(0xcbd5e1, 0.55), { x: 5.95, y: 2.4, z: -1.4, shadow: false }));
  for (const [x, z] of [
    [4.4, -3.8],
    [7.5, -3.8],
    [4.4, 1.0],
    [7.5, 1.0],
  ] as const) b.add(cyl(0.06, 0.06, 2.4, 0xd1d5db, { x, z }, 8));
  b.block(suv(0x111318, { x: 5.95, z: -1.6 }), 5.95, -1.6, 2.0, 4.7);

  // across the street: vending machines, garbage station, walls
  b.block(vendingMachine({ x: 6.4, z: 8.0 }), 6.4, 8.0, 1.1, 0.8);
  b.block(vendingMachine({ x: 7.5, z: 8.0 }, 0x16a34a), 7.5, 8.0, 1.1, 0.8);
  b.add(box(2.6, 0.9, 1.3, mat(0x15803d, { opacity: 0.7 }), { x: -7, z: 8.4, round: 0.1 }));
  b.add(box(0.7, 0.45, 0.5, 0xf8fafc, { x: -7.6, y: 0.1, z: 8.3, round: 0.15 }), box(0.6, 0.4, 0.5, 0xf8fafc, { x: -6.6, y: 0.1, z: 8.5, round: 0.15 }));
  b.solid(-7, 8.4, 2.6, 1.3);
  b.add(sign(1.6, 0.5, [{ text: 'ごみ集積所', size: 0.56, color: '#14532d' }], '#f0fdf4', { x: -7, y: 1.2, z: 7.7 }));
  b.add(blockWall(-18, 7.6, -9, 7.6), blockWall(-4.5, 7.6, 5.4, 7.6), blockWall(9, 7.6, 18, 7.6));
  b.solid(-13.5, 7.6, 9, 0.3).solid(0.45, 7.6, 9.9, 0.3).solid(13.5, 7.6, 9, 0.3);
  b.add(cat(-4.2, 1.1, 7.6, 0.4));

  // utility poles with sagging wires, and lit street lamps
  const tops: THREE.Vector3[] = [];
  for (const x of [-16, -5.5, 9, 20]) {
    b.block(utilityPole({ x, z: 7.0 }), x, 7.0, 0.4, 0.4);
    tops.push(new THREE.Vector3(x, 5.45, 7.0));
  }
  b.add(wires(tops));
  for (const x of [-10, 14]) {
    b.add(lampPost({ x, z: 1.9 }, true));
    const light = new THREE.PointLight(0xffd9a0, 18, 11, 1.6);
    light.position.set(x + 0.3, 3.0, 1.9);
    b.add(light);
  }
  const porch = new THREE.PointLight(0xffc98a, 10, 7, 1.6);
  porch.position.set(-1.8, 2.2, -2.2);
  b.add(porch);
  const machines = new THREE.PointLight(0xe0f2fe, 8, 6, 1.8);
  machines.position.set(7, 1.6, 7.0);
  b.add(machines);

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -17.5, z1: -3.0, x2: 17.5, z2: 7.2 },
    start: { x: 6.0, z: 1.2, facing: -Math.PI / 2 },
    spots: {
      host: { x: -0.4, z: -0.2, facing: 0.3 },
      neighbor: { x: -10.6, z: 3.0, facing: 0.6 },
    },
    exit: { x: -1.75, z: -2.3, r: 0.9 },
    env: {
      sky: 0x6d6aa8,
      fog: { color: 0x7a6f9e, near: 40, far: 100 },
      hemi: { sky: 0xb8bdf5, ground: 0x6b5a48, intensity: 1.35 },
      sun: { color: 0xffad70, intensity: 2.2, dir: [-14, 8, 7] },
      exposure: 1.1,
    },
    walkers: [
      { look: { shirt: 0x22d3ee, pants: 0x111827, hairStyle: 'spiky' }, path: [[-17, 3.4], [17, 3.4]], speed: 2.2 },
      { look: { shirt: 0x9ca3af, pants: 0x57534e, hair: 0xd6d3d1, hairStyle: 'bun' }, path: [[14, 5.6], [-6, 5.6]], speed: 0.7 },
    ],
  };
}
