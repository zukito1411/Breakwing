import {
  AdditiveBlending, CylinderGeometry, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Matrix4,
} from 'three'
import type { ChaseView } from './chaseView'
import { turbulence } from './plasmaNoise'
import { railTip } from './wingArmor'
import {
  WING_BEAM_RADIUS, WING_BLAST_RADIUS, WING_BURST_SECONDS, WING_FLASH_SECONDS,
  wingPoint, type WingBeam, type WingRay,
} from './wingBeam'

// Distribute rings in projected space so the close end stays detailed even
// when the camera looks almost straight down the discharge.
const columnVertex = `
  uniform vec3 origin, tip, across, depthAxis;
  uniform float nearRadius, farRadius, seconds, perspective, energy;
  varying vec3 p;
  void main() {
    float v=position.y+.5;
    float d=v/mix(perspective,1.,v);
    vec3 center=mix(origin,tip,d);
    float radius=mix(nearRadius,farRadius,smoothstep(0.,.48,d));
    float crest=sin(v*34.-seconds*15.);
    radius*=mix(.21,1.,smoothstep(0.,.115,v))*(.76+.24*energy+.05*crest);
    p=vec3(position.x,v,position.z);
    #ifdef SHELL
      float pulse=pow(.5+.5*cos(v*14.-seconds*10.),12.);
      radius*=1.+.26*pulse;
      float spin=12.*v-seconds*4.;
      radius*=1.+.12*sin(spin*2.)+.08*cos(spin*3.+position.x*2.);
      center+=radius*(across*p.x+depthAxis*p.z);
    #else
      // Interpolate physical distance before dividing by the local
      // radius, so the tapered throat stays smooth across triangles.
      p.x*=radius;
      p.z=radius;
      center+=across*p.x*2.1;
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(center,1.);
  }
`

const columnFragment = `
  uniform float seconds, energy, detail;
  varying vec3 p;
  ${turbulence}
  void main() {
    float v=p.y*detail, t=seconds;
    float wave=pow(.5+.5*cos(v*32.-t*15.),6.);
    float live=energy*(1.-smoothstep(.92,1.,p.y));
    #ifdef SHELL
      // Two counter-wound strands wrap the tube. Sample the circumference
      // in Cartesian coordinates to avoid a visible texture seam.
      float angle=15.*v-t*5.;
      float strand=dot(p.xz,vec2(cos(angle),sin(angle)));
      float f=flow(vec2(p.x*3.+p.z,20.*v-t*4.));
      float arc=exp(-14.*abs(strand+(f-.5)*1.8));
      float rim=pow(abs(p.x),6.);
      float pulse=pow(.5+.5*cos(p.y*14.-seconds*10.),36.);
      float filaments=.24*pulse+.09*smoothstep(.24,.74,f)+(.56+.48*wave)*arc+.19*rim*f;
      vec3 color=mix(vec3(.04,.5,1.),vec3(.57,1.,.81),arc+.23*wave);
      gl_FragColor=vec4(color,filaments*live);
    #else
      float x=p.x*2.1/p.z;
      float f=flow(vec2(x*2.4,9.*v-4.*t));
      float hot=flow(vec2(4.*x+f*2.,16.*v-6.*t));
      float r=abs(x+.13*(f-.5))*(1.28-.55*hot);
      float core=1.-smoothstep(.15,.33+.1*wave,r);
      float glow=exp(-1.95*r*r);
      // The ion storm's branching discharge runs along both edges.
      float bend=(flow(vec2(27.*v,4.*t+sign(x)*7.))-.48)*1.28;
      float fork=abs(x)-.91;
      float bolt=exp(-25.*abs(fork-bend))+.54*exp(-38.*abs(fork+.66*bend-.24));
      float rays=pow(hot,3.)*exp(-.7*r*r);
      vec3 color=mix(vec3(.045,.36,1.),vec3(.03,1.,.68),smoothstep(.1,.71,glow));
      color=mix(color,vec3(1.,1.,.86),min(1.,core+bolt+.72*rays));
      float light=core+.84*glow+.31*exp(-.67*r*r)+bolt+.9*rays+.19*wave*glow;
      gl_FragColor=vec4(color,live*min(1.,light)*(1.-smoothstep(1.55,2.1,abs(x))));
    #endif
  }
`

