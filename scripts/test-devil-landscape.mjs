import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { Vector3 } from 'three'

const read = file => readFileSync(new URL('../src/components/games/raid/' + file, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const moduleUrl = source => 'data:text/javascript;base64,' + Buffer.from(ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText).toString('base64')
const load = source => import(moduleUrl(source))
const stripImports = text => text.replace(/^import .*\n/gm, '')
const framing = [
  stripImports(read('playerMuzzle.ts')).split('export function createRaidMainShotEmitter')[0],
  read('state.ts').match(/export function getGodGundamGameplayRenderSize[^]+?\n}/)[0],
  read('chaseView.ts').match(/export function chasePilotScale[^]+?\n}/)[0],
  stripImports(read('devilFraming.ts')),
].join('\n')
const enemyModule = await load(`
${framing}
export const calls = []
const DEG=Math.PI/180, STAGE_CLEAR_SECONDS=3.15
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), getEnemyCanvasSize=()=>live.enabled ? 422 : 100
const drawDevilGundamBoss=(ctx,...args)=>calls.push(['body',ctx.angle,args[3]])
const getBossForceFieldStrength=()=>.76
export const live={enabled:false}
const enemyHullKey=()=> "devilGundamHull",getDevilBossPose=()=> "idle"
const devilBitePose=(_,dx,dy)=>({dx,dy})
const drawLiveHull=(ctx,key,x,y,size,bank,opacity,landscape,id,pose)=>{
  if(!live.enabled)return false
  calls.push(['mesh',ctx.angle,key,id,pose,size,ctx.x+x,ctx.y+y])
  return true
}
const drawBossShield=(ctx,x,y)=>calls.push(['shield',x,y])
const drawCachedBossBar=(ctx,enemy,x,y)=>calls.push(['bar',ctx.angle,x,y])
const drawCommandBossHealthBar=()=>{},drawBossFx=()=>{}
` + stripImports(read('enemyRender.ts')))

const enemy = {id:1,isBoss:true,bossKind:'devil',hp:100,maxHp:100,x:50,y:50,radius:10,phase:0,shieldTime:1,chargeTimer:0,color:'#fff'}
for (const landscape of [false,true]) for (const gpuReady of [false,true]) {
  const stack=[]
  const ctx={angle:0,save(){stack.push(this.angle)},restore(){this.angle=stack.pop()},rotate(a){this.angle+=a},translate(){},scale(){}}
  enemyModule.calls.length=0
  enemyModule.drawRaidEnemy(ctx,enemy,v=>v,v=>v,390,1000,'none',1,gpuReady,landscape)
  const body=enemyModule.calls.find(x=>x[0]==='body')
  assert.equal(body[1],landscape ? -Math.PI/2 : 0)
  assert.equal(body[2],gpuReady)
  const shield=enemyModule.calls.find(x=>x[0]==='shield')
  assert.equal(shield,undefined,'boss-wide shield ring must remain removed')
  assert.ok(enemyModule.calls.some(x=>x[0]==='bar'),'health bar was lost')
  assert.equal(ctx.angle,0,'Canvas transform leaked')
}

