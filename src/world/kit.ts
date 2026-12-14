// Low-poly building blocks drawn in code (no image or model files): people,
// cars, trees, signs with real Japanese text, Japanese houses and street
// furniture. Every place in src/world/places is assembled from these.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ───────── materials ─────────

const materials = new Map<string, THREE.Material>();

export interface MatOptions {
  emissive?: number;
  emissiveIntensity?: number;
  rough?: number;
  metal?: number;
  opacity?: number;
  flat?: boolean;
}

/** A shared standard material for [color]; same arguments give the same material. */
export function mat(color: number, o: MatOptions = {}): THREE.MeshStandardMaterial {
  const key = JSON.stringify([color, o]);
  let m = materials.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: o.rough ?? 0.85,
      metalness: o.metal ?? 0,
      emissive: o.emissive ?? 0x000000,
      emissiveIntensity: o.emissiveIntensity ?? 1,
      flatShading: o.flat ?? false,
      transparent: o.opacity !== undefined,
      opacity: o.opacity ?? 1,
      depthWrite: o.opacity === undefined || o.opacity > 0.6,
    });
    materials.set(key, m);
  }
  return m;
}

/** Glass: a little see-through, catches the sky colour. */
export const glass = (tint = 0x9cc9e6, opacity = 0.45) => mat(tint, { rough: 0.15, metal: 0.1, opacity });

/** Something that glows (lit windows, lamps, screens). */
export const glow = (color: number, intensity = 1) => mat(color, { emissive: color, emissiveIntensity: intensity });

// ───────── basic shapes ─────────

export interface Placement {
  x?: number;
  y?: number;
  z?: number;
  ry?: number;
  /** Rounded corners (radius). */
  round?: number;
  shadow?: boolean;
}

function place<T extends THREE.Object3D>(obj: T, p: Placement, yOffset: number): T {
  obj.position.set(p.x ?? 0, (p.y ?? 0) + yOffset, p.z ?? 0);
  if (p.ry) obj.rotation.y = p.ry;
  if (obj instanceof THREE.Mesh && p.shadow !== false) {
    obj.castShadow = true;
    obj.receiveShadow = true;
  }
  return obj;
}

/** A box standing on y (its bottom at y), centred on x/z. */
export function box(w: number, h: number, d: number, material: THREE.Material | number, p: Placement = {}): THREE.Mesh {
  const r = p.round ? Math.min(p.round, w / 2, h / 2, d / 2) : 0;
  const geo = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  const m = typeof material === 'number' ? mat(material) : material;
  return place(new THREE.Mesh(geo, m), p, h / 2);
}

/** A cylinder standing on y. */
export function cyl(rTop: number, rBottom: number, h: number, material: THREE.Material | number, p: Placement = {}, seg = 16): THREE.Mesh {
  const m = typeof material === 'number' ? mat(material) : material;
  return place(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), m), p, h / 2);
}

export function ball(r: number, material: THREE.Material | number, p: Placement = {}, detail = 16): THREE.Mesh {
  const m = typeof material === 'number' ? mat(material) : material;
  return place(new THREE.Mesh(new THREE.SphereGeometry(r, detail, Math.round(detail * 0.75)), m), p, 0);
}

export function group(p: Placement = {}, ...children: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
  if (p.ry) g.rotation.y = p.ry;
  if (children.length) g.add(...children);
  return g;
}

// ───────── text: signs with real Japanese ─────────

const JA_FONT = '"Hiragino Sans","Yu Gothic UI","Yu Gothic","Meiryo","Noto Sans JP","Noto Sans CJK JP",sans-serif';

export interface SignLine {
  text: string;
  /** Font size as a share of the canvas height. */
  size: number;
  color?: string;
  weight?: number;
}

// Sign words: one place can be reused in another trip with its signs in
// another language. While [withSigns] builds a place, every sign text found
// in the map is drawn as its value instead.
let signWords: Record<string, string> | null = null;
const CJK = /[぀-ヿ一-鿿]/;

/** A sign's text in the language of the place being built. */
export function signText(text: string): string {
  if (!signWords) return text;
  const v = signWords[text];
  if (v !== undefined) return v;
  if (CJK.test(text)) console.warn('sign not translated:', text);
  return text;
}

/** Build a place with its signs swapped through [words]. */
export function withSigns<T>(words: Record<string, string>, build: () => T): T {
  const before = signWords;
  signWords = words;
  try {
    return build();
  } finally {
    signWords = before;
  }
}

