// node scripts/test-00-raiser.mjs [destination.glb]
// Exercise the game's packed hull and export the very same joint tree for inspection.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {build} from 'esbuild'

const bundle=await build({stdin:{resolveDir:process.cwd()+'/src/components/games/raid',contents:`
  export * from './raiserArmor'
  export * from './raiserTransAm'
  export {movePlayerWithInput,updatePlayerTimers} from './mechanics'
  export {getInitialPlayer} from './state'
  export {RaiserWake} from './raiserWake'
  export {ChaseFlight} from './chaseFlight'
  export {advanceDuel,beginDuel,clearStageDuel,isDuelBurst,fireDuel,SLASH,FINISH,contacts} from './duel'
  export {rigMechHull,poseMechHull} from './mechHullRig'
  export {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
  export * as T from 'three'
`},bundle:true,write:false,format:'esm',platform:'browser',define:{'import.meta.env.BASE_URL':'"/"','import.meta.env.DEV':'false'}})
const {T,RaiserWake,buildRaiser,raiserFrame,poseRaiser,GLTFExporter,rigMechHull,poseMechHull,ChaseFlight,advanceDuel,beginDuel,fireDuel,SLASH,FINISH,contacts,RAISER_BURST_SECONDS,raiserBurstContacts,raiserBurstPoseTime,isRaiserTransAm,movePlayerWithInput,
  getInitialPlayer,updatePlayerTimers,clearStageDuel,isDuelBurst}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