enemyModule.live.enabled=true
for (const landscape of [false,true]) {
  const ctx={angle:0,save(){},restore(){this.angle=0},rotate(a){this.angle+=a},translate(x,y){this.x=x;this.y=y}}
  enemyModule.calls.length=0
  const attacking={...enemy,hitFlash:.24,chargePattern:'diagonal',chargeLane:60,chargeTargetY:75}
  enemyModule.drawRaidEnemy(ctx,attacking,v=>v*3.9,v=>v*8.44,390,1000,'none',1,false,landscape)
  const mesh=enemyModule.calls.find(x=>x[0]==='mesh')
  assert.equal(mesh[1],landscape ? -Math.PI/2 : 0)
  assert.equal(mesh[2],'devilGundamHull')
  assert.equal(mesh[3],'enemy:1')
  assert.equal(mesh[4].bossForceField,.76)
  assert.equal(mesh[4].hit??0,0,'hits must not whiten the entire articulated hull')
  // Three casts the ray in the logical playfield. Compare the endpoint
  // and the reticle after the screen's clockwise landscape turn.
  const {dx,dy}=mesh[4].devilPose.bite
  const jawX=mesh[6]+dx
  const jawY=mesh[7]+dy
  const screen=(x,y)=>landscape ? [844-y,x] : [x,y]
  const [left,top]=screen(jawX,jawY)
  const [targetX,targetY]=screen(attacking.chargeLane*3.9,attacking.chargeTargetY*8.44)
  assert(Math.hypot(left-targetX,top-targetY)<1e-6,
    'jaw at '+[left,top]+' missed the warning at '+[targetX,targetY])
  assert.equal(mesh[4].devilPose.pose,'idle')
  assert(!enemyModule.calls.some(x=>x[0]==='body'),'old sprite duplicated the mesh')
  if(landscape){
    assert(mesh[5]>=390*1.35,'landscape body must fill the right side')
    assert(mesh[6]+mesh[5]*.34<350,'cables overlap the health bar')
  }
}
const gpu = await load(`
${framing}
export const live={enabled:false}
const liveHullsEnabled=()=>live.enabled
class Container { addChild(child){child.parent=this} }
class Sprite { constructor(texture){this.texture=texture;this.anchor={set(){}};this.position={set(x,y){this.x=x;this.y=y}}} destroy(){} }
class Texture { static WHITE={} }
const getEnemyCanvasSize=()=>100,getDevilBossPose=()=> 'idle',raidObjectInView=()=>true
const getDevilGpuPoseMotion=(time,phase,size)=>({
  pulse:.985+Math.sin(time/880+phase)*.016,drift:Math.sin(time/690+phase)*size*.006,tilt:Math.sin(time/1080+phase)*.012,
})
const STAGE_CLEAR_SECONDS=3.15,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
` + stripImports(read('gpuBossBodies.ts')))
const renderer=new gpu.RaidGpuBossBodies()
renderer.prepareDevil=()=>({texture:{}})
for (const landscape of [false,true]) {
  const frame={width:390,height:844,time:1000,landscape,enemies:[enemy],bounds:{}}
  renderer.update(frame)
  const pair=renderer.nodes.get(enemy.id)
  assert.ok(pair && renderer.isRendered(enemy.id),'GPU body not rendered')
  const tilt=Math.sin(frame.time/1080+enemy.phase)*0.012
  assert.ok(Math.abs(pair.base.rotation-(tilt-(landscape?Math.PI/2:0)))<1e-9)
  assert.equal(pair.blend.rotation,pair.base.rotation)
  const body=enemyModule.devilFrame(enemy,390,844,landscape,undefined,1.2,false)
  assert.equal(pair.base.position.x,195+body.dx)
  assert.equal(pair.base.position.y,422+body.dy+Math.sin(1000/690)*body.size*.006)
  assert.equal(pair.base.width,body.size*(.985+Math.sin(1000/880)*.016))
}
gpu.live.enabled=true
renderer.update({width:390,height:844,time:1010,landscape:false,enemies:[enemy],bounds:{}})
assert(!renderer.isRendered(enemy.id) && renderer.nodes.size===0,'Pixi duplicated the 3D boss')
const devil = await load(`
const DEVIL_BITE={recovery:.38},getDevilBossChargeDuration=()=>.72
${stripImports(read('bossWarnings.ts'))}
export const painted = []
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), easeOutCubic=t=>1-(1-Math.max(0,Math.min(1,t)))**3
const getBossDefeatFade=()=>1, getBossForceFieldStrength=()=>.76, prefersRaidReducedMotion=()=>false
const RAID_DEVIL_BOSS_ATTACK_FILTER='', RAID_DEVIL_BOSS_BASE_FILTER='', getDevilBossRedFilter=()=>''
const getDevilBossCanvasSprite=pose=>pose
const drawCanvasSpriteContain=(ctx,sprite,x,y,size,filter,alpha,rotation,pulse)=>painted.push({sprite,x,y,size:size*pulse})
const drawShipProtection=(ctx,x,y,size,time,force,shield,{sprite})=>painted.push({sprite,x:x+ctx.x,y:y+ctx.y,size})
` + stripImports(read('devilBossRender.ts')))
for (const sideways of [false,true]) {
  let jaw
  const ctx=new Proxy({translate(x,y){jaw=[x,y]}},{get:(obj,key)=>obj[key]??(()=>{})})
  devil.drawDevilBiteFallback(ctx,{slot:0,reach:1,gape:0,dx:39,dy:211},200,0,sideways)
  assert.deepEqual(jaw,sideways ? [-211,39] : [39,211],'fallback must use upright axes')
}
for (const gpuReady of [false, true]) for (const landscape of [false, true]) {
  const actor = {...enemy, devilVisualPose: 'idle', devilPoseChangedAt: 500}
  const context = { x: 0, y: 0, globalAlpha: 1, save(){}, restore(){}, rotate(){}, translate(x,y){this.x+=x;this.y+=y} }
  devil.painted.length = 0
  devil.drawDevilGundamBoss(context, actor, 140, 1000, gpuReady, landscape)
  const field = devil.painted.at(-1)
  if (gpuReady) {
    const motion = devil.getDevilGpuPoseMotion(1000, actor.phase, 140)
    assert.equal(devil.painted.length, 1)
    assert.equal(field.size, 140 * motion.pulse)
    assert.equal(field.x, landscape ? -motion.drift : 0)
  } else {
    assert.equal(devil.painted.length, 2)
    assert.deepEqual(field, devil.painted[0])
  }
}
console.log('Devil Gundam Canvas and GPU orientations, pose-fitted shield, and Canvas state passed')

