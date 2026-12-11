// O'Hare International Airport, international arrivals, afternoon:
// passport control (CBP booths) → baggage carousel → customs → glass doors out to the taxi stand.
import * as THREE from 'three';
import { bench, box, car, cyl, glass, glow, ground, group, lampPost, mat, paint, pottedPlant, sign, signText, suitcase, tree } from '../../kit';
import { Builder, type Place } from '../../place';

const WALL = 0xe7e5e4;
const STEEL = 0x64748b;
const NAVY = '#1e3a8a';
const FONT = '"Segoe UI","Helvetica Neue",Arial,sans-serif';

function hangingSign(b: Builder, x: number, z: number, w: number, title: string, sub: string, bg: string, y = 3.0, fg = '#ffffff') {
  b.add(sign(w, 0.8, [{ text: title, size: 0.42, color: fg }, { text: sub, size: 0.24, weight: 600, color: fg }], bg, { x, y, z }));
  for (const dx of [-w / 2 + 0.3, w / 2 - 0.3]) b.add(box(0.04, 1.6, 0.04, STEEL, { x: x + dx, y: y + 0.8, z }));
}

function stanchions(b: Builder, x1: number, x2: number, z: number) {
  const n = Math.max(1, Math.round(Math.abs(x2 - x1) / 1.5));
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x2 - x1) * i) / n;
    b.add(cyl(0.05, 0.05, 0.95, 0x9ca3af, { x, z }, 8), cyl(0.18, 0.2, 0.05, 0x6b7280, { x, z }, 12));
    if (i < n) b.add(box(Math.abs(x2 - x1) / n, 0.07, 0.03, 0x1e3a8a, { x: x + (x2 - x1) / n / 2, y: 0.82, z, shadow: false }));
  }
}

function star6(g: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  g.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 - Math.PI / 2;
    const rr = i % 2 ? r * 0.55 : r;
    g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

/** A painted banner: the skyline at dusk, "Welcome to Chicago" and the four red stars of the city flag. */
function welcomeBanner(w: number, h: number): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * h) / w);
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, c.height);
  sky.addColorStop(0, '#1d4ed8');
  sky.addColorStop(1, '#7dd3fc');
  g.fillStyle = sky;
  g.fillRect(0, 0, c.width, c.height);
  // skyline silhouettes (a tall black tower with two antennas, a tapered one, many boxes)
  g.fillStyle = '#1e293b';
  const base = c.height;
  let x = 0;
  const rnd = (i: number) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
  for (let i = 0; x < c.width; i++) {
    const bw = 30 + rnd(i) * 40;
    const bh = 40 + rnd(i + 7) * 70;
    g.fillRect(x, base - bh, bw - 4, bh);
    x += bw;
  }
  g.fillRect(700, base - 190, 70, 190); // the tall black tower
  g.fillRect(712, base - 230, 5, 40);
  g.fillRect(752, base - 230, 5, 40);
  g.beginPath(); // tapered tower
  g.moveTo(170, base);
  g.lineTo(186, base - 165);
  g.lineTo(234, base - 165);
  g.lineTo(250, base);
  g.fill();
  g.fillRect(196, base - 200, 4, 35);
  g.fillRect(220, base - 200, 4, 35);
  g.fillStyle = '#fde68a';
  for (let i = 0; i < 160; i++) g.fillRect(rnd(i * 3) * c.width, base - rnd(i * 5) * 100, 4, 5);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  g.font = `800 ${c.height * 0.3}px ${FONT}`;
  g.fillText(signText('Welcome to Chicago'), c.width / 2, c.height * 0.26);
  g.fillStyle = '#ef4444';
  for (let i = 0; i < 4; i++) star6(g, c.width / 2 + (i - 1.5) * 52, c.height * 0.52, 18);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}

/** The Stars and Stripes, flat on a wall facing +z. */
function usFlag(w: number, h: number): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 380;
  c.height = 200;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 13; i++) {
    g.fillStyle = i % 2 ? '#ffffff' : '#b91c1c';
    g.fillRect(0, (i * 200) / 13, 380, 200 / 13 + 1);
  }
  g.fillStyle = '#1e3a8a';
  g.fillRect(0, 0, 152, 108);
  g.fillStyle = '#ffffff';
  for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) g.fillRect(10 + k * 25 + (r % 2) * 12, 6 + r * 11.2, 4, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
}

