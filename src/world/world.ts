import { WalkCamera } from './walkCamera';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
// The 3D world: renders the current place, moves you (keys or tap) with your
// family following, keeps people and passers-by alive, and tells the app when
// someone is in reach, when you tap them, and when you reach the way out.
import * as THREE from 'three';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { faceRig } from './faceRig';
import { lang } from '../lang';
import { startPerformance } from './performance';
import { filmPortraitFor, listeningFilmFor } from '../film';
import { figures, photoCast, type PhotoActor } from './japan';
import { Person, PhoneProp, faceToward, suitcase, type Look } from './kit';
import { NavGrid } from './nav';
import type { Place, Walker } from './place';

export interface WorldHooks {
  onSlide?(opening: boolean, shop?: boolean): void;
  onDoor?(label: string, moving: boolean): void;
  onView?(x: number, z: number, yaw: number): void;
  /** The nearest person in talking range changed (null: nobody). */
  onNear(id: string | null): void;
  onApproach?(id: string): void;
  /** You asked to talk to [id] (button, key, or walked up after tapping them). */
  onTalk(id: string): void;
  /** You stepped into / out of the exit area. */
  onExitZone(inside: boolean): void;
  /** You asked to leave (tapped the exit or pressed the exit button there). */
  onExit(): void;
}

export interface NpcSpec {
  dialogues:string[];
  id: string;
  name: string;
  look: Look;
  /** On the phone: a ringing phone stands in their spot instead of a person. */
  phone?: boolean;
  portrait?: number;
  pitch?: number;
}

/** A person, or the phone standing in for someone on the phone. */
type Actor = Person | PhoneProp | PhotoActor;

// English casting is keyed by lesson, since "friend" or "staff" can
// represent several unrelated speakers. Mike, Emma and the roommate recur.
const englishCast = [
  4,9,7,3,14,8,1,6,3,7,7,14,5,15,1,13,0,12,3,1,8,11,2,9,
  14,3,1,3,2,5,12,14,2,13,3,12,0,1,9,12,3,0,1,12,13,14,6,
];
const chicagoCast=[4,5,10,7,6,2,8,11,10,13,14,15,6,3,11,0,5,4];
// Reuse the clothing and walking skeletons in the street, with a new
// scanned head attached to the neck joint. No duplicate Japanese face.
const wardrobe=[30,13,17,8,0,1,30,2,26,5,9,16,17,13,30,12];
export function castId(spec:NpcSpec):string{
  const lesson=spec.dialogues[0];
  if(lesson.startsWith('en-u')){
    const unit=Number(lesson.slice(4,6));
    const role=unit===2 && spec.id==='coffee'?8:unit===33 && spec.id==='walker'?13:englishCast[unit-1];
    return 'en'+role;
  }
  if(lesson.startsWith('chi-d'))return 'en'+chicagoCast[Number(lesson.slice(5))-1];
  const portrait=spec.portrait ?? (spec.name.includes('회사') ? 46 : (spec.pitch??1)>1.15 ? 8 : 27);
  return 'ja'+figures[portrait];
}

function westernActor(cast:ReturnType<typeof photoCast>,id:string,scale?:number,luggage?:number,seat?:number){
  return withPortrait(cast(wardrobe[Number(id.slice(2))],scale,luggage,seat),id);
}

function withPortrait(person:PhotoActor,portrait:string){
  person.ready=Promise.all([person.ready,faceRig(portrait,true)]).then(([,rig])=>{
    const neck=person.root.getObjectByName('face');
    if(!neck || !person.root.parent?.parent){rig.dispose();return;}
    for(const part of neck.children)part.visible=false;
    const unit=66/rig.chin;
    rig.root.scale.setScalar(unit);
    rig.root.position.set(0,portrait==='sushi-staff'?60:66,39);
    neck.add(rig.root);
  });
  return person;
}

interface Npc {
  spec: NpcSpec;
  person: Actor;
  x: number;
  z: number;
  facing: number;
  engagement: number;
  tag: HTMLElement;
  hit: THREE.Mesh;
}

interface Mover {
  person: Person | PhotoActor;
  x: number;
  z: number;
}

