import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import * as geometryUtils from 'three/addons/utils/BufferGeometryUtils.js'
import ts from 'typescript'
const { Matrix4, Vector3, Euler, Mesh, BufferGeometry, Float32BufferAttribute }=THREE

const source=name=>readFileSync(new URL('../src/components/games/raid/'+name+'.ts',import.meta.url),'utf8')
const modules=new Map([
  ['./utils',{clamp:(x,a,b)=>Math.max(a,Math.min(b,x))}],
  ['./constants',Object.fromEntries([...source('constants').matchAll(/export const (MAX_METEORS|MAX_ION_STRIKES|MAX_WRECKS|NUKE_FLASH_SECONDS|RANDOM_EVENT_WARNING_SECONDS) = ([.\d]+)/g)].map(([,k,v])=>[k,+v]))],
  ['pixi.js',{Matrix:class {}}],
  ['three',THREE],
  ['three/addons/utils/BufferGeometryUtils.js',geometryUtils],
])
function load(name) {
  if (modules.has(name)) return modules.get(name)
  assert(name.startsWith('./'),'unexpected dependency '+name)
  const code=ts.transpileModule(source(name.slice(2)),{compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,
  }}).outputText
  const exports={}
  modules.set(name,exports)
  Function('exports','require',code)(exports,load)
  return exports
}
const {HullExhaust,fighterSockets}=load('./hullExhaust')
const {FlightEffects}=load('./chaseScenery')
const {ChaseFlight}=load('./chaseFlight')
const {ChaseView,MAX_FLIGHT_BOLTS}=load('./chaseView')
const {BLACK_HOLE_AXIS_RATIO}=load('./events')
const near=(a,b)=>assert(Math.abs(a-b)<.0001,a+' differs from '+b)

// Project the manifest points through bank, pitch, heading, translation and
// non-uniform scaling, including paired and vertically separated nozzles.
const jets=new HullExhaust()
const manifest=JSON.parse(readFileSync('public/assets/ships/models/v1/manifest.json','utf8'))
const port=new Vector3(),tail=new Vector3(),m=new Matrix4()
const geometry=new BufferGeometry()
geometry.setAttribute('position',new Float32BufferAttribute([-.18,.46,0, 0,.29,0, .18,.46,0],3))
const sockets=fighterSockets(new Mesh(geometry),'fighterNeedle')
near(sockets[0][1],.29*288)
for (const pitch of [0,-1.47,-1.9]) for(const bank of [-.71,0,.72]) {
  const hull=new Matrix4().makeRotationFromEuler(new Euler(pitch,bank,.43,'YXZ'))
    .scale(new Vector3(.18,.21,.18)).setPosition(263,389,-216)
  for(const [key,nozzles] of [['scout',sockets],...Object.entries(manifest).map(([k,v])=>[k,v.nozzles])]) {
    jets.begin()
    jets.add(hull,nozzles,.7,1,1100,key==='scout')
    jets.present()
    assert.equal(jets.mesh.count,nozzles.length)
    nozzles.forEach(([x,y,z,width],i)=>{
      jets.mesh.getMatrixAt(i,m)
      port.set(x,y,z).applyMatrix4(hull)
      near(port.distanceTo(new Vector3().setFromMatrixPosition(m)),0)
      tail.set(0,-1,0).applyMatrix4(m).sub(port).normalize()
      near(tail.dot(new Vector3(0,key==='scout'?1:-1,0).transformDirection(hull)),1)
      near(new Vector3().setFromMatrixColumn(m,0).length(),width*.5*.18)
    })
  }
}
jets.begin();jets.present()
assert.equal(jets.mesh.visible,false)
jets.dispose();geometry.dispose()

