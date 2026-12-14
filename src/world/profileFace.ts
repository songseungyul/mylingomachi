import * as THREE from 'three';
import alignment from './profileAlignment.json';
import { frameStyle } from './spectacles';

// Optical-flow measurements in the common facial surface. Each cast slot
// has a negative-X and a positive-X grid, in that order. Each point gives
// (front du, dv, side du, dv) in quarter texels, at 6-unit intervals from
// |x|=6..30 and y=-12..48 relative to the eye line.
function alignmentField(index:number,mesh:THREE.Mesh) {
  const {position,profileFace}=mesh.geometry.attributes;
  const shifts=new Int8Array(position.count*4);
  const {lerp,smoothstep,clamp}=THREE.MathUtils;
  for(let i=0;i<position.count;i++) {
    if(!profileFace.getW(i)) continue;
    const x=position.getX(i),y=66-position.getY(i),ax=Math.abs(x);
    const grid=alignment[index*2+Number(x>0)];
    const fade=smoothstep(ax,2,9)*(1-smoothstep(ax,26,35))*
      smoothstep(y,-19,-11)*(1-smoothstep(y,44,54));
    if(!fade) continue;
    const u=clamp(ax/6-1,0,4),v=clamp(y/6+2,0,10);
    const col=Math.min(Math.floor(u),3),row=Math.min(Math.floor(v),9);
    for(let j=0;j<4;j++) {
      const k=4*(row*5+col)+j;
      const a=lerp(grid[k],grid[k+4],u-col);
      const b=lerp(grid[k+20],grid[k+24],u-col);
      shifts[i*4+j]=Math.round(lerp(a,b,v-row)*fade);
    }
  }
  mesh.geometry.setAttribute('profileShift',new THREE.Int8BufferAttribute(shifts,4));
}

// Visible pupil and mouth corner (absolute x in the side photographs).
// Indexed by cast slot, including the five people in sushi-cast.
const features=[
  [240,242],[544,539],[845,837],[1150,1148],[1458,1456],[288,272],
  [635,623],[242,239],[544,536],[841,839],[1166,1157],[1470,1461],
  [240,238],[546,543],[842,838],[1157,1151],[1467,1462],[991,990],
  [237,233],[539,534],[845,837],[1155,1148],[1458,1453],[240,239],
  [544,535],[1713,1716],[1349,1337],[847,844],[1148,1145],[1459,1457],
  [239,241],[545,539],[844,845],[1153,1146],[1466,1462],[239,237],
  [540,537],[846,845],[1156,1157],[1462,1456],[236,236],[548,548],
  [860,859],[1165,1157],[1475,1466],[234,227],[543,536],[853,849],
];