/** A canvas texture with centred lines of text on a coloured board. */
export function signTexture(lines: SignLine[], bg: string, aspect: number, border?: string): THREE.CanvasTexture {
  const h = 256;
  const w = Math.round(h * aspect);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  if (border) {
    g.strokeStyle = border;
    g.lineWidth = h * 0.05;
    g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
  }
  const total = lines.reduce((s, l) => s + l.size, 0) + (lines.length - 1) * 0.06;
  let y = (1 - total) / 2;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const raw of lines) {
    const line = { ...raw, text: signText(raw.text) };
    const px = line.size * h;
    g.font = `${line.weight ?? 800} ${px}px ${JA_FONT}`;
    g.fillStyle = line.color ?? '#ffffff';
    // shrink long text so it fits the board
    const width = g.measureText(line.text).width;
    if (width > w * 0.92) g.font = `${line.weight ?? 800} ${(px * w * 0.92) / width}px ${JA_FONT}`;
    g.fillText(line.text, w / 2, (y + line.size / 2) * h);
    y += line.size + 0.06;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** A flat sign board facing +z, its bottom edge at y. Unlit, so it stays readable. */
export function sign(w: number, h: number, lines: SignLine[], bg: string, p: Placement = {}, border?: string): THREE.Group {
  const tex = signTexture(lines, bg, w / h, border);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  face.position.z = 0.051;
  const board = box(w + 0.08, h + 0.08, 0.1, 0x2b2f36, { y: -0.04, shadow: true });
  board.position.y = 0;
  const g = group(p, board, face);
  g.position.y = (p.y ?? 0) + h / 2;
  return g;
}

// ───────── people ─────────

export type HairStyle = 'short' | 'long' | 'bob' | 'bun' | 'spiky' | 'none';

export interface Look {
  skin?: number;
  hair?: number;
  hairStyle?: HairStyle;
  shirt: number;
  pants: number;
  shoes?: number;
  /** Officer/staff cap, or a casual cap. */
  hat?: { color: number; kind: 'officer' | 'cap' | 'bandana' };
  apron?: number;
  tie?: number;
  glasses?: boolean;
  /** 1 = adult. Children ~0.7. */
  scale?: number;
  backpack?: number;
}

const SKIN = 0xf3cfb3;

/** A chibi person with swinging arms and legs. Faces +z; turn with group.rotation.y. */
export class Person {
  readonly root = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly legs: THREE.Group[] = [];
  private readonly arms: THREE.Group[] = [];
  private phase = Math.random() * 10;
  private bob = 0;

  constructor(readonly look: Look) {
    const s = look.scale ?? 1;
    const skin = look.skin ?? SKIN;
    this.root.add(this.body);
    this.body.scale.setScalar(s);

    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(0.12 * side, 0.55, 0);
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.32, 4, 10), mat(look.pants));
      limb.position.y = -0.24;
      const shoe = box(0.17, 0.12, 0.26, look.shoes ?? 0x3f3f46, { y: -0.55, z: 0.04, round: 0.05 });
      leg.add(limb, shoe);
      this.legs.push(leg);
      this.body.add(leg);
    }

    const torso = box(0.52, 0.56, 0.34, look.shirt, { y: 0.52, round: 0.12 });
    this.body.add(torso);
    if (look.apron !== undefined) this.body.add(box(0.44, 0.5, 0.04, look.apron, { y: 0.5, z: 0.17, round: 0.02 }));
    if (look.tie !== undefined) this.body.add(box(0.07, 0.3, 0.03, look.tie, { y: 0.74, z: 0.175 }));
    if (look.backpack !== undefined) this.body.add(box(0.4, 0.42, 0.18, look.backpack, { y: 0.58, z: -0.24, round: 0.08 }));

    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(0.33 * side, 1.0, 0);
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.3, 4, 10), mat(look.shirt));
      limb.position.y = -0.2;
      const hand = ball(0.075, skin, { y: -0.42 });
      arm.add(limb, hand);
      arm.rotation.z = 0.12 * side;
      this.arms.push(arm);
      this.body.add(arm);
    }

    const head = new THREE.Group();
    head.position.y = 1.4;
    head.add(ball(0.32, skin, {}, 24));
    for (const side of [-1, 1]) {
      head.add(ball(0.04, 0x1f2937, { x: 0.11 * side, y: 0.02, z: 0.29 }, 10));
      const cheek = ball(0.05, 0xf9a8a8, { x: 0.19 * side, y: -0.07, z: 0.25 }, 10);
      cheek.scale.set(1, 0.6, 0.4);
      head.add(cheek);
    }
    if (look.glasses) {
      for (const side of [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 6, 16), mat(0x111827));
        ring.position.set(0.11 * side, 0.02, 0.3);
        head.add(ring);
      }
    }
    this.addHair(head, look);
    this.body.add(head);

    this.root.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = false;
      }
    });
  }

  private addHair(head: THREE.Group, look: Look) {
    const color = look.hair ?? 0x2b211c;
    const style = look.hairStyle ?? 'short';
    if (style !== 'none') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.335, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), mat(color));
      cap.rotation.x = -0.35; // further down the back than the front
      cap.position.set(0, 0.02, -0.02);
      head.add(cap);
      if (style === 'long') head.add(box(0.6, 0.5, 0.2, color, { y: -0.42, z: -0.18, round: 0.09 }));
      if (style === 'bob') head.add(box(0.7, 0.34, 0.5, color, { y: -0.24, z: -0.06, round: 0.15 }));
      if (style === 'bun') head.add(ball(0.13, color, { y: 0.34, z: -0.12 }));
      if (style === 'spiky')
        for (let i = 0; i < 5; i++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), mat(color));
          spike.position.set(-0.2 + i * 0.1, 0.3, -0.02);
          spike.rotation.z = (i - 2) * -0.25;
          head.add(spike);
        }
    }
    const hat = look.hat;
    if (hat) {
      if (hat.kind === 'bandana') {
        head.add(cyl(0.335, 0.335, 0.12, hat.color, { y: 0.12 }, 20));
      } else {
        const crown = cyl(hat.kind === 'officer' ? 0.36 : 0.33, 0.33, hat.kind === 'officer' ? 0.18 : 0.16, hat.color, { y: 0.16 }, 20);
        const visor = box(0.36, 0.03, 0.2, hat.kind === 'officer' ? 0x111827 : hat.color, { y: 0.17, z: 0.3, round: 0.01 });
        head.add(crown, visor);
        if (hat.kind === 'officer') head.add(ball(0.04, 0xfacc15, { y: 0.27, z: 0.34 }, 8));
      }
    }
  }

  /** Animate: [speed] in units/second (0 = standing). */
  update(dt: number, speed: number) {
    const moving = speed > 0.05;
    this.phase += dt * (moving ? 6 + speed * 1.2 : 1.6);
    const swing = moving ? Math.min(0.75, 0.25 + speed * 0.12) : 0;
    const a = Math.sin(this.phase) * swing;
    this.legs[0].rotation.x = a;
    this.legs[1].rotation.x = -a;
    this.arms[0].rotation.x = -a * 0.9;
    this.arms[1].rotation.x = a * 0.9;
    this.bob = moving ? Math.abs(Math.sin(this.phase)) * 0.05 : Math.sin(this.phase) * 0.012;
    this.body.position.y = this.bob;
  }

  /** Wave one arm (used while talking). */
  gesture(t: number) {
    this.arms[1].rotation.x = -0.6 - Math.sin(t * 5) * 0.25;
  }
}

