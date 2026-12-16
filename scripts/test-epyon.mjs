// Only the transforming pilot's combat clock and the rig it drives.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {Vector3} from 'three'
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  export * from './src/components/games/raid/epyon'
  export * from './src/components/games/raid/epyonArmor'
  export * from './src/components/games/raid/mechHullRig'
`},bundle:true,write:false,format:'esm',platform:'browser'})
const {epyonCooldown,fireEpyon,switchEpyon,buildEpyon,rigMechHull,poseMechHull}=
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const body=buildEpyon(null),rig=rigMechHull(body)
const target=new Vector3(-542,18,23)
const draw={key:'epyon',landscape:true}
const marks=new Set()
const enemy={x:55,y:12,hp:400,radius:3,id:14}
const flight={enabled:true,lift:1,aimUp:.02,aimX:.09,enemyLift:()=>3}
for(const hz of [30,60,120]){
  const p={hp:6,fireCooldown:0,specialCooldown:0,x:50,y:82}
  const shots=[]
  const tick=()=>{
    p.fireCooldown=p.fireCooldown<=1/hz+1e-8?0:p.fireCooldown-1/hz
    p.specialCooldown=epyonCooldown(p.specialCooldown,1/hz)
    fireEpyon(p,[enemy],flight,5,round=>shots.push(round))
  }
  for(let i=0;i<hz*4 && shots.length<6;i++)tick()
  assert.deepEqual(shots.map(s=>s.kind),[...Array(3).fill('epyonSlash'),...Array(3).fill('epyonLash')])
  assert.equal(new Set(shots.slice(0,3).map(s=>s.angle)).size,3)
  for(const shot of shots.slice(3))assert.deepEqual([shot.x,shot.y,shot.epyonLift],[55,12,3])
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
    const link=rig.dragon.links.at(-1)
    const tip=link.localToWorld(new Vector3(0,-9.45,0))
    assert(tip.distanceTo(target)<.001,'whip missed the damage point')
  }
}
assert.equal(marks.size,6)
for(let i=0;i<=40;i++){
  draw.epyon={move:-1,phase:0,fold:i/40}
  poseMechHull(rig,draw,true,0,0)
  assert(rig.transforms.every(({local})=>local.elements.every(Number.isFinite)))
}
assert(rig.sides.every(s=>s.boot.getWorldPosition(new Vector3()).y>70))
// Check in flight coordinates so camera pitch cannot disguise inverted feet.
for (const [landscape,chase] of [[true,false],[true,true],[false,false]]) {
  draw.landscape=landscape
  poseMechHull(rig,draw,chase,0,0)
  body.updateMatrixWorld(true)
  const inFrame=(bone,point=new Vector3())=>rig.frame.worldToLocal(bone.localToWorld(point))
  for(const {thigh,knee,boot} of rig.sides) {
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
for (let move=0;move<3;move++) {
  draw.epyon={fold:0,move,phase:.42}
  poseMechHull(rig,draw,false,0,0)
  const edge=rig.dragon.edge
  const blade=edge.localToWorld(new Vector3(0,0,-198)).sub(edge.getWorldPosition(new Vector3()))
  blade.applyAxisAngle(new Vector3(0,1,0),-1.94)
  assert(Math.hypot(blade.x,blade.y)>158,'blade foreshortened in side view')
}
console.log('Epyon combo, whip contact, transform, dragon salvos and 5s lock passed')