interface WalkerState extends Mover {
  def: Walker;
  next: number;
  wait: number;
  pace: number;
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
  private walkCamera?: WalkCamera;
  private reflections?: THREE.Texture;
  private readonly camera = new THREE.PerspectiveCamera(40, 1, 0.5, 260);
  private readonly hemi = new THREE.HemisphereLight();
  private readonly sun = new THREE.DirectionalLight();
  private readonly mobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;

  private place: Place | null = null;
  private readonly player: Mover;
  castReady: Promise<unknown> = Promise.resolve();
  private followers: Mover[] = [];
  private readonly npcs = new Map<string, Npc>();
  private walkers: WalkerState[] = [];

  private readonly keys = new Set<string>();
  private target: { path: [number, number][]; npc?: string; exit?: boolean; door?: boolean } | null = null;
  private nav: NavGrid | null = null;
  private vel = new THREE.Vector2();
  private stuck = 0;
  private paused = false;
  private stride = 0;
  private bob = 0;
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private doorPrompt = '';
  private greeted = false;
  private yaw = 0;
  private pitch = 0;
  private counterView: 'standing' | 'seated' | 'meal' = 'standing';
  private seated = 0;
  private lookingDown = 0;

  get chefService() { return this.place?.portrait?.service; }

  counterPose(view: 'standing' | 'seated' | 'meal') {
    this.counterView = view;
  }

