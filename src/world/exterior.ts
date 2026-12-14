import * as THREE from 'three';

// Each quadrant is an orthographic scan. Sample in metres along each face
// so that a corner, a narrow return and a whole block share one scale.
export function exteriorFinish(name:string) {
  let atlas:THREE.Texture | undefined;
  return (mesh:THREE.Mesh, base:THREE.MeshStandardMaterial, w:number,h:number,d:number)=>{
    const apartment=name==='さくら荘' && w===14;
    const street=/天神|商店街/.test(name);
    const wood=/民泊|湯布院/.test(name) || street && base.color.b<.25;
    const concrete=/駅|タワー|美術館|レンタカー/.test(name);
    const tile=wood ? 3 : apartment || /大学/.test(name) ? 0 : concrete ? 1 : 2;
    if (!atlas) {
      atlas=new THREE.TextureLoader().load('./japan/masonry.webp');
      atlas.colorSpace=THREE.SRGBColorSpace;
      atlas.anisotropy=8;
    }
    const material=base.clone();
    material.userData.japan=true;
    material.map=atlas;
    material.color.lerp(new THREE.Color(0xffffff),.62);
    material.roughness=[.49,.85,.94,.62][tile];
    const size=[2.48,2.62,3.9,2.16][tile];
    const {position,normal,uv}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++) {
      const side=Math.abs(normal.getX(i))>.7;
      const top=Math.abs(normal.getY(i))>.7;
      const x=side ? position.getZ(i)+d/2 : position.getX(i)+w/2;
      const y=position.getY(i)+h/2;
      uv.setXY(i,x/size,(top ? position.getZ(i) : y)/size);
    }
    material.customProgramCacheKey=()=>`exterior-${tile}-${apartment}`;
    material.onBeforeCompile=shader=>{
      shader.uniforms.wallHeight={value:h};
      shader.fragmentShader='uniform float wallHeight;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 origin=vec2(${tile%2}.0,${tile<2?1:0}.0);
        vec2 coords=.5*(origin+.012+.976*abs(fract(vMapUv*.5)*2.-1.));
        vec3 finish=textureGrad(map,coords,clamp(.488*dFdx(vMapUv),-.02,.02),
          clamp(.488*dFdy(vMapUv),-.02,.02)).rgb;
        float relief=dot(finish,vec3(.2126,.7152,.0722));
        float elevation=vMapUv.y*${size};
        float band=${apartment?'mod(elevation,2.8)':'elevation'};
        float clearance=${apartment?'2.72-band':'wallHeight-band'};
        finish*=(.61+.39*smoothstep(0.,.43,band))*(.58+.42*smoothstep(0.,.69,clearance));
        diffuseColor.rgb*=finish*${[1.13,1.48,1.21,1.39][tile]};
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        // Vary the lighting across mortar grooves without moving the silhouette.
        vec3 dpX=dFdx(-vViewPosition), dpY=dFdy(-vViewPosition);
        vec3 a=cross(dpY,normal), b=cross(normal,dpX);
        float det=dot(dpX,a);
        vec3 slope=(dFdx(relief)*a+dFdy(relief)*b)*sign(det)/max(abs(det),1e-9);
        normal=normalize(normal-clamp(.006*slope,vec3(-.28),vec3(.28)));
      `);
    };
    mesh.material=material;
  };
}
