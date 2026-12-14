// What a place (one stop of the trip) gives the world: its 3D objects, where
// you cannot walk, where people stand, the way out, and its light.
import * as THREE from 'three';

/** An axis-aligned rectangle on the ground (x/z), used for walls and bounds. */
export interface Rect {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}

export interface Spot {
  x: number;
  z: number;
  /** Which way they face, radians around y (0 = toward the camera, +z). */
  facing?: number;
}

export interface Env {
  /** Sky / far colour. */
  sky: number;
  fog: { color: number; near: number; far: number };
  hemi: { sky: number; ground: number; intensity: number };
  sun: { color: number; intensity: number; dir: [number, number, number] };
  exposure?: number;
}

/** Someone walking back and forth to make the place feel alive (no talking). */
export interface Walker {
  /** Cushion height in metres for a stationary visitor. */
  seat?: number;
  portrait?: number;
  look: import('./kit').Look;
  path: [number, number][];
  speed?: number;
  suitcase?: number;
  /** For someone standing still (one-point path): which way they face. */
  facing?: number;
}

export interface Place {
  castAtlas?: string;
  roomLight?: (material: THREE.Material) => void;
  root: THREE.Group;
  colliders: Rect[];
  bounds: Rect;
  start: Spot;
  /** Where people the learner can talk to stand, by NPC id. */
  spots: Record<string, Spot>;
  exit: Spot & { r: number };
  env: Env;
  walkers: Walker[];
  /** Aim the camera this far ahead (toward -z) of you, to keep a tall landmark in view. */
  cameraAhead?: number;
  firstPerson?: boolean;
  exitDoor?: THREE.Mesh;
  shopDoor?: ReturnType<typeof import('./places/ramen').ramenShop>;
  updateEntrance?: ReturnType<typeof import('./places/arrival').restaurant>;
  /** People already pictured on the scenery retain their interaction targets. */
  picturedNpcs?: string[];
  portrait?: ReturnType<typeof import('./chef').createChef>;
  /** Per-frame animation of the place itself (moving belts, flickering signs). */
  update?: (t: number, dt: number) => void;
}

/** Collects objects and solid areas while a place is being built. */
export class Builder {
  readonly root = new THREE.Group();
  readonly colliders: Rect[] = [];

  add(...objects: THREE.Object3D[]) {
    this.root.add(...objects);
    return this;
  }

  /** A solid area centred on (x, z), w wide (x) and d deep (z). */
  solid(x: number, z: number, w: number, d: number) {
    this.colliders.push({ x1: x - w / 2, z1: z - d / 2, x2: x + w / 2, z2: z + d / 2 });
    return this;
  }

  /** Add [object] and make its footprint solid. */
  block(object: THREE.Object3D, x: number, z: number, w: number, d: number) {
    this.add(object);
    return this.solid(x, z, w, d);
  }
}
