// The town you walk around in. Everything is drawn with code (no image
// files yet), so the look is simple and there are no asset licences to track.
import * as Phaser from 'phaser';
import { type Building, type Npc, START, TILE, WORLD_H, WORLD_W, buildings, npcs } from './town';

const SPEED = 190;
const TALK_RANGE = 64;
const JA_FONT = '"Hiragino Sans","Yu Gothic","Meiryo","Noto Sans JP",sans-serif';
const KO_FONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';

/** Callbacks from the town to the page (HUD and conversation window). */
export interface TownHooks {
  isDone(npc: Npc): boolean;
  /** The nearest person you can talk to changed (null: nobody in reach). */
  onNear(npc: Npc | null): void;
  onTalk(npc: Npc): void;
}

interface NpcView {
  npc: Npc;
  sprite: Phaser.GameObjects.Image;
  badge: Phaser.GameObjects.Text;
}

export class TownScene extends Phaser.Scene {
  private hooks!: TownHooks;
  private player!: Phaser.Physics.Arcade.Sprite;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private views: NpcView[] = [];
  private near: NpcView | null = null;
  private prompt!: Phaser.GameObjects.Container;
  private target: Phaser.Math.Vector2 | null = null;
  private talking = false;

  constructor() {
    super('town');
  }

  init(data: { hooks: TownHooks }) {
    this.hooks = data.hooks;
  }

