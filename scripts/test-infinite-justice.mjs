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
  export {cannonTip} from './justiceArmor'
`},bundle:true,write:false,format:'esm',platform:'browser'})
const {duelReady,beginDuel,advanceDuel,fireDuel,buildMechHull,rigMechHull,poseMechHull,Vector3,
  FINISH,SORTIE_COOLDOWN,ChaseFlight,DragoonBeams,cannonTip}=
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
const beams=new DragoonBeams()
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
beams.dispose()
console.log('Infinite Justice verified at 30/60/120 Hz, both attacks, independent pilots, cannon origins and docking.',mesh.geometry.index.count/3,'triangles')
