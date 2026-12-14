import * as THREE from 'three';
import { profileFace } from './profileFace';

// Actor sheet index -> profile sheet, ear axis, crown, eye, nose tip (x,y),
// lip seam and chin. Coordinates are absolute pixels in 1536 x 1024 atlases.
const views:Record<number,number[]>={
  0:[0,146,10,156,276,192,221,273],
  1:[0,444,21,158,572,194,222,266],
  2:[0,744,31,156,873,193,221,265],
  3:[0,1046,21,154,1183,191,219,269],
  4:[0,1353,27,151,1488,191,219,270],
  7:[0,137,361,489,275,525,558,608],
  8:[0,444,354,485,575,526,552,600],
  9:[0,733,354,482,877,522,554,604],
  10:[0,1060,356,484,1196,522,551,602],
  11:[0,1368,354,487,1501,526,555,604],
  12:[0,135,694,819,275,856,887,934],
  13:[0,448,691,816,578,854,882,933],
  14:[0,731,688,816,874,854,885,935],
  15:[0,1046,692,819,1187,858,887,936],
  16:[0,1357,695,820,1500,859,887,935],
  18:[1,138,23,156,271,192,221,275],
  19:[1,435,24,158,572,194,226,276],
  20:[1,740,19,147,875,187,215,260],
  21:[1,1048,32,158,1187,194,226,276],
  22:[1,1356,29,156,1490,194,222,266],
  23:[1,139,359,491,275,530,558,609],
  24:[1,443,358,491,575,532,559,610],
  27:[1,735,367,492,882,533,565,621],
  28:[1,1048,354,490,1184,528,557,608],
  29:[1,1358,357,491,1496,528,558,609],
  30:[1,138,694,824,276,862,890,944],
  31:[1,445,697,826,577,864,895,947],
  32:[1,741,695,825,881,862,891,945],
  33:[1,1053,698,824,1182,861,891,936],
  34:[1,1359,694,818,1500,859,888,946],
  35:[2,140,20,151,272,187,216,263],
  36:[2,440,21,153,571,190,218,266],
  37:[2,745,12,152,877,189,219,268],
  38:[2,1056,14,152,1185,188,218,264],
  39:[2,1365,26,153,1491,190,216,260],
  40:[2,131,355,482,272,519,549,600],
  41:[2,447,355,482,581,519,546,594],
  42:[2,755,354,483,893,520,548,598],
  43:[2,1068,365,486,1196,521,552,599],
  44:[2,1360,354,477,1503,514,546,594],
  45:[2,134,689,815,266,853,881,927],
  46:[2,437,689,816,574,853,882,927],
  47:[2,756,689,815,886,852,881,933],
};
// Skin silhouette relative to the tip, normalized to 71 units of
// ear-to-nose depth. The sample rows are defined by stops below.
const outlines:Record<number,number[]>={
  0:[-12,-3,-1,-7,-7,-6,-7,-7,-9,-9,-13],
  1:[-9,-3,0,-4,-7,-6,-7,-8,-11,-12,-14],
  2:[-9,-3,-1,-7,-8,-7,-8,-8,-12,-12,-14],
  3:[-9,-3,0,-7,-7,-6,-7,-7,-9,-9,-12],
  4:[-11,-3,-1,-7,-7,-5,-7,-7,-9,-8,-12],
  7:[-7,-2,0,-8,-7,-7,-8,-7,-9,-8,-11],
  8:[-10,-3,-1,-8,-8,-7,-8,-9,-11,-12,-14],
  9:[-9,-2,0,-4,-6,-5,-6,-6,-7,-7,-9],
  10:[-9,-3,-1,-7,-6,-6,-8,-8,-8,-10,-13],
  11:[-10,-3,0,-6,-7,-6,-9,-9,-9,-8,-10],
  12:[-13,-4,-1,-6,-8,-6,-8,-8,-10,-11,-13],
  13:[-10,-3,-1,-7,-7,-5,-7,-7,-9,-10,-14],
  14:[-9,-2,0,-6,-6,-5,-6,-6,-7,-7,-9],
  15:[-9,-3,0,-7,-6,-6,-7,-7,-10,-10,-13],
  16:[-10,-3,0,-6,-7,-6,-7,-8,-10,-11,-14],
  18:[-9,-3,0,-6,-8,-7,-9,-8,-10,-10,-14],
  19:[-7,-2,-1,-5,-8,-8,-9,-8,-10,-9,-12],
  20:[-9,-3,-1,-5,-8,-7,-8,-9,-11,-12,-14],
  21:[-7,-2,0,-4,-8,-8,-9,-8,-10,-9,-12],
  22:[-8,-2,-1,-6,-8,-8,-9,-9,-12,-12,-14],
  23:[-8,-2,-1,-8,-7,-7,-8,-7,-9,-9,-13],
  24:[-9,-1,-1,-8,-8,-8,-8,-9,-10,-11,-13],
  27:[-7,-1,0,-7,-7,-7,-8,-7,-8,-10,-17],
  28:[-8,-2,-1,-8,-7,-8,-8,-7,-9,-9,-13],
  29:[-8,-3,-1,-6,-8,-7,-8,-8,-9,-10,-13],
  30:[-8,-2,-1,-7,-7,-6,-8,-7,-8,-10,-13],
  31:[-9,-2,0,-4,-8,-7,-8,-9,-9,-10,-13],
  32:[-8,-2,0,-7,-7,-6,-8,-7,-8,-9,-14],
  33:[-9,-3,-1,-3,-8,-7,-9,-8,-11,-12,-13],
  34:[-9,-2,-1,-8,-8,-7,-8,-8,-9,-11,-16],
  35:[-9,-3,-1,-7,-8,-8,-9,-9,-11,-11,-13],
  36:[-9,-3,-1,-8,-7,-7,-8,-7,-9,-9,-12],
  37:[-10,-3,0,-7,-8,-7,-9,-8,-9,-9,-13],
  38:[-9,-3,-1,-7,-7,-6,-8,-8,-10,-9,-13],
  39:[-9,-3,-1,-8,-8,-7,-8,-9,-11,-11,-14],
  40:[-13,-4,-1,-5,-8,-7,-9,-8,-10,-10,-13],
  41:[-10,-3,0,-7,-7,-6,-7,-7,-9,-9,-12],
  42:[-8,-2,0,-7,-7,-6,-8,-7,-9,-9,-14],
  43:[-10,-3,-1,-6,-8,-8,-11,-10,-10,-9,-11],
  44:[-9,-2,0,-6,-6,-6,-7,-6,-8,-7,-10],
  45:[-9,-3,-1,-6,-8,-7,-9,-9,-11,-11,-13],
  46:[-9,-3,-1,-6,-8,-7,-9,-9,-11,-11,-13],
  47:[-10,-3,-1,-7,-8,-7,-9,-9,-10,-10,-14],
};
export const profileSheet=(index:number)=>views[index]?.[0];

