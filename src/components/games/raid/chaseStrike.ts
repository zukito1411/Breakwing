import {
  AdditiveBlending, BoxGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group,
  LatheGeometry, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, PlaneGeometry, RingGeometry, ShaderMaterial, SphereGeometry,
  Vector2, Vector3, BufferGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sampleBlackHoleCapture, type GravityField } from './blackHoleDistortion'
import { NUKE_FLASH_SECONDS } from './constants'
import { sampleChaseStrike } from './chaseStrikePath'
import { raidCameraFocal } from './raidView'
import type { ChaseView } from './chaseView'
import type { NukeStrike, NukeImpact } from './types'

export type StrikeFrame = { landscape?:boolean; reduced?:boolean; strike?:NukeStrike|null; impact?:NukeImpact; flash?:number; field?:GravityField|null }

// One lit mesh for the special. Pearlescent panels, dark collars, swept
// vanes and the orange nose share a vertex-colour material.
function buildRocket() {
  const parts:BufferGeometry[]=[]
  const color=new Color()
  function paint(geometry:BufferGeometry, tint:number) {
    color.setHex(tint)
    const count=geometry.getAttribute('position').count
    const data=new Float32Array(count*3)
    for(let i=0;i<count;i++)color.toArray(data,i*3)
    geometry.setAttribute('color',new Float32BufferAttribute(data,3))
    parts.push(geometry)
  }
  function shell(tint:number,...profile:number[][]) {
    paint(new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),16),tint)
  }
  shell(0x404c5b,[0,-.49],[.093,-.49],[.074,-.39],[.111,-.36],[.111,-.29])
  shell(0xed6540,[.111,-.29],[.113,-.225])
  shell(0xe3edf0,[.113,-.225],[.11,.15])
  shell(0x283747,[.11,.15],[.11,.21])
  shell(0xff8537,[.11,.21],[.10,.30],[.066,.41],[0,.51])
  for(let i=0;i<4;i++) {
    const angle=Math.PI*(.25+.5*i)
    paint(new BoxGeometry(.13,.22,.022).rotateZ(.55).translate(.148,-.31,0).rotateY(angle),0xee6928)
    paint(new BoxGeometry(.032,.38,.024).translate(.108,-.014,0).rotateY(angle),0x607892)
  }
  const mesh=new Mesh(mergeGeometries(parts)!,new MeshStandardMaterial({
    vertexColors:true,roughness:.36,metalness:.52,emissive:0x291408,
  }))
  for(const part of parts)part.dispose()
  return mesh
}

