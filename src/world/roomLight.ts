import * as THREE from 'three';
import type { Place } from './place';

// The same pools of light fall across the photographed walls, the furniture
// and the people walking through them. A regular fixture layout lets the GPU
// evaluate just the nearest light without adding a light per ceiling lamp.
export function fitRoom(place: Place, warm: boolean) {
  const { x1, x2, z1, z2 } = place.bounds;
  const nx = Math.max(2, Math.round((x2-x1)/3.8));
  const nz = Math.max(2, Math.round((z2-z1)/3.9));
  const spacing = new THREE.Vector2((x2-x1)/nx, (z2-z1)/nz);
  const bounds = new THREE.Vector4(x1,z1,x2,z2);
  const trim = new THREE.MeshStandardMaterial({color:warm?0x382116:0x776f64,roughness:.57});
  const diffuser = new THREE.MeshBasicMaterial({color:warm?0xffefd2:0xfffdf8});
  const rails: THREE.Matrix4[] = [];
  const lamps: THREE.Matrix4[] = [];
  function rail(x:number,y:number,z:number,w:number,h:number,d:number) {
    rails.push(new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
  }
  for(let i=0;i<nx;i++) {
    const x=x1+(i+.5)*spacing.x;
    for(let j=0;j<nz;j++) {
      const z=z1+(j+.5)*spacing.y;
      lamps.push(new THREE.Matrix4().makeTranslation(x,3.495,z));
    }
  }
  // Fascia, recessed timber bays and reveals at the wall joints.
  const w=x2-x1+.3, d=z2-z1+.3;
  for(const z of [z1-.085,z2+.065]) {
    rail((x1+x2)/2,3.43,z,w,.22,.18);
    for(let i=1;i<4;i++) {
      const x=x1-.16+i*(w+.02)/4;
      // The back elevation carries menus and glazed openings across bays.
      if(z<z1 || Math.abs(x-place.exit.x)<1.32) continue;
      rail(x,1.68,z,.115,3.36,.16);
    }
  }
  for(const x of [x1-.09,x2+.09]) {
    rail(x,3.43,(z1+z2)/2,.21,.22,d);
    rail(x,.094,(z1+z2)/2,.18,.188,d);
    for(let i=0;i<=3;i++) rail(x,1.68,z1-.12+i*d/3,.18,3.36,.135);
  }
  if(warm) for(let i=0;i<=nx;i++) rail(x1+i*spacing.x,3.595,(z1+z2)/2,.065,.1,d);
  function batch(geo:THREE.BufferGeometry,material:THREE.Material,poses:THREE.Matrix4[]) {
    const mesh=new THREE.InstancedMesh(geo,material,poses.length);
    poses.forEach((m,i)=>mesh.setMatrixAt(i,m));
    material.userData.japan=true;
    place.root.add(mesh);
  }
  batch(new THREE.BoxGeometry(),trim,rails);
  batch(new THREE.CylinderGeometry(.117,.126,.15,32),trim,lamps);
  batch(new THREE.CylinderGeometry(.097,.097,.005,32),diffuser,
    lamps.map(m=>m.clone().multiply(new THREE.Matrix4().makeTranslation(0,-.076,0))));

  const decorated=new Set<THREE.Material>();
  function light(material:THREE.Material) {
    if(decorated.has(material) || material===diffuser) return;
    decorated.add(material);
    const compile=material.onBeforeCompile;
    const cacheKey=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>cacheKey+'-room-v1';
    material.onBeforeCompile=(shader,renderer)=>{
      compile.call(material,shader,renderer);
      shader.uniforms.baySize={value:spacing};
      shader.uniforms.roomEdges={value:bounds};
      shader.uniforms.warmth={value:warm?1:0};
      shader.vertexShader='varying vec3 roomPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 localPoint = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          localPoint = instanceMatrix * localPoint;
        #endif
        roomPoint = (modelMatrix * localPoint).xyz;
      `);
      shader.fragmentShader=`
        varying vec3 roomPoint;
        uniform vec2 baySize;
        uniform vec4 roomEdges;
        uniform float warmth;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 uvRoom = roomPoint.xz-roomEdges.xy;
        vec2 toWall = max(vec2(0.),min(uvRoom,roomEdges.zw-roomPoint.xz));
        vec2 offsetLight = (fract(uvRoom/baySize)-.5)*baySize;
        float hRoom = clamp(roomPoint.y,0.,3.65);
        float cone = exp(-dot(offsetLight,offsetLight)/max(.12,2.85-.77*hRoom));
        float contact = smoothstep(0.,.38,hRoom)*smoothstep(0.,.5,3.65-hRoom);
        float corner = 1.-smoothstep(.0,1.35,length(toWall));
        float skylight = exp(-.85*toWall.x)*exp(-.22*roomPoint.z*roomPoint.z);
        vec3 pool = mix(vec3(.71),vec3(.65,.61,.59),warmth) +
          cone*mix(vec3(.55),vec3(.83,.72,.61),warmth);
        pool += vec3(.24,.34,.48)*skylight;
        pool *= (1.-.42*corner) * (.64 + .36*contact);
        outgoingLight *= pool;
        #include <opaque_fragment>
      `);
    };
  }
  // Kit materials are cached across trips. Only decorate local copies.
  const copies=new Map<THREE.Material,THREE.Material>();
  place.root.traverse(obj=>{
    if(!(obj instanceof THREE.Mesh) || Array.isArray(obj.material)) return;
    const m=obj.material;
    if(m.transparent || m.emissive?.getHex() || m.isShaderMaterial) return;
    if(!m.userData.japan) {
      if(!copies.has(m)) copies.set(m,m.clone());
      obj.material=copies.get(m)!;
      obj.material.userData.japan=true;
    }
    light(obj.material);
  });
  return light;
}
