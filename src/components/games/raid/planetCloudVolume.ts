import { Geometry, GlProgram, Mesh, RenderTexture, Shader, UniformGroup, type Renderer, type Texture } from 'pixi.js'
import type { ChaseView } from './chaseView'
import { groundHeight } from './planetFlightCamera'
import type { ShipLightingFrame } from './shipLighting'

// Each quad bounds an ellipsoid in camera space. Integrate the chord of
// the view ray through the vapour instead of marching the entire sky.
const vertex = `#version 300 es
precision highp float;
in vec2 aPosition;
in vec4 aCenter,aExtent;
uniform mat3 uProjectionMatrix,uWorldTransformMatrix,uTransformMatrix;
uniform vec3 uLens;
out vec3 ray;
flat out vec3 origin,invRadius;
flat out vec2 cloud;
void main(){
  vec3 c=aCenter.xyz, r=aExtent.xyz;
  float d=max(.001,c.z*c.z-r.z*r.z);
  // Tangent slopes bound the complete silhouette, including at the edges
  // of a wide lens. The ray points forwards along positive Z.
  vec2 reach=sqrt(r.xy*r.xy*d+c.xy*c.xy*r.z*r.z);
  vec2 slope=(c.xy*c.z+aPosition*reach)/d;
  vec2 pixel=uLens.xy+slope*uLens.z;
  gl_Position=vec4((uProjectionMatrix*uWorldTransformMatrix*uTransformMatrix*vec3(pixel,1.)).xy,0.,1.);
  invRadius=1./max(r,vec3(.001));
  origin=c*invRadius;
  ray=vec3(slope,1.)*invRadius;
  cloud=vec2(aCenter.w,aExtent.w);
}`
const fragment = `#version 300 es
precision highp float;
in vec3 ray;
flat in vec3 origin,invRadius;
flat in vec2 cloud;
uniform sampler2D uWeather;
uniform vec4 uWorldColorAlpha, uColor;
uniform vec3 uLight,uShade,uBright;
uniform vec2 uWind;
out vec4 finalColor;
void main(){
  vec3 v=normalize(ray);
  vec3 nearest=dot(origin,v)*v-origin;
  float chord=max(0.,1.-dot(nearest,nearest));
  vec3 front=nearest-v*sqrt(chord)*.78;
  vec2 uv=front.xy*vec2(.35,.25)+front.z*vec2(.12,-.08)+cloud.x;
  vec3 a=texture(uWeather,uv+uWind).rgb-.5;
  vec3 b=texture(uWeather,uv*2.91-uWind*1.4+a.gb*.045).rgb-.5;
  float noise=a.r+.37*b.r;
  float thickness=max(0.,chord-.26+noise*.93);
  float alpha=smoothstep(.0,.54,thickness)*smoothstep(0.,.22,chord)*cloud.y;
  vec3 normal=normalize((front+vec3(a.gb+.4*b.gb,0.)*.83)*invRadius);
  float light=clamp(.38+.48*dot(normal,uLight)-.27*front.y+.33*noise,0.,1.);
  float rim=(1.-smoothstep(.06,.66,thickness))*light*light;
  vec3 tint=mix(uShade,uBright,light)+uBright*rim*.38;
  alpha*=uColor.a*uWorldColorAlpha.a;
  finalColor=vec4(tint*alpha,alpha);
}`

const banks=8, cells=10, period=32
// Shape and texture offsets never change during flight.
const shapes=Array.from({length:banks*cells},(_,index)=>{
  const j=index%cells, seed=31*Math.floor(index/cells)+13*j
  const x=j ? ((j*5)%9-4)*.093 : 0
  const bulge=1-Math.abs(x)*1.1
  return {
    x, y:j ? .04+.12*Math.sin(seed*3)-.18*bulge : .14,
    z:j ? .6-.13*j : .48,
    rx:j ? (.157+.035*Math.sin(seed))*bulge : .51,
    ry:j ? (.41+.13*Math.cos(seed*7))*bulge : .25,
    opacity:j ? .8 : .42, noise:seed*.137,
  }
})

export const cloudLens=(w:number,h:number)=>Math.max(w,h)*1.58
const wrap=(n:number)=>n-period*Math.floor(n/period)
const smooth=(x:number)=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)}

// The forward camera and the ground share a flight origin. A bank
// approaches overhead, exits above the lens, then recycles in distant haze.
export class CloudBank {
  x=0; y=0; z=1; width=0; height=0; opacity=0
  constructor(readonly id:number) {}
  approach(view:ChaseView,t:number,climb=0) {
    const i=this.id
    this.z=wrap(6+(i%4)*8+(i>=4 ? 4 : 0)-view.distance*1.42)
    const wind=t*(.057+.014*(i%3))
    const lane=wrap(i*11.3+12.8-wind)-period*.5
    this.x=lane-view.cameraX*.49
    this.y=groundHeight(view,climb)-(2.12+.35*(i%3))
    this.width=9+(i*7%6)
    this.height=1.5+.29*(i%4)
    const edge=1-smooth((Math.abs(lane)-12)/4)
    this.opacity=.73*edge*smooth((this.z-1.9)/3.4)*smooth((period-this.z)/6)
  }
}

