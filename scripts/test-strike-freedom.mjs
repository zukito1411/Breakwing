// Run with node scripts/test-strike-freedom.mjs
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const bundle=await build({stdin:{resolveDir:process.cwd()+'/src/components/games/raid',contents:`
  export * from './dragoons'
  export * from './chaseFlight'
  export * from './chaseView'
  export * from './mechBody'
  export * from './mechHullRig'
  export * from './dragoonBeams'
  export { SpecialPress, epyonCooldown } from './epyon'
  export { freedomTip, podLength } from './freedomArmor'
`},bundle:true,write:false,format:'esm',platform:'browser'})
const {ChaseFlight,ChaseView,launchDragoons,advanceDragoons,fireFreedomRifles,HUNT_START,RETURN_START,FULL_BURST_END,FULL_BURST_SECONDS,
  SpecialPress,epyonCooldown,startFreedom,freedomReady,freedomTip,podLength,DOCKED,releasePose,buildMechHull,rigMechHull,poseMechHull,DragoonBeams}=
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const owner={x:50,y:82,hp:5}, flight=new ChaseFlight()
const boss={id:12,hp:1e6,maxHp:1e6,x:50,y:16,radius:9,isBoss:true}
assert.equal(RETURN_START-HUNT_START,5)
assert.equal(FULL_BURST_SECONDS,1)
assert.equal(releasePose(HUNT_START),1)
assert.equal(releasePose(DOCKED),1)
for(const hz of [30,60,120]){
  flight.begin(owner,hz,true)
  const s=owner.dragoons=launchDragoons(owner,40)
  const counts=Array(8).fill(0)
  for(let frame=0;frame<hz*8;frame++){
    boss.x=50+32*Math.sin(frame/hz*2)
    const done=advanceDragoons(s,1/hz,owner,flight,[boss],(e,p,damage)=>{
      assert.equal(e,boss)
      assert.ok(s.age>=HUNT_START && s.age<RETURN_START && damage>0)
      counts[s.pods.indexOf(p)]++
    })
    if(done)break
    if(frame%(hz/10)===0){
      const shots=[]
      fireFreedomRifles(owner,40,shot=>{flight.launch(shot,owner);shots.push(shot)})
      assert.deepEqual(shots.map(t=>t.railSide),[-1,1])
      assert.ok(shots.every(t=>t.kind==='freedomRay' && t.vy<0 && t.damage>0))
      assert.ok(shots[0].x<owner.x && shots[1].x>owner.x)
    }
    if(s.age>=HUNT_START && s.age<RETURN_START)for(const [i,p] of s.pods.entries()){
      assert.ok(p.y<owner.y)
      for(const q of s.pods.slice(0,i))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>10.9)
    }
  }
  assert.deepEqual(counts,Array(8).fill(10))
  assert.ok(s.age<7)
}
flight.begin(owner,6,false)
const targets=Array.from({length:8},(_,id)=>({id,hp:2,x:9+id*11,y:20,radius:2}))
const salvo=launchDragoons(owner,40)
const step=(seconds,enemies)=>{
  for(let i=0;i<Math.round(seconds*60);i++)advanceDragoons(salvo,1/60,owner,flight,enemies,()=>{})
}
step(.8,targets)
assert.equal(new Set(salvo.pods.map(p=>p.target)).size,8)
step(.55,[])
assert.ok(salvo.pods.every(p=>p.target===-1 && !p.flash))
step(.55,[boss])
assert.ok(salvo.pods.every(p=>p.target===boss.id))

const model=buildMechHull(false,null,'strikeFreedom'), rig=rigMechHull(model)
const {mechPivot,position}=model.children.find(child=>child.isMesh).geometry.attributes
const railVertices=[]
for(let i=0;i<position.count;i++)if(mechPivot.getX(i)===rig.hipRails.userData.pivot)
  railVertices.push(model.position.clone().fromBufferAttribute(position,i))
