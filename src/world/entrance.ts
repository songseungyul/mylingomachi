import * as THREE from 'three';
import type { Chapter } from '../trip';
import { box, cyl, sign } from './kit';
import type { Place } from './place';
import { slidingDoor } from './slidingDoor';

// Larger halls have a separate onward exit. Put the approach on the open
// side of the hall, aligned with the first aisle, away from desks and queues.
const halls: Record<string, [number, number]> = {
  福岡空港: [0, -14.2], 空港: [0, -14.2],
  'Maple Bay Airport': [0, -10.5], Departures: [0, -11.5],
  'Hyatt Regency McCormick Place': [5, -2], 'McCormick Place': [4, -9],
  'Exhibition Hall': [4, .5], 'Education Sessions': [4, -3.6],
  'Willis Tower Skydeck': [5, 1.6],
};

export function addEntrance(place: Place, chapter: Chapter, roomDoor: number | undefined, inside: boolean) {
  const hall = chapter.local === "O'Hare International Airport"
    ? halls[place.spots.officer ? 'Maple Bay Airport' : 'Departures'] : halls[chapter.local];
  const tile = hall?.[0] ?? roomDoor;
  if (tile === undefined) return;
  const { x1, x2, z2 } = place.bounds;
  const x = hall?.[1] ?? place.exit.x;
  const z = z2 + .12;
  const warm = tile === 1 || tile === 2 || tile === 3;
  const half = 1.02, height = 2.38, depth = 5.6, width = 2.45;
  const trim = warm ? 0x452519 : 0x34383d;
  const loader = new THREE.TextureLoader();
  function surface(file: string) {
    const map = loader.load(file);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
    mat.userData.japan = true;
    return mat;
  }
  const wall = surface(warm ? './japan/joinery.webp' : './japan/interiors.webp');
  const door = surface('./japan/door0.webp');
  function panel(material: THREE.MeshBasicMaterial, index: number, w: number, h: number,
    cx: number, cy: number, cz: number, yaw = 0, part = 0, span = 1) {
    const geo = new THREE.PlaneGeometry(w, h);
    const cols = material === door ? 3 : 2, rows = 6 / cols;
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (index % cols + .01 + .98 * (part + span * uv.getX(i))) / cols,
        1 - (Math.floor(index / cols) + .01 + .98 * (1 - uv.getY(i))) / rows);
    }
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(cx, cy, cz);
    mesh.rotation.y = yaw;
    place.root.add(mesh);
    return mesh;
  }

  // A walkable bay beyond the old cutaway wall, with a single opening.
  // The static bounds are also used by the route finder when the door opens.
  // Cutaway halls originally put decorative furniture beyond the walking
  // boundary. Clear only the furniture occupying the new entrance bay.
  if (hall) {
    for (const object of place.root.children) {
      if (object.position.z > z && object.position.z < z + depth &&
          Math.abs(object.position.x - x) < width + 1.6 && object.position.y < 3.5 &&
          !(object instanceof THREE.Mesh && object.geometry.type === 'PlaneGeometry')) object.visible = false;
    }
  }
  const end = z + depth;
  place.bounds.z2 = end;
  for (const side of [-1, 1]) {
    const edge = side < 0 ? x1 : x2;
    const extent = Math.abs(edge - x) - half;
    const count = Math.ceil(extent / 4.8);
    const w = extent / count;
    for (let i = 0; i < count; i++) {
      panel(wall, warm ? 1 : 3, w + .01, hall ? 6 : 3.7,
        x + side * (half + (i + .5) * w), hall ? 3 : 1.85, z, Math.PI);
    }
    const limit = x + side * half;
    place.colliders.push({ x1: Math.min(edge, limit), x2: Math.max(edge, limit), z1: z - .09, z2: z + .52 });
    const rail = x + side * width;
    if (side * (edge - rail) > 0) {
      place.colliders.push({ x1: Math.min(edge, rail), x2: Math.max(edge, rail), z1: z + .5, z2: end });
    }
    panel(wall, warm ? (side < 0 ? 5 : 1) : tile === 0 ? 0 : 3, depth, 3.5,
      rail, 1.75, z + depth / 2, -side * Math.PI / 2);
    panel(wall, warm ? 1 : 3, width - half, 3.5, x + side * (width + half) / 2, 1.75, z + .53);
    place.root.add(box(.12, 3.5, .62, trim, { x: limit, z: z + .25 }));
  }
  const leaves = [-1, 1].map(side => panel(door, tile, half + .008, height,
    x + side * half / 2, height / 2, z + .05, 0, side < 0 ? 0 : .5, .5));
  place.shopDoor = slidingDoor(leaves, x, z + .05, half, height, '안으로 들어가기 · E', '밖으로 나가기 · E');
  const label = chapter.short?.local ?? chapter.local;
  const floor = surface(warm ? './paving.png' : './japan/material0.webp');
  const landing = new THREE.Mesh(new THREE.PlaneGeometry(width * 2, depth + .18), floor);
  if (!warm) {
    floor.map!.repeat.set(.32, .48);
    floor.map!.offset.set(.005, .51);
  }
  landing.rotation.x = -Math.PI / 2;
  landing.position.set(x, .035, z + depth / 2);
  panel(wall, warm ? 5 : 1, width * 2, 3.5, x, 1.75, end, Math.PI);
  place.root.add(landing,
    box(width * 2, .12, depth, trim, { x, y: 3.46, z: z + depth / 2 }),
    box(half * 2, (hall ? 6 : 3.7) - height, .6, trim, { x, y: height, z: z + .25 }),
    box(width * 2, .11, .7, trim, { x, y: height, z: z + .3 }),
  );
  if (warm) {
    // Continue the wooden transom across the lintel. The sign on the curtain
    // travels with its door, so leave those two entrances free of extra text.
    panel(wall, 1, half * 2, 1.04, x, 2.98, z + .555);
    const paper = document.createElement('canvas');
    paper.width = 64;
    paper.height = 256;
    const ink = paper.getContext('2d')!;
    const glow = ink.createLinearGradient(0, 0, 0, 256);
    for (const [offset, color] of [[0,'#7a331b'], [.19,'#f1934c'], [.5,'#fff3c6'], [.8,'#ffb665'], [1,'#803417']] as const) {
      glow.addColorStop(offset, color);
    }
    ink.fillStyle = glow;
    ink.fillRect(0, 0, 64, 256);
    ink.fillStyle = '#633419a0';
    for (let y = 0; y < 256; y += 10) ink.fillRect(0, y, 64, 2);
    const map = new THREE.CanvasTexture(paper);
    map.colorSpace = THREE.SRGBColorSpace;
    const shade = new THREE.MeshBasicMaterial({ map });
    shade.userData.japan = true;
    const profile = Array.from({ length: 27 }, (_, i) => {
      const t = i / 13 - 1;
      return new THREE.Vector2(.196 * Math.sqrt(1 - .66 * t ** 4), .278 * t);
    });
    const shell = new THREE.LatheGeometry(profile, 32);
    for (const side of [-1, 1]) {
      const post = x + side * 1.53;
      const lamp = new THREE.Mesh(shell, shade);
      lamp.position.set(post, 2.78, z + .92);
      for (const y of [-.31, .27]) lamp.add(cyl(.123, .123, .04, 0x2a1915, { y }, 24));
      place.root.add(lamp, box(.012, .43, .012, trim, { x: post, y: 3.04, z: z + .92 }));
    }
  }
  for (const [index, side] of [-1, 1].entries()) {
    const grip = -side * (half / 2 - .105);
    leaves[index].add(box(.041, .38, .076, trim, { x: grip, y: -.32 }),
      box(.016, .29, .085, warm ? 0xba8b55 : 0xc7d1dd, { x: grip, y: -.275 }));
  }
  if (!['お寿司屋さん', '居酒屋'].includes(chapter.local)) {
    place.root.add(sign(2.5, .48, [{ text: label, size: .54, color: warm ? '#ffedc5' : '#ffffff' }],
      warm ? '#422215' : '#192c40', { x, y: 2.56, z: z + .59 }));
  }
  if (!inside) place.start = { x, z: z + 4.4, facing: 0 };
  if (!hall) place.exit = { x, z: z + 2.1, r: 1.05 };
}
