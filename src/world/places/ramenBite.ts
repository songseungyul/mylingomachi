import * as THREE from 'three';

// Local coordinates are relative to the seated guest's hips. The bowl rim
// is at y=.483 and the lips at y=.546 in the resting pose.
export function ramenBite(torso: THREE.Group, hand: THREE.Material) {
  const elbow = new THREE.Group();
  elbow.position.set(-.305,.34,.168);
  torso.add(elbow);
  const wrist = new THREE.Group();
  wrist.position.set(.184,.211,.052);
  elbow.add(wrist);

  // Wrap the photographed cuff and fingers around the forearm, keeping
  // the grip rigid while the whole forearm pivots at the elbow.
  const rows = [
    [532,380,384],[535,370,387],[538,360,398],[541,356,399],[551,350,401],
    [560,339,395],[575,321,378],[587,300,357],[606,285,342],
    [625,282,328],[639,290,314],[643,298,306],
  ];
  const shape = new THREE.PlaneGeometry(1,1,12,rows.length-1);
  const {position,uv} = shape.attributes;
  for (let j=0; j<position.count; j++) {
    const [y,left,right] = rows[Math.floor(j/13)];
    const u = (j%13)/12;
    const x = left + (right-left)*u;
    const reach = THREE.MathUtils.smoothstep(y,545,627);
    position.setXYZ(j,(x-379)*.00242,(543-y)*.00252,
      .023*Math.sqrt(4*u*(1-u))-.052*reach);
    uv.setXY(j,x/1536,1-y/1024);
  }
  shape.translate(wrist.position.x,wrist.position.y,wrist.position.z);
  elbow.add(new THREE.Mesh(shape,hand));

  const bamboo = new THREE.MeshStandardMaterial({color:0xf4c580,roughness:.51,emissive:0x744c20});
  wrist.name = 'chopsticks';
  const sticks = [-1,1].map(sign=>{
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(.0021,.0036,.224,8),bamboo);
    stick.position.set(.046,sign*.005,.002);
    stick.rotation.z = -Math.PI/2;
    wrist.add(stick);
    return stick;
  });

  // A single dynamic mesh for the strands. Anchor their upper ends to
  // the grip and draw the tails up from the broth at different speeds.
  const segments = 12, count = 7;
  const noodles = new THREE.BufferGeometry();
  const verts = new THREE.BufferAttribute(new Float32Array(6*(segments+1)*count),3);
  noodles.setAttribute('position',verts);
  const indices:number[] = [];
  for (let n=0;n<count;n++) {
    for (let k=0;k<segments;k++) {
      const j = 2*(n*(segments+1)+k);
      indices.push(j,j+1,j+2,j+2,j+1,j+3);
    }
  }
  noodles.setIndex(indices);
  verts.setUsage(THREE.DynamicDrawUsage);
  const bundle = new THREE.Mesh(noodles,new THREE.MeshBasicMaterial({
    color:0xf2bb63, side:THREE.DoubleSide, toneMapped:false,
  }));
  bundle.name = 'noodles';
  bundle.frustumCulled = false;
  torso.add(bundle);
  const tip = new THREE.Vector3();
  return (t:number) => {
    const time = t%6.8;
    const step = (a:number,b:number) => THREE.MathUtils.smoothstep(time,a,b);
    const dip = step(.15,1.15)-step(1.42,2.67);
    const withdraw = step(3.7,4.65)-step(5.75,6.8);
    const sip = step(2.33,2.9)-step(3.66,4.45);
    elbow.rotation.z = -.058*dip+.017*sip+.18*withdraw;
    wrist.rotation.z = -.065-.211*dip+.032*sip-.44*withdraw;
    wrist.rotation.y = .18+.13*sip;
    for(let i=0;i<sticks.length;i++) {
      const stick = sticks[i];
      stick.rotation.z = -Math.PI/2 + (i ? 1 : -1)*(.03*dip-.02);
    }
    bundle.visible = time>1.39 && time<3.7;
    if (bundle.visible) {
      tip.set(.15,0,0);
      wrist.updateMatrix();
      elbow.updateMatrix();
      tip.applyMatrix4(wrist.matrix).applyMatrix4(elbow.matrix);
      for (let n=0;n<count;n++) {
        const pull = step(2.87+n*.044,3.38+n*.052);
        const length = Math.max(0,tip.y-.48)*(1-pull);
        for (let k=0;k<=segments;k++) {
          const f = k/segments;
          const j = 2*(n*(segments+1)+k);
          const x = tip.x+(n-3)*.005+.003*f*Math.sin(n+t*7+f*6);
          const y = tip.y-length*f;
          const z = tip.z+(.182-tip.z)*f*(1-pull)+.002*Math.cos(n);
          verts.setXYZ(j,x-.00185,y,z);
          verts.setXYZ(j+1,x+.00185,y,z);
        }
      }
      verts.needsUpdate = true;
    }
    return sip;
  };
}