// Exercise the production geometry, including cloned joint ownership and
// the actual vertex transforms sent to the shield and color passes.
const resolveThree = source => source.replaceAll("from 'three'", "from '"+import.meta.resolve('three')+"'")
  .replace("from 'three/addons/utils/BufferGeometryUtils.js'", "from '"+import.meta.resolve('three/addons/utils/BufferGeometryUtils.js')+"'")
const armor = moduleUrl(resolveThree(read('mechArmor.ts')))
const {buildDevilHull,bindDevilHull} = await load(resolveThree(read('devilHull.ts')).replace("from './mechArmor'","from '"+armor+"'"))
const model=buildDevilHull(null).clone(true)
const mesh=model.getObjectByName('devil-shell')
const pose=bindDevilHull(model)
const shader={uniforms:{},vertexShader:'#include <beginnormal_vertex>\n#include <begin_vertex>',fragmentShader:'#include <map_fragment>'}
mesh.material.onBeforeCompile(shader)
const palette=shader.uniforms.devilBones.value
const {position,normal,devilPart}=mesh.geometry.attributes
assert.equal(model.children.filter(part=>part.isMesh).length,1,'one articulated shell')
assert.equal(devilPart.itemSize,4)
assert(devilPart.array instanceof Uint8Array && !devilPart.normalized,'joint indices must reach the shader unchanged')
assert(position.array.every(Number.isFinite))
assert.equal(new Set(Array.from({length:position.count},(_,i)=>devilPart.getX(i))).size,palette.length)
assert(normal.array.every(Number.isFinite))
// The atlas is shared by all six copies. Independent joints must retain
// identical texture coordinates while keeping their own transforms.
const {uv}=mesh.geometry.attributes
assert(uv.array.every(value=>value>=0 && value<=1),'cavity atlas overflow')
const partUvs=name=>{
  const key=model.getObjectByName(name).userData.index
  const values=[]
  for(let i=0;i<position.count;i++)if(devilPart.getX(i)===key)values.push(uv.getX(i),uv.getY(i))
  return values
}
for(const name of ['upperHelmet','rider','crown','chest','serpent1-0','jaw1-0']){
  assert(partUvs(name).some((v,i)=>i%2===1 && v>.06),name+' needs mapped armor')
}
for(const prefix of ['serpent','jaw']){
  const source=partUvs(prefix+'1-0')
  for(const side of [-1,1])for(let i=0;i<3;i++){
    assert.deepEqual(partUvs(prefix+side+'-'+i),source,'shared '+prefix+' UVs diverged')
  }
}
const joint=name=>palette[model.getObjectByName(name).userData.index]
const sample=(name,time)=>pose('enemy:16',{pose:name,time,phase:0,defeat:0,rage:.9,paused:false},true)
sample('idle',0)
// The upper body and all six heads keep their own glowing eyes as they turn.
const litParts=new Set(), sleeveSlots=new Map()
for(let i=0;i<devilPart.count;i++){
  const joint=devilPart.getX(i)
  if(devilPart.getY(i)===1)litParts.add(joint)
  if(devilPart.getZ(i))sleeveSlots.set(joint,devilPart.getZ(i))
}
assert.equal(sleeveSlots.size,6)
for(const name of ['upperHelmet','crown','chest','shoulder-1','shoulder1']) assert(litParts.has(model.getObjectByName(name).userData.index),name+' needs its own eyes')
for(const side of [-1,1]) for(let i=0;i<3;i++){
  const head=model.getObjectByName('serpent'+side+'-'+i)
  assert.equal(head.parent.name,'neck'+side+'-'+i)
  assert(litParts.has(head.userData.index),'each serpent needs glowing eyes')
  const slot=2*i+(side>0?1:0)
  assert.equal(sleeveSlots.get(head.parent.userData.index),slot+1,'sleeve follows its own bite curve')
}
// Open palms face the player with fingers down. The thumb has to be
// outside the index knuckles on each side, including after wrist rotation.
for(const side of [-1,1]){
  const outward=name=>side*joint(name+side).elements[12]
  assert(outward('thumb')>outward('outerClaws') && outward('outerClaws')>outward('claws'),
    'thumb and finger order reversed on palm '+side)
}
// Use local rotations here. A rigid hand following the wrist would also
// move in world space, even with every finger frozen in its bind pose.
const articulated=['upperHelmet','upperBicep1','upperCuff-1','claws1','outerClaws1','thumb-1']
const rest=articulated.map(name=>model.getObjectByName(name).quaternion.clone())
const foldedWing=joint('wing1').clone()
const wrist=joint('hand-1').elements[14]
sample('attack',100)
assert(joint('hand-1').elements[14]>wrist+45,'the reaching arm must advance in depth')
sample('attack2',200)
assert(joint('hand1').elements[12]<0 && joint('hand-1').elements[12]>0,'the guard must cross at the chest')
for(const [i,name] of articulated.entries()){
  assert(rest[i].angleTo(model.getObjectByName(name).quaternion)>.05,name+' must articulate in guard')
}
sample('rage',300)
for(const side of [-1,1]) {
  assert(joint('wing'+side).elements[1]*side>0,'rage must lift both wings')
}
assert(!foldedWing.equals(joint('wing1')))
assert(shader.uniforms.devilHeat.value>0,'rage must light the armor')
assert(palette.every(m=>m.elements.every(Number.isFinite)))
const idle=(time,paused=false,reduced=false)=>pose('enemy:17',{pose:'idle',time,phase:0,defeat:0,rage:0,paused},reduced)
const moving=['serpent1-0','serpent-1-1','cables1','wing-1',...articulated]
idle(0)
const curves=shader.uniforms.devilCurves.value
const initialCurves=curves.map(v=>v.clone())
const start=moving.map(name=>joint(name).clone())
idle(680)
assert(curves.every((v,i)=>!initialCurves[i].equals(v)),'all six spines must change their curves')
const end=moving.map(name=>joint(name).clone())
assert(start.every((m,i)=>!m.equals(end[i])),'idle must animate wings, heads and trailing cables')
idle(880,true)
assert(moving.every((name,i)=>joint(name).equals(end[i])),'pause must freeze the entire rig')
idle(1020,false,true)
const still=moving.map(name=>joint(name).clone())
idle(1690,false,true)
assert(moving.every((name,i)=>joint(name).equals(still[i])),'reduced motion must suppress idle sway')
// The jaw socket must land at the world target despite a rotated parent.
model.rotation.set(-.06,-.55,.02)
model.position.set(200,110,-12)
const target=new Vector3(-72,98,105)
const state={pose:'attack',phase:.3,defeat:0,rage:0,paused:false}
const biteEnemy={...enemy,chargePattern:'diagonal',chargeTimer:.12,devilBiteHead:0}
const windup=devil.devilBitePose(biteEnemy,0,0)
assert(windup.gape>.9 && windup.reach<1)
for(let slot=0;slot<6;slot++) {
  const name=(slot%2?1:-1)+'-'+Math.floor(slot/2)
  const bite=devil.devilBitePose({...biteEnemy,chargeTimer:0,beamVolleyRecovery:.38,devilBiteHead:slot},0,0)
  pose('enemy:18',{...state,time:2000+slot*16,bite},false,target)
  const point=new Vector3().setFromMatrixPosition(joint('serpent'+name))
  assert(mesh.localToWorld(point).distanceTo(target)<1e-5,'jaw missed the marked position')
  const end=curves[slot*3+2]
  const socket=new Vector3(end.x,end.y,end.z).applyMatrix4(joint('neck'+name))
  assert(socket.distanceTo(new Vector3(0,0,-12).applyMatrix4(joint('serpent'+name)))<1e-5)
  assert.equal(bite.gape,0)
}
assert.equal(devil.devilBitePose({...biteEnemy,chargeTimer:0,beamVolleyRecovery:0},0,0),undefined)
console.log('Devil boss wings, serpent heads, cables, shield transforms, reach, guard and rage passed')

