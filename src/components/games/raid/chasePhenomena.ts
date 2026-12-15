import {
  AdditiveBlending, BoxGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial,
  RingGeometry, ShaderMaterial, SphereGeometry,
} from 'three'
import { MAX_ION_STRIKES, RANDOM_EVENT_WARNING_SECONDS } from './constants'
import {
  getSolarWave, ION_STRIKE_WARMUP, ionStrikeHalfWidth, ionStrikeIsLive,
  SOLAR_FRONT_HALF_DEPTH, SOLAR_GAP_HALF_WIDTH, SOLAR_WAVE_CHARGE, SOLAR_WAVE_COUNT,
  SOLAR_WAVE_TRAVEL, type BlackHole,
} from './events'
import type { ChaseView } from './chaseView'
import type { IonStrike, RaidRandomEvent } from './types'

export type PhenomenaFrame = {
  hole?: BlackHole; rift?: RaidRandomEvent; solar?: RaidRandomEvent
  strikes: readonly IonStrike[]; age: number
}
const sat=(v:number)=>Math.max(0,Math.min(1,v))

const turbulence = `
  float hash(vec2 p) {
    vec3 a=fract(p.xyx*vec3(.1031,.1073,.1099));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float noise2d(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float flow(vec2 p) {
    return .57*noise2d(p)+.29*noise2d(p*2.15)+.14*noise2d(p*4.4);
  }`

// The far side of a tilted annulus bends above the shadow, with a fainter
// secondary arc below. This is a visual approximation, not a ray tracer.
function singularity() {
  const root=new Group()
  const core=new Mesh(new SphereGeometry(1,48,24),new MeshBasicMaterial({color:0x010109,toneMapped:false}))
  const disk=new Mesh(new RingGeometry(1.05,3.5,128,24),new ShaderMaterial({
    uniforms:{seconds:{value:0},spin:{value:1},fade:{value:1},inclination:{value:.22}},
    transparent:true,depthWrite:false,side:DoubleSide,blending:AdditiveBlending,
    vertexShader:`
      uniform float inclination;
      varying vec2 orbit;
      void main() {
        orbit=position.xy;
        float r=length(orbit);
        float back=smoothstep(-.15,1.1,orbit.y);
        float bend=back*exp(-.46*orbit.x*orbit.x);
        float y=orbit.y*inclination+bend*(.86+.21*(r-1.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(orbit.x,y,-orbit.y*.96,1.);
      }`,
    fragmentShader:`
      varying vec2 orbit;
      uniform float seconds,spin,fade;
      ${turbulence}
      void main() {
        float r=length(orbit);
        float angle=seconds*spin*2.6/pow(r,1.5);
        vec2 p=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*orbit;
        float streams=flow(p*vec2(2.,3.)+9.*r);
        float bands=.53+.47*flow(vec2(54.*r,streams*3.7));
        float light=(1.-smoothstep(1.14,3.44,r))*(.83-.38*spin*orbit.x/r);
        float a=smoothstep(1.05,1.16,r)*light*bands*(.34+1.49*streams)*fade;
        vec3 heat=mix(vec3(1.,.22,.12),vec3(1.,.89,.59),smoothstep(.22,.78,streams)*light);
        gl_FragColor=vec4(heat,a);
      }`,
  }))
  const halo=new Mesh(new RingGeometry(.96,2.48,108,12),new ShaderMaterial({
    uniforms:{fade:{value:1}}, transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:`varying vec2 xy;
      void main(){xy=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 xy;uniform float fade;
      void main(){
        float r=length(xy), d=abs(r-1.025);
        float line=exp(-48.*d)+.35*exp(-10.*d);
        float lower=exp(-16.*abs(length(xy*vec2(.87,.78))-1.)) * smoothstep(0.,.93,-xy.y);
        vec3 glow=vec3(1.,.78,.58)*line + vec3(.93,.36,.15)*lower*.55
                 +vec3(.43,.19,.58)*.33*exp(-3.*d);
        // Additive blending on a transparent canvas must leave space
        // outside the rim transparent when composited over the starfield.
        float a=max(.0001,max(max(glow.r,glow.g),glow.b));
        gl_FragColor=vec4(glow/a,min(1.,a*fade));
      }`,
  }))
  // The three parts share the real hull depth buffer. The opaque shadow
  // hides distant ships and tracers, never the stern directly in front.
  root.add(core,disk,halo)
  return {root,core,disk,halo}
}

