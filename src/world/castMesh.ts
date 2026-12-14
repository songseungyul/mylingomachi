import { bindPortrait, faceDepth, portraitEyes } from './facialSurface';
import { addSpectacles, bareEyes } from './spectacles';
import { fitSleeve } from './sleeve';
import { bindNape } from './nape';
import { profileProjection } from './actorProfile';
import { faceFit } from './faceFit';
import { sushiHead } from './sushiHead';
import { tailoring } from './tailoring';
import { eyelids, pupilSpan } from './eyelids';
import { box, mat } from './kit';
import { rollingCase } from './rollingCase';
import * as THREE from 'three';

// Crown, face axis and sole measured in the original 1536 × 1024 cast sheets.
// The last coordinate in each row is the centre of the eyes.
const landmarks = [
  [18,152,989,110],[51,117,989,132],[58,120,988,129],[26,128,988,103],[32,129,987,102],[60,115,987,132],
  [14,139,982,100],[25,119,980,91],[30,117,985,103],[15,141,984,96],[34,121,982,113],[64,126,986,139],
  [45,130,985,113],[44,126,982,112],[23,132,986,94],[42,124,982,111],[42,121,983,110],[18,130,984,89],
  [22,136,996,98],[25,130,999,96],[51,127,998,142],[37,132,999,104],[57,123,995,127],[31,133,998,105],
  [48,133,995,120],[21,128,995,97],[48,126,993,121],[33,133,996,101],[23,128,995,97],[26,127,996,102],
  [14,141,995,89],[69,119,994,139],[15,121,995,88],[49,126,997,120],[20,133,995,99],[22,135,994,99],
  [25,136,987,101],[37,129,987,122],[39,129,988,121],[66,119,987,135],[39,132,988,110],[39,132,990,112],
  [21,141,1000,99],[90,117,994,158],[28,135,995,102],[52,114,993,122],[58,121,993,129],[65,124,997,138],
];

type Ring = [y:number, centre:number, width:number, depth:number, forward?:number, roll?:number];
const clamp = THREE.MathUtils.clamp;