// Check the same palette matrices used by the vertex shader, including the
// mesh scale and a non-identity world transform.
const mouths=Array.from({length:6},()=>new Vector3())
const sampleMouths=time=>pose('enemy:19',{...state,time,mouths},false)
sampleMouths(100)
// Check the silhouette independently of the renderer's frame size.
const bounds=name=>{
  const bone=model.getObjectByName(name)
  const id=bone.userData.index
  const lower=new Vector3(Infinity,Infinity,Infinity),upper=lower.clone().multiplyScalar(-1)
  const p=new Vector3()
  for(let i=0;i<position.count;i++)if(devilPart.getX(i)===id){
    p.fromBufferAttribute(position,i).applyMatrix4(palette[id])
    lower.min(p); upper.max(p)
  }
  return {lower,upper,width:upper.x-lower.x}
}
const crown=bounds('crown'),rider=bounds('rider')
const span=bounds('wing1').upper.x-bounds('wing-1').lower.x
const shoulders=bounds('shoulder1').upper.x-bounds('shoulder-1').lower.x
assert(span>2*shoulders,'wings must extend beyond twice the shoulder span')
assert(rider.width<.7*crown.width && bounds('upperHelmet').width<crown.width*.25,
  'the smaller suit must sit inside the giant crest')
assert(bounds('wing1').upper.y>rider.upper.y+200,'wing tips must tower above the rider')
const firstMouths=mouths.map(point=>point.clone())
sampleMouths(780)
for(const [slot,point] of mouths.entries()){
  const suffix=(slot%2?1:-1)+'-'+Math.floor(slot/2)
  const top=new Vector3(0,-6,32).applyMatrix4(joint('serpent'+suffix))
  const bottom=new Vector3(0,-9,25).applyMatrix4(joint('jaw'+suffix))
  assert(point.distanceTo(top.lerp(bottom,.5).applyMatrix4(mesh.matrixWorld))<1e-6)
  assert(point.distanceTo(firstMouths[slot])>.01)
}

