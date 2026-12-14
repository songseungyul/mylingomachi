import * as THREE from 'three';
import type { Spot } from './place';

export function slidingDoor(leaves: THREE.Object3D[], x: number, threshold: number, halfWidth: number,
  height: number, enterLabel: string, leaveLabel: string) {
  let fraction = 0;
  let from = 0;
  let closing = false;
  const sideOf = (z: number) => z < threshold ? -1 : 1;
  const distance = (p: Spot) => Math.hypot(Math.max(0, Math.abs(p.x-x)-halfWidth), p.z-threshold);
  return {
    x, z: threshold,
    sideOf,
    get open() { return fraction === 1 && !closing; },
    get moving() { return closing || (from !== 0 && fraction < 1); },
    hit(ray: THREE.Ray) {
      const hit = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1), -threshold), new THREE.Vector3());
      return !!hit && Math.abs(hit.x-x) <= halfWidth && hit.y >= 0 && hit.y <= height;
    },
    prompt(p: Spot, yaw: number) {
      const side = sideOf(p.z);
      if (distance(p) > 1.95 || side * Math.cos(yaw) < .25) return '';
      if (this.moving) return closing ? '문이 닫히는 중' : '문이 열리는 중';
      if (!this.open) return '미닫이문 열기 · E';
      return side > 0 ? enterLabel : leaveLabel;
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
      leaves[0].position.x = x - halfWidth/2 - shift;
      leaves[1].position.x = x + halfWidth/2 + shift;
      const side = sideOf(beforeZ);
      if (!this.open && side * (p.z - threshold) < radius + .08) {
        p.z = threshold + side * (radius + .08);
      }
      return startedClosing;
    },
  };
}