/** Smoothly turn [obj] to face direction (dx, dz). */
export function faceToward(obj: THREE.Object3D, dx: number, dz: number, dt: number, rate = 10) {
  if (Math.abs(dx) + Math.abs(dz) < 1e-4) return;
  const target = Math.atan2(dx, dz);
  let diff = target - obj.rotation.y;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  obj.rotation.y += diff * Math.min(1, dt * rate);
}

// ───────── things ─────────

export function suitcase(color: number, p: Placement = {}): THREE.Group {
  return group(
    p,
    box(0.42, 0.56, 0.24, color, { y: 0.06, round: 0.06 }),
    box(0.04, 0.16, 0.04, 0x374151, { y: 0.62, x: -0.08 }),
    box(0.04, 0.16, 0.04, 0x374151, { y: 0.62, x: 0.08 }),
    box(0.2, 0.04, 0.05, 0x374151, { y: 0.76 }),
    cyl(0.04, 0.04, 0.04, 0x111827, { x: -0.14, y: 0.0, z: 0.08 }, 8),
    cyl(0.04, 0.04, 0.04, 0x111827, { x: 0.14, y: 0.0, z: 0.08 }, 8),
  );
}

/** A boxy Japanese compact car, nose toward +z. */
export function car(color: number, p: Placement = {}, kei = false): THREE.Group {
  const L = kei ? 3.1 : 3.8;
  const W = kei ? 1.5 : 1.7;
  const g = group(p);
  g.userData.vehicle = true;
  g.add(box(W, 0.62, L, color, { y: 0.3, round: 0.18 }));
  const cabinL = kei ? 2.1 : 2.0;
  const cabin = box(W - 0.14, kei ? 0.72 : 0.6, cabinL, color, { y: 0.86, z: kei ? -0.25 : -0.25, round: 0.16 });
  g.add(cabin);
  // window band
  g.add(box(W - 0.1, kei ? 0.46 : 0.4, cabinL - 0.3, glass(0x1e293b, 0.85), { y: 0.98, z: kei ? -0.25 : -0.25, round: 0.1, shadow: false }));
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const wheel = cyl(0.3, 0.3, 0.22, 0x1f2937, {}, 16);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set((W / 2 - 0.08) * sx, 0.3, (L / 2 - 0.7) * sz);
      g.add(wheel);
      g.add(box(0.3, 0.12, 0.05, sz > 0 ? glow(0xfff7d6, 0.6) : glow(0xef4444, 0.5), { x: (W / 2 - 0.3) * sx, y: 0.5, z: (L / 2) * sz, shadow: false }));
    }
  g.add(box(W * 0.5, 0.12, 0.04, 0xe5e7eb, { y: 0.28, z: L / 2 + 0.01, shadow: false })); // number plate
  return g;
}

/** The rental company's shuttle bus, nose toward +x. */
export function bus(p: Placement = {}): THREE.Group {
  const g = group(p);
  g.userData.vehicle = true;
  g.add(box(6.4, 2.2, 2.2, 0xf8fafc, { y: 0.35, round: 0.3 }));
  g.add(box(6.0, 0.7, 2.24, glass(0x1e293b, 0.85), { y: 1.35, round: 0.1, shadow: false }));
  g.add(box(6.42, 0.3, 2.22, 0xf97316, { y: 0.75 }));
  for (const x of [-2, 2])
    for (const z of [-1, 1]) {
      const wheel = cyl(0.4, 0.4, 0.3, 0x1f2937, {}, 16);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.4, z * 1.0);
      g.add(wheel);
    }
  const s = sign(2.6, 0.5, [{ text: '送迎バス  SHUTTLE', size: 0.6, color: '#ffffff' }], '#f97316');
  s.position.set(0, 0.85, 1.13);
  g.add(s);
  return g;
}

