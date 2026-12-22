// Run with node scripts/test-infinite-justice.mjs
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const bundle=await build({stdin:{resolveDir:process.cwd()+'/src/components/games/raid',contents:`
  export * from './duel'
  export {Vector3} from 'three'
  export {buildMechHull} from './mechBody'
  export {rigMechHull,poseMechHull} from './mechHullRig'
  export {ChaseFlight} from './chaseFlight'
  export {DragoonBeams} from './dragoonBeams'
  export {HullExhaust} from './hullExhaust'
  export {JusticeLight} from './justiceLight'
  export {cannonTip} from './justiceArmor'
`},bundle:true,write:false,format:'esm',platform:'browser'})
const {duelReady,beginDuel,advanceDuel,fireDuel,buildMechHull,rigMechHull,poseMechHull,Vector3,
  FINISH,RETURN,LAND,SORTIE_COOLDOWN,ChaseFlight,DragoonBeams,HullExhaust,cannonTip,JusticeLight}=
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const view=new ChaseFlight(), create=()=>({x:50,y:82,hp:8,fireCooldown:0,specialCooldown:0,invuln:0})
const boss={x:50,y:18,hp:1e6,maxHp:1e6,id:11,isBoss:true,radius:8}
const fail=()=>assert.fail('unexpected attack')
for(const fps of [30,60,120]){
  const p=create(),shots=[]
  fireDuel(p,16,view,[boss],s=>shots.push(s))
  assert.deepEqual(shots.map(s=>s.railSide),[1])
  const close={...boss,id:9,y:67,radius:3,isBoss:false}
  const combo=[]
  for(let j=0;j<3;j++){
    p.fireCooldown=0
    assert.equal(fireDuel(p,16,view,[boss,close],fail),'cut')
    for(let i=0;i<fps/2;i++)advanceDuel(p,1/fps,view,[boss,close],(e,power,kind)=>{
      assert.equal(e,close);assert.ok(power>0);combo.push(kind)
    })
  }
  assert.deepEqual(combo,['slash','slash','kick'])
  assert.ok(duelReady(p))
  assert.ok(beginDuel(p,false,16,25))
  assert.ok(!duelReady(p))
  assert.equal(p.duel.cooldown,13)
  assert.equal(p.specialCooldown,0)
  p.fireCooldown=0
  assert.equal(fireDuel(p,16,view,[boss],s=>shots.push(s)),'laser')
  let count=0
  for(let frame=0;frame<fps*4;frame++){
    advanceDuel(p,1/fps,view,[boss],(e,power,kind)=>{
      assert.equal(kind,'beam');assert.equal(e,boss);count++
    })
  }
  assert.equal(count,8)
  assert.equal(p.duel.flight,undefined)
  assert.ok(!duelReady(p,false) && duelReady(p,true))
  assert.ok(beginDuel(p,true,16,25))
  assert.equal(p.specialCooldown,25)
  assert.equal(p.invuln,FINISH)
  assert.equal(fireDuel(p,16,view,[boss],fail),undefined)
  const hits=[]
  for(let frame=0;frame<fps*(SORTIE_COOLDOWN-4);frame++){
    advanceDuel(p,1/fps,view,[boss],(e,n,k)=>hits.push([k,n]))
  }
  assert.deepEqual(hits.map(h=>h[0]),['slash','slash','kick','slash','finish'])
  assert.equal(hits.reduce((n,h)=>n+h[1],0),boss.maxHp*.6)
  assert.equal(p.duel.cut,undefined)
  assert.ok(duelReady(p,false) && !duelReady(p,true))
}
const owner=create(), partner=create()
beginDuel(owner,true,16,25)
beginDuel(partner,false,16,25)
const foe={...boss,hp:1}
const victims=[]
advanceDuel(owner,2,view,[foe,{...boss,id:19}],(e)=>{victims.push(e.id);e.hp--})
assert.deepEqual(victims,[11,19,19,19,19])
assert.ok(partner.duel.flight && !partner.duel.cut)
partner.hp=0
advanceDuel(partner,.8,view,[boss],fail)
assert.equal(partner.duel.flight,undefined)
const model=buildMechHull(false,null,'infiniteJustice')
const mesh=model.children.find(o=>o.isMesh), rig=rigMechHull(model)
assert.ok(rig.justice && !rig.dragon && !rig.freedom)
assert.equal(model.children.filter(o=>o.isMesh).length,1)
assert.ok(mesh.geometry.index.count>40000)
const eye=new Vector3(500,250,1200), projection={eye,width:1000,height:500}
const p=create(),draw={key:'infiniteJustice',landscape:true}
const pose=()=>{poseMechHull(rig,draw,false,0,0,0,false,0,undefined,projection);model.updateMatrixWorld()}
pose()
const jet=rig.justice.jet,start=jet.matrixWorld.clone()
// Check the packed surfaces after articulation, including the mirrored
// underside. A shorter outer panel must still clear the engine when raised.
const {position,mechPivot}=mesh.geometry.attributes
// Measure the lifting surface in wing space, excluding its inboard rudder.
// Slimming the airfoil must not move the beam rail or cut off the tip.
for(const {wing,edge} of rig.justice.wings){
  let outerDepth=0, tipDepth=0, span=0
  for(let i=0;i<position.count;i++){
    if(mechPivot.getX(i)!==wing.userData.pivot)continue
    const x=position.getX(i), z=Math.abs(position.getZ(i))
    span=Math.max(span,x)
    if(x>=38)outerDepth=Math.max(outerDepth,z)
    if(x>=85)tipDepth=Math.max(tipDepth,z)
  }
  assert.ok(outerDepth<3 && tipDepth<1.4 && tipDepth<outerDepth)
  const beamEnd=new Vector3(0,-92,0).applyQuaternion(edge.quaternion).add(edge.position)
  assert.ok(span>=beamEnd.x && span-beamEnd.x<3)
}
function wingSpan(fold) {
  draw.inspection={fold}
  pose()
  const tip=new Vector3(), v=new Vector3(), points=[]
  const {cannons}=rig.justice
  assert.equal(Math.cos(cannons.rotation.x),fold ? -1 : 1)
  if(!fold)assert.equal(cannons.position.z,cannonTip[2])
  for(const {wing} of rig.justice.wings){
    tip.setScalar(0)
    for(let i=0;i<position.count;i++)if(mechPivot.getX(i)===wing.userData.pivot && position.getX(i)>tip.x)
      tip.fromBufferAttribute(position,i)
    points.push(tip.clone().applyMatrix4(wing.matrixWorld))
    if(fold===0){
      const rise=points.at(-1).y-wing.getWorldPosition(v).y
      assert.ok(Math.abs(rise)<10,'deployed wings should stay nearly level')
    }
  }
  return points[0].distanceTo(points[1])
}
const closed=wingSpan(1), open=wingSpan(0)
assert.ok(open>closed*2 && open<355)
const head=rig.head.getWorldPosition(new Vector3())
for(const side of [-1,1]){
  const muzzle=new Vector3(...cannonTip)
  muzzle.x*=side
  muzzle.applyMatrix4(jet.matrixWorld)
  assert.ok(muzzle.z<head.z-25 && muzzle.y<head.y+10,'cannons should clear the visor')
}
delete draw.inspection
pose()
assert.ok(jet.matrixWorld.equals(start))
// Tap skill opens the same stance on departure and recovery. The jet
// must clear the back before the pilot resumes normal bank and rifle aim.
for(const [landscape,chase,pitch] of [[false,false,.03],[true,false,-.26],[true,true,Math.PI/2]]){
  const pilot=create(), flight=new ChaseFlight()
  flight.begin(pilot,1,chase)
  beginDuel(pilot,false,23,25)
  let previous=0
  for(const age of [.32,1,RETURN+.14,LAND]){
    advanceDuel(pilot,age-previous,flight,[boss],()=>{})
    previous=age
    poseMechHull(rig,{key:draw.key,landscape,duel:pilot.duel},chase,.6,age*1000,0,false,0,undefined,projection)
    if(age===1 || age===LAND){
      assert.equal(rig.justice.separation,age===1 ? 1 : 0)
      assert.ok(rig.sides.every(s=>s.arm.rotation.z<.7))
      continue
    }
    assert.ok(rig.justice.separation>0 && rig.justice.separation<1)
    assert.ok(Math.abs(rig.frame.rotation.x-pitch)<1e-5)
    for(const side of rig.sides){
      assert.ok(Math.abs(side.arm.rotation.z-1.57)<1e-5)
      assert.ok(Math.abs(side.thigh.rotation.z-.43)<1e-5)
    }
    if(chase){
      const ray={kind:'freedomRay',railSide:1,vy:-158,vx:0}
      flight.launch(ray,pilot)
      assert.ok(ray.x>pilot.x+5 && ray.vx<0,'spread rifle should converge on the firing lane')
    }
  }
}
const beams=new DragoonBeams(), jets=new HullExhaust()
// Landscape rotates the controls. In all three cameras only ascent
// should light the four attached nozzles, even after a view change.
for(const [landscape,chase] of [[false,false],[true,false],[false,true]]){
  const side=landscape && !chase
  const fly=(lift,extra={},reduced=false)=>{
    poseMechHull(rig,{key:draw.key,landscape,thrust:1,...extra},chase,side?-lift:0,0,side?0:lift,reduced)
    model.updateMatrixWorld()
    jets.begin()
    beams.addFatum(rig,jets,0,1)
    return jets.mesh.count
  }
  assert.equal(fly(0),0)
  const rest=jet.position.clone(), angle=jet.rotation.x
  assert.equal(fly(1),4)
  if(!side && !chase){
    assert.ok(Math.abs(angle)<.15 && jet.rotation.x===angle && jet.position.equals(rest))
    assert.ok(rig.justice.wings.every(({wing})=>Math.abs(wing.rotation.z)<.3))
    assert.equal(rig.justice.cannons.rotation.x,Math.PI)
  }else{
    assert.ok(jet.position.y>rest.y && jet.position.z>rest.z && jet.rotation.x>angle)
  }
  assert.equal(fly(-1),0)
  assert.ok(jet.position.equals(rest) && jet.rotation.x===angle)
  assert.equal(fly(1,{crouch:1}),0)
  assert.equal(fly(1,{thrust:0}),0)
  assert.equal(fly(1,{},true),0)
}
jets.dispose()
beginDuel(p,false,23,25)
draw.duel=p.duel
advanceDuel(p,.5,view,[boss],()=>{})
pose()
assert.ok(!jet.matrixWorld.equals(start))
const exhaust={add:()=>{}}
beams.begin();beams.addFatum(rig,exhaust,100,1);beams.present()
const g=beams.mesh.geometry
assert.equal(g.drawRange.count,12)
for(const [i,side] of [-1,1].entries()){
  const muzzle=new Vector3(...cannonTip);muzzle.x*=side
  assert.ok(muzzle.applyMatrix4(jet.matrixWorld).distanceTo(new Vector3().fromBufferAttribute(g.attributes.position,i*4))<.001)
}
advanceDuel(p,4,view,[],fail)
pose()
beams.begin();beams.addFatum(rig,exhaust,200,1);beams.present()
assert.equal(g.drawRange.count,0)
assert.ok(jet.matrixWorld.equals(start))
beginDuel(p,true,16,30)
for(let i=0;i<100;i++){
  advanceDuel(p,1/60,view,[boss],()=>{})
  pose()
  for(const {local} of rig.transforms)assert.ok(local.elements.every(Number.isFinite))
}
assert.ok(jet.matrixWorld.equals(start))
assert.equal(rig.sides[1].rail.scale.x,1)
// Follow the actual articulated rig through the camera move, release and recovery.
const light=new JusticeLight()
const joints=[rig.frame,rig.chest,rig.head,...rig.sides.flatMap(s=>[s.arm,s.elbow,s.thigh,s.knee])]
const angles=()=>joints.map(joint=>joint.quaternion.clone())
const renderPose=()=>{
  pose()
  light.begin();light.add(rig,false);light.present()
}
const pommel=({grip})=>new Vector3(0,7.5,0).applyMatrix4(grip.matrixWorld)
const bladeAxis=({grip})=>new Vector3(0,-1,0).transformDirection(grip.matrixWorld)
let previous=angles()
for(let frame=0;frame<=120;frame++){
  draw.justiceWindup=frame/120
  renderPose()
  if(frame===0)assert.equal(light.mesh.visible,false)
  if(frame===60){
    assert.ok(rig.justice.shield>.95 && light.mesh.visible)
    for(const wing of rig.justice.wings){
      assert.equal(wing.rack.scale.x,0)
      assert.equal(wing.blade.scale.y,1)
    }
  }
  if(frame>=80 && frame<=101){
    const [off,lead]=rig.justice.wings
    assert.ok(pommel(lead).distanceTo(pommel(off))<1e-4,'saber pommels separated during hold')
    assert.ok(bladeAxis(lead).dot(bladeAxis(off))<-.9999,'blades should form one straight staff')
    assert.ok(rig.sides[1].knee.rotation.x < -1.8 && Math.abs(rig.sides[0].knee.rotation.x)<.36)
  }
  joints.forEach((j,i)=>assert.ok(j.quaternion.angleTo(previous[i])<.34,'abrupt motion at '+frame+' on '+j.name))
  previous=angles()
}
delete draw.justiceWindup
p.specialCooldown=0
assert.ok(beginDuel(p,true,16,30))
renderPose()
joints.forEach((j,i)=>assert.ok(j.quaternion.angleTo(previous[i])<1e-5,'pose jumped on release'))
advanceDuel(p,.17,view,[boss],()=>{})
renderPose()
assert.ok(pommel(rig.justice.wings[0]).distanceTo(pommel(rig.justice.wings[1]))>20,'split for first strike')
advanceDuel(p,.53,view,[boss],()=>{})
renderPose()
const leg=rig.sides[1]
const kickAxis=new Vector3(0,-1,0).applyQuaternion(leg.thigh.quaternion)
assert.ok(kickAxis.x>.65 && kickAxis.z<-.6 && kickAxis.y>.1 && Math.abs(leg.knee.rotation.x)<.1)
assert.ok(leg.apron.rotation.x>1.55 && Math.abs(leg.apron.rotation.z)<.4)
assert.ok(light.mesh.geometry.drawRange.count>0)
advanceDuel(p,2,view,[],fail)
renderPose()
assert.equal(light.mesh.visible,false)
assert.equal(light.mesh.geometry.drawRange.count,0)
assert.ok(jet.matrixWorld.equals(start))
light.dispose()
beams.dispose()
console.log('Red Kestrel verified at 30/60/120 Hz, both attacks, independent pilots, cannon origins and docking.',mesh.geometry.index.count/3,'triangles')
