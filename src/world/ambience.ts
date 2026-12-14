import type { Place } from './place';
import { Soundscape, soundscapeFor } from './soundscape';

export class Ambience {
  private context?: AudioContext;
  private timer?: number;
  private enabled = true;
  private kitchen?: GainNode;
  private rain?: GainNode;
  private stove?: PannerNode;
  private inside = false;
  private noise?: AudioBuffer;
  private entrance?: PannerNode;

  private master?: GainNode;
  private room?: Soundscape;
  private place?: Place;
  private location='';
  private active=false;
  private conversation=false;
  private mic=false;
  private unlocked=false;

  private frictionNoise(ctx: AudioContext) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  slide(opening: boolean, shop = false) {
    const ctx=this.context, noise=this.noise;
    const output=shop ? this.master : this.entrance;
    if (!this.enabled || !this.active || document.hidden || !ctx || !noise || !output) return;
    const now = ctx.currentTime;
    const friction = ctx.createBufferSource();
    friction.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(360, now);
    filter.frequency.linearRampToValueAtTime(opening ? 1100 : 840, now + .48);
    filter.frequency.linearRampToValueAtTime(240, now + 1);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(.29, now + .22);
    envelope.gain.linearRampToValueAtTime(.18, now + .78);
    envelope.gain.linearRampToValueAtTime(0, now + 1.03);
    friction.connect(filter).connect(envelope).connect(output);
    friction.start(now, opening ? 0 : 2, 1.05);
    // Short wooden stop at the end of the track.
    for (const hz of [164, 293, 468]) {
      const hit = ctx.createOscillator(), decay = ctx.createGain();
      hit.frequency.value = hz;
      decay.gain.setValueAtTime(.074, now + 1);
      decay.gain.exponentialRampToValueAtTime(.0001, now + 1.15);
      hit.connect(decay).connect(output);
      hit.start(now + 1);
      hit.stop(now + 1.16);
    }
  }
  private lastVoice = -10;
  private sourceIndex = 0;
  private sources: { x:number; z:number; node:PannerNode; clip:AudioBuffer }[] = [];

  position(x: number, z: number, yaw: number) {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running') return;
    if (this.room) return this.room.position(x,z,yaw);
    if (!this.kitchen) return;
    const inside = z <= .55;
    if (this.inside !== inside) {
      this.inside = inside;
      this.rain?.gain.setTargetAtTime(inside ? .023 : .09, ctx.currentTime, .32);
      if (inside) this.lastVoice = ctx.currentTime - 10.4;
    }
    if (this.stove) {
      const dx = -.55 - x, dz = -3.94 - z;
      this.stove.positionX.value = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      this.stove.positionZ.value = dz * Math.cos(yaw) + dx * Math.sin(yaw);
    }
    const distance = Math.hypot(x, z + 4);
    this.kitchen.gain.setTargetAtTime((z > .55 ? .018 : .12) / (1 + distance * 0.55), ctx.currentTime, 0.16);
    if (this.entrance) {
      const dx = -.4 - x, dz = 12.96 - z;
      this.entrance.positionX.value = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      this.entrance.positionZ.value = dz * Math.cos(yaw) + dx * Math.sin(yaw);
    }
    for (const s of this.sources) {
      const dx = s.x - x, dz = s.z - z;
      s.node.positionX.value = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      s.node.positionZ.value = dz * Math.cos(yaw) + dx * Math.sin(yaw);
    }
    if (this.sources.length && ctx.currentTime - this.lastVoice > 11) {
      const nearby = this.sources.filter(s => (s.z < -2) === inside);
      if (!nearby.length) return;
      const s = nearby[this.sourceIndex++ % nearby.length];
      this.lastVoice = ctx.currentTime;
      const voice = ctx.createBufferSource();
      voice.buffer = s.clip;
      voice.connect(s.node);
      voice.start();
    }
  }

