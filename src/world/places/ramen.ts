import * as THREE from 'three';
import { diningRoom } from './dining';
import { box } from '../kit';
import type { Builder, Spot } from '../place';

const threshold = 0.55;
const halfWidth = 0.89;
const height = 2.18;

// Both faces of each leaf move with the same physical opening. The fixed
// walls go into NavGrid. The moving barrier is checked during each step.
export function ramenShop(b: Builder) {
  const loader = new THREE.TextureLoader();
  const front = loader.load('./ramen-front.png');
  const room = loader.load('./ramen-room.png');
  const bar = loader.load('./ramen-bar.webp');
  const pair = loader.load('./bench-pair.webp');
  const solo = loader.load('./bench-solo.webp');
  for (const map of [front, room, bar, pair, solo]) {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
  }
  function panel(map: THREE.Texture, w: number, h: number, x: number, y: number, z: number,
    u: number, v: number, du: number, dv: number) {
    const geometry = new THREE.PlaneGeometry(w, h);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, u + du * uv.getX(i), v + dv * uv.getY(i));
    }
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      map, side: THREE.DoubleSide, toneMapped: false,
    }));
    mesh.position.set(x, y + h / 2, z);
    b.add(mesh);
    return mesh;
  }
  // The photograph's door rails run at pixels 374 and 880 of 1254.
  const seam = 374 / 1254;
  const top = 1 - 727 / 1254;
  const sideWidth = 2.22 - halfWidth;
  panel(front, 4.44, 3, 0, height, threshold, 0, top, 1, 1-top);
  panel(room, 3.9, .78, 0, height, threshold - .02, 0, .51, 1, .1);
  // The upper 670 pixels of the atlas frame the animated kitchen. The
  // opening is inset from the serving ledge to preserve parallax.
  panel(bar, 1.8, .94, -.048, 0, -4.02, .24, .348, .52, .2);
  panel(bar, 1.8, .35, -.048, 2.19, -4.02, .24, .88, .52, .12);
  const leaves = [-1, 1].map(side => {
    const x = side * (halfWidth + sideWidth / 2);
    b.solid(x, threshold, sideWidth, .16);
    panel(bar, 1.13, 2.54, side*1.455-.048, 0, -4.02, side < 0 ? 0 : .764, .348, .236, .652);
    panel(front, sideWidth, height, x, 0, threshold, side < 0 ? 0 : 1-seam, 0, seam, top);
    const leaf = panel(front, halfWidth + .006, height + .015, side * halfWidth / 2, 0, threshold + .024,
      side < 0 ? seam : .5, 0, .5 - seam, top);
    // Continuous wall, upholstery and seats. Match the bench edge to
    // the table height and keep all diners fixed in world coordinates.
    const geo = new THREE.PlaneGeometry(4.68, 2.54, 1, 64);
    const {position, uv} = geo.attributes;
    const smooth = THREE.MathUtils.smoothstep;
    for (let i=0; i<position.count; i++) {
      const v = uv.getY(i);
      const seat = side < 0 ? .22 : .25;
      const y = v < seat ? .47*v/seat : .47 + (v-seat)*2.07/(1-seat);
      const depth = .40*(1-smooth(v,seat-.012,seat+.038));
      position.setXYZ(i, position.getX(i), y, depth);
    }
    const wall = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map: side < 0 ? pair : solo, toneMapped:false, side:THREE.DoubleSide,
    }));
    wall.position.set(side*1.94, 0, -1.77);
    wall.rotation.y = -side * Math.PI / 2;
    b.add(wall);
    return leaf;
  });
  const floor = panel(room, 3.91, 4.7, 0, .012, -1.77, .003, .004, .994, .49);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = .012;
  floor.material.color.setScalar(.6);
  const ceiling = floor.clone();
  ceiling.position.y = 2.53;
  ceiling.material = floor.material.clone();
  ceiling.material.color.setScalar(.12);
  b.add(ceiling, box(1.86, .029, .19, 0x553422, { z: threshold }),
    box(4.4, .09, .52, 0x2e211b, { y: 2.97, z: threshold + .21 }));

  diningRoom(b, bar);

  let fraction = 0;
  let from = 0;
  let closing = false;
  const sideOf = (z: number) => z < threshold ? -1 : 1;
  const distance = (p: Spot) => Math.hypot(Math.max(0, Math.abs(p.x)-halfWidth), p.z-threshold);
  return {
    z: threshold,
    sideOf,
    get open() { return fraction === 1 && !closing; },
    get moving() { return closing || (from !== 0 && fraction < 1); },
    hit(ray: THREE.Ray) {
      const hit = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1), -threshold), new THREE.Vector3());
      return !!hit && Math.abs(hit.x) <= halfWidth && hit.y >= 0 && hit.y <= height;
    },
    prompt(p: Spot, yaw: number) {
      const side = sideOf(p.z);
      if (distance(p) > 1.95 || side * Math.cos(yaw) < .25) return '';
      if (this.moving) return closing ? '문이 닫히는 중' : '문이 열리는 중';
      if (!this.open) return '미닫이문 열기 · E';
      return side > 0 ? '카운터로 들어가기 · E' : '골목으로 나오기 · E';
    },
    openFrom(p: Spot) {
      if (from || distance(p) > 1.95) return false;
      from = sideOf(p.z);
      return true;
    },
    step(dt: number, p: Spot, beforeZ: number, radius: number) {
      let startedClosing = false;
      if (this.open && (from * (p.z - threshold) < -.75 || distance(p) > 2.65)) {
        closing = true;
        startedClosing = true;
      }
      fraction = THREE.MathUtils.clamp(fraction + (closing ? -dt : from ? dt : 0), 0, 1);
      if (closing && fraction === 0) {
        closing = false;
        from = 0;
      }
      const shift = THREE.MathUtils.smoothstep(fraction, 0, 1) * (halfWidth + .02);
      leaves[0].position.x = -halfWidth/2 - shift;
      leaves[1].position.x = halfWidth/2 + shift;
      const side = sideOf(beforeZ);
      if (!this.open && side * (p.z - threshold) < radius + .08) {
        p.z = threshold + side * (radius + .08);
      }
      return startedClosing;
    },
  };
}
