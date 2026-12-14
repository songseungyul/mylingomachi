import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Eye centres in eyewear.webp (front pair followed by right profile),
// matched to the existing actor and profile sheets. Frame dimensions
// are in local head units, with the eye line at y=66.
const styles = [
  {id:0, eyes:[111,201,149,565,149,10,11], width:15, height:9.7, round:.68, drop:2, gauge:.80, color:0x291f1c, trim:0xc3b8a6},
  {id:7, eyes:[737,830,150,1194,146,6,11], width:15.5, height:11, round:.84, drop:3, gauge:.47, color:0x857463, trim:0xc8bda2},
  {id:12,eyes:[110,202,463,562,463,18,16], width:15, height:12.4, round:.86, drop:3.5, gauge:1, color:0x39231d, trim:0xc8a271},
  {id:21,eyes:[738,828,463,1194,461,9,12], width:14.2, height:12, round:.98, drop:3.4, gauge:.5, color:0x56483d, trim:0xb9aa91},
  {id:34,eyes:[112,200,777,565,776,10,12], width:15.5, height:9.7, round:.70, drop:2.2, gauge:.69, color:0x382d28, trim:0xaaa49a},
  {id:40,eyes:[740,826,776,1190,778,10,13], width:15.3, height:9.6, round:.72, drop:2, gauge:.88, color:0x2a211e, trim:0xb09368},
  {id:42,eyes:[111,202,1090,565,1090,11,13], width:15.2, height:9.6, round:.68, drop:2.4, gauge:.86, color:0x211c1b, trim:0xb8afa8},
  {id:44,eyes:[738,830,1091,1194,1091,10,13], width:15.7, height:10.1, round:.76, drop:2.7, gauge:.52, color:0x5f5043, trim:0xbcab92},
];
export const frameStyle=(index:number)=>styles.find(s=>s.id===index);