const LEAF = [0x5fa64a, 0x4d9a3f, 0x6db554, 0x3f8a3a];

export function tree(p: Placement = {}, size = 1, leaf = LEAF[Math.floor(Math.random() * LEAF.length)]): THREE.Group {
  const g = group(p, cyl(0.12 * size, 0.18 * size, 1.2 * size, 0x8b5e3c, {}, 8));
  const blobs: [number, number, number, number][] = [
    [0, 1.7, 0, 0.85],
    [0.45, 1.45, 0.15, 0.6],
    [-0.4, 1.5, -0.1, 0.62],
    [0.05, 2.25, 0.05, 0.55],
  ];
  for (const [x, y, z, r] of blobs) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * size, 1), mat(leaf, { flat: true }));
    m.position.set(x * size, y * size, z * size);
    m.castShadow = true;
    g.add(m);
  }
  g.userData.treeSlot = 0;
  g.userData.treeHeight = 3.25 * size;
  return g;
}

export function shrub(p: Placement = {}, size = 1): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 * size, 1), mat(0x4f9a43, { flat: true }));
  m.position.set(p.x ?? 0, (p.y ?? 0) + 0.35 * size, p.z ?? 0);
  m.scale.y = 0.75;
  m.castShadow = true;
  return m;
}

export function pottedPlant(p: Placement = {}): THREE.Group {
  return group(p, cyl(0.3, 0.24, 0.5, 0xd6d3d1, {}, 12), shrub({ y: 0.35 }, 0.9));
}

export function bench(p: Placement = {}, color = 0x60a5fa, length = 2): THREE.Group {
  return group(
    p,
    box(length, 0.1, 0.5, color, { y: 0.42, round: 0.04 }),
    box(length, 0.45, 0.08, color, { y: 0.5, z: -0.22, round: 0.03 }),
    box(0.08, 0.42, 0.4, 0x6b7280, { x: -length / 2 + 0.2 }),
    box(0.08, 0.42, 0.4, 0x6b7280, { x: length / 2 - 0.2 }),
  );
}

let vendingTex: THREE.CanvasTexture | null = null;

/** A drink vending machine (自販機), glowing front toward +z. */
export function vendingMachine(p: Placement = {}, body = 0xdc2626): THREE.Group {
  if (!vendingTex) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const g = c.getContext('2d')!;
    g.fillStyle = '#f8fafc';
    g.fillRect(0, 0, 128, 256);
    const cans = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#f97316', '#0ea5e9', '#84cc16'];
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 5; col++) {
        g.fillStyle = cans[(row * 5 + col * 3) % cans.length];
        g.fillRect(8 + col * 23, 14 + row * 52, 16, 34);
        g.fillStyle = '#111827';
        g.fillRect(8 + col * 23, 52 + row * 52, 16, 6);
      }
    g.fillStyle = '#1f2937';
    g.fillRect(14, 186, 100, 40);
    vendingTex = new THREE.CanvasTexture(c);
    vendingTex.colorSpace = THREE.SRGBColorSpace;
  }
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.55), new THREE.MeshBasicMaterial({ map: vendingTex, toneMapped: false }));
  front.position.set(0, 1.0, 0.36);
  return group(p, box(1.0, 1.85, 0.7, body, { round: 0.04 }), front);
}

export function lampPost(p: Placement = {}, on = false): THREE.Group {
  return group(
    p,
    cyl(0.06, 0.08, 3.2, 0x374151, {}, 8),
    box(0.5, 0.08, 0.2, 0x374151, { y: 3.2, x: 0.18 }),
    box(0.34, 0.08, 0.16, on ? glow(0xfff1c1, 2) : mat(0xf1f5f9), { y: 3.13, x: 0.3, shadow: false }),
  );
}

/** A wooden utility pole (電柱) with a crossbar; wires are added by [wires]. */
export function utilityPole(p: Placement = {}): THREE.Group {
  return group(
    p,
    cyl(0.12, 0.16, 6, 0x9ca3af, {}, 10),
    box(1.4, 0.1, 0.1, 0x6b7280, { y: 5.4 }),
    cyl(0.12, 0.12, 0.35, 0x4b5563, { y: 4.6, x: 0.25 }, 10),
  );
}

/** Sagging wires between points (the tops of poles). */
export function wires(points: THREE.Vector3[], color = 0x1f2937): THREE.Group {
  const g = new THREE.Group();
  const material = new THREE.LineBasicMaterial({ color });
  for (const dx of [-0.6, 0, 0.6]) {
    for (let i = 0; i + 1 < points.length; i++) {
      const a = points[i].clone().add(new THREE.Vector3(dx, 0, 0));
      const b = points[i + 1].clone().add(new THREE.Vector3(dx, 0, 0));
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.5;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(16)), material));
    }
  }
  return g;
}

