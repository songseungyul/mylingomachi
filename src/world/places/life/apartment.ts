// 우리 아파트가 있는 동네: 바깥 복도가 있는 3층 아파트, 쓰레기 버리는 곳과 요일 안내판,
// 오른쪽 편의점, 왼쪽 채소·과일 가게(八百屋), 전봇대와 전깃줄. 저녁이면 창과 가로등이 켜진다.
import * as THREE from 'three';
import { bench, box, ground, group, glass, glow, lampPost, mat, sign, tree, utilityPole, vendingMachine, wires } from '../../kit';
import { Builder, type Place } from '../../place';

function apartmentBlock(b: Builder, x: number, z: number, lit: boolean) {
  const w = 14;
  const d = 5;
  const g = group({ x, z });
  const wall = 0xe7e2d6;
  g.add(box(w, 8.4, d, wall));
  g.add(box(w + 0.3, 0.3, d + 0.3, 0x78716c, { y: 8.4 }));
  for (let f = 0; f < 3; f++) {
    const y = f * 2.8;
    // outside corridor: slab and railing
    g.add(box(w, 0.16, 1.2, 0xd6d3d1, { y: y + 2.7, z: d / 2 + 0.6 }));
    if (f < 2) g.add(box(w, 0.9, 0.08, 0xa8a29e, { y: y + 2.86, z: d / 2 + 1.18 }));
    for (let i = 0; i < 5; i++) {
      const dx = -w / 2 + 1.6 + i * 2.7;
      g.add(box(0.9, 2.0, 0.06, 0x64748b, { x: dx, y, z: d / 2 + 0.02 }));
      g.add(box(0.06, 0.06, 0.08, 0xfacc15, { x: dx + 0.32, y: y + 1.0, z: d / 2 + 0.06 }));
      g.add(box(0.9, 0.6, 0.05, lit && (i + f) % 3 !== 1 ? glow(0xffd98a, 0.9) : glass(0x93c5fd, 0.9), { x: dx + 1.15, y: y + 1.2, z: d / 2 + 0.03, shadow: false }));
    }
  }
  g.add(box(14.2, 0.12, 1.3, 0x9ca3af, { y: 8.25, z: d / 2 + 0.6 }));
  // stairs on the right end
  for (let i = 0; i < 9; i++) g.add(box(1.2, 0.16, 0.3, 0x9ca3af, { x: w / 2 + 0.7, y: i * 0.31, z: d / 2 - 0.3 - i * 0.28 }));
  g.add(box(0.1, 8.4, 0.1, 0x78716c, { x: w / 2 + 1.3, z: d / 2 }));
  b.block(g, x, z, w + 1.4, d);
  b.add(sign(3, 0.6, [{ text: 'さくら荘', size: 0.6, color: '#1f2937' }], '#f8fafc', { x: x - w / 2 + 2, y: 2.2, z: z + d / 2 + 1.25 }));
  // mailboxes
  b.add(box(1.6, 1.0, 0.4, 0x9ca3af, { x: x + w / 2 - 1.4, y: 0.4, z: z + d / 2 + 0.25 }));
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) b.add(box(0.32, 0.36, 0.04, 0x64748b, { x: x + w / 2 - 1.95 + c * 0.37, y: 0.48 + r * 0.44, z: z + d / 2 + 0.46 }));
}

