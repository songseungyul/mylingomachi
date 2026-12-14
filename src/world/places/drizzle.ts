import * as THREE from 'three';

// The awning shelters the customer at the counter. Rain falls over the lane.
export function drizzle(root: THREE.Group, atlas: THREE.Texture) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const drops = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.004, 0.105),
    new THREE.MeshBasicMaterial({ color: 0xffead4, transparent: true, opacity: 0.28,
      side: THREE.DoubleSide, depthWrite: false }), 430);
  const matrix = new THREE.Matrix4();
  const seeds = Array.from({ length: drops.count }, () =>
    [Math.random() * 3.6 - 1.8, Math.random() * 5, Math.random() * 11.6 + .95]);
  drops.frustumCulled = false;
  root.add(drops);

  // Hang paper lanterns from the eaves, swinging about their top hooks.
  const lamps = [2.6, 7.1, 11.6].map((z,i) => {
    const pivot = new THREE.Group();
    pivot.position.set(i % 2 ? -1.71 : 1.71, 3.18, z);
    const profile = Array.from({length: 21}, (_, j) => {
      const a = (j / 20 - 0.5) * Math.PI;
      return new THREE.Vector2(0.105 + 0.087 * Math.pow(Math.cos(a), 0.56), 0.295 * Math.sin(a));
    });
    const geo = new THREE.LatheGeometry(profile, 32);
    const uv = geo.attributes.uv;
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(j, (1181 + Math.sin(uv.getX(j) * Math.PI * 2) * 34) / 1254,
        1 - (200 - uv.getY(j) * 128) / 1254);
    }
    const shade = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: atlas, toneMapped: false }));
    shade.position.y = -0.48;
    pivot.add(shade);
    const black = new THREE.MeshBasicMaterial({color:0x1b0e0a});
    for (const y of [-0.18,-0.78]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.115,0.115,0.05),black);
      cap.position.y = y;
      pivot.add(cap);
    }
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,1.96),black);
    cord.position.y = .78;
    pivot.add(cord);
    root.add(pivot);
    return pivot;
  });

  return (t: number) => {
    drops.visible = !reduced.matches;
    if (!drops.visible) return;
    lamps.forEach((lamp,i) => {
      lamp.rotation.z = 0.065 * Math.sin(2.4 * t + i) + 0.028 * Math.sin(3.2 * t);
    });
    seeds.forEach(([x, offset, z], i) => {
      const y = 5 - ((t * (5.1 + i % 4 * 0.26) + offset) % 5);
      matrix.makeRotationZ(.075).setPosition(x - y * .075, y, z);
      drops.setMatrixAt(i, matrix);
    });
    drops.instanceMatrix.needsUpdate = true;
  };
}
