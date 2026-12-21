import {
  CustomBlending, Float32BufferAttribute, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry,
  Matrix4, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector3, type BufferGeometry,
} from 'three'
import type { MechRig } from './mechHullRig'

// One billboard batch for both drives. The two larger halos follow the
// sockets, while individual sparks keep their launch positions in space.
const capacity=88, slots=capacity+5, interval=58, lifetime=215
function driveLights(){
  const geo=new InstancedBufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(new Float32Array([
    -1,-1,0, 1,-1,0, 1,1,0, -1,1,0,
  ]),3))
  geo.setIndex([0,1,2,0,2,3])
  const centers=new InstancedBufferAttribute(new Float32Array(slots*4),4).setUsage(DynamicDrawUsage)
  const light=new InstancedBufferAttribute(new Float32Array(slots*3),3).setUsage(DynamicDrawUsage)
  const end=new InstancedBufferAttribute(new Float32Array(slots*4),4).setUsage(DynamicDrawUsage)
  geo.setAttribute('endPoint',end)
  geo.setAttribute('mote',centers)
  geo.setAttribute('light',light)
  const material=new ShaderMaterial({
    transparent:true, depthWrite:false, blending:CustomBlending,
    blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:OneFactor,blendDstAlpha:OneMinusSrcAlphaFactor,
    vertexShader:`
      attribute vec4 mote;
      attribute vec3 light;
      attribute vec4 endPoint;
      varying vec2 offset;
      varying vec3 power;
      varying float kind;
      void main(){
        offset=position.xy;
        power=light;
        vec4 center=viewMatrix*vec4(mote.xyz,1.);
        kind=endPoint.w;
        if(kind<.5)center.xy+=offset*mote.w;
        else {
          vec4 tip=viewMatrix*vec4(endPoint.xyz,1.);
          vec2 axis=tip.xy-center.xy;
          vec2 across=vec2(axis.y,-axis.x)/max(.0001,length(axis));
          offset.y=.5+.5*offset.y;
          center=mix(center,tip,offset.y);
          center.xy+=across*offset.x*mote.w;
        }
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      varying vec2 offset;
      varying vec3 power;
      varying float kind;
      void main(){
        if(kind>.5){
          float t=offset.y;
          float x=abs(offset.x);
          vec3 rgb;
          if(kind>1.5){
            // White-hot spine and a long translucent rose cutting edge.
            float width=.39*(1.-t*t)+.012;
            float r=x/width;
            float edge=1.-smoothstep(.80,1.12,r);
            float glow=exp(-2.2*r*r)+.32*exp(-5.*x*x);
            rgb=vec3(1.,.18,.32)*glow+vec3(.91,.43,.52)*edge+vec3(.55)*exp(-8.*r*r);
            if(kind>2.5)rgb=vec3(1.,.21,.008)*glow+vec3(1.,.66,.095)*edge+vec3(.52,.32,.14)*exp(-8.*r*r);
            rgb*=smoothstep(0.,.055,t)*(1.-smoothstep(.95,1.,t));
          }else{
            // Conical GN exhaust. Keep its centre translucent behind the fins.
            float r=x/(.34+.66*t);
            float spread=exp(-3.6*r*r)*(1.-t);
            float core=exp(-19.*x*x-4.6*t);
            rgb=(vec3(.04,1.58,.78)*spread+vec3(1.36,2.,1.8)*core)*smoothstep(0.,.13,t);
          }
          rgb*=power.x;
          gl_FragColor=vec4(rgb,min(1.,max(rgb.r,rgb.g)));
          return;
        }
        float d=dot(offset,offset);
        float haze=max(0.,1.-d);
        float core=exp(-d*22.);
        vec3 rgb=mix(vec3(1.,.014,.067),vec3(.024,1.,.52),power.z)*haze*haze*haze;
        rgb+=mix(vec3(1.,.48,.53),vec3(.59,1.,.91),power.z)*core*power.y;
        gl_FragColor=vec4(rgb*power.x,.86*haze*haze*power.x);
      }`,
  })
  const mesh=new Mesh(geo,material)
  mesh.frustumCulled=false
  mesh.renderOrder=6
  return {mesh,centers,light,end}
}

