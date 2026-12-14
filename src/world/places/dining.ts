import * as THREE from 'three';
import { box, cyl, mat } from '../kit';
import type { Builder } from '../place';

// Leave the centre of the restaurant free all the way from the door to the chef.
export function diningRoom(b: Builder, wood: THREE.Texture) {
  const loader = new THREE.TextureLoader();
  const dishes = loader.load('./dishes.png');
  dishes.colorSpace = THREE.SRGBColorSpace;
  dishes.anisotropy = 4;
  const top = .755;
  const oak = new THREE.MeshStandardMaterial({map:wood, vertexColors:true, roughness:.44, color:0xffe3cb, emissiveMap:wood, emissive:0x644832});
  const metal = mat(0x201918, {metal:.25,rough:.4});
  const ivory = mat(0xfff0d7, {rough:.38});
  const shadow = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v; void main(){gl_FragColor=vec4(.04,.013,.006,.68*(1.-smoothstep(.15,.5,length(v-.5))));}`,
  });

  function shade(x:number,y:number,z:number,w:number,d:number) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,d),shadow);
    mesh.rotation.x = -Math.PI/2;
    mesh.position.set(x,y+.002,z);
    b.add(mesh);
  }

  function plank(x:number, y:number, z:number, w:number, h:number, d:number) {
    const board = box(w,h,d,oak,{x,y,z,round:.014,shadow:false});
    const {uv, position, normal} = board.geometry.attributes;
    const tones = new THREE.BufferAttribute(new Float32Array(uv.count*3),3);
    const point = new THREE.Vector3();
    for (let i=0; i<uv.count; i++) {
      point.fromBufferAttribute(position,i);
      // Grain follows the long edge; the apron receives less overhead light.
      const along = d>w ? point.z/d : point.x/w;
      const across = d>w ? point.x/w : point.z/d;
      uv.setXY(i,.5+along*.96,.17+across*.30);
      const light = .32 + .62*Math.max(0,normal.getY(i));
      const tone = light * (1 - .94*along*along - .7*across*across);
      tones.setXYZ(i,tone,tone,tone);
    }
    board.geometry.setAttribute('color',tones);
    b.add(board);
  }

  plank(-.048,.89,-3.955,1.98,.055,.3);

  // A low counter and stool at the end of the clear central aisle.
  plank(0,.74,-3.49,1.46,.065,.66);
  plank(0,.04,-3.69,1.34,.70,.12);
  shade(0,.014,-2.75,.8,.76);
  b.add(cyl(.17,.19,.035,metal,{z:-2.75},32),
    cyl(.032,.055,.42,metal,{y:.035,z:-2.75},24),
    cyl(.185,.174,.064,mat(0x59221a,{rough:.48}),{y:.455,z:-2.75},40));
  b.solid(0,-3.49,1.46,.66);

  function bowl(x:number,z:number) {
    shade(x,top,z,.38,.37);
    const profile = [[.065,0],[.07,.016],[.097,.039],[.129,.102],[.128,.109],[.121,.109],[.116,.093]];
    const vessel = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),36),ivory);
    vessel.position.set(x,top,z);
    b.add(vessel,cyl(.128,.128,.006,0x233658,{x,y:top+.098,z},36));
    const soup = new THREE.CircleGeometry(.118,36);
    const uv = soup.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,.042+.246*uv.getX(i),.664+.237*uv.getY(i));
    const surface = new THREE.Mesh(soup,new THREE.MeshBasicMaterial({map:dishes,toneMapped:false}));
    surface.rotation.x = -Math.PI/2;
    surface.position.set(x,top+.105,z);
    b.add(surface);
    for(const offset of [-.008,.008]) {
      b.add(box(.235,.007,.007,0xc68b52,{x,y:top+.112,z:z+.037+offset,ry:.2}));
    }
  }

  function condiments(x:number,z:number) {
    shade(x,top,z,.42,.22);
    plank(x,top,z,.235,.016,.115);
    for (const sign of [-1,1]) {
      const cx=x+sign*.053;
      b.add(cyl(.032,.04,.093,sign===1?0x5c2112:0x1d1312,{x:cx,y:top+.016,z}),
        cyl(.029,.034,.019,sign===1?0x171210:0xaa301b,{x:cx,y:top+.109,z}),
        cyl(.033,.035,.026,0xe4be8b,{x:cx,y:top+.056,z}));
    }
  }

  function table(side:number,z:number,length:number) {
    const x = side*1.12;
    b.solid(side*1.38,z,1.22,length);
    shade(side*1.18,.014,z,1.72,length+1.04);
    shade(side*1.22,.015,z,1.32,length+.36);
    plank(x,top-.065,z,.68,.065,length);
    plank(x,.59,z,.54,.1,length-.1);
    for (const end of [-1,1]) {
      const legZ=z+end*(length/2-.105);
      for(const dx of [-.25,.25]) b.add(box(.063,.61,.063,metal,{x:x+dx,z:legZ}));
      b.add(box(.56,.04,.051,metal,{x,y:.16,z:legZ}));
    }
    condiments(side*1.13,z-length/2+.105);
  }

  for (const side of [-1,1]) {
    shade(side*1.54,.014,-1.76,.64,5.1);
    table(side,-.58,.88);
    table(side,-2.66,1.83);
    const x = side*1.19;
    shade(x,top,-.49,.16,.15);
    b.add(cyl(.047,.035,.083,ivory,{x,y:top,z:-.49}),
      cyl(.042,.042,.004,0x786025,{x,y:top+.084,z:-.49}));
  }
  for (const [x,z] of [[-1.7,-2.36],[-1.7,-3.11],[1.7,-2.55]]) {
    shade(x,.472,z,.67,.82);
    shade(x*.81,.016,z,.69,.76);
  }
  bowl(-1.19,-2.42);
  bowl(-1.19,-3.13);
  shade(1.09,top,-2.35,.27,.25);
  shade(1.25,top,-2.72,.17,.16);
  b.add(cyl(.092,.068,.023,ivory,{x:1.09,y:top,z:-2.35},28),
    cyl(.044,.035,.095,ivory,{x:1.25,y:top,z:-2.72}));
}