assert.ok(railVertices.length>0)
const bindings=rig.sides.flatMap(s=>s.binders)
const pods=bindings.map(b=>b.pod)
assert.equal(new Set(pods).size,8)
assert.equal(new Set(bindings.map(b=>b.blade)).size,8)
const beams=new DragoonBeams()
const exhaust={add(){}}
function effects(){
  model.updateMatrixWorld(true)
  beams.begin()
  beams.add(rig,exhaust,0,1)
  beams.present()
}
const view={width:900,height:500,eye:model.position.clone().set(450,335,548)}
const draw={key:'strikeFreedom',landscape:false}
const pose=(lift)=>poseMechHull(rig,draw,!!view.chase,0,0,lift,false,0,undefined,view)
pose(0)
const open=bindings[0].rail.rotation.z
const angles=()=>bindings.map(b=>b.rail.rotation.z)
const cruising=angles()
// In both resting views the bores hang straight in chest space, even
// when we return from the wide strike pose.
for(const fold of [1,0]){
  const inspection={pitch:0,focus:0,fold}
  poseMechHull(rig,{...draw,inspection,burning:1},false,0,0)
  poseMechHull(rig,{...draw,inspection},false,0,0)
  for(const {rail} of rig.sides){
    const inChest=y=>rig.chest.worldToLocal(rail.localToWorld(model.position.clone().set(0,y,freedomTip[2])))
    const bore=inChest(freedomTip[1]).sub(inChest(0)).normalize()
    assert.ok(Math.abs(bore.x)<.02 && bore.y<-.9,'inspection rifle splayed out from the wrist')
  }
}
// The rear inspection shows the same four rays per side as free flight.
assert.deepEqual(angles(),cruising)
for(const side of rig.sides){
  const [a,b,c,d]=side.binders.map(b=>-b.rail.rotation.z)
  assert.ok(a<Math.PI/4 && b<Math.PI/2 && c>Math.PI/2 && d>3*Math.PI/4)
  assert.ok(Math.min(b-a,c-b,d-c)>.4,'cruise blades collapsed into pairs')
}
poseMechHull(rig,{...draw,inspection:{pitch:0,focus:0,fold:0},burning:1},false,0,0)
const [leadLeg,trailLeg]=rig.sides
assert.ok(leadLeg.knee.rotation.x<-1.4 && trailLeg.knee.rotation.x>-.5,'salvo must tuck just the lead leg')
assert.ok(rig.frame.rotation.z<-.2 && !rig.freedom.pose,'inspection bank should not trigger a live salvo')
for(const side of rig.sides){
  const [a,b,c,d]=side.binders.map(b=>-b.rail.rotation.z)
  assert.ok(b-a>.3 && c-b>.85 && d-c>.3,'braced blades need a clear central firing lane')
}
// Liftoff precedes leg extension. All eight rails must be free to open
// while crouching, then retrace the same path as the pilot returns.
for(const [landscape,chase] of [[false,false],[true,false],[false,true]]){
  const deck=deckContact=>{
    poseMechHull(rig,{...draw,landscape,crouch:1,deckContact},chase,0,0,0,false,0)
    return angles()
  }
  const parked=deck(1)
  assert.ok(parked.every(a=>a < -2.7))
  model.updateMatrixWorld(true)
  const railsY=Math.min(...railVertices.map(v=>v.clone().applyMatrix4(rig.hipRails.matrixWorld).y))
  for(const side of rig.sides){
    const sole=side.boot.localToWorld(model.position.clone().set(0,-18.8,0))
    assert.ok(railsY>sole.y,'folded hip railguns crossed the deck')
    assert.ok(side.apron.rotation.x>0,'skirt did not lift with the crouched thigh')
    for(const {pod} of side.binders){
      const tip=pod.localToWorld(model.position.clone().set(0,123,0))
      assert.ok(tip.y>sole.y,'parked SWARM tip crossed the deck')
    }
  }
  const rising=deck(.5)
  assert.ok(rising.every((a,i)=>a>parked[i] && a<cruising[i]))
  assert.deepEqual(deck(0),cruising)
  assert.deepEqual(deck(.5),rising)
  assert.deepEqual(deck(1),parked)
}
poseMechHull(rig,{...draw,inspection:{pitch:0,focus:0}},false,0,0)
assert.ok(angles().every(a=>a < -2.7))
assert.ok(rig.hipRails.rotation.x===0 && rig.sides.every(side=>side.apron.rotation.x===0))
pose(1)
assert.ok(bindings.every(b=>b.rail.rotation.z < -2.7))
for(const side of rig.sides){
  const [a,b,c,d]=side.binders.map(b=>b.rail.rotation.z)
  assert.ok(Math.abs(a-c)<.05 && Math.abs(b-d)<.05 && a-b>.2)
}
pose(-1)
assert.ok(bindings[0].rail.rotation.z>open)
for(const chase of [false,true]){
  flight.begin(owner,9,chase)
  view.chase=chase?new ChaseView(flight):undefined
  view.chase?.update(0,9,owner,false,false,false,0,undefined,undefined,1.8)
  draw.dragoons=salvo
  salvo.age=2
  pose(0)
  assert.ok(pods.every(p=>p.position.length()>60))
  effects()
  assert.ok(beams.mesh.visible)
  assert.ok(bindings.every(b=>b.blade.parent===b.rail && Math.abs(b.blade.rotation.z)>.15))
  // Pulling up with the pods away must leave the guides open for recovery.
  pose(1)
  assert.ok(bindings[0].rail.rotation.z > -1)
  model.rotation.set(.4,.2,-.3)
  model.position.set(530,166,0)
  salvo.age=DOCKED
  pose(1)
  effects()
  assert.ok(!beams.mesh.visible)
  assert.ok(bindings.every(b=>b.blade.rotation.z===0))
  for(const [i,p] of pods.entries()){
    assert.equal(p.parent,bindings[i].rail)
    assert.deepEqual(p.position.toArray(),[0,52,0])
    assert.deepEqual(p.quaternion.toArray(),[0,0,0,1])
    assert.deepEqual(p.scale.toArray(),[1,1,1])
  }
}

