import * as THREE from 'three';

// Render the walking scene in linear light. The camera response is applied
// once to all surfaces, including the unlit photographic wall panels.
// HUD and text are DOM layers and never run through this pass.
export class WalkCamera {
  private readonly target: THREE.WebGLRenderTarget;
  private readonly screen = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  private readonly size = new THREE.Vector2();
  private readonly uniforms;
  private readonly pixelBudget:number;

  constructor(renderer:THREE.WebGLRenderer, mobile:boolean) {
    // Bound the multisample and floating-point buffers on high-DPI displays.
    this.pixelBudget=mobile ? 1_150_000 : 2_400_000;
    const hdr=renderer.extensions.has('EXT_color_buffer_float');
    this.target=new THREE.WebGLRenderTarget(1,1,{
      type:hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
      colorSpace:hdr ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace,
      depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType),
      samples:mobile || !hdr ? 0 : Math.min(2,renderer.capabilities.maxSamples),
    });
    this.uniforms={
      image:{value:this.target.texture}, distances:{value:this.target.depthTexture},
      pixel:{value:new THREE.Vector2()}, projection:{value:new THREE.Vector2()},
      exposure:{value:1}, inside:{value:0},
    };
    const material=new THREE.ShaderMaterial({
      depthTest:false,depthWrite:false,toneMapped:false,
      uniforms:this.uniforms,
      vertexShader:`
        varying vec2 screenUV;
        void main(){
          screenUV=uv;
          gl_Position=vec4(position.xy,0.,1.);
        }
      `,
      fragmentShader:`
        uniform sampler2D image, distances;
        uniform vec2 pixel, projection;
        uniform float exposure, inside;
        varying vec2 screenUV;

        float depthAt(vec2 p) {
          return projection.x / (projection.y - texture2D(distances,p).r);
        }
        // A continuous sloping plane has opposite depth differences. Paired
        // probes cancel that slope. Reject distant surfaces across a silhouette.
        float recess(vec2 axis,float depth,float radius) {
          vec2 offset=axis*radius*pixel;
          vec2 dz=depth-vec2(depthAt(screenUV+offset),depthAt(screenUV-offset));
          float limit=.12+.012*depth;
          vec2 within=1.-smoothstep(vec2(limit),vec2(2.*limit),abs(dz));
          vec2 slope=clamp(dz/(.014+depth*radius*pixel.y),-1.,1.);
          return max(0.,dot(slope,within)-.12);
        }

        void main(){
          float z=depthAt(screenUV);
          float reach=clamp(.067/(pixel.y*z),2.,22.);
          float shadow=recess(vec2(.94,.34),z,reach*.34)
                      +recess(vec2(-.34,.94),z,reach*.34)
                      +recess(vec2(.47,.88),z,reach*.86)
                      +recess(vec2(-.88,.47),z,reach*.86);
          float occlusion=1.-min(.51,shadow*.122)*(1.-smoothstep(7.,18.,z));

          // A short optical falloff in the distance keeps local details sharp.
          float distant=smoothstep(3.,13.,z);
          vec2 k=pixel*(.4+.4*distant);
          vec3 color=texture2D(image,screenUV).rgb;
          vec3 surround=texture2D(image,screenUV+k).rgb+texture2D(image,screenUV-k).rgb+
                        texture2D(image,screenUV+vec2(k.x,-k.y)).rgb+
                        texture2D(image,screenUV+vec2(-k.x,k.y)).rgb;
          color=mix(color,surround*.25,.25+.26*distant);
          color*=exposure*occlusion;
          // Smooth highlight roll-off keeps skin and lamps from clipping.
          float peak=max(max(color.r,color.g),color.b);
          float shoulder=max(peak-.59,0.);
          color*=1.-shoulder*shoulder/((shoulder+.41)*max(.001,peak));
          float luma=dot(color,vec3(.2126,.7152,.0722));
          color=mix(vec3(luma),color,.93);
          color*=.78+.22*smoothstep(.0,.135,luma);
          color+=vec3(.001,.0013,.0016);
          color*=mix(vec3(1.),vec3(.97,1.,1.045),inside);
          vec2 r=screenUV-.5;
          color*=1.-.38*dot(r,r);
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
          // A stable, sub-quantisation dither avoids bands in broad shadows.
          float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          gl_FragColor.rgb+=(dither-.5)/255.;
        }
      `,
    });
    this.screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),material));
  }

  render(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera,inside:boolean) {
    const {x,y}=renderer.getDrawingBufferSize(this.size);
    const scale=Math.min(1,Math.sqrt(this.pixelBudget/(x*y)));
    const w=Math.max(1,Math.round(x*scale)), h=Math.max(1,Math.round(y*scale));
    this.target.setSize(w,h);
    this.uniforms.pixel.value.set(1/w,1/h);
    const ratio=camera.far/(camera.far-camera.near);
    this.uniforms.projection.value.set(camera.near*ratio,ratio);
    this.uniforms.exposure.value=renderer.toneMappingExposure;
    this.uniforms.inside.value=Number(inside);
    renderer.setRenderTarget(this.target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(this.screen,this.camera);
  }

  dispose() {
    this.target.dispose();
    this.screen.traverse(obj=>{
      if(obj instanceof THREE.Mesh) {
        obj.material.dispose();
        obj.geometry.dispose();
      }
    });
  }
}