const model=buildRaiser(new T.MeshStandardMaterial({vertexColors:true}))
const rig=rigMechHull(model)
const g=model.children[1].geometry
const frame=raiserFrame()
const panels=[]
frame.traverse(node=>{if(node.userData.panel)panels.push(node)})
const count=panels.reduce((n,b)=>n+b.userData.panel.index.count,0)
assert.equal(count,g.index.count)
assert.equal(model.children.length,2)
assert.equal(rig.sides.length,2)
assert.ok(rig.engines && rig.head && rig.chest && rig.waist)
assert.equal(rig.frame.getObjectByName('swordIII').parent,rig.frame.getObjectByName('side1').getObjectByName('hand'))
assert.ok(!rig.frame.getObjectByName('side-1').getObjectByName('swordIII'))
for(const {array} of Object.values(g.attributes))assert.ok(array.every(Number.isFinite))
assert.ok(g.attributes.uv.array.every(v=>v>=0 && v<=1))
assert.equal(new Set(g.attributes.mechPivot.array).size,panels.length)
for(const p of panels)assert.ok(p.userData.panel.index.array.every(i=>i<p.userData.panel.attributes.position.count))
const blade=frame.getObjectByName('gnBlade')
blade.userData.panel.computeBoundingBox()
const reach=-blade.userData.panel.boundingBox.min.y
assert.equal(reach,116)
const tip=()=>blade.localToWorld(new T.Vector3(0,-reach,-7.8))
const inGun=()=>blade.parent.worldToLocal(tip())
const binder=()=>frame.getObjectByName('binder').localToWorld(new T.Vector3(0,-109,0))
poseRaiser(frame)
assert.ok(Math.abs(inGun().y-92)<1e-4 && binder().y<0)
for(const s of [-1,1]){
  const boot=frame.getObjectByName('hip'+s).getObjectByName('boot')
  const foot=boot.localToWorld(new T.Vector3(0,0,-21)).sub(boot.getWorldPosition(new T.Vector3()))
  assert.ok(Math.abs(foot.y)<.001 && foot.x*s>0)
}
poseRaiser(frame,1)
assert.ok(Math.abs(inGun().y-92)<1e-4 && frame.getObjectByName('chest').worldToLocal(binder()).z>100)
poseRaiser(frame,1,1)
assert.ok(Math.abs(inGun().y+140)<1e-4 && Math.abs(inGun().z)<1e-4)
const p={visualShipKey:'ooRaiser',x:50,y:82,hp:8,fireCooldown:0,specialCooldown:0,invuln:0}
const view=new ChaseFlight(), far={id:1,x:50,y:16,hp:5000,maxHp:5000,radius:5}
const near={...far,id:2,y:69}
const shots=[], hits=[]
const emit=s=>shots.push(s), hit=(e,power,kind)=>hits.push([e.id,kind])
const rifle=rig.sides[1].rail
assert.equal(rifle,rig.raiser.blade.parent)
// The live Flight Deck and level flight share the same binder silhouette.
const binderPose=()=>rig.raiser.drives.map(({drive,binder},i)=>[
  rig.sides[i].shoulder.quaternion.clone(),drive.quaternion.clone(),binder.quaternion.clone(),
])
poseMechHull(rig,{key:'ooRaiser',inspection:{pitch:0,focus:0}},false,0,0)
const stowed=binderPose()
// Check the motion in both directions, including a reversal mid-draw.
const inspect=burning=>{
  poseMechHull(rig,{key:'ooRaiser',inspection:{pitch:0,focus:0},burning},false,0,0)
  assert.equal(rig.raiser.beam,0)
  return rig.raiser.blade.localToWorld(new T.Vector3(0,-reach,-7.8))
}
const resting=inspect(0), halfway=inspect(.5)
inspect(1)
assert.ok(rig.sides[0].knee.rotation.x<-1.5 && rig.sides[1].knee.rotation.x>-.3,'cut needs a leading knee')
assert.ok(Math.abs(rig.raiser.blade.rotation.x)<1e-6)
assert.ok(inspect(.5).distanceTo(halfway)<1e-5 && inspect(0).distanceTo(resting)<1e-5)
// Measure in the installed parts' own axes so turning the viewer cannot
// make a thick wing pass the profile check. Include the local fit scale.
function partSize(joint,limit=Infinity){
  const bounds=new T.Box3(), point=new T.Vector3(), {position,mechPivot}=g.attributes
  for(let i=0;i<position.count;i++){
    if(mechPivot.getX(i)===joint.userData.pivot && position.getY(i)<limit)
      bounds.expandByPoint(point.fromBufferAttribute(position,i).multiply(joint.scale))
  }
  assert.ok(!bounds.isEmpty())
  return bounds.getSize(point)
}
const jetSize=partSize(rig.frame.getObjectByName('pack'))
assert.ok(jetSize.y>jetSize.x && jetSize.x>90 && jetSize.z<30,'interceptor silhouette')
// Measure the blade beyond its hinge and collar, in its own fold plane.
const edge=partSize(rig.raiser.blade,-15), point=partSize(rig.raiser.blade,7-reach)
assert.ok(edge.z<14 && point.z<5.5,'slim blade must taper at full reach')
for(const {binder} of rig.raiser.drives){
  const panel=partSize(binder), end=partSize(binder,-72)
  assert.ok(panel.z<21 && end.z<5 && panel.y>130,'tapered stabilizer')
}
const assertBinders=(expected,max=1e-6)=>{
  for(const [i,joints] of binderPose().entries())for(const [j,q] of joints.entries())
    assert.ok(q.angleTo(expected[i][j])<max,`binder ${i} hinge ${j} moved`)
}
for(const [landscape,chase] of [[false,false],[true,false],[true,true]]){
  const draw={key:'ooRaiser',landscape}
  poseMechHull(rig,draw,chase,0,100)
  assertBinders(stowed)
  const side=landscape&&!chase
  poseMechHull(rig,draw,chase,side?.8:0,120,side?0:.8)
  assertBinders(stowed) // Climb alone must not rake the binders.
  for(const bank of [-1,1]){
    poseMechHull(rig,draw,chase,side?0:bank,140,side?bank:0)
    assertBinders(stowed,.09)
    assert.ok(binderPose().every((joints,i)=>joints[2].angleTo(stowed[i][2])>.04))
  }
  poseMechHull(rig,{...draw,raiserWindup:.55},chase,0,180)
  assertBinders(stowed)
  poseMechHull(rig,draw,chase,1,200,1,true)
  assertBinders(stowed)
}
function checkPose(open){
  for(const [landscape,chase] of [[false,false],[true,false],[true,true]]){
    poseMechHull(rig,{key:'ooRaiser',landscape,duel:p.duel},chase,.36,120,.23)
    assert.equal(rifle.position.length(),0)
    assert.ok(Math.abs(rig.raiser.blade.rotation.x+(open?0:Math.PI))<1e-6)
    assert.ok(rig.transforms.every(j=>j.local.elements.every(Number.isFinite)))
  }
}
assert.equal(fireDuel(p,16,view,[far],emit),'laser')
assert.equal(shots[0].railSide,1)
checkPose(false)
const strikes=[]
for(let k=0;k<3;k++){
  p.fireCooldown=0
  assert.equal(fireDuel(p,16,view,[far,near],emit),'cut')
  assert.equal(p.duel.cut.move,k)
  advanceDuel(p,.05,view,[near],hit)
  if(!k)assert.ok(p.duel.blade>0 && p.duel.blade<1)
  advanceDuel(p,.14,view,[near],hit)
  checkPose(true)
  strikes.push(rig.chest.quaternion.clone())
  advanceDuel(p,SLASH-.19,view,[near],hit)
}
assert.deepEqual(hits,[[2,'slash'],[2,'slash'],[2,'slash']])
for(const [i,q] of strikes.entries())for(const other of strikes.slice(0,i))assert.ok(q.angleTo(other)>.1)
p.fireCooldown=0
fireDuel(p,16,view,[far],emit)
assert.equal(shots.length,1,'wait for the blade to clear the muzzle')
advanceDuel(p,.1,view,[far],hit)
assert.equal(fireDuel(p,16,view,[far],emit),'laser')
checkPose(false)
assert.ok(beginDuel(p,false,16,23))
assert.ok(!p.duel.flight && p.duel.cut.burst)
const wake=new RaiserWake(rig,g)
const trail=(time,x)=>{
  poseMechHull(rig,{key:'ooRaiser',landscape:true,duel:p.duel},false,0,time)
  assertBinders(stowed)
  model.position.x=x
  model.updateMatrixWorld(true)
  wake.update(rig,time,false,true,1)
  return wake.root.children.slice(1).filter(e=>e.visible).length
}
assert.equal(trail(0,0),0)
assert.equal(rig.power.value,1)
assert.equal(trail(40,40),1)
assert.ok(wake.root.children[0].geometry.instanceCount>2)
assert.equal(trail(160,40),1)
assert.equal(trail(240,40),0)
assert.ok(trail(280,0)>0)
assert.equal(p.fireCooldown,7)
assert.equal(p.invuln,RAISER_BURST_SECONDS,'protect the whole physical rush')
const comboHits=[]
const damage=(e,power,kind)=>{comboHits.push(power);hit(e,power,kind)}
let elapsed=0
for(const [i,seconds] of raiserBurstContacts.entries()){
  assert.ok(Math.abs(raiserBurstPoseTime(seconds)-contacts[i%contacts.length])<1e-8)
  advanceDuel(p,seconds-elapsed-.001,view,[far],damage)
  assert.equal(comboHits.length,i)
  advanceDuel(p,.001,view,[far],damage)
  assert.equal(comboHits.length,i+1)
  elapsed=seconds
}
advanceDuel(p,RAISER_BURST_SECONDS-elapsed-.001,view,[far],damage)
assert.ok(p.duel.cut,'combo should still be active at 6.999 s')
advanceDuel(p,.001,view,[far],damage)
assert.equal(p.duel.cut,undefined)
assert.equal(comboHits.length,25,'run fast passes for all seven seconds')
assert.equal(comboHits.reduce((sum,n)=>sum+n,0),1350,'the hit rate must not increase the nerfed burst budget')
assert.equal(comboHits.at(-1),135)
assert.ok(raiserBurstContacts[0]<.2 && raiserBurstContacts.at(-1)>6.7)
assert.ok(raiserBurstContacts.slice(1).every((t,i)=>t-raiserBurstContacts[i]<.42))
assert.equal(trail(320,0),0)
assert.equal(rig.power.value,0)
wake.dispose()
assert.deepEqual(hits.slice(3).map(h=>h[1]),[...Array(24).fill('slash'),'finish'])
assert.ok(!beginDuel(p,false,16,23))
// Raiser’s root must approach the target at every delayed contact, not
// stop after the old 1.58-second clock. Keep the blade deployed on impact.
for(const [landscape,chase] of [[false,false],[true,false],[true,true]]){
  const aim={width:900,height:600,eye:new T.Vector3(450,300,720),
    chase:chase?{range:()=>1.6,xAt:x=>x,yAt:y=>y}:undefined}
  const draw={key:'ooRaiser',landscape}
  for(const age of raiserBurstContacts){
    poseMechHull(rig,{...draw,duel:{blade:1,cut:{age,id:9,x:54,y:31,lift:0,burst:true}}},chase,0,age*1000,0,false,0,undefined,aim)
    assert.ok(rig.frame.position.length()>50,`missing physical approach at ${age}s in ${landscape}/${chase}`)
    assert.ok(Math.abs(rig.raiser.blade.rotation.x)<1e-6)
    assert.equal(rig.raiser.beam,0,'extended beam should be off during the cuts')
  }
}
const pilot=(hp,key='ooRaiser')=>({visualShipKey:key,x:50,y:82,hp,ship:{key:'coreLander',speed:1},
  fireCooldown:0,specialCooldown:0,invuln:0})