// Distance in source pixels from nose tip to brow and bridge. Above
// the eye the outline of the nose alone would include studio background.
const bridge=[
  [22,19],[19,20],[16,19],[23,23],[25,25],null,
  null,[26,24],[19,21],[24,23],[21,21],[24,23],
  [23,17],[10,20],[26,25],[19,20],[22,22],null,
  [22,23],[22,22],[16,19],[23,20],[19,19],[22,23],
  [22,22],null,null,[21,22],[22,22],[24,24],
  [20,23],[24,22],[21,22],[16,19],[24,18],[16,22],
  [21,21],[24,23],[23,23],[19,20],[23,21],[22,22],
  [22,16],[25,22],[26,25],[19,21],[20,21],[23,22],
];

export function profileProjection(index:number,map:THREE.Texture,nose:number,lip:number,crown:number,span:number,frames=false){
  const [,ear,top,eye,tip,ny,my,chin]=views[index];
  const smooth=THREE.MathUtils.smoothstep, lerp=THREE.MathUtils.lerp;
  const coords:number[]=[];
  const face=profileFace(index,eye,nose,lip,span,false,frames);
  const depth=(tip-ear)/71;
  const [brow,root]=bridge[index]!;
  const stops=[eye-11,eye+1,eye+8,ny-12,ny,ny+10,ny+17,my-4,my,my+6,my+16,chin-15,chin-6];
  const depths=[-brow/depth,-root/depth,...outlines[index]];
  function row(y:number) {
    return y<0 ? lerp(eye,top+7,y/crown)
      : y<nose ? lerp(eye,ny,y/nose)
      : y<lip ? lerp(ny,my,(y-nose)/(lip-nose))
      : lerp(my,chin-5,(y-lip)/(66-lip));
  }
  function contour(y:number) {
    const sy=row(y);
    let i=0;
    while(i<stops.length-2 && sy>stops[i+1]) i++;
    const u=THREE.MathUtils.clamp((sy-stops[i])/(stops[i+1]-stops[i]),0,1);
    return 73+lerp(depths[i],depths[i+1],u);
  }
  function project(x:number,y:number,z:number,f:number) {
    const nearEar=(1-smooth(Math.abs(z-2),12,49))*smooth(y,-22,0)*(1-smooth(y,37,64));
    const sy=row(y)+nearEar*(7+.16*Math.min(28,y));
    // The static temple layer stops short of the eye. Only the registered
    // projection can sample the pupil, nose tip and lip seam.
    const sx=ear+THREE.MathUtils.clamp((z-2)*depth,-64,tip-ear-29);
    const edge=ear+(contour(y)-2)*depth-2*(1-smooth(Math.abs(row(y)-ny-7),1,5));
    face.project(x,y,z,ear+Math.max(-64,(z-2)*depth),row(y),edge);
    const cheek=smooth(y,5,24);
    const front=1-smooth(f,.42+.085*cheek,.76+.11*cheek);
    const headwear=index===27 || index===10;
    const weight=front*(headwear ? smooth(f,-.95,-.62) : smooth(f,-.64,-.29))*
      (1-smooth(y/crown,.59,.94))*(1-smooth(y,53,66));
    coords.push(sx/1536,1-sy/1024,weight);
  }
  function neck(group:THREE.Group,eyeY:number) {
    const mesh=group.children[0] as THREE.Mesh;
    const src=mesh.material as THREE.Material;
    const material=src.clone();
    material.onBeforeCompile=src.onBeforeCompile;
    const key=src.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-neck';
    const {position}=mesh.geometry.attributes;
    // Avoid projecting the front scarf, beard or long hair onto neck skin.
    const highCollar=[2,39].includes(index);
    const uv:number[]=[];
    for(let i=0;i<position.count;i++){
      const z=position.getZ(i),y=eyeY-position.getY(i);
      const sx=ear+THREE.MathUtils.clamp(z*1.28+12,-11,43);
      const sy=lerp(my+6,chin+(highCollar ? -9 : 3),smooth(y,34,78));
      const underChin=1-smooth(y,60,74);
      const mask=smooth(z,-32,-15)*(1-smooth(z,22+underChin*14,32+underChin*15))*
        (1-smooth(y,71,80));
      uv.push(sx/1536,1-sy/1024,mask);
    }
    mesh.material=material;
    apply(mesh,material,uv);
  }
  function apply(mesh:THREE.Mesh,material:THREE.Material,uv=coords) {
    mesh.geometry.setAttribute('portraitSide',new THREE.Float32BufferAttribute(uv,3));
    if(uv===coords) material.addEventListener('dispose',()=>map.dispose());
    const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-actor-side';
    material.onBeforeCompile=(shader,renderer)=>{
      compile.call(material,shader,renderer);
      shader.uniforms.portraitSheet={value:map};
      const vary='varying vec3 vPortraitSide;\n';
      shader.vertexShader=vary+'attribute vec3 portraitSide;\n'+shader.vertexShader.replace(
        '#include <uv_vertex>','#include <uv_vertex>\nvPortraitSide=portraitSide;');
      shader.fragmentShader=vary+'uniform sampler2D portraitSheet;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`
          vec3 sideRGB=texture2D(portraitSheet,vPortraitSide.xy).rgb;
          #ifdef FRAME_MESH
            sideRGB=cleanSide(vec2(vPortraitSide.x,1.-vPortraitSide.y)*vec2(textureSize(portraitSheet,0))-sideEye.xy,sideRGB);
          #endif
          diffuseColor.rgb=mix(diffuseColor.rgb,sideRGB,vPortraitSide.z);
          #include <color_fragment>
        `);
    };
  }
  return {project,apply,contour,neck,face};
}
