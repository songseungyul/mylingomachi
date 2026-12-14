import * as THREE from 'three';

// Rear centre, hairline, collar and shoulder line, then profile axis,
// ear centre and collar. Coordinates are in the two rows of tailoring.webp.
const landmarks:Record<number,number[]>={
  5: [185,193,245,301,175,602,694],
  34:[528,181,208,284,521,580,654],
  17:[888,180,236,295,876,582,685],
  26:[1246,181,265,301,1221,588,714],
  31:[1601,205,266,308,1573,602,715],
};
export const hasTailoring=(index:number)=>index in landmarks;

export function tailoring(index:number,source:THREE.Material,map:THREE.Texture) {
  const full=hasTailoring(index);
  const tied=[2,8,12,13,15,16,22,23,33,39,45,46].includes(index);
  const hat=[0,1,4,9,10,14,27,37,38].includes(index);
  const grey=[7,11,19,21,23,36,43,44].includes(index);
  const [cx,hair,collar,shoulder,axis,ear,edge]=landmarks[index] ?? landmarks[grey ? 31 : tied ? 26 : 17];
  const material=source.clone();
  const key=source.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-tailoring';
  material.addEventListener('dispose',()=>map.dispose());
  material.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer);
    shader.uniforms.garment={value:map};
    shader.uniforms.greyHair={value:grey ? 1 : 0};
    const vary='varying vec3 backView,sideView;\n';
    shader.vertexShader=vary+'attribute vec3 backFit,sideFit;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>','#include <uv_vertex>\nbackView=backFit; sideView=sideFit;');
    shader.fragmentShader=vary+'uniform sampler2D garment; uniform float greyHair;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
        vec3 rear=texture2D(garment,backView.xy).rgb;
        vec3 profile=texture2D(garment,sideView.xy).rgb;
        vec3 sampleColor=mix(profile,rear,backView.z);
        // Lift dark strands continuously without inverting the tonal ramp
        // across the warm skin at the root of the ear.
        float silver=greyHair*(1.-smoothstep(.035,.32,sampleColor.r));
        sampleColor=mix(sampleColor,sqrt(sampleColor)*vec3(.86,.87,.91),silver);
        diffuseColor.rgb=mix(diffuseColor.rgb,sampleColor,sideView.z);
        #include <color_fragment>
      `);
  };
  const smooth=THREE.MathUtils.smoothstep, clamp=THREE.MathUtils.clamp;
  // Project in bind pose. Each projection follows the moving limb and the
  // cross-fade stays on the body as the camera moves around it.
  function project(back:number[],side:number[],kind:string,x:number,y:number,z:number,f:number) {
    // Use the angle around the skull, not the depth of the jaw. As the jaw
    // tapers inwards it would otherwise project the ear a second time.
    if (!full) {
      const dy=y+66;
      const nape=smooth(-f,.17,.48);
      const rise=hat ? smooth(dy,-20,-10) : smooth(dy,-69,-35);
      const temple=smooth(dy,-21,12);
      const mask=(1-smooth(f,.44-.18*temple,.76-.16*temple))*rise*(1-smooth(dy,39,55));
      const arc=smooth(-f,.19,.88);
      const by=hair+(dy-24-11*arc)*1.56-(tied ? 13*(1-arc) : 0);
      const under=smooth(dy,11,34)*smooth(-f,.05,.28);
      const sy=ear+(dy-7)*1.61+under*13;
      const sx=axis+clamp(94*f,-30+under*11,60);
      const span=1.14-.39*smooth(dy,2,32);
      back.push((cx-x*span)/1774,1-clamp(by,47,collar-9)/887,nape);
      side.push(sx/1774,1-clamp(sy,491,edge-10)/887,mask);
      return;
    }
    const head=kind==='head', sleeve=kind==='fabric';
    const rear=smooth(-f,.23,.82);
    const line=index===34 ? -8 : index===5 || index===17 ? 7 : 14;
    const u=clamp((y+32)/(line+32),0,1);
    const v=clamp((y-line)/(44-line),0,1);
    let by=THREE.MathUtils.lerp(hair+7,collar,u)+(shoulder-collar)*v+Math.max(0,y-44)*1.37;
    let sy=THREE.MathUtils.lerp(ear+41,edge,u)+(shoulder-collar)*v+Math.max(0,y-44)*1.37;
    let radius=36+v*v*105+Math.max(0,y-44)*.46;
    let depth=29+v*21+Math.max(0,y-44)*.22;
    let weight=(1-smooth(f,.12,.69))*(1-smooth(y,109,155));
    if (head) {
      by=hair+(y+32)*1.5;
      sy=ear+(y+66)*1.52;
      radius=62-24*smooth(y,-65,-21);
      depth=71;
      weight=(1-smooth(f,.32,.77))*smooth(y,-132,-94)*(1-smooth(y,-30,-6));
    }
    if(!head && !sleeve && (index===31 || index===26)) {
      // The front edge of a round neckline dips under the collarbone.
      // Keep the side projection within the knitted panel at that seam.
      sy+=v*(index===31 ? 25 : 12);
      depth-=v*9;
    }
    if (sleeve) {
      by=shoulder+21+(y-32)*1.19;
      sy=edge+83+(y-32)*1.18;
      radius=139+17*smooth(y,32,79);
      depth=47;
      weight=(1-smooth(f,.32,.94))*(1-smooth(y,84,128));
    }
    const bx=cx-clamp(x*1.38,-radius,radius);
    const sx=axis+clamp(z*1.47,-depth,depth);
    back.push(bx/1774,1-clamp(by,45,435)/887,rear);
    side.push(sx/1774,1-clamp(sy,471,879)/887,weight);
  }
  return {material,project,full};
}
