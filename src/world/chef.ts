import * as THREE from 'three';
import { chefService } from './service';
import type { SpeakerMotion } from '../dialogue';

type Clip = SpeakerMotion | 'idle' | 'welcome';

// Render the portrait window on the counter's original UVs. The feathered
// perimeter keeps the stationary shop and the animated portrait continuous.
export function createChef(parent: THREE.Group, root: THREE.Group) {
  const service = chefService(root);
  const mask = document.createElement('canvas');
  mask.width = mask.height = 128;
  const ctx = mask.getContext('2d')!;
  const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'white');
  fade.addColorStop(0.69, 'white');
  fade.addColorStop(0.98, 'black');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 128, 128);
  const alphaMap = new THREE.CanvasTexture(mask);
  const material = new THREE.MeshBasicMaterial({
    alphaMap, transparent: true, depthWrite: false, toneMapped: false,
  });
  const inset = 1254 * 0.005;
  const span = 1254 * 0.49;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.1 * 192 / span, 2.93 * 192 / span), material);
  face.position.set(-0.08 + (328 - 313.5) * 3.1 / span, (1 - (266 - inset) / span) * 2.93, -4.099);
  face.visible = false;
  parent.add(face);

  const clips = new Map<Clip, THREE.VideoTexture>();
  let active: Clip | null = null;
  let disposed = false;
  for (const name of ['idle', 'welcome', 'listen', 'speak', 'bow'] as const) {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.loop = name !== 'bow' && name !== 'welcome';
    video.src = './chef/' + name + '.webm';
    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    clips.set(name, texture);
    video.onplaying = () => {
      if (disposed || active !== name) return;
      material.map = texture;
      material.needsUpdate = true;
      face.visible = true;
    };
    video.onended = () => {
      if (active === name) play('listen');
    };
  }

  function play(name: Clip) {
    if (disposed || active === name) return;
    if (active === 'bow' && name === 'listen' && !clips.get('bow')!.image.ended) return;
    if (active) clips.get(active)!.image.pause();
    active = name;
    service.idle(name === 'idle');
    const video = clips.get(name)!.image as HTMLVideoElement;
    video.currentTime = 0;
    void video.play().catch(() => {
      if (active === name && video.paused) face.visible = false;
    });
  }
  play('idle');
  return {
    play, service,
    update(t:number) {
      service.update(t);
      face.visible = !!material.map && !service.cooking;
    },
    dispose() {
      disposed = true;
      for (const texture of clips.values()) {
        const video = texture.image as HTMLVideoElement;
        video.pause();
        video.removeAttribute('src');
        video.load();
        texture.dispose();
      }
      material.map = null;
      alphaMap.dispose();
      material.dispose();
    },
  };
}
