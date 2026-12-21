import {
  AdditiveBlending, BufferGeometry, DoubleSide, DynamicDrawUsage,
  CanvasTexture, Float32BufferAttribute, Group, Mesh, ShaderMaterial,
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
  const tint=new Float32BufferAttribute(count*4*4,4).setUsage(DynamicDrawUsage)
  const indices=[]
  for (let i=0;i<count*4;i+=4) indices.push(i,i+1,i+2,i+2,i+1,i+3)
  geometry.setAttribute('position',vertices)
  geometry.setAttribute('shape',params)
  geometry.setAttribute('tint',tint)
  geometry.setIndex(indices)
  const material=new ShaderMaterial({
    uniforms:{paint:{value:null as CanvasTexture|null},painted:{value:false}},
    depthWrite:false,transparent:true,premultipliedAlpha:true,side:DoubleSide,blending:AdditiveBlending,
    vertexShader:`
      attribute vec3 shape;
      attribute vec4 tint;
      varying float cell;
      varying vec3 ribbon,glow;
      void main() {
        ribbon=shape;
        glow=tint.rgb;
        cell=tint.a;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D paint;
      uniform bool painted;
      varying float cell;
      varying vec3 ribbon,glow;
      void main() {
        float cap=max(0.,max(-ribbon.y,ribbon.y-ribbon.z));
        // God Gundam fires two narrow streams packed into one ribbon.
        // They share one damage event and one depth trajectory.
        vec2 offset=cell < -1.5 ? vec2(abs(ribbon.x)-.58,cap)*2.65 : vec2(ribbon.x,cap);
        float r2=dot(offset,offset);
        float a=clamp(ribbon.y/max(.01,ribbon.z),0.,1.);
        float body=exp(-r2*13.)*mix(.24,.95,a);
        float tip=exp(-r2*5.-abs(ribbon.y-ribbon.z)*2.);
        float white=exp(-r2*84.)*(.08+.48*a);
        // Composite over the separate starfield canvas. Empty parts of this
        // additive ribbon must contribute zero alpha as well as zero light.
        float halo=exp(-r2*4.6)*(.12+.2*a);
        float gain=max(glow.r,max(glow.g,glow.b));
        vec3 light=(glow*(body+.72*tip+halo)+vec3(white*gain))*(1.-smoothstep(.56,1.,r2));
        if (painted && cell>=0.) {
          // The original head rides on a foreshortened depth-tested ribbon.
          // Use only the centre of each atlas cell, clear of its neighbours.
          float along=(ribbon.y+1.)/(ribbon.z+2.);
          vec2 uv=vec2((mod(cell,4.)+.10+.79*along)*.25,.5+.34*ribbon.x);
          vec3 head=texture2D(paint,uv).rgb;
          light=light*(cell>=3. ? .63 : .24)+head*gain;
        }
        gl_FragColor=vec4(light,clamp(max(light.r,max(light.g,light.b)),0.,1.));
      }`,
  })
  material.forceSinglePass=true
  function preparePaint(image:CanvasImageSource, width:number, height:number, boss?:{image:CanvasImageSource;x:number;y:number;width:number;height:number}) {
    if (material.uniforms.paint.value) return
    // Borrow the already decoded Pixi artwork during admission. Only the
    // first three energy heads and the red boss lance fit in a single row.
    const strip=document.createElement('canvas')
    strip.width=width; strip.height=height/4
    const ctx=strip.getContext('2d')
    if (!ctx) return
    ctx.fillStyle='black'
    ctx.fillRect(0,0,width,strip.height)
    ctx.drawImage(image,0,0)
    if (boss) {
      const tile=strip.height
      ctx.fillRect(3*tile,0,tile,tile)
      ctx.drawImage(boss.image,boss.x,boss.y,boss.width,boss.height,3*tile,0,tile,tile)
    }
    const texture=new CanvasTexture(strip)
    texture.flipY=false
    material.uniforms.paint.value=texture
    material.uniforms.painted.value=true
    return texture
  }
  const mesh=new Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=2
  const root=new Group()
  const solids=new FlightOrdnance()
  root.add(mesh,solids.missiles,solids.orbs,solids.darts)
  function update(view:ChaseView|undefined,frame:ProjectileFrame,w:number,height:number,submitted:Set<Shot>) {
    const focal=view ? view.focal(height) : raidCameraFocal(height)
    const size=view ? height : Math.min(w,height)
    root.position.set(view ? view.eyeX(w) : w*.5,view ? height-view.eyeY(height) : height*.5,0)
    solids.begin(frame.reduced ? 0 : frame.age)
    let index=0
    const density=view ? Math.min(1,Math.max(0,(frame.shots.length+frame.guestShots.length-9)/36)) : 0
    const write=(shot:Shot,hostile:boolean,b?:FlightBolt)=>{
      const {kind}=shot
      if (index>=count*4 || (!b && !isFlightBolt(kind,hostile))) return
      const missile=kind==='homing'||kind==='rocket'
      const pink=hostile && (kind==='blade'||kind==='scatterBoss'||kind==='needle')
      const emerald=kind==='epyonRay'||kind==='freedomRay', rail=emerald || kind==='wingRail', core=kind==='coreBlast', dart=kind==='spiegelKunai'
      const rapid=core && shot.coreRound!==undefined
      const orb=core || (hostile && !pink)
      const purple=kind==='orbShot'||kind==='voidShot'
      const warm=kind==='spread'||kind==='superShot'||kind==='rocket'
      const red=shot.gnPort!==undefined?1:core || dart ? 1 : purple ? .69 : hostile||warm ? 1 : kind==='scatter' ? .45 : .08
      const green=shot.gnPort!==undefined?.08:rail ? 1 : core ? (shot.burning ? .78 : .32) : dart ? .19 : pink ? .21 : purple ? .28 : warm ? .51 : hostile ? .18 : kind==='scatter' ? 1 : .76
      const blue=shot.gnPort!==undefined?.54:emerald ? .14 : rail ? .68 : core ? .04 : dart ? .24 : pink ? .64 : purple ? 1 : warm ? .054 : hostile ? .11 : kind==='scatter' ? .04 : 1
      // A hostile using a shared head retains its red warning corona.
      const cell=hostile ? (kind==='boss' ? 3 : kind==='blade' ? 4 : kind==='scatterBoss' ? 5 : kind==='needle' ? 6 : -1)
        : core ? -2 : missile || dart ? -1 : kind==='scatter' ? 2 : kind==='spread' ? 1 : 0
      const distance=b?.distance ?? .995, tailDistance=b?.tailDistance ?? 1.002
      const bx=b ? b.worldX/distance : (shot.x*.01-.5)*w/height
      const by=b ? b.worldY/distance : shot.y*.01-.5
      const exposure=rail || kind==='laser' ? .115 : orb ? .065 : missile ? .087 : .073
      let vx=b ? bx-b.tailX/tailDistance : shot.vx*.01*w/height*exposure
      let vy=b ? by-b.tailY/tailDistance : shot.vy*.01*exposure
      const warp=gravityWarp(frame.field,shot)
      if (warp) {
        const dx=warp.xx*vx+warp.xy*vy
        vy=warp.xy*vx+warp.yy*vy
        vx=dx
      }
      let len=Math.hypot(vx,vy)
      const dx=len>.00001?vx/len:0,dy=len>.00001?vy/len:-1
      const scale=size/Math.sqrt(distance)
      const radius=Math.max(3,scale*(orb ? (kind==='enemy' ? .038 : .048)
        : rail ? .023 : rapid ? .020 : dart ? .018 : pink ? .036 : missile ? .018 : kind==='laser' ? .033 : .028)*(hostile ? 1 : 1-.22*density))/height
      const x=bx*distance*height,y=-by*distance*height,z=(1-distance)*focal
      let startX=bx,startY=by
      if (missile || dart || (hostile && kind in BOSS_VOLUME)) {
        const dz=b ? (tailDistance-distance)*focal : 0
        const mx=x-(bx-vx)*tailDistance*height, my=y+(by-vy)*tailDistance*height
        if (!missile && !dart) {
          if (solids.organic(shot,x,y,z,mx,my,dz,scale*distance)) submitted.add(shot)
          return
        }
        const length=scale*distance*(shot.epyonMini ? .057 : dart ? .068 : kind==='rocket' ? .109 : .098)
        if (dart ? !solids.dart(x,y,z,mx,my,dz,length,shot.id) : !solids.rocket(kind==='homing',x,y,z,mx,my,dz,length)) return
        const shift=.45*length/Math.max(.001,Math.hypot(mx,my,dz))
        startX-=vx*shift
        startY-=vy*shift
      } else if (core) {
        const gap=radius*height*distance*.58
        const r=radius*height*distance*.16
        if (!solids.orb(x+gap*dy,y+gap*dx,z,r,red,green,blue)) return
        solids.orb(x-gap*dy,y-gap*dx,z,r,red,green,blue)
      } else if (orb && !solids.orb(x,y,z,radius*height*distance*.39,red,green,blue)) return
      submitted.add(shot)
      // A near-camera muzzle can otherwise paint a solid line all the way
      // to the reticle. Keep every projectile, shorten only the pilot trail.
      const gain=hostile ? 1 : view ? (.88-.33*density)*Math.min(1,1.5/Math.sqrt(distance)) : 1
      if (view && hostile && len > .105) {
        // Keep the head and true trajectory. Close flybys should not stretch
        // a screen-wide slash across the dodge lane.
        len=.105
        vx=dx*len;vy=dy*len
      }
      if (!hostile) {
        const limit=rail ? .105 : rapid ? .037 : kind==='laser' ? .127 : kind==='pulse' ? .057 : missile ? .047 : .072
        len=Math.max(radius*.95,Math.min(len,limit*(1-.43*density)))
        vx=dx*len;vy=dy*len
      }
      const ax=startX-vx,ay=startY-vy
      for(let j=0;j<4;j++) {
        const head=j>=2, side=j%2?1:-1, end=head?1:-1
        const depth=head ? distance : tailDistance
        const x=(head?startX:ax)+radius*(end*dx-side*dy)
        const y=(head?startY:ay)+radius*(end*dy+side*dx)
        vertices.setXYZ(index,x*depth*height,-y*depth*height,(1-depth)*focal)
        params.setXYZ(index,side,head?len/radius+1:-1,len/radius)
        tint.setXYZW(index++,red*gain,green*gain,blue*gain,cell)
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
      attr.addUpdateRange(0,index*attr.itemSize)
      attr.needsUpdate=true
    }
  }
  return {root,update,preparePaint,dispose(){
    material.uniforms.paint.value?.dispose()
    solids.dispose();geometry.dispose();material.dispose()
  }}
}