// Share the suit's vertex/index buffers. Only the historical joint matrices
// are private to each echo, including the blade, hands and moving binders.
function echo(geometry:BufferGeometry,count:number){
  const joints=Array.from({length:count},()=>new Matrix4()), opacity={value:0}
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{joints:{value:joints},opacity},
    vertexShader:`
      attribute float mechPivot;
      attribute vec3 color;
      uniform mat4 joints[${count}];
      varying float strength;
      void main(){
        mat4 pose=viewMatrix*joints[int(mechPivot)];
        vec4 p=pose*vec4(position,1.);
        float rim=1.-abs(dot(normalize(mat3(pose)*normal),normalize(p.xyz)));
        strength=.12+.46*dot(color,vec3(.34,.4,.26))+.42*rim*rim;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying float strength;
      uniform float opacity;
      void main(){
        gl_FragColor=vec4(1.,.025+.22*strength,.17+.25*strength,opacity*(.32+.68*strength));
      }`,
  })
  const mesh=new Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=2
  return {mesh,joints,opacity,origin:new Vector3(),born:-Infinity}
}

export class RaiserWake {
  readonly root=new Group()
  private lights=driveLights()
  private echoes:ReturnType<typeof echo>[]
  private bones:MechRig['frame'][]
  private sparks=Array.from({length:capacity},()=>({
    origin:new Vector3(),velocity:new Vector3(),born:-Infinity,life:0,radius:0,
  }))
  private sockets=[new Vector3(),new Vector3()]
  private nozzle=new Vector3()
  private axis=new Vector3()
  private center=new Vector3()
  private point=new Vector3()
  private last=-Infinity
  private sparkTime=-Infinity
  private echoTime=-Infinity
  private sparkIndex=0
  private echoIndex=0
  private mode=-1

  constructor(rig:MechRig,geometry:BufferGeometry){
    this.bones=[]
    for(const {bone} of rig.transforms)if(bone.userData.pivot!==undefined)this.bones[bone.userData.pivot]=bone
    this.echoes=Array.from({length:3},()=>echo(geometry,this.bones.length))
    this.root.add(this.lights.mesh,...this.echoes.map(e=>e.mesh))
    this.reset()
  }

  reset(){
    this.root.visible=false
    this.last=this.sparkTime=this.echoTime=-Infinity
    for(const e of this.echoes)e.born=-Infinity
    for(const s of this.sparks)s.born=-Infinity
  }

