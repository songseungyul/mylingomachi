import { napeSheet } from './nape';
import { frameStyle } from './spectacles';
import { profileSheet } from './actorProfile';
import { fitRoom } from './roomLight';
import { exteriorFinish } from './exterior';
import { buildActor } from './castMesh';
import { hasProfile } from './sushiHead';
import { hasTailoring } from './tailoring';
import { dressLocation } from './scenery';
import * as THREE from 'three';
import type { Place } from './place';
import type { Chapter } from '../trip';

// A returning character may have a different close-up at home, on campus or at work.
const figures = [
  0,1,2,3,4,5, 6,7,8,9,10,11, 12,13,14,15,16,17, 18,5,19,20,21,22,
  23,24,25,26,27,28, 29,21,28,30,15,31, 32,33,34,35,35,26, 9,36,37,38,39,40,
  35,26,41,34,35,42, 35,43,44,34,28,45, 44,36,46,35,33,47,
];
const cuts = [
  [0,288,522,768,1032,1296,1536,989], [0,275,525,763,1036,1283,1536,984],
  [0,257,505,767,1019,1262,1536,984], [0,259,523,768,1040,1280,1536,997],
  [0,247,504,748,1015,1275,1536,995], [0,266,499,754,1003,1265,1536,995],
  [0,263,515,780,1014,1274,1536,988], [0,279,518,788,1023,1276,1536,995],
];

export function portraitUrl(id:number) {
  return './japan/scene'+Math.floor(id/6)+'.webp';
}