// Both casts share the physical pods, with independent recharge times.
for(const hz of [30,60,120]){
  const pilot={x:50,y:82,hp:5,invuln:0,specialCooldown:0}
  const press=new SpecialPress()
  press.begin('touch:1',0)
  assert.equal(press.poll(120,'touch:1'),'tap')
  assert.ok(startFreedom(pilot,40,false,50))
  assert.equal(pilot.dragoonCooldown,13)
  assert.equal(pilot.specialCooldown,0)
  assert.equal(freedomReady(pilot,true),false)
  flight.begin(pilot,hz,false)
  for(let i=0;i<hz*7;i++){
    pilot.dragoonCooldown=epyonCooldown(pilot.dragoonCooldown,1/hz)
    if(pilot.dragoons && advanceDragoons(pilot.dragoons,1/hz,pilot,flight,[],()=>{}))pilot.dragoons=undefined
  }
  assert.ok(!freedomReady(pilot,false) && freedomReady(pilot,true))
  press.begin('pad:0',100)
  assert.equal(press.poll(3099),undefined)
  assert.equal(press.poll(3100),'hold')
  assert.equal(press.poll(3101,'pad:0'),undefined)
  const cooldown=hz===30?25:50
  assert.ok(startFreedom(pilot,40,true,cooldown))
  assert.equal(pilot.specialCooldown,cooldown)
  const s=pilot.dragoons, weapons=[...s.pods,...s.burst.guns]
  assert.equal(new Set(weapons).size,12)
  fireFreedomRifles(pilot,40,()=>assert.fail('ordinary rifle fire during Full Burst'))
  const pulses=[]
  let total=0,liveFrames=0,normalFire=false
  for(let frame=0;frame<hz*7;frame++){
    pilot.dragoonCooldown=epyonCooldown(pilot.dragoonCooldown,1/hz)
    if(frame+1===hz*6)assert.equal(pilot.dragoonCooldown,0)
    if(!pilot.dragoons)continue
    const fired=new Set()
    const done=advanceDragoons(s,1/hz,pilot,flight,[boss],(e,p,power)=>{
      assert.equal(e,boss)
      assert.ok(weapons.includes(p) && s.age>=HUNT_START && s.age<FULL_BURST_END && power>0)
      fired.add(p)
      total+=power
    })
    if(fired.size)pulses.push(fired.size)
    if(s.age>=HUNT_START && s.age<FULL_BURST_END){
      assert.ok(weapons.every(p=>p.flash>0))
      liveFrames++
    }else assert.ok(weapons.every(p=>!p.flash))
    if(!normalFire && s.age>=FULL_BURST_END){
      const shots=[]
      normalFire=fireFreedomRifles(pilot,40,shot=>shots.push(shot))
      assert.equal(shots.length,2,'rifles should be free during recall')
    }
    if(done)pilot.dragoons=undefined
  }
  assert.deepEqual(pulses,Array(5).fill(12))
  assert.equal(liveFrames,hz)
  assert.equal(total,boss.maxHp*.60)
  assert.ok(normalFire && s.age<FULL_BURST_END+1.02)
  assert.ok(freedomReady(pilot,false) && !freedomReady(pilot,true))
  assert.ok(!startFreedom(pilot,40,true,50))
  assert.ok(startFreedom(pilot,40,false,50))
  assert.equal(pilot.specialCooldown,cooldown)
}

