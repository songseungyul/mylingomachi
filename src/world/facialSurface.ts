import * as THREE from 'three';

// Symmetric depth template measured from the 48 cast portraits. Median
// of 468 landmarks after aligning pupils (36 units apart) and chin (66).
// 2-unit spacing, y=-18..64, |x|=0..38. Values in tenths of a unit.
const depths=[
  [127,127,127,128,130,133,137,142,148,155,165,176,190,207,230,262,298,331,362,403],
  [122,122,122,123,125,128,131,136,141,148,158,169,182,198,220,248,277,317,361,405],
  [119,119,119,120,122,125,130,134,138,144,154,164,175,190,209,233,265,311,363,409],
  [119,118,118,119,122,128,134,138,141,148,156,164,173,185,200,222,259,308,365,409],
  [119,119,120,122,128,136,145,150,154,159,165,170,177,187,198,219,252,299,348,404],
  [122,123,125,129,138,151,162,169,173,175,178,182,187,193,204,220,244,287,342,405],
  [125,127,133,142,155,170,181,187,188,188,189,193,198,204,213,226,249,289,345,414],
  [127,130,140,157,175,189,198,199,196,195,197,201,207,215,225,238,259,292,342,411],
  [125,129,144,169,191,202,206,204,200,200,203,209,218,229,240,251,266,292,335,393],
  [117,124,144,176,203,212,211,207,204,205,209,217,230,248,256,266,279,302,339,395],
  [104,112,138,176,206,218,214,208,206,208,213,222,235,249,262,274,289,308,340,393],
  [89,97,124,164,196,207,206,204,203,205,210,218,228,242,258,272,287,303,327,375],
  [75,82,107,145,179,195,199,200,202,204,209,216,225,238,252,266,281,294,315,360],
  [59,65,88,125,159,179,190,196,200,204,209,215,222,232,244,258,273,285,306,351],
  [43,50,74,108,143,166,180,189,195,200,205,209,215,223,234,246,259,275,301,346],
  [27,35,57,93,131,156,171,179,186,192,197,202,207,214,223,234,248,269,303,359],
  [11,18,38,73,116,148,164,171,178,183,188,193,199,206,214,225,239,265,311,390],
  [-3,3,16,46,95,136,157,166,171,176,180,185,192,200,209,219,233,259,306,387],
  [-10,-7,3,26,66,112,139,157,165,169,173,179,186,196,206,216,229,252,294,363],
  [-12,-12,-3,18,45,78,117,150,163,165,169,174,182,192,204,215,227,252,296,363],
  [-14,-13,-5,15,41,70,121,157,165,166,168,173,179,189,200,212,229,259,315,410],
  [-7,-6,8,34,65,84,118,155,167,169,171,173,178,187,199,213,232,262,320,420],
  [13,22,53,91,114,122,137,154,166,170,173,176,181,189,202,218,237,264,311,397],
  [84,87,97,110,127,138,146,154,163,170,176,180,185,194,206,223,246,272,318,390],
  [100,102,102,107,120,132,141,149,159,168,177,184,191,199,211,226,248,281,345,449],
  [95,96,97,100,110,122,133,145,157,168,179,189,196,204,215,229,250,287,356,483],
  [90,92,93,97,105,116,129,147,164,176,185,195,203,211,221,236,258,295,358,464],
  [91,94,97,101,111,120,137,159,182,194,198,205,212,220,231,249,276,317,374,458],
  [104,109,111,119,130,146,166,187,207,212,212,216,221,230,243,266,302,357,426,501],
  [123,124,128,134,142,152,161,183,202,213,217,223,230,241,254,279,321,392,487,554],
  [113,115,116,121,130,139,156,175,197,207,217,226,236,249,265,289,328,389,488,573],
  [106,108,111,117,132,143,162,178,193,209,220,229,240,255,275,306,347,397,487,578],
  [113,114,118,125,138,151,168,182,194,209,225,236,247,265,289,330,389,445,514,594],
  [125,126,129,134,147,158,169,185,196,209,229,246,258,281,311,356,436,490,548,616],
  [135,135,137,140,150,161,170,185,199,212,231,252,271,302,338,387,454,516,575,637],
  [136,137,139,142,150,162,170,184,204,218,236,262,284,326,367,410,471,533,594,656],
  [133,135,139,141,148,160,171,184,205,224,245,278,307,352,395,436,491,551,611,672],
  [132,133,137,140,146,159,174,183,209,234,259,298,331,373,417,462,513,569,628,687],
  [132,133,136,141,145,158,175,190,220,254,289,329,357,396,440,486,536,589,645,703],
  [134,136,139,143,147,164,184,200,242,277,313,351,384,422,464,509,558,609,663,718],
  [142,144,149,152,157,180,206,227,268,304,336,372,409,447,488,532,579,629,681,735],
  [161,164,171,176,183,207,237,256,290,326,360,396,432,471,511,555,601,649,700,751],
];
const {lerp,clamp,smoothstep:smooth}=THREE.MathUtils;

