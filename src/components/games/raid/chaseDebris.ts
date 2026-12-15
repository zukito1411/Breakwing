import {
  AdditiveBlending, Color, ConeGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, ShaderMaterial, Vector3,
} from 'three'
import { raidCameraFocal } from './raidView'
import type { ChaseView } from './chaseView'
import { Plating } from './chasePlating'
import { flightPaint } from './flightPanelAtlas'
import { MAX_METEORS, MAX_WRECKS } from './constants'
import type { DerelictWreck, MeteorHazard } from './types'
import { getRaidSectorLight } from './sectorAtmosphere'
import { gravityWarp, sampleBlackHoleCapture, type GravityField, type GravityWarp } from './blackHoleDistortion'

export type WreckAnchor = {
  x:number; y:number; size:number; alpha:number; rotation:number; station:boolean; passing:boolean
}
export type DebrisFrame = {
  landmarks?: readonly WreckAnchor[]; reduced:boolean
  stage: number; age: number; fleet: number; flyby: boolean
  wrecks: readonly DerelictWreck[]; meteors: readonly MeteorHazard[]
  field: GravityField | null
}

// Canvas uses down-positive Y. Translate its radial stretch into the
// local camera plane without changing the model's depth or its origin.
function warpBasis(m: number[], warp:GravityWarp) {
  for (let c=0;c<12;c+=4) {
    const x=m[c],y=m[c+1]
    m[c]=x*warp.xx-y*warp.xy; m[c+1]=y*warp.yy-x*warp.xy
  }
}

const iron = 0x394554, graphite = 0x151e2b, hull = 0x879099, worn = 0x59687a
const copper = 0x995037, ember = 0xff8038, cabin = 0x93ddee