/** A red paper lantern (提灯), glowing when [lit]. */
export function lantern(p: Placement = {}, lit = true, color = 0xdc2626): THREE.Group {
  const body = ball(0.24, lit ? mat(color, { emissive: color, emissiveIntensity: 0.9 }) : color, { y: 0 }, 14);
  body.scale.y = 1.35;
  return group(p, body, cyl(0.15, 0.15, 0.06, 0x111827, { y: 0.3 }, 12), cyl(0.15, 0.15, 0.06, 0x111827, { y: -0.36 }, 12));
}

/** Short shop curtains (暖簾) hanging at the top edge y, facing +z. */
export function noren(width: number, color: number, text: string, p: Placement = {}): THREE.Group {
  const tex = signTexture([{ text, size: 0.42, color: '#ffffff' }], '#' + color.toString(16).padStart(6, '0'), width / 0.7);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.7), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 1 }));
  cloth.position.y = -0.35;
  cloth.castShadow = true;
  return group(p, cloth);
}

/** A ground plane of [w] x [d] with an optional tile pattern. */
export function ground(w: number, d: number, color: string, p: Placement = {}, tile?: { size: number; line: string; jitter?: number }): THREE.Mesh {
  let material: THREE.Material;
  if (tile) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = color;
    g.fillRect(0, 0, 128, 128);
    if (tile.jitter) {
      for (let i = 0; i < 4; i++) {
        g.fillStyle = `rgba(0,0,0,${Math.random() * tile.jitter})`;
        g.fillRect((i % 2) * 64, Math.floor(i / 2) * 64, 64, 64);
      }
    }
    g.strokeStyle = tile.line;
    g.lineWidth = 3;
    g.strokeRect(0, 0, 128, 128);
    g.beginPath();
    g.moveTo(64, 0);
    g.lineTo(64, 128);
    g.moveTo(0, 64);
    g.lineTo(128, 64);
    g.lineWidth = 2;
    g.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(w / (tile.size * 2), d / (tile.size * 2));
    tex.anisotropy = 8;
    material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  } else {
    material = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 1 });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  m.rotation.x = -Math.PI / 2;
  m.position.set(p.x ?? 0, (p.y ?? 0) + 0.001, p.z ?? 0);
  m.receiveShadow = true;
  return m;
}

/** A gable roof (triangular prism) along x, on top of a w x d building at height y. */
export function gableRoof(w: number, d: number, rise: number, color: number, p: Placement = {}): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2, 0);
  shape.lineTo(d / 2, 0);
  shape.lineTo(0, rise);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
  geo.translate(0, 0, -w / 2);
  geo.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(geo, mat(color, { flat: true }));
  return place(m, p, 0);
}

/** A two-storey Japanese house facing +z: walls, tiled roof, windows, sliding door. */
export function house(w: number, d: number, wall: number, roof: number, p: Placement = {}, lit = false): THREE.Group {
  const g = group(p);
  const h = 4.4;
  g.add(box(w, h, d, wall, { round: 0.05 }));
  g.add(box(w + 0.3, 0.12, d + 0.3, 0x4b5563, { y: 2.2 })); // floor band
  g.add(gableRoof(w + 0.8, d + 0.9, 1.5, roof, { y: h }));
  const win = lit ? glow(0xffd98a, 0.9) : glass(0x93c5fd, 0.9);
  for (const [x, y] of [
    [-w / 4, 2.9],
    [w / 4, 2.9],
    [w / 4, 0.9],
  ]) {
    g.add(box(1.3, 0.9, 0.08, win, { x, y, z: d / 2 + 0.02, shadow: false }));
    g.add(box(1.4, 0.06, 0.14, 0x6b7280, { x, y: y - 0.05, z: d / 2 + 0.05 }));
  }
  // entrance: sliding door under a little canopy
  g.add(box(1.4, 2.0, 0.08, lit ? glow(0xf5d9a6, 0.5) : mat(0xe7dcc8), { x: -w / 4, z: d / 2 + 0.02 }));
  for (let i = 0; i < 4; i++) g.add(box(0.04, 2.0, 0.1, 0x7c4a2d, { x: -w / 4 - 0.6 + i * 0.4, z: d / 2 + 0.04 }));
  g.add(box(1.9, 0.08, 0.7, roof, { x: -w / 4, y: 2.3, z: d / 2 + 0.35 }));
  return g;
}

/** A gray concrete-block wall (ブロック塀) from (x1,z1) to (x2,z2). */
export function blockWall(x1: number, z1: number, x2: number, z2: number, h = 1.1): THREE.Mesh {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const m = box(len, h, 0.18, 0xb8b5ad, { x: (x1 + x2) / 2, z: (z1 + z2) / 2 });
  m.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
  return m;
}

/** Thin white paint on the ground (parking lines, road marks). */
export function paint(w: number, d: number, p: Placement = {}, color = 0xf8fafc): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color, { rough: 0.6 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(p.x ?? 0, 0.012, p.z ?? 0);
  if (p.ry) m.rotation.z = p.ry;
  m.receiveShadow = true;
  return m;
}

