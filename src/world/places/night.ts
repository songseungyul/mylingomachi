import * as THREE from 'three';
import { restaurant } from './arrival';
import { addGuests } from './guests';
import { ramenShop } from './ramen';
import { drizzle } from './drizzle';
import { createChef } from '../chef';
import { box, wires } from '../kit';
import { Builder, type Place } from '../place';

// Billowing wisps above the stock pot and bowls, in front of the shop.
function steam() {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { clock: { value: 0 } },
    vertexShader: `
      varying vec2 st;
      void main() {
        st = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform float clock;
      void main() {
        float y = st.y, t = clock;
        float w = 0.;
        for (int i = 0; i < 4; ++i) {
          float n = float(i);
          float phase = 9.*y - 2.*t + 1.7*n;
          float x = st.x - .33 - .11*n + (.025+.07*y)*sin(phase) + .035*sin(3.*phase+t);
          w += exp(-pow(abs(x)/(.04+.11*y), 2.)) * (.7+.3*cos(phase*1.7));
        }
        float alpha = smoothstep(0., .13, y) * (1.-smoothstep(.16, 1., y)) * .105 * w;
        gl_FragColor = vec4(1., .94, .84, alpha);
      }`,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  return plane;
}

export function buildNight(): Place {
  const b = new Builder();
  const loader = new THREE.TextureLoader();
  const atlas = loader.load('./tenjin.png');
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 8;
  const stone = loader.load('./paving.png');
  stone.colorSpace = THREE.SRGBColorSpace;
  stone.wrapT = THREE.MirroredRepeatWrapping;
  stone.repeat.y = 4;
  stone.anisotropy = 8;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 18),
    new THREE.MeshBasicMaterial({ map: stone, toneMapped: false }));
  road.rotation.x = -Math.PI / 2;
  road.position.z = 4;
  b.add(road);

  // The atlas contains the counter, two shop fronts and the view past the exit.
  function facade(tile: number, x: number, z: number, w: number, h: number, angle: number, parent = b.root) {
    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (tile % 2) * 0.5 + 0.005 + uv.getX(i) * 0.49,
        (tile < 2 ? 0.5 : 0) + 0.005 + uv.getY(i) * 0.49);
    }
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: atlas, toneMapped: false }));
    mesh.position.set(x, h / 2, z);
    mesh.rotation.y = angle;
    parent.add(mesh);
  }

  const timber = 0x39241c;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = -2.75 + i * 4.5;
      // Leave an actual passage between the last shop and the restaurant.
      const passage = side === 1 && i === 3;
      if (passage) {
        facade(3, 4.3, 11.86, 2.3, 4.9, -Math.PI / 2);
        b.add(box(2.4, .05, 2.36, 0x332d31, {x:3.34,y:-.05,z:11.82}));
        facade(1, 3.23, 10.68, 2.32, 4.9, 0);
      }
      facade(1 + ((i + (side > 0 ? 1 : 0)) % 2), side * 2.2, passage ? 9.34 : z, passage ? 2.69 : 4.51, 4.9, -side * Math.PI / 2);
      b.add(box(0.12, 4.95, 0.13, timber, { x: side * 2.14, z: z - 2.25 }),
        box(0.38, 0.09, 4.5, 0x171622, { x: side * 2.04, y: 4.85, z }),
        box(0.28, 0.09, passage ? 2.68 : 4.5, 0x474044, { x: side * 2.08, z: passage ? 9.34 : z }));
    }
    b.add(wires([new THREE.Vector3(side, 5.2, -5), new THREE.Vector3(side, 5, 4), new THREE.Vector3(side, 5.4, 13)]));
  }
  const shopDoor = ramenShop(b);
  const animateGuests = addGuests(b);
  const updateEntrance = restaurant(b.root, atlas);
  const sidePaving = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.36), road.material);
  sidePaving.rotation.x = -Math.PI / 2;
  sidePaving.position.set(3.46, .001, 11.83);
  b.add(sidePaving);
  facade(3, 0, -4.98, 4.42, 5.1, 0);
  // Keep the video, photo and pot steam in one coordinate system. Scale
  // around the back wall so the counter is at .94 m and eyes at 1.55 m.
  const kitchen = new THREE.Group();
  kitchen.scale.setScalar(.6);
  kitchen.position.set(0, .55, -4.1 * (1 - kitchen.scale.z));
  facade(0, -0.08, -4.1, 3.1, 2.93, 0, kitchen);
  b.add(kitchen);
  for (const x of [-1.44, 1.44]) {
    const lamp = new THREE.PointLight(0xffc082, 4, 3);
    lamp.position.set(x, 2.09, -2.48);
    b.add(lamp);
  }
  for (const z of [-3.55, 1, 6]) {
    const light = new THREE.PointLight(0xffaa60, 5, 6);
    light.position.set(0, 2.6, z);
    b.add(light);
  }
  const portrait = createChef(kitchen,b.root);
  const weather = drizzle(b.root, atlas);
  const wisps = [
    [-1.19, .86, -2.42, .32], [-1.19, .86, -3.13, .32],
    [-.99, 1.03, -4.065, .68], [-.24, .81, -4.065, .44], [.29, .82, -4.065, .55],
  ].map(([x, y, z, h]) => {
    const mist = steam();
    mist.scale.set(h * 0.73, h, 1);
    mist.position.set(x, y + h / 2, z);
    if (z < -4) kitchen.add(mist);
    else b.add(mist);
    return mist;
  });
  return {
    shopDoor, updateEntrance,
    update(t) {
      weather(t);
      animateGuests(t);
      portrait.update(t);
      wisps.forEach((mist, i) => { mist.material.uniforms.clock.value = t + 4 * i; });
    },
    portrait,
    firstPerson: true, picturedNpcs: ['chef'], root: b.root, colliders: b.colliders,
    bounds: { x1: -1.96, x2: 1.96, z1: -2.88, z2: 10.8 },
    start: { x: 0, z: 5.45 }, spots: { chef: { x: 0, z: -4.1 } },
    exit: { x: 0.95, z: 9.6, r: 1.3 },
    walkers: [],
    env: {
      sky: 0x12284a, fog: { color: 0x1e253e, near: 8, far: 26 },
      hemi: { sky: 0xb9caff, ground: 0xbc8272, intensity: 1.15 },
      sun: { color: 0xffe5cb, intensity: 0.84, dir: [2, 10, 4] },
    },
  };
}
