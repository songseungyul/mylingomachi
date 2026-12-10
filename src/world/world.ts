// The 3D world: renders the current place, moves you (keys or tap) with your
// family following, keeps people and passers-by alive, and tells the app when
// someone is in reach, when you tap them, and when you reach the way out.
import * as THREE from 'three';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { Person, PhoneProp, faceToward, suitcase, type Look } from './kit';
import { NavGrid } from './nav';
import type { Place, Walker } from './place';

export interface WorldHooks {
  /** The nearest person in talking range changed (null: nobody). */
  onNear(id: string | null): void;
  /** You asked to talk to [id] (button, key, or walked up after tapping them). */
  onTalk(id: string): void;
  /** You stepped into / out of the exit area. */
  onExitZone(inside: boolean): void;
  /** You asked to leave (tapped the exit or pressed the exit button there). */
  onExit(): void;
}

export interface NpcSpec {
  id: string;
  name: string;
  look: Look;
  /** On the phone: a ringing phone stands in their spot instead of a person. */
  phone?: boolean;
}

/** A person, or the phone standing in for someone on the phone. */
type Actor = Person | PhoneProp;

interface Npc {
  spec: NpcSpec;
  person: Actor;
  x: number;
  z: number;
  facing: number;
  tag: HTMLElement;
  hit: THREE.Mesh;
}

interface Mover {
  person: Person;
  x: number;
  z: number;
}

interface WalkerState extends Mover {
  def: Walker;
  next: number;
  wait: number;
}