// A torn pressure hull and a service ring. The cavities, broken ribs, loose
// armour and light strips are solid on all sides, even on a close pass.
function salvage(station: boolean) {
  const skin = new Plating(true), lamps = new Plating()
  let seed = station ? 19 : 37
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  if (station) {
    for (let i=0;i<52;i++) {
      const a=i*Math.PI/26, c=Math.cos(a), s=Math.sin(a)
      const gap = (i>4 && i<11) || (i>32 && i<36)
      if (gap && i!==5 && i!==35) continue
      const plate=(r:number,z:number,w:number,h:number,d:number,paint:number,light=false) =>
        (light?lamps:skin).plate(c*r,s*r,z,w,h,d,paint,.13,a)
      plate(40,0,3,5.1,5,graphite)
      if (gap) {
        // Exposed conduits and paired broken outer rails at the breach.
        for(let k=0;k<8;k++){
          const t=(i===5?1:-1)*(2+rand()*3.7), r=36+k
          skin.plate(c*r-s*t,s*r+c*t,(k%3)*1.6-1,.52,Math.abs(t)*2,.67,k%3?iron:copper,.09,a+(rand()-.5)*.25)
        }
        plate(40,2,1,4,2,ember,true)
        continue
      }
      plate(36.8,0,1.2,4.8,3,i%2?iron:graphite)
      plate(44.15,2.15,.54,5.2,1.5,i%5?worn:copper)
      if(i%3===0) plate(36.4,1.58,.61,2.83,.27,ember,true)
      plate(43,0,2.6,5.3,4.6,worn)
      plate(41,3,5.9,4.85,1.4,i%4 ? hull : iron)
      plate(43,3.75,.45,4.9,.21,graphite)
      plate(39,3.73,.39,3.5,.2,i%6===1 ? ember : cabin,true)
      if (i%4===0) {
        plate(42,-1,10,3,10,iron)
        plate(46,0,4,2,5,hull)
      }
      if (i%8===0) {
        plate(21,0,34,2.3,2.8,iron)
        plate(21,1.5,33,.45,.4,worn)
        for (let j=0;j<6;j++) plate(11+j*4.45,0,1.8,3.1,4.4,worn)
      }
    }
    for (let i=0;i<6;i++) skin.plate(0,0,-13+i*5,17-i,17-i,5,i%2?iron:hull,1.7,i*.61)
    lamps.plate(0,0,15,5,1,1,cabin)
  } else {
    skin.plate(0,0,-9,20,12,61,graphite,4)
    for (let i=0;i<11;i++) {
      const z=18-5.6*i, w=11+3*Math.sin(i*.46)
      for (const side of [-1,1]) {
        if (side<0 && i<3) continue
        skin.plate(w*side,0,z,6,12,5.35,i%3?worn:iron,1.1,side*.17)
        skin.plate(6.5*side,6,z,12,3.1,5.32,i%4?hull:worn,.64,-side*.18)
        skin.plate(6.5*side,-5.6,z,11.4,3.1,5.1,iron,.68,side*.12)
        skin.plate((w+3)*side,1,z,1.3,5,4.4,graphite,.18)
        skin.plate((w+3.6)*side,1,z,.5,3.5,2.8,i%3?iron:copper,.12)
        skin.plate(2.9*side,8.1,z,3,.76,4.7,iron,.12)
        skin.plate((w+3.7)*side,-2.4,z,.78,.73,5.52,copper,.1)
        skin.plate(6.5*side,8.03,z,3.74,.43,3.9,graphite,.1,-side*.18)
        for(let j=-1;j<=1;j++) {
          skin.plate(6.5*side,8.3,z+j*1.21,3.5,.25,.57,worn,0,-side*.18)
          skin.plate((w+3.9)*side,3.92,z+j*1.55,.44,1.1,1.1,graphite)
          if(i>3 && (j+i)%4) lamps.plate((w+4.15)*side,3.94,z+j*1.55,.11,.44,.81,cabin)
        }
        if (i>3) lamps.plate(9*side,7.47,z,.48,.28,3.8,cabin)
        if (i>1 && i<7) {
          const wing = (7-i)*2.3
          skin.plate((16+wing*.5)*side,-3,z,wing+7,4,5.5,iron,1,-side*.14)
          skin.plate((18+wing)*side,-4,z,4,5,5.34,worn,.6)
        }
      }
    }
    // Stripped decks, cross-braces and buckled plating at the fracture.
    for(let k=0;k<5;k++) {
      const y=-5+k*2.54
      skin.plate(-10,y,14,12,.54,9+k%3,iron,.11)
      skin.plate(-15,y,13,1.2,.86,10,k===2?copper:worn,.14)
      for (let j=0;j<3;j++) {
        skin.plate(-14,y+1.14,10+j*3.3,.46,3.1,.43,worn,0,j%2?.54:-.54)
      }
    }
    for (const s of [-1,1]) {
      for(let j=0;j<4;j++) {
        const x=s*(3+j*1.95), length=10+rand()*13
        skin.plate(x,-5.3,15+length/2,1.35,.86,length,j===1?copper:worn,.19,s*.31)
        skin.plate(x,5.3,18+length*.3,.73,1.34,length*.72,iron,.2)
      }
      skin.plate(14*s,-1,-23,8.5,9,19,iron,1.5,s*.15)
      skin.plate(14*s,4,-25,5.6,2,13,worn,.43)
      skin.plate(15*s,-1,-33,6,6,1,graphite,.16)
      for(let j=0;j<6;j++) skin.plate(15*s,-3.5+j,-33.56,5.5,.35,.41,worn)
    }
    // Bridge gallery and two severed engine nacelles.
    skin.plate(0,10,-14,9,8,14,iron,1.6)
    skin.plate(0,15,-12,22,4,9,hull,1.2)
    skin.plate(0,15,-7.33,20,1.8,1,graphite)
    for (let i=-6;i<=6;i++) {
      if (i%5) lamps.plate(i*1.43,15,-6.8,1,.52,.26,cabin)
      skin.plate(i*1.28,18,-12,.37,rand()*12,1,worn)
    }
    for (const side of [-1,1]) {
      for (let i=0;i<6;i++) {
        skin.plate(side*17,-2,9-i*4,9,11,3.84,i%2?iron:worn,1.4)
        skin.plate(side*17,3.5,9-i*4,5,.8,3.5,i%3?graphite:copper,.21)
      }
      skin.plate(side*17,-2,11.2,7,8,1,graphite,.47)
      if (side===1) lamps.plate(side*17,-2,11.8,4.7,1,.3,ember)
    }
    for (let i=0;i<38;i++) {
      const x=rand()*17-8.5, y=rand()*11-5, z=21+rand()*8
      skin.plate(x,y,z,.5+rand()*1.9,.43+rand()*1.5,2*(z-17),i%4?iron:copper,.2,x*.12)
      if (i%5===1) lamps.plate(x,y,2*z-17,1.7,.86,.35,ember,0,x*.12)
    }
  }
  for (let i=0;i<44;i++) {
    const a=rand()*6.28,r=rand()*16+9
    const x=station?28+Math.sin(a)*r:Math.sin(a)*r
    const y=station?29+Math.cos(a)*r:Math.cos(a)*r*.8
    const z=station?(rand()-.5)*18:32+rand()*14
    skin.plate(x,y,z,.48+rand()*3.2,.25+rand()*1.1,.33+rand()*2.7,i%3?iron:worn,.14,a)
  }
  return { skin:skin.geometry(), lamps:lamps.geometry() }
}

