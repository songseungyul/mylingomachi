import * as THREE from 'three';
import { ramenBite } from './ramenBite';
import type { Builder } from '../place';

// Horizontal sections in the original 1536 x 1024 photos, top to bottom.
// The fourth coordinate is the distance in metres forward from the hips.
type Slice = [number, number, number, number];
const diners: Slice[][] = [
  [[392,977,1011,0],[400,953,1030,0],[416,939,1044,0],[438,930,1051,0],
   [456,932,1046,0],[479,946,1051,0],[504,957,1045,0],[512,935,1035,0],
   [530,890,1080,0],[552,873,1098,0],[620,867,1111,.015],[684,884,1112,.04],
   [712,895,1094,.05],[737,895,1118,.09],[780,894,1119,.12]],
  [[418,1263,1297,0],[430,1242,1313,0],[456,1228,1332,0],[474,1233,1350,0],
   [493,1238,1361,0],[509,1248,1351,0],[522,1262,1331,0],[536,1245,1361,0],
   [551,1211,1381,0],[578,1197,1392,0],[664,1188,1408,.02],[713,1198,1396,.06],
   [745,1189,1399,.09],[781,1201,1401,.12]],
  [[416,438,464,.09],[428,416,484,.09],[452,402,497,.09],[478,401,500,.09],
   [489,393,493,.09],[505,366,533,.08],[516,332,552,.09],[534,325,552,.09],[569,315,564,.12],
   [607,310,569,.14],[636,305,574,.14],[656,300,570,.12],[670,309,552,.07],
   [691,314,550,.04],[723,290,562,.07],[762,280,563,.1]],
];

export function addGuests(b:Builder) {
  const loader = new THREE.TextureLoader();
  const maps = ['pair','rest','solo'].map(name => {
    const map = loader.load('./ramen-'+name+'.webp');
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return new THREE.MeshBasicMaterial({ map, side:THREE.DoubleSide, toneMapped:false });
  });
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const poses = diners.map((rows,i) => {
    const side = i===2 ? 1 : -1;
    const origin = [1000,1292,429][i];
    const hip = rows[rows.length-1][0];
    const scale = .00242;
    const body = new THREE.Group();
    body.position.set(side*1.71,.46,[-2.36,-3.11,-2.55][i]);
    body.rotation.y = -side*Math.PI/2;
    const torso = new THREE.Group();
    const head = new THREE.Group();
    const neck = [512,522,489][i];
    head.position.y = (hip-neck)*scale*1.04;
    head.position.z = rows.find(row=>row[0]===neck)![3]+.032;
    torso.rotation.y = side*.29;
    torso.add(head);
    body.add(torso);
    b.add(body);

    function section(parent:THREE.Group, profile:Slice[], radius:number) {
      const geometry = new THREE.PlaneGeometry(1,1,16,profile.length-1);
      const {position,uv} = geometry.attributes;
      for(let j=0;j<position.count;j++){
        const [y,left,right,depth] = profile[Math.floor(j/17)];
        const u = (j%17)/16;
        const px = left+(right-left)*u;
        const curve = Math.sqrt(4*u*(1-u));
        position.setXYZ(j,(px-origin)*scale,parent===body ? .46*(hip-y)/(i===2?233:232) : (hip-y)*scale*1.04-parent.position.y,
          depth-parent.position.z+(y===neck?.032:radius)*curve);
        uv.setXY(j,px/1536,1-y/1024);
      }
      parent.add(new THREE.Mesh(geometry,maps[i===2?1:0]));
    }
    const joint = rows.findIndex(row=>row[0]===neck);
    section(head,rows.slice(0,joint+1),.032);
    section(torso,rows.slice(joint),.056);
    const knees = [[949,1095],[1238,1351],[359,495]][i];
    for(const x of knees) {
      const foot = [1012,1012,995][i];
      section(body,[[hip-64,x-36,x+35,.13],[hip-33,x-49,x+43,.23],
        [hip,x-43,x+40,.25],[foot-60,x-31,x+32,.24],
        [foot-30,x-31,x+32,.29],[foot,x-27,x+30,.38]],.041);
    }
    torso.name = ['guest-left','guest-right','guest-ramen'][i];
    return {head,torso};
  });
  const eat = ramenBite(poses[2].torso,maps[2]);
  return (t:number) => {
    if (still.matches) t = 0;
    const sip = eat(t);
    const solo = poses[2];
    // This guest's face and collar share the same bowed pose. Keep the
    // crown aligned with the forehead while the hips drive the lean.
    solo.torso.rotation.x = .018*Math.sin(1.3*t)+.084*sip;
    // Switch speakers after a short pause. The listener nods near the
    // end of a phrase, without both diners moving in unison.
    const turn = t%10;
    for (let i=0;i<2;i++) {
      const {head,torso} = poses[i];
      const phase = (turn+i*5)%10;
      const pulse = (a:number,b:number,c:number) =>
        THREE.MathUtils.smoothstep(phase,a,b)-THREE.MathUtils.smoothstep(phase,b,c);
      const speaking = pulse(0,1.65,4.55);
      const nod = pulse(7.23,7.55,7.9)+.65*pulse(7.88,8.14,8.49);
      const toward = i ? -1 : 1;
      torso.rotation.x = .016*Math.sin(1.5*t+i)+.065*speaking+.035*nod;
      head.rotation.x = .125*nod+speaking*(.043*Math.sin(6*t)-.045);
      head.rotation.y = toward*(.065*speaking+.023*Math.sin(2*t));
      head.rotation.z = toward*.046*speaking;
    }
  };
}
