import * as THREE from 'three';
import { profileSheet } from './actorProfile';

// Rear photo landmarks in sheet pixels, keyed by figure, not chapter.
// Centre, crown, last strands and collar. Long hair continues past the collar.
const rear:Record<number,number[]>={
  0:[157,7,241,258],1:[461,12,235,271],2:[769,23,235,261],3:[1080,9,252,285],4:[1385,19,245,268],
  7:[155,359,578,609],8:[463,360,572,612],9:[768,353,565,591],10:[1073,355,574,640],11:[1382,355,584,621],
  12:[157,687,893,949],13:[459,687,910,949],14:[768,691,900,936],15:[1072,687,900,946],16:[1383,689,900,942],
  18:[156,15,254,285],19:[463,24,250,282],20:[768,12,231,286],21:[1075,24,253,280],22:[1381,17,236,285],
  23:[155,358,595,625],24:[463,359,599,635],27:[767,360,590,651],28:[1076,359,593,630],29:[1380,354,590,620],
  30:[157,702,937,969],31:[463,706,944,997],32:[768,696,937,965],33:[1076,708,926,979],34:[1382,690,932,956],
  35:[155,26,267,313],36:[462,25,255,278],37:[768,14,254,278],38:[1075,24,256,281],39:[1383,32,243,268],
  40:[155,357,586,602],41:[462,352,591,619],42:[767,359,593,619],43:[1074,367,600,648],44:[1383,366,578,593],
  45:[155,704,923,970],46:[463,702,921,958],47:[768,705,940,996],
  5:[188,84,449,530],6:[534,88,440,495],17:[886,72,452,538],26:[1243,83,452,570],25:[1597,72,457,563],
};

export const napeSheet=(index:number)=>profileSheet(index) ?? 3;

// Project the same photograph across both surfaces in their rest pose.
// Separate UVs stay attached to the skin as the neck twists.
export function bindNape(index:number,map:THREE.Texture,group:THREE.Group,eyeY:number,part:'head'|'neck'|'hair'|'bun'|'tail') {
  const [cx,top,line,collar]=rear[index];
  const {width,height}=map.image as HTMLImageElement;
  const mesh=group.children[0] as THREE.Mesh;
  const src=mesh.material as THREE.Material;
  const material=part==='head' ? src : src.clone();
  const {position,color,normal}=mesh.geometry.attributes;
  const coords:number[]=[];
  const {smoothstep:smooth,lerp,clamp}=THREE.MathUtils;
  const scale=width===1774 ? 2.85 : 1.75;
  const crown=eyeY-position.getY(0);
  const direction=new THREE.Vector3(),radial=new THREE.Vector3();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),y=eyeY-position.getY(i);
    const neck=smooth(y,14,52);
    const half=scale*lerp(43,25,neck);
    let u=cx-clamp(x*scale,-half,half);
    const row=y<0 ? lerp(line-38*scale,top+8,clamp(y/crown,0,1))
      : y<43 ? lerp(line-38*scale,line,y/43)
      : lerp(line,collar,(y-43)/30);
    let weight=smooth(-z,6,27);
    if(part==='head'){
      const ear=smooth(y,-30,-7)*(1-smooth(y,25,49));
      weight*=(1-smooth(y/crown,.67,.94))*(1-ear*smooth(Math.abs(x),28,41));
    }
    if(part==='head' || part==='neck'){
      // Share a lighting normal across the occipital seam, tapering
      // back to the actual scalp and trapezius away from the contact.
      const contact=smooth(y,12,30)*(1-smooth(y,42,62))*smooth(-z,7,25);
      radial.set(x,-3,z+4).normalize();
      direction.fromBufferAttribute(normal,i).lerp(radial,.86*contact).normalize();
      normal.setXYZ(i,direction.x,direction.y,direction.z);
    }
    if(part==='neck'){
      weight*=1-smooth(y,86,108);
      const light=lerp(color.getX(i),.76+.24*smooth(y,30,61),weight);
      color.setXYZ(i,light,light,light);
    }
    // Keep hair from the hanging ponytail off the skin underneath.
    // The warm skin beside the tie is on the same sheet.
    let v=row;
    if(part==='neck' && [12,22,46].includes(index)){
      const [nx,,base,edge]=rear[index===12 ? 1 : index===22 ? 20 : 39];
      u=nx-clamp(x*scale,-40,40);
      v=lerp(base,edge-4,clamp((y-43)/30,-.5,1));
      weight*=1-smooth(y,64,77);
    }
    if(part==='hair'){
      u=cx-clamp(x*scale,-52*scale,52*scale);
      v=line+scale*(y-43)*.53;
      weight=smooth(-z,0,16)*smooth(y,-32,10);
    }
    if(part==='bun'){
      u=cx-x*scale*.72;
      v=line+(y-49)*scale*.74;
      weight=1;
    }
    if(part==='tail'){
      u=cx-x*(.69+.47*smooth(y,14,68));
      v=line-49+y*.91;
      weight=1;
    }
    const end=part==='tail' ? collar+42 : Math.min(collar+scale*22,height-5);
    coords.push(u/width,1-clamp(v,top+6,end)/height,weight);
  }
  mesh.geometry.setAttribute('napeUV',new THREE.Float32BufferAttribute(coords,3));
  const compile=src.onBeforeCompile,key=src.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-nape';
  if(part==='head') material.addEventListener('dispose',()=>map.dispose());
  material.onBeforeCompile=(shader,renderer)=>{
    compile.call(src,shader,renderer);
    shader.uniforms.napeSheet={value:map};
    const vary='varying vec3 vNape;\n';
    shader.vertexShader=vary+'attribute vec3 napeUV;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>','#include <uv_vertex>\nvNape=napeUV;');
    shader.fragmentShader=vary+'uniform sampler2D napeSheet;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
        diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(napeSheet,vNape.xy).rgb,vNape.z);
        #include <color_fragment>
      `);
  };
  mesh.material=material;
}