// Preserve the pre-compression damage of all twelve guns. A frame that
// crosses the shutdown boundary can consume a missed pulse only once.
for(const attack of [1,40,155]){
  const pilot={x:50,y:82,hp:5,invuln:0,specialCooldown:0}
  startFreedom(pilot,attack,true,25)
  const s=pilot.dragoons, enemy={...boss,isBoss:false}
  const damage=Array(12).fill(0),weapons=[...s.pods,...s.burst.guns]
  for(const dt of [HUNT_START-.0001,.015,.42,.23,.41,.06]){
    advanceDragoons(s,dt,pilot,flight,[enemy],(_,gun,power)=>{damage[weapons.indexOf(gun)]+=power})
  }
  assert.equal(s.burst.ticks,5)
  for(const [i,total] of damage.entries()){
    assert.equal(total,20*Math.ceil(s.power*(i<8?.28:i<10?.55:.44)))
  }
  assert.ok(weapons.every(p=>p.flash===0))
}

// Test all projections at full extension, including two simultaneous pilots.
for(const [landscape,chase] of [[false,false],[true,false],[true,true]]){
  const pilot={x:50,y:82,hp:5,invuln:0,specialCooldown:0}
  flight.begin(pilot,11,chase)
  view.chase=chase?new ChaseView(flight):undefined
  view.chase?.update(0,11,pilot,false,false,false,0,undefined,undefined,1.8)
  startFreedom(pilot,40,true,25)
  const s=pilot.dragoons
  draw.dragoons=s
  draw.landscape=landscape
  for(let i=0;i<90;i++)advanceDragoons(s,1/60,pilot,flight,[],()=>assert.fail('empty field hit'))
  pose(.4)
  model.updateMatrixWorld(true)
  assert.ok(rig.hipRails.rotation.x>1.5 && rig.sides.every(p=>p.thigh.rotation.z>.4))
  assert.ok(bindings.every(b=>b.separation===1))
  beams.begin()
  for(let crew=0;crew<2;crew++)beams.add(rig,exhaust,0,1)
  beams.present()
  const {attributes,drawRange}=beams.mesh.geometry
  assert.equal(drawRange.count,24*6)
  const v=model.position.clone()
  for(const [index,side] of rig.sides.entries()){
    const emitters=[...side.binders.map(b=>[b.pod,[0,podLength,0],1]),
      [side.rail,freedomTip,2],[rig.hipRails,[side.side*54.9*.925,-98,3.6],3]]
    for(const [i,[bone,port,kind]] of emitters.entries()){
      const k=(index*6+i)*4
      const expected=v.clone().set(...port).applyMatrix4(bone.matrixWorld)
      assert.equal(attributes.weapon.getX(k),kind)
      const age=kind===1 ? 0 : s.age-HUNT_START
      assert.ok(Math.abs(attributes.seconds.getX(k)-age)<1e-5)
      assert.ok(v.fromBufferAttribute(attributes.position,k).distanceTo(expected)<.001)
      assert.ok(v.fromBufferAttribute(attributes.tip,k).toArray().every(Number.isFinite))
    }
  }
  beams.begin()
  beams.add(rig,exhaust,200,1,true)
  beams.present()
  assert.ok(Math.abs(attributes.seconds.getX(4*4)-.13)<1e-5)
  s.age=FULL_BURST_END+.25
  advanceDragoons(s,0,pilot,flight,[],()=>assert.fail('late tick'))
  pose(0)
  effects()
  assert.ok(bindings.every(b=>b.separation>0 && b.separation<1))
  assert.equal(drawRange.count,0)
  pilot.hp=0
  assert.ok(advanceDragoons(s,1/60,pilot,flight,[boss],()=>assert.fail('dead pilot hit')))
  draw.dragoons=undefined
  pose(0)
  effects()
  assert.equal(beams.mesh.visible,false)
  assert.ok(rig.hipRails.rotation.x===0)
}
beams.dispose()
console.log('Starweaver: tap, hold, cooldowns, 12 synchronized weapons, co-op, targeting, flight and docking passed')