/** A yellow Chicago cab with a checker stripe and a roof light, nose toward +z. */
function taxi(p: { x: number; z: number; ry?: number }): THREE.Group {
  const g = car(0xfbbf24, { x: p.x, z: p.z, ry: p.ry });
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#111111' : '#fafafa';
      ctx.fillRect(i * 8, j * 8, 8, 8);
    }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const checker = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  for (const s of [-1, 1]) {
    const band = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.16), checker);
    band.position.set(0.861 * s, 0.6, 0);
    band.rotation.y = (s * Math.PI) / 2;
    g.add(band);
  }
  // roof light: a lit box along the car with TAXI on both sides
  g.add(box(0.26, 0.24, 0.8, glow(0xfde68a, 0.6), { y: 1.44, z: -0.25, round: 0.05 }));
  for (const s of [-1, 1]) {
    const t = sign(0.7, 0.18, [{ text: 'TAXI', size: 0.85, color: '#111827' }], '#fde047');
    t.position.set(0.14 * s, 1.47, -0.25);
    t.rotation.y = (s * Math.PI) / 2;
    g.add(t);
  }
  const roofBand = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.14), checker);
  roofBand.rotation.x = -Math.PI / 2;
  roofBand.rotation.z = Math.PI / 2;
  roofBand.position.set(0, 1.465, -0.25);
  for (const s of [-1, 1]) {
    const edge = roofBand.clone();
    edge.position.x = 0.62 * s;
    g.add(edge);
  }
  return g;
}

/** A luggage cart with a couple of bags on it, handle toward -x. */
function luggageCart(p: { x: number; z: number; ry?: number }, bags: number[]): THREE.Group {
  const g = group({ x: p.x, z: p.z, ry: p.ry });
  g.add(box(1.1, 0.06, 0.6, 0x9ca3af, { y: 0.22 }), box(0.06, 0.9, 0.6, 0x9ca3af, { x: -0.55, y: 0.22 }));
  g.add(box(0.06, 0.06, 0.66, 0x1e3a8a, { x: -0.62, y: 1.1 }));
  for (const [x, z] of [[-0.45, -0.25], [-0.45, 0.25], [0.45, -0.25], [0.45, 0.25]] as const) g.add(cyl(0.09, 0.09, 0.06, 0x111827, { x, y: 0.03, z }, 10));
  bags.forEach((c, i) => {
    const s = suitcase(c, { x: -0.1 + i * 0.45, y: 0.25 });
    s.rotation.z = i ? 0 : -0.05;
    g.add(s);
  });
  return g;
}

