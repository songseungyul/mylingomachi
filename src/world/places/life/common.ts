// Pieces shared by the "일본 생활" places (Mylingo's own conversations):
// a cut-away room shell, tables and chairs, office desks, shelves, a clock.
// Rooms face the camera (+z): a full back wall, low side and front walls.
import * as THREE from 'three';
import { box, cyl, glass, glow, ground, group, sign, type Placement } from '../../kit';
import type { Builder } from '../../place';

export interface RoomOptions {
  /** Inside width (x) and depth (z), centred on 0,0. */
  w: number;
  d: number;
  floor: string;
  floorLine: string;
  wall: number;
  /** Skirting and the top band of the walls. */
  trim: number;
  /** Gap in the front wall: centre x and width. */
  door: { x: number; w: number };
  /** Colour around the room (outside). */
  outside?: string;
  tile?: number;
}

/** Floor and walls of a room cut open toward the camera. Returns the walkable bounds. */
export function room(b: Builder, o: RoomOptions) {
  const { w, d } = o;
  b.add(ground(220, 220, o.outside ?? '#2a2622', { y: -0.04 }));
  b.add(ground(w, d, o.floor, {}, { size: o.tile ?? 0.6, line: o.floorLine, jitter: 0.04 }));
  b.block(box(w, 3.4, 0.3, o.wall, { z: -d / 2 }), 0, -d / 2, w, 0.3);
  b.add(box(w, 0.22, 0.32, o.trim, { z: -d / 2 }), box(w + 0.3, 0.26, 0.34, o.trim, { y: 3.4, z: -d / 2 }));
  for (const sx of [-1, 1]) {
    const x = (sx * w) / 2;
    b.block(box(0.3, 1.3, d, o.wall, { x }), x, 0, 0.3, d);
    b.add(box(0.34, 0.12, d, o.trim, { x, y: 1.3 }));
  }
  // front wall, low, with the door gap
  const left = o.door.x - o.door.w / 2 - -w / 2;
  const right = w / 2 - (o.door.x + o.door.w / 2);
  if (left > 0.1) b.block(box(left, 0.8, 0.3, o.wall, { x: -w / 2 + left / 2, z: d / 2 }), -w / 2 + left / 2, d / 2, left, 0.3);
  if (right > 0.1) b.block(box(right, 0.8, 0.3, o.wall, { x: w / 2 - right / 2, z: d / 2 }), w / 2 - right / 2, d / 2, right, 0.3);
  return { x1: -w / 2 + 0.4, z1: -d / 2 + 0.4, x2: w / 2 - 0.4, z2: d / 2 - 0.3 };
}

/** A window in the back wall (z), showing a lit outside or the sky. */
export function backWindow(b: Builder, x: number, z: number, w: number, h: number, view = 0xbfe3f5, y = 1.0) {
  b.add(box(w, h, 0.05, glow(view, 0.55), { x, y, z: z + 0.17, shadow: false }));
  b.add(box(w + 0.16, 0.1, 0.12, 0xf8fafc, { x, y: y - 0.05, z: z + 0.2 }), box(w + 0.16, 0.1, 0.12, 0xf8fafc, { x, y: y + h - 0.05, z: z + 0.2 }));
  for (let i = 0; i <= 2; i++) b.add(box(0.08, h, 0.1, 0xf8fafc, { x: x - w / 2 + (i * w) / 2, y, z: z + 0.2 }));
}

/** A table with chairs on its two long sides (or [seats] = 0 for none). */
export function diningTable(b: Builder, x: number, z: number, w: number, d: number, top = 0xc8a06a, chair = 0x7c522b, seats = 2) {
  b.block(box(w, 0.74, d, top, { x, z, round: 0.04 }), x, z, w, d);
  for (let i = 0; i < seats; i++) {
    const cx = x - w / 2 + (w / seats) * (i + 0.5);
    for (const s of [-1, 1]) b.add(chairAt(cx, z + s * (d / 2 + 0.35), s < 0 ? 0 : Math.PI, chair));
  }
}

/** A plain chair, facing ry. */
export function chairAt(x: number, z: number, ry: number, color = 0x7c522b) {
  return group({ x, z, ry }, box(0.46, 0.08, 0.46, color, { y: 0.44, round: 0.03 }), box(0.46, 0.5, 0.06, color, { y: 0.5, z: -0.2 }), box(0.06, 0.44, 0.06, 0x374151, { x: -0.18, z: 0.18 }), box(0.06, 0.44, 0.06, 0x374151, { x: 0.18, z: 0.18 }));
}

