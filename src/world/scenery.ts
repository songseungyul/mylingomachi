import { detailVehicle } from './vehicle';
import { furnish } from './furnish';
import * as THREE from 'three';
import type { Place } from './place';

// Rows of architectural elevations, from the top left of each 2 x 3 sheet.
const rooms: Record<string, number[]> = {
  お寿司屋さん: [1, 0, 0, 3], 喫茶店: [5, 4, 2, 2],
  まんぷく食堂: [5, 0, 3, 1], 居酒屋: [1, 3, 0, 3],
  友達の家: [4, 5, 5, 4], 同僚の家: [4, 1, 5, 4],
  'ホテル みどり': [9, 9, 7, 9], 会社: [8, 7, 7, 8],
  みどりクリニック: [10, 10, 7, 8], みどり商事: [9, 7, 7, 9],
  みどり市役所: [8, 8, 7, 8], '海辺の 食堂': [],
};

export function dressLocation(place: Place, name: string) {
  furnish(place,name);
  detailModels(place,name);
  const { x1, x2, z1, z2 } = place.bounds;
  const loader = new THREE.TextureLoader();
  const sheets = new Map<number, THREE.MeshBasicMaterial | THREE.MeshLambertMaterial>();
  function surface(tile: number, geo: THREE.BufferGeometry, mirror = false) {
    const sheet = Math.floor(tile / 6);
    if (!sheets.has(sheet)) {
      const map = loader.load('./japan/' + ['joinery', 'interiors', 'facades', 'horizon', 'fixtures', 'street'][sheet] + '.webp');
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      // Storefronts and counter fronts must take the same shadows as the
      // adjacent trim. Keep the existing indirect light in the photograph.
      const mat = sheet===3 ? new THREE.MeshBasicMaterial({map,fog:false}) :
        new THREE.MeshLambertMaterial({map});
      if (sheet!==3) mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          outgoingLight=.52*diffuseColor.rgb+.67*outgoingLight;
          #include <opaque_fragment>
        `);
      };
      if (sheet === 3 && place.env.sky < 0x808080) mat.color.set(0x9486a2);
      mat.userData.japan = true;
      sheets.set(sheet, mat);
    }
    const uv = geo.attributes.uv;
    const left = tile === 30 ? .092 : .009;
    const bottom = tile === 30 ? .04 : .014;
    const top = tile === 31 ? .61 : .986;
    for (let i = 0; i < uv.count; i++) {
      const u = mirror ? 1 - uv.getX(i) : uv.getX(i);
      uv.setXY(i, (tile % 2 + left + (1-2*left) * u) / 2,
        (2 - Math.floor(tile % 6 / 2) + bottom + (top-bottom) * uv.getY(i)) / 3);
    }
    const mesh = new THREE.Mesh(geo, sheets.get(sheet)!);
    mesh.receiveShadow=sheet!==3;
    place.root.add(mesh);
    return mesh;
  }
  function panel(tile: number, w: number, h: number, x: number, z: number, y = 0, yaw = 0, mirror = false) {
    const mesh = surface(tile, new THREE.PlaneGeometry(w, h), mirror);
    mesh.position.set(x, y + h / 2, z);
    mesh.rotation.y = yaw;
  }

  // Align each display with the front of its existing 3D cabinet.
  function counter(x:number, z:number, w:number, h:number, count:number) {
    for (let i=0; i<count; i++) panel(25,w/count,h-.04,x-w/2+(i+.5)*w/count,z,.02);
  }
  if (name === 'お寿司屋さん') {
    counter(-7.6,2.006,1.54,1,1);
    counter(.5,-2.14,12.94,1,7);
    panel(24,.5,.36,-7.9,1.756,1);
    for (let i=-2;i<=2;i++) panel(26,1,.36,.5+i,-2.64,1.06);
  }
  if (name === '喫茶店') {
    const cafeSign=place.root.children.find(g=>g instanceof THREE.Group && g.position.x===-2 && g.position.y===2.8);
    if (cafeSign) cafeSign.position.set(-2,3.12,-5.66);
    for(const x of [-7,-3]) panel(5,4,1.79,x,-5.799,1);
    counter(5.6,-3.04,6.94,1,4);
    panel(29,1.08,.68,3.4,-3.29,1.07);
    for (const x of [5.8,7]) panel(27,1.2,.5,x,-3.09,1.06);
    panel(24,.5,.3,8.4,-3.14,1.06);
  }
  if (name.endsWith('家')) panel(5,2,1.4,-2.2,-5.799,1.2);
  if (name === '居酒屋') {
    counter(-1,-1.14,13.94,1.05,8);
    for (let i=-2;i<=2;i++) panel(26,1,.245,-2+i,-1.59,1.12);
  }
  if (name === 'まんぷく食堂') {
    counter(3,-3.79,9.94,1.05,6);
    panel(24,.5,.36,-6.6,3.76,1);
    panel(0,3.2,2.4,6.4,-5.775);
  }
  if (name === '海辺の 食堂') {
    panel(24,.5,.36,7.5,3.36,1.05);
    panel(0,4.4,3.15,10.72,-2.2,0,-Math.PI/2);
  }
  if (name === '会社') {
    for (let i=0;i<4;i++) panel(7,3.6,1.8,-7.5+i*4.2,-6.28,1);
  }

  if (name === 'ホテル みどり') {
    counter(-5.6,-3.24,6.32,1,4);
    panel(24,.5,.36,-7.4,-3.44,1);
  }
  if (name === 'みどり大学') {
    for (const x of [-9.75,-3.25,3.25,9.75]) {
      for (const y of [0,3.3]) panel(32,6.5,3.3,x,-9.93,y);
    }
    panel(35,3,2.65,0,-9.91);
  }
  if (name === '湯布院') {
    panel(30,1.57,2.2,10,5.107);
    panel(30,1.37,2.2,10.807,4.4,0,Math.PI/2);
    counter(2.2,-.74,2.55,1,2);
  }
  const wall = rooms[name];
  if (wall) {
    const domestic = /家|食堂|居酒屋|寿司|喫茶/.test(name);
    const side = domestic ? 1 : /ホテル|商事/.test(name) ? 9 : 7;
    const width = x2 - x1 + .32, depth = z2 - z1 + .32;
    const rear = z1 - (/寿司|居酒屋/.test(name) ? .13 : .225);
    wall.forEach((tile, i) => panel(tile, width / 4, 3.62, x1 - .16 + (i + .5) * width / 4, rear, 0, 0, i === 2));
    for (const sign of [-1, 1]) {
      const x = sign === -1 ? x1 - .15 : x2 + .15;
      for (let i = 0; i < 3; i++) {
        const tile = i === 1 && domestic && !/居酒屋|海辺/.test(name) ? 5 : side;
        panel(tile, depth / 3, 3.65, x, rear + (i + .5) * depth / 3, 0, -sign * Math.PI / 2);
      }
    }
    // Keep the return door in front of the full-height wall.
    for (let i = 0; i < 4; i++) panel(side, width / 4, 3.65, x1 - .16 + (i + .5) * width / 4, z2 + .12, 0, Math.PI);
    if (wall.length) return;
  }
  if (name.includes('空港')) {
    panel(34,7,4.95,-17.78,-2,0,Math.PI/2);
    panel(31,3.3,1.02,4,4.46);
    for (const x of [-12,-8,-4]) {
      panel(31,1.8,1.04,x-.608,-6,0,-Math.PI/2);
      panel(31,1.6,1.03,x+.3,-7.111,0,Math.PI);
    }
    for (let i = 0; i < 4; i++) panel(6, 9, 5, -13.5 + 9 * i, -11.91);
    for (let i = 0; i < 4; i++) panel(7, 9, 5, -13.5 + 9 * i, 9.92, 0, Math.PI);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(36, 22), new THREE.MeshBasicMaterial({ color: 0xcacbcc }));
    ceiling.material.userData.japan = true;
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 5.4, -1);
    const trim = new THREE.MeshBasicMaterial({ color: 0x767c83 });
    const lamp = new THREE.MeshBasicMaterial({ color: 0xfffcf0 });
    trim.userData.japan = lamp.userData.japan = true;
    function strip(w:number, h:number, d:number, x:number, y:number, z:number, lit=false) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), lit ? lamp : trim);
      mesh.position.set(x,y,z);
      place.root.add(mesh);
    }
    for (const side of [-1,1]) {
      strip(36,.48,.18,0,5.19,-1+side*10.95);
      strip(.34,.48,22,side*17.9,5.19,-1);
    }
    for (let x=-16;x<=16;x+=4) {
      strip(.15,.22,22,x,5.31,-1);
      for (const z of [-8,-1,6]) strip(.26,.045,5.4,x+1.6,5.36,z,true);
    }
    for (const g of [...place.root.children]) {
      if (!(g instanceof THREE.Group) || g.position.y < 3 || g.children.length!==2) continue;
      const front=g.children[1];
      if (!(front instanceof THREE.Mesh) || !front.material.map?.isCanvasTexture) continue;
      const back=front.clone();
      back.rotation.y=Math.PI;
      back.position.z=-.052;
      g.add(back);
    }
    place.root.add(ceiling);
    return;
  }

  // A curved horizon beyond the playable area. Mirror alternate sections so
  // terrain meets continuously, then fade the upper edge into the sky.
  const landscape = /海辺/.test(name) ? 4 : /タワー/.test(name) ? 5 : /湯布院/.test(name) ? 1 :
    /大学|美術館|カントリー/.test(name) ? 0 : /民泊|さくら荘|レンタカー/.test(name) ? 3 : 2;
  const radius = landscape === 4 ? 28 : name.includes('カントリー') ? 78 : 47;
  for (let i = 0; i < 6; i++) {
    const geo = new THREE.CylinderGeometry(radius, radius, radius * .72, 24, 1, true, (i - .5) * Math.PI / 3, Math.PI / 3);
    geo.scale(-1, 1, 1);
    const mesh = surface(18 + landscape, geo, i % 2 === 1);
    mesh.position.y = radius * (landscape === 0 ? .28 : landscape === 4 ? .15 : .145);
    mesh.material.onBeforeCompile = shader => {
      shader.uniforms.skyTint = { value: new THREE.Color(place.env.sky) };
      shader.fragmentShader = 'uniform vec3 skyTint;\n' + shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, skyTint, .09 + .91 * smoothstep(.78, .98, fract(3. * vMapUv.y)));');
    };
  }
  if (name==='湯布院') {
    const lake=place.root.children.find(m=>m instanceof THREE.Mesh && m.geometry.type==='CircleGeometry' && m.scale.x===11);
    if (lake instanceof THREE.Mesh) {
      const water=new THREE.MeshBasicMaterial({map:sheets.get(3)!.map});
      const clock={value:0};
      water.userData.japan=true;
      water.onBeforeCompile=shader=>{
        shader.uniforms.waterTime=clock;
        shader.vertexShader='varying vec3 lakePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          lakePoint=(modelMatrix*vec4(transformed,1.)).xyz;
        `);
        shader.fragmentShader='varying vec3 lakePoint; uniform float waterTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          vec3 ray=normalize(lakePoint-cameraPosition);
          float t=waterTime;
          float wave=sin(lakePoint.z*46.+1.3*t+3.*sin(lakePoint.x*3.+t*.5))
                    +sin(lakePoint.z*71.-t*1.9+sin(4.*lakePoint.x+t));
          float azimuth=atan(ray.x,ray.z)*.95493+.5;
          float u=abs(fract(azimuth*.5)*2.-1.);
          float v=clamp(.32-ray.y*.93+wave*.019,.04,.95);
          vec3 reflected=texture2D(map,vec2(.505+.49*u,(2.+v)/3.)).rgb;
          diffuseColor.rgb=mix(vec3(.057,.116,.108),reflected,.66+.06*wave)*(.94+.07*wave);
        `);
      };
      lake.material=water;
      const tick=place.update;
      place.update=(t,dt)=>{clock.value=t;tick?.(t,dt);};
    }
  }
  if (/天神|商店街|湯布院|駅|さくら荘/.test(name)) {
    for (const obj of [...place.root.children]) {
      if (!(obj instanceof THREE.Mesh) || !obj.material.emissive?.getHex()) continue;
      const {width, height, depth} = obj.geometry.parameters;
      if (width < 3 || height < 1.6 || depth > .1) continue;
      const {x, y, z} = obj.position;
      const tile = name.includes('駅') ? 11 : name === '湯布院' ? 12 :
        name === '天神' ? (x < -7 ? 16 : x < 0 ? 12 : x < 5 ? 2 : x > 12 ? 33 : 13) :
        name.includes('商店街') ? (x < -10 ? 12 : x < -5 ? 16 : x < 0 ? 4 : x > 8 && x < 13 ? 0 : 13) : 13;
      panel(tile, width, height, x, z + depth / 2 + .006, y - height / 2);
    }
  }
  if (/天神|商店街/.test(name)) {
    for (const obj of [...place.root.children]) {
      if (!(obj instanceof THREE.Mesh) || !obj.material.transparent) continue;
      const {width, height, depth} = obj.geometry.parameters;
      if (depth === .06 && obj.position.y > 4) panel(15, width, height, obj.position.x, obj.position.z+.035, obj.position.y-height/2);
    }
  }
  if (name === 'レンタカー') {
    panel(31,4.28,1.04,0,-4.19);
    panel(8, 5, 2.8, -.5, -6.665);
    panel(7, 5, 2.8, 4.5, -6.665);
  }
  if (name.includes('カントリー')) {
    panel(5, 5, 2.8, -11.5, -6.9);
    panel(4, 5, 2.8, -6.5, -6.9);
  }
  if (name === '民泊') panel(17, 6.95, 5.45, 0, -3.17);
  if (name.includes('美術館')) panel(9, 5, 3.2, 4, -7.015);
  if (name.includes('タワー')) {
    panel(35, 3.2, 2.4, 2.2, -8.115);
    panel(31, 2.54, 1.04, -3, -6.84);
    panel(2, 3.25, 2.25, 12.4, -5.88);
  }
  if (name.includes('駅')) panel(15, 22, 3.55, -2, -6.13, 3.89);
  if (name === 'さくら荘') {
    for (const x of [-5.5, 1.5]) panel(14, 7, 5.55, x, -3.82, 2.8);
  }
}

// Two intersecting foliage planes keep a canopy visible from the side.
// Keep the source tree's footprint, scale and position in its parent.
function detailModels(place: Place, name:string) {
  let leaves: THREE.MeshLambertMaterial | undefined;
  place.root.traverse(group => {
    if (group.userData.vehicle && group.children[0] instanceof THREE.Mesh) {
      detailVehicle(group);
    }
    if (group.userData.treeSlot === undefined) return;
    if (!leaves) {
      const map = new THREE.TextureLoader().load('./japan/trees.webp');
      map.colorSpace = THREE.SRGBColorSpace;
      leaves = new THREE.MeshLambertMaterial({map, side:THREE.DoubleSide, alphaTest:.46, alphaToCoverage:true});
      leaves.userData.japan = true;
      // Soften the narrow edge of the second plane at grazing angles.
      leaves.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', `
          diffuseColor.a *= smoothstep(.08, .36, abs(dot(normalize(vNormal), normalize(vViewPosition))));
          #include <alphatest_fragment>
        `);
      };
    }
    const slot = group.userData.treeSlot;
    const h = group.userData.treeHeight;
    const edges = [2,427,687,1111,1534];
    const center = [196,562,894,1290][slot];
    const scale = h / 1000 * (slot === 1 ? 1.26 : 1.58);
    for (const child of group.children) child.visible = false;
    for (let side=0;side<2;side++) {
      const geo = new THREE.PlaneGeometry(1,h,1,8);
      const {position,uv} = geo.attributes;
      for (let i=0;i<uv.count;i++) {
        const right = uv.getX(i), v = uv.getY(i);
        const edge = slot + right;
        const inset = edge===0 || edge===4 ? 0 : v<.4 ? 36 : 10;
        const px = edges[edge] + (right ? -inset : inset);
        position.setX(i,(px-center)*scale);
        uv.setXY(i,px/1536,.025+.975*v);
      }
      const foliage = new THREE.Mesh(geo,leaves);
      foliage.position.y = h/2;
      foliage.rotation.y = side * Math.PI/2 + Math.sin(group.position.x)*.38;
      foliage.castShadow = true;
      group.add(foliage);
    }
  });

  // Stagger two rows outside the play area, leaving the mountain and road
  // sight lines open. Share a single alpha-tested draw across the tree line.
  if (leaves && /湯布院|レンタカー|大学|カントリー/.test(name)) {
    const geo=new THREE.PlaneGeometry(1,1);
    const uv=geo.attributes.uv;
    for(let i=0;i<4;i++) uv.setXY(i,(3+uv.getX(i)*411)/1536,.06+.93*uv.getY(i));
    const poses:THREE.Matrix4[]=[];
    const b=place.bounds;
    for(let i=0;i<136;i++) {
      const a=i*2.39996;
      const radius=1.29+.26*Math.sin(i*31.37)**2;
      const x=Math.sin(a)*Math.max(18,b.x2)*radius;
      const z=Math.cos(a)*Math.max(13,b.z2)*radius;
      if(name==='湯布院' && z< -6 && x<4 || name==='レンタカー' && z>9 && z<16) continue;
      const h=2.5+4.2*Math.sin(i*41.63)**2;
      poses.push(new THREE.Matrix4().makeRotationY(a+Math.PI).scale(new THREE.Vector3(h*.63,h,1)).setPosition(x,h*.47,z));
    }
    const trees=new THREE.InstancedMesh(geo,leaves,poses.length);
    poses.forEach((m,i)=>trees.setMatrixAt(i,m));
    place.root.add(trees);
  }
}
