// Only the transforming pilot's combat clock and the rig it drives.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {Vector3} from 'three'
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  export * from './src/components/games/raid/epyon'
  export * from './src/components/games/raid/epyonMotion'
  export * from './src/components/games/raid/epyonWave'
  export * from './src/components/games/raid/epyonFx'
  export * from './src/components/games/raid/chaseFlight'
  export * from './src/components/games/raid/chaseView'
  export * from './src/components/games/raid/mechStance'
  export * from './src/components/games/raid/mechBody'
  export * from './src/components/games/raid/epyonArmor'
  export * from './src/components/games/raid/mechHullRig'
`},bundle:true,write:false,format:'esm',platform:'browser'})
const {epyonWave,ChaseView,ChaseFlight,drawChaseWave,drawEpyonWave,drawEpyonCharge,drawExcalibur,waveSegments,SpecialPress,startExcalibur,advanceExcalibur,excaliburDamage,excaliburContact,plantedReach,plantedHalfSpan,cutAngles,cutRelease,buildMechHull,epyonCooldown,fireEpyon,switchEpyon,buildEpyon,rigMechHull,poseMechHull}=
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const body=buildEpyon(null),rig=rigMechHull(body)
// Check the packed edge independently of the camera-facing glow. The
// blade remains visible when the wrist rolls or the glow is occluded.
{
  const {mechPivot,color,mechLight}=body.children.find(o=>o.isMesh).geometry.attributes
  let vertices=0
  for(let i=0;i<color.count;i++){
    if(mechPivot.getX(i)!==rig.dragon.edge.userData.pivot)continue
    assert(color.getX(i)>color.getY(i) && color.getX(i)>color.getZ(i),'crimson blade')
    assert.equal(mechLight.getX(i),4,'the edge must emit light')
    vertices++
  }
  assert(vertices>0)
  const colors=[]
  const ctx={save(){},restore(){},translate(){},rotate(){},scale(){},beginPath(){},
    moveTo(){},lineTo(){},quadraticCurveTo(){},fill(){colors.push(this.fillStyle)}}
  for(const side of [true,false]){
    drawEpyonWave(ctx,{angle:0,epyonAge:.22},0,0,100,false,side)
    drawEpyonCharge(ctx,{excaliburCharge:1,fold:0},0,0,150,side,false)
  }
  assert(colors.length>0)
  for(const paint of colors){
    const [r,g,b]=paint.startsWith('#') ? paint.slice(1).match(/../g).map(x=>parseInt(x,16))
      : paint.slice(5).split(',').map(Number)
    assert(r>g && r>b,'Canvas sword effects must match the red edge')
  }
}
const target=new Vector3(-542,18,23)
const draw={key:'epyon',landscape:true}
const marks=new Set()
for(const source of ['Space','ShiftLeft','ShiftRight','pad:1','pad:2','touch:5']){
  const press=new SpecialPress()
  press.begin(source,501)
  press.begin(source,1000)
  assert.equal(press.poll(3500),undefined)
  assert.equal(press.poll(3501),'hold')
  assert.equal(press.poll(3600,source),undefined)
  press.begin(source,4200)
  press.cancel()
  assert.equal(press.poll(8000,source),undefined)
}
for(const hz of [30,60,120])for(const dragon of [false,true]){
  const p={hp:5,invuln:0,specialCooldown:0,fireCooldown:0}
  if(dragon){switchEpyon(p);p.specialCooldown=0;p.epyon.fold=1}
  assert(startExcalibur(p,35))
  assert(!switchEpyon(p))
  let count=0
  for(let i=0;i<hz*2;i++){
    if(p.epyon.excaliburAge!==undefined)
      fireEpyon(p,[],{enabled:false},1,()=>assert.fail('extra shot during the cut'))
    if(advanceExcalibur(p.epyon,1/hz)){
      assert.equal(p.epyon.fold,0)
      assert(Math.abs((i+1)/hz-excaliburContact)<=1/hz)
      count++
    }
  }
  assert.equal(count,1)
  assert.equal(p.epyon.excaliburAge,undefined)
  p.specialCooldown=0
  assert(!startExcalibur(p,35))
  assert(switchEpyon(p),'form switching remains available during the sword cooldown')
}
assert(excaliburDamage({maxHp:200},4)>=200)
assert.equal(excaliburDamage({maxHp:10000,isBoss:true},4),5200)
for(const [side,chase] of [[true,false],[false,false],[false,true]]){
  const pose=(ms,lift,age)=>poseMechHull(rig,{key:'epyon',landscape:side,epyon:{fold:0,move:-1,phase:0,excaliburAge:age}},
    chase,side?-lift:0,ms,side?0:lift)
  const sail=rig.sides[1].sail,vane=rig.sides[1].vane
  pose(0,0)
  const level=sail.rotation.z,hinge=rig.sides[1].hinge.rotation.y
  pose(1,1);pose(131,1)
  assert(sail.rotation.z>level+.37)
  const raised=vane.rotation.z
  pose(305,1)
  assert(sail.rotation.z<level-.24)
  assert(raised!==vane.rotation.z)
  pose(720,-1)
  // A dive combines a modest downward tilt with a larger aft sweep.
  assert(Math.abs(sail.rotation.z-level+.18)<1e-6)
  assert(Math.abs(rig.sides[1].hinge.rotation.y-hinge+.26)<1e-6)
  pose(900,0,excaliburContact)
  assert(rig.dragon.edge.scale.z>4 && rig.dragon.edge.scale.x>2.5)
  pose(1600,0)
  assert(rig.dragon.edge.scale.z<1.2)
}
// The wake must end at the last displayed tip, even if the second
// player's sword crosses the screen in the opposite direction.
{
  const path=[]
  const ctx={canvas:{width:800,height:400},save(){},restore(){},beginPath(){path.length=0},
    moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},fill(){},stroke(){}}
  // The hold ring belongs to the HUD, never the pilot's canvas position.
  drawExcalibur(ctx,{excaliburCharge:.5},401,310,800,400,false)
  assert.deepEqual(path,[])
  const sweep=(key,age,tx,ty)=>drawExcalibur(ctx,{excaliburAge:age},401,310,800,400,false,
    {key,x:413,y:273,tx,ty})
  const a={}, b={}
  sweep(a,.78,623,103)
  sweep(b,.78,197,228)
  sweep(a,.81,437,184)
  assert.deepEqual([path[0],path[path.length/2]],[[623,103],[437,184]])
  sweep(b,.81,329,124)
  assert.deepEqual([path[0],path[path.length/2]],[[197,228],[329,124]])
}

// Both ends, the center, a later wave and an off-axis miss. No target
// can take another hit just because it stayed inside this slash.
for(const [side,chase] of [[true,false],[false,false],[false,true]]){
  const shot={kind:'epyonSlash',x:50,y:60,angle:0,radius:5.4,epyonAge:.3,vx:0,vy:-113}
  const lane=chase ? new ChaseFlight() : undefined
  const pilot={x:50,y:82}
  lane?.begin(pilot,1,true)
  const advance=()=>epyonWave(shot).update(shot,390,844,side,false,lane)
  const arc=advance()
  const row=[28,50,72].map((x,id)=>({id,x,y:chase?60:x===50?58.5:64.5,radius:1.5}))
  assert(row.every(e=>arc.hit(e)),'center and both tips must hit')
  assert(row.every(e=>!arc.hit(e)),'no repeated damage')
  assert(!arc.hit({id:4,x:81,y:60,radius:2}))
  if(chase){
    assert(!arc.hit({id:5,x:50,y:60,radius:2},12),'respect altitude')
    const lens=new ChaseView(lane)
    lens.update(10,1,pilot,false,false,false,0,undefined,undefined,844/390)
    const extent=(angle=0)=>{
      const points=[]
      const add=(x,y)=>points.push([x,y])
      const ctx={save(){},restore(){},beginPath(){},fill(){},moveTo:add,lineTo:add}
      const wave={...shot,angle}
      drawChaseWave(ctx,lens,lens.list([wave],'bolt')[0],844,390,false)
      const [x,y]=points[0], [tx,ty]=points[waveSegments]
      const dx=tx-x,dy=ty-y
      const span=Math.hypot(dx,dy)
      const [mx,my]=points[points.length-3*waveSegments/2]
      const sag=Math.abs((mx-x)*dy-(my-y)*dx)/(span*span)
      assert(sag>.05 && sag<.19,'visible but foreshortened crescent')
      assert(Math.abs(Math.atan2(dy,dx)-angle)<.15,'projected edge keeps the cut angle')
      const arc=epyonWave(wave).update(wave,844,390,false,false,lane)
      for(const i of [0,waveSegments/2,waveSegments]){
        const [x,y,lift]=arc.points.slice(3*i,3*i+3)
        assert(arc.hit({x,y,radius:1,id:i},lift),'contact follows tilted ridge')
      }
      return span
    }
    const near=extent()
    for(const angle of [cutAngles[0],cutAngles[1],-Math.PI/2])extent(angle)
    shot.y=25
    assert(extent()<near*.7,'the blade must recede with distance')
  }
  shot.y=25
  assert(advance().hit({id:6,x:50,y:24,radius:2}),'next row must also be hit')
}

const enemy={x:55,y:12,hp:400,radius:3,id:14}
for(const dragon of [false,true]){
  const p={hp:6,invuln:0,fireCooldown:0,specialCooldown:0,x:50,y:82}
  const shots=[],emit=shot=>shots.push(shot.kind)
  if(dragon){switchEpyon(p);p.specialCooldown=0;p.epyon.fold=1}
  else fireEpyon(p,[],{enabled:false},5,emit) // interrupt a pending sword cut
  let length=0
  for(let frame=1;frame<180;frame++){
    p.fireCooldown=Math.max(0,p.fireCooldown-1/60)
    fireEpyon(p,[enemy],{enabled:false},5,emit,frame/180)
    poseMechHull(rig,{key:'epyon',epyon:p.epyon},true,0,frame*1000/60)
    const next=rig.dragon.edge.scale.z
    assert(next>=length,'blade shrank during a whip')
    length=next
  }
  assert(shots.length>=4 && shots.every(k=>k==='epyonLash'),'only whips during charge')
  assert(length>4 && startExcalibur(p,35))
  poseMechHull(rig,{key:'epyon',epyon:p.epyon},true,0,3000)
  assert(rig.dragon.edge.scale.z>=length,'full blade must carry into release')
}
const flight={enabled:true,chase:true,lift:1,aimUp:.02,aimX:.09,enemyLift:()=>3}
for(const hz of [30,60,120]){
  const p={hp:6,fireCooldown:0,specialCooldown:0,x:50,y:82}
  const shots=[]
  const tick=()=>{
    p.fireCooldown=p.fireCooldown<=1/hz+1e-8?0:p.fireCooldown-1/hz
    p.specialCooldown=epyonCooldown(p.specialCooldown,1/hz)
    fireEpyon(p,[enemy],flight,5,round=>shots.push(round))
  }
  for(let i=0;i<hz*7 && shots.length<13;i++)tick()
  const wave='epyonSlash',lash='epyonLash'
  assert.deepEqual(shots.map(s=>s.kind),[wave,wave,wave,lash,lash,lash,wave,lash,wave,lash,wave,lash,wave])
  assert.deepEqual(shots.slice(0,3).map(s=>s.angle),cutAngles)
  assert.equal(shots[6].angle,-Math.PI/2,'second phrase opens with overhead cut')
  assert.deepEqual(shots.slice(6,12).map(s=>s.damage),[0,3,1,4,2,5].map(i=>shots[i].damage))
  for(const shot of shots.filter(s=>s.kind===lash))assert.deepEqual([shot.x,shot.y,shot.epyonLift],[55,12,3])
  shots.length=0
  for(const dragon of [true,false]){
    assert(switchEpyon(p))
    assert.equal(p.specialCooldown,5)
    for(let i=1;i<=5*hz;i++){
      tick()
      if(i<5*hz)assert(!switchEpyon(p))
      assert.equal(p.epyon.dragon,dragon)
      if(i===hz && dragon){
        assert.equal(shots.filter(s=>s.epyonMini).length,4)
        assert.deepEqual(shots.filter(s=>s.kind==='epyonRay').map(s=>s.railSide),[-1,1])
      }
    }
    assert.equal(p.specialCooldown,0)
    assert.equal(p.epyon.fold,Number(dragon))
  }
}
for(let move=0;move<6;move++){
  draw.epyon={fold:0,phase:.55,move}
  poseMechHull(rig,draw,false,0,0,0,false,0,target)
  body.updateMatrixWorld(true)
  const wrist=rig.sides[move<3?1:0].hand
  marks.add(wrist.matrixWorld.elements.map(n=>n.toFixed(3)).join(','))
  if(move>=3){
    const {socket,shield}=rig.dragon
    assert(socket.getWorldPosition(new Vector3()).distanceTo(shield.getWorldPosition(new Vector3()))<.001)
    const link=rig.dragon.links.at(-1)
    const tip=link.localToWorld(new Vector3(0,-9.45,0))
    assert(tip.distanceTo(target)<.001,'whip missed the damage point')
  }
}
assert.equal(marks.size,6)
const {shield,pelvis}=rig.dragon
assert.equal(shield.parent,pelvis)
let previous,openHead
for(let i=0;i<=40;i++){
  draw.epyon={move:-1,phase:0,fold:i/40}
  poseMechHull(rig,draw,true,0,0)
  assert(rig.transforms.every(({local})=>local.elements.every(Number.isFinite)))
  if(!i)openHead=rig.head.matrix.clone()
  if(i>=16)assert(rig.head.scale.x<.001,'helmet must retract before the pack rolls forward')
  const base=pelvis.worldToLocal(shield.localToWorld(new Vector3(0,-45,0)))
  if(previous)assert(base.distanceTo(previous)<16,'whip jumped between sockets')
  previous=base
}
assert(rig.sides.every(s=>s.boot.getWorldPosition(new Vector3()).y>70))
// Check in flight coordinates so camera pitch cannot disguise inverted feet.
for (const [landscape,chase] of [[true,false],[true,true],[false,false]]) {
  draw.landscape=landscape
  poseMechHull(rig,draw,chase,0,0)
  body.updateMatrixWorld(true)
  const inFrame=(bone,point=new Vector3())=>rig.frame.worldToLocal(bone.localToWorld(point))
  const root=inFrame(shield)
  assert(Math.abs(root.x)<.001 && root.z>15,'shield must dock on the center of the pelvis')
  const tail=inFrame(rig.dragon.links.at(-1))
  assert(tail.y<root.y-155,'tail must trail behind the pelvis')
  for(const {side,talons,thigh,knee,boot} of rig.sides) {
    const claw=inFrame(talons,new Vector3(0,-20,6))
    assert(claw.x*side>25 && claw.z < -60 && claw.y>root.y-65,'claws must hang separately under each wing')
    const hip=inFrame(thigh),cap=inFrame(knee),ankle=inFrame(boot)
    const tip=inFrame(boot,new Vector3(0,-9,-41))
    const crown=inFrame(boot,new Vector3(0,2,-20))
    const sole=inFrame(boot,new Vector3(0,-16,-20))
    assert(cap.z>hip.z+20 && cap.z>ankle.z+10,'dragon knee must arch above the hip and ankle')
    assert(crown.z>sole.z+14,'gold rails must face skyward')
    assert(tip.y>ankle.y+34 && tip.z<ankle.z-10,'snout must slope down and forward')
  }
}
draw.landscape=true
// Reuse the flight rig after transforming. The stowed head must return
// to the same neck position and full size, even with reduced motion.
for(const reduced of [true,false]){
  for(const fold of [1,0]){
    draw.epyon={move:-1,phase:0,fold}
    poseMechHull(rig,draw,true,0,0,0,reduced)
    if(fold)assert(rig.head.scale.x<.001)
    else assert(rig.head.matrix.equals(openHead),'head failed to return from dragon mode')
  }
}
for (let move=0;move<3;move++) {
  draw.epyon={fold:0,move,phase:.42}
  poseMechHull(rig,draw,false,0,0)
  const edge=rig.dragon.edge
  const blade=edge.localToWorld(new Vector3(0,0,-198)).sub(edge.getWorldPosition(new Vector3()))
  blade.applyAxisAngle(new Vector3(0,1,0),-1.94)
  assert(Math.hypot(blade.x,blade.y)>158,'blade foreshortened in side view')
}
// Follow the actual point through release, including the quarter turn of
// the landscape display. A matching pose alone can't detect a reversed cut.
const up=new Vector3(0,1,0)
const horizontal=new Vector3(1,0,0)
const tipAt=(move,t,side,chase,turn,nextMove)=>{
  const yaw=chase ? .136*turn : (side ? -1.94 : 0)+.22*turn
  draw.landscape=side
  draw.epyon={move,phase:t,fold:0,nextMove}
  poseMechHull(rig,draw,chase,turn,0)
  const tip=rig.dragon.edge.localToWorld(new Vector3(0,0,-198))
  tip.applyAxisAngle(up,yaw)
  if(chase)tip.applyAxisAngle(horizontal,-Math.PI/2)
  return tip
}
for(const [side,chase] of [[true,false],[false,false],[true,true]]){
  const cuts=[...cutAngles.entries()]
  if(chase)cuts.push([0,-Math.PI/2,7])
  for(const turn of [-1,0,1])for(const [move,angle,nextMove] of cuts){
    const tip=tipAt(move,cutRelease+.01,side,chase,turn,nextMove)
    const delta=tip.sub(tipAt(move,cutRelease-.01,side,chase,turn,nextMove))
    const sideView=side&&!chase
    const tangent=sideView ? -Math.sin(angle)*delta.x-Math.cos(angle)*delta.y
      : Math.cos(angle)*delta.x-Math.sin(angle)*delta.y
    const direction=sideView && move!==1 ? 1 : -1
    assert(direction*tangent/Math.hypot(delta.x,delta.y)>.97,'wave must peel away in the direction of the cut')
  }
}

// At full deployment the only landscape steering must come from the
// ship's bank. Advancing or braking must never pitch the twin heads.
draw.landscape=true
draw.epyon={move:-1,phase:0,fold:1}
for(const turn of [-1,0,1])for(const climb of [-1,0,1]){
  poseMechHull(rig,draw,false,turn,0,climb)
  assert(rig.frame.quaternion.angleTo(body.quaternion)<1e-6)
  for(const {boot} of rig.sides){
    const muzzle=boot.localToWorld(new Vector3(0,-9,-41))
    assert(muzzle.y>90,'laser must originate in front of the pilot')
  }
}

// Measure the packed vertices, including their live pivot transforms, in
// the same inspection pose so a change in menu framing cannot mask a short suit.
function dimensions(model,key){
  const b=rigMechHull(model)
  poseMechHull(b,{key,inspection:{}},false,0,0)
  const parts=[]
  for(const item of b.transforms)parts[item.bone.userData.pivot]=item
  const {position,mechPivot}=model.children.find(o=>o.isMesh).geometry.attributes
  const p=new Vector3()
  let top=-Infinity,bottom=Infinity,belt=-Infinity,waist=0,span=0
  for(let i=0;i<position.count;i++){
    const {bone,local}=parts[mechPivot.getX(i)]
    p.fromBufferAttribute(position,i).applyMatrix4(local)
    if(bone.name==='head')top=Math.max(top,p.y)
    if(bone.name==='boot')bottom=Math.min(bottom,p.y)
    if(bone.name==='waist'){
      waist=Math.max(waist,Math.abs(p.x))
      if(p.z< -10)belt=Math.max(belt,p.y) // Measure the front plates, clear of the internal pivot and rear latch.
    }
    if(bone.name==='sail'||bone.name==='fan'||bone.name==='mantle')span=Math.max(span,Math.abs(p.x))
  }
  // Both modes share the same base splay. Only third-person cruise
  // should open each hip by a further two degrees.
  const cruise=(chase)=>{
    poseMechHull(b,{key,landscape:!chase},chase,0,0)
    return b.sides.map(({thigh})=>thigh.rotation.z)
  }
  const side=cruise(false), rear=cruise(true)
  for(let i=0;i<2;i++)assert(Math.abs((rear[i]-side[i])*180/Math.PI-2)<.05,key+' cruise stance')
  return {height:top-bottom,waist,span,upper:(top-belt)/(top-bottom)}
}
const wing=dimensions(buildMechHull(false,null,true),'wingGundam')
const suit=dimensions(body,'epyon')
const god=dimensions(buildMechHull(false),'godGundam')
const spiegel=dimensions(buildMechHull(true),'spiegel')
assert(spiegel.upper>.28 && spiegel.upper<.34 && Math.abs(spiegel.height/wing.height-1)<.04,'Glass Mantis proportions')
assert(god.upper>.27 && god.upper<.33 && Math.abs(god.height/wing.height-1)<.04,'Kiln Titan proportions')
assert(Math.abs(suit.height/wing.height-1)<.04,'suit height must match Wing')
assert(suit.waist<wing.waist*1.1,'keep the waist in the same class as Wing')
assert(suit.span>suit.height*.54,'wing tips must clear the full suit height in front view')

// A matching total height alone missed the old elongated upper body.
assert(wing.upper>.28 && wing.upper<.34,'Wing crest to belt should occupy about 31% of the suit')
assert(suit.upper>.27 && suit.upper<.32,'crest to belt should occupy about 29% of the suit')
poseMechHull(rig,{key:'epyon',crouch:1},false,0,0)
for(const {boot} of rig.sides){
  const sole=boot.localToWorld(new Vector3(0,-18.8,0))
  assert(Math.abs(sole.y+plantedReach(288))<.001,'boots must meet the carrier deck')
  assert(Math.abs(Math.abs(sole.x)-288*plantedHalfSpan)<.001,'boots must match the deck shadows')
}

console.log('Rift Hound proportions, cut direction, combo, whip contact, dragon posture, laser ports and cooldown passed')
