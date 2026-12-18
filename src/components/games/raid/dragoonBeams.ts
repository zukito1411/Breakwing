import { CustomBlending, OneFactor, OneMinusSrcAlphaFactor, BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  Mesh, ShaderMaterial, Vector3 } from 'three'
import { turbulence } from './plasmaNoise'
import { cannonTip, fatumLiftPorts, fatumPorts } from './justiceArmor'
import { BURST_PERIOD } from './dragoons'
import { DragoonWings } from './dragoonWings'
import { freedomTip, podLength, podPorts } from './freedomArmor'
import type { MechRig } from './mechHullRig'
import type { HullExhaust } from './hullExhaust'

// One dynamic ribbon batch for two full flights. Expand in camera space so
// a beam heading into the screen retains a bright, narrow core at its tip.
const count=2*(8+4)
export class DragoonBeams {
  private readonly start=new Float32BufferAttribute(new Float32Array(count*12),3).setUsage(DynamicDrawUsage)
  private readonly end=new Float32BufferAttribute(new Float32Array(count*12),3).setUsage(DynamicDrawUsage)
  private readonly pulse=new Float32BufferAttribute(new Float32Array(count*4),1).setUsage(DynamicDrawUsage)
  private readonly seconds=new Float32BufferAttribute(new Float32Array(count*4),1).setUsage(DynamicDrawUsage)
  private readonly weapon=new Float32BufferAttribute(new Float32Array(count*4),1).setUsage(DynamicDrawUsage)
  private readonly muzzle=new Vector3()
  private wings?:DragoonWings
  private used=0
  readonly mesh:Mesh<BufferGeometry,ShaderMaterial>
  constructor(){
    const geometry=new BufferGeometry(),uv:number[]=[],index:number[]=[]
    for(let i=0;i<count;i++){
      const k=4*i
      uv.push(-1,0,1,0,-1,1,1,1)
      index.push(k,k+1,k+2,k+2,k+1,k+3)
    }
    geometry.setAttribute('position',this.start)
    geometry.setAttribute('tip',this.end)
    geometry.setAttribute('pulse',this.pulse)
    geometry.setAttribute('weapon',this.weapon)
    geometry.setAttribute('seconds',this.seconds)
    geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
    geometry.setIndex(index)
    const material=new ShaderMaterial({
      // Add radiance without stamping an opaque rectangle onto the sky.
      side:DoubleSide,transparent:true,depthWrite:false,blending:CustomBlending,
      blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:OneFactor,blendDstAlpha:OneMinusSrcAlphaFactor,
      vertexShader:`
        attribute vec3 tip;
        attribute float pulse, weapon, seconds;
        varying vec2 vUv;
        varying vec4 beam;
        varying float intensity, kind, clock, farScale;
        void main(){
          vec3 a=(viewMatrix*vec4(position,1.)).xyz;
          vec3 b=(viewMatrix*vec4(tip,1.)).xyz;
          vec2 delta=b.xy/max(.01,-b.z)-a.xy/max(.01,-a.z);
          float span=length(delta);
          vec2 axis=span>.00001 ? delta/span : vec2(0.,1.);
          vec2 normal=vec2(-axis.y,axis.x);
          vec3 p=mix(a,b,uv.y);
          kind=weapon;
          clock=seconds;
          farScale=clamp(a.z/min(-.01,b.z),.32,1.);
          intensity=pulse;
          vUv=uv;
          beam=vec4(0.);
          if(weapon<1.5){
            float size=(weapon==0. ? .009 : .014)+.003*pulse;
            p.xy+=normal*uv.x*size*(-p.z)/projectionMatrix[1][1];
            gl_Position=projectionMatrix*vec4(p,1.);
          }else{
            // Extend the same quad one radius past each end for the muzzle
            // and contact flash. Measure both in units of the short screen axis.
            float radius=(weapon<2.5 ? .113 : .103)/max(projectionMatrix[0][0],projectionMatrix[1][1]);
            float cap=2.*uv.y-1.;
            p.xy+=(normal*uv.x+axis*cap)*radius*(-p.z);
            gl_Position=projectionMatrix*vec4(p,1.);
            // Undo perspective interpolation for the distance field. Depth
            // still follows the two actual attachments in the chase camera.
            beam=vec4(uv.x,uv.y*span/radius+cap,span/radius,1.)*gl_Position.w;
          }
        }`,
      fragmentShader:`
        varying vec2 vUv;
        varying vec4 beam;
        varying float intensity, kind, clock, farScale;
        ${turbulence}
        void main(){
          if(kind<1.5){
            // Keep the eight green DRAGOON traces narrow around the main guns.
            float d=abs(vUv.x);
            float core=1.-smoothstep(.025,.22,d);
            float bloom=pow(max(0.,1.-d),3.);
            float light=1.+.48*pow(abs(2.*vUv.y-1.),9.)+pow(1.-vUv.y,54.)*step(.5,kind);
            vec3 color=(vec3(.48,1.,.78)*core+vec3(.035,1.,.24)*bloom)*light;
            float a=intensity*(1.-smoothstep(.10,.99,d));
            gl_FragColor=vec4(color*a,min(1.,color.g*a));
            return;
          }

          vec3 q=beam.xyz/beam.w;
          float x=q.x, y=q.y, len=q.z;
          float u=clamp(y/max(.01,len),0.,1.);
          float t=clock;
          float seed=kind*3.81;
          float beat=t/${BURST_PERIOD};
          float surge=pow(.5+.5*cos(6.283185*(beat-u)),7.);
          float throat=.38+.62*smoothstep(0.,min(1.6,len*.45+.01),max(y,0.));
          float width=throat*mix(1.,sqrt(farScale),u)*(.9+.23*surge);
          float z=x/width;
          float r=abs(z);
          vec3 plasma=kind<2.5 ? vec3(1.,.018,.065) : vec3(.035,.30,1.);
          vec3 edge=kind<2.5 ? vec3(1.,.21,.09) : vec3(.05,.82,1.);
          vec3 light=vec3(0.);
          if(y>=0. && y<=len && r<1.12){
            // Flow downstream through a white core, two rotating strands
            // and a forked discharge running along the edge of the sheath.
            float f=flow(vec2(y*1.9-t*14.,z*2.5+seed));
            float bend=(flow(vec2(2.45*y-t*5.,seed+sign(z)*3.+t*2.))-.5);
            float offset=r+.105*(f-.5);
            float core=1.-smoothstep(.046,.127+.044*surge,offset);
            float heat=exp(-17.*offset*offset);
            float split=r-.43;
            float arc=exp(-55.*abs(split-.56*bend))+.44*exp(-69.*abs(split+.36*bend+.08));
            float helix=abs(z-.34*sin(2.85*y-17.*t+seed)-.18*bend);
            float strand=exp(-41.*helix)*(.34+.66*surge);
            float corona=(.21+.33*f+.27*surge)*exp(-4.7*r*r);
            light=(plasma*(.93*heat+corona)+edge*(.91*arc+strand+.44*heat*f)
              +vec3(.97,.99,1.)*(core+.23*arc+.39*strand))*(1.-smoothstep(.78,1.11,r));
          }
          float nearest=min(y,len-y);
          if(abs(nearest)<1.){
            // An opening pressure ring and a tighter spark where the lock lands.
            float d=length(vec2(x,nearest));
            float muzzle=1.-step(len*.5,y);
            float phase=fract(beat);
            float ray=exp(-abs(nearest)*28.-abs(x)*4.);
            float ring=exp(-57.*abs(d-.22-.61*phase))*(1.-phase);
            float flare=(exp(-5.3*d)*(2.1+surge)+.7*ray+ring*.68)*(.74+.26*muzzle);
            light+=(edge*flare+vec3(1.)*smoothstep(.73,1.9,flare))*(1.-smoothstep(.69,1.,d));
          }
          light*=intensity;
          gl_FragColor=vec4(light,min(1.,max(light.r,max(light.g,light.b))));
        }`,
    })
    material.forceSinglePass=true
    this.mesh=new Mesh(geometry,material)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=3
    this.mesh.visible=false
  }
  begin(){this.used=0;this.mesh.visible=false;this.wings?.begin()}
  add(rig:MechRig,exhaust:HullExhaust,time:number,alpha:number,reduced=false){
    if(!rig.sides.some(side=>side.binders?.some(b=>b.separation>0)))return
    if(!this.wings){
      this.wings=new DragoonWings()
      this.mesh.add(this.wings.mesh)
    }
    this.wings.add(rig,alpha)
    const burst=rig.freedom!
    for(const side of rig.sides){
      for(const b of side.binders!){
        if(b.separation<.01)continue
        const matrix=b.pod.matrixWorld
        exhaust.add(matrix,podPorts,1.64-.78*b.separation,alpha*b.separation,time,false)
        if(b.pulse>0)this.beam(this.muzzle.set(0,podLength,0).applyMatrix4(matrix),b.impact,
          alpha*Math.min(1,b.pulse*15),burst.pose?1:0)
      }
      if(burst.pulse>0){
        const i=side.side<0?0:1, light=alpha*Math.min(1,burst.pulse*15)
        const seconds=reduced ? .13 : burst.elapsed
        this.beam(this.muzzle.set(...freedomTip).applyMatrix4(side.rail!.matrixWorld),burst.impacts[i],light,2,seconds)
        // The red barrel caps use the baked hipRails panel fit (.925,1,.9).
        this.beam(this.muzzle.set(side.side*54.9*.925,-98,4*.9).applyMatrix4(rig.hipRails!.matrixWorld),
          burst.impacts[i+2],light,3,seconds)
      }
    }
  }
  addFatum(rig:MechRig,exhaust:HullExhaust,time:number,alpha:number){
    const j=rig.justice!
    const m=j.jet.matrixWorld
    if(j.separation)exhaust.add(m,fatumPorts,1.8,alpha*j.separation,time,false)
    else if(j.boost)exhaust.add(m,fatumLiftPorts,.5+1.42*j.boost,alpha*j.boost,time,false)
    if(j.pulse>0)for(const side of [-1,1]){
      this.beam(this.muzzle.set(side*cannonTip[0],cannonTip[1],cannonTip[2]).applyMatrix4(m),
        j.impact,alpha*Math.min(1,j.pulse*14),1)
    }
  }
  private beam(a:Vector3,end:Vector3,brightness:number,weapon:number,seconds=0){
    if(this.used>=count)return
    for(let i=0;i<4;i++){
      const k=4*this.used+i
      this.start.setXYZ(k,a.x,a.y,a.z)
      this.end.setXYZ(k,end.x,end.y,end.z)
      this.pulse.setX(k,brightness)
      this.weapon.setX(k,weapon)
      this.seconds.setX(k,seconds)
    }
    this.used++
  }
  present(){
    this.wings?.present()
    this.mesh.visible=this.used>0 || !!this.wings?.mesh.visible
    this.mesh.geometry.setDrawRange(0,this.used*6)
    if(!this.used)return
    this.start.needsUpdate=this.end.needsUpdate=this.pulse.needsUpdate=this.weapon.needsUpdate=this.seconds.needsUpdate=true
  }
  dispose(){
    this.wings?.dispose()
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