export function photoCast(light?: (material:THREE.Material)=>void,atlasUrl='./japan/sushi-cast.webp',sun=new THREE.Vector3(-.88,1.24,.52)) {
  const maps = new Map<number,THREE.MeshLambertMaterial>();
  const loader = new THREE.TextureLoader();
  const fibreMap=loader.load('./japan/fibres.webp');
  fibreMap.colorSpace=THREE.SRGBColorSpace;
  fibreMap.anisotropy=4;
  // Recurring travellers keep the same profile across chapters. Only load
  // their second view when one of the matching figures actually appears.
  let atlas:Promise<THREE.Texture | undefined> | undefined;
  let garment:Promise<THREE.Texture | undefined> | undefined;
  const collars=()=>garment ??= loader.loadAsync('./japan/tailoring.webp').then(map=>{
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=4;
    return map;
  }).catch(()=>undefined);
  const profiles=()=>atlas ??= loader.loadAsync(atlasUrl).then(map=>{
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=8;
    return map;
  }).catch(()=>undefined);
  const sides=new Map<string,Promise<THREE.Texture | undefined>>();
  function actorSide(index:number,view:"profiles"|"nape"|"sleeve"|"portrait"|"eyewear") {
    const sheet=view==="eyewear" ? '' : view==="sleeve" || view==="portrait" ? Math.floor(index/16) : view==="nape" ? napeSheet(index) : profileSheet(index);
    if(sheet===undefined) return;
    const url='./japan/'+view+sheet+'.webp';
    if(!sides.has(url)) sides.set(url,loader.loadAsync(url).then(map=>{
      map.colorSpace=THREE.SRGBColorSpace;
      map.anisotropy=view==="portrait" || view==="eyewear" ? 8 : 4;
      return map;
    }).catch(()=>undefined));
    return sides.get(url);
  }
  const castDir=new THREE.Vector2(-sun.x,-sun.z).normalize();
  const reach=light ? .51 : THREE.MathUtils.clamp(Math.hypot(sun.x,sun.z)/sun.y,.32,1.1);
  const samples = new Map<number,Promise<Uint8ClampedArray | null>>();
  return (id:number,scale=1,luggage?:number,seat?:number) => {
    const feet=new THREE.Vector4(.05,1,.05,1);
    const shadow=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{feet:{value:feet},castDir:{value:castDir},reach:{value:reach},unitScale:{value:scale}},
      vertexShader:`varying vec2 p, ground;
        uniform float unitScale;
        void main(){
          p=vec2(position.x,-position.y)/unitScale;
          ground=(mat3(modelMatrix)*vec3(p.x,-p.y,0.)).xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 p, ground;
        uniform vec4 feet;
        uniform vec2 castDir;
        uniform float reach;
        float contact(float x,vec2 foot){
          vec2 delta=(p-vec2(x,foot.x))*vec2(11.,5.6);
          return foot.y*(1.-smoothstep(.18,1.,length(delta)));
        }
        void main(){
          // Penumbra along the room key stays in world space as the person
          // turns. Shoe contact follows each animated foot independently.
          float along=dot(ground,castDir);
          float across=dot(ground,vec2(-castDir.y,castDir.x));
          float width=.18+.24*clamp(along/reach,0.,1.);
          float penumbra=exp(-pow(abs(across)/width,2.))*
            smoothstep(-.24,.15,along)*(1.-smoothstep(.46*reach,1.31*reach,along));
          float body=.46*(1.-smoothstep(0.,.49,length(p)))+.29*penumbra;
          float soles=contact(-.073,feet.xy)+contact(.073,feet.zw);
          gl_FragColor=vec4(.026,.018,.012,min(.92,body+.62*soles));
        }`,
    });
    const index = figures[id];
    const sheet = Math.floor(index/6), slot = index%6;
    const edges = cuts[sheet];
    if (!maps.has(sheet)) {
      let ready!: (p:Uint8ClampedArray | null)=>void;
      samples.set(sheet,new Promise(resolve=>{ ready=resolve; }));
      const map = loader.load('./japan/actor'+sheet+'.webp', texture=>{
        const canvas = document.createElement('canvas');
        canvas.width=1536;
        canvas.height=1024;
        const ctx=canvas.getContext('2d')!;
        ctx.drawImage(texture.image,0,0);
        ready(ctx.getImageData(0,0,canvas.width,canvas.height).data);
      }, undefined, () => ready(null));
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
      // Preserve the original portrait exposure while admitting light, shade
      // and coloured bounce from the same scene as the surrounding furniture.
      const skin = new THREE.MeshLambertMaterial({
        map, side: THREE.FrontSide, vertexColors:true,
      });
      if (!maps.size) skin.addEventListener('dispose',()=>fibreMap.dispose());
      skin.onBeforeCompile = shader => {
        shader.uniforms.fibreMap={value:fibreMap};
        shader.vertexShader='attribute vec4 weave; varying vec4 fibre;\n'+shader.vertexShader.replace(
          '#include <uv_vertex>', '#include <uv_vertex>\nfibre=weave;');
        shader.fragmentShader = 'varying vec4 fibre; uniform sampler2D fibreMap;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
          // The portrait already includes a soft key. Limit the second
          // highlight from nearby point lights without levelling shadows.
          vec3 incident = outgoingLight / max(diffuseColor.rgb,vec3(.003));
          // Keep the colour of the ambient light on shadowed faces. A
          // neutral additive rim made dark hair glow against the room.
          float strength=dot(incident,vec3(.2126,.7152,.0722));
          vec3 illumination=.15+(.11+incident)/(1.+.48*strength);
          outgoingLight=diffuseColor.rgb*illumination;
          // Continuous cylindrical coordinates keep the weave anchored to
          // each limb, independent of the projection of the original photo.
          vec2 sampleUV=.5*(vec2(fibre.w,step(.001,fibre.z))+.024+.952*abs(fract(fibre.xy*.5)*2.-1.));
          vec2 dx=clamp(dFdx(fibre.xy)*.476,-.019,.019);
          vec2 dy=clamp(dFdy(fibre.xy)*.476,-.019,.019);
          vec4 detail=textureGrad(fibreMap,sampleUV,dx,dy);
          float lum=dot(detail.rgb,vec3(.2126,.7152,.0722));
          // Hair has its own broad reflected highlight while cloth retains
          // the garment dye. An unloaded texture has zero alpha.
          float cloth=clamp((lum-.212)*1.92,-.32,.36);
          float hairMask=max(fibre.z,0.)*(1.-smoothstep(.075,.2,diffuseColor.r));
          float hair=clamp((lum-.019)*10.,-.19,.64);
          outgoingLight*=1.+detail.a*(max(-fibre.z,0.)*cloth+hairMask*hair);
          outgoingLight+=illumination*hairMask*min(.052,lum*.56);
          #include <opaque_fragment>
        `);
      };
      light?.(skin);
      maps.set(sheet, skin);
    }
    maps.get(sheet)!.userData.japan = true;
    shadow.userData.japan = true;
    const root = new THREE.Group();
    let animate: ReturnType<typeof buildActor> | undefined;
    const skin = maps.get(sheet)!;
    const ready = Promise.all([samples.get(sheet)!,hasProfile(index) ? profiles() : undefined,
      hasTailoring(index) || !hasProfile(index) ? collars() : undefined,
      actorSide(index,"profiles"),actorSide(index,"nape"),actorSide(index,"sleeve"),
      hasProfile(index) ? undefined : actorSide(index,"portrait"),
      frameStyle(index) ? actorSide(index,"eyewear") : undefined,
    ]).then(([pixels,heads,cloth,side,nape,sleeve,detail,eyes])=>{
      if (pixels && root.parent?.parent) animate=buildActor(index,edges[slot],edges[slot+1],pixels,skin,scale,root,feet,luggage,heads,seat,cloth,side,nape,sleeve,detail,eyes);
    });
    const base = new THREE.Mesh(new THREE.PlaneGeometry(3*scale,3*scale),shadow);
    base.rotation.x = -Math.PI/2;
    base.position.set(0,.023,0);
    root.add(base);
    return {
      root, ready,
      update(dt:number,speed:number,bearing?:number,distance?:number,guide?:boolean) {
        root.rotation.x=0;
        base.rotation.z=animate?.(dt,speed,bearing,distance,guide) ?? 0;
      },
      gesture(t:number) { root.rotation.x = .012*Math.sin(3*t); },
    };
  };
}

export type PhotoActor = ReturnType<ReturnType<typeof photoCast>>;

// Street, garden and campus scenes begin outdoors.
export const doors: Record<string,number> = {
  福岡空港:0, 空港:0, レンタカー:4, お寿司屋さん:1, '海辺の 食堂':3,
  居酒屋:2, 喫茶店:3, まんぷく食堂:2, 会社:4, 友達の家:1, 同僚の家:1,
  'ホテル みどり':5, みどりクリニック:4, みどり商事:4, みどり市役所:0,
};

// Close the cutaway sides of rooms for eye-level viewing. The seafront
// restaurant keeps its open view of the water through the rear windows.
function encloseRoom(place: Place, door: number) {
  const {x1,x2,z1,z2} = place.bounds;
  const width=x2-x1+1.2, depth=z2-z1+1.2, x=(x1+x2)/2, z=(z1+z2)/2;
  const ceiling=3.7;
  const panel = (w:number,h:number,d:number,cx:number,y:number,cz:number,color:number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));
    mesh.position.set(cx,y,cz);
    place.root.add(mesh);
  };
  panel(width,.1,depth,x,ceiling,z,0xeee5d6);
  for(const edge of [x1-.5,x2+.5]) panel(.14,ceiling,depth,edge,ceiling/2,z,0xf2ebdc);
  panel(width,ceiling,.14,x,ceiling/2,z2+.5,0xf2ebdc);
  panel(width,.65,.14,x,ceiling-.325,z1-.5,0xe4d4bf);
  for(let offset=-depth/2+1;offset<depth/2;offset+=2.2) {
    panel(width,.12,.12,x,ceiling-.1,z+offset,door===4 ? 0xbdbdbd : 0x6c432f);
  }
  const map = new THREE.TextureLoader().load('./japan/door0.webp');
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(.326,.49);
  map.offset.set(door%3/3+.004,door<3 ? .505 : .005);
  const exit = new THREE.Mesh(new THREE.PlaneGeometry(2.45,2.45),new THREE.MeshBasicMaterial({map,toneMapped:false}));
  exit.material.userData.japan = true;
  exit.position.set(place.exit.x,1.225,z2+.09);
  exit.rotation.y=Math.PI;
  place.exitDoor = exit;
  place.root.add(exit);
}

// Keep the original landmarks, paths, animated props and collision surfaces.
// Tile by physical size instead of stretching a single photo across a large floor.
export function prepareJapan(place:Place,chapter:Chapter) {
  place.firstPerson = true;
  const first = place.spots[chapter.npcs[0].id];
  place.start.facing = Math.atan2(place.start.x-first.x,place.start.z-first.z);
  const placeName = chapter.local;
  const exterior=doors[placeName]===undefined || placeName==='レンタカー' ? exteriorFinish(placeName) : null;
  if (doors[placeName] !== undefined && !/空港|レンタカー/.test(placeName)) {
    encloseRoom(place,doors[placeName]);
  }
  const office = /会社|オフィス|面接|取引先/.test(placeName);
  const wood = /寿司|食堂|居酒屋|喫茶店|家/.test(placeName);
  const paved = /天神|湯布院|駅|商店街|大学|さくら荘|民泊/.test(placeName);
  const floor = office ? 4 : wood ? 1 : paved ? 2 : 0;
  const shade = floorShade(place,wood);
  const texture = new THREE.TextureLoader().load('./japan/material0.webp');
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  place.root.traverse(obj=>{
    if (!(obj instanceof THREE.Mesh) || !(obj.material instanceof THREE.MeshStandardMaterial)) return;
    if (obj.parent?.userData.vehicle) return;
    const geo = obj.geometry;
    const green = geo.type==='CircleGeometry' && obj.material.color.getHex()===0x93d16d;
    const {width:w=2*obj.scale.x,height:h=2*obj.scale.y,depth:d} = geo.parameters ?? {};
    const ground = green || geo.type==='PlaneGeometry' && obj.rotation.x < -1.5 && w*h>6;
    const block = (geo.type==='BoxGeometry' || geo.type==='RoundedBoxGeometry') && w*h+w*d+d*h>.25 && !obj.material.map;
    if ((!ground && !block) || obj.material.transparent || obj.material.emissive.getHex()) return;
    // Only building shells. Storefront photos, glass, signs and moving
    // doors remain separate layers with their original depth and artwork.
    if (exterior && block && w>=2.8 && d>=1.7 && h>=2.35) {
      exterior(obj,obj.material,w,h,d);
      return;
    }
    const {r,g,b} = obj.material.color;
    const grass = g>r*1.25 && g>b*1.1;
    const timber = r>g*1.38 && g>b*1.23 && g>.019;
    if (!ground && !timber && Math.min(r,g,b)<.45) return;
    const asphalt = ground && !obj.material.map && b>=r && r<.42;
    const tile = ground ? (grass ? 3 : asphalt ? 2 : floor) : timber ? 1 : 5;
    const material = obj.material.clone();
    material.userData.japan = true;
    material.map = texture;
    if (ground) {
      material.color.setScalar(asphalt ? .32 : tile===0 ? .82 : tile===1 ? .46 : green ? 1.08 : .74);
      const coords = geo.attributes.uv.clone();
      for (let i=0;i<coords.count;i++) {
        const x = obj.position.x + geo.attributes.position.getX(i)*obj.scale.x;
        const z = obj.position.z - geo.attributes.position.getY(i)*obj.scale.y;
        coords.setXY(i, .5+x/64, .5-z/64);
      }
      geo.setAttribute('uv1', coords);
      material.aoMap = shade;
    }
    else if (timber) material.color.setRGB(.52,.56,.60);
    material.roughness = tile===0 ? .36 : tile===1 ? .49 : .92;
    const size = tile===0 ? 2.4 : 2;
    const u = (tile%3).toFixed(1), v = (1-Math.floor(tile/3)).toFixed(1);
    const uv = geo.attributes.uv;
    for (let i=0;i<uv.count;i++) {
      const side = block && Math.abs(geo.attributes.normal.getX(i))>.7;
      const top = block && Math.abs(geo.attributes.normal.getY(i))>.7;
      uv.setXY(i,uv.getX(i)*(side ? d : w)/size,uv.getY(i)*(top ? d : h)/size);
    }
    material.customProgramCacheKey = ()=>String(tile)+(ground?"floor":"");
    material.onBeforeCompile = shader=>{
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
        'vec2 texCoord = (vec2('+u+','+v+') + .02 + .96 * abs(fract(vMapUv*.5)*2.-1.))/vec2(3.,2.);'+
        'diffuseColor *= textureGrad(map,texCoord,clamp(dFdx(vMapUv),-.038,.038)/vec2(3.,2.),clamp(dFdy(vMapUv),-.038,.038)/vec2(3.,2.));');
      if (ground) shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>',
        '#include <aomap_fragment>\nreflectedLight.directDiffuse *= mix(.16,1.,texture2D(aoMap,vAoMapUv).r);');
    };
    obj.material = material;
  });
  dressLocation(place, placeName);
  if (doors[placeName] !== undefined && !/空港|レンタカー|海辺/.test(placeName)) {
    place.roomLight = fitRoom(place, wood);
  }
  for(const n of chapter.npcs) {
    if(n.portrait!==undefined) new Image().src = portraitUrl(n.portrait);
  }
}

// Cache soft contact shadows for the static furniture in world coordinates.
// One small light map per location, shared by adjacent floor patches.
function floorShade(place: Place, warm:boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, 1024, 1024);
  for (const [blur, opacity] of [[10,.39],[3,.59]]) {
    ctx.fillStyle = 'rgba(0,0,0,' + opacity + ')';
    ctx.filter = 'blur(' + blur + 'px)';
    ctx.beginPath();
    for (const {x1,x2,z1,z2} of place.colliders) {
      ctx.rect(512+x1*16,512+z1*16,(x2-x1)*16,(z2-z1)*16);
    }
    ctx.fill();
  }
  ctx.filter='none';
  // Baked near-field occlusion, shared by all tiled patches. Include the
  // furniture with no collision shape, especially stools and chair feet.
  place.root.updateMatrixWorld(true);
  const pos = new THREE.Vector3();
  place.root.traverse(mesh=>{
    if (!(mesh instanceof THREE.Mesh)) return;
    const p=mesh.geometry.parameters;
    if (!p || !(p.height>.1) || mesh.material.transparent) return;
    mesh.getWorldPosition(pos);
    if (pos.y-p.height/2>.025 || pos.y<0 || p.height>2.6) return;
    const w=p.width || 2*p.radiusBottom, d=p.depth || w;
    if (!(w>0 && w<3 && d<3)) return;
    ctx.save();
    ctx.translate(512+pos.x*16,512+pos.z*16);
    ctx.scale(w*12+3,d*12+3);
    const fall=ctx.createRadialGradient(0,0,0,0,0,1);
    fall.addColorStop(0,'rgba(0,0,0,.86)');
    fall.addColorStop(.44,'rgba(0,0,0,.56)');
    fall.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=fall;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  });
  if (warm) {
    const b=place.bounds;
    const x=512+b.x1*16,z=512+b.z1*16,w=(b.x2-b.x1)*16,d=(b.z2-b.z1)*16;
    for (const [dx,dz] of [[w,0],[0,d]]) {
      const edge=ctx.createLinearGradient(x,z,x+dx,z+dz);
      for(const t of [0,.13,.5,.87,1]) edge.addColorStop(t,t===0||t===1?'#0009':'#0000');
      ctx.fillStyle=edge;
      ctx.fillRect(x,z,w,d);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.channel = 1;
  return map;
}