// Keep the measured silhouette at the centre. Past the bridge, anchor
// cheeks to the skull so the nostril and lip contours cannot crease them.
export function faceDepth(x:number,y:number,nose:number,lip:number,axis:number,tip:number) {
  const v=y<0 ? y : y<nose ? 21*y/nose : y<lip ? lerp(21,39,(y-nose)/(lip-nose))
    : lerp(39,66,(y-lip)/(66-lip));
  const u=clamp(Math.abs(x)*.5,0,19),r=clamp((v+18)*.5,0,41);
  const j=Math.min(40,Math.floor(r)),i=Math.min(18,Math.floor(u));
  const a=depths[j],b=depths[j+1];
  const center=.1*lerp(a[0],b[0],r-j);
  const depth=.1*lerp(lerp(a[i],a[i+1],u-i),lerp(b[i],b[i+1],u-i),r-j);
  const lateral=Math.abs(x);
  // A flatter sampling grid across the pupil would turn edge-on all at
  // once. Round the orbital rim and carry the lip corners around the jaw.
  const socket=smooth(lateral,6,14)*(1-smooth(lateral,24,33))*Math.exp(-v*v/112);
  const roll=smooth(lateral,3,21)*Math.exp(-((v-39)**2)/100);
  const surface=depth+socket*(lateral-18)*.36+roll*2.8;
  return lerp(axis+center,tip,smooth(lateral,2,15))-surface;
}

// Left and right pupils, eye line, nose, mouth and chin in the 4x4 sheets.
const points=[
  [109,192,153,207,242,303],
  [405,483,159,216,245,297],
  [703,782,159,216,243,298],
  [990,1072,156,210,241,303],
  [108,191,496,548,584,642],
  [404,484,495,552,582,638],
  [695,782,496,553,592,656],
  [990,1075,498,555,594,657],
  [116,195,831,892,920,975],
  [399,486,819,879,916,980],
  [697,779,827,885,921,980],
  [990,1073,835,893,928,989],
  [116,200,1166,1221,1254,1309],
  [409,490,1164,1221,1250,1306],
  [696,779,1163,1218,1254,1315],
  [988,1070,1166,1223,1254,1310],
  [106,186,162,219,249,304],
  [403,485,159,210,246,306],
  [695,775,159,213,245,304],
  [993,1072,164,219,252,312],
  [107,186,453,509,539,592],
  [403,484,499,551,589,651],
  [700,779,492,549,578,630],
  [991,1071,497,552,584,642],
  [107,187,840,896,931,989],
  [402,484,832,888,919,982],
  [701,782,829,890,917,972],
  [990,1075,841,896,935,1000],
  [108,190,1164,1220,1250,1311],
  [406,485,1166,1221,1255,1314],
  [699,778,1159,1209,1242,1300],
  [995,1072,1167,1220,1255,1312],
  [108,186,159,212,241,299],
  [408,482,156,214,238,292],
  [698,779,138,193,227,290],
  [987,1069,154,209,240,300],
  [110,188,496,547,576,632],
  [404,481,491,544,576,632],
  [700,777,488,540,572,627],
  [992,1069,492,548,573,627],
  [111,190,832,884,916,973],
  [405,484,825,878,909,966],
  [699,782,826,880,913,973],
  [993,1072,838,892,927,987],
  [110,196,1150,1206,1242,1303],
  [403,480,1163,1222,1246,1300],
  [701,782,1159,1215,1245,1301],
  [991,1072,1160,1216,1248,1307],
];
export function portraitEyes(index:number) {
  const [left,right,y]=points[index];
  return {eyes:[left,right] as [number,number],y,portrait:true};
}

export function bindPortrait(mesh:THREE.Mesh,material:THREE.Material,index:number,
    texture:THREE.Texture,nose:number,lip:number,eyeSpan:number) {
  const [left,right,eye,tip,mouth,chin]=points[index];
  const {width,height}=texture.image as HTMLImageElement;
  const {position}=mesh.geometry.attributes;
  const uv:number[]=[];
  const cap=[0,1,4,9,10,14,27,37,38].includes(index);
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i),y=66-position.getY(i),z=position.getZ(i);
    const sx=(left+right)*.5+x*(right-left)/eyeSpan;
    const sy=y<nose ? lerp(eye,tip,y/nose) : y<lip ? lerp(tip,mouth,(y-nose)/(lip-nose))
      : lerp(mouth,chin,(y-lip)/(66-lip));
    const weight=smooth(z,24,43)*(1-smooth(Math.abs(x),28,37))*
      smooth(y,cap ? -21 : -39,cap ? -10 : -21)*(1-smooth(y,48,61));
    uv.push(clamp(sx/width,0,1),clamp(1-sy/height,0,1),weight);
  }
  mesh.geometry.setAttribute('faceUV',new THREE.Float32BufferAttribute(uv,3));
  const key=material.customProgramCacheKey(),compile=material.onBeforeCompile;
  material.customProgramCacheKey=()=>key+'-registered-face';
  material.addEventListener('dispose',()=>texture.dispose());
  material.onBeforeCompile=(shader,renderer)=>{
    compile.call(material,shader,renderer);
    shader.uniforms.faceSheet={value:texture};
    const vary='varying vec3 vFace;\n';
    shader.vertexShader=vary+'attribute vec3 faceUV;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>','#include <uv_vertex>\nvFace=faceUV;');
    // Replace the front sample before the eyelid animation and the
    // lateral projections, leaving their masks and timing intact.
    shader.fragmentShader=vary+'uniform sampler2D faceSheet;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
        #include <map_fragment>
        vec3 details=texture2D(faceSheet,vFace.xy,-.35).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb,details,vFace.z);
        #ifdef FRAME_MESH
          vec2 delta=vec2(vFace.x,1.-vFace.y)*vec2(textureSize(faceSheet,0))
            -vec2(.5*(eyeCentres.x+eyeCentres.y),eyeCentres.z);
          diffuseColor.rgb=mix(diffuseColor.rgb,cleanFront(delta,eyeCentres.y-eyeCentres.x),
            eyeBand()*smoothstep(9.,26.,vTemple.y));
        #endif
      `);
  };
}
