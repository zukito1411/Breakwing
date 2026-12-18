import { BufferGeometry, CustomBlending, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3, type Object3D } from 'three'
import type { MechRig } from './mechHullRig'

// Each live blade leaves a short strip swept out by its two actual endpoints.
// Only keep a tenth of a second of history, including at high refresh rates.
const history=16
const vertices=4*2*(1+6*history)
const corners=[[-1,-1],[1,-1],[-1,1],[1,1]]
const point=new Vector3(), axis=new Vector3()
class Trace {
  samples=Array.from({length:history},()=>({a:new Vector3(),b:new Vector3(),t:-Infinity}))
  head=0
  count=0
}
export class JusticeLight {
  private trails=new WeakMap<MechRig,Trace[]>()
  private xyz=new Float32BufferAttribute(new Float32Array(3*vertices),3).setUsage(DynamicDrawUsage)
  private info=new Float32BufferAttribute(new Float32Array(4*vertices),4).setUsage(DynamicDrawUsage)
  private tangent=new Float32BufferAttribute(new Float32Array(3*vertices),3).setUsage(DynamicDrawUsage)
  private used=0
  readonly mesh:Mesh<BufferGeometry,ShaderMaterial>

  constructor(){
    const geometry=new BufferGeometry(), indices=[]
    for(let i=0;i<vertices;i+=4)indices.push(i,i+1,i+2,i+1,i+3,i+2)
    geometry.setIndex(indices)
    geometry.setAttribute('position',this.xyz)
    geometry.setAttribute('signal',this.info)
    geometry.setAttribute('shaft',this.tangent)
    const material=new ShaderMaterial({
      transparent:true,side:DoubleSide,depthWrite:false,blending:CustomBlending,
      blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:OneFactor,blendDstAlpha:OneMinusSrcAlphaFactor,
      vertexShader:`
        attribute vec4 signal;
        attribute vec3 shaft;
        varying vec4 data;
        void main(){
          vec4 p=viewMatrix*vec4(position,1.);
          if(signal.z<.5){
            vec3 v=mat3(viewMatrix)*shaft;
            vec2 dir=v.xy-p.xy*v.z/min(-.001,p.z);
            p.xy+=vec2(dir.y,-dir.x)/max(.0001,length(dir))*signal.y*length(v)*.113;
          }
          gl_Position=projectionMatrix*p;
          data=signal;
        }`,
      fragmentShader:`
        varying vec4 data;
        void main(){
          float u=data.x, v=data.y;
          vec3 light=vec3(0.);
          if(data.z<.5){
            float w=abs(v)/(1.-.65*u);
            float halo=exp(-3.1*w*w)*.55;
            float core=exp(-80.*w*w);
            light=(vec3(1.,.019,.16)*halo+vec3(1.,.78,.95)*core)*data.w;
          }else if(data.z<1.5){
            float falloff=(1.-v)*(1.-v);
            float edge=exp(-68.*abs(u-.97));
            float streak=.71+.19*cos(u*19.)+.1*cos(u*96.);
            light=(vec3(1.,.018,.18)*(.39*streak+edge)+vec3(1.,.47,.68)*edge*.58)
              *u*falloff*data.w;
          }else{
            // Stepped, radially fluted blue shield around the arm emitter.
            vec2 p=vec2(u*(1.+.22*v),v);
            float r=max(max(.92*abs(p.x),1.18*abs(p.y)),.64*abs(p.x)+.93*abs(p.y));
            float a=atan(p.y,p.x+.00001);
            float rib=pow(.5+.5*cos(a*56.),6.);
            float outer=r+.055*rib;
            float edge=exp(-46.*abs(r-.71));
            float fringe=exp(-90.*abs(outer-.94));
            float scan=exp(-42.*abs(r-fract(data.w*2.2)*.97));
            float fade=(1.-smoothstep(.92,1.,outer))*smoothstep(.14,.36,r);
            light=(vec3(.01,.42,1.)*(.22+.4*rib+.24*scan+edge*2.5)
              +vec3(.48,.96,1.)*(.56*fringe+.4*edge))*fade;
          }
          gl_FragColor=vec4(light,min(1.,max(light.r,max(light.b,light.g))));
        }`,
    })
    material.forceSinglePass=true
    this.mesh=new Mesh(geometry,material)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=7
    this.mesh.visible=false
  }

  begin(){this.used=0}

  private vertex(v:Vector3,u:number,w:number,mode:number,power:number){
    const n=this.used++
    this.xyz.setXYZ(n,v.x,v.y,v.z)
    this.info.setXYZW(n,u,w,mode,power)
    if(!mode)this.tangent.setXYZ(n,axis.x,axis.y,axis.z)
  }

  private blade(trace:Trace,blade:Object3D,length:number,time:number,amount:number){
    const last=trace.samples[trace.head], dt=time-last.t
    if(dt<0 || dt>.09 || amount===0 || blade.scale.y<.1)trace.count=0
    if(blade.scale.y<.1)return
    if(dt>0)trace.head=(trace.head+1)%history
    const current=trace.samples[trace.head]
    current.a.setFromMatrixPosition(blade.matrixWorld)
    current.b.set(0,-length,0).applyMatrix4(blade.matrixWorld)
    current.t=time
    axis.subVectors(current.b,current.a)
    for(const flip of [-1,1]){
      this.vertex(current.a,0,flip,0,.94)
      this.vertex(current.b,1,flip,0,.94)
    }
    if(!amount)return
    if(dt>0 || trace.count===0)trace.count=Math.min(history,trace.count+1)
    let b=current
    const span=axis.length()
    for(let i=1;i<trace.count;i++){
      const a=trace.samples[(trace.head-i+history)%history]
      const age=(time-a.t)/.117
      if(age>1 || a.b.distanceToSquared(b.b)>span*span*3.24)break
      const speed=Math.min(1,b.b.distanceTo(a.b)/Math.max(.0001,span*(b.t-a.t)*4))
      const strength=amount*speed, recent=(time-b.t)/.117
      this.vertex(b.a,0,recent,1,strength)
      this.vertex(b.b,1,recent,1,strength)
      this.vertex(a.a,0,age,1,strength)
      this.vertex(a.b,1,age,1,strength)
      b=a
    }
  }

  add(rig:MechRig,reduced:boolean){
    const j=rig.justice
    if(!j || (!j.shield && !j.trail && !j.separation) || this.used>vertices/2)return
    let traces=this.trails.get(rig)
    if(!traces){
      traces=Array.from({length:6},()=>new Trace())
      this.trails.set(rig,traces)
    }
    if(j.shield>0){
      for(const [u,v] of corners){
        point.set(31,(-13+v*83)*j.shield,u*41*j.shield).applyMatrix4(j.guard.matrixWorld)
        this.vertex(point,u,v,2,reduced?0:j.time)
      }
    }
    const amount=reduced?0:j.trail
    for(let i=0;i<2;i++){
      const w=j.wings[i]
      this.blade(traces[i],w.blade,91,j.time,amount)
      this.blade(traces[i+2],w.greave,94,j.time,amount*.89)
      this.blade(traces[i+4],w.edge,92,j.time,j.separation?0:amount*.62)
    }
  }

  present(){
    this.mesh.visible=this.used>0
    this.mesh.geometry.setDrawRange(0,this.used/4*6)
    if(!this.used)return
    for(const attr of [this.xyz,this.info,this.tangent]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,this.used*attr.itemSize)
      attr.needsUpdate=true
    }
  }

  dispose(){
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