type Salvage = ReturnType<typeof salvage>
function hulk(shape:Salvage) {
  const body=new Mesh(shape.skin,new MeshStandardMaterial({
    map:typeof document==='undefined'?null:flightPaint(), vertexColors:true, roughness:.61, metalness:.4, emissive:0x080d16, side:DoubleSide,
  }))
  const lights=new Mesh(shape.lamps,new MeshBasicMaterial({vertexColors:true,toneMapped:false}))
  const group=new Group()
  group.add(body,lights)
  return {group,body,lights}
}

const along = new Vector3(0,1,0)
export class ChaseDebris {
  readonly root=new Group()
  private readonly ship=salvage(false)
  private readonly ring=salvage(true)
  private readonly station=hulk(this.ring)
  private readonly fleet=hulk(this.ship)
  private readonly passing=hulk(this.ship)
  private readonly landmarks: ReturnType<typeof hulk>[]=[]
  private readonly obstacles=Array.from({length:MAX_WRECKS+1},()=>hulk(this.ship))
  private readonly pose=new Object3D()
  private readonly direction=new Vector3()
  private readonly rocks=new InstancedMesh(new IcosahedronGeometry(1,2),
    new MeshStandardMaterial({vertexColors:true,roughness:.87,flatShading:true}),MAX_METEORS)
  private readonly tails=new InstancedMesh(new ConeGeometry(1,1,14,9,true),
    new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,
      uniforms:{seconds:{value:0}},
      vertexShader:`varying vec2 tex;
        uniform float seconds;
        void main(){
          tex=uv;
          float t=uv.y, a=tex.x*6.283185;
          vec3 q=position;
          q.xz*=1.+.19*sin(4.*a-16.*t+seconds*9.)+.13*sin(7.*a-25.*t);
          q.xz+=vec2(sin(8.*t+seconds*4.),cos(12.*t+seconds*5.))*t*.24;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(q,1.);
        }`,
      fragmentShader:`varying vec2 tex;
        uniform float seconds;
        void main(){
          float a=tex.x*6.283185;
          float w=sin(a*9.+sin(a*6.+tex.y*9.)-tex.y*9.+seconds*8.);
          float heat=pow(1.-tex.y,2.1)*(.66+.27*w);
          gl_FragColor=vec4(1.,.12+.7*heat,.035+.42*heat,heat*1.32);
        }`,
    }),MAX_METEORS)

  constructor() {
    const {geometry}=this.rocks
    const position=geometry.getAttribute('position')
    const colors=position.clone(), paint=new Color()
    for (let i=0;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      const f=.86+.16*Math.sin(x*14+z*9)*Math.cos(y*13-z*4)
      position.setXYZ(i,x*f,y*f,z*f)
      paint.setHex(f<.759?0xff7226:f<.85?0x482728:0x6e5850)
      colors.setXYZ(i,paint.r,paint.g,paint.b)
    }
    geometry.setAttribute('color',colors)
    geometry.computeVertexNormals()
    this.rocks.frustumCulled=this.tails.frustumCulled=false
    this.root.add(this.station.group,this.fleet.group,this.passing.group,this.rocks,this.tails)
    for (const item of this.obstacles) this.root.add(item.group)
    for (const item of [this.station,this.fleet,this.passing]) {
      item.body.material.color.setHex(0x929eaf)
      item.lights.material.color.setHex(0x778292)
    }
  }

  update(view:ChaseView|undefined,frame:DebrisFrame,w:number,h:number) {
    const {age,stage,fleet,field}=frame, f=view ? view.focal(h) : raidCameraFocal(h)
    const t=frame.reduced ? 0 : age
    const cx=view ? view.eyeX(w) : w*.5, cy=view ? view.eyeY(h) : h*.5
    // Origin is the eye projection on the player plane. An offset at range
    // d therefore subtends 1/d of its near-plane angle.
    this.root.position.set(cx,h-cy,0)
    let live=0
    if (!view && frame.landmarks) for (const a of frame.landmarks) {
      if (a.alpha<=.01 || a.x<-a.size || a.x>w+a.size || a.y<-a.size || a.y>h+a.size) continue
      if (!this.landmarks[live]) {
        const item=hulk(this.ship)
        item.body.material.transparent=item.lights.material.transparent=true
        item.body.material.depthWrite=item.lights.material.depthWrite=false
        item.body.material.color.setHex(0x8b9eaf)
        this.landmarks.push(item)
        this.root.add(item.group)
      }
      const {body,lights,group}=this.landmarks[live++]
      const shape=a.station ? this.ring : this.ship
      body.geometry=shape.skin; lights.geometry=shape.lamps
      const distance=a.passing ? 2.3 : 4.3
      group.visible=true
      group.position.set((a.x-cx)*distance,(cy-a.y)*distance,(1-distance)*f)
      group.scale.setScalar(distance*a.size/(a.station ? 96 : 87))
      group.rotation.set(a.station ? .56 : 1.03,.48+.07*Math.sin(t*.09),-a.rotation,'ZXY')
      body.material.opacity=lights.material.opacity=a.alpha*(a.passing ? .85 : .55)
    }
    for(let i=live;i<this.landmarks.length;i++) this.landmarks[i].group.visible=false
    const flagship=this.fleet.group, ring=this.station.group
    flagship.visible=ring.visible=!!view && fleet>0
    if (view && fleet>0) {
      const d=12.6/(.65+fleet)
      const sway=view.cameraX, rise=view.cameraY-.407
      // The fleet emerges above Cinder as a distant silhouette.
      const approach=Math.min(1,fleet/.2)
      flagship.position.set(w*d*.364-sway*h,(.08*d+rise+.2*Math.sin(t*.06))*h,(1-d)*f)
      flagship.scale.setScalar(approach*h*(2.05+fleet*2.43)/82)
      flagship.rotation.set(.43+.035*Math.cos(t*.081),-.93,.38+.03*Math.sin(t*.061),'ZXY')
      ring.position.set(-w*d*.56-sway*h,(.095*d+rise)*h,(1-d*1.6)*f)
      ring.scale.setScalar(approach*h*4.7/95)
      ring.rotation.set(-.55,.69,.27+t*.015)
    }
    const sector=getRaidSectorLight(stage)
    const pass=(age-(sector?.wreckAt ?? Infinity))/3.8
    const near=this.passing.group
    near.visible=!!view && frame.flyby && !frame.reduced && pass>=0 && pass<1
    if (view && near.visible) {
      const side=Math.sign(sector!.sun[0])||1, d=7.5-6.55*pass
      near.position.set(side*w*1.5-view.cameraX*h,h*(.67-.59*pass+view.cameraY-.407),(1-d)*f)
      near.rotation.set(-.54,1.07,side*(.45+pass*.62))
      near.scale.setScalar(h*1.14/80)
      const fade=Math.min(1,pass*8,(1-pass)*6)
      this.passing.body.material.transparent=this.passing.lights.material.transparent=true
      this.passing.body.material.opacity=this.passing.lights.material.opacity=fade
    }
    let n=0
    const draw=(wreck:DerelictWreck,x:number,y:number,d:number,warp?:GravityWarp|null,alpha=1)=>{
      const item=this.obstacles[n++]
      if (!item) return
      const {group,body,lights}=item
      const shape=(wreck.variant ?? 8)>=4 ? this.ring : this.ship
      body.geometry=shape.skin; lights.geometry=shape.lamps
      group.visible=true
      group.position.set((x-cx)*d,(cy-y)*d,(1-d)*f)
      const roll=(wreck.rotation ?? 0)+.13*Math.sin(t*.27+wreck.phase)
      if (view) {
        group.scale.setScalar(wreck.width*view.laneWidth*h/(shape===this.ship ? 72 : 96))
        group.rotation.set(.46+.1*Math.sin(t*.24+wreck.phase),.93+.08*Math.sin(t*.13),roll,'ZXY')
      } else {
        const sx=wreck.width*w*.01*d,sy=wreck.height*h*.01*d
        if (shape===this.ship) group.scale.set(sx/70,sx/83,sy/88)
        else group.scale.set(sx/94,sy/90,sx/94)
        group.rotation.set((shape===this.ship ? 1.14 : .31)+.07*Math.sin(t*.24+wreck.phase),
          .16+.08*Math.sin(t*.13),-roll,'ZXY')
      }
      body.material.opacity=lights.material.opacity=alpha
      body.material.transparent=lights.material.transparent=alpha<1
      group.matrixAutoUpdate=!warp
      if (warp) {
        group.updateMatrix()
        warpBasis(group.matrix.elements,warp)
      }
    }
    for (const wreck of frame.wrecks)
      draw(wreck,wreck.x*w*.01,wreck.y*h*.01,view ? 1/view.scale(wreck) : 1.055,gravityWarp(field,wreck))
    if (field?.captures) for (const capture of field.captures) {
      if (capture.kind!=='wreck') continue
      const sample=sampleBlackHoleCapture(capture,field.age,field)
      if (sample) draw(capture.body,sample.x,sample.y,view ? 1/view.scale(capture.body) : 1.055,sample.warp,sample.alpha)
    }
    for (;n<this.obstacles.length;n++) this.obstacles[n].group.visible=false

    let count=0
    this.tails.material.uniforms.seconds.value=t
    const meteor=(rock:MeteorHazard,x:number,y:number,warp?:GravityWarp|null,fade=1)=>{
      if (count>=MAX_METEORS) return
      const d=view ? 1/view.scale(rock) : 1.025
      const r=rock.radius*fade*(view ? h*view.laneWidth : Math.sqrt(w*h)*d*.01)
      const {pose,direction}=this
      pose.position.set((x-cx)*d,(cy-y)*d,(1-d)*f)
      pose.scale.setScalar(r)
      pose.rotation.set(rock.phase+t,rock.id+t*.74,rock.phase)
      pose.updateMatrix()
      if (warp) warpBasis(pose.matrix.elements,warp)
      this.rocks.setMatrixAt(count,pose.matrix)
      if (view) direction.set(-rock.vx*h*view.laneWidth,0,-rock.vy*f*view.stride)
      else direction.set(-rock.vx*w,rock.vy*h,0)
      direction.normalize()
      pose.position.addScaledVector(direction,r*3.15)
      pose.quaternion.setFromUnitVectors(along,direction)
      pose.scale.set(r*1.25,r*6.3,r*1.25)
      pose.updateMatrix()
      this.tails.setMatrixAt(count++,pose.matrix)
    }
    for (const rock of frame.meteors) meteor(rock,rock.x*w*.01,rock.y*h*.01,gravityWarp(field,rock))
    if (field?.captures) for (const capture of field.captures) {
      if (capture.kind!=='meteor') continue
      const sample=sampleBlackHoleCapture(capture,field.age,field)
      if (sample) meteor(capture.body,sample.x,sample.y,sample.warp,Math.sqrt(sample.alpha))
    }
    this.root.visible=live>0 || near.visible || flagship.visible || count>0 || this.obstacles[0].group.visible
    for (const batch of [this.rocks,this.tails]) {
      batch.visible=count>0
      batch.count=count
      if (count) batch.instanceMatrix.needsUpdate=true
    }
  }
  dispose() {
    for (const shape of [this.ring,this.ship]) {shape.skin.dispose();shape.lamps.dispose()}
    for (const item of [this.station,this.fleet,this.passing,...this.obstacles,...this.landmarks]) {
      item.body.material.dispose();item.lights.material.dispose()
    }
    for (const mesh of [this.rocks,this.tails]) {mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()}
    this.root.removeFromParent()
  }
}