// Use the restored eye band only. Keep the original hair, expression
// and lower face, including the borders of each existing texture sheet.
export function bareEyes(index:number,map:THREE.Texture,material:THREE.Material) {
  // The last pair limits sampling to the brow and nose bridge in profile.
  const [left,right,y,sx,sy,brow,bridge]=frameStyle(index)!.eyes;
  const key=material.customProgramCacheKey(),compile=material.onBeforeCompile;
  material.customProgramCacheKey=()=>key+'-bare-eyes';
  material.addEventListener('dispose',()=>map.dispose());
  material.onBeforeCompile=(shader,renderer)=>{
    compile.call(material,shader,renderer);
    shader.defines={...shader.defines,FRAME_MESH:1};
    shader.uniforms.bareSheet={value:map};
    shader.uniforms.bareFront={value:new THREE.Vector3((left+right)*.5,y,right-left)};
    shader.uniforms.bareSide={value:new THREE.Vector4(sx,sy,brow,bridge)};
    const vary='varying vec2 vTemple;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vTemple=vec2(66.-position.y,position.z);
    `);
    shader.fragmentShader=vary+`
      uniform sampler2D bareSheet;
      uniform vec3 bareFront;
      uniform vec4 bareSide;
      vec3 eyeColor(vec2 pixel){
        vec2 uv=pixel/vec2(textureSize(bareSheet,0));
        return texture2D(bareSheet,vec2(uv.x,1.-uv.y),-.4).rgb;
      }
      float eyeBand(){
        return smoothstep(-21.,-12.,vTemple.x)*(1.-smoothstep(19.,28.,vTemple.x));
      }
      vec3 cleanFront(vec2 delta,float span){
        return eyeColor(bareFront.xy+delta*vec2(bareFront.z/span,1254./1152.));
      }
      vec3 cleanSide(vec2 px,vec3 original){
        vec2 d=px*(1254./1152.);
        float edge=mix(bareSide.z,bareSide.w,smoothstep(-14.,0.,d.y))+.65*max(d.y,0.);
        float excess=max(0.,d.x-edge+6.);
        d.x+=4.*(1.-exp(-.25*excess))-excess;
        vec2 q=bareSide.xy+d;
        float w=eyeBand()*smoothstep(-19.,1.,vTemple.y);
        return mix(original,eyeColor(q),w);
      }
    `+shader.fragmentShader;
  };
}

export function addSpectacles(head:THREE.Group,index:number,span:number) {
  const {width,height,round,drop,gauge,color,trim}=frameStyle(index)!;
  const p=(head.children[0] as THREE.Mesh).geometry.attributes.position;
  let ear=0,root=0;
  for(let i=0;i<p.count;i++) {
    if(Math.abs(p.getY(i)-68)>3)continue;
    if(Math.abs(p.getZ(i))<10)ear=Math.max(ear,Math.abs(p.getX(i)));
    if(Math.abs(p.getX(i))<2)root=Math.max(root,p.getZ(i));
  }
  const pieces:THREE.BufferGeometry[]=[];
  const V=THREE.Vector3;
  function tube(path:THREE.Vector3[],radius:number,tint:number,loop=false) {
    const spline=new THREE.CatmullRomCurve3(path,loop);
    const geo=new THREE.TubeGeometry(spline,loop ? 64 : path.length*3,radius,8,loop);
    const {position,normal}=geo.attributes;
    const rgb=new THREE.Color(tint),cols=[];
    for(let i=0;i<position.count;i++){
      // Acetate rims taper below the eye. Wire frames keep an even gauge.
      const rise=THREE.MathUtils.smoothstep(position.getY(i),61,71);
      if(loop && gauge>.6){
        const delta=radius*(rise*.68-.35);
        position.setXYZ(i,position.getX(i)+normal.getX(i)*delta,
          position.getY(i)+normal.getY(i)*delta,position.getZ(i)+normal.getZ(i)*delta);
      }
      const k=.8+.2*rise;
      cols.push(rgb.r*k,rgb.g*k,rgb.b*k);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
    pieces.push(geo);
  }
  const center=Math.max(span*.5,width+4.6),depth=root*.35+40.7;
  const power=(x:number)=>Math.sign(x)*Math.pow(Math.abs(x),round);
  const lens=(side:number,a:number)=>{
    const u=power(Math.cos(a)),v=power(Math.sin(a));
    const x=center+width*u*(1+.082*v);
    return new V(side*x,66-drop+v*height+.6*u,depth-.24*(x-5)+1.12*v);
  };
  const lensPoints:number[]=[],tris:number[]=[];
  for(const s of [-1,1]){
    tube(Array.from({length:48},(_,i)=>lens(s,2*Math.PI*i/48)),Math.max(.55,gauge),color,true);
    const hub=lensPoints.length/3;
    const middle=new V(s*center,66-drop,depth-.24*(center-5)+.65);
    lensPoints.push(...middle.toArray());
    for(let i=0;i<48;i++){
      lensPoints.push(...lens(s,i*Math.PI/24).toArray());
      const a=hub+1+i,b=hub+1+(i+1)%48;
      tris.push(hub,s>0?a:b,s>0?b:a);
    }
    const hinge=lens(s,.5);
    const end=new V(s*(center+width+4),hinge.y,hinge.z-1);
    tube([hinge,end],gauge*1.45,color);
    tube([end,new V(s*(ear-3),end.y+.1,43),new V(s*(ear+.2),68.5,22),
      new V(s*(ear+.25),68,6),new V(s*(ear-1),66,-3),new V(s*(ear-4),57,-10)],
      gauge*1.27,color);
    tube([end.clone().add(new V(-s*.8,0,.15)),end.clone().add(new V(s*.9,0,-1.1))],gauge*1.5,trim);
    const pad=lens(s,Math.PI+.25);
    tube([pad,new V(s*5.4,62,depth-2),new V(s*5.8,60,depth-3.2)],.54,trim);
  }
  const joint=lens(1,Math.PI-.32);
  tube([new V(-joint.x,joint.y,joint.z),new V(0,joint.y+1.4,root+2.1),joint],gauge*1.13,color);
  const material=new THREE.MeshPhongMaterial({
    vertexColors:true,specular:gauge>.6 ? 0x49433c : 0x706852,shininess:24,
  });
  material.userData.japan=true;
  const frame=new THREE.Mesh(mergeGeometries(pieces),material);
  frame.name='spectacles';
  head.add(frame);
  const glass=new THREE.BufferGeometry();
  glass.setAttribute('position',new THREE.Float32BufferAttribute(lensPoints,3));
  glass.setIndex(tris);
  glass.computeVertexNormals();
  const clear=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying float incidence, elevation;
      void main(){
        vec4 point=modelViewMatrix*vec4(position,1.);
        vec3 ray=isOrthographic?vec3(0.,0.,1.):-normalize(point.xyz);
        incidence=abs(dot(normalize(normalMatrix*normal),ray));
        elevation=(position.y-65.)*.09;
        gl_Position=projectionMatrix*point;
      }`,
    fragmentShader:`
      varying float incidence, elevation;
      void main(){
        float reflection=.014+.095*pow(1.-min(incidence,1.),3.);
        float upper=smoothstep(-.3,.9,elevation);
        gl_FragColor=vec4(mix(vec3(.13,.18,.20),vec3(.7,.84,.93),upper),reflection+.037*upper);
        #include <colorspace_fragment>
      }`,
  });
  clear.userData.japan=true;
  const lenses=new THREE.Mesh(glass,clear);
  lenses.name='lenses';
  head.add(lenses);
}