export function buildOhareArrival(): Place {
  const b = new Builder();

  // outside: asphalt everywhere, the terminal floor, the curb and the road on the right
  b.add(ground(240, 240, '#8b9099', { y: -0.03 }));
  b.add(ground(31, 21.4, '#eceae6', { x: -2.5, z: -1.3 }, { size: 1.5, line: '#d6d2cb', jitter: 0.03 }));
  b.add(ground(5.6, 30, '#cfccc6', { x: 15.8, z: -1 }, { size: 1, line: '#b5b0a8' }));
  b.add(box(0.3, 0.16, 30, 0xd4d4d8, { x: 18.65, z: -1 })); // curb
  b.add(ground(14, 60, '#4b5058', { x: 25.8, z: -1 }));
  for (let z = -14; z < 14; z += 3.2) b.add(paint(0.12, 1.6, { x: 22.6, z }), paint(0.12, 1.6, { x: 26.6, z }));
  b.add(paint(0.14, 30, { x: 19.2, z: -1 }, 0xfacc15));
  // across the road: the parking garage and a few trees
  b.add(box(10, 7, 26, 0xb6b2aa, { x: 37, z: -4 }));
  for (let y = 1.6; y < 7; y += 2.3) b.add(box(0.1, 1.1, 25, mat(0x374151), { x: 31.96, y, z: -4 }));
  b.add(sign(4, 0.9, [{ text: 'Parking  P', size: 0.5 }], '#1d4ed8', { x: 31.6, y: 5.6, z: 9.2 }));
  for (const z of [-12, -6, 0, 6]) b.add(tree({ x: 30.4, z }, 1.1));

  // back wall with high windows, the welcome banner, the flag and the arrivals board
  b.block(box(31, 5, 0.4, WALL, { x: -2.5, z: -12.2 }), -2.5, -12.2, 31, 0.6);
  b.add(box(31, 1.2, 0.1, glass(0xbfdbfe, 0.6), { x: -2.5, y: 3.7, z: -11.95, shadow: false }));
  for (let x = -18; x <= 13; x += 2.5) b.add(box(0.12, 1.2, 0.14, STEEL, { x, y: 3.7, z: -11.93 }));
  const banner = welcomeBanner(8, 1.8);
  banner.position.set(-10.5, 3.3, -11.88);
  b.add(banner, box(8.2, 2.0, 0.08, 0x1e293b, { x: -10.5, y: 2.3, z: -11.95 }));
  const flagMesh = usFlag(2.2, 1.16);
  flagMesh.position.set(-16.3, 3.5, -11.9);
  b.add(flagMesh);
  b.add(sign(4.4, 1.8, [
    { text: 'ARRIVALS', size: 0.2, color: '#facc15' },
    { text: 'Seoul/Incheon      Landed', size: 0.14, weight: 600 },
    { text: 'Tokyo/Haneda       Landed', size: 0.14, weight: 600 },
    { text: 'Frankfurt          On Time', size: 0.14, weight: 600 },
    { text: 'London/Heathrow    Delayed', size: 0.14, weight: 600, color: '#fca5a5' },
  ], '#0f172a', { x: 7.2, y: 2.0, z: -11.85 }));

  // left wall
  b.block(box(0.4, 5, 21.4, WALL, { x: -18.2, z: -1.3 }), -18.2, -1.3, 0.6, 21.4);
  b.add(sign(3.4, 0.6, [{ text: '← International Arrivals', size: 0.5 }], '#334155', { x: -16.3, y: 1.6, z: -11.8 }));

  // 1. passport control: three CBP booths, officers behind the desks facing you
  b.add(sign(6.4, 0.95, [{ text: 'Passport Control', size: 0.44 }, { text: 'U.S. Citizens  ·  Visitors', size: 0.24, weight: 600 }], NAVY, { x: -10.5, y: 1.05, z: -11.8 }));
  const kinds = ['U.S. Citizens', 'Visitors', 'Visitors'];
  [-15, -11.5, -8].forEach((x, i) => {
    b.block(box(1.7, 1.1, 0.7, 0xd6dde6, { x, z: -6.4, round: 0.05 }), x, -6.4, 1.7, 0.8);
    b.add(box(1.8, 0.07, 0.86, 0x1e3a8a, { x, y: 1.1, z: -6.4 }));
    b.add(box(1.4, 0.55, 0.05, glass(0xdbeafe, 0.4), { x, y: 1.17, z: -6.1, shadow: false }));
    for (const s of [-1, 1]) b.block(box(0.08, 2.2, 1.9, 0xcbd5e1, { x: x + 0.9 * s, z: -7.1 }), x + 0.9 * s, -7.1, 0.12, 1.9);
    b.add(box(1.88, 0.12, 1.9, 0x1e3a8a, { x, y: 2.2, z: -7.1 }));
    b.add(sign(1.1, 0.34, [{ text: kinds[i], size: 0.6 }], i ? '#0f766e' : '#1d4ed8', { x: x - 0.25, y: 2.34, z: -6.18 }));
    b.add(sign(0.42, 0.34, [{ text: String(i + 1), size: 0.75 }], '#0f172a', { x: x + 0.62, y: 2.34, z: -6.12 }));
    b.add(box(0.12, 0.12, 0.12, glow(0x22c55e, 1.4), { x: x - 0.6, y: 2.32, z: -7.4, shadow: false })); // open lamp
    b.add(box(0.42, 0.3, 0.05, glow(0x93c5fd, 0.7), { x: x + 0.35, y: 1.12, z: -6.7, shadow: false })); // screen
    b.add(box(0.3, 0.04, 0.22, 0x111827, { x: x - 0.4, y: 1.17, z: -6.25, shadow: false })); // passport reader
  });
  stanchions(b, -16.6, -6.4, -4.2);
  stanchions(b, -16.6, -9.6, -2.6);
  b.add(sign(1.2, 0.5, [{ text: 'Wait here', size: 0.42 }, { text: 'for next officer', size: 0.26, weight: 600 }], '#334155', { x: -6.4, y: 0.4, z: -4.0 }));

  // 2. baggage carousel with bags going round
  hangingSign(b, 1, -9.8, 5, 'Baggage Claim', 'Carousel 7  ·  Seoul/Incheon', '#facc15', 3.1, '#111827');
  b.block(box(9, 0.45, 2.6, 0x94a3b8, { x: 1, z: -6.6, round: 0.3 }), 1, -6.6, 9.2, 2.8);
  b.add(box(9.2, 0.08, 2.8, 0x334155, { x: 1, y: 0.45, z: -6.6, round: 0.04 }));
  b.add(box(8, 0.25, 0.6, 0xcbd5e1, { x: 1, y: 0.45, z: -6.6, round: 0.1 }));
  b.add(box(1.6, 1.8, 1.2, 0x64748b, { x: 1, z: -8.6, round: 0.1 })); // where the bags come in
  b.add(box(1.3, 0.9, 0.05, 0x111827, { x: 1, y: 0.1, z: -7.98, shadow: false }));
  b.add(sign(1.1, 0.7, [{ text: '7', size: 0.8, color: '#facc15' }], '#0f172a', { x: 1, y: 1.9, z: -8.0 }));
  const bags = new THREE.Group();
  const colors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0x111827, 0xec4899, 0x64748b, 0x0ea5e9];
  for (const c of colors) {
    const s = suitcase(c);
    s.rotation.x = -Math.PI / 2 + 0.15;
    s.scale.setScalar(0.9);
    bags.add(s);
  }
  b.add(bags);
  b.block(luggageCart({ x: -2.6, z: -3.7, ry: 0.4 }, [0x1d4ed8, 0xf97316]), -2.6, -3.7, 1.2, 0.8);
  for (let i = 0; i < 4; i++) b.add(luggageCart({ x: -5.4 + i * 0.22, z: 6.6 }, []));
  b.solid(-5.1, 6.6, 1.8, 0.8);

  // 3. customs desk
  hangingSign(b, 9.5, -6.4, 4.2, 'Customs', 'Nothing to Declare  →  Exit', '#047857', 3.0);
  b.block(box(3, 1.05, 0.8, 0xd1fae5, { x: 9.5, z: -3.2, round: 0.08 }), 9.5, -3.2, 3, 0.8);
  b.add(box(3.2, 0.08, 1.0, 0x047857, { x: 9.5, y: 1.05, z: -3.2 }));
  b.add(box(0.6, 0.4, 0.05, glow(0x93c5fd, 0.7), { x: 10.4, y: 1.1, z: -3.5, shadow: false }));
  b.add(box(4, 1.0, 0.3, 0xa7f3d0, { x: 9.5, z: -5.6 }));
  b.solid(9.5, -5.6, 4, 0.3);
  b.add(sign(1.6, 0.4, [{ text: 'U.S. Customs and Border Protection', size: 0.5 }], NAVY, { x: 9.5, y: 1.0, z: -5.4 }));

  // right side: the glass wall, the doors and the taxi stand outside
  b.block(box(0.3, 4, 10.5, glass(0xbfe3f5, 0.35), { x: 13, z: -6.75, shadow: false }), 13, -6.75, 0.4, 10.5);
  b.block(box(0.3, 4, 5.9, glass(0xbfe3f5, 0.35), { x: 13, z: 6.45, shadow: false }), 13, 6.45, 0.4, 5.9);
  for (const z of [-12, -9.4, -6.8, -4.2, -1.5, 3.5, 6.4, 9.3]) b.add(box(0.22, 4, 0.22, STEEL, { x: 13, z }));
  b.add(box(0.35, 0.5, 21.4, STEEL, { x: 13, y: 4, z: -1.3 }));
  b.add(box(0.1, 2.6, 1.4, glass(0xd1fae5, 0.3), { x: 13, z: -0.75, shadow: false }), box(0.1, 2.6, 1.4, glass(0xd1fae5, 0.3), { x: 13, z: 2.75, shadow: false }));
  hangingSign(b, 10.6, 1.8, 4.6, 'Ground Transportation', 'Taxi  ·  Rideshare  ·  CTA Blue Line  →', '#111827', 3.0);
  // taxi stand
  b.add(cyl(0.06, 0.06, 3, 0x374151, { x: 16.6, z: -2.2 }, 8));
  b.add(sign(1.7, 1.0, [{ text: 'TAXI', size: 0.48, color: '#111827' }, { text: 'Taxi Stand', size: 0.24, weight: 700, color: '#111827' }], '#facc15', { x: 16.6, y: 2.2, z: -2.15 }));
  stanchions(b, 14.4, 17.6, -0.6);
  b.add(taxi({ x: 19.9, z: 4.0, ry: Math.PI }), taxi({ x: 19.9, z: -1.6, ry: Math.PI }), taxi({ x: 19.9, z: -7.2, ry: Math.PI }));
  b.solid(19.9, 4.0, 1.9, 3.9).solid(19.9, -1.6, 1.9, 3.9);
  for (const z of [-9, 9]) b.add(lampPost({ x: 18.2, z, ry: 0 }));
  for (const z of [-10, -3.5]) b.block(pottedPlant({ x: 14.0, z }), 14.0, z, 0.7, 0.7);

  // inside furniture: columns, benches, plants
  for (const [x, z] of [[-4.6, 3.4], [6, 3.4]] as const) b.block(cyl(0.42, 0.42, 5, 0xe7e5e4, { x, z }, 20), x, z, 0.84, 0.84);
  for (const x of [-1.2, 2.6]) b.block(bench({ x, z: 6.4 }, 0x1e3a8a, 3), x, 6.4, 3, 0.6);
  for (const [x, z] of [[-17.3, 8.6], [-17.3, -10.8], [12.2, 8.6], [-6.2, -10.8]] as const) b.block(pottedPlant({ x, z }), x, z, 0.7, 0.7);
  b.add(group({ x: 2.6, z: 7.3 }, suitcase(0x0ea5e9), suitcase(0xf472b6, { x: 0.5, ry: 0.3 })));

  // bags loop around the carousel
  const loop = (u: number) => {
    const L = 7.2;
    const r = 0.9;
    const per = 2 * L + 2 * Math.PI * r;
    let d = (((u % 1) + 1) % 1) * per;
    if (d < L) return [1 - L / 2 + d, -6.6 + r, 0] as const;
    d -= L;
    if (d < Math.PI * r) return [1 + L / 2 + Math.sin(d / r) * r, -6.6 + Math.cos(d / r) * r, d / r] as const;
    d -= Math.PI * r;
    if (d < L) return [1 + L / 2 - d, -6.6 - r, Math.PI] as const;
    d -= L;
    return [1 - L / 2 - Math.sin(d / r) * r, -6.6 - Math.cos(d / r) * r, Math.PI + d / r] as const;
  };

  const cbp = { shirt: 0x1e3a8a, pants: 0x1e293b, tie: 0x0f172a };
  return {
    root: b.root,
    colliders: b.colliders,
    bounds: { x1: -17.8, z1: -11.7, x2: 18.4, z2: 9.6 },
    start: { x: -10.5, z: 0.6, facing: Math.PI },
    cameraAhead: 3.5,
    spots: {
      officer: { x: -11.5, z: -7.3, facing: 0 },
      bagclaim: { x: 0.2, z: -4.3, facing: 0.5 },
      customs: { x: 9.5, z: -4.1, facing: 0 },
      taxi: { x: 17.0, z: 1.3, facing: -Math.PI / 2 },
    },
    exit: { x: 17.7, z: 4.2, r: 1.0 },
    env: {
      sky: 0xbfdcf5,
      fog: { color: 0xbfdcf5, near: 45, far: 110 },
      hemi: { sky: 0xe0f2fe, ground: 0xe7e5e4, intensity: 1.45 },
      sun: { color: 0xfff1dc, intensity: 2.4, dir: [-7, 13, 7] },
    },
    walkers: [
      { look: { ...cbp, skin: 0xffdbac, hairStyle: 'short', hair: 0x8b5a2b }, path: [[-15, -7.3]], facing: 0 },
      { look: { ...cbp, skin: 0xe0ac69, hairStyle: 'bun', hair: 0x1c1917 }, path: [[-8, -7.3]], facing: 0 },
      { look: { shirt: 0x7c3aed, pants: 0x1f2937, skin: 0xf3cfb3, hairStyle: 'long', hair: 0x2b1a12, backpack: 0x334155 }, path: [[-8, -5.3]], facing: Math.PI },
      { look: { shirt: 0x0f766e, pants: 0x334155, skin: 0x8d5524, hairStyle: 'short', hair: 0x1c1917 }, path: [[-13.5, -3.4]], facing: Math.PI, suitcase: 0x1f2937 },
      { look: { shirt: 0xdc2626, pants: 0x1e3a8a, skin: 0xffdbac, hairStyle: 'bob', hair: 0xd6a35a }, path: [[3.6, -4.4]], facing: Math.PI },
      { look: { shirt: 0x0ea5e9, pants: 0x1f2937, skin: 0xc68642, hairStyle: 'short' }, path: [[-3, -1.6], [11.5, 1.2], [11.5, 7.5], [-3, 7.5]], suitcase: 0xf97316, speed: 1.1 },
      { look: { shirt: 0xfacc15, pants: 0x334155, skin: 0xf3cfb3, hairStyle: 'spiky', hair: 0xb45309, backpack: 0x0f766e }, path: [[15.4, -10], [15.4, 8.5]], suitcase: 0x6366f1 },
    ],
    update: (t) => {
      bags.children.forEach((bag, i) => {
        const [x, z, a] = loop(t * 0.03 + i / bags.children.length);
        bag.position.set(x, 0.62, z);
        bag.rotation.z = a;
      });
    },
  };
}