export function buildApartment(evening = false): Place {
  const b = new Builder();
  b.add(ground(220, 220, '#8aa37e', { y: -0.02 }));
  b.add(ground(44, 6, '#6b7280', { z: 3.4 })); // road
  for (let i = 0; i < 11; i++) b.add(box(1.6, 0.01, 0.12, 0xf8fafc, { x: -20 + i * 4, z: 3.4, shadow: false }));
  b.add(ground(44, 5.4, '#c8c2b6', { z: -1.2 }, { size: 0.7, line: '#b5ae9f', jitter: 0.04 })); // front of the buildings

  apartmentBlock(b, -2, -6.4, evening);

  // garbage station with the weekly schedule
  b.block(group({ x: -11.6, z: -2.6 }, box(2.6, 1.2, 1.2, mat(0x15803d, { opacity: 0.7 }), { round: 0.04 }), box(2.8, 0.1, 1.4, 0x166534, { y: 1.2 })), -11.6, -2.6, 2.8, 1.4);
  for (let i = 0; i < 3; i++) b.add(ball3(-12.4 + i * 0.7, -2.6, [0xf8fafc, 0x93c5fd, 0xfde68a][i]));
  b.add(
    sign(1.8, 1.4, [
      { text: 'ゴミの日', size: 0.2, color: '#14532d' },
      { text: '燃えるゴミ 月・木', size: 0.13, color: '#111827' },
      { text: '資源ゴミ 水', size: 0.13, color: '#111827' },
      { text: 'ビン・カン 金', size: 0.13, color: '#111827' },
    ], '#f0fdf4', { x: -11.6, y: 1.5, z: -3.25 }),
  );

  // convenience store on the right
  const cx = 14.4;
  b.block(box(8, 3.6, 6, 0xf8fafc, { x: cx, z: -6.2 }), cx, -6.2, 8, 6);
  for (const [y, c] of [
    [3.0, 0x16a34a],
    [3.25, 0xf97316],
    [3.5, 0x2563eb],
  ] as const)
    b.add(box(8.1, 0.22, 0.1, c, { x: cx, y, z: -3.15 }));
  b.add(box(6.6, 2.4, 0.06, glow(0xf8fafc, 0.75), { x: cx, z: -3.17, shadow: false }));
  b.add(sign(3.6, 0.7, [{ text: 'コンビニ  24h', size: 0.5, color: '#ffffff' }], '#16a34a', { x: cx, y: 3.85, z: -3.1 }));
  b.block(vendingMachine({ x: 9.6, z: -3.8 }), 9.6, -3.8, 1.0, 0.7);

  // greengrocer on the left: crates of fruit and vegetables under an awning
  const gx = -18;
  b.block(box(6, 3.4, 5, 0xf5f5f4, { x: gx, z: -6.6 }), gx, -6.6, 6, 5);
  const awn = box(6.4, 0.1, 1.6, 0x16a34a, { x: gx, y: 2.8, z: -3.4 });
  awn.rotation.x = 0.22;
  b.add(awn, sign(4.6, 0.8, [{ text: '八百屋  くだもの', size: 0.5, color: '#ffffff' }], '#15803d', { x: gx, y: 3.4, z: -4.05 }));
  b.block(group({ x: gx, z: -3.2 }, box(5, 0.6, 1.4, 0x8b5a2b, { round: 0.04 })), gx, -3.2, 5, 1.4);
  const fruitColors = [0xdc2626, 0xf97316, 0xfacc15, 0x16a34a, 0x7c3aed, 0xf8fafc];
  for (let i = 0; i < 8; i++) {
    b.add(box(0.56, 0.14, 0.56, 0x6b4a2f, { x: gx - 2.1 + i * 0.6, y: 0.6, z: -3.2 + (i % 2) * 0.1 }));
    for (let k = 0; k < 3; k++) b.add(ball3(gx - 2.25 + i * 0.6 + k * 0.15, -3.2 + (i % 2) * 0.1, fruitColors[i % fruitColors.length], 0.8));
  }
  b.add(sign(0.8, 0.4, [{ text: '1個 100円', size: 0.42, color: '#b91c1c' }], '#ffffff', { x: gx + 1.8, y: 0.85, z: -2.5 }));

  // street: poles and wires, lamps, a bench, bicycles, a tree
  const poles = [-16, -4, 8, 20];
  for (const x of poles) b.add(utilityPole({ x, z: 0.9 }));
  b.add(wires(poles.map((x) => new THREE.Vector3(x, 5.4, 0.9))));
  for (const x of [-9, 5]) b.add(lampPost({ x, z: 1.0 }, evening));
  b.block(bench({ x: 4.2, z: -2.0 }, 0x60a5fa, 1.8), 4.2, -2.0, 1.8, 0.6);
  for (const [i, x] of [-6.4, -5.8, -5.2].entries()) b.add(bike(x, -3.0, [0x2563eb, 0xdc2626, 0xf8fafc][i]));
  b.add(tree({ x: 8, z: -2.8 }, 1.0));
  // the near side of the road: a sidewalk, a hedge and a low block wall
  b.add(ground(44, 2.4, '#c8c2b6', { z: 7.6 }, { size: 0.7, line: '#b5ae9f', jitter: 0.04 }));
  for (let i = 0; i < 10; i++) b.add(box(3.6, 0.7, 0.8, 0x3f7d3a, { x: -18 + i * 4, z: 9.2, round: 0.2 }));
  b.add(box(44, 0.5, 0.3, 0xa8a29e, { z: 9.8 }));

  const env = evening
    ? {
        sky: 0x3b3a5c,
        fog: { color: 0x3b3a5c, near: 35, far: 95 },
        hemi: { sky: 0x8fa3d6, ground: 0x4a4038, intensity: 1.15 },
        sun: { color: 0xffb27a, intensity: 1.2, dir: [8, 10, 6] as [number, number, number] },
        exposure: 1.15,
      }
    : {
        sky: 0xd6ecfb,
        fog: { color: 0xd6ecfb, near: 45, far: 110 },
        hemi: { sky: 0xe0f2fe, ground: 0xc8c2b6, intensity: 1.45 },
        sun: { color: 0xfff3dc, intensity: 2.4, dir: [-6, 14, 9] as [number, number, number] },
      };
  if (evening) {
    const warm = new THREE.PointLight(0xffd59a, 10, 18, 1.4);
    warm.position.set(-2, 3, 0);
    b.add(warm);
  }

  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -20.6, z1: -3.6, x2: 19.6, z2: 5.8 },
    start: { x: -2, z: -.25, facing: Math.PI },
    spots: {
      neighbor: { x: -9.2, z: -2.4, facing: 0.4 },
      fruit: { x: -18, z: -2.1, facing: 0 },
      friend: { x: 12.2, z: -1.8, facing: -0.6 },
      phone: { x: 2.6, z: -2.0, facing: 0 },
      local: { x: -2.6, z: -2.2, facing: 0 },
    },
    exit: { x: 18.6, z: 3.4, r: 1.3 },
    env,
    walkers: [
      { look: { shirt: 0xfde047, pants: 0x1d4ed8, hairStyle: 'short', scale: 0.7, backpack: 0xdc2626 }, path: [[-18, 1.6], [16, 1.6]], speed: 1.3 },
      { look: { shirt: 0x334155, pants: 0x111827, tie: 0x1d4ed8 }, path: [[16, 2.4], [-18, 2.4]], speed: 1.5 },
      { look: { shirt: 0x16a34a, pants: 0x1f2937, apron: 0x16a34a, hat: { color: 0xffffff, kind: 'cap' } }, path: [[14.4, -3.0]], facing: 0 },
    ],
  };
}

