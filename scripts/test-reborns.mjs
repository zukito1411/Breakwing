import assert from 'node:assert/strict'
import { build } from 'esbuild'

const code=await build({stdin:{resolveDir:process.cwd()+'/src/components/games/raid',contents:`
  export * from './reborns'
  export {buildRebornsHull} from './rebornsArmor'
  export {buildRaiserHull} from './raiserArmor'
  export {rigMechHull,poseMechHull} from './mechHullRig'
  export {RaiserWake} from './raiserWake'
  export {getInitialPlayer,getShipByKey,clonePlayer,refitDockedGundam} from './state'
  export {ChaseFlight} from './chaseFlight'
  export {Vector3} from 'three'
`},bundle:true,write:false,format:'esm',platform:'browser',define:{'import.meta.env.BASE_URL':'"/"','import.meta.env.DEV':'false'}})
const {advanceReborns,fireReborns,rebornsReady,switchReborns,buildRebornsHull,buildRaiserHull,
  rigMechHull,poseMechHull,RaiserWake,getInitialPlayer,getShipByKey,clonePlayer,refitDockedGundam,
  ChaseFlight,Vector3}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].contents).toString('base64'))

const hull=buildRebornsHull(null),rig=rigMechHull(hull),flight=new ChaseFlight()
const geo=hull.children.find(o=>o.isMesh).geometry
assert.equal(new Set(rig.reborns.fangs.map(f=>f.bone)).size,12)
// Deck contact is split. An uninterrupted slab from toe to heel would
// satisfy a level-sole check but fill in the arch on the side of the model.
const boot=rig.sides[0].boot
const {position,mechPivot}=geo.attributes
let toe=false,heel=false,arch=false
for(let i=0;i<position.count;i++){
  if(mechPivot.getX(i)!==boot.userData.pivot)continue
  const y=position.getY(i), z=position.getZ(i)
  assert.ok(y>=-18.801)
  if(y< -18.79){
    if(z< -23)toe=true
    if(z>4)heel=true
    assert.ok(z< -20 || z>4)
  }
  if(z> -10 && z<0){
    assert.ok(y> -12)
    arch=true
  }
}
assert.ok(heel && toe && arch)
const shield=rig.reborns.shield
assert.equal(shield.parent,rig.sides.find(p=>p.side===-1).elbow)
for(const [inspection,crouch,fold,slash] of [[true,0,0,0],[false,1,0,0],[false,0,.5,0],[false,0,1,0],[false,0,0,.29]]){
  poseMechHull(rig,{key:'reborns',landscape:true,inspection,crouch,reborns:{fold,slash}},false,0,0)
  // The mounting pin must stay on the elbow bearing regardless of pitch.
  const pin=new Vector3(0,-7.2,9.23).applyMatrix4(shield.matrix)
  assert.ok(pin.distanceTo(new Vector3(10.57,-17,0))<.01)
  for(const rear of rig.reborns.heels)assert.equal(rear.scale.z>1,fold>0)
}
// The rear optic clears the collar before the turn completes.
const {eye,hips}=rig.reborns
poseMechHull(rig,{key:'reborns',reborns:{fold:0}},false,0,0)
const stowed=eye.position.y
poseMechHull(rig,{key:'reborns',reborns:{fold:.55}},false,0,0)
assert.ok(eye.position.y>stowed+10 && eye.position.y>rig.head.position.y)
// Check actual leg displacement relative to the torso, as well as the
// absence of individual leg animation. Side view projects along local Z.
for(const [landscape,chase] of [[false,false],[true,false],[false,true]]){
  const stance=turn=>{
    poseMechHull(rig,{key:'reborns',landscape,reborns:{fold:1}},chase,
      landscape?0:turn,turn>0?940:330,landscape?turn:0)
    hull.updateMatrixWorld(true)
    for(const [i,{bone}] of rig.reborns.fangs.slice(0,4).entries()){
      const tip=rig.chest.worldToLocal(bone.localToWorld(new Vector3(0,-74,0)))
      assert.ok(Math.abs(tip.x)>70 && (i<2?tip.y>90:tip.y< -10))
    }
    assert.ok(turn*rig.frame.rotation.z>0)
    const lens=new Vector3(0,0,-1).transformDirection(eye.matrixWorld)
    assert.ok(lens.z<0)
    if(landscape)assert.ok(lens.x>.25)
    for(const p of rig.sides){
      const toe=rig.frame.worldToLocal(p.boot.getWorldPosition(new Vector3()))
      const rest=toe.clone().sub(hips.position).applyQuaternion(hips.quaternion.clone().invert()).add(hips.position)
      const drift=toe.sub(rest)
      assert.ok(turn*(landscape?-drift.z:drift.x)>12)
    }
    return rig.sides.flatMap(p=>[p.thigh,p.knee,p.boot].flatMap(b=>b.matrix.elements.map(v=>Math.round(v*1e6)||0)))
  }
  assert.deepEqual(stance(-1),stance(1))
  poseMechHull(rig,{key:'reborns',landscape,reborns:{fold:1}},chase,0,0)
  assert.equal(hips.quaternion.w,1)
  assert.equal(eye.rotation.y,Math.PI)
  poseMechHull(rig,{key:'reborns',landscape,reborns:{fold:1}},chase,1,0,1,true)
  assert.equal(hips.quaternion.w,1)
}
// Check the held charge and its close-up in suit space.
for(const rebornsWindup of [0,.69]){
  poseMechHull(rig,{key:'reborns',landscape:false,reborns:{charge:1,fold:1},rebornsWindup},false,0,0)
  hull.updateMatrixWorld(true)
  const {saber,rifle}=rig.reborns
  const point=(bone,y,z)=>rig.frame.worldToLocal(bone.localToWorld(new Vector3(0,y,z)))
  const fist=point(saber,-6,0),blade=point(saber,-6,-101)
  assert.ok(fist.x< -75 && blade.y-fist.y>90)
  const [left,right]=[-1,1].map(side=>rig.sides.find(p=>p.side===side))
  assert.ok(point(right.knee,0,0).y>point(left.knee,0,0).y+15)
  if(rebornsWindup){
    const muzzle=point(rifle,-82,-12)
    assert.ok(muzzle.x>90 && muzzle.z< -75)
  }
}
const view={eye:new Vector3(200,400,1100),width:400,height:800}
for(const hz of [30,60,120]){
  const pilot=getInitialPlayer(getShipByKey('coreLander'),'reborns')
  Object.assign(pilot,{x:50,y:83,hp:10,invuln:0,specialCooldown:0})
  const boss={x:50,y:15,id:1,radius:6,isBoss:true,hp:1e6}
  const hits=[],rounds=[]
  const hostile=Array.from({length:6},()=>({x:51,y:78,radius:1,kind:'enemy'}))
  const tick=(enemies=[boss],charge=0)=>advanceReborns(pilot,1/hz,charge,20,flight,enemies,hostile,(enemy,power,finish)=>hits.push({enemy,power,finish}))
  const fire=()=>{pilot.fireCooldown=0;fireReborns(pilot,20,[boss],s=>rounds.push(s))}
  for(let i=0;i<5;i++)fire()
  assert.deepEqual(rounds.map(s=>s.pierce),[0,0,0,0,4])
  tick()
  assert.equal(hostile.length,2)
  for(let i=0;i<hz;i++)tick()
  assert.ok(hits.length>=4 && hostile.length===2)
  assert.ok(switchReborns(pilot,false,23))
  assert.ok(!rebornsReady(pilot,false))
  for(let i=0;i<hz;i++)tick()
  assert.equal(pilot.reborns.fold,1)
  for(let i=0;i<3;i++)fire()
  assert.deepEqual(rounds.slice(5).map(s=>s.gnPort),[1,2,1,2,3,4])
  const near={x:51,y:78,radius:2,hp:2000,id:23}
  tick([near])
  assert.ok(near.egnerTime>0 && pilot.reborns.cable)
  assert.ok(rebornsReady(pilot,true))
  assert.ok(switchReborns(pilot,true,23))
  assert.equal(pilot.invuln,1)
  assert.ok(!rebornsReady(pilot,true))
  hits.length=0
  for(let i=0;i<hz*1.4;i++){
    tick()
    if(i===Math.floor(hz*.55)){
      const s=pilot.reborns
      assert.equal(s.pods.filter(b=>b.out===1).length,12)
      const copy=clonePlayer(pilot)
      assert.notEqual(copy.reborns.pods[0],s.pods[0])
      for(const [landscape,chase] of [[false,false],[true,false],[true,true]]){
        poseMechHull(rig,{key:'reborns',landscape,reborns:s},chase,0,0,0,false,0,undefined,view)
        assert.ok(rig.transforms.every(t=>t.local.elements.every(Number.isFinite)))
      }
    }
  }
  assert.equal(hits.length,37)
  assert.equal(hits.filter(h=>h.finish).length,1)
  assert.equal(pilot.reborns.burst,undefined)
  assert.equal(pilot.reborns.fold,1)
  assert.ok(pilot.reborns.pods.slice(0,4).every(b=>b.out===0))
  for(let i=0;i<hz;i++)tick()
  assert.ok(switchReborns(pilot,false,23))
  for(let i=0;i<hz;i++)tick([near])
  assert.ok(hits.some(h=>h.enemy===near))
  refitDockedGundam(pilot,'ooRaiser')
  assert.equal(pilot.reborns,undefined)
}
for(const [key,model,green] of [['reborns',hull,0],['ooRaiser',buildRaiserHull(null),1]]){
  const r=rigMechHull(model)
  poseMechHull(r,{key,landscape:false},false,0,0)
  model.updateMatrixWorld(true)
  const wake=new RaiserWake(r,model.children.find(o=>o.isMesh).geometry)
  wake.update(r,30,false,false,1)
  const g=wake.root.children[0].geometry
  assert.ok(g.instanceCount>=4)
  for(let i=0;i<g.instanceCount;i++)assert.equal(g.attributes.light.getZ(i),green)
  wake.dispose()
}
console.log('Reborns',geo.index.count/3,'triangles,',rig.transforms.filter(t=>t.bone.userData.pivot!==undefined).length,'rigid panels. Transformation, volley, interception, whip, burst, refit and both wakes OK.')