  private async streets(ctx: AudioContext) {
    for (const [name,x,z] of [['crowd',-1.6,-2.74],['shop',2,6],['far',2,-1]] as const) {
      try {
        const data = await fetch('./yatai/' + name + '.mp3');
        const clip = await ctx.decodeAudioData(await data.arrayBuffer());
        if(this.context!==ctx)return;
        const node = ctx.createPanner();
        const level = ctx.createGain();
        level.gain.value = z < -2 ? .24 : .38;
        node.connect(level).connect(this.master!);
        this.sources.push({x,z,node,clip});
      } catch { /* The street remains audible even if a voice is unavailable. */ }
    }
  }
  constructor(private button: HTMLButtonElement,private dialogueButton:HTMLButtonElement) {
    this.enabled=localStorage.getItem('machi-ambience')!=='off';
    const toggle=()=>{
      this.enabled=!this.enabled;
      localStorage.setItem('machi-ambience',this.enabled?'on':'off');
      this.update();
    };
    button.onclick=dialogueButton.onclick=toggle;
    dialogueButton.hidden=!window.AudioContext;
    const unlock=()=>{
      if(this.unlocked && this.context?.state==='running')return;
      this.unlocked=true;
      // iOS can require the context to start within the gesture, before
      // asynchronous chapter loading has produced a room.
      if(this.active)this.update();
      else if(!this.place && this.enabled && window.AudioContext){
        this.context??=new AudioContext();
        void this.context.resume();
      }
    };
    window.addEventListener('pointerdown',unlock,{capture:true});
    window.addEventListener('touchend',unlock,{capture:true,passive:true});
    window.addEventListener('keydown',unlock,{capture:true});
    this.update();
  }

  enter(local:string,place:Place) {
    this.room?.dispose();
    this.room=undefined;
    // The original night street has its own continuous positional sources.
    // Release them when switching between the two environments.
    if(this.context && this.place && Boolean(place.portrait)!==Boolean(this.place?.portrait)){
      void this.context.close();
      this.context=undefined;
      this.master=this.kitchen=this.rain=undefined;
      this.entrance=this.stove=undefined;
      this.sources=[];
      this.inside=false;
    }
    this.location=local;
    this.place=place;
    this.button.dataset.location=local;
    this.button.classList.toggle('hidden',!window.AudioContext);
  }

  play(active:boolean,conversation=false){
    this.active=active;
    this.conversation=conversation;
    this.update();
  }

  microphone(active:boolean){
    this.mic=active;
    this.mix();
  }

  private mix(){
    if(!this.master||!this.context)return;
    const level=this.mic ? .035 : this.conversation ? .36 : 1;
    const now=this.context.currentTime;
    this.master.gain.setTargetAtTime(level*(this.place?.portrait?1:.42),now,this.mic?.019:.12);
  }

  private update(){
    const action=this.enabled?'환경음 끄기':'환경음 켜기';
    this.button.textContent=action;
    this.dialogueButton.textContent=this.enabled?'환경음 켬':'환경음 끔';
    for(const control of [this.button,this.dialogueButton]){
      control.setAttribute('aria-pressed',String(this.enabled));
      control.setAttribute('aria-label',action);
    }
    clearInterval(this.timer);
    if(!this.place || !this.enabled || !this.active || !this.unlocked || document.hidden || !window.AudioContext){
      void this.context?.suspend();
      return;
    }
    const ctx=this.context??=new AudioContext();
    if(!this.master){
      this.master=ctx.createGain();
      this.master.gain.value=0;
      this.master.connect(ctx.destination);
      this.noise=this.frictionNoise(ctx);
      if(this.place.portrait)this.night(ctx,this.noise);
    }
    const mix=soundscapeFor(this.location);
    if(!this.room && mix)this.room=new Soundscape(ctx,this.master!,this.place,mix);
    this.mix();
    void ctx.resume();
    if(!this.place.portrait || this.conversation)return;
    this.timer=window.setInterval(()=>{
      const tone=ctx.createOscillator(),volume=ctx.createGain();
      tone.frequency.value=Math.random()<.5?1046:1318;
      volume.gain.setValueAtTime(0,ctx.currentTime);
      volume.gain.linearRampToValueAtTime(.012,ctx.currentTime+.018);
      volume.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+2);
      tone.connect(volume).connect(this.master!);
      tone.start();
      tone.stop(ctx.currentTime+2);
    },8200);
  }

  private night(ctx:AudioContext,noise:AudioBuffer){
      this.entrance = ctx.createPanner();
      this.entrance.refDistance = 2.4;
      this.entrance.connect(this.master!);
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.frequency.value = 420;
      const gain = this.rain = ctx.createGain();
      gain.gain.value = 0.09;
      source.connect(filter).connect(gain).connect(this.master!);
      const sizzle = ctx.createBiquadFilter();
      sizzle.type = 'bandpass';
      sizzle.frequency.value = 3800;
      this.kitchen = ctx.createGain();
      this.kitchen.gain.value = 0;
      this.stove = ctx.createPanner();
      this.stove.refDistance = 2;
      source.connect(sizzle).connect(this.kitchen).connect(this.stove).connect(this.master!);
      void this.streets(ctx);
      source.start();
  }
}