  private talkingWith: string | null = null;
  private motion: import('../dialogue').SpeakerMotion = 'listen';
  private performance?: ReturnType<typeof startPerformance>;
  private conversationZoom = 0;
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
      this.place.portrait?.dispose();
      this.scene.remove(this.place.root);
      this.place.root.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
          if (o instanceof THREE.InstancedMesh) o.dispose();
          o.geometry.dispose();
          // one material, or one per face group; free their canvas textures
          for (const m of ([] as THREE.Material[]).concat(o.material)) {
            (m as THREE.MeshBasicMaterial).map?.dispose();
            if (m.userData.japan) {
              (m as THREE.MeshStandardMaterial).aoMap?.dispose();
              m.dispose();
            }
          }
        }
      });
    }
    this.labels.domElement.replaceChildren();
    this.scene.clear();
    this.scene.add(this.hemi, this.sun, this.sun.target);

    this.place = place;
    this.conversationZoom = 0;
    this.doorPrompt = '';
    this.hooks.onDoor?.('', false);
    this.greeted = false;
    this.yaw = place.firstPerson ? (place.start.facing ?? 0) : 0;
    this.pitch = place.firstPerson && !place.portrait ? -.095 : 0;
    this.resize();
    this.scene.add(place.root);
    const env = place.env;
    const walking = place.firstPerson && !place.portrait;
    if (walking) this.walkCamera ??= new WalkCamera(this.renderer,this.mobile);
    else if (this.walkCamera) {
      this.walkCamera.dispose();
      this.walkCamera=undefined;
    }
    if (walking && !this.reflections) {
      const room = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.reflections = pmrem.fromScene(room,.035).texture;
      room.dispose();
      pmrem.dispose();
    }
    this.scene.environment = walking ? this.reflections! : null;
    this.scene.environmentIntensity = walking ? .24 : 1;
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
    if (place.roomLight) dir.set(-.88,1.24,.52).normalize();
    this.sun.shadow.radius = walking ? 2.6 : 1;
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
    this.player.person.root.visible = !place.firstPerson;
    this.scene.add(this.player.person.root);
    const cast = walking ? photoCast(place.roomLight,place.castAtlas,dir) : null;
    const crowd = cast ? place.root : this.scene;
    const back = new THREE.Vector2(-Math.sin(place.start.facing ?? 0), -Math.cos(place.start.facing ?? 0));
    if (cast) back.negate();
    this.followers = family.map((look, i) => {
      const f = { person: cast ? cast(i===0 ? 64 : 40,look.scale) : new Person(look), x: place.start.x + back.x * (i + 1) * 0.9, z: place.start.z + back.y * (i + 1) * 0.9 };
      this.resolve(f, PLAYER_R * 0.9);
      f.person.root.rotation.y = place.start.facing ?? 0;
      crowd.add(f.person.root);
      return f;
    });

    // people to talk to
    this.npcs.clear();
    for (const spec of npcs) {
      const spot = place.spots[spec.id];
      if (!spot) throw new Error(`no spot for ${spec.id}`);
      const id=castId(spec);
      const portrait=filmPortraitFor(id,spec.dialogues[0]);
      const person = spec.phone ? new PhoneProp() : !cast ? new Person(spec.look)
        : id.startsWith('en') ? westernActor(cast,id,spec.look.scale,undefined,spec.id==='seatmate'?.48:undefined)
        : portrait ? withPortrait(cast(spec.portrait??0,spec.look.scale),portrait)
        : cast(spec.portrait??0,spec.look.scale);
      person.root.position.set(spot.x, 0, spot.z);
      person.root.rotation.y = spot.facing ?? 0;
      const tag = document.createElement('div');
      tag.className = 'npc-tag';
      tag.dataset.npc = spec.id;
      const label = new CSS2DObject(tag);
      label.position.y = spec.phone ? 2.0 : (cast ? 1.86 : 2.25) * (spec.look.scale ?? 1);
      label.center.set(0.5, 1);
      if (place.picturedNpcs?.includes(spec.id)) {
        for (const child of person.root.children) child.visible = false;
      }
      person.root.add(label);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 2.4, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 1.2;
      hit.userData.npc = spec.id;
      person.root.add(hit);
      crowd.add(person.root);
      this.npcs.set(spec.id, { spec, person, x: spot.x, z: spot.z, facing: spot.facing ?? 0, engagement:0, tag, hit });
    }

    this.nav = new NavGrid(
      place.bounds,
      place.colliders,
      [...this.npcs.values()].map((n) => ({ x: n.x, z: n.z, r: NPC_R })),
      PLAYER_R,
    );

    // passers-by
    this.walkers = place.walkers.map((def,i) => {
      const figure=def.portrait ?? (def.look.apron ? (def.look.hat ? 26 : 23) : [17,27,30,35,39,41,50,54][i%8]);
      const role=def.look.apron ? 8 : [12,3,2,1,0,13,14,15][i%8];
      const person = !cast ? new Person(def.look) : lang()==='en'
        ? westernActor(cast,'en'+role,def.look.scale,def.suitcase,def.seat)
        : cast(figure,def.look.scale,def.suitcase,def.seat);
      const [x, z] = def.path[0];
      if (!cast && def.suitcase !== undefined) {
        const bag = suitcase(def.suitcase, { x: 0.48, z: -0.25 });
        bag.rotation.x = -0.35;
        person.root.add(bag);
      }
      if (def.facing !== undefined) person.root.rotation.y = def.facing;
      else if (cast && def.path.length>1) {
        person.root.rotation.y=Math.atan2(def.path[1][0]-x,def.path[1][1]-z);
      }
      crowd.add(person.root);
      return { person, x, z, def, next: 1 % def.path.length, wait: Math.random() * 2, pace:0 };
    });

    this.castReady = Promise.all([...this.npcs.values(), ...this.walkers, ...this.followers].map(
      ({ person }) => "ready" in person ? person.ready : undefined,
    ));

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
    if (this.doorPrompt) this.useDoor();
    else if (this.near) this.hooks.onTalk(this.near);
    else if (this.insideExit && this.exitOpen) this.hooks.onExit();
  }

  /** Opening the door and walking through are two separate player actions. */
  useDoor() {
    const door = this.place?.shopDoor;
    if (!door || this.paused || door.moving) return;
    const side = door.sideOf(this.player.z);
    this.yaw = side === 1 ? 0 : Math.PI;
    this.pitch = 0;
    if (door.open) {
      if (side === 1) {
        const host = this.npcs.values().next().value;
        if (host) this.goTo(host.spec.id);
      } else if (this.exitOpen && this.place && this.place.exit.z > door.z && !this.place.portrait) this.goToExit();
      else this.walkTo(door.x, door.z + 1.6, {});
    } else if (door.openFrom(this.player)) {
      this.target = null;
      this.vel.set(0, 0);
      this.hooks.onSlide?.(true, true);
    } else {
      this.walkTo(door.x, door.z + side * 1.45, { door: true });
    }
  }

  /** Freeze moving and frame the camera on a conversation (or release with null). */
  focus(id: string | null) {
    this.performance?.close();
    this.performance = undefined;
    this.talkingWith = id;
    this.motion = 'listen';
    this.counterView = 'standing';
    this.seated = this.lookingDown = 0;
    if (this.place?.firstPerson) {
      this.vel.set(0, 0);
      if (!id) {
        this.pitch = 0;
        this.place.portrait?.play(this.greeted ? 'listen' : 'idle');
      } else this.place.portrait?.play('listen');
    }
    this.paused = id !== null;
    this.target = null;
    this.keys.clear();
    if (id) {
      const npc = this.npcs.get(id);
      if (npc) {
        faceToward(this.player.person.root, npc.x - this.player.x, npc.z - this.player.z, 1, 100);
        if (!this.place?.portrait) {
          const figure = castId(npc.spec);
          const lesson=npc.spec.dialogues[0];
          this.performance = startPerformance(figure, npc.spec.phone ? lesson : undefined,
            npc.person.root, listeningFilmFor(figure,lesson), filmPortraitFor(figure,lesson));
        }
      }
    }
  }

  /** Walk up to [id] and start talking (from the to-do list). */
  goTo(id: string) {
    const npc = this.npcs.get(id);
    if (!npc || this.paused) return;
    const door = this.place?.shopDoor;
    const sameRoom = !door || door.sideOf(this.player.z) === door.sideOf(npc.z);
    if (sameRoom && Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < TALK_RANGE) this.hooks.onTalk(id);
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
    if (v.z > 1 || v.z < -1) return { x: -1, y: -1 };
    const r = this.renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  // ───────── input ─────────

  portraitMotion(state: import('../dialogue').SpeakerMotion, track?:import('../articulation').Articulation) {
    this.motion = state;
    this.performance?.play(state,track);
    if (this.talkingWith) this.place?.portrait?.play(state);
  }

  turnAround() {
    if (this.paused || !this.place?.firstPerson) return;
    this.target = null;
    this.vel.set(0, 0);
    this.yaw += Math.PI;
    this.pitch = 0;
  }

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
      if (this.paused || (e.target as HTMLElement)?.closest?.('input,textarea')) return;
      const control = (e.target as HTMLElement)?.closest?.('button,summary');
      if (control && (!this.place?.firstPerson || e.code === 'Enter' || e.code === 'Space')) return;
      if (this.place?.firstPerson && e.code === 'KeyR') {
        if (!e.repeat) this.turnAround();
        e.preventDefault();
        return;
      }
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
        if (this.place?.firstPerson && (k === 'ArrowLeft' || k === 'ArrowRight')) continue;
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
    let dragged = false;
    canvas.addEventListener('pointerdown', (e) => {
      if (this.paused || !e.isPrimary) return;
      down = { x: e.clientX, y: e.clientY };
      dragged = false;
      if (this.place?.firstPerson) {
        canvas.setPointerCapture(e.pointerId);
        (document.activeElement as HTMLElement)?.blur();
      }
    });
    canvas.addEventListener('pointercancel', () => (down = null));
    canvas.addEventListener('pointermove', (e) => {
      if (!this.place?.firstPerson || !down || this.paused || !e.isPrimary) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!dragged && Math.hypot(dx, dy) < 5) return;
      dragged = true;
      this.yaw -= dx * Math.PI / Math.min(490, innerWidth * 0.65);
      this.pitch = clamp(this.pitch - dy * 0.004, -1.1, 1.1);
      down = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointerup', (e) => {
      if (!down || this.paused) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (!dragged && moved < 14) this.tap(e.clientX, e.clientY);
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
    const door = this.place?.shopDoor;
    if (door && !door.open && door.hit(ray.ray)) {
      this.useDoor();
      return;
    }
    const exit = this.place?.exit;
    const onExit = !!onGround && !!exit && Math.hypot(point.x - exit.x, point.z - exit.z) < exit.r + 0.4;
    if (door && !this.place?.portrait && !door.open && door.sideOf(this.player.z) === 1) {
      if (onGround && point.z > door.z) this.walkTo(point.x, point.z, {});
      return;
    }
    const hits = ray.intersectObjects([...this.npcs.values()].map((n) => n.hit), false);
    // an open exit wins over someone standing in front of it
    if (hits.length && !(onExit && this.exitOpen)) {
      const id = hits[0].object.userData.npc as string;
      const npc = this.npcs.get(id)!;
      this.goTo(id);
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

  private walkTo(x: number, z: number, o: { npc?: string; exit?: boolean; within?: number; door?: boolean }) {
    const p = this.player;
    if (this.place?.firstPerson && (o.npc || o.exit)) {
      this.yaw = Math.atan2(p.x - x, p.z - z);
      this.pitch = o.exit ? -0.16 : 0;
    }
    const door = this.place?.shopDoor;
    if (door && this.place?.portrait && !door.open && door.sideOf(p.z) !== door.sideOf(z)) {
      // A quest, ground tap or exit shortcut may approach, never bypass the door.
      const side = door.sideOf(p.z);
      x = door.x;
      z = door.z + side * 1.28;
      this.yaw = side > 0 ? 0 : Math.PI;
      this.pitch = 0;
      o = {};
    }
    const path = this.nav?.path(p.x, p.z, x, z, o.within ?? 0);
    if (path === null || path === undefined) {
      // nowhere to stand there: walk straight and let the walls stop you
      this.target = { path: [[x, z]], door: o.door, npc: o.npc, exit: o.exit };
      return;
    }
    this.target = { path: path.length ? path : [[p.x, p.z]], door: o.door, npc: o.npc, exit: o.exit };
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
    if (this.place?.firstPerson) {
      const turn = Number(this.keys.has('ArrowLeft')) - Number(this.keys.has('ArrowRight'));
      if (!this.paused) this.yaw += turn * dt * 2.1;
      const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
      [dx, dz] = [dx * c + dz * s, dz * c - dx * s];
    }
    if ((dx || dz) && this.target) this.target = null;
    let arrive = false;
    const door = this.place?.shopDoor;
    const destination = this.target?.path.at(-1);
    // Keep the original route while the leaves slide apart. A selected task
    // can cross a closed doorway, but the player still walks through the gap.
    const crossing = door && !this.place?.portrait && destination && door.sideOf(p.z) !== door.sideOf(destination[1]);
    const atDoor = crossing && !door.open && Math.hypot(p.x - door.x, p.z - door.z) < 1.5;
    if (atDoor && !this.paused) {
      if (door.openFrom(p)) this.hooks.onSlide?.(true, true);
      this.vel.set(0, 0);
    } else if (!dx && !dz && this.target && !this.paused) {
      const t = this.target;
      const npc = t.npc ? this.npcs.get(t.npc) : undefined;
      const exit = this.place!.exit;
      if (npc && !crossing && Math.hypot(npc.x - p.x, npc.z - p.z) <= TALK_RANGE - 0.5) arrive = true;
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
    if (this.target && len && this.place?.firstPerson && !this.place.portrait && !this.reducedMotion.matches) {
      const angle = Math.atan2(-dx,-dz) - this.yaw;
      this.yaw += Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*5);
    }
    const pace = this.place?.firstPerson ? 2.65 : SPEED;
    const want = len ? new THREE.Vector2((dx / len) * pace, (dz / len) * pace) : new THREE.Vector2();
    this.vel.lerp(want, Math.min(1, dt * 12));
    const before = { x: p.x, z: p.z };
    p.x += this.vel.x * dt;
    p.z += this.vel.y * dt;
    this.resolve(p, PLAYER_R);
    if (door) {
      if (!this.paused && door.step(dt, p, before.z, PLAYER_R)) this.hooks.onSlide?.(false, true);
      const approach = !this.place?.portrait && p.z > door.z && Math.abs(p.x - door.x) < 1.6 && Math.cos(this.yaw) > .6;
      const prompt = door.prompt(p, this.yaw) || (approach ? '문 앞으로 가서 열기 · E' : '');
      if (this.doorPrompt !== prompt) {
        this.doorPrompt = prompt;
        this.hooks.onDoor?.(prompt, door.moving);
      }
    }
    const moved = Math.hypot(p.x - before.x, p.z - before.z);
    if (this.place?.firstPerson) {
      this.stride += moved * 8.5;
      this.bob += (Math.min(1, moved / Math.max(dt, 0.001)) - this.bob) * Math.min(1, dt * 10);
    }
    const speed = moved / Math.max(dt, 1e-4);
    if (this.target && !arrive && !atDoor) {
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
      if (t.door) this.useDoor();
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
      if ('ready' in w.person) {
        // Look toward the next leg before pushing off. Stop short of the
        // player when approaching, but allow someone ahead to walk away.
        const [tx,tz]=path[w.next];
        const dx=tx-w.x,dz=tz-w.z,dist=Math.hypot(dx,dz);
        const px=this.player.x-w.x,pz=this.player.z-w.z;
        const closing=px*dx+pz*dz>0;
        const remaining=closing ? Math.min(dist,Math.max(0,Math.hypot(px,pz)-.87)) : dist;
        w.wait=Math.max(0,w.wait-dt);
        const yaw=w.person.root.rotation.y;
        const error=Math.atan2(dx,dz)-yaw;
        const diff=Math.atan2(Math.sin(error),Math.cos(error));
        if (w.wait<.46 && dist>.02) {
          w.person.root.rotation.y+=clamp(diff,-3.1*dt,3.1*dt);
        }
        const target=w.wait>0 || Math.abs(diff)>.62 ? 0 :
          Math.min(w.def.speed ?? 1.2, Math.sqrt(4*remaining));
        w.pace+=clamp(target-w.pace,-3.8*dt,2.6*dt);
        speed=Math.min(w.pace,remaining/Math.max(dt,.001));
        if (dist<.018) {
          w.x=tx; w.z=tz;
          w.next=(w.next+1)%path.length;
          w.wait=1+Math.random()*2;
          w.pace=speed=0;
        } else {
          w.x+=dx/dist*speed*dt;
          w.z+=dz/dist*speed*dt;
        }
      } else if (w.wait > 0) w.wait -= dt;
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
      const inFront = !this.place?.firstPerson || this.place.portrait ||
        dx*Math.sin(this.yaw)+dz*Math.cos(this.yaw) > d*.5;
      const door = this.place?.shopDoor;
      const throughDoor = door && !door.open && door.sideOf(this.player.z) !== door.sideOf(n.z);
      if (d < best && inFront && !throughDoor) {
        best = d;
        nearest = n.spec.id;
      }
      if (!this.paused && this.place?.portrait && this.place.picturedNpcs?.includes(n.spec.id)) {
        // Greet before the player is in speaking range, including auto-walk.
        if (!this.greeted && d < 4.15) {
          this.greeted = true;
          this.place.portrait.play('welcome');
        } else if (this.greeted && d > 5.35) {
          this.greeted = false;
          this.place.portrait.play('idle');
        }
      }
      if ('ready' in n.person) {
        const guide=!!n.spec.look.apron || /^(staff|info|parking|host|handover|gallery)$/.test(n.spec.id);
        const body=n.person.root.rotation;
        const angle=Math.atan2(dx,dz)-body.y;
        let bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
        // Give the head a lead. A small change of bearing should never
        // rotate the shoes, and a passer-by behind the counter is ignored.
        if (this.talkingWith === n.spec.id) {
          const step = bearing * (1 - Math.exp(-dt * 8));
          body.y += step;
          n.person.update(dt, 0, bearing - step, d, guide, this.motion);
        } else if (!this.paused) {
          const noticed=inFront && d<3.8 && (Math.abs(bearing)<1.65 || d<1.8);
          n.engagement=clamp(n.engagement+(noticed ? dt : -dt*.65),0,.65);
          if (noticed && n.engagement>.32 && Math.abs(bearing)>.62) {
            const step=Math.sign(bearing)*Math.min(1.55*dt,Math.abs(bearing)-.58);
            body.y+=step;
            bearing-=step;
          } else if (!n.engagement && d>4.5) {
            const home=n.facing-body.y;
            body.y+=clamp(Math.atan2(Math.sin(home),Math.cos(home)),-1.1*dt,1.1*dt);
          }
          n.person.update(dt,0,bearing,d,guide);
        } else n.person.update(0,0,0,Infinity,guide);
      } else {
        const look=d<(this.place?.firstPerson ? 3.4 : 4.5) || this.talkingWith===n.spec.id;
        if (look) faceToward(n.person.root,dx,dz,dt,5);
        else {
          const home=n.facing-n.person.root.rotation.y;
          n.person.root.rotation.y+=Math.atan2(Math.sin(home),Math.cos(home))*Math.min(1,dt*2);
        }
        n.person.update(dt,0);
      }
      if (this.talkingWith === n.spec.id && !('ready' in n.person)) n.person.gesture(this.time);
    }
    if (this.paused) return;
    if (nearest !== this.near) {
      this.near = nearest;
      this.hooks.onNear(nearest);
    }
    // Only greet a deliberate, head-on approach. Don't interrupt a route
    // to a different person or start talking as soon as a room loads.
    if (nearest && !this.target && !this.place?.portrait && best < 1.95 && this.keyDir()[1] < 0) {
      const n = this.npcs.get(nearest)!;
      const ahead = (this.player.x - n.x) * Math.sin(this.yaw) + (this.player.z - n.z) * Math.cos(this.yaw);
      if (ahead > best * .88) this.hooks.onApproach?.(nearest);
    }
    const exit = this.place!.exit;
    const inside = Math.hypot(this.player.x - exit.x, this.player.z - exit.z) < exit.r;
    if (inside !== this.insideExit) {
      this.insideExit = inside;
      this.hooks.onExitZone(inside);
    }
  }

  private placeCamera(snap = false, dt = 1) {
    if (this.place?.firstPerson) {
      const { x, z } = this.player;
      const npc = this.talkingWith && this.npcs.get(this.talkingWith);
      if (npc) {
        this.yaw = Math.atan2(x - npc.x, z - npc.z);
        this.pitch = innerWidth < 900 || innerHeight <= 670 ? -0.28 : -0.17;
      }
      const bob = this.paused || this.reducedMotion.matches ? 0 : this.bob * 0.022;
      if (npc && this.place.picturedNpcs?.includes(npc.spec.id)) {
        const ease = this.reducedMotion.matches ? 1 : 1 - Math.exp(-dt*4.5);
        this.seated += (Number(this.counterView !== 'standing')-this.seated)*ease;
        const serving = this.chefService?.delivering;
        const lower = this.counterView === 'meal' ? 1 : serving ? .51 : 0;
        this.lookingDown += (lower-this.lookingDown)*ease;
        this.yaw = 0;
        const pullBack = THREE.MathUtils.clamp(1.4/this.camera.aspect - 1.6,0,.74);
        this.pitch = THREE.MathUtils.lerp(this.pitch, -.115, this.seated) - this.lookingDown*(.52-.32*pullBack);
        this.camera.position.set(npc.x, 1.49-.23*this.seated, npc.z+2.22-.87*this.seated+pullBack*this.lookingDown);
      } else if (!this.place.portrait) {
        // Frame the live actor above the subtitles without moving the player
        // through counters. Zoom depends on the actual speaking distance.
        const ease = snap || this.reducedMotion.matches ? 1 : 1 - Math.exp(-dt * 7);
        this.conversationZoom += (Number(!!npc) - this.conversationZoom) * ease;
        const zoom = this.conversationZoom;
        const distance = npc ? Math.hypot(x - npc.x, z - npc.z) : 1;
        let eyes = 1.56;
        if (npc) {
          eyes *= npc.spec.look.scale ?? 1;
          if (npc.spec.phone) eyes = 1.32;
          if (npc.spec.id === 'seatmate') eyes = 1.32;
        }
        const height = this.camera.aspect < .85 ? 1.46 : 1.08;
        const fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * Math.max(.6, distance - .09))));
        this.camera.fov = THREE.MathUtils.lerp(66, Math.min(68, fov), zoom);
        // A counter screen or the near side of a booth can be between
        // the player and the speaker even at a valid conversation spot.
        this.camera.near = npc ? Math.max(.045, distance - .48) : .045;
        this.camera.updateProjectionMatrix();
        if (npc) this.pitch = -Math.atan(.43 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
        this.camera.position.set(x, THREE.MathUtils.lerp(1.56, eyes, zoom) + Math.sin(this.stride) * bob, z);
      } else this.camera.position.set(x, 1.49 + Math.sin(this.stride) * bob, z);
      if (!this.paused) this.hooks.onView?.(x, z, this.yaw);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      return;
    }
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
    this.camera.near = this.place?.firstPerson ? 0.045 : 0.5;
    this.camera.fov = this.place?.firstPerson ? 66 : this.camera.aspect < 0.85 ? 50 : 40;
    this.camera.updateProjectionMatrix();
  }

  private readonly frame = (now: number) => {
    requestAnimationFrame(this.frame);
    const dt = Math.max(0, Math.min(.15, (now - this.last) / 1000));
    this.last = now;
    if (!this.place) return;
    this.time += dt;
    // Slow GPUs still advance at walking pace. Bound each physics step so
    // neither the player nor a follower can tunnel through thin door rails.
    const steps = Math.max(1, Math.ceil(dt / .05));
    for (let i = 0; i < steps; i++) {
      this.movePlayer(dt / steps);
      this.moveFollowers(dt / steps);
      this.moveWalkers(dt / steps);
    }
    this.updateNpcs(dt);
    if (this.place.firstPerson && !this.place.portrait) {
      for (const a of [...this.npcs.values(), ...this.walkers, ...this.followers]) {
        const dx = this.player.x-a.x, dz = this.player.z-a.z;
        if (a.person instanceof PhoneProp) a.person.root.rotation.y = Math.atan2(dx,dz);
        const distance = Math.hypot(dx,dz);
        if ('tag' in a) {
          // Do not let a distant prompt cover a closer speaker's face.
          const door = this.place.shopDoor;
          let hidden = distance > 12 || !!this.talkingWith || !!(door && this.player.z > door.z);
          for (const other of this.npcs.values()) {
            const ox = this.player.x-other.x, oz = this.player.z-other.z;
            const near = Math.hypot(ox,oz);
            if (near >= distance || dx*ox+dz*oz <= 0) continue;
            const separation = Math.abs(dx*oz-dz*ox)/distance;
            if (separation < .28 + near * 85 / this.renderer.domElement.clientHeight) {
              hidden = true;
              break;
            }
          }
          a.tag.style.visibility = hidden ? 'hidden' : '';
        }
        else {
          const speaker = this.talkingWith && this.npcs.get(this.talkingWith);
          const inShot = speaker && distance < Math.hypot(this.player.x - speaker.x, this.player.z - speaker.z) + .15;
          a.person.root.visible = distance > .79 && !inShot;
        }
      }
    }
    const door = this.place.shopDoor;
    const behindDoor = door && !door.open && door.sideOf(this.player.z) !== door.sideOf(this.place.exit.z);
    this.exitTag.visible = this.exitMarker.visible = !this.talkingWith && !behindDoor && (this.exitOpen || !!this.place.portrait);
    this.place.update?.(this.time, dt);
    this.place.updateEntrance?.(dt, !this.paused && this.player.z > 1 && Math.cos(this.yaw) < -0.45, this.hooks.onSlide);
    const pulse = 1 + Math.sin(this.time * 3) * 0.06;
    this.exitMarker.scale.setScalar((this.place.exit.r ?? 1) * (this.exitOpen ? pulse : 1));
    if (this.tapFade > 0) {
      this.tapFade = Math.max(0, this.tapFade - dt * 1.6);
      (this.tapMarker.material as THREE.MeshBasicMaterial).opacity = this.tapFade * 0.9;
      this.tapMarker.scale.setScalar(1 + (1 - this.tapFade) * 1.5);
    }
    this.placeCamera(false, dt);
    if (this.walkCamera) this.walkCamera.render(this.renderer,this.scene,this.camera,!!this.place.roomLight);
    else this.renderer.render(this.scene, this.camera);
    this.performance?.sampleRoom(this.renderer.domElement);
    this.labels.render(this.scene, this.camera);
  };
}
