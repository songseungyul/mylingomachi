import * as THREE from 'three';
import type { SpeakerMotion } from '../dialogue';
import type { Articulation } from '../articulation';
import { faceRig } from './faceRig';
import { filmSize } from '../film';

type Take = SpeakerMotion | 'idle' | 'welcome';
let renderer:THREE.WebGLRenderer|undefined;

// Keep the speech clock independent of world frame rate. A single transparent
// foreground renderer preserves portrait resolution even on a scaled 3D world.
export function startPerformance(id:string,phone:string|undefined,actor:{visible:boolean},listeningFilm?:string,portrait?:string){
  const screen=document.createElement('div');
  screen.className=phone?'performance video-call':'performance';
  screen.setAttribute('aria-hidden','true');
  screen.dataset.cast=id;
  if(phone){
    // Backdrops are tiles of the same two-column atlases as the walkable rooms.
    const rooms:Record<string,[string,number]>={
      'en-u39-d1':['joinery',2], 'en-u10-d1':['interiors',3],
      'ja-u54-d1':['interiors',2], 'ja-u34-d1':['interiors',0],
      'en-u16-d1':['interiors',5],
    };
    const [atlas,slot]=rooms[phone]??['joinery',4];
    screen.style.setProperty('--room','url("./japan/'+atlas+'.webp")');
    screen.style.setProperty('--tile',(slot%2?83.333:16.667)+'% '+[1,50,99][Math.floor(slot/2)]+'%');
  }
  const original=actor.visible;
  let closed=false, frame=0, active:Take='welcome', track:Articulation|undefined;
  let changed=performance.now();
  let clip:THREE.VideoTexture|undefined;
  let mix=0;
  let reaction:HTMLVideoElement|undefined;
  let rig:Awaited<ReturnType<typeof faceRig>>|undefined;
  // Read the 3D world only, before the DOM portrait and subtitles. Stop
  // sampling once the camera has settled, avoiding a GPU readback every frame.
  const probe=document.createElement('canvas');
  probe.width=16;probe.height=10;
  const pixels=probe.getContext('2d',{willReadFrequently:true});
  const left=new THREE.Vector3(1.08,1.03,.97), right=new THREE.Vector3(.95,.93,.91);
  let samples=0, nextSample=0;
  function sampleRoom(canvas:HTMLCanvasElement){
    if(phone||!pixels||closed||!rig||samples>=4||performance.now()<nextSample)return;
    samples++;
    nextSample=performance.now()+205;
    pixels.drawImage(canvas,0,0,16,10);
    const rgba=pixels.getImageData(0,0,16,10).data;
    function side(start:number){
      const rgb=new THREE.Vector3();
      for(let y=1;y<7;y++)for(let x=start;x<start+7;x++){
        const k=(y*16+x)*4;
        rgb.x+=rgba[k];rgb.y+=rgba[k+1];rgb.z+=rgba[k+2];
      }
      return rgb.divideScalar(42*255);
    }
    const a=side(0), b=side(9);
    const luma=(v:THREE.Vector3)=>v.x*.213+v.y*.715+v.z*.072;
    const ambient=(luma(a)+luma(b))*.5;
    const bias=THREE.MathUtils.clamp((luma(a)-luma(b))*.85+(luma(a)>=luma(b)?.083:-.083),-.24,.24);
    const exposure=THREE.MathUtils.clamp(.795+ambient*.52,.82,1.13);
    const light=(v:THREE.Vector3,weight:number)=>v.addScalar(-luma(v)).multiplyScalar(.82).addScalar(exposure+weight);
    left.copy(light(a,bias));
    right.copy(light(b,-bias));
  }
  function play(name:Take,next?:Articulation){
    if(closed || (active===name && next===track))return;
    // Start each response from the neutral pose instead of cutting into a blink.
    if(reaction && name==='speak' && active!=='speak'){
      reaction.pause();
      reaction.currentTime=0;
    }else if(reaction && active==='speak' && name!=='speak'){
      void reaction.play().catch(()=>{});
    }
    active=name;
    track=next;
    changed=performance.now();
  }
  function close(){
    closed=true;
    cancelAnimationFrame(frame);
    clip?.dispose();
    if(reaction){
      reaction.pause();
      reaction.removeAttribute('src');
      reaction.load();
    }
    screen.remove();
    actor.visible=original;
    rig?.dispose();
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seed=Number(id.slice(2))*.73;
  async function load(){
    const face=await faceRig(id,false,portrait);
    if(closed){face.dispose();return;}
    rig=face;
    if(listeningFilm && !reduced){
      const video=reaction=document.createElement('video');
      video.muted=video.loop=video.playsInline=true;
      video.src=listeningFilm;
      // Autoplay restrictions or unsupported codecs keep the live rig active.
      void video.play().catch(()=>{});
    }
    const size=filmSize(id);
    const scene=new THREE.Scene();
    const camera=new THREE.OrthographicCamera(-3,3,2,-4,.01,24);
    camera.position.z=10;
    const gl=renderer??=new THREE.WebGLRenderer({alpha:true,antialias:true});
    screen.append(gl.domElement);
    document.body.append(screen);
    scene.add(face.root);
    let w=0,h=0,talk=0,prev=performance.now(),nextBlink=prev+1750+seed%1*1300;
    let turn=0,tilt=0,target=0,shift=prev+1250,emphasis=0;
    const mouth:[number,number,number]=[0,0,0];
    const hand=seed%2<1 ? -1:1;
    function render(now:number){
      if(closed)return;
      const elapsed=(now-changed)/1000;
      const dt=Math.min(.1,Math.max(0,(now-prev)/1000));
      prev=now;
      const t=now*.001+seed;
      if(active==='welcome' && elapsed>1.4 || active==='bow' && elapsed>1.7 || active==='listen' && elapsed>6)play('idle');
      screen.dataset.playing=active;
      if(w!==screen.clientWidth || h!==screen.clientHeight){
        w=screen.clientWidth; h=screen.clientHeight;
        const mobile=h>w && !phone;
        const width=Math.min(w,Math.ceil(h*1.15));
        const dpr=Math.min(Math.max(1.25,devicePixelRatio),1500/Math.max(1,h));
        gl.setSize(Math.round(width*dpr),Math.round(h*dpr),false);
        gl.domElement.style.width=width+'px';
        // Eye level stays clear of the title and of the answer panel.
        const view=phone ? 4.62 : mobile ? 7.45 : 6.48;
        camera.top=Math.max(face.top+.25,view*(phone?.34:mobile?.29:.31));
        camera.bottom=camera.top-view;
        camera.right=view*.5*width/Math.max(1,h);
        camera.left=-camera.right;
        camera.updateProjectionMatrix();
      }
      const blinkAge=(now-nextBlink)/1000;
      const blink=THREE.MathUtils.smoothstep(blinkAge,0,.074)*(1-THREE.MathUtils.smoothstep(blinkAge,.086,.192));
      if(blinkAge>.22)nextBlink=now+2800+Math.random()*3000;
      // Follow the speech clock while easing consecutive sounds together.
      // A bilabial closure needs to be faster than a relaxed vowel release.
      talk+=((active==='speak'?1:0)-talk)*(1-Math.exp(-dt*(active==='speak'?23:10)));
      const listening=reaction && !reaction.paused && reaction.readyState>=2 ? reaction : undefined;
      const video=active==='speak' ? track?.movie : listening;
      // A cached cut with a different framing would stretch across the
      // new face. Animate the portrait from the same audio in that case.
      const movie=video && video.readyState>=2 && size &&
        video.videoWidth===size[0] && video.videoHeight===size[1] ? video : undefined;
      if(movie && clip?.image!==movie){
        clip?.dispose();
        clip=new THREE.VideoTexture(movie);
        screen.dataset.film=new URL(movie.src).pathname.split('/').pop();
        mix=0;
      }
      mix=THREE.MathUtils.clamp(mix+(movie?1:-1)*dt*14,0,1);
      if(clip && mix===0){
        clip.dispose();
        clip=undefined;
        delete screen.dataset.film;
      }
      face.film(clip,mix);
      // Never animate an artificial jaw or eyelid over a filmed face.
      const syllable=clip?[0,0,0]:track?.sample(now)??[0,0,0];
      const articulation=1-Math.exp(-dt*(syllable[0]===0?76:38));
      for(let i=0;i<3;i++)mouth[i]+=(syllable[i]-mouth[i])*articulation;
      const dip=active==='bow' || active==='welcome'
        ? Math.sin(Math.PI*Math.min(1,elapsed/(active==='bow'?1.38:.86)))**2 : 0;
      const nod=dip*(active==='bow'?.192:.09);
      const breath=Math.sin(1.43*t+.28*Math.sin(.68*t));
      const amount=reduced?0:1;
      const assent=active==='listen' ? .052*Math.exp(-((elapsed-.42)**2)/.036) : 0;
      // Alternate short glances and steady eye contact instead of yawing
      // from side to side on every line. Give the torso a slower response.
      if(now>=shift){
        target=target ? 0 : (Math.random()-.5)*(active==='speak'?.082:.132);
        shift=now+(target?480+Math.random()*780:1500+Math.random()*2700);
      }
      turn+=(target-turn)*(1-Math.exp(-dt*5.4));
      tilt+=((turn*.3+hand*.013+talk*.011)*amount-tilt)*(1-Math.exp(-dt*3));
      emphasis+=(mouth[0]*talk-emphasis)*(1-Math.exp(-dt*9));
      const pitch=nod+assent+.009*breath+.044*emphasis;
      const brow=active==='speak'?.033*Math.exp(-((elapsed-.19)**2)/.04):.011*blink;
      const smile=.016*dip-.012*talk+.007*breath;
      // Dedicated portrait films already include the head movement. Avoid
      // re-projecting the cheeks and jaw through a second head rotation.
      const rotation=portrait ? 0 : amount;
      face.pose([mouth[0]*.88,mouth[1]*.84,mouth[2]],clip?0:talk,clip?0:blink,
        pitch*rotation,(turn+hand*.022)*rotation,portrait?0:tilt,clip?0:brow*amount,clip?0:smile*amount,breath*amount);
      face.root.position.set(amount*(.012*breath+turn*.43),amount*(.009*breath-nod*1.1),0);
      face.root.rotation.y=rotation*(turn*.21-hand*.024);
      face.left.lerp(left,1-Math.exp(-dt*6));
      face.right.lerp(right,1-Math.exp(-dt*6));
      gl.render(scene,camera);
      actor.visible=false;
      frame=requestAnimationFrame(render);
    }
    render(prev);
  }
  void load().catch(e=>{console.warn('Unable to load portrait',id,e);close();});
  return {play,close,sampleRoom};
}