// Blend the upper rings into the neighbouring joint in rest coordinates.
// The sleeve cap stays on the shoulder while the elbow swings underneath.
// The top of the neck follows the skull, tapering to zero at the collar.
function jointBlend(group:THREE.Group,origin:THREE.Vector3,top:number,bottom:number,reverse=false) {
  const geo=(group.children[0] as THREE.Mesh).geometry;
  const position=geo.getAttribute('position'), normal=geo.getAttribute('normal');
  let count=0;
  while(count<position.count && (reverse || position.getY(count)>bottom)) count++;
  const p0=position.array.slice(0,count*3), n0=normal.array.slice(0,count*3);
  const point=new THREE.Vector3(), rotation=new THREE.Quaternion(), identity=new THREE.Quaternion();
  const weights=Array.from({length:count},(_,i)=>{
    const w=THREE.MathUtils.smoothstep(p0[i*3+1],bottom,top);
    return reverse ? .86*(1-w) : w;
  });
  return (relative:THREE.Quaternion)=>{
    for(let i=0;i<count;i++) {
      rotation.slerpQuaternions(identity,relative,weights[i]);
      point.fromArray(p0,i*3).sub(origin).applyQuaternion(rotation).add(origin);
      position.setXYZ(i,point.x,point.y,point.z);
      point.fromArray(n0,i*3).applyQuaternion(rotation);
      normal.setXYZ(i,point.x,point.y,point.z);
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}

// Each horizontal ring has independent lateral and sagittal radii. Project
// the front onto the source portrait, with separate UVs for the rear scalp
// and back of the jacket so the face and tie never repeat on the back.
export function buildActor(index:number, left:number, right:number, pixels:Uint8ClampedArray,
  material:THREE.Material, scale:number, root:THREE.Group, feet:THREE.Vector4, luggage?:number,atlas?:THREE.Texture,seat?:number,cloth?:THREE.Texture,side?:THREE.Texture,rearPhoto?:THREE.Texture,sleeve?:THREE.Texture,detail?:THREE.Texture,eyes?:THREE.Texture) {
  const fit=cloth && tailoring(index,material,cloth);
  const [top,axis,sole,eye] = landmarks[index];
  const unit = 1.81*scale/1024;
  const center = left + axis;
  // Keep the head joint at the collar. Register the portrait to that frame
  // instead of moving the character or changing proportions during a turn.
  const [offset,axisX,noseRow,lipRow,chinRow,widthAtCheek,widthAtJaw,eyeDepth,lipDepth,chinDepth]=faceFit[index];
  const rowScale=(chinRow-offset)/66;
  const noseY=(noseRow-offset)/rowScale-2;
  const eyeSpan=pupilSpan(index);
  const lipY=(lipRow-offset)/rowScale;
  const frames=side && detail && eyes;
  const portrait=side && profileProjection(index,side,noseY,lipY,top-eye,eyeSpan,!!frames);
  const noseHeight=clamp(eyeDepth-10,8,15);
  const lipHeight=clamp(4+.55*(noseHeight+2-lipDepth),1,7);
  const chinHeight=clamp(2+.52*(noseHeight+3-chinDepth),-2,6);
  const faceRow=(y:number)=>y<eye
    ? y+offset*THREE.MathUtils.smoothstep(y,top,eye) : eye+offset+(y-eye)*rowScale;
  const knit=[26,31,33,35,41,45].includes(index);
  const capped=[0,1,4,6,9,14,20,25,37,38].includes(index);
  const longSleeve=[17,26,31,34].includes(index);
  const model = new THREE.Group();
  model.scale.setScalar(unit);
  root.add(model);
  const bounds = new Map<number,[number,number]>();
  function span(row:number):[number,number] {
    const y = clamp(Math.round(row),top+3,sole-3);
    if (!bounds.has(y)) {
      let a=left+2,b=right-2;
      const alpha=(x:number)=>pixels[(y*1536+x)*4+3];
      while (a<center && alpha(a)<145) a++;
      while (b>center && alpha(b)<145) b--;
      bounds.set(y,[a-center+2,b-center-2]);
    }
    return bounds.get(y)!;
  }

  function loft(parent:THREE.Group, pivot:number, rows:Ring[], kind='fabric', extras:Ring[][]=[]) {
    const vertices:number[]=[],uv:number[]=[],indices:number[]=[];
    const tint:number[]=[], weave:number[]=[];
    const tailored=fit && (kind==='head' || fit.full && (kind==='shirt' || kind==='fabric') && rows[0][0]<chin+155);
    const back:number[]=[],profile:number[]=[];
    const segments=kind==='head' ? 112 : kind==='hair' ? 48 : kind==='hand' ? 10 : 28;
    const drape=kind==='hair' && rows.length<=8;
    const profileHair=kind==='hair' ? atlas ?? cloth : undefined;
    const sweater=knit && (kind==='shirt'||kind==='fabric');
    const joint=new THREE.Group();
    joint.position.y=sole-pivot;
    parent.add(joint);
    // Several closed contours (palm, thumb and fingers) share a draw call.
    for (const contour of [rows,...extras]) {
      for (let i=0;i<contour.length;i++) {
        const [y,mid,rx,rz,z0=0,roll=0]=contour[i];
        for (let k=0;k<=segments;k++) {
          let theta=(k/segments-.5)*Math.PI*2;
          // Keep the hairline on the same edge loop down the temple. Changing
          // the texture assignment one vertex at a time creates visible steps.
          if (kind==='head') {
            const sweep=.19-.45*THREE.MathUtils.smoothstep(y-eye,-14,25);
            theta-=sweep*Math.sin(theta);
          }
          const lateral=Math.sin(theta), forward=Math.cos(theta);
          // Rotate the section with the finger as it curls around a handle.
          const locks=drape ? Math.sin(11*theta+y*.018)+.58*Math.cos(19*theta-y*.01) : 0;
          const flow=drape ? THREE.MathUtils.smoothstep(i,0,contour.length-1) : 0;
          let x=mid+(rx+1.8*locks)*lateral*Math.cos(roll)+flow*3*Math.sin(theta*4+y*.038);
          const brimDrop=kind==='visor' ? (index===1 ? 9*lateral*lateral-11 :
            [4,9,14].includes(index) ? 10*lateral*lateral-13 : 3*lateral*lateral) : 0;
          const nape=kind==='head' ? THREE.MathUtils.smoothstep(-forward,0,.8) : 0;
          const neckline=(rearPhoto ? .54 : 1)*nape*THREE.MathUtils.smoothstep(y,eye,eye+33)*(1-THREE.MathUtils.smoothstep(y-eye,30,55));
          const vertexY=pivot-y-rx*lateral*Math.sin(roll)-brimDrop+flow**4*(3*locks+6*lateral*lateral)
            -neckline*(4+5*nape+2*Math.cos(theta*7)+1.6*Math.sin(theta*16));
          let z=z0+(rz+1.6*locks)*forward;
          if(kind==='shirt' && y<chin+14 && forward>0) {
            // The soft underside of the chin recedes into the throat,
            // leaving the back of the neck on the original rotation axis.
            const tuck=1-THREE.MathUtils.smoothstep(y,chin-8,chin+10);
            z+=tuck*THREE.MathUtils.smoothstep(y,chin-29,chin-10)*14*forward**2;
          }
          let tx=x, ty=y;
          if (kind==='head') {
            // Preserve the portrait's frontal coordinates. Shape depth in
            // eye-relative units so the muzzle and chin survive a side view.
            const dy=y-eye;
            if (forward>0) {
              const abs=Math.abs(x);
              const ridge=Math.exp(-((dy-noseY*.52)**2)/202);
              const bridge=Math.exp(-x*x/40)*ridge;
              const bulb=Math.exp(-((dy-noseY)**2)/53);
              const tip=Math.exp(-x*x/74)*bulb;
              const orbit=Math.exp(-((abs-18)**2)/143-dy*dy/91);
              const cheek=Math.exp(-((abs-23)**2)/200-((dy-15)**2)/183);
              const lips=Math.exp(-x*x/272-((dy-lipY)**2)/46);
              const chinPad=Math.exp(-x*x/373-((dy-53)**2)/75);
              const brow=Math.exp(-((dy+10)**2)/91);
              z+=THREE.MathUtils.smoothstep(forward,0,.65)*
                (noseHeight*(.55*bridge+.72*tip)-5.4*orbit+3*cheek+lipHeight*lips+chinHeight*chinPad+2*brow);
              if(portrait && dy>-18 && dy<65) {
                const mid=z0+rz+noseHeight*(.55*ridge+.72*bulb)+2*brow+
                  lipHeight*Math.exp(-((dy-lipY)**2)/46)+chinHeight*Math.exp(-((dy-53)**2)/75);
                const anchor=THREE.MathUtils.lerp(mid,portrait.contour(dy),
                  THREE.MathUtils.smoothstep(dy,-15,-4)*(1-THREE.MathUtils.smoothstep(dy,56,65)));
                const surface=faceDepth(x*36/eyeSpan,dy,noseY,lipY,anchor,73);
                const region=THREE.MathUtils.smoothstep(dy,-18,-8)*(1-THREE.MathUtils.smoothstep(dy,49,65))*
                  THREE.MathUtils.smoothstep(forward,.32,.71);
                z=THREE.MathUtils.lerp(z,surface,region*.95);
              }
            }
            // Roll the mandible into the neck below the ear. Keep the
            // cheek plane broad and the lip corners set behind the mouth.
            const underJaw=THREE.MathUtils.smoothstep(dy,25,60);
            z-=underJaw*(1-THREE.MathUtils.smoothstep(forward,.22,.96))*6;
            z-=neckline*6;
            // Keep the pinna in the same continuous surface as the temple.
            const pinna=Math.exp(-((z-2)**2)/105-((y-eye-8)**2)/205);
            x+=lateral*1.65*pinna;
            if ((k<=segments/4 || k>=3*segments/4) && y<eye+34) {
              ty=top+14+clamp((y-top)/(eye+34-top),0,1)*12;
              tx=index===0 || index===1 ? -36+5*lateral : lateral*16;
              if (!capped && forward<-.25) ty=top+12+5*Math.sin(theta*2+(y-eye)*.012);
            } else if (forward<.68) {
              const cheek=(1-THREE.MathUtils.smoothstep(forward,.21,.68))*
                THREE.MathUtils.smoothstep(y,eye-24,eye+3)*(1-THREE.MathUtils.smoothstep(y-eye,33,51));
              tx=THREE.MathUtils.lerp(x,Math.sign(x)*Math.min(23,rx*.81),cheek);
              ty=THREE.MathUtils.lerp(y,eye+21+.18*(y-eye),cheek);
            }
            if (y>eye+29) {
              const jawLimit=THREE.MathUtils.lerp(35,17,THREE.MathUtils.smoothstep(y-eye,29,65));
              const lower=THREE.MathUtils.smoothstep(y-eye,42,57);
              const sideJaw=lower*(1-THREE.MathUtils.smoothstep(forward,-.18,.86));
              tx=THREE.MathUtils.lerp(clamp(tx,-jawLimit,jawLimit),Math.sign(x)*widthAtJaw*(.63+.13*forward),sideJaw);
              ty-=8*THREE.MathUtils.smoothstep(y-eye,45,66)+10*sideJaw;
            }
            tx+=axisX*THREE.MathUtils.smoothstep(forward,.18,.75);
            ty=faceRow(ty);
            portrait?.project(x,dy,z,forward);
          } else if (forward<0 && kind==='shirt') {
            // Keep seams and the open collar on the chest. Use a wider
            // unbuttoned swatch for the back and ease it into both sides.
            const rear=THREE.MathUtils.smoothstep(-forward,0,.54);
            const panel=index===5 ? rx*(.18+.11*lateral) : Math.sign(lateral)*rx*(.57+.21*Math.abs(lateral));
            tx=THREE.MathUtils.lerp(x,panel,rear);
            if(sleeve && [0,1,37,38].includes(index) && y<shoulder+160) {
              tx=THREE.MathUtils.lerp(tx,Math.sign(lateral)*(22+14*Math.abs(lateral)),rear);
            }
            const collar=THREE.MathUtils.smoothstep(y,chin+6,shoulder-10);
            ty=THREE.MathUtils.lerp(y,Math.max(y,shoulder+73+.45*(y-shoulder)),rear*collar);
          }
          if (kind==='hair') {
            tx=20*lateral;
            ty=top+15+12*clamp((y-eye+32)/95,0,1);
          }
          if (kind==='visor') {
            tx=34*lateral;
            ty=index===1 ? top+23+2*forward : [0,37,38].includes(index) ? eye-27+3*forward : top+25+5*forward;
          }
          if (kind==='shirt') {
            if (y<chin+8) {
              tx=lateral*23;
              ty=custom && index===25 ? chin+13 : chin+3+clamp(y-chin,0,5)*.65;
              if (portrait && [2,8,13,27,33,39,45].includes(index)) {
                tx*=.46;
                ty=eye+chinRow+(index===27 ? 8 : 1)+clamp(y-chin,0,5);
              }
            }
            if ([8,13,33,45].includes(index) && y>=chin+8 && y<shoulder+92) {
              // The front photo includes hair hanging across the shirt.
              // Continue the shoulder fabric underneath the separate locks.
              const across=THREE.MathUtils.smoothstep(Math.abs(x),15,36);
              const cover=across*(1-THREE.MathUtils.smoothstep(y,shoulder+32,shoulder+92));
              ty=THREE.MathUtils.lerp(ty,shoulder+103+(y-shoulder)*.28,cover);
              if(y<shoulder && Math.abs(x)<24) tx*=.74;
            }
            if (y>450) {
              const limit=hip*(y<623 ? .55 : .66);
              tx=clamp(tx,-limit,limit);
            }
          }
          if (kind==='hand') {
            tx=21+5*lateral;
            ty=eye+19+4*forward+3*Math.sin(y*.17);
          }
          if (kind==='fabric' && y>shoulder+15) {
            const [a,b]=span(y);
            const edge=mid<0?a:b;
            const inset=y>445 ? 7 : 19;
            tx=edge-Math.sign(mid)*(4+inset*(1-lateral*Math.sign(mid))*.62);
          }
          if (kind==='leg' && y<650) tx=clamp(tx,-hip*.56,hip*.56);
          if (kind==='leg' && y>sole-158) {
            // Map each boot separately, even where the source feet touch.
            const [a,b]=span(ty);
            const edge=mid<0?a:b;
            let inner=0;
            while (Math.abs(inner)<Math.abs(edge)-5 &&
              pixels[4*(clamp(Math.round(ty),top+3,sole-4)*1536+center+inner)+3]<180) inner+=Math.sign(mid);
            const u=.5+.43*lateral*Math.sign(mid);
            tx=inner*(1-u)+edge*u;
          }
          const [lo,hi]=span(ty);
          tx=lo<hi?clamp(tx,lo,hi):0;
          let weight=0, col=0;
          const around=k/segments;
          let u=around*(kind==='shirt' ? 2 : 1), v=(y-shoulder)/280+.18;
          if (kind==='head' || kind==='hair') {
            const rear=THREE.MathUtils.smoothstep(-forward,.01,.63);
            weight=kind==='hair' ? 1 : capped ? 0 :
              1-THREE.MathUtils.smoothstep(y,eye-45+rear*63,eye-21+rear*61);
            col=kind==='hair' ? 0 : 1;
            u=around*2+.035*Math.sin((y-eye)*.043+theta*3);
            v=(y-top)/(drape ? 266 : 146);
          } else if (kind==='shirt'||kind==='fabric'||kind==='leg') {
            col=Number(sweater);
            const cover=kind==='shirt' ? THREE.MathUtils.smoothstep(y,shoulder-5,shoulder+42) :
              kind==='leg' ? 1-THREE.MathUtils.smoothstep(y,sole-84,sole-43) :
              longSleeve ? 1 : 1-THREE.MathUtils.smoothstep(y,shoulder+99,shoulder+155);
            weight=-cover*(kind==='shirt' && forward>0 ? .53 : .94);
            if (sweater) {u*=2;v*=1.75;}
            v+=.055*Math.sin(theta*2+y*.013);
          }
          weave.push(u,v,weight,col);
          let shade=1;
          // Soft self-occlusion where limbs meet the torso and trouser legs
          // face one another. Keep cloth texture visible in the folds.
          if (kind==='head') {
            // Occlusion grows under the jaw and falls away at the chin tip.
            const underside=THREE.MathUtils.smoothstep(y-eye,32,64);
            shade*=1-.32*underside*(1-THREE.MathUtils.smoothstep(z,29,55));
          }
          if (kind==='fabric') {
            shade*=1-.37*Math.max(0,-Math.sign(mid)*lateral)**2;
            if(longSleeve && (y===shoulder+155 || y===502)) shade*=.92;
          }
          if (kind==='shirt' && y>shoulder) shade*=1-.31*lateral**4;
          if (kind==='leg') {
            shade*=1-.32*Math.max(0,-Math.sign(mid)*lateral)**2;
            shade*=1-.34*THREE.MathUtils.smoothstep(y,sole-110,sole);
          }
          if (kind==='shirt' && y<shoulder) {
            const jawShadow=THREE.MathUtils.smoothstep(y,chin-18,chin+13);
            const tendon=Math.exp(-((Math.abs(lateral)-.81+.15*jawShadow)**2)/.018);
            shade=(.6+.4*jawShadow)*(1-.21*Math.max(0,forward)*(1-THREE.MathUtils.smoothstep(y,chin-3,chin+14)))*(1-.08*tendon*(1-jawShadow)*Math.max(0,forward));
          }
          if (kind==='visor') shade=forward>0 ? .85 : .48;
          if (kind==='hand') shade=.79+.15*forward+.07*Math.cos((y-583)*.23);
          if (kind==='leg' && y>sole-15) shade*=.49;
          if (tailored) {
            // Anchor the ear to the cranium as the jaw centre moves forward.
            const angle=kind==='head' && !fit.full
              ? THREE.MathUtils.lerp(forward,(z-4)/57,THREE.MathUtils.smoothstep(y-eye,-16,4)) : forward;
            fit.project(back,profile,kind,x,y-chin,z,angle);
          }
          tint.push(shade,shade,shade);
          vertices.push(x,vertexY,z);
          if(profileHair) {
            // Continue the same locks visible just behind the ear. Never
            // project the ear itself or the studio background onto the hair.
            const drop=y-eye;
            if(!atlas) {
              // Match the colour and direction of the tied hairstyle at
              // the roots. Avoid the grey backdrop around the bun.
              const sx=drape ? 1246+42*forward : 1245+1.38*(z+51);
              const sy=drape ? 90+clamp((drop+32)*.43,0,67) : 39+.97*(drop-16);
              uv.push(sx/1774,1-sy/887);
            } else if(drape) {
              const u=THREE.MathUtils.smoothstep(drop,15,112);
              const sx=THREE.MathUtils.lerp(clamp(1220+1.82*(z+6),1114,1193),1150+44*forward,u);
              uv.push(sx/1774,1-(626+1.95*drop-.005*drop*drop)/887);
            } else {
              uv.push((59+1.3*(z+51))/1774,1-(654+1.29*(drop-16))/887);
            }
          } else uv.push((center+tx)/1536,1-clamp(ty,top+4,sole-4)/1024);
          if (i && k) {
            const a=vertices.length/3-1, b=a-segments-1;
            indices.push(b-1,a-1,a,b-1,a,b);
          }
        }
      }
    }
    const geo=new THREE.BufferGeometry();
    if(tailored) {
      geo.setAttribute('backFit',new THREE.Float32BufferAttribute(back,3));
      geo.setAttribute('sideFit',new THREE.Float32BufferAttribute(profile,3));
    }
    geo.setAttribute('weave',new THREE.Float32BufferAttribute(weave,4));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    // Weld normals across the rear UV seam while keeping distinct UVs.
    const normal=geo.attributes.normal;
    for (let j=0;j<vertices.length/3;j+=segments+1) {
      const n=new THREE.Vector3().fromBufferAttribute(normal,j)
        .add(new THREE.Vector3().fromBufferAttribute(normal,j+segments)).normalize();
      for (const k of [j,j+segments]) normal.setXYZ(k,n.x,n.y,n.z);
    }
    let surface=tailored ? fit.material : material;
    if(profileHair) {
      const hair=material.clone() as THREE.MeshLambertMaterial;
      hair.map=profileHair;
      hair.onBeforeCompile=material.onBeforeCompile;
      hair.customProgramCacheKey=()=>material.customProgramCacheKey();
      surface=hair;
    }
    const mesh=new THREE.Mesh(geo,surface);
    mesh.castShadow=mesh.receiveShadow=true;
    joint.add(mesh);
    return joint;
  }

  const chin=eye+66, shoulder=chin+44;
  const half=(y:number)=>{const [a,b]=span(y);return (b-a)/2;};
  const headRows:Ring[]=[];
  const templeWidth=clamp(widthAtCheek+3,41,48);
  for(let y=top;y<chin;y+=2) {
    const row=faceRow(y);
    const r=clamp((half(row-2)+half(row)+half(row+2))/3,12,67);
    const crown=Math.sqrt(1-clamp(1-(y-top)/53,0,1)**2);
    const jaw=Math.sqrt(1-clamp((y-eye-9)/57,0,1)**2);
    const cheek=THREE.MathUtils.smoothstep(y,eye-26,eye+16);
    const crownWidth=THREE.MathUtils.lerp(53,56,THREE.MathUtils.smoothstep(y,top+12,eye));
    const jawWidth=THREE.MathUtils.lerp(templeWidth,widthAtJaw/.78,THREE.MathUtils.smoothstep(y-eye,14,45));
    const radius=THREE.MathUtils.lerp(Math.min(r,(crownWidth-6*THREE.MathUtils.smoothstep(y-eye,-42,-9))*crown),jawWidth*jaw,cheek);
    // The underside of the jaw rises towards the ear. Its rear contour
    // closes much earlier than the front contour below the lower lip.
    const depth=(57+6*clamp((eye-y)/45,0,1))*crown;
    const underEar=THREE.MathUtils.smoothstep(y-eye,8,48)*(1-THREE.MathUtils.smoothstep(y-eye,48,66));
    const taper=1-Math.sqrt(1-clamp((y-eye+1)/67,0,1)**1.4)+.13*underEar;
    const rear=THREE.MathUtils.lerp(4-depth,43,taper);
    const front=4+depth-18*(1-Math.sqrt(1-clamp((y-eye-52)/14,0,1)**2));
    headRows.push([y,0,radius,(front-rear)/2,(front+rear)/2]);
  }
  headRows.push([chin,0,0,0,43]);
  const custom=atlas && sushiHead(index,material,atlas);
  const head=custom?.head ?? loft(model,chin,headRows,'head');
  if ([0,1,4,9,14,37,38].includes(index)) {
    const brim=loft(head,eye,[[eye-30,0,38,17,48],[eye-27,0,48,31,57],
      [eye-24,0,49,34,58],[eye-22,0,46,32,58],[eye-21,0,12,10,52]],'visor');
    brim.position.y=chin-eye;
    brim.rotation.x=index===1 ? -.025 : .053;
    if(index===1) brim.position.z=-7;
    if ([4,9,14].includes(index)) brim.position.z=-9;
  }
  const pony=rearPhoto && [12,22,46].includes(index);
  if (!pony && [5,12,15,16,22,39,46].includes(index)) {
    const bun=loft(head,eye,Array.from({length:17},(_,i):Ring=>{
      const angle=i*Math.PI/16;
      return [eye+16-27*Math.cos(angle),0,26*Math.sin(angle),22*Math.sin(angle),-51];
    }),'hair');
    bun.position.y=chin-eye;
    if(rearPhoto) bindNape(index,rearPhoto,bun,0,'bun');
  }
  let hairBlend:ReturnType<typeof jointBlend> | undefined;
  if (pony) {
    const tail=loft(head,eye,[
      [eye-5,0,6,7,-37],[eye+11,0,12,13,-49],[eye+32,0,18,15,-57],
      [eye+56,0,20,14,-61],[eye+85,0,19,13,-65],[eye+110,0,16,11,-73],
      [eye+129,0,11,7,-79],[eye+141,0,3,3,-80]
    ],'hair');
    tail.position.y=chin-eye;
    bindNape(index,rearPhoto,tail,0,'tail');
    hairBlend=jointBlend(tail,new THREE.Vector3(0,-tail.position.y,0),-24,-141,true);
  }
  if ([8,13,26,33,45].includes(index)) {
    const length=index===13 ? 110 : 152;
    const hair=loft(head,eye,[
      [eye-32,0,24,13,-18],[eye-8,0,38,20,-28],[eye+14,0,44,23,-36],
      [eye+43,0,47,25,-41],[eye+72,0,47,24,-48],[eye+length-27,0,49,16,-68],
      [eye+length-9,0,43,9,-71],[eye+length,0,32,3,-73]
    ],'hair');
    hair.position.y=chin-eye;
    if(rearPhoto) bindNape(index,rearPhoto,hair,0,'hair');
    // Roots turn with the skull, but the ends rest against the back.
    hairBlend=jointBlend(hair,new THREE.Vector3(0,-hair.position.y,0),-32,-length,true);
  }
  const face=custom?.face ?? eyelids(fit?.material ?? material,index,center,eye,detail && portraitEyes(index));
  (head.children[0] as THREE.Mesh).material=face.material;
  portrait?.apply(head.children[0] as THREE.Mesh,face.material);
  // Contact shading follows the underside on both portrait mesh types.
  const jawSurface=(head.children[0] as THREE.Mesh).geometry.attributes;
  for(let i=0;i<jawSurface.position.count;i++){
    const downward=THREE.MathUtils.smoothstep(-jawSurface.normal.getY(i),.32,.94);
    const under=1-THREE.MathUtils.smoothstep(jawSurface.position.getY(i),4,26);
    const shade=jawSurface.color.getX(i)*(1-.27*downward*under);
    jawSurface.color.setXYZ(i,shade,shade,shade);
  }
  if(detail && !custom) bindPortrait(head.children[0] as THREE.Mesh,face.material,index,detail,noseY,lipY,eyeSpan);
  portrait?.face.apply(head.children[0] as THREE.Mesh,face.material);
  if(frames){
    bareEyes(index,frames,face.material);
    addSpectacles(head,index,eyeSpan);
  }
  const width=clamp(half(shoulder+52),102,138);
  const chest=width*.72;
  const waist=clamp(half(430)-43,60,91);
  const hip=clamp(half(635),62,98);
  const torso=loft(model,530,[
    [chin-74,0,20,18,-2],[chin-48,0,26,29,-4],[chin-32,0,28,32,-5],
    [chin-26,0,28,32,-5],[chin-17,0,28,32,-5],[chin-10,0,27,32,-5],
    [chin-5,0,26,32,-5],[chin,0,26,32,-5],[chin+3,0,26.4,32.4,-5],
    [chin+6,0,27.5,33.5,-5],[chin+8,0,28.5,34,-4.6],
    [chin+10,0,30,35,-4],[chin+15,0,36,39,-4],[chin+19,0,44,43,-3],
    [chin+23,0,54,47,-2],[shoulder-16,0,width*.56,51,-2],
    [shoulder-12,0,width*.67,54,-1],[shoulder-7,0,width*.74,57],
    [shoulder,0,width*.79,60],[shoulder+9,0,width*.8,63],[shoulder+23,0,chest+8,66],
    [shoulder+62,0,chest,70,4],[365,0,waist+6,63],
    ...(longSleeve ? [[396,0,waist+4,61],[410,0,waist+6,64],[418,0,waist+2,60]] as Ring[] : []),
    [431,0,waist,58],
    [475,0,hip,64,-3],[523,0,hip,63,-5],[562,0,hip-7,53,-5],[576,0,1,1],
  ],'shirt');
  portrait?.neck(torso,530-eye);
  if(rearPhoto) {
    bindNape(index,rearPhoto,head,chin-eye,'head');
    bindNape(index,rearPhoto,torso,530-eye,'neck');
  }
  if(sleeve) fitSleeve(index,sleeve,torso,530-shoulder,width);
  // Keep dresses and aprons continuous down to their hem.
  const hems:Record<number,number>={2:716,5:720,15:692,16:667,18:681,22:673,23:653,24:671,25:704,30:656,31:677,39:677,47:681};
  const hem=hems[index];
  if (hem) loft(model,510,[[473,0,hip*.95,58],[537,0,hip+1,67],[Math.min(hem-6,615),0,hip+2,68],[hem-5,0,hip+3,68],[hem,0,hip+2,69]],'shirt');
  const elbows:THREE.Group[]=[], hands:THREE.Group[]=[];
  const arms:THREE.Group[]=[],legs:THREE.Group[]=[],knees:THREE.Group[]=[];
  for (const side of [-1,1]) {
    const socket=side*(width-27);
    const elbowY=shoulder+176, wristY=527;
    const wristX=side*Math.max(hip+17,width-21);
    const elbowX=THREE.MathUtils.lerp(side*(width-21),wristX,.38);
    const arm=loft(model,shoulder+18,[
      [shoulder-15,socket-side*21,5,9],[shoulder-12,socket-side*16,13,17],
      [shoulder-8,socket-side*12,18,24],[shoulder-3,socket-side*8,22,30],
      [shoulder+4,socket-side*5,25,34],[shoulder+13,socket-side*3,28,38],
      [shoulder+23,socket-side,30,39],[shoulder+36,socket,30,38],[shoulder+49,socket,29,36],
      [shoulder+65,socket,28,34],[elbowY-36,elbowX,24,29],
      ...(longSleeve ? [[elbowY-27,elbowX,26,31,0,side*.12],[elbowY-21,elbowX,23,27,0,side*.1],
        [elbowY-13,elbowX,25,29]] as Ring[] : []),
      [elbowY,elbowX,23,27],
      [elbowY+12,elbowX,18,22],[elbowY+21,elbowX,1,1]
    ]);
    const lower=loft(arm,elbowY,[
      [elbowY-21,elbowX,1,1],[elbowY-13,elbowX,18,21],[elbowY,elbowX,23,27],
      [elbowY+35,THREE.MathUtils.lerp(elbowX,wristX,.27),23,27],
      [wristY-30,THREE.MathUtils.lerp(elbowX,wristX,.84),17,20],
      ...(longSleeve ? [[502,wristX,16,18],[505,wristX,18,20],[524,wristX,17,19]] as Ring[] : []),
      [wristY,wristX,14,17],[wristY+6,wristX,9,11]
    ]);
    if(sleeve) fitSleeve(index,sleeve,arm,18,width,true);
    // Put each axis through its own joint instead of rotating around the spine.
    arm.children[0].position.x=-socket;
    arm.position.x=socket;
    lower.position.set(elbowX-socket,shoulder+18-elbowY,0);
    lower.children[0].position.x=-elbowX;
    const digits:Ring[][]=[];
    for(let f=0;f<4;f++) {
      const depth=15-f*10, length=[39,43,40,32][f], curl=side*(10+f*2);
      if (luggage!==undefined && side>0) {
        digits.push([[36,0,4,5,depth],[48,1,5,5,depth],[59,-2,5,5,depth,.54],
          [65,-14,5,5,depth,1.57],[58,-25,4,4,depth,2.59],[49,-26,2,3,depth,Math.PI]]);
        continue;
      }
      digits.push([[36,0,4,5,depth],[46,0,5,5,depth],
        [43+length*.42,-curl*.27,4.6,4.7,depth],[43+length*.76,-curl*.62,4.1,4.3,depth],
        [41+length,-curl,3.4,3.6,depth],[44+length,-curl-side*2,.5,.5,depth]]);
    }
    digits.push([[10,-side*4,5,6,9],[22,-side*8,8,9,15],[34,-side*10,7,7,22],
      [48,-side*13,5.8,6,25],[57,-side*17,4,4,24],[60,-side*18,.5,.5,23]]);
    const hand=loft(lower,0,[[-6,0,12,15],[9,0,13,17],[28,0,13,21],
      [40,0,10,21],[46,0,8,19],[49,0,1,15]],'hand',digits);
    hand.position.set(wristX-elbowX,elbowY-wristY,0);
    arms.push(arm);
    elbows.push(lower);
    hands.push(hand);
    const thigh=hip*.515;
    const ankle=clamp(half(sole-64)*.48,21,39);
    const shin=clamp(half(767)*.51,29,44);
    const knee=sole-235, cx=side*hip*.49;
    const leg=loft(model,523,[[505,cx,thigh*.85,44],[550,cx,thigh,58],[635,cx,thigh,51],
      [knee-20,cx,shin,41],[knee+15,cx,shin*.94,38],[knee+24,cx,1,1]],'leg');
    legs.push(leg);
    const calf=loft(leg,knee,[[knee-25,cx,1,1],[knee-13,cx,shin*.95,37],
      [knee+55,cx,shin,43,-4],[sole-73,cx,ankle,32],[sole-49,cx,ankle,34],
      [sole-32,cx,ankle,42,9],[sole-23,cx,ankle+1,63,29],[sole-15,cx,ankle+1,71,32],[sole-3,cx,ankle,69,32],[sole,cx,0,0,28]],'leg');
    calf.position.y=523-knee;
    knees.push(calf);
  }

  const bag=luggage===undefined ? null : rollingCase(luggage,root,scale);
  const grip=new THREE.Vector3();
  const upper=new THREE.Group();
  upper.position.y=sole-523;
  model.add(upper);
  for(const part of [torso,head,...arms]) upper.add(part);
  // This traveller's photograph includes shoulder straps and a sternum buckle.
  if (index===17) {
    const canvas=mat(0x25303a,{rough:.89}), trim=mat(0x151d26);
    torso.add(box(158,231,87,canvas,{y:73,z:-88,round:31}),
      box(138,120,32,trim,{y:89,z:-133,round:14}),
      box(126,5,3,canvas,{y:183,z:-150}),
      box(11,20,4,0x9ca4a8,{x:49,y:169,z:-152,round:2}));
  }
  torso.position.y-=upper.position.y;
  const neckBlend=jointBlend(torso,new THREE.Vector3(0,530-chin,0),530-chin+31,530-chin-10);
  const capBlend=arms.map(arm=>jointBlend(arm,new THREE.Vector3(arm.position.x,0,0),24,-48));
  const relative=new THREE.Quaternion();
  let phase=0, stride=0, clock=index*.83, turn=0, nod=1, greeted=false;
  let blinkIn=1.6+(index*.931)%3, blinkTime=1, glance=0, glanceTarget=0;
  let away=0, attention=0, glanceIn=1+(index*.273)%2;
  // Solve the thigh inclination from cushion to knee. Shorter visitors
  // dangle their feet instead of sinking through a full-size chair.
  const pelvis=seat ? seat+52*unit : (sole-523)*unit;
  const seatedAngle=-Math.acos(clamp((pelvis/unit-235)/(sole-523-235),0,.42));
  const eyesY=pelvis+(523-eye)*unit;
  // The offline performance camera uses the same skeleton and facial landmarks.
  root.userData.eyeHeight = eyesY;
  head.name = 'face';
  upper.name = 'spine';
  // Head coordinates are measured upward from the chin. Move the lower
  // lip and jaw together, with the corners of the mouth held in place.
  const jaw: { index: number; y: number; weight: number }[] = [];
  const lip = custom ? (index===6 ? 25 : 27) : 66 - lipY;
  // Shade the space opened by the mandible in head coordinates. The upper
  // teeth stay with the skull while the lower lip follows the jaw vertices.
  const mouth = { value: new THREE.Vector2(lip, 0) };
  const skin = face.material, compileFace = skin.onBeforeCompile;
  const faceKey = skin.customProgramCacheKey();
  skin.customProgramCacheKey = () => faceKey + '-speech';
  skin.onBeforeCompile = (shader, renderer) => {
    compileFace.call(skin,shader,renderer);
    shader.uniforms.mouth = mouth;
    shader.vertexShader = 'varying vec3 vJaw;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvJaw = position;');
    shader.fragmentShader = 'varying vec3 vJaw; uniform vec2 mouth;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',`
        if (mouth.y>.12 && vJaw.z>25.) {
          float x=vJaw.x/(10.5+mouth.y*.35);
          float y=mouth.x-vJaw.y+.95*x*x;
          float span=max(0.,1.-x*x);
          float cover=smoothstep(-.9,.9,y)*(1.-smoothstep(span*mouth.y-.5,span*mouth.y+.9,y));
          cover*=smoothstep(.01,.22,span)*smoothstep(.12,2.,mouth.y);
          vec3 gap=vec3(.039,.008,.01)+vec3(.08,.014,.02)*smoothstep(.6,1.,y/mouth.y);
          float enamel=(1.-smoothstep(.8,2.,y))*smoothstep(.18,.72,span);
          vec3 inside=mix(gap,vec3(.53,.41,.33),enamel);
          float lower=smoothstep(.3,.75,span)*smoothstep(0.,3.,mouth.y)*
            (1.-smoothstep(0.,4.,abs(y-span*mouth.y)))*smoothstep(.14,.39,diffuseColor.g);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.055,.046),.72*lower);
          diffuseColor.rgb=mix(diffuseColor.rgb,inside,cover);
        }
        #include <color_fragment>
      `);
  };
  const vertices = jawSurface.position;
  for (let i = 0; i < vertices.count; i++) {
    const y = vertices.getY(i);
    if (y > lip + 3 || vertices.getZ(i) < 12) continue;
    const width = 1 - THREE.MathUtils.smoothstep(Math.abs(vertices.getX(i)), 6, 24);
    const weight = width * (1 - THREE.MathUtils.smoothstep(y, lip - 4, lip + 3));
    if (weight > 0) jaw.push({ index: i, y, weight });
  }
  let voice = 0, lastOpening = 0, bow = 0;
  const breathRate=1.42+.075*(index%6);
  return (dt:number, speed:number, bearing=0, distance=Infinity, guide=false, motion?:import('../dialogue').SpeakerMotion) => {
    voice += (Number(motion === 'speak') - voice) * (1 - Math.exp(-dt * 16));
    if (motion === 'bow') bow = Math.min(1, bow + dt);
    else bow = 0;
    const opening = voice * (2.9 + 1.95 * Math.sin(27 * clock) + 1.15 * Math.sin(16 * clock));
    mouth.value.y = opening;
    if (Math.abs(lastOpening - opening) > .01) {
      for (const v of jaw) vertices.setY(v.index, v.y - v.weight * opening);
      vertices.needsUpdate = true;
      lastOpening = opening;
    }
    // A passing glance precedes a greeting. Brief occlusion or opening a
    // dialogue must not count as leaving and approaching a second time.
    if (distance>4.8) away+=dt;
    else away=0;
    if (away>2.4) greeted=false;
    const noticed=distance<4.8 && Math.abs(bearing)<1.46;
    attention+=((noticed ? 1 : 0)-attention)*(1-Math.exp(-dt*(noticed ? 6 : 3)));
    if (!greeted && attention>.68 && distance<3.05 && Math.abs(bearing)<.86) {
      greeted=true;
      nod=0;
      blinkIn=.17;
    }
    nod=Math.min(1,nod+dt/(guide ? 1.68 : 1.08));
    const greeting=Math.sin(Math.min(1,nod*(guide ? 1.64 : 1.28))*Math.PI)**2;
    const invitation=guide ? Math.sin(Math.max(0,(nod-.18)/.82)*Math.PI)**2 : 0;
    glanceIn-=dt;
    if (glanceIn<=0) {
      glanceTarget=glanceTarget ? 0 : (Math.random()-.5)*.54;
      glanceIn=glanceTarget ? .72+Math.random() : 2.1+Math.random()*3;
    }
    glance+=(glanceTarget-glance)*(1-Math.exp(-dt*4));
    const target=attention*clamp(bearing,-.93,.93)+(1-.88*attention)*glance;
    turn+=(target-turn)*(1-Math.exp(-dt*8));
    const inclination=attention*clamp(Math.atan2(eyesY-1.56,Math.max(.45,distance)),-.18,.19);
    blinkIn-=dt;
    if (blinkIn<=0) {
      blinkTime=0;
      blinkIn=2.45+Math.random()*3.6;
    }
    face.blink.value=THREE.MathUtils.smoothstep(blinkTime,0,.067)*
      (1-THREE.MathUtils.smoothstep(blinkTime,.082,.193));
    blinkTime+=dt;
    upper.rotation.x=(guide ? .106 : .042)*greeting + .15 * Math.sin(bow * Math.PI);
    upper.rotation.y=.27*turn;
    clock+=dt;
    stride+=(Math.min(1,speed/1.05)-stride)*(1-Math.exp(-dt*12));
    phase+=dt*Math.min(12,speed*5.9);
    const cycle=Math.sin(phase)*stride;
    // Keep the weight-bearing shoe in contact even at full stride.
    let floor=Infinity;
    const idle=(1-stride)*Math.sin(clock*1.17);
    // Let the feet and shoulders stay slightly oblique when making eye
    // contact. Turning the entire figure square to the camera looks pasted on.
    const rest=1-stride;
    const stance=(index%2===0 ? 1 : -1)*rest;
    const angle=stance*(seat ? .035 : guide ? .17 : .31);
    model.rotation.y=angle;
    model.rotation.z=.017*stance+.007*idle;
    upper.rotation.z=-.039*stance-.013*idle;
    upper.rotation.y-=.39*angle;
    model.position.x=.002*idle;
    torso.rotation.y=.055*cycle;
    torso.scale.y=1+.004*Math.sin(clock*breathRate);
    head.rotation.y=.73*turn-.61*angle+.014*Math.sin(clock*1.27);
    head.rotation.x=.137*greeting+inclination+.014*Math.cos(clock*breathRate) + voice * .035 * Math.sin(clock * 5.8);
    head.rotation.z=.024*idle;
    head.position.y=523-chin+1.1*Math.sin(clock*breathRate);
    neckBlend(relative.copy(torso.quaternion).invert().multiply(head.quaternion));
    hairBlend?.(relative.invert());
    for(let i=0;i<2;i++) {
      const sign=i===0?1:-1;
      const bend=Math.max(0,sign*Math.cos(phase))*stride;
      const present=i===0 ? Math.max(invitation, voice * (.22 + .14 * Math.sin(clock * 3))) : 0;
      arms[i].rotation.x=.24*cycle*sign+.062+.018*idle*sign-.31*present;
      arms[i].rotation.z=-sign*(.022+.01*idle+.27*present);
      elbows[i].rotation.x=-.17-.23*stride-.034*idle*sign-1.16*present;
      hands[i].rotation.y=sign*(.12+.05*idle-1.43*present);
      hands[i].rotation.x=.04*idle-.14*present;
      arms[i].position.y=torso.position.y+(530-shoulder-18)*torso.scale.y;
      arms[i].position.z=-arms[i].position.x*Math.sin(torso.rotation.y);
      // A host rests both hands in front of the apron and opens one arm
      // to indicate the room. Roll from the shoulder before flexing the elbow.
      const fold=guide ? rest*(1-invitation) : 0;
      const relax=guide ? 0 : rest*(sign*stance>0 ? .21 : .04);
      arms[i].rotation.order='ZYX';
      arms[i].rotation.y=sign*(.85*fold+relax);
      arms[i].rotation.x-=.05*fold;
      elbows[i].rotation.x-=(.71+.08*sign)*fold+relax*.36;
      hands[i].rotation.z=sign*.33*fold;
      hands[i].rotation.y+=sign*.75*fold;
      if (bag && i===1) {
        arms[i].rotation.y=0;
        arms[i].rotation.x=.16+.17*stride;
        arms[i].rotation.z=.28;
        elbows[i].rotation.x=-.13;
        hands[i].rotation.y=Math.PI/2;
      }
      if (seat) {
        arms[i].rotation.x=-.19+.02*idle;
        arms[i].rotation.y=.32*sign;
        elbows[i].rotation.x=-.94;
      }
      capBlend[i](relative.copy(arms[i].quaternion).invert().multiply(torso.quaternion));
      const hipAngle=seat ? seatedAngle : -.31*cycle*sign-.21*bend;
      const shinAngle=seat ? 0 : hipAngle+.52*bend;
      legs[i].rotation.x=hipAngle;
      knees[i].rotation.x=shinAngle-hipAngle;
      const heel=(sole-523-235)*(1-Math.cos(hipAngle))+235*(1-Math.cos(shinAngle));
      const tilt=Math.sin(shinAngle);
      const contact=Math.min(heel-28*tilt,heel+3-32*tilt-69*Math.abs(tilt));
      floor=Math.min(floor,contact);
      feet.setComponent(i*2,(-(sole-523-235)*Math.sin(hipAngle)-235*tilt+28*Math.cos(shinAngle))*unit/scale);
      feet.setComponent(i*2+1,contact);
    }
    model.position.y=seat ? pelvis-(sole-523)*unit : -floor*unit;
    if (seat) floor=(sole-523)-pelvis/unit;
    feet.y=Math.exp(-.055*(feet.y-floor));
    feet.w=Math.exp(-.055*(feet.w-floor));
    if (bag) {
      grip.set(-13,-51,0);
      hands[1].localToWorld(grip);
      bag(root.worldToLocal(grip),stride);
    }
    return angle;
  };
}