const glow={transparent:true,depthWrite:false,blending:AdditiveBlending,toneMapped:false}
const surfaceVertex=`
  varying vec2 coord;
  void main(){
    coord=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
const sections=20
function buildWake() {
  const geometry=new PlaneGeometry(1,1,1,sections)
  const positions=geometry.attributes.position
  if(positions instanceof Float32BufferAttribute)positions.setUsage(DynamicDrawUsage)
  const mesh=new Mesh(geometry,new ShaderMaterial({
    ...glow,side:DoubleSide, vertexShader:surfaceVertex,
    fragmentShader:`
      varying vec2 coord;
      void main(){
        float x=abs(coord.x*2.-1.), t=coord.y;
        float core=exp(-28.*x*x)*t*t;
        float veil=exp(-4.6*x*x)*smoothstep(.0,.32,t);
        vec3 hue=mix(vec3(.81,.29,.055),vec3(.65,.78,.90),1.-smoothstep(.38,.9,t));
        gl_FragColor=vec4(mix(hue,vec3(1.,.96,.77),core),(.18+.36*t)*veil+.54*core);
      }`,
  }))
  mesh.frustumCulled=false
  mesh.material.forceSinglePass=true
  return mesh
}

function buildCore() {
  return new Mesh(new SphereGeometry(1,56,32),new ShaderMaterial({
    ...glow, uniforms:{age:{value:0}},
    vertexShader:`
      uniform float age;
      varying float heat, facing;
      varying vec3 seed;
      void main(){
        seed=position;
        vec3 q=position*7.;
        float cells=sin(q.x+age*4.)*sin(q.y+age*6.)*cos(q.z-age*3.);
        float small=sin(2.7*q.x+q.z)*sin(2.9*q.y+age*8.);
        heat=.5+.34*cells+.16*small;
        vec4 p=modelViewMatrix*vec4(position*(.86+.23*heat),1.);
        facing=max(0.,dot(normalMatrix*normal,normalize(-p.xyz))/length(normalMatrix*normal));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float age;
      varying float heat, facing;
      varying vec3 seed;
      void main(){
        vec3 q=seed*19.+heat*5.+age*4.;
        float whorl=sin(q.x+sin(q.y))*cos(q.y+q.z)*sin(q.z-.5*q.x);
        float ignition=.42*(1.-smoothstep(.0,.16,age));
        float fuel=clamp(.34+heat*1.03+.24*whorl-age*.97+ignition,0.,1.);
        vec3 fire=mix(vec3(1.,.15,.021),vec3(1.,.76,.29),smoothstep(.02,.72,fuel));
        fire=mix(fire,vec3(1.,.993,.93),smoothstep(.73,1.,fuel));
        float alpha=smoothstep(.0,.22,facing)*(1.-smoothstep(.19,.90,age))*(.12+.81*fuel);
        gl_FragColor=vec4(fire,alpha);
      }`,
  }))
}

function buildHalo() {
  return new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
    ...glow, uniforms:{energy:{value:0}},vertexShader:surfaceVertex,
    fragmentShader:`
      varying vec2 coord;
      uniform float energy;
      void main(){
        vec2 q=coord*2.-1.;
        float r=dot(q,q);
        float core=exp(-32.*r);
        float a=(.5*exp(-5.6*r)+core)*(1.-smoothstep(.55,1.,r));
        gl_FragColor=vec4(mix(vec3(1.,.43,.11),vec3(1.,1.,.89),core),min(1.,energy*a));
      }`,
  }))
}

function buildWave() {
  return new Mesh(new RingGeometry(.72,1,96),new ShaderMaterial({
    ...glow, uniforms:{energy:{value:0}},
    vertexShader:surfaceVertex,
    fragmentShader:`
      varying vec2 coord;
      uniform float energy;
      void main(){
        float d=length(2.*coord-1.);
        float rim=exp(-100.*abs(d-.96));
        float wave=.31*smoothstep(.72,.95,d)*(1.-smoothstep(.95,1.,d));
        gl_FragColor=vec4(1.,.59+.32*rim,.17+.62*rim,(wave+.85*rim)*energy);
      }`,
  }))
}

// A single static buffer of uneven ejecta streaks. Only the expansion and
// opacity change during a burst. Keep randomness out of the gameplay seed.
function buildEjecta() {
  const vertices:number[]=[], colors:number[]=[]
  for(let i=0;i<56;i++) {
    const theta=i*2.399963
    const z=Math.sin(i*13.13)*.62
    const r=Math.sqrt(1-z*z)
    const speed=1.14+.88*(.5+.5*Math.sin(3.2+i*7.41))
    for(const length of [speed*(.77+.14*Math.sin(i*2.14)),speed]) {
      vertices.push(length*r*Math.cos(theta),length*r*Math.sin(theta),length*z)
    }
    colors.push(.14,.028,.008,1,.73,.39)
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  return new LineSegments(geometry,new LineBasicMaterial({...glow,vertexColors:true}))
}

// Allocated with the flight renderer and compiled at admission. A single
// strip follows the curved path. No sprites or new emitters per frame.
export class ChaseStrike {
  readonly root=new Group()
  private readonly rocket=buildRocket()
  private readonly wake=buildWake()
  private readonly core=buildCore()
  private readonly wave=buildWave()
  private readonly ejecta=buildEjecta()
  private readonly halo=buildHalo()
  readonly light={point:new Vector3(),radius:0,energy:0}
  private width=0
  private short=0
  private focal=0
  private reduced=false
  private readonly point={x:0,y:0,lift:0}
  private readonly axis=new Vector3(0,1,0)
  private readonly direction=new Vector3()
  private readonly cursor=new Vector3()
  private readonly previous=new Vector3()
  private readonly side=new Vector3()
  private readonly sight=new Vector3()
  private readonly tangent=new Vector3()
  constructor() {
    this.root.add(this.rocket,this.wake,this.halo,this.core,this.wave,this.ejecta)
    this.wave.rotation.z=.14
    this.root.visible=false
  }

  private place(out:Vector3,view:ChaseView|undefined,h:number,x:number,y:number,lift:number) {
    if(!view) {
      // Unproject at the current altitude so the engine, contact and
      // event-horizon intersection stay aligned with the simulation.
      const z=this.short*(.05+lift*.029), d=1-z/this.focal
      return out.set((x*.01-.5)*this.width*d,(.5-y*.01)*h*d,z)
    }
    return out.set((x-view.center)*view.laneWidth*h,(lift*.043-view.cameraY)*h,
      (1-view.range(y))*this.focal)
  }

  private sample(out:Vector3,view:ChaseView|undefined,h:number,s:NukeStrike,t:number) {
    const p=sampleChaseStrike(s,t,this.point)
    return this.place(out,view,h,p.x,p.y,p.lift)
  }

  private launch(view:ChaseView|undefined,h:number,s:NukeStrike) {
    const t=Math.min(1,Math.max(0,s.age/s.duration))
    const pos=this.sample(this.rocket.position,view,h,s,t)
    const before=this.sample(this.previous,view,h,s,Math.max(0,t-.002))
    this.sample(this.direction,view,h,s,Math.min(1,t+.002)).sub(before).normalize()
    this.rocket.quaternion.setFromUnitVectors(this.axis,this.direction)
    const distance=1-pos.z/this.focal
    const length=view ? h*.174*Math.min(1.42,Math.sqrt(distance)) : this.short*.155
    this.rocket.scale.setScalar(length)
    const tail=this.halo.position.copy(pos).addScaledVector(this.direction,-.49*length)
    this.halo.scale.setScalar(length*.48)
    this.halo.material.uniforms.energy.value=this.reduced ? .88 : 1.28+.11*Math.sin(t*87)
    this.light.point.copy(tail)
    this.light.energy=1.8
    this.light.radius=(view ? h : this.short)*.38

    this.wake.visible=t>.08
    if(!this.wake.visible)return
    const points=this.wake.geometry.attributes.position
    const span=Math.min(t,.28)
    this.previous.copy(tail)
    for(let i=0;i<=sections;i++) {
      const a=i/sections
      this.sample(this.cursor,view,h,s,t-span*a).addScaledVector(this.direction,-length*.49*(1-a))
      this.sight.set(-this.cursor.x,-this.cursor.y,this.focal-this.cursor.z)
      if(i===0)this.tangent.copy(this.direction)
      else this.tangent.subVectors(this.previous,this.cursor)
      this.side.crossVectors(this.tangent,this.sight).normalize()
      this.side.multiplyScalar(length*(.13+.29*a))
      this.previous.copy(this.cursor)
      const {x,y,z}=this.cursor
      points.setXYZ(i*2,x-this.side.x,y-this.side.y,z-this.side.z)
      points.setXYZ(i*2+1,x+this.side.x,y+this.side.y,z+this.side.z)
    }
    points.needsUpdate=true
  }

  private explode(view:ChaseView|undefined,h:number,point:NukeImpact,flash:number) {
    const t=1-Math.min(1,flash/NUKE_FLASH_SECONDS)
    const origin=this.place(this.core.position,view,h,point.x,point.y,point.lift ?? 0)
    const distance=view?.range(point.y) ?? 1
    // A close strike cannot expand back through the lens.
    const radius=view ? h*Math.min(.72*distance,.6+.12*distance) : this.short*.31
    this.core.scale.setScalar(radius*(.16+.84*(1-(1-t)**5)))
    this.core.material.uniforms.age.value=t
    this.wave.position.copy(origin)
    this.wave.scale.setScalar(radius*(.24+1.95*(1-(1-t)**3)))
    this.wave.material.uniforms.energy.value=(1-t)**2
    this.ejecta.visible=!this.reduced && t<.76
    this.ejecta.position.copy(origin)
    this.ejecta.scale.setScalar(radius*(.14+1.3*(1-(1-t)**3)))
    this.ejecta.material.opacity=(1-t)**2
    this.halo.position.copy(origin)
    this.halo.scale.setScalar(radius*(1.44+.86*t))
    this.halo.material.uniforms.energy.value=(this.reduced ? .72 : 1.42)*(1-t)**3
    this.light.point.copy(origin)
    this.light.point.z+=radius*.32
    this.light.radius=radius*2.4
    this.light.energy=(this.reduced ? 1.85 : 3.24)*(1-t)**3
  }

  update(view:ChaseView|undefined,w:number,h:number,frame:StrikeFrame) {
    this.light.energy=0
    const {strike,impact,flash,field}=frame
    this.root.visible=false
    const burst=!!impact && !!flash && flash>0
    if(!strike && !burst && !field?.captures?.length)return
    this.width=w
    this.short=Math.min(w,h)
    this.focal=view?.focal(h) ?? raidCameraFocal(h)
    this.reduced=view?.reduced ?? !!frame.reduced
    this.root.position.set(view?.eyeX(w) ?? w*.5,h-(view?.eyeY(h) ?? h*.5),0)
    this.wave.rotation.x=view ? -.88 : frame.landscape ? -.78 : -.42
    this.wake.visible=false
    this.core.visible=this.wave.visible=this.ejecta.visible=false
    this.rocket.visible=!!strike
    if(strike)this.launch(view,h,strike)
    else if(burst) {
      this.core.visible=this.wave.visible=true
      this.explode(view,h,impact,flash)
    } else {
      // Once swallowed, the host cancels the blast. Carry the same mesh
      // in toward the rim instead of switching to a full-size HUD image.
      if(!field?.captures)return
      for(const body of field.captures) {
        if(body.kind!=='nuke')continue
        const sample=sampleBlackHoleCapture(body,field.age,field)
        if(!sample)continue
        const d=field.depth ?? 1
        const dx=field.hole.x*field.scaleX-sample.x,dy=sample.y-field.hole.y*field.scaleY
        this.root.visible=this.rocket.visible=true
        this.rocket.position.set((sample.x-this.root.position.x)*d,(h-this.root.position.y-sample.y)*d,(1-d)*this.focal)
        this.rocket.rotation.set(0,0,Math.atan2(-dx,dy))
        const size=(view ? h*.19 : this.short*.115)*Math.sqrt(sample.alpha)
        this.rocket.scale.set(size*.7,size*1.35,size*.7)
        this.halo.position.copy(this.rocket.position)
        this.halo.scale.setScalar(size*.5)
        this.halo.material.uniforms.energy.value=sample.alpha
        break
      }
      return
    }
    this.root.visible=true
    this.light.point.add(this.root.position)
  }

  dispose() {
    this.root.removeFromParent()
    for(const mesh of [this.rocket,this.wake,this.halo,this.core,this.wave,this.ejecta]){
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
}