assert.equal(isRaiserTransAm(pilot(3)),true)
assert.equal(isRaiserTransAm(pilot(1)),true)
assert.equal(isRaiserTransAm(pilot(3.01)),false)
assert.equal(isRaiserTransAm(pilot(0)),false)
assert.equal(isRaiserTransAm(pilot(3,'infiniteJustice')),false)
for(const hp of [3,4]){
  const normal=pilot(hp), melee=pilot(hp)
  const strengths=[]
  fireDuel(normal,16,view,[far],s=>strengths.push(s.damage))
  fireDuel(melee,16,view,[near],()=>{})
  advanceDuel(melee,.19,view,[near],(_,power)=>strengths.push(power))
  assert.ok(!isDuelBurst(melee) && !melee.invuln && !normal.invuln,'passive Redline does not block hits')
  assert.deepEqual(strengths,hp===3?[19,95]:[16,83])
}
for(const pointer of [null,{x:70,y:82}]){
  const low=pilot(3), high=pilot(4)
  for(const q of [low,high])movePlayerWithInput(q,.03,pointer,new Set(['d']))
  assert.ok(Math.abs((low.x-50)/(high.x-50)-1.12)<1e-8)
}
const chaseStep=hp=>{
  const p=pilot(hp), view=new ChaseFlight()
  view.begin(p,0,true)
  p.y=view.controlY
  movePlayerWithInput(p,.025,{x:93,y:p.y},new Set())
  view.finishMove(p,82,.025,50)
  return p.x-50
}
assert.ok(Math.abs(chaseStep(3)/chaseStep(4)-1.12)<1e-8,'chase cap scales with low-HP speed')
// The host ticks protection before resolving the physical strikes for each pilot.
for(const key of ['ooRaiser','infiniteJustice']){
  const duration=key==='ooRaiser'?RAISER_BURST_SECONDS:FINISH
  const start=()=>{
    const owner=getInitialPlayer({key:'coreLander',speed:1,hp:6},key)
    owner.invuln=0
    assert.ok(beginDuel(owner,key==='infiniteJustice',16,23))
    return owner
  }
  const tick=(owner,dt)=>{
    updatePlayerTimers(owner,dt,[],false)
    advanceDuel(owner,dt,view,[],()=>assert.fail('no targets'))
  }
  for(const fps of [30,60,120]){
    const owner=start()
    for(let i=0;i<Math.ceil(fps*duration);i++){
      assert.ok(isDuelBurst(owner) && owner.invuln>0)
      tick(owner,1/fps)
    }
    assert.ok(!isDuelBurst(owner))
    assert.equal(owner.invuln,0)
  }
  const interrupted=start(), protectedAlly=start()
  tick(interrupted,.25)
  clearStageDuel(interrupted)
  assert.equal(interrupted.invuln,0)
  assert.ok(isDuelBurst(protectedAlly))
  protectedAlly.invuln=duration+1
  clearStageDuel(protectedAlly)
  assert.equal(protectedAlly.invuln,duration+1)
}
const sortie=pilot(6,'infiniteJustice')
assert.ok(beginDuel(sortie,false,16,23))
assert.ok(!isDuelBurst(sortie) && !sortie.invuln,'Skiff tap does not shield the pilot')
for(const key of ['ooRaiser','infiniteJustice']){
  const owner=pilot(3,key), power=[]
  const capital={...far,isBoss:true,maxHp:10000,hp:10000}
  assert.ok(beginDuel(owner,true,16,23))
  advanceDuel(owner,1.58,view,[capital],(_,damage)=>power.push(damage))
  if(key==='ooRaiser'){
    assert.ok(owner.duel.cut)
    advanceDuel(owner,7-1.58,view,[capital],(_,damage)=>power.push(damage))
    assert.equal(power.length,25)
    assert.equal(power.reduce((sum,n)=>sum+n,0),4800,'capital damage cap stays at 48%')
    assert.equal(power.at(-1),480)
  }else assert.deepEqual(power,[1000,1000,1000,1000,2000])
  assert.equal(owner.duel.cut,undefined)
}
// Kills hand the next slash to a live target. Empty beats do not spend
// damage on a dead hull, and a late arrival can still be hit.
const rushing=pilot(5), first={...near,hp:1}, next={...far,hp:1}, slashed=[]
assert.ok(beginDuel(rushing,false,16,23))
const hitAndKill=(enemy,_,kind)=>{enemy.hp=0;slashed.push([enemy.id,kind])}
advanceDuel(rushing,.6,view,[first,next],hitAndKill)
assert.deepEqual(slashed,[[2,'slash'],[1,'slash']])
advanceDuel(rushing,5.9,view,[first,next],hitAndKill)
advanceDuel(rushing,.5,view,[{...near,id:3}],hitAndKill)
assert.deepEqual(slashed.at(-1),[3,'finish'])
const passiveWake=new RaiserWake(rig,g)
const ghosts=(time,x,active)=>{
  poseMechHull(rig,{key:'ooRaiser',landscape:true,raiserTransAm:active},false,0,time)
  assert.equal(rig.power.value,active?.78:0)
  assert.equal(rig.raiser.burstFx,0,'passive movement cannot fire the Raiser Sword beam')
  model.position.x=x
  model.updateMatrixWorld(true)
  passiveWake.update(rig,time,false,true,1)
  return passiveWake.root.children.slice(1).filter(e=>e.visible).length
}
assert.equal(ghosts(0,0,true),0)
assert.ok(ghosts(70,35,true)>0)
assert.equal(ghosts(300,35,true),0,'stationary afterimages expire')
assert.equal(ghosts(350,60,false),0,'healing above 3 HP removes the effect')
passiveWake.dispose()
console.log('Ion Strider |',count/3,'triangles |',panels.length,'rigid panels | packed hull, stance, drives and sword OK')

