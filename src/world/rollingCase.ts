import * as THREE from 'three';
import { box, cyl, group, mat } from './kit';

// The case rolls on the front pair of wheels. The telescoping rails bridge
// the difference between the walker's changing wrist height and the ground.
export function rollingCase(color:number, parent:THREE.Group, scale:number) {
  const shell=mat(color,{metal:.26,rough:.38});
  const rubber=mat(0x211f20,{rough:.7});
  const steel=mat(0xc2c1b9,{metal:.82,rough:.28});
  const body=group({},
    box(.385,.5,.228,shell,{y:.061,round:.05}),
    box(.389,.498,.016,rubber,{y:.062,round:.006}),
    box(.14,.021,.042,rubber,{y:.56,round:.01}));
  body.scale.setScalar(scale);
  parent.add(body);
  for (const x of [-.12,-.06,0,.06,.12]) {
    body.add(box(.019,.406,.014,shell,{x,y:.106,z:-.114,round:.007}));
  }
  for (const x of [-.146,.146]) for (const z of [-.079,.079]) {
    const wheel=cyl(.033,.033,.035,rubber,{x,y:.0155,z},16);
    wheel.rotation.z=Math.PI/2;
    body.add(wheel,box(.039,.04,.042,rubber,{x,y:.042,z,round:.008}));
  }
  const rails=group({y:.54,z:.074});
  for (const x of [-.066,.066]) rails.add(box(.014,1,.018,steel,{x}));
  const bar=box(.163,.022,.021,rubber,{round:.009});
  body.add(rails,bar);
  return (hand:THREE.Vector3,stride:number)=>{
    const angle=.04+.33*stride;
    const sin=Math.sin(angle),cos=Math.cos(angle);
    const height=.033*(1-cos)+.079*sin;
    const reach=(hand.y/scale-height+.074*sin)/cos;
    rails.scale.y=reach-.54;
    bar.position.set(0,reach,.074);
    body.rotation.x=angle;
    body.position.set(hand.x,height*scale,hand.z-scale*(reach*sin+.074*cos));
  };
}