const runtime=read('GradiusRaidRuntime.tsx')
const firing=runtime.slice(runtime.indexOf('  const devilMuzzle ='),runtime.indexOf('  const beginCarrierRecovery ='))
const {ChaseFlight}=await load(stripImports(read('chaseFlight.ts')))
const {ChaseView}=await load(stripImports(read('chaseView.ts')))
const bakedMouths=JSON.parse(read('devilMouths.json'))
const volley=await load(`
  ${framing}
  const shipSizeRef={current:1.2}
  const devilMouths=${JSON.stringify(bakedMouths)}
  const useCallback=f=>f, WIDTH=100, HEIGHT=100
  const getCommandBossProfile=()=>null, markBossAttack=()=>{},emitCommandBossShot=()=>{}
  const getEnemyCanvasSize=()=>420
  const Math=Object.create(globalThis.Math)
  Math.random=()=>0
  export function shoot(flight,chaseCamera,landscape,offsets,enemy,player){
    const enemyShotsRef={current:[]},viewportMetricsRef={current:{cssWidth:400,cssHeight:800}}
    const shipsRef={current:{devilMouthOffset:(_,slot)=>offsets?.[slot]}}
    const landscapeRef={current:landscape}
    let shotId=0
    ${firing}
    fireEnemy(enemy,player,300)
    fireEnemy(enemy,player,900)
    return enemyShotsRef.current
  }
`)
for(const mode of ['portrait','landscape','chase','shared']){
  const flight=new ChaseFlight(),camera=new ChaseView(flight)
  const player={x:50,y:82},boss={...enemy,x:50,y:21}
  const side=mode==='landscape'
  flight.begin(player,1,mode==='chase',mode==='chase'||mode==='shared')
  const offsets=mouths.map((_,i)=>({x:i*21-60,y:i*8-14}))
  const shots=volley.shoot(flight,camera,side,offsets,boss,player)
  assert.equal(shots.length,8)
  flight.registerVolley(boss,shots,0,player,[boss],false)
  const body=enemyModule.devilFrame(boss,400,800,side,flight.chase?camera:undefined,1.2,true)
  for(const [j,slot] of [0,2,5,3,4,3,1,2].entries()){
    const shot=shots[j]
    assert(Number.isFinite(shot.vx+shot.vy))
    const dx=flight.chase?camera.xAt(shot.x,shot.y)-camera.xAt(boss.x,boss.y):shot.x-boss.x
    const dy=flight.chase?camera.yAt(shot.y,flight.shotLift(shot))-camera.yAt(boss.y,flight.enemyLift(boss)):shot.y-boss.y
    assert(Math.abs(dx*4-offsets[slot].x-body.dx)<1e-6,mode+' horizontal')
    assert(Math.abs(dy*8-offsets[slot].y-body.dy)<1e-6,mode+' vertical')
    if(flight.enabled)assert(Math.abs(flight.shotLift(shot,player.y)-flight.lift)<1e-6)
  }
}
console.log('Six animated mouths and two alternating volleys passed in all views')