const PLAYER_R = 0.34;
const NPC_R = 0.42;
const SPEED = 4.2;
export const TALK_RANGE = 2.4;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export class World {
  readonly renderer: THREE.WebGLRenderer;
  private readonly labels = new CSS2DRenderer();
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(40, 1, 0.5, 260);
  private readonly hemi = new THREE.HemisphereLight();
  private readonly sun = new THREE.DirectionalLight();
  private readonly mobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;

  private place: Place | null = null;
  private readonly player: Mover;
  private followers: Mover[] = [];
  private readonly npcs = new Map<string, Npc>();
  private walkers: WalkerState[] = [];

  private readonly keys = new Set<string>();
  private target: { path: [number, number][]; npc?: string; exit?: boolean } | null = null;
  private nav: NavGrid | null = null;
  private vel = new THREE.Vector2();
  private stuck = 0;
  private paused = false;
  private talkingWith: string | null = null;
  private near: string | null = null;
  private insideExit = false;
  private exitOpen = false;

  private readonly exitMarker: THREE.Mesh;
  private readonly exitTag: CSS2DObject;
  private readonly tapMarker: THREE.Mesh;
  private tapFade = 0;
  private readonly camLook = new THREE.Vector3();
  private time = 0;
  private last = performance.now();

  constructor(container: HTMLElement, private readonly hooks: WorldHooks) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.mobile ? 1.75 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    container.append(this.renderer.domElement);
    this.labels.domElement.className = 'labels';
    container.append(this.labels.domElement);

    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true;
    const size = this.mobile ? 1024 : 2048;
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.03;

    this.player = { person: new Person({ shirt: 0x4f46e5, pants: 0x334155 }), x: 0, z: 0 };

    this.exitMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1, 40),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.exitMarker.rotation.x = -Math.PI / 2;
    const tagEl = document.createElement('div');
    tagEl.className = 'exit-tag';
    this.exitTag = new CSS2DObject(tagEl);
    this.exitTag.center.set(0.5, 1);

    this.tapMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.32, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }),
    );
    this.tapMarker.rotation.x = -Math.PI / 2;

    this.listen();
    this.resize();
    addEventListener('resize', () => this.resize());
    requestAnimationFrame(this.frame);
  }

  // ───────── loading a place ─────────

  load(place: Place, npcs: NpcSpec[], family: Look[], me: Look) {
    if (this.place) {
      this.scene.remove(this.place.root);
      this.place.root.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          // one material, or one per face group; free their canvas textures
          for (const m of ([] as THREE.Material[]).concat(o.material)) (m as THREE.MeshBasicMaterial).map?.dispose();
        }
      });
    }
    this.labels.domElement.replaceChildren();
    this.scene.clear();
    this.scene.add(this.hemi, this.sun, this.sun.target);

    this.place = place;
    this.scene.add(place.root);
    const env = place.env;
    this.scene.background = new THREE.Color(env.sky);
    this.scene.fog = new THREE.Fog(env.fog.color, env.fog.near, env.fog.far);
    this.hemi.color.set(env.hemi.sky);
    this.hemi.groundColor.set(env.hemi.ground);
    this.hemi.intensity = env.hemi.intensity;
    this.sun.color.set(env.sun.color);
    this.sun.intensity = env.sun.intensity;
    this.renderer.toneMappingExposure = env.exposure ?? 1;
    const b = place.bounds;
    const cx = (b.x1 + b.x2) / 2;
    const cz = (b.z1 + b.z2) / 2;
    const half = Math.max(b.x2 - b.x1, b.z2 - b.z1) / 2 + 8;
    const dir = new THREE.Vector3(...env.sun.dir).normalize();
    this.sun.position.set(cx + dir.x * 50, dir.y * 50, cz + dir.z * 50);
    this.sun.target.position.set(cx, 0, cz);
    const cam = this.sun.shadow.camera;
    cam.left = -half;
    cam.right = half;
    cam.top = half;
    cam.bottom = -half;
    cam.near = 1;
    cam.far = 120;
    cam.updateProjectionMatrix();

    // you and your family
    this.player.person = new Person(me);
    this.player.x = place.start.x;
    this.player.z = place.start.z;
    this.player.person.root.rotation.y = place.start.facing ?? 0;
    this.scene.add(this.player.person.root);
    const back = new THREE.Vector2(-Math.sin(place.start.facing ?? 0), -Math.cos(place.start.facing ?? 0));
    this.followers = family.map((look, i) => {
      const f = { person: new Person(look), x: place.start.x + back.x * (i + 1) * 0.9, z: place.start.z + back.y * (i + 1) * 0.9 };
      this.resolve(f, PLAYER_R * 0.9);
      f.person.root.rotation.y = place.start.facing ?? 0;
      this.scene.add(f.person.root);
      return f;
    });

    // people to talk to
    this.npcs.clear();
    for (const spec of npcs) {
      const spot = place.spots[spec.id];
      if (!spot) throw new Error(`no spot for ${spec.id}`);
      const person = spec.phone ? new PhoneProp() : new Person(spec.look);
      person.root.position.set(spot.x, 0, spot.z);
      person.root.rotation.y = spot.facing ?? 0;
      const tag = document.createElement('div');
      tag.className = 'npc-tag';
      tag.dataset.npc = spec.id;
      const label = new CSS2DObject(tag);
      label.position.y = spec.phone ? 2.0 : 2.25 * (spec.look.scale ?? 1);
      label.center.set(0.5, 1);
      person.root.add(label);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.4, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 1.2;
      hit.userData.npc = spec.id;
      person.root.add(hit);
      this.scene.add(person.root);
      this.npcs.set(spec.id, { spec, person, x: spot.x, z: spot.z, facing: spot.facing ?? 0, tag, hit });
    }

    this.nav = new NavGrid(
      place.bounds,
      place.colliders,
      [...this.npcs.values()].map((n) => ({ x: n.x, z: n.z, r: NPC_R })),
      PLAYER_R,
    );

    // passers-by
    this.walkers = place.walkers.map((def) => {
      const person = new Person(def.look);
      const [x, z] = def.path[0];
      if (def.suitcase !== undefined) {
        const bag = suitcase(def.suitcase, { x: 0.48, z: -0.25 });
        bag.rotation.x = -0.35;
        person.root.add(bag);
      }
      if (def.facing !== undefined) person.root.rotation.y = def.facing;
      this.scene.add(person.root);
      return { person, x, z, def, next: 1 % def.path.length, wait: Math.random() * 2 };
    });

    // the way out
    this.exitMarker.position.set(place.exit.x, 0.03, place.exit.z);
    this.exitMarker.scale.setScalar(place.exit.r);
    this.exitTag.position.set(place.exit.x, 2.2, place.exit.z);
    this.scene.add(this.exitMarker, this.exitTag, this.tapMarker);

    this.target = null;
    this.vel.set(0, 0);
    this.near = null;
    this.insideExit = false;
    this.talkingWith = null;
    this.hooks.onNear(null);
    this.hooks.onExitZone(false);
    this.placeCamera(true);
  }

  // ───────── what the app tells the world ─────────

  /** Updates the label over a person: name, and a state badge. */
  setNpcTag(id: string, name: string, state: 'todo' | 'next' | 'done', badge = '') {
    const npc = this.npcs.get(id);
    if (!npc) return;
    npc.tag.className = `npc-tag ${state}`;
    if (npc.person instanceof PhoneProp) npc.person.ringing = state !== 'done';
    const icon = state === 'done' ? '✓' : '💬';
    npc.tag.innerHTML = '';
    const i = document.createElement('span');
    i.className = 'tag-icon';
    i.textContent = icon;
    const n = document.createElement('span');
    n.textContent = name + (badge ? ` ${badge}` : '');
    npc.tag.append(i, n);
  }

  setExit(open: boolean, label: string) {
    this.exitOpen = open;
    const el = this.exitTag.element;
    el.className = `exit-tag ${open ? 'open' : 'locked'}`;
    el.textContent = open ? label : `🔒 ${label}`;
    (this.exitMarker.material as THREE.MeshBasicMaterial).color.set(open ? 0x22c55e : 0x9ca3af);
  }

  /** Talk to whoever is in reach (button / Space). */
  talk() {
    if (this.paused) return;
    if (this.near) this.hooks.onTalk(this.near);
    else if (this.insideExit && this.exitOpen) this.hooks.onExit();
  }

  /** Freeze moving and frame the camera on a conversation (or release with null). */
  focus(id: string | null) {
    this.talkingWith = id;
    this.paused = id !== null;
    this.target = null;
    this.keys.clear();
    if (id) {
      const npc = this.npcs.get(id);
      if (npc) faceToward(this.player.person.root, npc.x - this.player.x, npc.z - this.player.z, 1, 100);
    }
  }

  /** Walk up to [id] and start talking (from the to-do list). */
  goTo(id: string) {
    const npc = this.npcs.get(id);
    if (!npc || this.paused) return;
    if (Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < TALK_RANGE) this.hooks.onTalk(id);
    else this.walkTo(npc.x, npc.z, { npc: id, within: TALK_RANGE - 0.7 });
  }

  /** Walk to the way out (it opens by itself on arrival when it is open). */
  goToExit() {
    const exit = this.place?.exit;
    if (!exit || this.paused) return;
    if (this.insideExit && this.exitOpen) this.hooks.onExit();
    else this.walkTo(exit.x, exit.z, { exit: true });
  }

  pause(paused: boolean) {
    this.paused = paused;
    this.target = null;
    this.keys.clear();
  }

  /** Screen position (CSS px) of a person's chest, for tests and tutorials. */
  npcScreen(id: string): { x: number; y: number } | null {
    const npc = this.npcs.get(id);
    return npc ? this.toScreen(npc.x, 1.0, npc.z) : null;
  }

  exitScreen(): { x: number; y: number } | null {
    return this.place ? this.toScreen(this.place.exit.x, 0, this.place.exit.z) : null;
  }

  private toScreen(x: number, y: number, z: number) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const r = this.renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  // ───────── input ─────────

  private listen() {
    const map: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      KeyW: [0, -1],
      ArrowDown: [0, 1],
      KeyS: [0, 1],
      ArrowLeft: [-1, 0],
      KeyA: [-1, 0],
      ArrowRight: [1, 0],
      KeyD: [1, 0],
    };
    addEventListener('keydown', (e) => {
      if (this.paused || (e.target as HTMLElement)?.closest?.('input,textarea,button')) return;
      if (map[e.code]) {
        this.keys.add(e.code);
        this.target = null;
        e.preventDefault();
      } else if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
        e.preventDefault();
        this.talk();
      }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    this.keyDir = () => {
      let x = 0;
      let z = 0;
      for (const k of this.keys) {
        const d = map[k];
        if (d) {
          x += d[0];
          z += d[1];
        }
      }
      return [x, z];
    };

    const canvas = this.renderer.domElement;
    let down: { x: number; y: number } | null = null;
    canvas.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
    canvas.addEventListener('pointerup', (e) => {
      if (!down || this.paused) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved < 14) this.tap(e.clientX, e.clientY);
    });
  }

  private keyDir: () => [number, number] = () => [0, 0];

  private tap(cx: number, cy: number) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const point = new THREE.Vector3();
    const onGround = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), point);
    const exit = this.place?.exit;
    const onExit = !!onGround && !!exit && Math.hypot(point.x - exit.x, point.z - exit.z) < exit.r + 0.4;
    const hits = ray.intersectObjects([...this.npcs.values()].map((n) => n.hit), false);
    // an open exit wins over someone standing in front of it
    if (hits.length && !(onExit && this.exitOpen)) {
      const id = hits[0].object.userData.npc as string;
      const npc = this.npcs.get(id)!;
      if (Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < TALK_RANGE) this.hooks.onTalk(id);
      else this.walkTo(npc.x, npc.z, { npc: id, within: TALK_RANGE - 0.7 });
      this.showTap(npc.x, npc.z);
      return;
    }
    if (!onGround) return;
    if (exit && onExit) {
      if (this.insideExit && this.exitOpen) this.hooks.onExit();
      else this.walkTo(exit.x, exit.z, { exit: true });
    } else {
      this.walkTo(point.x, point.z, {});
    }
    this.showTap(point.x, point.z);
  }

  private walkTo(x: number, z: number, o: { npc?: string; exit?: boolean; within?: number }) {
    const p = this.player;
    const path = this.nav?.path(p.x, p.z, x, z, o.within ?? 0);
    if (path === null || path === undefined) {
      // nowhere to stand there: walk straight and let the walls stop you
      this.target = { path: [[x, z]], npc: o.npc, exit: o.exit };
      return;
    }
    this.target = { path: path.length ? path : [[p.x, p.z]], npc: o.npc, exit: o.exit };
  }

  private showTap(x: number, z: number) {
    this.tapMarker.position.set(x, 0.04, z);
    this.tapFade = 1;
  }

  // ───────── simulation ─────────

  private resolve(p: { x: number; z: number }, r: number, self?: string) {
    const place = this.place;
    if (!place) return;
    for (let pass = 0; pass < 2; pass++) {
      for (const c of place.colliders) {
        const cx = clamp(p.x, c.x1, c.x2);
        const cz = clamp(p.z, c.z1, c.z2);
        const dx = p.x - cx;
        const dz = p.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          p.x = cx + (dx / d) * r;
          p.z = cz + (dz / d) * r;
        } else {
          const pushes = [p.x - c.x1, c.x2 - p.x, p.z - c.z1, c.z2 - p.z];
          const m = Math.min(...pushes);
          if (m === pushes[0]) p.x = c.x1 - r;
          else if (m === pushes[1]) p.x = c.x2 + r;
          else if (m === pushes[2]) p.z = c.z1 - r;
          else p.z = c.z2 + r;
        }
      }
      for (const n of this.npcs.values()) {
        if (n.spec.id === self) continue;
        const dx = p.x - n.x;
        const dz = p.z - n.z;
        const d = Math.hypot(dx, dz);
        const min = r + NPC_R;
        if (d < min && d > 1e-6) {
          p.x = n.x + (dx / d) * min;
          p.z = n.z + (dz / d) * min;
        }
      }
      const b = place.bounds;
      p.x = clamp(p.x, b.x1 + r, b.x2 - r);
      p.z = clamp(p.z, b.z1 + r, b.z2 - r);
    }
  }

  private movePlayer(dt: number) {
    const p = this.player;
    let [dx, dz] = this.paused ? [0, 0] : this.keyDir();
    if ((dx || dz) && this.target) this.target = null;
    let arrive = false;
    if (!dx && !dz && this.target && !this.paused) {
      const t = this.target;
      const npc = t.npc ? this.npcs.get(t.npc) : undefined;
      const exit = this.place!.exit;
      if (npc && Math.hypot(npc.x - p.x, npc.z - p.z) <= TALK_RANGE - 0.5) arrive = true;
      else if (t.exit && Math.hypot(exit.x - p.x, exit.z - p.z) <= exit.r * 0.5) arrive = true;
      else {
        let [wx, wz] = t.path[0];
        while (t.path.length > 1 && Math.hypot(wx - p.x, wz - p.z) < 0.25) {
          t.path.shift();
          [wx, wz] = t.path[0];
        }
        const dist = Math.hypot(wx - p.x, wz - p.z);
        if (dist <= 0.12 && t.path.length === 1) arrive = true;
        else {
          dx = (wx - p.x) / dist;
          dz = (wz - p.z) / dist;
        }
      }
    }
    const len = Math.hypot(dx, dz);
    const want = len ? new THREE.Vector2((dx / len) * SPEED, (dz / len) * SPEED) : new THREE.Vector2();
    this.vel.lerp(want, Math.min(1, dt * 12));
    const before = { x: p.x, z: p.z };
    p.x += this.vel.x * dt;
    p.z += this.vel.y * dt;
    this.resolve(p, PLAYER_R);
    const moved = Math.hypot(p.x - before.x, p.z - before.z);
    const speed = moved / Math.max(dt, 1e-4);
    if (this.target && !arrive) {
      // walking into a wall: give up instead of pushing forever
      this.stuck = speed < 0.4 ? this.stuck + dt : 0;
      if (this.stuck > 0.5) {
        const t = this.target;
        this.target = null;
        this.stuck = 0;
        if (t.npc && Math.hypot(this.npcs.get(t.npc)!.x - p.x, this.npcs.get(t.npc)!.z - p.z) < TALK_RANGE + 0.3) this.hooks.onTalk(t.npc);
      }
    }
    if (arrive && this.target) {
      const t = this.target;
      this.target = null;
      this.vel.set(0, 0);
      if (t.npc) this.hooks.onTalk(t.npc);
      if (t.exit && this.exitOpen) this.hooks.onExit();
    }
    p.person.root.position.set(p.x, 0, p.z);
    if (speed > 0.1) faceToward(p.person.root, this.vel.x, this.vel.y, dt, 14);
    p.person.update(dt, speed);
  }

  private moveFollowers(dt: number) {
    let leader: Mover = this.player;
    for (const f of this.followers) {
      const dx = leader.x - f.x;
      const dz = leader.z - f.z;
      const dist = Math.hypot(dx, dz);
      let speed = 0;
      if (dist > 9) {
        f.x = leader.x - (dx / dist) * 1.0;
        f.z = leader.z - (dz / dist) * 1.0;
      } else if (dist > 1.05) {
        const v = Math.min(SPEED * 1.15, (dist - 1.0) * 5);
        f.x += (dx / dist) * v * dt;
        f.z += (dz / dist) * v * dt;
        speed = v;
      }
      this.resolve(f, PLAYER_R * 0.9);
      f.person.root.position.set(f.x, 0, f.z);
      faceToward(f.person.root, dx, dz, dt, speed ? 10 : 2);
      f.person.update(dt, speed);
      leader = f;
    }
  }

  private moveWalkers(dt: number) {
    for (const w of this.walkers) {
      const path = w.def.path;
      if (path.length < 2) {
        w.person.root.position.set(w.x, 0, w.z);
        w.person.update(dt, 0);
        continue;
      }
      let speed = 0;
      const blocked = Math.hypot(this.player.x - w.x, this.player.z - w.z) < 1.1;
      if (w.wait > 0) w.wait -= dt;
      else if (!blocked) {
        const [tx, tz] = path[w.next];
        const dx = tx - w.x;
        const dz = tz - w.z;
        const dist = Math.hypot(dx, dz);
        speed = w.def.speed ?? 1.2;
        if (dist < speed * dt + 0.02) {
          w.x = tx;
          w.z = tz;
          w.next = (w.next + 1) % path.length;
          w.wait = 1 + Math.random() * 2;
        } else {
          w.x += (dx / dist) * speed * dt;
          w.z += (dz / dist) * speed * dt;
          faceToward(w.person.root, dx, dz, dt, 8);
        }
      }
      w.person.root.position.set(w.x, 0, w.z);
      w.person.update(dt, speed);
    }
  }

  private updateNpcs(dt: number) {
    let nearest: string | null = null;
    let best = TALK_RANGE;
    for (const n of this.npcs.values()) {
      const dx = this.player.x - n.x;
      const dz = this.player.z - n.z;
      const d = Math.hypot(dx, dz);
      if (d < best) {
        best = d;
        nearest = n.spec.id;
      }
      const look = d < 4.5 || this.talkingWith === n.spec.id;
      if (look) faceToward(n.person.root, dx, dz, dt, 5);
      else {
        const diff = Math.atan2(Math.sin(n.facing - n.person.root.rotation.y), Math.cos(n.facing - n.person.root.rotation.y));
        n.person.root.rotation.y += diff * Math.min(1, dt * 2);
      }
      n.person.update(dt, 0);
      if (this.talkingWith === n.spec.id) n.person.gesture(this.time);
    }
    if (this.paused) return;
    if (nearest !== this.near) {
      this.near = nearest;
      this.hooks.onNear(nearest);
    }
    const exit = this.place!.exit;
    const inside = Math.hypot(this.player.x - exit.x, this.player.z - exit.z) < exit.r;
    if (inside !== this.insideExit) {
      this.insideExit = inside;
      this.hooks.onExitZone(inside);
    }
  }

  private placeCamera(snap = false, dt = 1) {
    const portrait = this.camera.aspect < 0.85;
    let fx = this.player.x;
    let fz = this.player.z - (this.place?.cameraAhead ?? 0);
    let k = 1;
    if (this.talkingWith) {
      const n = this.npcs.get(this.talkingWith);
      if (n) {
        fx = (this.player.x + n.x) / 2;
        fz = (this.player.z + n.z) / 2;
        k = portrait ? 0.78 : 0.62;
      }
    }
    const height = (portrait ? 21 : 16) * k;
    const back = (portrait ? 17 : 14.5) * k;
    // the dialogue covers the lower half (phone) or the right side (wide screen):
    // aim so the two people stay in the part you can see
    const shiftZ = this.talkingWith && portrait ? 7.5 : 0;
    const shiftX = this.talkingWith && innerWidth >= 900 ? 2.6 : 0;
    const want = new THREE.Vector3(fx + shiftX, height, fz + back + shiftZ);
    const look = new THREE.Vector3(fx + shiftX, 0.8, fz + shiftZ);
    const a = snap ? 1 : Math.min(1, dt * 4);
    this.camera.position.lerp(want, a);
    this.camLook.lerp(look, a);
    this.camera.lookAt(this.camLook);
  }

  private resize() {
    const w = innerWidth;
    const h = innerHeight;
    this.renderer.setSize(w, h);
    this.labels.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = this.camera.aspect < 0.85 ? 50 : 40;
    this.camera.updateProjectionMatrix();
  }

  private readonly frame = (now: number) => {
    requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.place) return;
    this.time += dt;
    this.movePlayer(dt);
    this.moveFollowers(dt);
    this.moveWalkers(dt);
    this.updateNpcs(dt);
    this.place.update?.(this.time, dt);
    const pulse = 1 + Math.sin(this.time * 3) * 0.06;
    this.exitMarker.scale.setScalar((this.place.exit.r ?? 1) * (this.exitOpen ? pulse : 1));
    if (this.tapFade > 0) {
      this.tapFade = Math.max(0, this.tapFade - dt * 1.6);
      (this.tapMarker.material as THREE.MeshBasicMaterial).opacity = this.tapFade * 0.9;
      this.tapMarker.scale.setScalar(1 + (1 - this.tapFade) * 1.5);
    }
    this.placeCamera(false, dt);
    this.renderer.render(this.scene, this.camera);
    this.labels.render(this.scene, this.camera);
  };
}