function plasma(ion:boolean) {
  return new Mesh(ion ? new CylinderGeometry(1,1,1,12,24,true) : new BoxGeometry(1,1,1,24,18,1),
    new ShaderMaterial({
      uniforms:{seconds:{value:0},energy:{value:0},edge:{value:1},mode:{value:ion?1:0}},
      transparent:true, depthWrite:false, blending:AdditiveBlending,side:DoubleSide,
      vertexShader:`
        varying vec3 p;
        uniform float seconds,mode;
        void main(){
          p=position;
          vec3 q=p;
          q.z+=.24*sin(13.*p.x+21.*p.y+seconds*2.)+.11*sin(39.*p.y-seconds);
          if(mode>.5) q.x*=.88+.12*sin(34.*p.y+seconds*3.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
        }`,
      fragmentShader:`
        varying vec3 p;
        uniform float seconds,energy,mode,edge;
        ${turbulence}
        void main(){
          float t=seconds;
          float x=mode>.5 ? p.x : (p.x*edge+.5)*12.;
          float f=flow(vec2(x*2.1,p.y*7.+t*1.7)+vec2(1.,.6)*sin(p.y*12.+t));
          float arc=flow(vec2(x*3.8+f*3.,p.y*6.-t*2.));
          float hot=smoothstep(.44,.84,.6*arc+.4*f);
          float rim=mode>.5 ? pow(abs(x),7.) : exp(-x*2.);
          float a=(.075+.36*hot+.19*rim)*energy*(1.-smoothstep(.26,.5,abs(p.y)));
          vec3 base=mode>.5 ? vec3(.18,.24,1.) : vec3(1.,.145,.025);
          vec3 fire=mode>.5 ? vec3(.7,.94,1.) : vec3(1.,.78,.22);
          gl_FragColor=vec4(mix(base,fire,hot+.29*rim),a);
        }`,
    }))
}

// Cross the pilot plane with a lit cylindrical core. The cylinder is
// centred on the projected collision line even during a rotating volley.
function beamColumn() {
  return new Mesh(new CylinderGeometry(1,1,1,24,1,true),new ShaderMaterial({
    uniforms:{energy:{value:0},time:{value:0}},
    transparent:true, depthWrite:false, blending:AdditiveBlending,
    vertexShader:`
      varying vec2 uvBeam;
      void main(){
        uvBeam=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 uvBeam;
      uniform float energy,time;
      void main(){
        float x=abs(uvBeam.x),y=uvBeam.y;
        float pulse=.9+.1*sin(200.*y+time*17.+3.*x);
        float core=exp(-30.*x*x);
        float rim=exp(-42.*abs(x-.75));
        vec3 hue=mix(vec3(.045,.49,1.),vec3(1.,1.,1.),core+.34*rim);
        float glow=(.54*(1.-smoothstep(.15,1.,x))+.67*core+.56*rim)*pulse;
        gl_FragColor=vec4(hue,glow*energy);
      }`,
  }))
}

/** Bounded, reusable flight-space hazards. No sprite atlas or scene copy. */
export class ChasePhenomena {
  readonly root=new Group()
  private readonly singularity=singularity()
  private readonly beams=Array.from({length:8},beamColumn)
  private readonly columns=Array.from({length:MAX_ION_STRIKES},()=>plasma(true))
  // Consecutive waves briefly overlap at opposite ends of the course.
  private readonly banks=Array.from({length:4},()=>plasma(false))
  constructor() {
    this.root.add(this.singularity.root,...this.columns,...this.banks,...this.beams)
  }