// Reproject the original mesh against the stored camera fit. This catches
// a geometry change shipped without the matching sprite hardpoints.
model.position.set(0,0,0)
const cameraScale=.5/Math.tan(35*Math.PI/360)
let distance
for(const [name,yaw,time] of [['idle',0,1110],['idle2',.17,1520],['attack',-.14,2800],['attack2',-.22,2090],['rage',.12,1520]]){
  model.rotation.set(-.06,yaw,0,'YXZ')
  pose(name,{pose:name,time,phase:.2,defeat:0,rage:name==='rage'?.28:0,paused:false,mouths},false)
  assert.equal(bakedMouths[name].length,6)
  for(const [slot,point] of mouths.entries()){
    const [u,v]=bakedMouths[name][slot]
    distance ??= point.z+point.x*cameraScale/u
    const k=cameraScale/(distance-point.z)
    assert(Math.hypot(u-point.x*k,v+point.y*k)<.00004,name+' jaw '+slot+' needs rebaking')
  }
}
const baked=enemyModule.devilFrame(enemy,400,800,false,undefined,1.2,false)
const fallback=volley.shoot(new ChaseFlight(),null,false,undefined,{...enemy,x:50,y:21},{x:50,y:82})
for(const [j,slot] of [0,2,5,3,4,3,1,2].entries()){
  const [u,v]=bakedMouths.attack2[slot]
  assert(Math.abs(fallback[j].x-50-(u*baked.size+baked.dx)/4)<1e-6)
  assert(Math.abs(fallback[j].y-21-(v*baked.size+baked.dy)/8)<1e-6)
}
console.log('Colony silhouette and all 30 baked mouth positions passed')

