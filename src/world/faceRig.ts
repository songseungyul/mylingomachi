import * as THREE from 'three';
import { filmSize } from '../film';
import type { Shape } from '../articulation';

interface Scan { w:number; h:number; vertices:number[]; indices:number[] }
const upper=[78,191,80,81,82,13,312,311,310,415,308];
const lower=[78,95,88,178,87,14,317,402,318,324,308];
const lids=[
  [[33,246,161,160,159,158,157,173,133],[33,7,163,144,145,153,154,155,133]],
  [[362,398,384,385,386,387,388,466,263],[362,382,381,380,374,373,390,249,263]],
];
const smooth=THREE.MathUtils.smoothstep;


// One unit is the span between the outer eye corners. The z coordinates
// are the subject's own estimated facial depth, with the neck behind it.
export async function faceRig(id:string, walking=false, portrait=id) {
  const path='./cast/'+portrait;
  const [scan,map]:[Scan,THREE.Texture]=await Promise.all([
    fetch(path+'.json').then(r=>r.json()), new THREE.TextureLoader().loadAsync(path+'.webp'),
  ]);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const {vertices:v,w,h,indices}=scan;
  const span=v[789]-v[99], cx=(v[99]+v[789])/2, cy=(v[100]+v[790])/2;
  const root=new THREE.Group();
  const source:THREE.Vector3[]=[], uv:number[]=[];
  const geometry=new THREE.BufferGeometry();
  const count=v.length/3;
  const pos=new THREE.BufferAttribute(new Float32Array(v.length),3).setUsage(THREE.DynamicDrawUsage);
  const colors:number[]=[];
  const chin=(v[152*3+1]-cy)/span;
  const staff=walking && portrait==='sushi-staff';
  for(let i=0;i<count;i++){
    const x=v[3*i], y=v[3*i+1];
    const p=new THREE.Vector3((x-cx)/span,(cy-y)/span,v[3*i+2]/span);
    // A depth jump at the boundary between landmarks and the outer
    // hair mesh makes a scalloped silhouette when seen at close range.
    if(staff && p.y<0){
      const r=Math.hypot(p.x/.81,(p.y+.06)/1.21);
      const surface=.08-.66*Math.min(1,r*r);
      const blend=smooth(-p.y,0,.45)*smooth(Math.abs(p.x),.29,.6);
      p.z=THREE.MathUtils.lerp(p.z,surface,blend*smooth(r,.73,1.04));
    }else if(walking && i>=468 && Math.abs(p.x)>.72)p.z-=.3*smooth(Math.abs(p.x),.72,1.35);
    // Some English portraits stop mid-chest. Carry the fabric below the
    // lower edge of the camera, keeping the shoulders at their measured scale.
    if(!walking && id.startsWith('en')){
      const hem=smooth(y/h,.75,1);
      p.y-=hem*Math.max(0,6.5-(h-cy)/span);
      p.x*=1+.046*hem;
    }
    source.push(p);
    uv.push(x/w,1-y/h);
    // The walking body already includes a collar. Keep only the short
    // shadow under the chin and taper it into the existing neck.
    if(staff){
      const side=smooth(Math.abs(p.x),.22,.52);
      const end=chin+.18-.31*side;
      const tone=.78-.36*smooth(-p.y,chin-.18,chin+.06);
      colors.push(tone,tone,tone,1-smooth(-p.y,end-.16,end));
    }else{
      colors.push(1,1,1,walking ? 1-smooth(-p.y,1.13,1.47) : 1);
    }
  }
  geometry.setAttribute('position',pos);
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  // The landmark mesh has a cutout for procedural teeth. A filmed mouth
  // instead needs continuous UVs across this entire hole.
  const lipStart=indices.length;
  if(!walking || staff)for(let i=0;i<10;i++){
    indices.push(upper[i],lower[i],upper[i+1],lower[i],lower[i+1],upper[i+1]);
  }
  geometry.setIndex(indices);
  geometry.setDrawRange(0,staff?indices.length:lipStart);
  const material=new THREE.MeshBasicMaterial({map,vertexColors:true,transparent:true,
    alphaTest:walking && !staff ? .45 : .012,side:THREE.DoubleSide,toneMapped:false});
  material.forceSinglePass=true;
  // The camera sees light arriving from either side of the actual room.
  // A broad fill on the cheeks and a narrow edge light on hair and fabric
  // keep the original photographic detail in the middle of the face.
  const left=new THREE.Vector3(1,1,1),right=left.clone();
  const filmed={value:0}, clip:{value:THREE.Texture}={value:map};
  if(!walking){
    material.onBeforeCompile=shader=>{
      shader.uniforms.filmed=filmed;
      shader.uniforms.clipMap=clip;
      // Movie frames add headroom above the bottom-aligned portrait matte.
      const [width,height]=filmSize(id)??[w,h];
      shader.uniforms.filmScale={value:new THREE.Vector2(w/width,h/height)};
      shader.uniforms.leftLight={value:left};
      shader.uniforms.rightLight={value:right};
      shader.uniforms.detailStrength={value:portrait===id && id.startsWith('ja') ? .62 : .11};
      shader.vertexShader='varying vec3 headPoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nheadPoint=position;');
      shader.fragmentShader=`varying vec3 headPoint;
        uniform vec3 leftLight,rightLight;
        uniform float detailStrength,filmed;
        uniform sampler2D clipMap;
        uniform vec2 filmScale;
      `+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec2 texel=1.52/vec2(textureSize(map,0));
        vec4 around=.25*(texture(map,vMapUv+vec2(texel.x,0.))+
          texture(map,vMapUv-vec2(texel.x,0.))+
          texture(map,vMapUv+vec2(0.,texel.y))+
          texture(map,vMapUv-vec2(0.,texel.y)));
        vec3 fine=clamp(diffuseColor.rgb-around.rgb,vec3(-.045),vec3(.045));
        float side=smoothstep(-.98,.98,headPoint.x-.13*headPoint.z);
        vec3 incident=mix(leftLight,rightLight,side);
        float edge=smoothstep(.1,.36,1.-around.a);
        float throat=exp(-pow(abs(headPoint.x)*1.8,2.)-pow(abs(headPoint.y+1.26)*3.9,2.));
        float falloff=1.-.22*smoothstep(1.4,4.5,-headPoint.y);
        vec3 base=max(vec3(0.),diffuseColor.rgb+detailStrength*fine);
        if(filmed>0.){
          // The MP4 supplies RGB. Keep the original cutout as a matte so
          // the room, shadows and camera remain live throughout the shot.
          vec3 movie=sRGBTransferEOTF(texture(clipMap,vMapUv*filmScale)).rgb;
          base=mix(base,movie,filmed);
        }
        diffuseColor.rgb=base*incident*falloff*(1.-.14*throat)+edge*.033*incident*incident;
      `);
    };
  }
  const skin=new THREE.Mesh(geometry,material);
  skin.frustumCulled=false;
  root.add(skin);

  // A separate recessed oral surface joins the two inner lip contours.
  // Its edge vertices follow the actual moving contour, not a painted oval.
  const gum=new THREE.BufferGeometry();
  const inside=new THREE.BufferAttribute(new Float32Array(22*3),3);
  const innerUV:number[]=[], faces:number[]=[];
  for(let i=0;i<11;i++){
    innerUV.push(i/10,0,i/10,1);
    const n=i*2;
    if(i<10)faces.push(n,n+1,n+2,n+1,n+3,n+2);
  }
  gum.setIndex(faces);
  gum.setAttribute('position',inside);
  gum.setAttribute('uv',new THREE.Float32BufferAttribute(innerUV,2));
  const gap={value:0}, speech={value:0};
  const sampleUV:number[]=[];
  for(let i=0;i<11;i++)for(const j of [upper[i],lower[i]])sampleUV.push(uv[2*j],uv[2*j+1]);
  gum.setAttribute('original',new THREE.Float32BufferAttribute(sampleUV,2));
  const enamel=new THREE.ShaderMaterial({
    uniforms:{gap,speech,portrait:{value:map}},side:THREE.DoubleSide,
    vertexShader:`varying vec2 st,photo; attribute vec2 original;
    void main(){photo=original;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st,photo; uniform float gap,speech; uniform sampler2D portrait;
    void main(){
      float side=abs(st.x-.5)*2.;
      float arc=1.-side*side;
      float y=st.y*gap;
      float crown=abs(fract((st.x-.5)*7.)-.5)*2.;
      float line=.020+.018*arc+.005*sqrt(crown);
      float incisor=(1.-smoothstep(line-.004,line+.004,y))*smoothstep(.024,.105,gap);
      vec3 cavity=mix(vec3(.14,.037,.048),vec3(.42,.136,.15),smoothstep(.58,1.,st.y)*arc);
      vec3 tooth=vec3(.86,.79,.72)*(.4+.6*arc)*(.86+.14*smoothstep(0.,.18,crown));
      vec3 col=mix(cavity,tooth,incisor*smoothstep(.05,.45,arc));
      vec3 rest=pow(texture2D(portrait,photo).rgb,vec3(.4545));
      gl_FragColor=vec4(mix(rest,col*(.67+.33*smoothstep(.0,.22,st.y)),speech),1.);
    }`,
  });
  const oral=new THREE.Mesh(gum,enamel);
  oral.frustumCulled=false;
  oral.visible=!staff;
  root.add(oral);

  const mx=(source[13].x+source[14].x)/2, my=(source[13].y+source[14].y)/2;
  const half=(source[308].x-source[78].x)/2;
  const restGap=Math.max(0,source[13].y-source[14].y);
  const weights=source.map(({x,y},i)=>{
    const u=(x-mx)/half;
    const z=y-my;
    const seal=my+.052*u*u;
    const isLower=lower.includes(i) || (!upper.includes(i) && y<=seal);
    const muscle=(1-smooth(Math.abs(u),.64,1.9))*(1-smooth(Math.abs(z),.07,.31));
    const mandible=(1-smooth(Math.abs(x-mx),.28,.80))*smooth(-z,-.04,.22)*(1-smooth(-y,chin,chin+.23));
    const neck=1-smooth(-y,chin-.11,chin+.60);
    const brow=Math.exp(-(((Math.abs(x)-.32)/.21)**2+((y-.25)/.13)**2));
    const cheek=Math.exp(-(((Math.abs(x)-.38)/.23)**2+((y+.29)/.22)**2));
    const shoulder=smooth(-y,1.28,2.28)*(1-smooth(-y,2.5,4.25));
    return {muscle,mandible,neck,isLower,u,brow,cheek,shoulder};
  });
  const p=new THREE.Vector3(), pivot=new THREE.Vector3(0,-.83,-.56);
  const rot=new THREE.Quaternion(), euler=new THREE.Euler();
  function pose(shape:Shape, talking:number, blink:number, pitch:number, yaw:number, roll:number, lift=0, smile=0, breath=0){
    const [open,round,tuck]=shape;
    const delta=(.162*open+.004-restGap)*talking;
    rot.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'));
    for(let i=0;i<count;i++){
      p.copy(source[i]);
      const {muscle,mandible,neck,isLower,u,brow,cheek,shoulder}=weights[i];
      p.y+=brow*(lift*(1+.22*p.x)-blink*.016)+cheek*smile*.46;
      p.y+=shoulder*(breath*.023+roll*p.x*.21);
      p.z+=shoulder*breath*.029;
      p.x+=shoulder*breath*p.x*.004;
      if(muscle || mandible){
        const lip=muscle*(1-smooth(Math.abs(u),.10,1.08));
        const jaw=delta*.56*mandible;
        p.y-=jaw*(1-lip);
        p.y+=delta*(isLower?-.77:.23)*lip;
        p.y+=(smile-(.023+.021*round)*talking)*muscle*Math.min(1,u*u);
        p.x+=smile*muscle*u*.4;
        p.y+=tuck*(isLower?.024:.008)*lip;
        p.x-=muscle*(p.x-mx)*(.078*talking+.24*round);
        p.z+=Math.max(0,round)*.082*muscle-jaw*.22-(isLower?tuck*.033*lip:0);
      }
      if(neck>0) {
        const {x,y,z}=p;
        p.sub(pivot).applyQuaternion(rot).add(pivot);
        p.set(x+(p.x-x)*neck,y+(p.y-y)*neck,z+(p.z-z)*neck);
      }
      pos.setXYZ(i,p.x,p.y,p.z);
    }
    // Close each pair after applying expression and head rotation. A resting
    // gap cannot account for the brow and cheek pulling in opposite directions.
    if(blink>0)for(const [up,down] of lids)for(let i=1;i<up.length-1;i++){
      const a=up[i],b=down[i];
      const dx=(pos.getX(a)-pos.getX(b))*blink;
      const dy=(pos.getY(a)-pos.getY(b))*blink;
      const dz=(pos.getZ(a)-pos.getZ(b))*blink;
      pos.setXYZ(a,pos.getX(a)-.78*dx,pos.getY(a)-.78*dy,pos.getZ(a)-.78*dz);
      pos.setXYZ(b,pos.getX(b)+.22*dx,pos.getY(b)+.22*dy,pos.getZ(b)+.22*dz);
    }
    // Even on portraits with a broad smile the lips meet for /p,b,m/.
    speech.value=talking;
    gap.value=Math.max(0,restGap+delta);
    for(let i=0;i<=10;i++){
      const a=upper[i],b=lower[i], d=pos.getY(a)-pos.getY(b);
      const diff=(gap.value*Math.sin(Math.PI*i/10)**.72-d)*talking;
      pos.setY(a,pos.getY(a)+diff*.38);
      pos.setY(b,pos.getY(b)-diff*.62);
      for(const [j,k] of [[a,2*i],[b,2*i+1]])inside.setXYZ(k,pos.getX(j),pos.getY(j),pos.getZ(j));
    }
    pos.needsUpdate=inside.needsUpdate=true;
  }
  pose([0,0,0],0,0,0,0,0);
  if(walking){
    // The back of the skull is visible on the street. The front cap stays
    // behind the scanned cheeks, attached to the same neck joint.
    const back=new THREE.Mesh(new THREE.SphereGeometry(1,28,22),new THREE.MeshStandardMaterial({map,roughness:.82}));
    // Project fine colour variation from the hair above the eyebrows.
    // Curl side vertices behind the temples so profiles retain their volume.
    const hairUV=back.geometry.getAttribute('uv');
    for(let i=0;i<hairUV.count;i++){
      const angle=hairUV.getX(i)*Math.PI*2;
      hairUV.setXY(i,(cx+.31*span*Math.sin(angle*3))/w,
        1-(cy*(.177+.115*hairUV.getY(i))+.014*span*Math.cos(angle*30))/h);
    }
    back.scale.set(.82,1.15,.90);
    back.position.set(0,.085,-.87);
    root.add(back);
  }
  function film(texture:THREE.VideoTexture|undefined,amount:number){
    clip.value=texture??map;
    filmed.value=texture?amount:0;
    geometry.setDrawRange(0,texture?indices.length:lipStart);
    oral.visible=!texture;
  }
  function dispose(){geometry.dispose();gum.dispose();material.dispose();map.dispose();enamel.dispose();}
  return {root,pose,film,dispose,chin,top:cy/span,left,right};
}