  update(view:ChaseView,frame:PhenomenaFrame,w:number,h:number) {
    const {rift,hole,solar,strikes}=frame
    const f=view.focal(h), lane=h*view.laneWidth
    const z=(y:number)=>(1-view.range(y))*f
    this.root.position.set(view.eyeX(w),h-view.eyeY(h),0)
    const {root,disk,halo}=this.singularity
    root.visible=!!rift && !!hole
    if (hole && rift) {
      const formed=sat(1-rift.warning/RANDOM_EVENT_WARNING_SECONDS)
      const opacity=sat(formed*2)*sat((rift.duration-rift.age)/.62)
      root.position.set((hole.x-view.center)*lane,-view.cameraY*h,z(hole.y))
      root.scale.setScalar(lane*hole.radius)
      root.rotation.z=-.22+.09*view.pan
      const u=disk.material.uniforms
      u.seconds.value=view.reduced ? 0 : rift.age+formed*.48
      u.inclination.value=.22+.13*view.tilt
      u.spin.value=hole.direction
      u.fade.value=halo.material.uniforms.fade.value=opacity
    }

    for (let i=0;i<this.beams.length;i++) {
      const beam=this.beams[i], shot=view.beams[i]
      beam.visible=!!shot
      if (!shot) continue
      const x=shot.x*w*.01,y=shot.y*h*.01
      const r=shot.radius*w*.01*1.33
      const span=Math.hypot(w,h)+2*Math.hypot(x-w*.5,y-h*.5)
      beam.position.set(x-view.eyeX(w),view.eyeY(h)-y,0)
      beam.rotation.z=Math.PI/2-(shot.angle??Math.PI/2)
      beam.scale.set(r,span,r*.58)
      const u=beam.material.uniforms
      const life=sat((shot.life??0)/Math.max(.01,shot.maxLife??1))
      u.energy.value=sat(Math.sin(life*Math.PI)*1.25)
      u.time.value=view.reduced?0:frame.age
      // Unsubmitted beams still go through the ordinary renderer.
      shot.tracer=true
    }
    for (let i=0;i<this.columns.length;i++) {
      const column=this.columns[i], strike=strikes[i]
      column.visible=!!strike
      if (!strike) continue
      const half=lane*ionStrikeHalfWidth(strike)
      column.position.set((strike.x-view.center)*lane,-view.cameraY*h,0)
      column.scale.set(half,3.1*h,.48*half)
      const u=column.material.uniforms
      u.energy.value=ionStrikeIsLive(strike) ? 1.48 : strike.warmup>0 ?
        .21+.42*sat(1-strike.warmup/ION_STRIKE_WARMUP) : .28*sat(strike.life/.36)
      u.seconds.value=view.reduced?0:frame.age+strike.id
    }
    let used=0
    if (solar && solar.warning<=0) for (let i=0;i<SOLAR_WAVE_COUNT;i++) {
      const wave=getSolarWave(solar,i)
      if (wave.age<0 || wave.age>SOLAR_WAVE_CHARGE+SOLAR_WAVE_TRAVEL || wave.y>view.rail+6) continue
      const y=Math.max(-9,wave.y)
      for (const sign of [-1,1]) {
        const bank=this.banks[used++]
        bank.visible=true
        const edge=wave.gap+sign*SOLAR_GAP_HALF_WIDTH
        const span=sign===1 ? 108-edge : edge+8
        bank.position.set((edge+sign*span*.5-view.center)*lane,-view.cameraY*h,z(y))
        bank.scale.set(span*lane,3.6*h,z(y+SOLAR_FRONT_HALF_DEPTH)-z(y-SOLAR_FRONT_HALF_DEPTH))
        const u=bank.material.uniforms
        u.seconds.value=view.reduced?0:wave.age
        u.edge.value=sign
        u.energy.value=(.42+.86*sat(wave.age/SOLAR_WAVE_CHARGE))*sat((view.rail+6-y)/4)
      }
    }
    for (;used<this.banks.length;used++) this.banks[used].visible=false
  }

  dispose() {
    const {core,disk,halo}=this.singularity
    for (const mesh of [core,disk,halo,...this.banks,...this.columns,...this.beams]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.root.removeFromParent()
  }
}
