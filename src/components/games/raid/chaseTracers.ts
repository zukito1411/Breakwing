import {
  AdditiveBlending, BufferGeometry, DoubleSide, DynamicDrawUsage,
  Float32BufferAttribute, Group, Mesh, ShaderMaterial,
} from 'three'
import { MAX_FLIGHT_BOLTS, isFlightBolt, type ChaseView, type FlightBolt } from './chaseView'
import { gravityWarp, type GravityField } from './blackHoleDistortion'
import { raidCameraFocal } from './raidView'
import { BOSS_VOLUME } from './bossProjectileVolume'
import { FlightOrdnance } from './flightOrdnance'
import type { Shot } from './types'

export type ProjectileFrame = {
  shots: readonly Shot[]; guestShots: readonly Shot[]; enemyShots: readonly Shot[]
  age:number; reduced:boolean; field: GravityField | null
}

/** One depth-tested batch. A ribbon spans the bolt's last few metres in
 * flight space. Perspective and the depth buffer resolve which hulls it
 * passes in front of, including near misses beside the camera. */
export function createChaseTracers() {
  const geometry = new BufferGeometry()
  const count=MAX_FLIGHT_BOLTS
  const vertices=new Float32BufferAttribute(count*4*3,3).setUsage(DynamicDrawUsage)
  const params=new Float32BufferAttribute(count*4*3,3).setUsage(DynamicDrawUsage)
  const tint=new Float32BufferAttribute(count*4*3,3).setUsage(DynamicDrawUsage)
  const indices=[]
  for (let i=0;i<count*4;i+=4) indices.push(i,i+1,i+2,i+2,i+1,i+3)
  geometry.setAttribute('position',vertices)
  geometry.setAttribute('shape',params)
  geometry.setAttribute('tint',tint)
  geometry.setIndex(indices)
  const material=new ShaderMaterial({
    depthWrite:false,transparent:true,premultipliedAlpha:true,side:DoubleSide,blending:AdditiveBlending,
    vertexShader:`
      attribute vec3 shape,tint;
      varying vec3 ribbon,glow;
      void main() {
        ribbon=shape;
        glow=tint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ribbon,glow;
      void main() {
        float cap=max(0.,max(-ribbon.y,ribbon.y-ribbon.z));
        float r2=dot(vec2(ribbon.x,cap),vec2(ribbon.x,cap));
        float a=clamp(ribbon.y/max(.01,ribbon.z),0.,1.);
        float body=exp(-r2*13.)*mix(.24,.95,a);
        float tip=exp(-r2*5.-abs(ribbon.y-ribbon.z)*2.);
        float white=exp(-r2*84.)*(.12+.87*a);
        // Composite over the separate starfield canvas. Empty parts of this
        // additive ribbon must contribute zero alpha as well as zero light.
        float halo=exp(-r2*4.6)*(.12+.2*a);
        vec3 light=(glow*(body+.8*tip+halo)+vec3(white))*(1.-smoothstep(.56,1.,r2));
        gl_FragColor=vec4(light,clamp(max(light.r,max(light.g,light.b)),0.,1.));
      }`,
  })
  const mesh=new Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=2
  const root=new Group()
  const solids=new FlightOrdnance()
  root.add(mesh,solids.missiles,solids.orbs)
  function update(view:ChaseView|undefined,frame:ProjectileFrame,w:number,height:number,submitted:Set<Shot>) {
    const focal=view ? view.focal(height) : raidCameraFocal(height)
    const size=view ? height : Math.min(w,height)
    root.position.set(view ? view.eyeX(w) : w*.5,view ? height-view.eyeY(height) : height*.5,0)
    solids.begin(frame.reduced ? 0 : frame.age)
    let index=0
    const write=(shot:Shot,hostile:boolean,b?:FlightBolt)=>{
      const {kind}=shot
      if (index>=count*4 || (!b && !isFlightBolt(kind,hostile))) return
      const missile=kind==='homing'||kind==='rocket'
      const pink=hostile && (kind==='blade'||kind==='scatterBoss'||kind==='needle')
      const orb=hostile && !pink
      const purple=kind==='orbShot'||kind==='voidShot'||kind==='plasma'
      const warm=kind==='spread'||kind==='scatter'||kind==='superShot'||missile
      const red=purple ? .62 : hostile||warm ? 1 : .08
      const green=pink ? .21 : purple ? .28 : warm ? .62 : hostile ? .18 : .69
      const blue=pink ? .6 : purple ? 1 : warm ? .085 : hostile ? .11 : 1
      const distance=b?.distance ?? .995, tailDistance=b?.tailDistance ?? 1.002
      const bx=b ? b.worldX/distance : (shot.x*.01-.5)*w/height
      const by=b ? b.worldY/distance : shot.y*.01-.5
      const exposure=kind==='laser' ? .115 : orb ? .065 : missile ? .087 : .073
      let vx=b ? bx-b.tailX/tailDistance : shot.vx*.01*w/height*exposure
      let vy=b ? by-b.tailY/tailDistance : shot.vy*.01*exposure
      const warp=gravityWarp(frame.field,shot)
      if (warp) {
        const dx=warp.xx*vx+warp.xy*vy
        vy=warp.xy*vx+warp.yy*vy
        vx=dx
      }
      const len=Math.hypot(vx,vy)
      const dx=len>.00001?vx/len:0,dy=len>.00001?vy/len:-1
      const scale=size/Math.sqrt(distance)
      const radius=Math.max(3,scale*(orb ? (kind==='enemy' ? .038 : .048)
        : pink ? .036 : kind==='laser' ? .034 : missile ? .021 : .024))/height
      const x=bx*distance*height,y=-by*distance*height,z=(1-distance)*focal
      let startX=bx,startY=by
      if (missile || (hostile && kind in BOSS_VOLUME)) {
        const dz=b ? (tailDistance-distance)*focal : 0
        const mx=x-(bx-vx)*tailDistance*height, my=y+(by-vy)*tailDistance*height
        if (!missile) {
          if (solids.organic(shot,x,y,z,mx,my,dz,scale*distance)) submitted.add(shot)
          return
        }
        const length=scale*distance*(kind==='rocket' ? .061 : .049)
        if (!solids.rocket(x,y,z,mx,my,dz,length)) return
        const shift=.45*length/Math.max(.001,Math.hypot(mx,my,dz))
        startX-=vx*shift
        startY-=vy*shift
      } else if (orb && !solids.orb(x,y,z,radius*height*distance*.39,red,green,blue)) return
      submitted.add(shot)
      const ax=startX-vx,ay=startY-vy
      for(let j=0;j<4;j++) {
        const head=j>=2, side=j%2?1:-1, end=head?1:-1
        const depth=head ? distance : tailDistance
        const x=(head?startX:ax)+radius*(end*dx-side*dy)
        const y=(head?startY:ay)+radius*(end*dy+side*dx)
        vertices.setXYZ(index,x*depth*height,-y*depth*height,(1-depth)*focal)
        params.setXYZ(index,side,head?len/radius+1:-1,len/radius)
        tint.setXYZ(index++,red,green,blue)
      }
    }
    if (view) {
      for(const bolt of view.bolts) write(bolt,bolt.hostile,bolt)
    } else {
      for(const shot of frame.shots) write(shot,false)
      for(const shot of frame.guestShots) write(shot,false)
      for(const shot of frame.enemyShots) write(shot,true)
    }
    solids.present()
    mesh.visible=index>0
    root.visible=mesh.visible || solids.orbs.visible
    if (!index) return
    geometry.setDrawRange(0,index/4*6)
    for (const attr of [vertices,params,tint]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,index*3)
      attr.needsUpdate=true
    }
  }
  return {root,update,dispose(){solids.dispose();geometry.dispose();material.dispose()}}
}
