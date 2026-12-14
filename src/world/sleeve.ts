import * as THREE from 'three';

// Centre of the sleeve seam on each of the three 4 x 4 side sheets.
// The collar and arm use the same rest-space coordinates at the socket.
const seams=[
  [131,235],[401,225],[675,230],[954,242],
  [116,595],[401,580],[670,601],[950,596],
  [112,940],[390,939],[674,937],[952,935],
  [121,1280],[396,1290],[661,1296],[965,1296],
  [116,227],[396,255],[674,243],[957,250],
  [117,570],[392,597],[680,577],[948,593],
  [110,947],[389,956],[665,974],[946,962],
  [111,1301],[390,1291],[668,1299],[952,1292],
  [119,242],[397,227],[675,239],[961,245],
  [109,590],[376,585],[666,585],[945,577],
  [104,943],[399,945],[671,950],[956,939],
  [110,1282],[395,1281],[676,1287],[953,1284],
];

export function fitSleeve(index:number,map:THREE.Texture,group:THREE.Group,offset:number,width:number,arm=false) {
  const [cx,sy]=seams[index];
  const {width:w,height:h}=map.image as HTMLImageElement;
  const limit=(Math.floor(index%16/4)+1)*h/4-6;
  const mesh=group.children[0] as THREE.Mesh;
  const {position,normal}=mesh.geometry.attributes;
  const uv:number[]=[];
  const {clamp,smoothstep:smooth,lerp}=THREE.MathUtils;
  const n=new THREE.Vector3(),rounded=new THREE.Vector3();
  const narrow=[5,7,10,15,18,19,21,22,24,30,40,47].includes(index);
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),y=offset-position.getY(i);
    const outer=smooth(Math.abs(x)/width,.34,.69);
    const cap=smooth(y,-28,-8)*(1-smooth(y,64,121));
    const across=1-smooth(Math.abs(z),26,49);
    const coverage=arm ? 1 : outer*across;
    const radius=lerp(.78,1,smooth(y,-9,23));
    // Keep the front and back of the sleeve from mirroring a seam
    // around the far side of the arm as its depth starts decreasing.
    const wrapped=Math.atan2(z,Math.max(1,Math.abs(x)-width+27))*27;
    const around=lerp(z,wrapped,smooth(y,-8,20)*.74);
    const u=cx+around*(narrow ? .54 : .8)*radius;
    const v=Math.min(limit,sy+(y+9)*(y<0 ? .72 : (limit-sy)/103)+.001*z*z);
    uv.push(u/w,clamp(1-v/h,0,1),cap*coverage);
    // Both meshes share the sloping deltoid surface above the armpit.
    const blend=outer*(1-smooth(y,5,47))*smooth(y,-24,-7);
    if(blend>0){
      rounded.set((x-Math.sign(x)*width*.6)*.85,Math.max(4,32-y),z).normalize();
      n.fromBufferAttribute(normal,i).lerp(rounded,.85*blend).normalize();
      normal.setXYZ(i,n.x,n.y,n.z);
    }
  }
  mesh.geometry.setAttribute('sleeveUV',new THREE.Float32BufferAttribute(uv,3));
  const src=mesh.material as THREE.Material;
  const mat=src.clone(),key=src.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-sleeve';
  if(!arm) mat.addEventListener('dispose',()=>map.dispose());
  mat.onBeforeCompile=(shader,renderer)=>{
    src.onBeforeCompile(shader,renderer);
    shader.uniforms.sleeveSheet={value:map};
    const vary='varying vec3 vSleeve;\n';
    shader.vertexShader=vary+'attribute vec3 sleeveUV;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>','#include <uv_vertex>\nvSleeve=sleeveUV;');
    shader.fragmentShader=vary+'uniform sampler2D sleeveSheet;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
        diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(sleeveSheet,vSleeve.xy).rgb,vSleeve.z);
        #include <color_fragment>
      `);
  };
  mesh.material=mat;
}