  create() {
    const width = WORLD_W * TILE;
    const height = WORLD_H * TILE;
    this.physics.world.setBounds(0, 0, width, height);
    this.makeTextures();
    this.drawGround(width, height);

    const walls = this.physics.add.staticGroup();
    for (const b of buildings) this.drawBuilding(b, walls);
    this.drawDecor(walls);

    this.player = this.physics.add.sprite(START.x * TILE, START.y * TILE, 'player');
    this.player.setCollideWorldBounds(true).setDepth(START.y * TILE);
    // collide with the feet only, so you can walk close to things
    this.player.body!.setSize(18, 12).setOffset(5, 26);
    this.physics.add.collider(this.player, walls);

    for (const npc of npcs) this.views.push(this.addNpc(npc, walls));

    this.prompt = this.makePrompt();
    this.cameras.main.setBounds(0, 0, width, height).startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setBackgroundColor('#86c06c');

    const kb = this.input.keyboard!;
    this.keys = {
      up: kb.addKey('UP'), down: kb.addKey('DOWN'), left: kb.addKey('LEFT'), right: kb.addKey('RIGHT'),
      w: kb.addKey('W'), a: kb.addKey('A'), s: kb.addKey('S'), d: kb.addKey('D'),
    };
    // react to the key press itself: a quick tap can fall between two frames
    kb.on('keydown-SPACE', () => this.talk());
    kb.on('keydown-E', () => this.talk());
    // tap or click: walk there; tap a person in reach: talk to them
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.talking) return;
      const hit = this.views.find((v) => v.sprite.getBounds().contains(p.worldX, p.worldY));
      if (hit && hit === this.near) return this.talk();
      this.target = new Phaser.Math.Vector2(p.worldX, p.worldY);
    });
  }

  /** Called by the page when the conversation window closes. */
  endTalk() {
    this.talking = false;
    for (const v of this.views) this.updateBadge(v);
    this.input.keyboard!.resetKeys();
  }

  /** Starts a conversation with the person in reach (keyboard, tap or HUD button). */
  talk() {
    if (this.talking || !this.near) return;
    this.talking = true;
    this.target = null;
    this.player.setVelocity(0, 0);
    this.hooks.onTalk(this.near.npc);
  }

  update() {
    if (this.talking) return;
    const k = this.keys;
    let vx = (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
    let vy = (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0);
    if (vx || vy) {
      this.target = null;
    } else if (this.target) {
      const dx = this.target.x - this.player.x;
      const dy = this.target.y - this.player.y;
      if (Math.hypot(dx, dy) < 6) this.target = null;
      else [vx, vy] = [dx, dy];
    }
    const v = new Phaser.Math.Vector2(vx, vy);
    if (v.lengthSq() > 0) v.normalize().scale(SPEED);
    this.player.setVelocity(v.x, v.y);
    if (v.x) this.player.setFlipX(v.x < 0);
    this.player.setDepth(this.player.y);
    // stop walking into a wall forever when the tap target is unreachable
    if (this.target && this.player.body!.blocked.none === false) this.target = null;

    this.updateNear();
  }

  private updateNear() {
    let best: NpcView | null = null;
    let bestDistance = TALK_RANGE;
    for (const v of this.views) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, v.sprite.x, v.sprite.y);
      if (d < bestDistance) [best, bestDistance] = [v, d];
    }
    if (best === this.near) return;
    this.near = best;
    this.prompt.setVisible(!!best);
    if (best) this.prompt.setPosition(best.sprite.x, best.sprite.y - 58);
    this.hooks.onNear(best?.npc ?? null);
  }

  // ───────────────────────── drawing ─────────────────────────

  private makeTextures() {
    const g = this.add.graphics();
    const person = (key: string, shirt: number, hair: number) => {
      g.clear();
      g.fillStyle(0x000000, 0.18).fillEllipse(14, 36, 22, 7);
      g.fillStyle(shirt).fillRoundedRect(5, 17, 18, 16, 6);
      g.fillStyle(0x374151).fillRect(8, 31, 5, 6).fillRect(15, 31, 5, 6);
      g.fillStyle(0xffe0bd).fillCircle(14, 11, 9);
      g.fillStyle(hair).fillEllipse(14, 5, 19, 10);
      g.fillStyle(0x1f2937).fillCircle(10.5, 12, 1.4).fillCircle(17.5, 12, 1.4);
      g.generateTexture(key, 28, 40);
    };
    person('player', 0xf59e0b, 0x3f2a1d);
    for (const npc of npcs) person(`npc-${npc.id}`, npc.color, 0x111827);

    g.clear();
    g.fillStyle(0x3f6212).fillRect(13, 26, 6, 12);
    g.fillStyle(0x15803d).fillCircle(16, 16, 14);
    g.fillStyle(0x22c55e, 0.5).fillCircle(12, 11, 7);
    g.generateTexture('tree', 32, 40);

    g.clear();
    g.fillStyle(0xdc2626).fillRoundedRect(0, 0, 26, 40, 3);
    g.fillStyle(0xf8fafc).fillRect(3, 4, 20, 18);
    g.fillStyle(0x0ea5e9).fillRect(5, 6, 4, 6).fillRect(11, 6, 4, 6).fillRect(17, 6, 4, 6);
    g.fillStyle(0x1f2937).fillRect(5, 28, 16, 6);
    g.generateTexture('vending', 26, 40);
    g.destroy();
  }

  private drawGround(width: number, height: number) {
    const g = this.add.graphics().setDepth(-10);
    g.fillStyle(0x86c06c).fillRect(0, 0, width, height);
    // north pavement and the station square
    g.fillStyle(0xd6d3d1).fillRect(0, 7 * TILE, width, 5 * TILE);
    // road with lane markings and a crossing
    g.fillStyle(0x4b5563).fillRect(0, 12 * TILE, width, 4 * TILE);
    g.fillStyle(0xf8fafc);
    for (let x = 0; x < width; x += 64) g.fillRect(x, 14 * TILE - 2, 32, 4);
    g.fillStyle(0x4b5563).fillRect(19 * TILE, 13 * TILE, 6 * TILE, 2 * TILE);
    g.fillStyle(0xf8fafc);
    for (let x = 19 * TILE + 4; x < 25 * TILE; x += 24) g.fillRect(x, 12 * TILE + 6, 14, 4 * TILE - 12);
    // south pavement
    g.fillStyle(0xd6d3d1).fillRect(0, 16 * TILE, width, 4 * TILE);
    // paving lines
    g.lineStyle(1, 0xa8a29e, 0.5);
    for (let x = 0; x < width; x += TILE) {
      g.lineBetween(x, 7 * TILE, x, 12 * TILE);
      g.lineBetween(x, 16 * TILE, x, 20 * TILE);
    }
    g.fillStyle(0x9ca3af).fillRect(0, 12 * TILE - 4, width, 4).fillRect(0, 16 * TILE, width, 4);
  }

  private drawBuilding(b: Building, walls: Phaser.Physics.Arcade.StaticGroup) {
    const x = b.x * TILE;
    const y = b.y * TILE;
    const w = b.w * TILE;
    const h = b.h * TILE;
    const g = this.add.graphics().setDepth(y + h - 1);
    g.fillStyle(0x000000, 0.15).fillRect(x + 6, y + 8, w, h);
    g.fillStyle(b.wall).fillRect(x, y, w, h);
    g.fillStyle(b.roof).fillRect(x - 6, y - 6, w + 12, 26);
    // door on the street side, windows on the rest of the wall
    const doorX = x + w / 2 - 22;
    const windowY = b.door === 'bottom' ? y + 52 : y + h - 62;
    g.fillStyle(0x93c5fd);
    for (let wx = x + 24; wx < x + w - 40; wx += 56) {
      if (wx + 32 > doorX - 8 && wx < doorX + 52) continue; // keep clear of the door
      g.fillRect(wx, windowY, 32, 22);
    }
    const doorY = b.door === 'bottom' ? y + h - 46 : y + 26;
    g.fillStyle(0x78350f).fillRect(doorX, doorY, 44, 46);
    g.fillStyle(0xfbbf24).fillCircle(doorX + 36, doorY + 24, 3);

    // sign: big Japanese on the roof, small Korean under it
    // the Korean name hangs beside the door, so it never covers it
    const signY = b.door === 'bottom' ? y + 36 : y + 50;
    this.add
      .text(x + w / 2, y + 7, b.ja, {
        fontFamily: JA_FONT, fontSize: b.key === 'station' ? '22px' : '17px', color: '#ffffff', fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(y + h);
    this.add
      .text(b.door === 'bottom' ? x + w / 2 : doorX + 56, signY, b.ko, {
        fontFamily: KO_FONT, fontSize: '13px', color: '#1f2937', backgroundColor: '#ffffffcc', padding: { x: 6, y: 2 },
      })
      .setOrigin(b.door === 'bottom' ? 0.5 : 0, 0.5)
      .setDepth(y + h);

    const block = this.add.rectangle(x + w / 2, y + h / 2, w, h).setVisible(false);
    walls.add(block);
  }

  private drawDecor(walls: Phaser.Physics.Arcade.StaticGroup) {
    const solid = (key: string, tx: number, ty: number, bodyW: number, bodyH: number) => {
      const img = this.add.image(tx * TILE, ty * TILE, key).setOrigin(0.5, 1).setDepth(ty * TILE);
      const body = this.add.rectangle(tx * TILE, ty * TILE - bodyH / 2, bodyW, bodyH).setVisible(false);
      walls.add(body);
      return img;
    };
    for (const tx of [1, 13, 30, 43]) solid('tree', tx, 9.5, 14, 10);
    for (let tx = 1; tx < WORLD_W; tx += 3) solid('tree', tx + 0.5, 28.5, 14, 10);
    for (const ty of [21, 24]) {
      solid('tree', 1, ty, 14, 10);
      solid('tree', 20, ty, 14, 10);
      solid('tree', 25, ty, 14, 10);
    }
    solid('vending', 29.6, 8, 24, 12);
    solid('vending', 30.5, 8, 24, 12);
  }

  private addNpc(npc: Npc, walls: Phaser.Physics.Arcade.StaticGroup): NpcView {
    const x = npc.x * TILE;
    const y = npc.y * TILE;
    const sprite = this.add.image(x, y, `npc-${npc.id}`).setDepth(y);
    const body = this.add.rectangle(x, y + 12, 20, 14).setVisible(false);
    walls.add(body);
    this.add
      .text(x, y - 30, npc.name, { fontFamily: KO_FONT, fontSize: '12px', color: '#ffffff', backgroundColor: '#111827aa', padding: { x: 5, y: 2 } })
      .setOrigin(0.5, 1)
      .setDepth(10_000);
    const badge = this.add
      .text(x + 16, y - 22, '', { fontFamily: KO_FONT, fontSize: '16px', color: '#16a34a', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(10_001);
    const view = { npc, sprite, badge };
    this.updateBadge(view);
    // a gentle idle bob so people look alive
    this.tweens.add({ targets: sprite, y: y - 2, duration: 900 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return view;
  }

  private updateBadge(v: NpcView) {
    const done = this.hooks.isDone(v.npc);
    v.badge.setText(done ? '✓' : '!').setColor(done ? '#16a34a' : '#f59e0b');
  }

  private makePrompt(): Phaser.GameObjects.Container {
    const touch = this.sys.game.device.input.touch && !window.matchMedia('(pointer: fine)').matches;
    const label = this.add.text(0, 0, touch ? '눌러서 말 걸기' : 'Space · 말 걸기', { fontFamily: KO_FONT, fontSize: '13px', color: '#ffffff' }).setOrigin(0.5);
    const bg = this.add.rectangle(0, 0, label.width + 18, label.height + 10, 0x4f46e5).setStrokeStyle(2, 0xffffff);
    return this.add.container(0, 0, [bg, label]).setDepth(20_000).setVisible(false);
  }
}
