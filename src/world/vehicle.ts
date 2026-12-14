import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Cross sections along the wheelbase. The original local origin and dimensions
// remain authoritative for parking stalls, collisions and the rental handover.
export function detailVehicle(group: THREE.Object3D) {
  const body=group.children[0] as THREE.Mesh<THREE.BoxGeometry,THREE.MeshStandardMaterial>;
  const {width,depth}=body.geometry.parameters;
  if(width>2) return; // shuttle
  const suv=width>1.8, short=depth<3.3;
  const w=width/2, l=depth/2, top=suv?1.76:short?1.55:1.48;
  for(const child of group.children) child.visible=false;
  const surface=(color:THREE.ColorRepresentation,metalness:number,roughness:number)=>{
    const m=new THREE.MeshStandardMaterial({color,metalness,roughness,side:THREE.DoubleSide});
    m.userData.japan=true;
    return m;
  };
  const paint=surface(body.material.color,.45,.245);
  const glass=surface(0x192936,.65,.14);
  const rubber=surface(0x191b1d,.04,.85);
  const alloy=surface(0xbbc0c3,.78,.21);
  const lamp=surface(0xe9f3fa,.38,.14);
  const tail=surface(0x991419,.28,.19);
  const plate=surface(0xf4f1df,.1,.52);
  function part(geo:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0) {
    const mesh=new THREE.Mesh(geo,mat);
    mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
  function trim(x:number,y:number,z:number,a:number,b:number,c:number,mat:THREE.Material,r=.012) {
    return part(new RoundedBoxGeometry(a,b,c,1,r),mat,x,y,z);
  }
  // Rounded rectangular rings, wider across the doors and pinched at the nose.
  function shell(rows:number[][],mat:THREE.Material) {
    const pos:number[]=[], idx:number[]=[];
    const count=40;
    for(const [y,hw,back,front,r] of rows) {
      for(let j=0;j<count;j++) {
        const a=Math.floor(j/10);
        const t=(a+(j%10)/9)*Math.PI/2;
        const k=pos.length/3, next=j===count-1?k-count+1:k+1;
        pos.push((a===0||a===3?1:-1)*(hw-r)+Math.cos(t)*r,y,
          (a<2?front-r:back+r)+Math.sin(t)*r);
        if(k>=count) idx.push(k-count,k,next,next,next-count,k-count);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    part(geo,mat);
    const last=rows[rows.length-1];
    trim(0,last[0],(last[2]+last[3])/2,2*last[1]-.04,.025,last[3]-last[2]-.06,mat);
  }
  const belt=top*.61, back=-l+.17, front=l*.55;
  const rb=back+(suv||short?.24:.48),rf=front-(short?.42:.64);
  shell([[.22,w-.1,-l+.08,l-.13,.21],[.32,w-.025,-l,l-.015,.22],
    [.52,w,-l+.01,l,.23],[belt-.1,w,-l+.035,l-.05,.25],
    [belt-.015,w-.035,-l+.07,l-.22,.27],[belt+.005,w-.07,-l+.11,l-.34,.26]],paint);
  shell([[belt,w-.062,back,front,.16],[belt+.12,w-.09,back+.06,front-.1,.18],
    [top-.105,w-.18,rb,rf,.195],[top-.075,w-.21,rb+.045,rf-.04,.21]],glass);
  shell([[top-.098,w-.167,rb-.05,rf+.035,.185],[top-.035,w-.225,rb+.04,rf-.04,.2],
    [top,w-.32,rb+.13,rf-.14,.21]],paint);
  trim(0,.31,0,width-.12,.18,depth-.05,rubber,.07);
  trim(0,.49,l+.006,width*.54,.26,.035,rubber);
  for(let i=0;i<4;i++)trim(0,.39+.062*i,l+.029,width*.51,.012,.013,alloy);
  trim(0,belt-.19,-l-.002,width*.77,.034,.03,alloy);
  for(const sign of [-1,1]) {
    trim(0,.51,sign*(l+.048),.34,.173,.024,plate);
    trim(sign*w*.73,belt-.18,l-.031,.355,.118,.071,lamp,.032).rotation.y=sign*.16;
    trim(sign*w*.74,belt-.172,-l+.028,.36,.152,.094,tail,.035).rotation.y=-sign*.17;
    trim(sign*w*.74,belt-.16,-l-.021,.29,.028,.014,lamp);
    trim(sign*(w+.035),belt+.1,front-.27,.23,.118,.14,paint,.055);
    trim(sign*(w-.128),(top+belt-.09)/2,-.26,.045,top-belt-.063,.095,rubber).rotation.z=sign*.19;
    const tire=suv?.367:.307;
    for(const end of [-1,1]) {
      const z=end*(l-(suv?.85:.68));
      trim(sign*w,belt-.13,end*.51-.55,.036,.046,.21,alloy);
      const wheel=part(new THREE.CylinderGeometry(tire,tire,.205,32),rubber,sign*(w-.064),tire,z);
      wheel.rotation.z=Math.PI/2;
      part(new THREE.TorusGeometry(tire*.674,.019,8,32),alloy,sign*(w+.041),tire,z).rotation.y=Math.PI/2;
      part(new THREE.CylinderGeometry(.062,.062,.028,16),alloy,sign*(w+.054),tire,z).rotation.z=Math.PI/2;
      for(let j=0;j<5;j++) {
        const a=j*Math.PI/5;
        trim(sign*(w+.046),tire,z,.02,.037,tire*1.31,alloy).rotation.x=a;
      }
    }
  }
}