// Measure the red suit itself through the shader matrices. A wider wing
// span alone must not satisfy the scale check.
const {devilFrame,getRaidPlayerHullSize,chasePilotScale}=enemyModule
for(const [w,h] of [[320,640],[390,844],[768,1024],[720,1280],[1080,1920]]){
  for(const mode of ['portrait','landscape','chase','shared']){
    const rear=mode==='chase'||mode==='shared',side=mode==='landscape'
    const width=rear?h:w,height=rear?w:h
    const flight=new ChaseFlight(),pilot={x:50,y:82}
    flight.begin(pilot,1,mode==='chase',rear)
    const chase=rear?new ChaseView(flight):undefined
    chase?.update(1000,1,pilot,false,false,mode==='shared',0,undefined,undefined,width/height)
    const boss={...enemy,y:21}
    for(const shipSize of [1,1.2,1.5]){
      const frame=devilFrame(boss,width,height,side,chase,shipSize,true)
      const pilotSize=getRaidPlayerHullSize('coreLander',width,side,shipSize)*1.08
        *(rear?chasePilotScale(width,height)*.81:1)
      pose('scale',{...state,pose:'idle',time:0,phase:0,riderScale:frame.riderScale,spread:frame.spread},true)
      const actual=bounds('rider').width*frame.size/1130
      assert(Math.abs(actual-pilotSize*122/288)<.1,mode+' rider shoulder width '+actual)
      assert(frame.size>=w*1.12,mode+' colony undersized')
      if(rear){
        assert(devilFrame({...boss,y:-28},width,height,side,chase,shipSize,true).size<frame.size)
        // Check the worst outward swing in the shared tablet camera.
        model.rotation.set(-.06,0,0)
        model.scale.setScalar(frame.size/288)
        model.updateMatrixWorld(true)
        pose('swing',{...state,pose:'rage',time:4690,phase:4.27,spread:frame.spread,mouths},false)
        const focal=chase.focal(height)
        for(const jaw of mouths)assert(Math.abs(jaw.x)*focal/(focal-jaw.z)<width*.47,'mouth offscreen')
        model.rotation.set(0,0,0)
        model.scale.setScalar(1)
      }
      if(!rear&&!side){
        for(const sign of [-1,1])for(let i=0;i<3;i++){
          const box=bounds('serpent'+sign+'-'+i)
          assert(Math.max(-box.lower.x,box.upper.x)*frame.size/1130<width*.5,'head clipped in portrait')
        }
      }
    }
  }
}
console.log('Playable shoulder scale and colony framing passed at 60 camera, viewport and ship size combinations')