if(process.argv[2]){
  // Convert the game's vertex paint into portable glTF PBR finishes.
  const material=(name,roughness,metalness,emissive=0)=>new T.MeshStandardMaterial({
    name,roughness,metalness,emissive,vertexColors:true,
  })
  const finishes=[
    material('Ceramic white',.34,.13),material('Cobalt lacquer',.285,.23),
    material('Joint alloy',.33,.52),material('Vermilion',.275,.21),material('Solar gold',.25,.36),
    material('Ion condenser',.14,.28,0x0a2616),material('Optical slit',.18,.24,0x05c79e),
    material('Particle edge',.19,.25,0x005837),
  ]
  for(const p of panels){
    const geometry=p.userData.panel
    delete p.userData.panel
    geometry.userData={}
    const {color,raidOcclusion:ao}=geometry.attributes
    const batches=finishes.map(()=>[])
    for(let i=0;i<geometry.index.count;i+=3){
      const tri=geometry.index.array.subarray(i,i+3),j=tri[0]
      const r=color.getX(j),g=color.getY(j),b=color.getZ(j)
      const finish=g>.65 && r<.12 && b>.28 ? 6 : g>.07 && g>r*1.26 && g>b*1.08 ? (p.name==='gnBlade'?7:5)
        : r>.21 && r>b*2 ? (g>.115 ? 4:3) : b>.1 && b>g*2.14 ? 1 : b<.37 ? 2 : 0
      batches[finish].push(...tri)
    }
    for(let i=0;i<color.count;i++){
      const shade=Math.min(1,ao.getX(i)/.96)
      color.setXYZ(i,shade*color.getX(i),shade*color.getY(i),shade*color.getZ(i))
    }
    geometry.deleteAttribute('raidOcclusion')
    geometry.deleteAttribute('uv')
    geometry.setIndex(batches.flat())
    let cursor=0
    batches.forEach((b,i)=>{
      if(b.length)geometry.addGroup(cursor,b.length,i)
      cursor+=b.length
    })
    const mesh=new T.Mesh(geometry,finishes)
    mesh.name=p.name+'Surface'
    p.add(mesh)
  }
  // Keep the in-game names during sampling. Give each track a unique path
  // after both mirrored limbs have been sampled.
  const times=[0,.65,1,1.36,1.84,2.22,2.55,2.95,3.15,3.4,3.92,4.35,4.8,5.38,5.86,6.25]
  const flight=[0,0,.21,.75,1,1,1,1,1,1,1,1,.9,.34,0,0]
  const sweep=[0,0,0,.12,.45,.91,1,.96,.65,.18,0,0,0,0,0,0]
  const samples=panels.map(()=>[])
  times.forEach((_,i)=>{
    poseRaiser(frame,flight[i],sweep[i])
    panels.forEach((p,j)=>samples[j].push(...p.quaternion.toArray()))
  })
  const tracks=[]
  panels.forEach((p,i)=>{
    p.name=p.name+'_'+i
    if(samples[i].some((v,j)=>Math.abs(v-samples[i][j%4])>1e-6))
      tracks.push(new T.QuaternionKeyframeTrack(p.name+'.quaternion',times,samples[i]))
  })
  const root=new T.Group()
  root.name='Ion Strider'
  root.rotation.y=Math.PI
  root.scale.setScalar(.085)
  root.add(frame)
  const box=new T.Box3().setFromObject(frame,true)
  frame.position.y=-box.min.y
  const clip=new T.AnimationClip('arc blade | Deploy and sweep',-1,tracks)
  globalThis.FileReader=class {
    async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
  }
  const data=await new GLTFExporter().parseAsync(root,{binary:true,trs:true,animations:[clip]})
  assert.equal(new DataView(data).getUint32(0,true),0x46546c67)
  await writeFile(process.argv[2],new Uint8Array(data))
  console.log(process.argv[2],data.byteLength,'bytes |',tracks.length,'animated joints')
}
