import * as THREE from 'three';

// Eye centres in the original cast sheets, relative to the face landmarks.
// Left and right are image coordinates. The last value is the row correction.
const eyes = [
  [-18,20,-2],[-17,19,0],[-16,21,0],[-18,18,-1],[-19,18,2],[-17,18,1],
  [-19,20,2],[-20,19,3],[-15,22,2],[-18,19,-3],[-17,19,0],[-16,19,3],
  [-16,23,2],[-16,20,2],[-20,19,1],[-20,16,2],[-19,20,3],[-18,19,0],
  [-19,18,1],[-17,18,3],[-20,18,-18],[-17,19,3],[-17,19,0],[-16,21,3],
  [-19,18,5],[-17,20,3],[-16,20,1],[-19,19,6],[-16,19,2],[-17,18,1],
  [-17,19,-1],[-16,19,2],[-18,18,1],[-16,19,-1],[-17,18,-10],[-18,18,-1],
  [-15,20,3],[-17,18,0],[-17,17,-3],[-18,16,0],[-17,17,3],[-18,18,0],
  [-17,19,0],[-16,19,5],[-17,19,-4],[-18,17,0],[-17,19,0],[-17,19,1],
];

export const pupilSpan=(index:number)=>eyes[index][1]-eyes[index][0];

// Each head has independent eyelid timing, but all heads share atlas textures
// and the same compiled lighting program. Only touch the small eye apertures.
export function eyelids(source:THREE.Material,index:number,center:number,eye:number,atlas?:{eyes:[number,number],y:number,portrait?:boolean}) {
  const [left,right,dy]=eyes[index];
  const material=source.clone();
  const blink={value:0};
  const where={value:atlas ? new THREE.Vector3(...atlas.eyes,atlas.y) : new THREE.Vector3(center+left,center+right,eye+dy)};
  const key=source.customProgramCacheKey();
  const uv=atlas?.portrait ? 'vFace.xy' : 'vMapUv';
  const sampler=atlas?.portrait ? 'faceSheet' : 'map';
  const size='vec2(textureSize('+sampler+',0))';
  const unit=atlas ? '2.18' : '1.';
  material.customProgramCacheKey=()=>key+'-lids';
  material.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer);
    shader.uniforms.eyeCentres=where;
    shader.uniforms.lid=blink;
    shader.fragmentShader='uniform vec3 eyeCentres; uniform float lid;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
        #include <map_fragment>
        if (lid>.001${atlas?.portrait ? ' && vFace.z>.25' : ''}) {
          vec2 pixel=${uv};
          pixel=vec2(pixel.x,1.-pixel.y)*${size};
          float x=min(abs(pixel.x-eyeCentres.x),abs(pixel.x-eyeCentres.y))/(9.8*${unit});
          float y=(pixel.y-eyeCentres.z)/${unit};
          float arc=1.-x*x;
          float top=-4.7*arc;
          float bottom=4.2*arc;
          float seam=mix(top,2.1*arc,lid);
          float cover=(1.-smoothstep(.81,1.06,x))*smoothstep(top-1.3,top+.6,y)*
            (1.-smoothstep(bottom-.25,bottom+1.3,y));
          if (cover>.0) {
            vec2 sampleUV=vec2(pixel.x,eyeCentres.z+(6.+.13*y)*${unit})/${size};
            vec3 skin=textureLod(${sampler},vec2(sampleUV.x,1.-sampleUV.y),0.).rgb;
            #ifdef FRAME_MESH
              skin=cleanFront(sampleUV*${size}-vec2(.5*(eyeCentres.x+eyeCentres.y),eyeCentres.z),
                eyeCentres.y-eyeCentres.x);
            #endif
            float closed=1.-smoothstep(seam-.6,seam+1.1,y);
            float lower=smoothstep(bottom-2.2*lid,bottom-2.2*lid+1.2,y);
            float lash=1.-smoothstep(.15,1.5,abs(y-seam));
            diffuseColor.rgb=mix(diffuseColor.rgb,skin*(.94-.22*lid),cover*max(closed,lower));
            diffuseColor.rgb*=1.-.72*cover*lash*lid;
          }
        }
      `);
  };
  return {material,blink};
}