/** A low-poly airliner, nose toward +x. */
export function airplane(p: Placement = {}): THREE.Group {
  const g = group(p);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.3, 14, 6, 16), mat(0xf8fafc, { rough: 0.5 }));
  body.rotation.z = Math.PI / 2;
  body.position.y = 2.6;
  body.castShadow = true;
  g.add(body);
  g.add(box(4, 0.25, 15, 0xe2e8f0, { y: 2.0, x: 0.5 }));
  g.add(box(2.2, 3, 0.25, 0x2563eb, { y: 3.4, x: -7.6 }));
  g.add(box(2.2, 0.2, 5, 0xe2e8f0, { y: 3.0, x: -7.4 }));
  g.add(box(14, 0.5, 0.05, 0x2563eb, { y: 2.3, z: 1.31, shadow: false }));
  for (let i = 0; i < 10; i++) g.add(box(0.3, 0.3, 0.05, 0x1e293b, { x: -5 + i * 1.1, y: 2.9, z: 1.3, shadow: false }));
  for (const z of [-3, 3]) {
    const engine = cyl(0.55, 0.55, 1.8, 0x94a3b8, {}, 14);
    engine.rotation.z = Math.PI / 2;
    engine.position.set(1.4, 1.5, z);
    g.add(engine);
  }
  return g;
}

/** A distant hill for the background (no shadows). */
export function hill(r: number, color: number, p: Placement = {}): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(color, { flat: true }));
  m.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
  m.scale.y = 0.45;
  return m;
}

/** A tall SUV (like the black one we rented), nose toward +z. */
export function suv(color: number, p: Placement = {}): THREE.Group {
  const L = 4.6;
  const W = 1.86;
  const g = group(p);
  g.userData.vehicle = true;
  const paint = mat(color, { rough: 0.35, metal: 0.4 });
  g.add(box(W, 0.78, L, paint, { y: 0.34, round: 0.2 }));
  g.add(box(W - 0.12, 0.7, 3.0, paint, { y: 1.02, z: -0.35, round: 0.18 }));
  g.add(box(W - 0.06, 0.48, 2.7, glass(0x111827, 0.9), { y: 1.14, z: -0.3, round: 0.12, shadow: false }));
  for (const sx of [-1, 1]) g.add(box(0.06, 0.06, 2.4, 0x9ca3af, { x: (W / 2 - 0.22) * sx, y: 1.73, z: -0.4 })); // roof rails
  g.add(box(W + 0.04, 0.22, 0.2, 0x1f2937, { y: 0.22, z: L / 2 - 0.05 })); // bumper
  g.add(box(0.9, 0.22, 0.04, 0x0f172a, { y: 0.62, z: L / 2 + 0.01, shadow: false })); // grille
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const wheel = cyl(0.37, 0.37, 0.26, 0x18181b, {}, 18);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set((W / 2 - 0.06) * sx, 0.37, (L / 2 - 0.85) * sz);
      g.add(wheel);
      const hub = cyl(0.2, 0.2, 0.28, 0xa1a1aa, {}, 12);
      hub.rotation.z = Math.PI / 2;
      hub.position.copy(wheel.position);
      g.add(hub);
      g.add(box(0.38, 0.1, 0.05, sz > 0 ? glow(0xfff7d6, 0.7) : glow(0xef4444, 0.6), { x: (W / 2 - 0.3) * sx, y: 0.76, z: (L / 2) * sz, shadow: false }));
    }
  g.add(box(W * 0.4, 0.14, 0.04, 0xe5e7eb, { y: 0.4, z: -L / 2 - 0.01, shadow: false })); // number plate (blank)
  return g;
}

/**
 * A white modern two-storey house facing +z (like the Airbnb we stayed in):
 * flat roof, big windows, balcony with a glass rail, wooden deck at the door.
 */
export function modernHouse(w: number, d: number, p: Placement = {}, lit = false): THREE.Group {
  const g = group(p);
  const white = mat(0xf4f4f2, { rough: 0.7 });
  const frame = 0x2b2f36;
  const win = lit ? glow(0xffd28a, 0.85) : glass(0x93c5fd, 0.85);
  g.add(box(w, 2.6, d, white, { round: 0.03 }));
  g.add(box(w * 0.8, 2.5, d - 0.8, white, { x: -w * 0.1, y: 2.6, z: -0.4, round: 0.03 })); // upper floor, set back
  g.add(box(w * 0.8 + 0.3, 0.16, d - 0.5, 0x3f3f46, { x: -w * 0.1, y: 5.1, z: -0.4 })); // flat roof
  g.add(box(w + 0.2, 0.14, d + 0.2, 0xd4d4d8, { y: 2.6 })); // balcony floor
  // balcony glass rail on the front edge
  g.add(box(w + 0.1, 0.9, 0.05, glass(0xcfe4f2, 0.35), { y: 2.74, z: d / 2 + 0.05, shadow: false }));
  g.add(box(w + 0.16, 0.06, 0.08, frame, { y: 3.64, z: d / 2 + 0.05 }));
  // ground floor: sliding glass door and a big window; upper: two windows
  const front = d / 2 + 0.02;
  g.add(box(1.5, 2.1, 0.06, win, { x: -w / 4, z: front, shadow: false }));
  g.add(box(1.62, 2.2, 0.04, frame, { x: -w / 4, y: -0.02, z: front - 0.02 }));
  g.add(box(2.2, 1.4, 0.06, win, { x: w / 4, y: 0.7, z: front, shadow: false }));
  g.add(box(2.32, 1.52, 0.04, frame, { x: w / 4, y: 0.64, z: front - 0.02 }));
  const upFront = d / 2 - 0.8 + 0.02;
  for (const x of [-w * 0.32, w * 0.12]) {
    g.add(box(1.7, 1.5, 0.06, win, { x, y: 3.2, z: upFront, shadow: false }));
    g.add(box(1.82, 1.62, 0.04, frame, { x, y: 3.14, z: upFront - 0.02 }));
  }
  // wooden deck in front of the door
  g.add(box(w * 0.7, 0.08, 1.4, 0xa0703f, { x: -w * 0.1, z: d / 2 + 0.7, shadow: false }));
  for (let i = 0; i < 8; i++) g.add(box(0.03, 0.09, 1.4, 0x7c522b, { x: -w * 0.1 - w * 0.35 + 0.2 + i * ((w * 0.7 - 0.4) / 7), z: d / 2 + 0.7, shadow: false }));
  return g;
}