  update(rig:MechRig,now:number,chase:boolean,landscape:boolean,alpha:number){
    const mode=chase?2:landscape?1:0
    if(mode!==this.mode || now<this.last || now-this.last>250)this.reset()
    this.mode=mode
    this.root.visible=true
    const gn=rig.raiser,power=rig.power.value,green=gn?1:0
    const scale=this.point.setFromMatrixScale(rig.frame.matrixWorld).y
    const step=power>.1?10:16
    const first=this.last===-Infinity
    if(first)this.sparkTime=now-step
    const {mesh,centers,light,end}=this.lights
    let used=0
    // The giant beam is the charge reveal, not a replacement for the
    // physical GN Sword III while the five cuts are playing.
    if(gn && gn.burstFx>0 && gn.beam>0){
      const v=this.point.set(0,-5,-7.8).applyMatrix4(gn.blade.matrixWorld)
      const tip=this.nozzle.set(0,-117-208*gn.beam,-7.8).applyMatrix4(gn.blade.matrixWorld)
      centers.setXYZW(used,v.x,v.y,v.z,scale*(23+10*gn.beam))
      light.setXYZ(used,alpha*gn.burstFx*gn.beam,0,0)
      end.setXYZW(used++,tip.x,tip.y,tip.z,2)
    }
    // Use the same saber joint for core and halo so the glow follows
    // the wrist through the reveal, the hunt, and the return stroke.
    const hunt=rig.reborns?.hunt.value??0
    if(rig.reborns && hunt>0){
      const blade=rig.reborns.saber.matrixWorld
      const grip=this.point.set(0,-6,-14).applyMatrix4(blade)
      const tip=this.nozzle.set(0,-6,-101).applyMatrix4(blade)
      centers.setXYZW(used,grip.x,grip.y,grip.z,scale*10)
      light.setXYZ(used,alpha*hunt,0,0)
      end.setXYZW(used++,tip.x,tip.y,tip.z,3)
    }
    for(let i=0;i<2;i++){
      const socket=rig.reborns?.drives[i]
      const drive=socket??gn!.drives[i].drive, binder=socket??gn!.drives[i].binder
      const v=this.point.set(socket?0:12,0,socket?19:9).applyMatrix4(drive.matrixWorld)
      const outlet=this.nozzle.set(0,-29,4).applyMatrix4(binder.matrixWorld)
      const axis=this.axis.set(0,-1,.21).transformDirection(binder.matrixWorld)
      if(hunt){
        const sign=i?1:-1
        axis.set(sign,.47,.78).transformDirection(rig.frame.matrixWorld)
        v.lerp(outlet.set(sign*42,71,17).applyMatrix4(rig.frame.matrixWorld),hunt)
      }
      if(power>0 && gn){
        v.lerp(outlet,power)
        centers.setXYZW(used,outlet.x,outlet.y,outlet.z,scale*72)
        light.setXYZ(used,alpha*power,0,0)
        outlet.addScaledVector(axis,scale*152)
        end.setXYZW(used++,outlet.x,outlet.y,outlet.z,1)
      }
      const previous=this.sockets[i]
      if(first)previous.copy(v)
      centers.setXYZW(used,v.x,v.y,v.z,scale*(23+power*38))
      light.setXYZ(used,alpha*(.73+.23*power),.81,green)
      end.setW(used++,0)
      // Interpolate across a dash, including frames with multiple emissions.
      for(let t=this.sparkTime+step;t<=now;t+=step){
        const s=this.sparks[this.sparkIndex++%capacity]
        const a=this.sparkIndex*2.39996, k=Math.sin(a*3.19)
        const speed=scale*(.32+.085*k+.11*power)
        s.born=t
        s.life=330+65*Math.cos(3.1*a)
        s.radius=scale*(5.35+1.75*k+power*1.25+hunt*(1.9+1.7*k))
        s.origin.lerpVectors(previous,v,first || now===this.last?1:Math.max(0,(t-this.last)/(now-this.last)))
        s.velocity.set(.37*Math.sin(a)+(i?.18:-.18),chase?-.5+.41*Math.cos(a):-1,chase?1:.40*Math.cos(a))
        if(gn)s.velocity.multiplyScalar(1-power).addScaledVector(axis,power)
        else if(hunt)s.velocity.multiplyScalar(1-hunt).addScaledVector(axis,1.38*hunt)
        s.velocity.x+=power*.45*Math.sin(a)
        s.velocity.y+=power*.37*Math.cos(a)
        s.velocity.z+=power*.45*k
        s.velocity.multiplyScalar(speed)
      }
      previous.copy(v)
    }
    this.sparkTime=now-(now-this.sparkTime)%step
    this.last=now
    for(const s of this.sparks){
      const age=now-s.born
      if(age>=s.life)continue
      const life=1-age/s.life
      const v=this.point.copy(s.origin).addScaledVector(s.velocity,age)
      centers.setXYZW(used,v.x,v.y,v.z,s.radius*(.55+.45*life))
      light.setXYZ(used,alpha*life,1.65,green)
      end.setW(used++,0)
    }
    mesh.geometry.instanceCount=used
    centers.needsUpdate=light.needsUpdate=end.needsUpdate=true

    this.center.setFromMatrixPosition(rig.frame.matrixWorld)
    if(power>0 && now-this.echoTime>=interval){
      this.echoTime=now
      const e=this.echoes[this.echoIndex++%this.echoes.length]
      e.born=now
      e.origin.copy(this.center)
      for(let j=0;j<this.bones.length;j++)e.joints[j].copy(this.bones[j].matrixWorld)
    }
    for(const e of this.echoes){
      if(!power)e.born=-Infinity
      const age=now-e.born
      const distance=this.center.distanceTo(e.origin)/Math.max(.0001,scale)
      const away=Math.min(1,Math.max(0,(distance-5)/25))
      e.opacity.value=alpha*power*away*.44*Math.max(0,1-age/lifetime)
      e.mesh.visible=e.opacity.value>.008
    }
  }

  dispose(){
    this.root.removeFromParent()
    this.lights.mesh.geometry.dispose()
    this.lights.mesh.material.dispose()
    for(const e of this.echoes)e.mesh.material.dispose()
  }
}
