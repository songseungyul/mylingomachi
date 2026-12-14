import * as THREE from 'three';
import { box } from './kit';

const smooth = THREE.MathUtils.smoothstep;
const px = (x:number) => (x-329.35)*1.86/614.46;
const py = (y:number) => .55+(620.73-y)*1.758/614.46;

// All three photos use the same camera and 1254px atlas as the shop.
export function chefService(root: THREE.Group) {
  const loader = new THREE.TextureLoader();
  const texture = (path:string) => {
    const map = loader.load('./'+path);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  };
  const cooking = texture('chef/cook.webp');
  const empty = texture('chef/bare.webp');
  const offering = texture('chef/offer.webp');
  const dishes = texture('dishes.png');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stove = new THREE.Group();
  stove.name = 'stockpot';
  root.add(stove);

  function panel(group:THREE.Group,map:THREE.Texture,l:number,r:number,top:number,bottom:number,z:number) {
    const geo = new THREE.PlaneGeometry(px(r)-px(l),py(top)-py(bottom));
    const uv = geo.attributes.uv;
    for(let i=0;i<4;i++) uv.setXY(i,(l+(r-l)*uv.getX(i))/1254,1-(bottom+(top-bottom)*uv.getY(i))/1254);
    const mesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,toneMapped:false}));
    mesh.position.set(px((l+r)/2),py((top+bottom)/2),z);
    group.add(mesh);
    return mesh;
  }
  panel(stove,cooking,75,570,216,506,-4.096);
  // Expose the space behind the moving wrist and spoon.
  panel(stove,empty,138,213,339,439,-4.094);
  const ladle = new THREE.Group();
  ladle.name = 'ladle';
  ladle.position.set(px(176),py(374),-4.04);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.012,.009,.253,16),
    new THREE.MeshBasicMaterial({color:0xba722d}));
  handle.position.y = -.038;
  ladle.add(handle);
  stove.add(ladle);
  const apron = new THREE.Group();
  root.add(apron);
  panel(apron,empty,165,478,307,505,-4.098);
  // The reaching sleeves replace the arms tucked behind the apron.
  for (const [l,r,from,to] of [[220,265,205,222],[393,437,437,471]]) {
    const fill = panel(apron,empty,l,r,393,481,-4.096);
    const uv = fill.geometry.attributes.uv;
    for(let i=0;i<4;i++) uv.setX(i,(i%2 ? to : from)/1254);
  }
  apron.visible = false;

  // Map a curved strip from each photographed arm onto a moving shoulder,
  // elbow and grip. The fingertips move with the rim until the tray lands.
  type Row = [number,number,number,number];
  function limb(parent:THREE.Group,map:THREE.Texture,rows:Row[]) {
    const geo = new THREE.PlaneGeometry(1,1,16,rows.length-1);
    const {position,uv} = geo.attributes;
    const mesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,toneMapped:false,side:THREE.DoubleSide}));
    mesh.frustumCulled = false;
    parent.add(mesh);
    for(let i=0;i<position.count;i++) {
      const [y,l,r] = rows[Math.floor(i/17)];
      uv.setXY(i,(l+(r-l)*(i%17)/16)/1254,1-y/1254);
    }
    return (dx:number,dy:number,dz:number,bend:number) => {
      for(let i=0;i<position.count;i++) {
        const [y,l,r,w] = rows[Math.floor(i/17)];
        const u = (i%17)/16;
        const radius = Math.min(.054,(r-l)*.0012);
        const arc = 4*w*(1-w);
        position.setXYZ(i,px(l+(r-l)*u)+dx*w,py(y)+dy*w-bend*arc,
          -4.09+dz*w+radius*Math.sqrt(4*u*(1-u)));
      }
      position.needsUpdate = true;
    };
  }
  const stir = limb(stove,cooking,[[347,217,220,0],[353,167,221,.62],[359,162,222,.84],
    [370,160,226,.92],[380,161,233,.95],[388,165,196,1],[392,175,186,1]]);
  const hands = new THREE.Group();
  hands.name = 'serving-hands';
  root.add(hands);
  const left = limb(hands,offering,[[331,255,264,0],[343,240,276,.04],[359,224,268,.15],
    [376,212,257,.28],[395,198,242,.55],[410,191,224,.78],[423,184,217,.94],
    [436,179,213,1],[444,180,210,1],[453,184,195,1],[466,190,194,1]]);
  const right = limb(hands,offering,[[331,394,403,0],[343,383,418,.04],[359,389,435,.15],
    [376,399,447,.28],[395,415,460,.55],[410,433,465,.78],[423,439,472,.94],
    [436,441,477,1],[444,445,475,1],[453,461,472,1],[466,462,466,1]]);

  const tray = new THREE.Group();
  tray.name = 'meal-tray';
  root.add(tray);
  const lacquer = new THREE.MeshStandardMaterial({color:0x78311e,roughness:.34,emissive:0x250b05});
  tray.add(box(.72,.022,.35,lacquer,{round:.009}));
  for(const sign of [-1,1]) {
    tray.add(box(.72,.023,.01,lacquer,{y:.02,z:sign*.17,round:.004}),
      box(.01,.023,.34,lacquer,{x:sign*.355,y:.02,round:.004}));
  }
  const grain = texture('ramen-bar.webp');
  const board = new THREE.PlaneGeometry(.705,.333);
  const coords = board.attributes.uv;
  for(let i=0;i<4;i++) coords.setY(i,.023+.29*coords.getY(i));
  const top = new THREE.Mesh(board,new THREE.MeshBasicMaterial({map:grain,color:0x935447,toneMapped:false}));
  top.rotation.x = -Math.PI/2;
  top.position.y = .023;
  tray.add(top);
  const shade = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v; void main(){gl_FragColor=vec4(.02,.005,.003,.8*(1.-smoothstep(.19,.5,length(v-.5))));}',
  });
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1.22,.64),shade);
  contact.rotation.x = -Math.PI/2;
  contact.position.set(0,.8058,-3.485);
  contact.visible = false;
  root.add(contact);
  const food = Array.from({length:4},()=>{
    const item = new THREE.Mesh(new THREE.PlaneGeometry(1,1),
      new THREE.MeshBasicMaterial({map:dishes,alphaTest:.35,toneMapped:false,color:0xffebd5}));
    item.rotation.x = -.57;
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1,.59),shade);
    shadow.rotation.x = -Math.PI/2;
    tray.add(item,shadow);
    return {item,shadow};
  });
  let started:number | undefined;
  let complete:(()=>void) | undefined;
  let idle = true;
  let placed = false;
  tray.visible = hands.visible = false;
  function clear() {
    started = undefined;
    complete = undefined;
    placed = false;
    contact.visible = tray.visible = hands.visible = apron.visible = false;
  }
  function serve(counts:number[],done:()=>void) {
    clear();
    const order = counts.flatMap((n,i)=>Array(n).fill(i));
    const spacing = Math.min(.276,.67/order.length);
    food.forEach(({item,shadow},i)=>{
      shadow.visible = item.visible = i<order.length;
      if (!item.visible) return;
      const id = order[i];
      const uv = item.geometry.attributes.uv;
      for(let j=0;j<4;j++) uv.setXY(j,(id%3+(j%2))/3,1-(Math.floor(id/3)+Math.floor(j/2))/2);
      uv.needsUpdate = true;
      item.scale.setScalar(spacing);
      const base = id===2 ? .31 : .385;
      item.position.set((i-(order.length-1)/2)*spacing,.024+spacing*base,.012);
      shadow.scale.setScalar(spacing);
      shadow.position.set(item.position.x,.024,.012+spacing*base*.61);
    });
    complete = done;
    started = performance.now();
  }
  // Blend the turn toward the door without interrupting the welcome clip.
  const potMaterials:THREE.Material[] = [];
  let wasCooking = true;
  let changedAt = -1;
  stove.children.forEach((part,index)=>{
    part.traverse(mesh=>{
      if (!(mesh instanceof THREE.Mesh)) return;
      mesh.material.transparent = true;
      mesh.material.depthWrite = false;
      mesh.renderOrder = 2+index;
      potMaterials.push(mesh.material);
    });
  });
  function update(t:number) {
    const elapsed = started===undefined ? -1 : reduced.matches ? 6 : (performance.now()-started)/1000;
    const atStove = idle || (elapsed>=0 && elapsed<2.65);
    if (atStove !== wasCooking) {
      changedAt = t;
      wasCooking = atStove;
    }
    const blend = reduced.matches ? 1 : smooth(t-changedAt,0,.24);
    const opacity = atStove ? blend : 1-blend;
    stove.visible = opacity>0;
    for (const material of potMaterials) material.opacity = opacity;
    if(stove.visible) {
      const angle = reduced.matches ? 0 : t*3.7;
      const dx = -.031+.032*Math.sin(angle), dy = .011*Math.sin(2*angle);
      ladle.position.set(px(176)+dx,py(374)+dy,-4.048+.012*Math.cos(angle));
      ladle.rotation.z = -.40+.13*Math.cos(angle);
      stir(dx,dy,ladle.position.z+4.09,0);
    }
    if(elapsed<0 || placed) return;
    const reach = smooth(elapsed,2.65,3.96);
    const lower = smooth(elapsed,3.65,4.36);
    const release = smooth(elapsed,4.39,4.78);
    const back = smooth(elapsed,4.58,5.32);
    const y = 1.015+.076*Math.sin(Math.PI*reach)-.209*lower;
    const z = -3.89+.405*reach;
    tray.position.set(0,y,z);
    tray.visible = elapsed>=2.65;
    contact.visible = lower>.85;
    hands.visible = apron.visible = tray.visible && elapsed<5.32;
    const dy = y+.044-py(436)+.29*back+.061*release;
    const dz = z+4.09-.49*back;
    const spread = -.031+.075*release-.20*back;
    left(-spread,dy,dz,.046);
    right(spread,dy,dz,.046);
    if(elapsed>=5.32) {
      placed = true;
      const done = complete;
      complete = undefined;
      done?.();
    }
  }
  return {
    update, serve, clear,
    idle(value:boolean) { idle = value; },
    get cooking() { return stove.visible && potMaterials[0].opacity===1; },
    get delivering() { return hands.visible; },
    eat(index:number) { if(food[index]) food[index].shadow.visible = food[index].item.visible = false; },
  };
}