const flareFragment = `
  uniform float seconds, energy, blast;
  varying vec2 point;
  ${turbulence}
  void main() {
    float r=length(point);
    float n=flow(point*5.-seconds*2.);
    float a=atan(point.y,point.x);
    float spikes=pow(.5+.5*cos(13.*a+5.*n+seconds*3.),9.);
    float streak=exp(-48.*abs(point.y)-2.9*abs(point.x));
    float star=exp(-r*(6.5-2.6*spikes))*(1.+n);
    float ring=exp(-62.*abs(r-.29-.05*n-.04*sin(16.*seconds)));
    if(blast>=0.) {
      float edge=.15+.69*sqrt(blast);
      ring=exp(-42.*abs(r-edge+.08*(n-.5)));
      star+=smoothstep(.36,.73,n)*exp(-3.*abs(r-edge*.72))+1.8*exp(-4.*r);
      star+=spikes*exp(-6.*abs(r-edge*.88));
      streak*=1.-blast;
    }
    float power=energy*(star+.81*streak+ring*(blast>=0. ? 1. : .42))*(1.-smoothstep(.75,1.,r));
    vec3 edgeColor=blast>=0. ? vec3(1.,.31,.035) : vec3(.05,.96,.87);
    if(blast>=0.) edgeColor=mix(vec3(.04,.91,1.),edgeColor,smoothstep(.05,.46,r));
    gl_FragColor=vec4(mix(edgeColor,vec3(1.,1.,.88),smoothstep(.37,1.,power)),min(1.,power));
  }
`

const additive = { transparent:true, depthWrite:false, blending:AdditiveBlending, toneMapped:false }