/** Fixed pool of billows, submitted in a single draw for all banks.
 * The static turbulence map is filtered and uploaded during stage loading. */
export class PlanetCloudVolume {
  readonly layers=Array.from({length:banks},(_,i)=>new CloudBank(i))
  private readonly order=this.layers.slice()
  private readonly centers=new Float32Array(banks*cells*16)
  private readonly radii=new Float32Array(banks*cells*16)
  private readonly params=new UniformGroup({
    uLens:{value:new Float32Array([0,0,1]),type:'vec3<f32>'},
    uLight:{value:new Float32Array([-.5,-.6,-.6]),type:'vec3<f32>'},
    uBright:{value:new Float32Array(3),type:'vec3<f32>'},
    uShade:{value:new Float32Array(3),type:'vec3<f32>'},
    uWind:{value:new Float32Array(2),type:'vec2<f32>'},
  })
  readonly mesh:Mesh<Geometry,Shader>
  constructor(private readonly weather:Texture) {
    const xy=new Float32Array(banks*cells*8), indices=new Uint16Array(banks*cells*6)
    for(let i=0;i<banks*cells;i++){
      const j=i*4
      xy.set([-1,-1,1,-1,1,1,-1,1],i*8)
      indices.set([j,j+1,j+2,j,j+2,j+3],i*6)
    }
    const geometry=new Geometry({attributes:{
      aPosition:{buffer:xy,format:'float32x2'},
      aCenter:{buffer:this.centers,format:'float32x4'},
      aExtent:{buffer:this.radii,format:'float32x4'},
    },indexBuffer:indices})
    geometry.autoGarbageCollect=false
    const shader=new Shader({glProgram:GlProgram.from({vertex,fragment}),resources:{clouds:this.params,uWeather:weather.source}})
    this.mesh=new Mesh({geometry,shader,texture:weather})
    this.mesh.eventMode='none'
    this.mesh.cullable=false
  }
  async prepare(renderer:Renderer) {
    const target=RenderTexture.create({width:8,height:8})
    try {
      await renderer.prepare.upload([this.weather])
      renderer.render({container:this.mesh,target,clear:true})
    } finally {target.destroy(true)}
  }
  update(w:number,h:number,t:number,wet:boolean,lighting?:ShipLightingFrame,view?:ChaseView) {
    const u=this.params.uniforms, sun=lighting?.sun
    const f=u.uLens[2]=view ? view.focal(h) : cloudLens(w,h)
    u.uLens[0]=view ? view.eyeX(w) : w*.5
    u.uLens[1]=view ? view.eyeY(h) : h*.5
    u.uWind[0]=t*.005
    u.uWind[1]=t*.002
    if(sun) {
      u.uLight[0]=view ? sun[0] : -sun[1]
      u.uLight[1]=view ? Math.min(-.28,sun[1]) : sun[0]
      u.uLight[2]=-sun[2]
    }
    u.uShade[0]=wet ? .17 : .2
    u.uShade[1]=wet ? .23 : .145
    u.uShade[2]=wet ? .37 : .21
    u.uBright[0]=wet ? .96 : 1
    u.uBright[1]=wet ? .94 : .68
    u.uBright[2]=wet ? .97 : .45
    // Insertion sort exploits the stable order between horizon wraps.
    for(let i=1;i<banks;i++) {
      const item=this.order[i]
      let j=i
      while(j && this.order[j-1].z<item.z) {this.order[j]=this.order[j-1];j--}
      this.order[j]=item
    }
    let offset=0
    for(const bank of this.order) {
      if(bank.opacity<=.001)continue
      const {id,x,y,z,width,height}=bank
      for(let j=0;j<cells;j++) {
        const shape=shapes[id*cells+j]
        const rx=width*shape.rx, ry=height*shape.ry, rz=Math.min(.31*z,rx*.68)
        const cx=x+width*shape.x, cy=y+height*shape.y, cz=z+rz*shape.z
        if((Math.abs(cx)-rx)*f>(cz+rz)*w*.56 || (cy+ry)*f < -u.uLens[1]*(cz+rz))continue
        const alpha=bank.opacity*shape.opacity
        for(let k=0;k<4;k++) {
          this.centers[offset]=cx;this.centers[offset+1]=cy;this.centers[offset+2]=cz;this.centers[offset+3]=shape.noise
          this.radii[offset]=rx;this.radii[offset+1]=ry;this.radii[offset+2]=rz;this.radii[offset+3]=alpha
          offset+=4
        }
      }
    }
    this.mesh.visible=offset>0
    if(!offset)return
    this.centers.fill(0,offset)
    this.radii.fill(0,offset)
    this.mesh.geometry.getBuffer('aCenter').update()
    this.mesh.geometry.getBuffer('aExtent').update()
  }
  destroy(){
    this.mesh.shader!.destroy()
    this.mesh.geometry.destroy(true)
    this.mesh.destroy()
    this.weather.destroy(true)
  }
}