/** A Japanese cedar (杉): tall dark cone, as around Fukuoka's golf courses. */
export function cedar(p: Placement = {}, size = 1): THREE.Group {
  const g = group(p, cyl(0.14 * size, 0.2 * size, 1.4 * size, 0x6b4a2f, {}, 7));
  const tones = [0x2f5d3a, 0x2a5534, 0x356640];
  const tone = tones[Math.floor(Math.random() * tones.length)];
  for (let i = 0; i < 4; i++) {
    const r = (1.2 - i * 0.25) * size;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 1.9 * size, 8), mat(tone, { flat: true }));
    cone.position.y = (1.6 + i * 1.05) * size;
    cone.castShadow = true;
    g.add(cone);
  }
  g.userData.treeSlot = 1;
  g.userData.treeHeight = 5.7 * size;
  return g;
}

/** A palm tree (seaside), leaning a little. */
export function palm(p: Placement = {}, size = 1): THREE.Group {
  const g = group(p);
  const x=.53*size,y=4.08*size;
  const bark=new THREE.CylinderGeometry(.116*size,.18*size,y,16,96);
  const pos=bark.attributes.position;
  const tint=[];
  for(let i=0;i<pos.count;i++) {
    const t=pos.getY(i)/y+.5;
    const ridges=(Math.round(t*96)%3)/2;
    const radius=1+.053*ridges+.26*Math.exp(-23*t);
    pos.setXYZ(i,pos.getX(i)*radius+x*t*t,pos.getY(i)+y/2,pos.getZ(i)*radius);
    const v=.58+.36*ridges+.06*Math.cos(t*71);
    tint.push(v,v,v);
  }
  bark.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
  bark.computeVertexNormals();
  const trunk=new THREE.Mesh(bark,new THREE.MeshStandardMaterial({color:0x947456,vertexColors:true}));
  trunk.material.userData.japan=true;
  trunk.castShadow=trunk.receiveShadow=true;
  g.add(trunk);
  // Each frond has a curved spine with paired, tapering leaflets.
  const points:number[]=[], tints:number[]=[];
  for(let i=0;i<17;i++) {
    const a=i*2.4, rise=.35+1.85*i/16, span=1.98-.74*i/16;
    const point=(t:number,side:number)=>{
      const h=rise*t-1.49*t*t-.56*Math.abs(side);
      points.push(span*t*Math.sin(a)+side*Math.cos(a),h,span*t*Math.cos(a)-side*Math.sin(a));
      const light=.56+.32*i/16+.16*Math.sin(i*2+t*8);
      tints.push(.062*light,.175*light,.029*light);
    };
    for(let j=0;j<24;j++) {
      const t=j/24,u=(j+1)/24;
      const width=.023+.29*Math.sin(Math.PI*t)**.74;
      for(const s of [-1,1]) {
        point(t,-s*.015);point(u,-s*.015);point(u+.064,width*s);
        point(t,-s*.015);point(u+.064,width*s);point(t+.08,width*s*.96);
      }
    }
  }
  const crown=new THREE.BufferGeometry();
  crown.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  crown.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  crown.computeVertexNormals();
  const fronds=new THREE.Mesh(crown,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  fronds.material.userData.japan=true;
  fronds.position.set(x,y,0);
  fronds.scale.setScalar(size);
  fronds.castShadow=fronds.receiveShadow=true;
  g.add(fronds);
  g.add(ball(0.22 * size, 0x6b4a2f, { x, y: y - 0.1 }));
  return g;
}

/** A two-seat golf cart with bags on the back, nose toward +z. */
export function golfCart(p: Placement = {}, bags: number[] = [0x1e3a8a, 0xdb2777]): THREE.Group {
  const g = group(p);
  g.add(box(1.3, 0.5, 2.3, 0xf8fafc, { y: 0.25, round: 0.12 }));
  g.add(box(1.1, 0.5, 0.45, 0x1f2937, { y: 0.75, z: -0.1, round: 0.06 })); // seat back
  g.add(box(1.1, 0.14, 0.6, 0x374151, { y: 0.72, z: 0.25, round: 0.04 })); // seat
  for (const [x, z] of [
    [-0.55, 0.75],
    [0.55, 0.75],
    [-0.55, -0.55],
    [0.55, -0.55],
  ] as const)
    g.add(cyl(0.03, 0.03, 1.3, 0x9ca3af, { x, y: 0.7, z }, 6));
  g.add(box(1.35, 0.08, 1.6, 0x1e3a8a, { y: 2.0, z: 0.1, round: 0.03 })); // roof
  g.add(box(1.1, 0.5, 0.04, glass(0xdbeafe, 0.5), { y: 1.35, z: 0.78, shadow: false }));
  bags.forEach((c, i) => g.add(cyl(0.16, 0.16, 1.0, c, { x: -0.25 + i * 0.5, y: 0.5, z: -0.95 }, 10)));
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const wheel = cyl(0.22, 0.22, 0.16, 0x111827, {}, 12);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0.62 * sx, 0.22, 0.75 * sz);
      g.add(wheel);
    }
  return g;
}