function discharge() {
  const root = new Group()
  const uniforms = {
    origin:{value:new Vector3()}, tip:{value:new Vector3()}, across:{value:new Vector3()}, depthAxis:{value:new Vector3()},
    seconds:{value:0}, energy:{value:0}, perspective:{value:1}, detail:{value:1}, nearRadius:{value:1}, farRadius:{value:1},
  }
  const column = { ...additive, uniforms, vertexShader:columnVertex, fragmentShader:columnFragment, side:DoubleSide }
  const core = new Mesh(new PlaneGeometry(2,1,1,96), new ShaderMaterial(column))
  const shell = new Mesh(new CylinderGeometry(1,1,1,20,56,true), new ShaderMaterial({ ...column, defines:{ SHELL:1 } }))
  core.material.forceSinglePass = shell.material.forceSinglePass = true
  core.frustumCulled = shell.frustumCulled = false // vertices are placed in world space by the shader
  const flare = () => new Mesh(new PlaneGeometry(2,2), new ShaderMaterial({
    ...additive, uniforms:{seconds:uniforms.seconds,energy:uniforms.energy,blast:{value:-1}},
    vertexShader:`varying vec2 point;
      void main(){ point=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:flareFragment,
  }))
  const muzzle = flare(), impact = flare()
  const meshes = [core,shell,muzzle,impact]
  root.add(...meshes)
  root.visible = false
  return { root, uniforms, core, shell, muzzle, impact, meshes }
}

// Shared-screen pilots can fire independently. The same meshes follow the
// rig through recoil and are reused on the next activation.
export class WingBusterFx {
  readonly root = new Group()
  private readonly beams = [discharge(),discharge()]
  private readonly rightTip = new Vector3()
  private count = 0

  constructor() {
    for (const beam of this.beams) this.root.add(beam.root)
  }

  reset() {
    for (const beam of this.beams) beam.root.visible = false
    this.count = 0
  }

  submit(beam: WingBeam, ray: WingRay, view: ChaseView | undefined, w: number, h: number,
    left: Matrix4, right: Matrix4, reduced: boolean) {
    const fx = this.beams[this.count]
    if (!fx) return false
    this.count++
    const { uniforms:u, core, shell, muzzle, impact } = fx
    const detonation = beam.age >= WING_BURST_SECONDS
    const fade = Math.min(1, Math.max(0, (beam.age-WING_BURST_SECONDS)/WING_FLASH_SECONDS))
    fx.root.visible = true
    core.visible = shell.visible = muzzle.visible = !detonation
    u.seconds.value = reduced ? 0 : beam.age
    u.energy.value = detonation ? 1-fade : Math.min(1,.38+beam.age*5)
    const origin = u.origin.value.set(...railTip).applyMatrix4(left)
    origin.lerp(this.rightTip.set(...railTip).applyMatrix4(right),.5)
    const place = (v: Vector3, point: ReturnType<typeof wingPoint>) => {
      if (!view) return v.set(w*point.x*.01,h*(1-point.y*.01),0)
      return v.set(view.eyeX(w)+(point.x-view.center)*view.laneWidth*h,
        h-view.eyeY(h)+(point.lift*.043-view.cameraY)*h,(1-view.range(point.y))*view.focal(h))
    }
    // The chase camera stretches the last 14 units into the horizon.
    // Continue on the combat bearing so the distant gate cannot pull
    // a diagonal shot away from the target under the reticle.
    const guideY = view ? Math.min(14,ray.y*.5) : -8
    const tip = place(u.tip.value,wingPoint(ray,guideY))
    if (view && origin.z-tip.z>1) {
      const horizonZ = (1-view.range(0))*view.focal(h)
      const reach = (origin.z-horizonZ)/(origin.z-tip.z)
      tip.sub(origin).multiplyScalar(reach).add(origin)
    }
    const axis = u.depthAxis.value.subVectors(tip,origin).normalize()
    // Face the ribbon toward the eye even when the firing axis runs
    // almost parallel to the camera. A world-XY normal can turn edge-on.
    const across = u.across.value
    if (view) {
      across.set(view.eyeX(w),h-view.eyeY(h),view.focal(h)).sub(origin).cross(axis)
    } else across.set(axis.y,-axis.x,0)
    if (across.lengthSq()<1e-6) across.set(1,0,0)
    across.normalize()
    axis.cross(across).normalize()
    u.perspective.value = view ? view.range(0)/Math.max(.2,1-origin.z/view.focal(h)) : 1
    u.detail.value = view ? .38 : 1
    const radius = WING_BEAM_RADIUS*(view ? view.laneWidth*h : w*.01)
    u.nearRadius.value = view ? Math.min(radius,h*.066,w*.085) : Math.min(radius,h*.115)
    u.farRadius.value = view ? Math.min(radius,h*.16) : u.nearRadius.value
    muzzle.position.copy(origin)
    muzzle.scale.setScalar(u.nearRadius.value*2.35)
    // Damage remembers the last contact for the detonation, even if
    // the pilot has since swung the beam away from that location.
    impact.visible = !!beam.impact
    if (beam.impact) {
      const point = beam.impact
      if (!detonation) {
        const current = wingPoint(ray,point.y)
        impact.visible = Math.hypot(current.x-point.x,current.lift-point.lift) < WING_BEAM_RADIUS*.5
      }
      place(impact.position,point)
      const range = view ? view.range(point.y) : 1
      const size = (view ? h*view.laneWidth : w*.01)*(detonation ? WING_BLAST_RADIUS : 9)
      impact.scale.setScalar(Math.min(size,range*Math.min(w,h)*(detonation ? .4 : .125)))
      impact.material.uniforms.blast.value = detonation ? (reduced ? .45 : fade) : -1
    }
    return true
  }

  dispose() {
    for (const fx of this.beams) for (const mesh of fx.meshes) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.root.removeFromParent()
  }
}
