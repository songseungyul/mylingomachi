// Finding a way around things when you tap somewhere far: a grid over the
// place (cells blocked by walls, counters and people), A* search, then the
// zig-zag is straightened so you walk in natural lines.
import type { Rect } from './place';

const CELL = 0.4;

export interface Circle {
  x: number;
  z: number;
  r: number;
}

export class NavGrid {
  private readonly w: number;
  private readonly h: number;
  private readonly blocked: Uint8Array;

  constructor(
    private readonly bounds: Rect,
    colliders: Rect[],
    circles: Circle[],
    radius: number,
  ) {
    this.w = Math.ceil((bounds.x2 - bounds.x1) / CELL);
    this.h = Math.ceil((bounds.z2 - bounds.z1) / CELL);
    this.blocked = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++)
      for (let i = 0; i < this.w; i++) {
        const [x, z] = this.center(i, j);
        let hit = x < bounds.x1 + radius || x > bounds.x2 - radius || z < bounds.z1 + radius || z > bounds.z2 - radius;
        for (const c of colliders) {
          if (hit) break;
          const dx = x - Math.max(c.x1, Math.min(c.x2, x));
          const dz = z - Math.max(c.z1, Math.min(c.z2, z));
          hit = dx * dx + dz * dz < (radius + 0.04) ** 2;
        }
        for (const c of circles) {
          if (hit) break;
          hit = Math.hypot(x - c.x, z - c.z) < c.r + radius;
        }
        this.blocked[j * this.w + i] = hit ? 1 : 0;
      }
  }

  private center(i: number, j: number): [number, number] {
    return [this.bounds.x1 + (i + 0.5) * CELL, this.bounds.z1 + (j + 0.5) * CELL];
  }

  private cellOf(x: number, z: number): [number, number] {
    return [
      Math.max(0, Math.min(this.w - 1, Math.floor((x - this.bounds.x1) / CELL))),
      Math.max(0, Math.min(this.h - 1, Math.floor((z - this.bounds.z1) / CELL))),
    ];
  }

  free(x: number, z: number): boolean {
    const [i, j] = this.cellOf(x, z);
    return !this.blocked[j * this.w + i];
  }

  /** A free cell near (x, z) (the point itself if free). */
  private nearestFree(x: number, z: number): number | null {
    const [ci, cj] = this.cellOf(x, z);
    for (let r = 0; r < 8; r++)
      for (let dj = -r; dj <= r; dj++)
        for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          const i = ci + di;
          const j = cj + dj;
          if (i >= 0 && j >= 0 && i < this.w && j < this.h && !this.blocked[j * this.w + i]) return j * this.w + i;
        }
    return null;
  }

  /** Straight walk from a to b stays on free cells. */
  clear(ax: number, az: number, bx: number, bz: number): boolean {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL * 0.5));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      if (!this.free(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
    }
    return true;
  }

  /**
   * Waypoints from (sx, sz) toward (gx, gz). With [within], any free spot that
   * close to the goal will do (walking up to a person behind a counter).
   * Returns null when there is no way.
   */
  path(sx: number, sz: number, gx: number, gz: number, within = 0): [number, number][] | null {
    const start = this.nearestFree(sx, sz);
    if (start === null) return null;
    const exact = within > 0 ? null : this.nearestFree(gx, gz);
    if (within === 0 && exact === null) return null;
    const isGoal = (k: number) => {
      if (exact !== null) return k === exact;
      const [x, z] = this.center(k % this.w, Math.floor(k / this.w));
      return Math.hypot(x - gx, z - gz) <= within;
    };
    const n = this.w * this.h;
    const g = new Float32Array(n).fill(Infinity);
    const from = new Int32Array(n).fill(-1);
    const closed = new Uint8Array(n);
    const heap = new MinHeap();
    const hcost = (k: number) => {
      const [x, z] = this.center(k % this.w, Math.floor(k / this.w));
      return Math.max(0, Math.hypot(x - gx, z - gz) - within) / CELL;
    };
    g[start] = 0;
    heap.push(start, hcost(start));
    let found = -1;
    while (heap.size) {
      const k = heap.pop();
      if (closed[k]) continue;
      closed[k] = 1;
      if (isGoal(k)) {
        found = k;
        break;
      }
      const i = k % this.w;
      const j = Math.floor(k / this.w);
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = i + di;
          const nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= this.w || nj >= this.h) continue;
          const nk = nj * this.w + ni;
          if (this.blocked[nk] || closed[nk]) continue;
          // no squeezing diagonally between two blocked cells
          if (di && dj && (this.blocked[j * this.w + ni] || this.blocked[nj * this.w + i])) continue;
          const cost = g[k] + (di && dj ? Math.SQRT2 : 1);
          if (cost < g[nk]) {
            g[nk] = cost;
            from[nk] = k;
            heap.push(nk, cost + hcost(nk));
          }
        }
    }
    if (found < 0) return null;
    const cells: [number, number][] = [];
    for (let k = found; k !== -1; k = from[k]) cells.push(this.center(k % this.w, Math.floor(k / this.w)));
    cells.reverse();
    if (exact !== null && this.free(gx, gz)) cells.push([gx, gz]);
    // straighten: from each point jump to the farthest point still in sight
    const out: [number, number][] = [];
    let cx = sx;
    let cz = sz;
    let idx = 0;
    while (idx < cells.length) {
      let far = idx;
      for (let k = cells.length - 1; k > idx; k--) {
        if (this.clear(cx, cz, cells[k][0], cells[k][1])) {
          far = k;
          break;
        }
      }
      out.push(cells[far]);
      [cx, cz] = cells[far];
      idx = far + 1;
    }
    return out;
  }
}

class MinHeap {
  private keys: number[] = [];
  private pri: number[] = [];

  get size() {
    return this.keys.length;
  }

  push(key: number, p: number) {
    this.keys.push(key);
    this.pri.push(p);
    let i = this.keys.length - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (this.pri[up] <= this.pri[i]) break;
      this.swap(i, up);
      i = up;
    }
  }

  pop(): number {
    const top = this.keys[0];
    const lastK = this.keys.pop()!;
    const lastP = this.pri.pop()!;
    if (this.keys.length) {
      this.keys[0] = lastK;
      this.pri[0] = lastP;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < this.keys.length && this.pri[l] < this.pri[m]) m = l;
        if (r < this.keys.length && this.pri[r] < this.pri[m]) m = r;
        if (m === i) break;
        this.swap(i, m);
        i = m;
      }
    }
    return top;
  }

  private swap(a: number, b: number) {
    [this.keys[a], this.keys[b]] = [this.keys[b], this.keys[a]];
    [this.pri[a], this.pri[b]] = [this.pri[b], this.pri[a]];
  }
}