// Share the three small screen layouts within each office.
const monitors=new WeakMap<Builder,Map<number,THREE.MeshBasicMaterial>>();
function desktop(b:Builder,layout:number) {
  const cache=monitors.get(b) ?? new Map<number,THREE.MeshBasicMaterial>();
  monitors.set(b,cache);
  if(cache.has(layout)) return cache.get(layout)!;
  const canvas=document.createElement('canvas');
  canvas.width=320;
  canvas.height=176;
  const ctx=canvas.getContext('2d')!;
  const bg=ctx.createLinearGradient(0,0,320,176);
  bg.addColorStop(0,'#243747');
  bg.addColorStop(1,'#527b89');
  ctx.fillStyle=bg;
  ctx.fillRect(0,0,320,176);
  if(layout!==2) {
    ctx.translate(17+layout*23,11);
    ctx.fillStyle='#cfd8dd';
    ctx.fillRect(0,0,252,143);
    ctx.fillStyle=layout ? '#2d6156' : '#305574';
    ctx.fillRect(0,0,252,13);
    ctx.fillRect(0,13,45,130);
    for(let i=0;i<10;i++) {
      ctx.fillStyle='#94afb6';
      ctx.fillRect(6,24+i*10,27,3);
      ctx.fillStyle='#778995';
      for(let j=0;j<4;j++) ctx.fillRect(53+j*49,27+i*11,14+(i*7+j*5)%26,3);
    }
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const screen=new THREE.MeshBasicMaterial({map});
  screen.userData.japan=true;
  cache.set(layout,screen);
  return screen;
}

/** An office desk with a monitor and a chair (the sitter faces -z, toward ry=π). */
export function officeDesk(b: Builder, x: number, z: number, ry = 0, top = 0xe7e5e4, chair = true) {
  const g = group({ x, z, ry });
  g.add(box(1.6, 0.06, 0.8, top, { y: 0.72 }), box(0.06, 0.72, 0.7, 0x9ca3af, { x: -0.74 }), box(0.06, 0.72, 0.7, 0x9ca3af, { x: 0.74 }));
  g.add(box(0.7, 0.42, 0.04, 0x111827, { y: 0.98, z: -0.2, round: 0.02 }), box(0.65, 0.36, 0.006, desktop(b,Math.abs(Math.round(3*x+z))%3), { y: 1.01, z: -0.178, shadow: false }), box(0.08, 0.2, 0.08, 0x374151, { y: 0.78, z: -0.22 }));
  g.add(box(0.5, 0.03, 0.18, 0x374151, { y: 0.78, z: 0.1 }), box(0.3, 0.06, 0.22, 0xf8fafc, { x: 0.5, y: 0.78, z: 0.05 }));
  if (chair) g.add(cyl(0.26, 0.26, 0.08, 0x1f2937, { y: 0.46, z: 0.75 }, 24), box(0.5, 0.5, 0.07, 0x1f2937, { y: 0.56, z: 0.98, round: 0.03 }), cyl(0.04, 0.04, 0.46, 0x6b7280, { z: 0.75 }, 12), cyl(.18,.22,.04,0x303339,{z:.75},24));
  b.block(g, x, z, Math.abs(Math.cos(ry)) > 0.5 ? 1.6 : 0.8, Math.abs(Math.cos(ry)) > 0.5 ? 0.8 : 1.6);
}

/** A shop or service counter, front toward +z. */
export function counterAt(b: Builder, x: number, z: number, w: number, color = 0xf1f5f9, topColor = 0x9ca3af) {
  b.block(box(w, 1.0, 0.7, color, { x, z, round: 0.04 }), x, z, w, 0.7);
  b.add(box(w + 0.1, 0.06, 0.8, topColor, { x, y: 1.0, z }));
}

/** A bookshelf / file shelf against a wall (front +z). */
export function shelf(b: Builder, x: number, z: number, w: number, h = 2.0, color = 0x8b5a2b, things = [0x1d4ed8, 0xdc2626, 0xf8fafc, 0x16a34a, 0xfacc15]) {
  const g = group({ x, z });
  g.add(box(w, h, 0.4, color));
  const rows = Math.max(2, Math.round(h / 0.5));
  for (let r = 0; r < rows; r++) {
    const y = 0.12 + (r * (h - 0.2)) / rows;
    g.add(box(w - 0.08, 0.04, 0.38, 0x5b3a21, { y, z: 0.02 }));
    for (let i = 0; i < Math.floor(w / 0.18) - 1; i++) {
      if ((i * 7 + r * 3) % 5 === 0) continue;
      g.add(box(0.12, 0.3 + ((i + r) % 3) * 0.04, 0.28, things[(i + r) % things.length], { x: -w / 2 + 0.16 + i * 0.18, y: y + 0.02, z: 0.04, shadow: false }));
    }
  }
  b.block(g, x, z, w, 0.4);
}

/** A round wall clock (on a wall facing +z). */
export function clock(p: Placement) {
  const face = cyl(0.3, 0.3, 0.05, 0xf8fafc, {}, 24);
  face.rotation.x = Math.PI / 2;
  const hand1 = box(0.03, 0.2, 0.02, 0x111827, { y: -0.02, z: 0.04 });
  const hand2 = box(0.025, 0.26, 0.02, 0x111827, { y: -0.02, z: 0.05 });
  hand2.rotation.z = -2.1;
  hand2.position.set(0.11, -0.07, 0.05);
  hand1.position.set(0, 0.08, 0.04);
  return group(p, face, cyl(0.33, 0.33, 0.04, 0x334155, { y: 0, z: -0.02 }, 24).rotateX(Math.PI / 2), hand1, hand2);
}

/** A sofa facing ry (back toward -z when ry = 0). */
export function sofa(x: number, z: number, color: number, ry = 0, w = 2.2) {
  return group({ x, z, ry }, box(w, 0.42, 0.9, color, { round: 0.1 }), box(w, 0.6, 0.25, color, { y: 0.3, z: -0.35, round: 0.1 }), box(0.22, 0.6, 0.9, color, { x: -w / 2 + 0.11, round: 0.08 }), box(0.22, 0.6, 0.9, color, { x: w / 2 - 0.11, round: 0.08 }));
}

/** A potted ficus-like plant, a bit bigger than kit's pottedPlant. */
export function bigPlant(x: number, z: number) {
  const g=group({x,z},cyl(.28,.22,.55,0xddd7ca,{},36),
    cyl(.258,.258,.008,0x342114,{y:.55},36),cyl(.012,.032,1.16,0x694a32,{y:.55},12));
  // Curved blades with a raised centre vein. One mesh for the whole crown.
  const vertices:number[]=[], colors:number[]=[], faces:number[]=[];
  for(let i=0;i<46;i++) {
    const t=i/45, a=i*2.4+x+z, length=.41+.095*Math.sin(9*i)-.16*t*t;
    const color=new THREE.Color(i%3===0 ? 0x607b34 : 0x355d29);
    for(let j=0;j<=10;j++) {
      const u=j/10, radius=.013+length*u;
      const w=.005+.079*Math.sin(Math.PI*u)**.78;
      for(let k=-1;k<=1;k++) {
        const y=.85+.85*t+(.16+.31*t)*u-.32*u*u-.33*Math.abs(k)*w;
        vertices.push(radius*Math.sin(a)+k*w*Math.cos(a),y,radius*Math.cos(a)-k*w*Math.sin(a));
        const l=(.63+.44*t+.18*u)*(k===0?1.28:1);
        colors.push(l*color.r,l*color.g,l*color.b);
        const n=vertices.length/3-1;
        if(j && k>-1) faces.push(n-4,n-1,n,n,n-3,n-4);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const leaves=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.53}));
  leaves.material.userData.japan=true;
  leaves.castShadow=leaves.receiveShadow=true;
  g.add(leaves);
  return g;
}

/** A small A-frame standing sign, text facing +z. */
export function standSign(x: number, z: number, lines: { text: string; size: number; color?: string }[], bg: string, ry = 0) {
  return group({ x, z, ry }, sign(0.8, 1.0, lines, bg, { y: 0.15 }), box(0.06, 0.2, 0.06, 0x374151, { x: -0.3 }), box(0.06, 0.2, 0.06, 0x374151, { x: 0.3 }));
}

/** Glass sliding doors in the front wall gap: two panes, open in the middle. */
export function glassDoors(b: Builder, x: number, z: number, w: number) {
  for (const s of [-1, 1]) b.add(box(w * 0.22, 2.2, 0.05, glass(0xbfdbfe, 0.3), { x: x + s * (w / 2 - w * 0.11), z, shadow: false }));
  b.add(box(w + 0.2, 0.18, 0.2, 0x94a3b8, { x, y: 2.2, z }));
}

/** A ceiling lamp light for an interior (warm, soft). */
export function roomLight(b: Builder, x: number, z: number, color = 0xfff1d6, power = 12, range = 16) {
  const l = new THREE.PointLight(color, power, range, 1.4);
  l.position.set(x, 3.2, z);
  b.add(l);
}

/** Things on a table: two cups and a plate. */
export function tableSet(x: number, y: number, z: number, cup = 0xf8fafc) {
  return group({ x, y, z }, cyl(0.07, 0.06, 0.12, cup, { x: -0.25 }, 10), cyl(0.07, 0.06, 0.12, cup, { x: 0.25 }, 10), cyl(0.18, 0.15, 0.03, 0xf8fafc, {}, 14));
}
