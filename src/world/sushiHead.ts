import { faceDepth } from './facialSurface';
import { profileFace } from './profileFace';
import * as THREE from 'three';
import { eyelids } from './eyelids';

// The two rows of sushi-cast.webp show the same cast at different angles.
// Register each pair at the crown, eyes, nose, mouth and chin, in atlas pixels.
// The numeric keys are figure indices (not dialogue portrait IDs).
interface Scan {
  front:number[];
  side:number[];
  eyes:[number,number];
  ear:number;
  width:number[];
  back:number[];
  profile:number[];
  // Distance from the ear axis to the skin silhouette in the side photo.
  // Samples every .05 from -.10 to .95 in registered facial coordinates.
  outline:number[];
}
const scans:Record<number,Scan>={
  5:{front:[29,189,242,275,335],side:[467,629,679,716,773],eyes:[146,231],ear:149,
    width:[2,69,99,110,108,101,96,93,85,71,46,3],
    back:[6,-55,-88,-99,-99,-92,-78,-54,-21,16,66,121],
    outline:[164,158,154,156,160,164,168,173,176,176,168,158,159,152,151,153,152,146,147,148,148,145],
    profile:[8,96,146,168,156,147,155,164,155,152,148,133]},
  6:{front:[20,186,239,278,332],side:[462,628,678,716,777],eyes:[502,587],ear:487,
    width:[2,83,91,98,103,101,96,92,87,74,52,3],
    back:[19,-80,-90,-89,-91,-92,-82,-61,-25,13,62,127],
    outline:[159,161,163,168,173,178,184,188,190,188,179,171,173,173,168,170,167,162,161,162,160,155],
    profile:[20,135,142,147,154,159,162,172,169,165,160,139]},
  17:{front:[19,181,231,267,326],side:[463,622,671,708,765],eyes:[849,930],ear:864,
    width:[2,79,108,118,112,96,94,91,85,74,49,3],
    back:[11,-68,-108,-124,-127,-126,-112,-82,-25,16,74,124],
    outline:[146,144,144,149,154,158,164,169,172,171,164,154,156,155,152,154,149,146,146,147,146,143],
    profile:[12,119,148,159,151,139,144,152,150,145,144,130]},
  26:{front:[26,189,240,269,326],side:[469,626,679,710,766],eyes:[1208,1288],ear:1220,
    width:[2,66,98,112,114,100,94,91,83,68,44,3],
    back:[12,-62,-94,-109,-116,-117,-105,-75,-28,14,70,115],
    outline:[148,141,140,143,147,152,156,162,165,164,155,146,149,148,145,146,141,139,139,139,138,135],
    profile:[13,103,137,149,145,137,141,151,144,137,134,119]},
  25:{front:[16,181,235,266,326],side:[460,624,676,710,774],eyes:[1555,1636],ear:1575,
    width:[2,79,106,114,111,98,97,94,88,72,44,3],
    back:[0,-74,-97,-110,-114,-113,-96,-64,-21,20,74,134],
    outline:[154,153,153,157,164,169,175,180,183,182,174,164,166,168,163,166,162,159,160,161,158,149],
    profile:[1,89,118,139,149,148,154,165,160,157,156,140]}
};

export function hasProfile(index:number) {
  return index in scans;
}

// Interpolate the sections without the angular outline of a polygonal lathe.
const sections=[-1,-.86,-.64,-.4,-.19,0,.18,.35,.57,.76,.91,1];
function section(values:number[],t:number) {
  let i=0;
  while(i<sections.length-2 && sections[i+1]<t) i++;
  const f=(t-sections[i])/(sections[i+1]-sections[i]);
  const p=values[i],q=values[i+1];
  const m=(q-values[Math.max(0,i-1)])*.5,n=(values[Math.min(i+2,values.length-1)]-p)*.5;
  return p+f*(m+f*(3*(q-p)-2*m-n+f*(2*(p-q)+m+n)));
}

function row(points:number[],t:number) {
  const stops=[-1,0,.35,.57,1];
  let i=0;
  while(i<3 && t>stops[i+1]) i++;
  return THREE.MathUtils.mapLinear(t,stops[i],stops[i+1],points[i],points[i+1]);
}

