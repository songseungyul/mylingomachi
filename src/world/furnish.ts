import * as THREE from 'three';
import type { Place } from './place';
import { box, cyl } from './kit';

// First-person furniture keeps the walkable footprint and table heights of
// the overhead maps. Batch small parts (chair legs, dishes, lamp ribs).
export function furnish(place:Place, name:string) {
  const {root}=place;
  const parts = new Map<string, THREE.Mesh[]>();
  const brass = new THREE.MeshStandardMaterial({color:0xa97b43,metalness:.78,roughness:.35});
  const iron = new THREE.MeshStandardMaterial({color:0x342c26,metalness:.68,roughness:.34});
  const glaze = new THREE.MeshStandardMaterial({color:0xeee5d5,roughness:.22});
  for(const m of [brass,iron,glaze]) m.userData.japan=true;
  function add(m:THREE.Mesh) {
    const geo=m.geometry as THREE.BufferGeometry & {parameters:unknown};
    const key=geo.type+JSON.stringify(geo.parameters)+(m.material as THREE.Material).uuid;
    if (!parts.has(key)) parts.set(key,[]);
    parts.get(key)!.push(m);
    return m;
  }
  function ring(x:number,y:number,z:number,r:number,thick:number,m:THREE.Material) {
    const obj=new THREE.Mesh(new THREE.TorusGeometry(r,thick,6,32),m);
    obj.position.set(x,y,z);
    obj.rotation.x=-Math.PI/2;
    add(obj);
  }
  function stool(x:number,z:number,h:number) {
    const cushion=name==='居酒屋'?0x38231a:0x76291e;
    add(cyl(.255,.25,.085,cushion,{x,y:h-.085,z},32));
    add(cyl(.249,.226,.05,0x48291b,{x,y:h-.135,z},32));
    ring(x,h-.074,z,.252,.005,brass);
    ring(x,.235,z,.19,.014,brass);
    for(const dx of [-1,1]) for(const dz of [-1,1]) {
      const leg=add(cyl(.021,.017,h-.11,0x382218,{x:x+dx*.136,z:z+dz*.136},10));
      leg.rotation.set(-dz*.063,0,dx*.063);
      add(cyl(.019,.019,.036,brass,{x:x+dx*.153,z:z+dz*.153},10));
    }
  }
  function settings(x:number,y:number,z:number) {
    // A small ceramic sauce bottle and a lidded spice pot on a tray.
    add(box(.31,.018,.15,0x352118,{x,y,z,round:.008}));
    add(cyl(.042,.057,.12,0x261710,{x:x-.063,y:y+.018,z},18));
    add(cyl(.031,.044,.028,0x992f1c,{x:x-.063,y:y+.138,z},18));
    add(cyl(.049,.044,.065,glaze,{x:x+.062,y:y+.018,z},18));
    add(cyl(.047,.052,.014,0x443027,{x:x+.062,y:y+.083,z},18));
    add(cyl(.012,.012,.014,brass,{x:x+.062,y:y+.097,z},12));
  }
  const glassByColor=new Map<number,THREE.MeshStandardMaterial>();
  function bottle(x:number,y:number,z:number,colour:number) {
    const glass=glassByColor.get(colour) ?? new THREE.MeshStandardMaterial({color:colour,metalness:.17,roughness:.15});
    glassByColor.set(colour,glass);
    glass.userData.japan=true;
    const profile=[[0,0],[.059,0],[.068,.008],[.07,.023],[.07,.27],[.067,.29],
      [.059,.308],[.035,.332],[.028,.35],[.025,.417],[.029,.42],[.029,.436],[0,.436]];
    const vessel=new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),28),glass);
    vessel.position.set(x,y,z);
    add(vessel);
    add(cyl(.03,.03,.028,brass,{x,y:y+.421,z},24));
    add(cyl(.071,.071,.153,glaze,{x,y:y+.071,z},32));
    for(const dy of [.079,.215]) ring(x,y+dy,z,.071,.002,brass);
    add(box(.016,.089,.004,iron,{x,y:y+.109,z:z+.071}));
    add(box(.01,.021,.004,brass,{x:x+.021,y:y+.096,z:z+.068}));
  }
  function table(obj:THREE.Mesh,w:number,h:number,d:number) {
    const {x,z}=obj.position;
    obj.scale.y=.07/h;
    obj.position.y=h-.035;
    for (const a of [-1,1]) for(const b of [-1,1]) {
      const px=x+a*(w/2-.105),pz=z+b*(d/2-.105);
      add(box(.074,h-.065,.074,0x5a3521,{x:px,z:pz,round:.008}));
      add(box(.078,.044,.078,iron,{x:px,z:pz}));
    }
    for (const s of [-1,1]) {
      add(box(w-.21,.1,.035,0x704029,{x,y:h-.17,z:z+s*(d/2-.11)}));
      add(box(.035,.1,d-.21,0x704029,{x:x+s*(w/2-.11),y:h-.17,z}));
    }
  }
  root.traverse(o=>{
    if (!(o instanceof THREE.Mesh)) return;
    const p=o.geometry.parameters;
    if (!p) return;
    const {x,y,z}=o.position;
    if(o.parent===root && /商店街|天神/.test(name)) {
      if(p.depth===.06 && p.height>=1 && p.height<=1.1 && y>4 && o.material.transparent) {
        // Return real depth to the jambs around the photographed glazing.
        for(const s of [-1,1]) {
          add(box(.043,p.height+.08,.095,iron,{x:x+s*p.width/2,y:y-p.height/2-.04,z:z+.036}));
          add(box(p.width+.12,.05,.15,iron,{x,y:y+s*p.height/2-.025,z:z+.047}));
        }
        add(box(.026,p.height,.043,iron,{x,y:y-p.height/2,z:z+.055}));
      }
      if(p.height===.5 && p.width===p.depth && (p.width===1.4 || p.width===1.6)) {
        const r=p.width/2;
        add(box(p.width-.13,.021,p.width-.13,0x36291c,{x,y:.5,z}));
        for(const s of [-1,1]) {
          add(box(p.width,.083,.095,0x6d6458,{x,y:.477,z:z+s*(r-.047),round:.009}));
          add(box(.095,.083,p.width-.19,0x6d6458,{x:x+s*(r-.047),y:.477,z,round:.009}));
        }
      }
      if(p.height>=5 && p.depth===5) {
        const edge=z+p.depth/2;
        for(const s of [-1,1]) {
          const px=x+s*(p.width/2-.12);
          add(box(.129,p.height,.083,0x62594c,{x:px,z:edge+.034}));
          add(box(.157,.24,.102,iron,{x:px,z:edge+.041}));
        }
        add(box(p.width,.11,.23,iron,{x,y:p.height-.11,z:edge+.095}));
      }
    }
    if(o.parent===root && /寿司|居酒屋/.test(name) && p.radiusTop &&
        (p.height===.42 || p.height===.45 || p.height===.34) && p.radiusTop<=.1 && y>1) {
      o.visible=false;
      bottle(x,y-p.height/2,z,o.material.color.getHex());
    }
    if (name==='お寿司屋さん' && p.radiusTop===.06 && p.height===.1 && z===-1.6) o.visible=false;
    if (o.parent===root && /寿司|居酒屋/.test(name) && p.radiusTop>=.22 &&
        p.radiusTop<=.24 && (p.height===.7 || p.height===.72)) {
      o.visible=false;
      stool(x,z,p.height);
    }
    if(name==='海辺の 食堂' && o.parent===root && p.width===.5 && p.depth===.5 && p.height===.48) {
      o.scale.y=.062/.48;
      o.position.y=.449;
      for(const dx of [-.183,.183]) for(const dz of [-.183,.183]) {
        add(box(.045,.42,.045,0x503121,{x:x+dx,z:z+dz,round:.005}));
      }
      for(const s of [-1,1]) {
        add(box(.36,.041,.026,0x684127,{x,y:.344,z:z+s*.183}));
        add(box(.026,.038,.36,0x503121,{x:x+s*.183,y:.153,z}));
      }
    }
    if(o.parent===root && /食堂|家|喫茶店|居酒屋|寿司/.test(name) && p.width>=1.4 &&
        p.depth>=.75 && (p.height===.72 || p.height===.74 || p.height===.75 || (name==='喫茶店' && p.height===.5)) && y<.4) table(o,p.width,p.height,p.depth);
    if(o.parent && p.width===.46 && p.height===.08 && p.depth===.46) {
      const group=o.parent;
      for(const side of [-1,1]) {
        const pos=new THREE.Vector3(.18*side,0,-.18).applyQuaternion(group.quaternion).add(group.position);
        add(cyl(.027,.022,.46,iron,{x:pos.x,z:pos.z},10));
      }
    }
    if(o.parent && p.radius===.24 && o.scale.y===1.35 && o.geometry.type==='SphereGeometry') {
      const c=o.getWorldPosition(new THREE.Vector3());
      for(let i=-8;i<=8;i++) ring(c.x,c.y+i*.034,c.z,.24*Math.sqrt(1-(i*.034/.324)**2),.0035,iron);
      add(cyl(.011,.011,.4,iron,{x:c.x,y:c.y+.31,z:c.z},8));
    }
    if (o.parent && p.width===.7 && p.depth===.7 && p.height===.8 && y===3) {
      const c=o.getWorldPosition(new THREE.Vector3());
      for(let i=-3;i<=3;i++) {
        for(const side of [-1,1]) {
          add(box(.704,.014,.018,0x4d3021,{x:c.x,y:c.y+i*.117,z:c.z+.35*side}));
          add(box(.018,.014,.704,0x4d3021,{x:c.x+.35*side,y:c.y+i*.117,z:c.z}));
        }
      }
    }
  });
  if(name==='さくら荘') {
    const zinc=new THREE.MeshStandardMaterial({color:0x968e7c,roughness:.59,metalness:.43});
    zinc.userData.japan=true;
    add(box(14,.126,.069,0x615e56,{x:-2,z:-3.876}));
    for(const x of [-8.86,-3.5,4.88]) {
      add(cyl(.044,.044,2.71,zinc,{x,z:-3.82},18));
      for(const y of [.17,1.66,2.48]) add(cyl(.052,.052,.049,iron,{x,y,z:-3.82},18));
    }
    for(const y of [2.84,5.64]) {
      add(box(14.04,.071,.142,zinc,{x:-2,y:y+.91,z:-2.71}));
      add(box(14.04,.056,.125,iron,{x:-2,y,z:-2.71}));
      for(let i=0;i<=10;i++) add(box(.043,.91,.07,zinc,{x:-8.97+i*1.394,y,z:-2.68}));
    }
    for(let i=0;i<5;i++) {
      const x=-7.4+i*2.7;
      add(box(.086,.147,.044,iron,{x:x+.546,y:1.27,z:-3.85,round:.008}));
      add(box(.061,.052,.012,zinc,{x:x+.546,y:1.35,z:-3.822}));
      add(box(.028,.024,.014,brass,{x:x+.546,y:1.29,z:-3.82}));
      add(box(.278,.11,.071,zinc,{x,y:2.22,z:-3.854,round:.013}));
      add(box(.245,.055,.041,glaze,{x,y:2.231,z:-3.806,round:.007}));
      for(const s of [-1,1]) {
        add(box(.055,2.07,.079,iron,{x:x+s*.467,z:-3.843}));
        add(box(1.01,.046,.084,iron,{x:x+1.15,y:1.48+s*.32,z:-3.841}));
      }
      for(const dx of [-.477,0,.477]) add(box(.036,.64,.075,iron,{x:x+1.15+dx,y:1.18,z:-3.839}));
      for(let j=0;j<6;j++) add(box(.926,.019,.014,iron,{x:x+1.15,y:1.24+j*.1,z:-3.789}));
      add(box(1,.062,.085,iron,{x,y:2,z:-3.84}));
      add(box(.24,.053,.038,iron,{x,y:.68,z:-3.829}));
      add(box(.044,.14,.025,iron,{x:x+.32,y:.945,z:-3.84}));
      add(box(.147,.022,.03,brass,{x:x+.27,y:1,z:-3.79,round:.008}));
      add(box(.89,.022,.42,0x4c443b,{x,z:-3.62}));
    }
  }
  if(name==='湯布院') {
    const zinc=new THREE.MeshStandardMaterial({color:0xb2aca2,roughness:.46,metalness:.48});
    zinc.userData.japan=true;
    // Wrap the photographed kiosk with a continuous sill and roof drip edge.
    for (const side of [-1,1]) {
      const x=10+side*.8,z=4.4+side*.7;
      for(const edge of [-1,1]) {
        add(box(.046,2.2,.046,zinc,{x,z:4.4+edge*.7,round:.006}));
      }
      for(const y of [.01,.72,2.14]) {
        const h=y===.01 ? .093 : .031;
        add(box(1.65,h,.071,zinc,{x:10,y,z,round:.006}));
        add(box(.071,h,1.45,zinc,{x,y,z:4.4,round:.006}));
      }
      add(box(1.82,.024,.04,zinc,{x:10,y:2.3,z:4.4+side*.8}));
      add(box(.04,.024,1.62,zinc,{x:10+side*.9,y:2.3,z:4.4}));
    }
    for(const x of [9.48,10.52]) {
      add(box(.07,.037,.23,iron,{x,y:.686,z:5.18}));
    }
    add(box(1.4,.032,.224,zinc,{x:10,y:.721,z:5.19,round:.007}));
    for(const z of [4.8,5.04]) {
      add(box(1.54,.014,.04,iron,{x:10,y:2.174,z}));
    }
  }
  if(name==='お寿司屋さん') {
    // A customer display and its mount, with the same lighting as the register.
    add(box(.17,.018,.144,iron,{x:-7.66,y:1,z:1.87,round:.008}));
    add(cyl(.018,.022,.17,iron,{x:-7.66,y:1.015,z:1.87},16));
    add(box(.216,.102,.04,iron,{x:-7.66,y:1.15,z:1.87,round:.012}));
    add(box(.19,.072,.008,0x183034,{x:-7.66,y:1.165,z:1.892,round:.003}));
    for(const x of [-7.3,-6.89]) {
      ring(x,1.154,1.77,.071,.004,brass);
      ring(x,1.016,1.77,.065,.004,brass);
    }
    add(box(1.59,.039,.83,0x452818,{x:-7.6,y:.96,z:1.6,round:.012}));
    for (const x of [-8.38,-6.82]) add(box(.042,.95,.06,0x35221a,{x,y:.01,z:1.995}));
    for(const x of [-4.98,-2.18,.62,3.42,6.22]) settings(x,1.03,-2.2);
    for(const x of [-7.3,-6.89]) {
      add(cyl(.071,.064,.156,glaze,{x,y:1,z:1.77},24));
      for(let n=0;n<13;n++) {
        const stick=add(cyl(.004,.003,.25,0xb98d5c,{x:x+.04*Math.sin(n*2.4),y:1.035,z:1.77+.035*Math.cos(n*2.4)},6));
        stick.rotation.z=-.105*Math.sin(n*2.4);
      }
    }
  }
  if(name==='居酒屋' || name==='お寿司屋さん') {
    const sushi=name==='お寿司屋さん';
    const x=sushi ? .5 : -1,z=sushi?-2.12:-1.12,w=sushi?12.95:13.95,h=sushi?1:1.05;
    // Solid sill, kickboard and a rail that stands proud of the slats.
    add(box(w,.054,.065,0x301b11,{x,y:h-.055,z,round:.009}));
    add(box(w,.089,.065,0x301b11,{x,y:0,z,round:.009}));
    add(box(w,.013,.029,brass,{x,y:h-.061,z:z+.028}));
    for(let i=0;i<=8;i++) add(box(.04,h-.13,.062,0x392419,{x:x-w/2+w*i/8,y:.08,z}));
    if(!sushi) for(const side of [-1,1]) {
      const px=-6.4+.54*side;
      add(cyl(.159,.104,.035,glaze,{x:px,y:.72,z:2.6},32));
      ring(px,.755,2.6,.152,.006,iron);
      for(const offset of [-.013,.013]) add(cyl(.004,.003,.23,0x432515,{x:px+offset,y:.735,z:2.6+.25*side},10)).rotation.z=Math.PI/2;
      add(cyl(.044,.036,.096,glaze,{x:px+.26,y:.72,z:2.6},28));
    }
  }
  if(name==='居酒屋') for(const x of [-5.9,-3.1,-.3,2.5,5.3]) settings(x,1.13,-1.28);
  if(name==='海辺の 食堂') {
    for(const x of [-7.4,-2.6,2.2,7]) settings(x+.63,.75,-5.68);
    for(const x of [-4.5,-1.55]) {
      settings(x,.75,.6);
      add(cyl(.056,.046,.13,iron,{x:x+.25,y:.75,z:.6},20));
      for(let i=0;i<12;i++) {
        const stick=add(cyl(.004,.003,.235,0xb58854,{x:x+.25+.031*Math.cos(i*2.4),y:.759,z:.6+.03*Math.sin(i*2.4)},7));
        stick.rotation.z=-.09*Math.cos(i*2.4);
      }
    }
    for(const x of [-5.2,-3.75,-.85]) for(const s of [-1,1]) {
      const z=.6+s*.32;
      add(cyl(.117,.082,.027,glaze,{x,y:.75,z},32));
      ring(x,.777,z,.114,.003,iron);
      add(cyl(.04,.031,.082,glaze,{x:x+.21*s,y:.75,z:z-.11*s},24));
      add(cyl(.036,.036,.003,0x584124,{x:x+.21*s,y:.832,z:z-.11*s},24));
      for(const delta of [-.01,.01]) add(cyl(.004,.003,.225,0x52331c,{x,y:.755,z:z+.18*s+delta},8)).rotation.z=Math.PI/2;
    }
  }
  if(name==='喫茶店') {
    const seat=new THREE.MeshStandardMaterial({color:0x463028,roughness:.47});
    seat.userData.japan=true;
    for(const g of root.children) {
      if(g.position.x===7.6 && g.position.z===3.4 && g instanceof THREE.Group) g.visible=false;
    }
    add(box(3.58,.19,.86,0x331c13,{x:7.6,y:.11,z:3.4,round:.04}));
    for(const side of [-1,1]) {
      add(box(.18,.53,.92,seat,{x:7.6+side*1.7,y:.12,z:3.4,round:.075}));
      for(const z of [3.09,3.73]) add(cyl(.045,.034,.13,brass,{x:7.6+side*1.61,z},12));
    }
    for(const x of [6.53,7.6,8.67]) {
      add(box(1.068,.17,.72,seat,{x,y:.27,z:3.3,round:.065}));
      add(box(1.068,.69,.21,seat,{x,y:.31,z:3.75,round:.091})).rotation.x=.115;
      for(const dx of [-.31,0,.31]) add(cyl(.015,.015,.025,iron,{x:x+dx,y:.71,z:3.65},10)).rotation.x=Math.PI/2;
    }
  }
  if(name==='喫茶店') for(const [x,z] of [[-6.2,-.6],[-2,.4],[2.6,1.4]]) {
    for(const side of [-1,1]) {
      const px=x+side*.25;
      add(cyl(.063,.063,.006,0x381b0b,{x:px,y:.871,z},24));
      add(cyl(.113,.084,.017,glaze,{x:px,y:.781,z},24));
      ring(px,.877,z,.067,.005,glaze);
      const handle=add(new THREE.Mesh(new THREE.TorusGeometry(.036,.007,6,20),glaze));
      handle.position.set(px+side*.072,.836,z);
    }
  }
  for(const list of parts.values()) {
    const first=list[0];
    const batch=new THREE.InstancedMesh(first.geometry,first.material,list.length);
    list.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);});
    batch.castShadow=batch.receiveShadow=true;
    root.add(batch);
  }
}