/** A round fruit or a garbage bag. */
function ball3(x: number, z: number, color: number, scale = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 10, 8), mat(color));
  m.position.set(x, scale < 1 ? 0.86 : 0.24, z);
  m.castShadow = true;
  return m;
}

function bike(x: number, z: number, color: number) {
  const g = group({ x, z, ry: 0.1 });
  for (const dz of [-0.5, 0.5]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.318, 0.022, 8, 40), mat(0x242424));
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(0, 0.34, dz);
    g.add(wheel);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.293,.009,6,40),mat(0xa5a5a5));
    rim.rotation.y=Math.PI/2;
    rim.position.copy(wheel.position);
    g.add(rim);
  }
  const wire:number[]=[];
  for(const dz of [-.5,.5]) for(let i=0;i<24;i++) {
    const a=i*Math.PI/12;
    wire.push(0,.34,dz,0,.34+.293*Math.sin(a),dz+.293*Math.cos(a));
  }
  for(let i=0;i<=10;i++) {
    const x=.032*i-.16;
    for(const dz of [.49,.75]) wire.push(x,.73,dz,x,.95,dz);
    for(const side of [-.16,.16]) wire.push(side,.73,.49+i*.026,side,.95,.49+i*.026);
  }
  for(const y of [.73,.84,.94,.95]) for(const s of [-1,1]) {
    wire.push(-.16,y,.62+s*.13,.16,y,.62+s*.13,s*.16,y,.49,s*.16,y,.75);
  }
  const lines=new THREE.BufferGeometry();
  lines.setAttribute('position',new THREE.Float32BufferAttribute(wire,3));
  const spokes=new THREE.LineBasicMaterial({color:0x4c5054,transparent:true,opacity:.68});
  spokes.userData.japan=true;
  g.add(new THREE.LineSegments(lines,spokes));
  for(const [z1,y1,z2,y2] of [[-.5,.34,-.12,.3],[-.5,.34,-.2,.7],[-.12,.3,-.24,.86],
    [-.12,.3,.39,.67],[-.19,.58,.39,.74],[.5,.34,.34,1.02]]) {
    const tube=box(.031,Math.hypot(z2-z1,y2-y1),.031,color,{round:.012});
    tube.position.set(0,(y1+y2)/2,(z1+z2)/2);
    tube.rotation.x=Math.atan2(z2-z1,y2-y1);
    g.add(tube);
  }
  g.add(box(.17,.064,.26,0x211d1c,{y:.85,z:-.23,round:.03}),box(.53,.035,.035,0x303133,{y:1,z:.34,round:.014}));
  return g;
}

export const buildApartmentEvening = () => buildApartment(true);
