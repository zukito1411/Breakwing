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
let tipDepth=0,tipWidth=0,ballWidth=0
for(let i=0;i<position.count;i++){
  if(mechPivot.getX(i)!==boot.userData.pivot)continue
  const y=position.getY(i), z=position.getZ(i), width=2*Math.abs(position.getX(i))
  if(z<tipDepth){tipDepth=z;tipWidth=0}
  if(z===tipDepth)tipWidth=Math.max(tipWidth,width)
  if(z< -21 && z> -29)ballWidth=Math.max(ballWidth,width)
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
assert.ok(tipDepth< -37 && tipWidth>0 && tipWidth<ballWidth*.2)
// The center of the lens projects beyond its surround and tapers to the lower point.
let ridge=0, bezel=0, keel=0
for(let i=0;i<position.count;i++){
  if(mechPivot.getX(i)!==rig.chest.userData.pivot)continue
  const x=Math.abs(position.getX(i)),y=position.getY(i),depth=-position.getZ(i)
  if(x<1 && y>27 && y<32)ridge=Math.max(ridge,depth)
  if(x>8 && x<10 && y>21 && y<34)bezel=Math.max(bezel,depth)
  if(x<1 && y>14 && y<17)keel=Math.max(keel,depth)
}
assert.ok(bezel>20 && keel>20 && ridge>bezel+5 && ridge>keel+5)
const shield=rig.reborns.shield
assert.equal(shield.parent,rig.sides.find(p=>p.side===-1).elbow)
// Measure the shell without the articulated Fangs or the mounting hardware.
let top=0,bottom=0,span=0,faceDepth=0,hubSpan=0
for(let i=0;i<position.count;i++){
  if(mechPivot.getX(i)!==shield.userData.pivot)continue
  const y=position.getY(i)*shield.scale.y, width=2*Math.abs(position.getX(i))*shield.scale.x
  top=Math.max(top,y)
  bottom=Math.min(bottom,y)
  span=Math.max(span,width)
  if(Math.abs(y)<10)hubSpan=Math.max(hubSpan,width)
  faceDepth=Math.max(faceDepth,-position.getZ(i)*shield.scale.z)
}
const length=top-bottom
assert.ok(length>110 && span>28 && length/span>3.4 && faceDepth<10)
// The spindle belongs behind the broad central armor, with shell on both sides.
assert.ok(top/length> .32 && top/length< .5 && hubSpan>span*.9)
const {rifleBrace}=rig.reborns
assert.equal(rifleBrace.parent,rig.sides.find(p=>p.side===1).elbow)
for(const [inspection,crouch,fold,slash,charge,burst] of [[true,0,0,0],[false,1,0,0],[false,0,.5,0],
  [false,0,1,0],[false,0,0,.29],[false,0,0,0,1],[false,0,0,0,1,{age:2}]]){
  poseMechHull(rig,{key:'reborns',landscape:true,inspection,crouch,reborns:{fold,slash,charge,burst}},false,0,0)
  // The mounting pin must stay on the elbow bearing regardless of pitch.
  const pin=new Vector3(0,0,9.23).applyMatrix4(shield.matrix)
  assert.ok(pin.distanceTo(new Vector3(10.57,-22,0))<.01)
  // Both ends of the brace must stay attached as the wrist changes angle.
  const hinge=rig.reborns.rifle.localToWorld(new Vector3(0,-20,-3.62))
  assert.ok(rifleBrace.localToWorld(new Vector3(0,-42,0)).distanceTo(hinge)<.01)
  assert.ok(rifleBrace.position.distanceTo(new Vector3(0,-15,10.4))<.01)
  if(inspection || crouch===1){
    const tip=rig.frame.worldToLocal(shield.localToWorld(new Vector3(0,bottom/shield.scale.y,0)))
    const deck=rig.frame.worldToLocal(boot.localToWorld(new Vector3(0,-18.8,0)))
    assert.ok(tip.y>deck.y)
  }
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
// Holding the button preserves flight in both forms. Only the intro can
// start the five-second hunt stance.
const [left,right]=[-1,1].map(side=>rig.sides.find(p=>p.side===side))
const point=(bone,y=0,z=0)=>rig.frame.worldToLocal(bone.localToWorld(new Vector3(0,y,z)))
const {saber,rifle}=rig.reborns
for(const fold of [0,1])for(const [landscape,chase] of [[false,false],[true,false],[false,true]]){
  const hold=charge=>{
    poseMechHull(rig,{key:'reborns',landscape,reborns:{charge,fold}},chase,.4,770,.3)
    hull.updateMatrixWorld(true)
    assert.equal(saber.scale.z,0)
    return [rig.frame,rig.chest,rig.head,rifle,shield,left.knee,right.knee,left.boot,right.boot]
      .flatMap(b=>b.matrixWorld.toArray())
  }
  const normal=hold(0)
  for(const charge of [.3,.5,.8,1])assert.deepEqual(hold(charge),normal)
}
function checkHunt(){
  hull.updateMatrixWorld(true)
  const grip=point(saber,-6,-14),tip=point(saber,-6,-101)
  const stock=point(rifle),muzzle=point(rifle,-82,-12)
  assert.ok(grip.x< -55 && tip.x<grip.x-110 && tip.y>grip.y+20 && tip.y<grip.y+55)
  assert.ok(stock.x>55 && muzzle.x>stock.x+65 && muzzle.y<stock.y-15)
  assert.ok(Math.abs(point(left.knee).y-point(right.knee).y)<1e-6)
  assert.ok(point(right.boot).x-point(left.boot).x>90)
  assert.ok(rig.transforms.every(t=>t.local.elements.every(Number.isFinite)))
  return [tip,muzzle,point(right.boot),point(left.boot)]
}
poseMechHull(rig,{key:'reborns',landscape:false,reborns:{charge:1,fold:1},rebornsWindup:.69},false,0,0)
const introPose=checkHunt()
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
  const chase=new ChaseFlight()
  chase.begin(pilot,1,true)
  for(const charge of [0,0,.25,.6,1]){
    tick([boss],charge)
    assert.ok(pilot.reborns.pods.slice(0,4).every(b=>!b.out))
    const start=rounds.length
    fire()
    const salvo=rounds.slice(start)
    assert.deepEqual(salvo.map(s=>s.gnPort),[1,2,3,4])
    assert.ok(salvo.every(s=>s.gnLock===boss.id && s.pierce===5))
    assert.equal(pilot.fireCooldown,.51)
    for(const shot of salvo)chase.launch(shot,pilot)
    assert.equal(new Set(salvo.map(s=>s.x)).size,4)
  }
  const near={x:51,y:78,radius:2,hp:2000,id:23}
  tick([near])
  assert.ok(near.egnerTime>0 && pilot.reborns.cable)
  assert.ok(rebornsReady(pilot,true))
  assert.ok(switchReborns(pilot,true,23))
  assert.equal(pilot.invuln,1)
  assert.ok(!rebornsReady(pilot,true))
  hits.length=0
  for(let i=1;i<=5*hz;i++){
    tick()
    const s=pilot.reborns
    assert.ok(s.charge> .99999 && s.burst && s.pods.every(b=>b.out>.99999))
    if(i<5*hz)assert.ok(!s.burst.beam)
    if(i%hz===0){
      assert.equal(hits.filter(h=>!h.finish).length,3*(1+Math.floor((i/hz-.25+1e-7)/.15)))
    }
    if(i===1 || i===hz*3 || i===hz*5){
      const copy=clonePlayer(pilot)
      assert.notEqual(copy.reborns.pods[0],s.pods[0])
      for(const [landscape,chase] of [[false,false],[true,false],[true,true]]){
        poseMechHull(rig,{key:'reborns',landscape,reborns:s},chase,i===1?-1:1,i*1000/hz,.65,false,0,undefined,view)
        checkHunt().forEach((v,k)=>assert.ok(v.distanceTo(introPose[k])<1e-5))
      }
    }
  }
  assert.equal(hits.length,97)
  assert.ok(pilot.reborns.burst.beam.flash>0)
  for(let i=0;i<Math.ceil(hz*.32);i++)tick()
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
// No stockpiled hits across an empty field. Reacquire an arriving
// enemy on the next pulse and stop hitting a target when it dies.
{
  const p=getInitialPlayer(getShipByKey('coreLander'),'reborns')
  Object.assign(p,{hp:10,specialCooldown:0,x:50,y:78})
  assert.ok(switchReborns(p,true,23))
  const targets=[{id:1,x:30,y:35,hp:50,radius:4},{id:2,x:72,y:15,hp:50,radius:4}]
  const ids=[]
  const tick=(dt,list)=>advanceReborns(p,dt,0,18,flight,list,[],e=>ids.push(e.id))
  tick(1.1,[])
  assert.equal(ids.length,0)
  tick(.1,targets)
  assert.equal(ids.length,3)
  targets[0].hp=0
  tick(.16,targets)
  assert.deepEqual(ids.slice(3),[2,2,2])
  assert.ok(p.reborns.pods.every(b=>b.lock===2))
  tick(.08,[])
  assert.ok(p.reborns.pods.every(b=>!b.flash && b.lock===undefined))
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