/** A golf flag on a pin. */
export function flag(p: Placement = {}, color = 0xef4444): THREE.Group {
  const cloth = box(0.6, 0.4, 0.02, color, { x: 0.3, y: 1.7, shadow: false });
  return group(p, cyl(0.025, 0.025, 2.1, 0xf8fafc, {}, 6), cloth);
}

/** A flat oval on the ground (greens, bunkers, ponds) at a little height y. */
export function oval(rx: number, rz: number, color: number, p: Placement = {}, y = 0.015): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 32), mat(color, { rough: 0.95 }));
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.position.set(p.x ?? 0, y, p.z ?? 0);
  m.receiveShadow = true;
  return m;
}

/**
 * Someone on the phone: a smartphone standing on a little round table,
 * shaking while it rings. Takes a person's place for phone conversations, so
 * it has the same update/gesture calls as [Person].
 */
export class PhoneProp {
  readonly root = new THREE.Group();
  /** Rings (shakes, rings of light) until the conversation is done. */
  ringing = true;
  private readonly phone: THREE.Group;
  private readonly waves: THREE.Mesh[] = [];
  private t = Math.random() * 3;

  constructor() {
    this.root.add(cyl(0.38, 0.38, 0.06, 0xe5e7eb, { y: 0.9 }, 20), cyl(0.05, 0.05, 0.9, 0x6b7280, {}, 8), cyl(0.28, 0.32, 0.05, 0x6b7280, {}, 16));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.56), new THREE.MeshBasicMaterial({ map: phoneScreen(), toneMapped: false }));
    screen.position.z = 0.031;
    this.phone = group({ y: 1.32 }, box(0.36, 0.66, 0.06, 0x111827, { y: -0.33, round: 0.04 }), screen);
    this.phone.rotation.x = -0.15;
    this.root.add(this.phone);
    for (let i = 0; i < 2; i++) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.42 + i * 0.2, 0.025, 6, 28, Math.PI * 0.7), mat(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 0.8 }));
      w.position.set(0, 1.32, 0);
      w.rotation.z = Math.PI * 0.15;
      this.waves.push(w);
      this.root.add(w);
    }
  }

  update(dt: number, _speed: number) {
    this.t += dt;
    const burst = this.ringing && this.t % 1.6 < 0.8;
    this.phone.rotation.z = burst ? Math.sin(this.t * 45) * 0.07 : 0;
    this.phone.position.y = 1.32 + Math.sin(this.t * 2) * 0.02;
    this.waves.forEach((w, i) => {
      w.visible = this.ringing;
      w.scale.setScalar(1 + ((this.t * 0.8 + i * 0.5) % 1) * 0.25);
    });
  }

  gesture(t: number) {
    this.phone.position.y = 1.32 + Math.sin(t * 6) * 0.03;
  }
}

let phoneTex: THREE.CanvasTexture | null = null;

/** An incoming-call screen: green and red buttons under a caller icon. */
function phoneScreen(): THREE.CanvasTexture {
  if (phoneTex) return phoneTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 240;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 240);
  grad.addColorStop(0, '#1e3a8a');
  grad.addColorStop(1, '#0f172a');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 240);
  g.fillStyle = '#cbd5e1';
  g.beginPath();
  g.arc(64, 70, 26, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#1e3a8a';
  g.beginPath();
  g.arc(64, 62, 10, 0, Math.PI * 2);
  g.fill();
  g.fillRect(48, 76, 32, 14);
  g.fillStyle = '#e2e8f0';
  g.fillRect(34, 112, 60, 8);
  g.fillStyle = '#ef4444';
  g.beginPath();
  g.arc(36, 196, 16, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#22c55e';
  g.beginPath();
  g.arc(92, 196, 16, 0, Math.PI * 2);
  g.fill();
  phoneTex = new THREE.CanvasTexture(c);
  phoneTex.colorSpace = THREE.SRGBColorSpace;
  return phoneTex;
}