export function sushiHead(index:number,source:THREE.Material,map:THREE.Texture) {
  const scan=scans[index];
  if(!scan) return null;
  const verts:number[]=[], front:number[]=[], side:number[]=[], tris:number[]=[], weave:number[]=[];
  const cx=(scan.eyes[0]+scan.eyes[1])/2, scale=.456;
  const profile=profileFace(index,scan.side[1],22,37,(scan.eyes[1]-scan.eyes[0])*scale,true);
  const rings=84, count=88;
  const smooth=THREE.MathUtils.smoothstep;
  for(let j=0;j<=rings;j++) {
    const t=-Math.cos(j*Math.PI/rings);
    const fy=row(scan.front,t),sy=row(scan.side,t);
    // Round the poles, with a flatter fabric crown on the chef's cap.
    const topFactor=t<-.86 ? Math.sqrt(Math.max(0,(1+t)/.14)) : 1;
    const tipFactor=t>.91 ? Math.sqrt(Math.max(0,(1-t)/.09)) : 1;
    const band=THREE.MathUtils.clamp(t,-.86,.91);
    let w=section(scan.width,band), back=section(scan.back,band), bridge=section(scan.profile,band);
    if(t<-.86) {
      const u=index===6 ? Math.pow(topFactor,.34) : topFactor;
      w*=u;
      back=THREE.MathUtils.lerp(scan.back[0],back,u);
      bridge=THREE.MathUtils.lerp(scan.profile[0],bridge,u);
    } else if(t>.91) {
      w*=tipFactor;
      back=THREE.MathUtils.lerp(scan.back[11],back,tipFactor);
      bridge=THREE.MathUtils.lerp(scan.profile[11],bridge,tipFactor);
    }
    if(index===6) w*=1-.066*smooth(t,.3,.84);
    else w*=1-.045*smooth(t,.26,.8);
    const sample=THREE.MathUtils.clamp((t+.10)*20,0,scan.outline.length-1);
    const lo=Math.min(Math.floor(sample),scan.outline.length-2);
    const edge=THREE.MathUtils.lerp(scan.outline[lo],scan.outline[lo+1],sample-lo);
    const confidence=smooth(t,-.19,-.07)*(1-smooth(t,.93,1));
    const outline=THREE.MathUtils.lerp(bridge,edge,confidence);
    for(let k=0;k<count;k++) {
      const theta=k/count*2*Math.PI;
      const a=Math.sin(theta), b=Math.cos(theta);
      let x=w*a;
      const mid=(bridge+back)*.5;
      let z=mid+(bridge-back)*.5*b;
      if(b>0) {
        const abs=Math.abs(x);
        // Anchor the midline to the measured profile and fade the
        // correction across the bridge, lips and chin independently.
        const nose=Math.exp(-((t-.33)**2)/.016);
        const spread=THREE.MathUtils.lerp(1500,320,Math.sqrt(nose));
        const ridge=Math.exp(-(x*x/165)-((t-.17)**2)/.046);
        const sockets=Math.exp(-((abs-40)**2)/485-t*t/.014);

        const cheek=Math.exp(-((abs-55)**2)/860-((t-.21)**2)/.042);
        z+=((outline-bridge+19*nose-6*Math.exp(-((t-.17)**2)/.046))*Math.exp(-x*x/spread)
          -19*nose+6*ridge-7*sockets+8*cheek)*smooth(b,0,.65);
        const surface=faceDepth(x*36/(scan.eyes[1]-scan.eyes[0]),t*66,22,37,outline*scale,scan.outline[8]*scale);
        z=THREE.MathUtils.lerp(z,surface/scale,.91*smooth(b,.4,.76)*smooth(t,-.27,-.1)*(1-smooth(t,.74,.95)));
      }
      // Round the ear into the side of the skull, with the helix and concha
      // coming from the profile itself, rather than stretching cheek pixels.
      const ear=Math.exp(-((z-2)**2)/425-((t-.16)**2)/.034);
      x*=1+.045*ear;
      const y=(scan.front[4]-fy)*scale;
      verts.push(x*scale,y,z*scale-6);
      const crown=1-smooth(t,-1,-.74);
      const frontX=cx+x*(.985-.08*crown);
      front.push(frontX/1774,1-(fy+7*crown)/887);
      const weight=smooth(Math.abs(theta>Math.PI?theta-2*Math.PI:theta),.67,1.23);
      const nape=smooth(-b,.24,.95);
      const hair=index===6 ? 0 : index===25 ? .46*(1-smooth(t,-.88,-.68)) :
        (.52+.48*nape)*(1-smooth(t,-.67+.79*nape,-.4+.78*nape));
      weave.push(2*Math.abs(k/count-.5)+.05*Math.sin(4*t+theta*2),.84*(t+1),hair,index===17?1:0);
      const inward=THREE.MathUtils.lerp(z,mid,.36*nape+.16*crown);
      const sx=scan.ear+Math.max(back+3,Math.min(inward*.977,outline-4));
      profile.project(x*scale,t*66,z*scale,scan.ear+z,sy,scan.ear+outline);
      side.push(sx/1774,1-(sy+11*crown+nape*6)/887,weight);
      if(j>0) {
        const v=j*count+k,next=j*count+(k+1)%count;
        tris.push(v-count,v,next,next,next-count,v-count);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('weave',new THREE.Float32BufferAttribute(weave,4));
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(front,2));
  geo.setAttribute('profileUV',new THREE.Float32BufferAttribute(side,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(verts.length).fill(1),3));
  geo.setIndex(tris);
  geo.computeVertexNormals();
  const face=eyelids(source,index,0,0,{eyes:scan.eyes,y:scan.front[1]});
  const material=face.material as THREE.MeshLambertMaterial;
  material.map=map;
  const compile=material.onBeforeCompile;
  const key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-profile';
  material.onBeforeCompile=(shader,renderer)=>{
    compile.call(material,shader,renderer);
    shader.vertexShader='attribute vec3 profileUV; varying vec3 vProfile;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>','#include <uv_vertex>\nvProfile=profileUV;');
    shader.fragmentShader='varying vec3 vProfile;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
        vec3 profileColor=texture2D(map,vProfile.xy).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb,profileColor,vProfile.z);
        #include <color_fragment>
      `);
  };
  const head=new THREE.Group();
  const mesh=new THREE.Mesh(geo,material);
  profile.apply(mesh,material);
  mesh.castShadow=mesh.receiveShadow=true;
  head.add(mesh);
  return {head,face};
}