const crew=load('./chaseCrew').createDeckCrew()
crew.update(1)
const poseAtRest=crew.mesh.instanceMatrix.array.slice()
assert.ok(crew.mesh.count>=200 && crew.mesh.count<=crew.mesh.instanceMatrix.count)
crew.update(1.4)
assert.notDeepEqual(crew.mesh.instanceMatrix.array,poseAtRest)
crew.dispose()
const effects=new FlightEffects()
const shot=(kind,id=1)=>Object.freeze({id,kind,x:37,y:29,vx:5,vy:-48,radius:2,life:.5,maxLife:1,angle:.61})
const frame={
  reduced:false,age:20,stage:7,fleet:0,flyby:false,field:null,meteors:[],wrecks:[],
  hole:{x:31,y:48,radius:7,direction:1},rift:{age:3,duration:9,warning:0},
  solar:{warning:0,age:1.48,seed:4},strikes:[{id:3,x:68,width:5,warmup:0,life:.6,duration:.68}],
  shots:[shot('pulse'),shot('rocket')],guestShots:[shot('homing')],
  enemyShots:[shot('orbShot'),shot('beam'),shot('needle'),shot('poisonCloud'),shot('squidSpine'),shot('venomSpit'),shot('snakeFang'),
    shot('squidInk'),shot('squidBubble'),shot('devilSnakeHead')],
}
const pilot={x:50,y:82,ship:{speed:1},mesiahScoutDrones:[],mesiahDrones:[]}
const flight=new ChaseFlight(),chase=new ChaseView(flight)
flight.begin(pilot,1,true)
for (const mode of ['vertical','chase','landscape','vertical']) {
  const view=mode==='chase' ? chase : undefined
  const [w,h]=view ? [844,390] : [390,844]
  if (view) {
    view.update(1000,1,pilot,false,false,false,0,undefined,undefined,w/h)
    view.list(frame.shots,'bolt')
    view.list(frame.guestShots,'bolt')
    view.list(frame.enemyShots,'incoming')
  }
  effects.update(view,w,h,{...frame,landscape:mode==='landscape'})
  assert.equal(effects.submitted.size,12)
  assert(!effects.submitted.has(frame.enemyShots.at(-1)),'special art left for its own renderer')
  assert(effects.root.visible)
  effects.root.updateMatrixWorld()
  const {singularity,beams,columns,banks}=effects.phenomena
  assert.equal(beams.filter(x=>x.visible).length,1)
  assert.equal(banks.filter(x=>x.visible).length,2)
  assert.equal(columns.filter(x=>x.visible).length,1)
  const shells=effects.tracers.root.children[1]
  assert.equal(shells.count,2)
  const attr=shells.geometry.attributes
  assert.deepEqual(Array.from(attr.seeker.array.slice(0,2)),[0,1])
  assert.equal(attr.position.count,attr.alt_position.count)
  assert.notDeepEqual(attr.position.array,attr.alt_position.array)
  assert.notDeepEqual(attr.color.array,attr.alt_color.array)
  assert.equal(effects.tracers.root.children[2].count,7)
  if (!view) {
    const c=singularity.core.getWorldPosition(new Vector3())
    near(c.x,.31*w);near(c.y,.52*h)
    near(singularity.root.scale.x,.07*w)
    near(singularity.root.scale.y,.07*h/BLACK_HOLE_AXIS_RATIO)
    near(columns[0].position.x,.18*w)
    const beam=beams[0],angle=frame.enemyShots[1].angle
    const end=new Vector3(0,1,0).applyMatrix4(beam.matrixWorld)
    near((end.x/w-.37)*Math.sin(angle)-(1-end.y/h-.29)*Math.cos(angle),0)
    const mesh=effects.tracers.root.children[0]
    const pos=mesh.geometry.attributes.position,shape=mesh.geometry.attributes.shape
    const d=1-pos.getZ(2)/load('./raidView').raidCameraFocal(h)
    const dx=5*w,dy=-48*h,mag=Math.hypot(dx,dy)
    const radius=mag*.01*.073/shape.getZ(2)
    near((pos.getX(2)+pos.getX(3))/(2*d)-radius*dx/mag,(.37-.5)*w)
    near(-(pos.getY(2)+pos.getY(3))/(2*d)-radius*dy/mag,(.29-.5)*h)
  }
}
// Follow the actual mesh from a wing to the impact and back into the
// inactive pool. The wake reuses its buffer even through the apex.
{
  const fx=effects.special
  const strike={startX:51.48,startY:81.16,startLift:.48,targetX:67,targetY:24,targetLift:4,age:0,duration:.82}
  const wake=fx.wake.geometry.attributes.position
  const impact={x:strike.targetX,y:strike.targetY,lift:strike.targetLift}
  let priorZ=Infinity
  for(let i=0;i<=60;i++) {
    strike.age=strike.duration*i/60
    fx.update(chase,844,390,{strike})
    assert(fx.root.visible && fx.rocket.visible && !fx.core.visible)
    assert.equal(wake,fx.wake.geometry.attributes.position)
    assert(wake.array.every(Number.isFinite))
    assert(fx.rocket.position.z<priorZ)
    priorZ=fx.rocket.position.z
    const nose=new Vector3(0,1,0).applyQuaternion(fx.rocket.quaternion)
    if(i===0)assert(nose.y>0 && nose.z<0)
    if(i===60)assert(nose.y<0 && nose.z<0)
  }
  const contact=fx.rocket.position.clone()
  fx.update(chase,844,390,{flash:1.15,impact})
  assert(!fx.rocket.visible && !fx.wake.visible && fx.core.visible && fx.wave.visible)
  near(contact.distanceTo(fx.core.position),0)
  const radius=fx.wave.scale.x
  fx.update(chase,844,390,{flash:.7,impact})
  assert(fx.wave.scale.x>radius && fx.light.energy>0)
  fx.update(chase,844,390,{field:{age:1.15,depth:3,scaleX:8.44,scaleY:3.9,
    hole:{x:55,y:42,direction:1},captures:[{kind:'nuke',at:1,contact:{x:51,y:42}}]}})
  assert(fx.rocket.visible && !fx.core.visible && !fx.wave.visible && !fx.wake.visible)
  fx.update(chase,844,390,{})
  assert(!fx.root.visible && fx.light.energy===0)
  fx.update(undefined,390,844,{strike})
  assert(!fx.root.visible)
}
const paintTest=['needle','laser','spread','scatter'].map((k,i)=>shot(k,i))
effects.update(undefined,390,844,{...frame,shots:paintTest,guestShots:[],enemyShots:[]})
const colorData=effects.tracers.root.children[0].geometry.attributes.tint
assert.deepEqual(paintTest.map((_,i)=>colorData.getW(i*4)),[0,0,1,2])
assert.ok(colorData.getY(12)>colorData.getX(12) && colorData.getY(12)>colorData.getZ(12))
assert.equal(colorData.updateRanges[0].count,paintTest.length*4*4,'upload the final projectile color and atlas index')
const bubble=shot('squidBubble')
effects.update(undefined,390,844,{...frame,shots:[],guestShots:[],enemyShots:[bubble],strikes:[],rift:null,solar:null})
assert(effects.root.visible && effects.submitted.has(bubble))
assert(!effects.tracers.root.children[0].visible,'no stale ribbons with standalone volumes')
const overflow=Array.from({length:MAX_FLIGHT_BOLTS+1},(_,i)=>shot('pulse',i))
effects.update(undefined,390,844,{...frame,shots:overflow,enemyShots:[],guestShots:[]})
assert.equal(effects.submitted.size,MAX_FLIGHT_BOLTS)
assert(!effects.submitted.has(overflow.at(-1)),'overflow falls back instead of disappearing')
effects.update(undefined,390,844,{...frame,shots:[],enemyShots:[],guestShots:[],strikes:[],rift:null,solar:null})
assert.equal(effects.submitted.size,0)
assert.equal(effects.root.visible,false)
let released=0
for(const mesh of effects.special.root.children) {
  mesh.geometry.addEventListener('dispose',()=>released++)
  mesh.material.addEventListener('dispose',()=>released++)
}
effects.dispose()
assert.equal(released,effects.special.root.children.length*2)
console.log('Flight effects passed across view changes, nozzle transforms, beam paths, guest shots and pool limits')
