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
`},bundle:true,write:false,format:'esm',platform:'browser'})
const {ChaseFlight,ChaseView,launchDragoons,advanceDragoons,fireFreedomRifles,HUNT_START,RETURN_START,
  DOCKED,releasePose,buildMechHull,rigMechHull,poseMechHull,DragoonBeams}=
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const owner={x:50,y:82,hp:5}, flight=new ChaseFlight()
const boss={id:12,hp:1e6,x:50,y:16,radius:9,isBoss:true}
assert.equal(RETURN_START-HUNT_START,5)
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
      assert.ok(tip.y>sole.y,'parked DRAGOON tip crossed the deck')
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
beams.dispose()
console.log('Strike Freedom: paired fire, targeting, 80 pulses, separation, deck clearance, liftoff and docking passed')