// View-dependent projection for the front half of the skull. Keep the
// existing ear, hair and nape projections independent of the camera.
export function profileFace(index:number,eye:number,nose:number,lip:number,
    eyeSpan:number,atlas=false,frames=false) {
  const [pupil,corner]=features[index];
  const glasses=!frames && !!frameStyle(index);
  const width=atlas ? 1774 : 1536,height=atlas ? 887 : 1024;
  const {smoothstep:smooth,lerp}=THREE.MathUtils;
  const coords:number[]=[];
  function project(x:number,y:number,z:number,sx:number,sy:number,edge:number) {
    // Between front and profile, an oblique view still sees some of the
    // width of an eye or a smile. Register each to its front counterpart
    // there, then return to the photo's true depth coordinate at 90°.
    const lateral=Math.abs(x)*36/eyeSpan;
    const orbit=(1-smooth(Math.abs(y),9,nose*.84))*(1-smooth(lateral,25,36));
    const lips=(1-smooth(Math.abs(y-lip),5,12))*(1-smooth(lateral,21,31));
    const inset=edge-(atlas ? 3.5 : 2.5);
    // Soft border compression keeps several distinct samples along the
    // ridge even where the mesh extends beyond the measured photo edge.
    const u=sx<inset-5 ? sx : inset-5*Math.exp((inset-5-sx)/5);
    const outer=atlas ? 1.65 : 1.46;
    const eyeU=lateral<18 ? lerp(inset,pupil,lateral/18) : pupil-(lateral-18)*outer;
    const mouthU=lateral<18 ? lerp(inset,corner,lateral/18) : corner-(lateral-18)*outer;
    let oblique=lerp(u,eyeU,orbit*(glasses ? .24 : .95));
    oblique=lerp(oblique,mouthU,lips*.68);
    const mask=smooth(z,14,38)*smooth(y,-29,-14)*(1-smooth(y,49,64));
    // The restored side eyes have their own landmarks. Keep their pupils
    // registered to the sockets behind the fixed rims, even at full profile.
    const side=frames ? lerp(u,eyeU,orbit*.4) : u;
    coords.push(side/width,1-sy/height,Math.min(oblique,inset)/width,mask);
  }
  function apply(mesh:THREE.Mesh,material:THREE.Material) {
    mesh.geometry.setAttribute('profileFace',new THREE.Float32BufferAttribute(coords,4));
    alignmentField(index,mesh);
    const key=material.customProgramCacheKey(),compile=material.onBeforeCompile;
    const sampler=atlas ? 'map' : 'portraitSheet';
    material.customProgramCacheKey=()=>key+'-profile-face';
    material.onBeforeCompile=(shader,renderer)=>{
      compile.call(material,shader,renderer);
      shader.uniforms.sideEye={value:new THREE.Vector3(pupil,eye,glasses ? 1 : 0)};
      const front=atlas ? {width,height} : shader.uniforms.faceSheet?.value.image;
      shader.uniforms.texelStep={value:new THREE.Vector4(front ? .25/front.width : 0,
        front ? .25/front.height : 0,.25/width,.25/height)};
      const vary='varying vec4 vSideFace; varying vec3 vHeadView;\n';
      shader.vertexShader=vary+'attribute vec4 profileFace, profileShift; uniform vec4 texelStep; uniform vec3 sideEye;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`
          #include <begin_vertex>
          // Measure yaw once about the head, including its animated pose.
          // Perspective cameras can orbit the actor away from screen centre.
          vec3 toward=isOrthographic ? vec3(0.,0.,1.) :
            -(modelViewMatrix*vec4(0.,55.,0.,1.)).xyz;
          vec2 turn=vec2(dot(toward,modelViewMatrix[0].xyz),dot(toward,modelViewMatrix[2].xyz));
          vHeadView=vec3(position.x,turn/max(length(turn),1.e-9));
          vSideFace=profileFace;
          // Move the two sets of landmarks into registration before the
          // colour handoff. This is pose driven, with no frame history.
          float yawCos=vHeadView.z;
          float nearSide=smoothstep(0.,9.,position.x*sign(vHeadView.y));
          float eyeBand=1.-smoothstep(11.,23.,abs(66.-position.y));
          float pivot=.43-eyeBand*(.08+.086*sideEye.z);
          #ifdef FRAME_MESH
            pivot+=.095*eyeBand;
          #endif
          float progress=1.-smoothstep(max(.01,pivot-.30),pivot+.30,yawCos);
          vec4 offset=profileShift*texelStep*(nearSide*profileFace.w);
          // The front lens narrows towards the bridge. Keep its inner
          // edge fixed and let the temple take over the outer rim.
          float lateral=abs(position.x);
          // The pupil is a measured anchor in both atlases. Optical flow
          // on the lids must not drag it towards the inner eye corner.
          float iris=(1.-sideEye.z)*(1.-smoothstep(4.,11.,length(vec2(lateral-18.,position.y-66.))));
          offset*=1.-.94*iris;
          #ifdef FRAME_MESH
            // The original alignment also tracked the photographed rims.
            offset*=1.-eyeBand;
          #endif
          float rim=sideEye.z*eyeBand*smoothstep(6.,26.,lateral)*(1.-smoothstep(26.,38.,lateral));
          offset.x+=sign(position.x)*texelStep.x*32.*rim*nearSide*profileFace.w;
          vec2 frontMove=offset.xy*progress*.88;
          ${atlas ? 'vMapUv+=frontMove;' : front ? 'vFace.xy+=frontMove;' : ''}
          vSideFace.xyz+=offset.zwz*(1.-progress)*.88;
        `);
      shader.fragmentShader=vary+'uniform vec3 sideEye;\n'+shader.fragmentShader.replace(
        '#include <color_fragment>',`
          float facing=vHeadView.z;
          float nearX=vHeadView.x*sign(vHeadView.y);
          vec2 dims=vec2(textureSize(${sampler},0));
          float fromEye=(1.-vSideFace.y)*dims.y-sideEye.y;
          // Move the seam over the cheek first. Keep both ends of an
          // eyeglass rim in the same view until the lens is edge-on.
          float orbit=1.-smoothstep(19.+sideEye.z*11.,38.+sideEye.z*7.,abs(fromEye));
          float cheek=smoothstep(21.+orbit*7.,36.+orbit*3.,nearX);
          // Sweep across each feature from its outer edge. A uniform
          // dissolve would show two different eyelids at equal strength.
          float sweep=(smoothstep(9.,28.,nearX)-.5)*(.16-.08*sideEye.z);
          float center=.43-orbit*(.08+.086*sideEye.z)+sweep;
          #ifdef FRAME_MESH
            center+=.095*orbit;
          #endif
          float turnWeight=1.-smoothstep(mix(center-.15,.61,cheek),mix(center+.15,.89,cheek),facing);
          float bridge=mix(-7.,6.,smoothstep(.14,.49,facing));
          float amount=vSideFace.w*turnWeight*smoothstep(bridge-5.,bridge+5.,nearX);
          float lockEye=orbit*(1.-sideEye.z);
          float oblique=smoothstep(.0,mix(.60,.39,lockEye),facing);
          vec2 src=vec2(mix(vSideFace.x,vSideFace.z,oblique),vSideFace.y);
          vec3 profileSample=texture2D(${sampler},src,-.65).rgb;
          // Recover local contrast from the next mip without introducing
          // a bright outline at the edge of the studio backdrop.
          vec3 soft=texture2D(${sampler},src,1.65).rgb;
          vec3 fine=profileSample-soft;
          profileSample+=clamp(.53*fine,-.45*profileSample,vec3(.042));
          #ifdef FRAME_MESH
            profileSample=cleanSide(vec2(src.x,1.-src.y)*dims-sideEye.xy,profileSample);
          #endif
          if(lid>.001 && amount>.0) {
            vec2 delta=vec2(src.x,1.-src.y)*dims-sideEye.xy;
            float radius=${atlas?'11.':'9.'};
            float arc=1.-pow(abs(delta.x+2.)/radius,2.);
            float seam=mix(-6.,3.,lid)*arc;
            float cover=smoothstep(0.,.36,arc)*smoothstep(-7.*arc-1.,-6.*arc+1.,delta.y)
              *(1.-smoothstep(seam,seam+2.,delta.y));
            vec3 skin=textureLod(${sampler},vec2(src.x,1.-(sideEye.y+10.)/dims.y),0.).rgb;
            #ifdef FRAME_MESH
              skin=cleanSide(vec2(delta.x,10.),skin);
            #endif
            profileSample=mix(profileSample,skin*.85,cover);
            profileSample*=1.-.6*lid*smoothstep(.0,.4,arc)*(1.-smoothstep(.6,2.,abs(delta.y-seam)));
          }
          // Preserve dark eyelashes and lip seams through the transition.
          vec3 baseTone=sqrt(max(diffuseColor.rgb,vec3(0.)));
          vec3 sideTone=sqrt(profileSample);
          float contrast=dot(baseTone-sideTone,vec3(.21,.72,.07));
          amount+=amount*(1.-amount)*clamp(contrast*1.95,-.76,.76);
          vec3 tone=mix(baseTone,sideTone,amount);
          diffuseColor.rgb=tone*tone;
          #ifdef FRAME_MESH
            // Soft contact below the arms and either side of the bridge.
            float arm=smoothstep(32.,42.,abs(vHeadView.x))*smoothstep(-6.,8.,vTemple.y);
            float pad=1.-smoothstep(1.,5.,abs(abs(vHeadView.x)-5.));
            diffuseColor.rgb*=1.-.12*arm*exp(-.072*vTemple.x*vTemple.x)
              -.11*pad*smoothstep(49.,59.,vTemple.y)*exp(-.042*pow(abs(vTemple.x-6.),2.));
          #endif
          #include <color_fragment>
        `);
    };
  }
  return {project,apply};
}
