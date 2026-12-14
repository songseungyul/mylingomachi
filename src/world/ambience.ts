// One local soundscape, only created after a gesture. Suspend for speech.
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

  slide(opening: boolean, shop = false) {
    const ctx = this.context;
    if (!this.enabled || ctx?.state !== 'running' || !this.noise || !this.entrance) return;
    const output = shop ? ctx.destination : this.entrance;
    const now = ctx.currentTime;
    const friction = ctx.createBufferSource();
    friction.buffer = this.noise;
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
    if (!ctx || ctx.state !== 'running' || !this.kitchen) return;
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
        const node = ctx.createPanner();
        const level = ctx.createGain();
        level.gain.value = z < -2 ? .24 : .38;
        node.connect(level).connect(ctx.destination);
        this.sources.push({x,z,node,clip});
      } catch { /* The street remains audible even if a voice is unavailable. */ }
    }
  }
  private button: HTMLButtonElement;

  constructor(button: HTMLButtonElement) {
    this.button = button;
    button.onclick = () => {
      this.enabled = !this.enabled;
      this.play(this.enabled);
    };
  }

  play(active: boolean) {
    const on = active && this.enabled && !document.hidden;
    this.button.setAttribute('aria-pressed', String(this.enabled));
    this.button.textContent = this.enabled ? '환경음 끄기' : '환경음 켜기';
    if (!on) {
      clearInterval(this.timer);
      void this.context?.suspend();
      return;
    }
    if (!window.AudioContext) return;
    if (!this.context) {
      const ctx = this.context = new AudioContext();
      const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      this.noise = noise;
      this.entrance = ctx.createPanner();
      this.entrance.refDistance = 2.4;
      this.entrance.connect(ctx.destination);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.frequency.value = 420;
      const gain = this.rain = ctx.createGain();
      gain.gain.value = 0.09;
      source.connect(filter).connect(gain).connect(ctx.destination);
      const sizzle = ctx.createBiquadFilter();
      sizzle.type = 'bandpass';
      sizzle.frequency.value = 3800;
      this.kitchen = ctx.createGain();
      this.kitchen.gain.value = 0;
      this.stove = ctx.createPanner();
      this.stove.refDistance = 2;
      source.connect(sizzle).connect(this.kitchen).connect(this.stove).connect(ctx.destination);
      void this.streets(ctx);
      source.start();
    }
    const ctx = this.context;
    void ctx.resume();
    clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      const tone = ctx.createOscillator(), volume = ctx.createGain();
      tone.frequency.value = Math.random() < 0.5 ? 1046 : 1318;
      volume.gain.setValueAtTime(0, ctx.currentTime);
      volume.gain.linearRampToValueAtTime(0.012, ctx.currentTime + 0.018);
      volume.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2);
      tone.connect(volume).connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 2);
    }, 8200);
  }
}
