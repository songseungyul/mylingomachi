import * as THREE from 'three';
import { box } from '../kit';

const smooth = THREE.MathUtils.smoothstep;

// Coordinates are in metres, viewed facing the shop. The threshold is z=0.
// The guest comes from the side street, then walks into the room at negative z.
export function restaurant(root: THREE.Group, atlas: THREE.Texture) {
  const shop = new THREE.Group();
  shop.position.z = 12.96;
  shop.rotation.y = Math.PI;
  root.add(shop);
  const loader = new THREE.TextureLoader();
  function photo(path: string) {
    const map = loader.load(path);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }
  const room = photo('./izakaya.png');
  const walk = photo('./walker.png');
  const poses = photo('./arrival.png');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const basic = (map: THREE.Texture) => new THREE.MeshBasicMaterial({map, toneMapped: false});

  // Divide the actual storefront along the sliding tracks. No wall behind the door.
  const left = -0.12, right = 0.91, lintel = 2.17;
  function panel(x1: number, y1: number, x2: number, y2: number, z = 0) {
    const geo = new THREE.PlaneGeometry(x2 - x1, y2 - y1);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const x = x1 + uv.getX(i) * (x2 - x1);
      const y = y1 + uv.getY(i) * (y2 - y1);
      uv.setXY(i, 0.75 + x * 0.49 / 4.44, 0.535 + y * 0.46 / 4.9);
    }
    const mesh = new THREE.Mesh(geo, basic(atlas));
    mesh.position.set((x1+x2)/2, (y1+y2)/2, z);
    shop.add(mesh);
    return mesh;
  }
  panel(-2.22,0,left,lintel);
  panel(right,0,2.22,lintel);
  panel(-2.22,lintel,2.22,4.9);
  const door = panel(left,0,right,lintel,0.025);
  const closed = door.position.x;
  function detail(map: THREE.Texture, x: number, y: number, w: number, h: number) {
    // Sample a separate detail without cloning a texture that is still loading.
    const mat = basic(map);
    mat.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>',
        '#include <uv_vertex>\n vMapUv = vec2(' + x + ',' + y + ') + uv * vec2(' + w + ',' + h + ');');
    };
    mat.customProgramCacheKey = () => [x,y,w,h].join('/');
    return mat;
  }
  const wood = detail(atlas, .24, .031, .038, .074);
  const bronze = detail(atlas, .79, .614, .018, .13);
  const floor = detail(room, .31, .015, .27, .165);
  floor.color.setScalar(.66);
  for (const x of [-0.49,0.49]) door.add(box(.052,lintel,.042,wood,{x,y:-lintel/2}));
  door.add(box(.042,.36,.055,bronze,{x:-.425,y:-.18,z:.04,round:.015}));
  shop.add(box(2.25,.085,.14,wood,{x:.92,y:lintel}),
    box(.078,lintel,.17,wood,{x:left-.034}),
    box(1.12,.037,.24,wood,{x:closed}),
    box(1.08,.041,.012,bronze,{x:closed,z:.05}),
    box(4.42,.1,1.04,wood,{y:2.55,z:.46}));
  // The return wall on the far side of the cross street is visible at an angle.
  const sideShop = new THREE.Mesh(new THREE.PlaneGeometry(3.6,4.9),detail(atlas,.51,.51,.48,.48));
  sideShop.position.set(-4.01,2.45,-.02);
  shop.add(sideShop);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(4.9,3.6), basic(room));
  inside.position.set(.45,1.8,-2.65);
  shop.add(inside,box(5,.1,3,floor,{z:-1.5,y:-.09}),
    box(5,.08,3,wood,{z:-1.5,y:2.85}));
  for (const side of [-1,1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(2.7,3.1),basic(room));
    wall.rotation.y = -side * Math.PI / 2;
    wall.position.set(.45 + side * 2.31,1.55,-1.33);
    shop.add(wall);
  }
  // A stain of amber light widens on the wet stones as the door opens.
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(1,1.55), new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v; void main(){
      float edge = smoothstep(0.,.12,min(v.x,1.-v.x));
      gl_FragColor = vec4(1.,.45,.12,.32*edge*v.y*v.y);
    }`,
  }));
  spill.rotation.x = -Math.PI/2;
  shop.add(spill);

  // Pixel anchors align the planted feet and torso across the two photo sheets.
  const frames = [
    [42,310,4,610,143,605], [338,616,72,609,426,604], [663,871,75,611,753,604],
    [970,1162,74,614,1058,608], [57,286,672,1229,161,1221], [350,636,672,1229,450,1221],
    [676,898,678,1228,783,1220], [986,1198,684,1228,1092,1217],
  ];
  const guest = new THREE.Group();
  const figure = new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({
    map:walk,transparent:true,alphaTest:.1,side:THREE.DoubleSide,toneMapped:false,
  }));
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.05,.52),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v; void main(){gl_FragColor=vec4(0.,0.,0.,.73*(1.-smoothstep(.09,.49,length(v-.5))));}`,
  }));
  shadow.rotation.x = -Math.PI/2;
  shadow.position.y = .006;
  guest.add(figure,shadow);
  shop.add(guest);
  let last = -100;
  function pose(index: number) {
    if (index === last) return;
    last = index;
    const walking = index < 0;
    const map = walking ? walk : poses;
    const frame = -1-index;
    const [l,r,top,bottom,cx,feet] = walking ?
      [frame*362+3,frame*362+361,3,678,frame*362+190,671] : frames[index];
    const scale = walking ? 1.73/573 : index < 4 ? 1.73/520 : 1.73/538;
    figure.material.map = map;
    map.repeat.set((r-l)/map.image.width,(bottom-top)/map.image.height);
    map.offset.set(l/map.image.width,1-bottom/map.image.height);
    figure.position.set(((l+r)/2-cx)*scale,(feet-(top+bottom)/2)*scale,0);
    figure.scale.set((r-l)*scale,(bottom-top)*scale,1);
  }
  guest.visible = false;
  spill.visible = false;
  let clock = 0;
  return (dt: number, facing: boolean, slideSound?: (opening: boolean) => void) => {
    if (reduced.matches || !facing || ![walk,poses,atlas,room].every(m=>(m.image as HTMLImageElement | undefined)?.width)) {
      guest.visible = spill.visible = false;
      door.position.x = closed;
      clock = 0;
      return;
    }
    clock = (clock + dt) % 20;
    const t = clock;
    if (t - dt < 3.85 && t >= 3.85) slideSound?.(true);
    if (t - dt < 6.44 && t >= 6.44) slideSound?.(false);
    const slide = 1.04 * (smooth(t,3.85,4.89) - smooth(t,6.44,7.48));
    door.position.x = closed + slide;
    spill.visible = slide > .01;
    spill.scale.x = slide;
    spill.position.set(left+slide/2,.003,.79);
    // The closing panel fully occludes the guest before the next cycle.
    guest.visible = t < 7.55;
    if (!guest.visible) return;
    const stride = Math.max(0, t-.28);
    const walkIn = Math.max(0, t-4.93);
    const enter = Math.min(1,walkIn/2.34);
    const x = -3.15 + Math.min(2.77,stride*1.35) + .84*smooth(t,3.9,5.05) + .52*smooth(t,6.1,7.38);
    const z = 1.23 - .49*smooth(t,.5,2.32) - .43*smooth(t,3.23,3.92) - 2.55*enter;
    const step = Math.sin(walkIn*Math.PI*2);
    const crossing = smooth(t,4.93,5.12) - smooth(t,5.36,5.6);
    guest.position.set(x,.039*crossing + (walkIn>0 ? .026*Math.abs(step) : 0),z);
    const walkingPose = -1 - Math.floor(stride*6.6)%6;
    pose(t<2.33 ? walkingPose : t<2.66 ? 0 : t<2.98 ? 1 : t<3.35 ? 2 :
      t<3.73 ? 3 : t<4.21 ? 4 : t<4.93 ? 5 : Math.abs(step)<.26 ? 4 : step>0 ? 6 : 7);
    figure.material.color.setScalar(.73 + .27*smooth(t,3.85,5.3));
  };
}
