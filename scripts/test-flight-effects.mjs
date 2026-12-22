import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import * as geometryUtils from 'three/addons/utils/BufferGeometryUtils.js'
import ts from 'typescript'
const { Matrix4, Vector3, Euler, Mesh, BufferGeometry, Float32BufferAttribute }=THREE

const source=name=>readFileSync(new URL('../src/components/games/raid/'+name+'.ts',import.meta.url),'utf8')
const modules=new Map([
  ['./utils',{clamp:(x,a,b)=>Math.max(a,Math.min(b,x))}],
  ['./constants',Object.fromEntries([...source('constants').matchAll(/export const (MAX_METEORS|MAX_ION_STRIKES|MAX_WRECKS|NUKE_FLASH_SECONDS|RANDOM_EVENT_WARNING_SECONDS) = ([.\d]+)/g)].map(([,k,v])=>[k,+v]))],
  ['pixi.js',{Matrix:class {}}],
  ['three',THREE],
  ['three/addons/utils/BufferGeometryUtils.js',geometryUtils],
])
function load(name) {
  if (modules.has(name)) return modules.get(name)
  assert(name.startsWith('./'),'unexpected dependency '+name)
  const code=ts.transpileModule(source(name.slice(2)),{compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,
  }}).outputText
  const exports={}
  modules.set(name,exports)
  Function('exports','require',code)(exports,load)
  return exports
}
const {HullExhaust,fighterSockets}=load('./hullExhaust')
const {FlightEffects}=load('./chaseScenery')
const {ChaseFlight}=load('./chaseFlight')
const {ChaseView,MAX_FLIGHT_BOLTS}=load('./chaseView')
const {BLACK_HOLE_AXIS_RATIO}=load('./events')
const near=(a,b)=>assert(Math.abs(a-b)<.0001,a+' differs from '+b)

// Project the manifest points through bank, pitch, heading, translation and
// non-uniform scaling, including paired and vertically separated nozzles.
const jets=new HullExhaust()
const manifest=JSON.parse(readFileSync('public/assets/ships/models/v1/manifest.json','utf8'))
const port=new Vector3(),tail=new Vector3(),m=new Matrix4()
const geometry=new BufferGeometry()
geometry.setAttribute('position',new Float32BufferAttribute([-.18,.46,0, 0,.29,0, .18,.46,0],3))
const sockets=fighterSockets(new Mesh(geometry),'fighterNeedle')
near(sockets[0][1],.29*288)
for (const pitch of [0,-1.47,-1.9]) for(const bank of [-.71,0,.72]) {
  const hull=new Matrix4().makeRotationFromEuler(new Euler(pitch,bank,.43,'YXZ'))
    .scale(new Vector3(.18,.21,.18)).setPosition(263,389,-216)
  for(const [key,nozzles] of [['scout',sockets],...Object.entries(manifest).map(([k,v])=>[k,v.nozzles])]) {
    jets.begin()
    jets.add(hull,nozzles,.7,1,1100,key==='scout')
    jets.present()
    assert.equal(jets.mesh.count,nozzles.length)
    nozzles.forEach(([x,y,z,width],i)=>{
      jets.mesh.getMatrixAt(i,m)
      port.set(x,y,z).applyMatrix4(hull)
      near(port.distanceTo(new Vector3().setFromMatrixPosition(m)),0)
      tail.set(0,-1,0).applyMatrix4(m).sub(port).normalize()
      near(tail.dot(new Vector3(0,key==='scout'?1:-1,0).transformDirection(hull)),1)
      near(new Vector3().setFromMatrixColumn(m,0).length(),width*.5*.18)
    })
  }
}
jets.begin();jets.present()
assert.equal(jets.mesh.visible,false)
jets.dispose();geometry.dispose()

const crew=load('./chaseCrew').createDeckCrew()
const {mesh}=crew
assert(mesh.isSkinnedMesh && mesh.material.vertexColors)
assert(mesh.geometry.index.count/3<24000)
const rig=mesh.skeleton
const people=rig.bones.filter(bone=>bone.name==='base')
assert.equal(people.length,10)
assert(people.every(bone=>!bone.parent),'combat must not traverse idle rigs')
const weights=mesh.geometry.attributes.skinWeight
assert(weights.array.some(x=>x>0 && x<1),'joint loops need blended weights')
for(let i=0;i<weights.count;i++)near(weights.getX(i)+weights.getY(i),1)
const skin=()=>{rig.update();return rig.boneMatrices.slice()}
crew.update(1)
const poseAtRest=skin()
assert(poseAtRest.every(Number.isFinite))
const upper=rig.bones.filter(b=>b.name==='neck')
const feet=rig.bones.filter(b=>b.name==='ankle')
const sole=new Vector3(),crown=new Vector3()
for(const bone of upper) {
  const height=crown.set(0,25,0).applyMatrix4(bone.matrixWorld).y
  assert(height>4.6 && height<5.6,'crew should fit the deck scale')
}
for(let i=0;i<120;i++){
  crew.update(i*.21)
  for(let j=0;j<feet.length;j+=2) {
    const contact=foot=>sole.set(0,-9,0).applyMatrix4(foot.matrixWorld).y
    const low=Math.min(contact(feet[j]),contact(feet[j+1]))
    assert(low>=0 && low<.18,'at least one planted boot through every stride')
  }
}
assert.notDeepEqual(skin(),poseAtRest)
crew.update(1)
assert.deepEqual(skin(),poseAtRest,'poses follow the deck clock')
const version=mesh.children[0].instanceMatrix.version
crew.update(1)
assert.equal(mesh.children[0].instanceMatrix.version,version,'paused shadows must not upload')
rig.computeBoneTexture()
crew.dispose()
assert.equal(rig.boneTexture,null)
// Exercise the same palette used by the flight, mask, hangar and strike passes.
const {buildMechHull,mechPorts}=load('./mechBody')
const {rigMechHull,poseMechHull}=load('./mechHullRig')
const {plantedReach,plantedHalfSpan,orientSideMech,bootJetPower,bootJetGain}=load('./mechStance')
for (const throttle of [bootJetPower,bootJetGain]) {
  assert(throttle(-1)>0 && throttle(-1)<throttle(0) && throttle(0)<throttle(1))
}
// Each camera maps a different pair of inputs to bank and vertical thrust.
const {WingFeathers}=load('./wingFeathers')
const wing=buildMechHull(false,null,true)
assert.equal(wing.children.filter(child=>child.isMesh).length,1)
const wingGeometry=wing.children.find(child=>child.isMesh).geometry
assert(wingGeometry.attributes.uv.array.every(n=>n>=0 && n<=1))
assert(wingGeometry.attributes.normal.array.every(Number.isFinite))
for(const camera of ['chase','side','portrait']){
  const body=rigMechHull(wing.clone(true))
  const side=camera==='side'
  const pose=(ms,x,y,extra={},reduced=false)=>{
    poseMechHull(body,{key:'wingGundam',landscape:side,...extra},camera==='chase',
      side ? -y : x,ms,side ? x : y,reduced)
    const [left,right]=body.sides
    near(left.fan.rotation.z,right.fan.rotation.z)
    near(left.hinge.rotation.y,-right.hinge.rotation.y)
    assert(left.rail && right.rail)
    return left.fan.rotation.z
  }
  const rest=pose(0,0,0)
  const span=()=>Math.abs(body.sides[0].boot.getWorldPosition(new Vector3()).x-body.sides[1].boot.getWorldPosition(new Vector3()).x)
  assert(camera==='chase' ? span()>66 && span()<71 : span()>54 && span()<65,'only the chase camera widens the Wing cruise stance')
  assert(pose(1,.4,-1,{wingBrace:1,wingDrive:true})>rest+.55)
  near(body.lift,1)
  const barrels=body.sides.map(p=>p.rail.getWorldPosition(new Vector3()))
  const tips=body.sides.map(p=>p.rail.localToWorld(new Vector3(0,-101,-9)))
  near(tips[0].distanceTo(tips[1]),barrels[0].distanceTo(barrels[1]))
  assert(tips[0].distanceTo(tips[1])<17)
  assert(span()>120,'Buster stance opens both legs well beyond the firing grips')
  const localToBody=part=>body.frame.worldToLocal(part.getWorldPosition(new Vector3()))
  assert(localToBody(body.head).z > 22,'Wing braces backward from the waist')
  const [leftToe,rightToe]=body.sides.map(p=>body.frame.worldToLocal(p.boot.localToWorld(new Vector3(0,0,-1))))
  near(leftToe.y,rightToe.y)
  near(leftToe.z,rightToe.z)
  near(leftToe.x,-rightToe.x)
  const [leftBoot,rightBoot]=body.sides.map(p=>localToBody(p.boot))
  near(leftBoot.y,rightBoot.y)
  near(leftBoot.z,rightBoot.z)
  near(leftBoot.x,-rightBoot.x)
  for(const p of body.sides) {
    const hip=localToBody(p.thigh), knee=localToBody(p.knee), boot=localToBody(p.boot)
    assert(boot.z < hip.z-35,'both boots reach forward of the hips')
    near(hip.distanceTo(boot),hip.distanceTo(knee)+knee.distanceTo(boot))
    const toe=(p.side<0 ? leftToe : rightToe).clone().sub(boot).normalize()
    const shin=boot.clone().sub(knee).normalize()
    assert(toe.x*p.side>.4 && toe.z<-.55,'boots turn outward and forward with the legs')
    assert(toe.dot(shin)>.72,'toe continues the direction of its shin')
  }
  pose(2,0,0)
  pose(10,0,1)
  assert(pose(115,0,1)>rest+.25)
  const feathers=new WingFeathers()
  const emit=ms=>{
    body.frame.updateWorldMatrix(true,true)
    feathers.shed(body,ms)
    feathers.present(ms,true)
    return feathers.mesh.count
  }
  assert.equal(emit(115),0)
  pose(150,0,1)
  assert.equal(emit(150),8)
  assert(pose(285,0,1)<rest-.35)
  assert.equal(emit(285),8) // still the same stroke
  assert.equal(emit(1500),0)
  for (const ms of [550,890,1420,2050])near(pose(ms,0,1),rest)
  assert(pose(2060,0,-1)>rest+.65)
  const [a,b]=body.sides.map(p=>p.boot.getWorldPosition(new Vector3()))
  assert(Math.abs(a.x-b.x)>20 && Math.abs(a.x-b.x)<30 && a.distanceTo(b)>30)
  for(const p of body.sides)assert(p.boot.rotation.x<-.7)
  pose(2070,0,1)
  assert(pose(2175,0,1)>rest+.25)
  pose(2220,0,1)
  assert.equal(emit(2220),8)
  near(pose(2230,0,1,{},true),rest)
  feathers.present(2230,false)
  assert.equal(emit(2230),0)
  feathers.dispose()
  for (const direction of [-1,1]){
    pose(3000,direction,0)
    for(const p of body.sides){
      if(p.side===direction)assert(p.knee.rotation.x < -1.8 && p.thigh.rotation.x>2)
      else near(p.knee.rotation.x,-.045)
    }
  }
  pose(3100,0,1,{crouch:1,deckContact:1})
  near(body.airborne,0)
  const undoPitch=camera==='chase' ? -1.43 : 0
  for(const {boot} of body.sides) {
    const sole=boot.localToWorld(new Vector3(0,-18.8,0)).applyAxisAngle(new Vector3(1,0,0),undoPitch)
    near(-sole.y,plantedReach(288,undoPitch))
    near(Math.abs(sole.x),288*plantedHalfSpan)
  }
  assert(!body.climbing)
}
for (const ninja of [false,true]) {
  const source=buildMechHull(ninja)
  const poseFor=()=>{
    const model=source.clone(true)
    const mesh=model.children.find(child=>child.isMesh)
    mesh.material=mesh.material.clone()
    const body=rigMechHull(model)
    const shader={uniforms:{},vertexShader:'#include <beginnormal_vertex>\n#include <begin_vertex>',fragmentShader:'#include <emissivemap_fragment>'}
    mesh.material.onBeforeCompile(shader)
    return {model,mesh,body,palette:shader.uniforms.mechJoints.value}
  }
  const a=poseFor(),other=poseFor()
  for(const name of ['pod','rotor','flash'])assert.equal(a.model.getObjectByName(name),undefined,
    'no external shoulder assembly in the model or the shader palette')
  assert.equal(a.mesh.geometry,other.mesh.geometry)
  assert.notEqual(a.palette[0],other.palette[0])
  assert.equal(a.model.children.filter(c=>c.isMesh).length,1)
  const {position,mechPivot,mechFinish,normal,raidOcclusion}=a.mesh.geometry.attributes
  assert.ok(position.count>10000)
  assert.equal(mechPivot.count,position.count)
  assert.equal(Math.max(...mechPivot.array),a.palette.length-1)
  assert.ok(normal.array.every(Number.isFinite))
  assert.ok(position.array.every(Number.isFinite))
  const {uv}=a.mesh.geometry.attributes
  assert.equal(uv.count,position.count)
  assert.ok(uv.array.every(n=>n>=0 && n<=1),'all UVs stay in their sheet')
  const region=i=>uv.getY(i)>.058?'surface':uv.getY(i)>.004?'mark':'hardware'
  const ids=a.mesh.geometry.index.array
  for(let i=0;i<ids.length;i+=3){
    assert.equal(region(ids[i]),region(ids[i+1]))
    assert.equal(region(ids[i]),region(ids[i+2]))
  }
  const pivot=a.body.sides[0].thigh.userData.pivot
  for(let i=0;i<position.count;i++)if(mechPivot.getX(i)===pivot){
    assert.ok(position.getZ(i)>-30,'boot trim must follow the ankle')
    if(!ninja)assert.ok(position.getZ(i)>-20,'blue skirt must stay close to the thigh')
  }
  assert.equal(mechFinish.count,position.count)
  assert.ok(mechFinish.array.includes(1) && mechFinish.array.includes(0))
  assert.ok(raidOcclusion.array.every(n=>n>=0 && n<=1))
  assert.ok(a.mesh.geometry.index.array.every(i=>i<position.count))
  const base={key:ninja?'spiegel':'godGundam',landscape:false,attack:0,crouch:0}
  const projected=(bone,p=new Vector3())=>p.applyMatrix4(a.palette[bone.userData.pivot])
  poseMechHull(a.body,base,false,0,0)
  assert.equal(Boolean(a.body.hatch),!ninja)
  if(!ninja)near(a.body.hatch.rotation.x,0)
  const shoulder=projected(a.body.sides[0].arm)
  const fist=projected(a.body.sides[0].hand)
  assert(shoulder.y>fist.y+18 && shoulder.y<fist.y+45 && fist.z<shoulder.z-12,
    'guard keeps elbows bent with fists forward at waist level')
  const lowestAnkle=Math.min(...a.body.sides.map(p=>projected(p.boot).y))
  assert(projected(a.body.head).y-lowestAnkle>166,'full silhouette with one knee leading')
  poseMechHull(a.body,{...base,inspection:{pitch:0,focus:0}},false,0,0)
  if(!ninja){
    near(projected(a.body.chest).distanceTo(projected(a.body.waist)),16)
    near(a.body.sides[0].thigh.position.y,22)
    // Inspect the actual outer leaf after armor scaling and the display pose.
    for(const side of a.body.sides){
      const tip=new Vector3()
      for(let i=0;i<position.count;i++){
        if(mechPivot.getX(i)===side.upper.userData.pivot && position.getX(i)>tip.x)
          tip.fromBufferAttribute(position,i)
      }
      projected(side.upper,tip)
      assert(Math.abs(tip.x)>Math.abs(projected(side.hand).x),'folded wing clears the gauntlet')
      assert(tip.y<projected(side.knee).y && tip.y>projected(side.boot).y,'wing tip ends beside the calf')
    }
  }
  const stowed=a.body.sides[0].upper?.rotation.z
  for(const landscape of [false,true])for(const chaseMode of [false,true])for(const crouch of [1,.5,0]){
    for (const burning of [0,.25,.5,.75,1]){
      poseMechHull(a.body,{...base,burning,crouch,attack:.88,landscape},chaseMode,.15,600)
      a.model.updateMatrixWorld(true)
      if(!ninja){
        const panel=projected(a.body.hatch,new Vector3(0,18,0))
        const hinge=projected(a.body.hatch)
        near(panel.distanceTo(hinge),18)
        near(a.body.hatch.rotation.x,-2.53*burning*burning*(3-2*burning))
        near(other.body.hatch.rotation.x,0)
      }
      assert(a.palette.every(m=>m.elements.every(Number.isFinite)))
      for(const port of mechPorts(ninja)){
        const point=new Vector3().fromArray(port)
        near(projected(a.body.engines,point.clone()).distanceTo(point.applyMatrix4(a.body.engines.matrixWorld)),0)
      }
      for(const part of a.body.sides){
        if(!ninja){
          // The three leaves must share a hinge, and both white flanks meet
          // the red spar along its length in every closed flight/deck pose.
          const {upper,middle,lower}=part
          for(const flank of [upper,lower]){
            near(projected(flank).distanceTo(projected(middle)),0)
            if(!burning){
              for(const [x,y] of [[25,1.7],[62,5.15],[110,2]]){
                const seam=projected(flank,new Vector3(x,y+.1,0))
                const spar=projected(middle,new Vector3(x,flank===upper?y:-y,0))
                near(seam.distanceTo(spar),.1)
              }
            }
          }
          if(burning===1)assert(upper.rotation.z>middle.rotation.z && middle.rotation.z>lower.rotation.z)
        }
        near(projected(part.knee).distanceTo(projected(part.thigh)),ninja?58:52)
        near(projected(part.boot).distanceTo(projected(part.knee)),ninja?70:64)
        near(projected(part.hand).distanceTo(projected(part.elbow)),32)
      }
    }
  }
  if(!ninja) {
    assert(a.body.sides[0].upper.rotation.z-stowed>1.5)
    const [l,r]=a.body.sides.map(p=>projected(p.upper,new Vector3(136,-2,0)))
    assert(l.x<-110 && r.x>110,'opposite wing pivots, full span')
    assert.equal(other.body.power.value,0)
    const haloVertex=i=>mechPivot.getX(i)===a.body.halo.userData.pivot
    const firstHalo=ids.findIndex(haloVertex)
    assert.ok(firstHalo>0 && ids.subarray(firstHalo).every(haloVertex),'blend the halo last')
  }
  poseMechHull(a.body,{...base,inspection:{pitch:0,focus:0}},false,0,0)
  const [left,right]=a.body.sides.map(p=>projected(p.boot))
  assert(left.x<-33 && right.x>33)
  near(left.y,right.y)
  // Leaving the turntable must restore the flight toe-out and clear the elbow offsets.
  poseMechHull(a.body,base,true,.15,0)
  for(const side of a.body.sides){
    near(side.boot.rotation.z,0)
    near(side.boot.rotation.y,-.22)
    near(side.elbow.rotation.y,0)
    near(side.elbow.rotation.z,0)
  }
  // Sample the actual shader palette and attachment pivots, including
  // transitions when this instance is recycled from a short-lived strike.
  const snapshot=()=>a.palette.flatMap(m=>m.elements)
  const [port,starboard]=a.body.sides
  const flight=(turn,climb,phase,landscape=false,chase=true)=>{
    poseMechHull(a.body,{...base,pilot:true,landscape,firePhase:phase},chase,turn,500,climb)
  }
  for(const [landscape,chase] of [[false,false],[true,false],[false,true]]) {
    poseMechHull(a.body,{...base,pilot:true,landscape,crouch:1},chase,0,0)
    const sole=(p,x,z)=>projected(p.boot,new Vector3(x,-18.8,z))
      .applyAxisAngle(new Vector3(1,0,0),chase?-1.43:0)
    const floor=sole(port,0,0).y
    near(a.body.airborne,0)
    near(-floor,plantedReach(288,chase ? -1.43 : 0))
    near(sole(starboard,0,0).x,288*plantedHalfSpan)
    if(landscape) {
      const basis=new Euler()
      orientSideMech(basis,0,1)
      // Canvas turns clockwise. Logical X becomes screen down and Y becomes right.
      const head=projected(a.body.head).applyEuler(basis)
      for(const p of a.body.sides) {
        const foot=sole(p,0,0).applyEuler(basis)
        near(foot.x,plantedReach(288))
        assert(head.x<foot.x-125,'upright on the landscape deck')
      }
      assert(new Vector3(0,0,-1).applyEuler(basis).y>.8,'facing the bay door')
    }
    for (const p of a.body.sides) {
      assert(p.knee.rotation.x<-1.8)
      for(const x of [-7,7])for(const z of [-25,8])near(sole(p,x,z).y,floor)
    }
    assert(sole(starboard,0,0).x-sole(port,0,0).x>95,'wide planted stance')
    poseMechHull(a.body,{...base,pilot:true,landscape,crouch:1,deckContact:.25},chase,0,0)
    near(a.body.airborne,.75)
    near(port.knee.rotation.x,-1.95)
    flight(0,0,undefined,landscape,chase)
    near(a.body.airborne,1)
    for(const p of a.body.sides) {
      const knee=projected(p.knee),ankle=projected(p.boot)
      const spread=p.side*(ankle.x-knee.x)
      assert(spread>8 && spread<16,'a modest outward V at cruise')
      assert(p.boot.rotation.y<-.15 && p.boot.rotation.y>-.30)
    }
    if(ninja) {
      assert(port.thigh.rotation.x>starboard.thigh.rotation.x+.4)
      assert(port.knee.rotation.x<starboard.knee.rotation.x-.4)
    } else {
      near(port.thigh.rotation.x,starboard.thigh.rotation.x)
      near(port.knee.rotation.x,starboard.knee.rotation.x)
    }
    if(landscape || chase) {
      const basis=new Euler(-Math.PI/2,0,0)
      if(landscape)orientSideMech(basis,0,0)
      const head=projected(a.body.head).applyEuler(basis)
      const heel=projected(starboard.boot).applyEuler(basis)
      assert((landscape ? head.y-heel.y : heel.z-head.z)>85,'flight leans into travel')
    }
    flight(0,0,0,landscape,chase)
    const release=snapshot()
    const hands=a.body.sides.map(p=>projected(p.hand))
    flight(0,0,1,landscape,chase)
    assert.deepEqual(snapshot(),release,'continuous cooldown wrap')
    flight(0,0,.64,landscape,chase)
    if(ninja) {
      assert(projected(starboard.hand).distanceTo(hands[1])>40,'Glass Mantis throws from the right hand')
    } else {
      for(const phase of [.17,.4,.64,.8]) {
        flight(0,0,phase,landscape,chase)
        assert.deepEqual(snapshot(),release,'the full guard pose stays fixed through rapid fire')
      }
    }
    const neutral=snapshot()
    const wings=()=>a.body.sides.flatMap(p=>[p.hinge,p.upper,p.middle,p.lower]
      .flatMap(part=>part?.matrix.elements ?? []))
    const fixed=wings()
    for(const [x,y] of [[-1,0],[1,0],[0,1],[0,-1]]) {
      flight(x,y,.64,landscape,chase)
      assert.notDeepEqual(snapshot(),neutral,'both motion axes change the pilot')
      assert.deepEqual(wings(),fixed,'steering cannot articulate the binders')
    }
  }
  for(const s of [-1,1]) {
    flight(s,0,undefined)
    const [inside,outside]=s===1?[starboard,port]:[port,starboard]
    assert(inside.thigh.rotation.x>outside.thigh.rotation.x+1)
    assert(inside.knee.rotation.x<outside.knee.rotation.x-.65)
    assert(inside.arm.rotation.x>outside.arm.rotation.x+.25)
    const rear=p=>projected(p.boot).applyAxisAngle(new Vector3(0,1,0),s*.32)
      .applyAxisAngle(new Vector3(1,0,0),.20-Math.PI/2)
    assert(rear(inside).y>rear(outside).y+20,'lift must read from the actual banked rear view')
    assert(Math.abs(outside.knee.rotation.x)<.06,'trailing leg straight')
    flight(0,s,undefined,true,false)
    assert(inside.thigh.rotation.x>outside.thigh.rotation.x+1.5,'rotate input axes in landscape')
  }
  flight(0,1,.4)
  near(a.body.lift,1)
  const climbBoot=projected(port.boot)
  flight(0,-1,.4)
  near(a.body.lift,-1)
  assert(climbBoot.distanceTo(projected(port.boot))>45)
  const before=snapshot()
  const strike=(move,side,progress,reduced=false)=>{
    poseMechHull(a.body,{...base,strike:{move,side,progress}},true,0,500,0,reduced)
  }
  for (const side of [-1,1]) {
    const active=side<0?starboard:port
    strike('punch',side,.25)
    const guard=active.elbow.rotation.x
    strike('punch',side,.58)
    const punch=projected(active.hand)
    assert(guard>active.elbow.rotation.x+.6)
    strike('uppercut2',side,.58)
    assert(projected(active.hand).y>punch.y+26)
    strike('kick',side,.25)
    const chamber=active.knee.rotation.x
    strike('kick',side,.58)
    assert(active.knee.rotation.x>chamber+1.2)
    strike('kick',side,.98)
    assert(active.knee.rotation.x<-.9,'kick recovers')
    let angle=-Infinity
    for(let i=0;i<=60;i++){
      strike('spin',side,i/60)
      const yaw=a.body.frame.rotation.y*side
      assert(yaw>=angle,'spin must not rewind on exit')
      angle=yaw
    }
    near(angle,0)
  }
  strike('spin',1,.15,true)
  const held=snapshot()
  strike('spin',1,.85,true)
  assert.deepEqual(snapshot(),held,'reduced motion holds the contact pose')
  flight(0,-1,.4)
  assert.deepEqual(snapshot(),before,'no strike translation, rotation or wrist offsets left on the pilot')
}
const effects=new FlightEffects()
const shot=(kind,id=1)=>Object.freeze({id,kind,x:37,y:29,vx:5,vy:-48,radius:2,life:.5,maxLife:1,angle:.61})
const frame={
  reduced:false,age:20,stage:7,fleet:0,flyby:false,field:null,meteors:[],wrecks:[],
  hole:{x:31,y:48,radius:7,direction:1},rift:{age:3,duration:9,warning:0},
  solar:{warning:0,age:1.48,seed:4},strikes:[{id:3,x:68,width:5,warmup:0,life:.6,duration:.68}],
  shots:[shot('pulse'),shot('rocket')],guestShots:[shot('homing')],
  enemyShots:[shot('orbShot'),shot('beam'),shot('needle'),shot('poisonCloud'),shot('squidSpine'),shot('venomSpit'),shot('snakeFang'),
    shot('squidInk'),shot('squidBubble')],
}
const pilot={x:50,y:82,ship:{speed:1},mesiahScoutDrones:[],mesiahDrones:[]}
const flight=new ChaseFlight(),chase=new ChaseView(flight)
flight.begin(pilot,1,true)
for (const mode of ['vertical','chase','landscape','vertical']) {
  const view=mode==='chase' ? chase : undefined
  const [w,h]=view ? [844,390] : [390,844]
  if (view) {
    view.update(1000,1,pilot,false,false,false,0,undefined,undefined,w/h)
    view.list(frame.shots,'bolt')
    view.list(frame.guestShots,'bolt')
    view.list(frame.enemyShots,'incoming')
  }
  effects.update(view,w,h,{...frame,landscape:mode==='landscape'})
  assert.equal(effects.submitted.size,12)
  const renderedKinds=new Set(Array.from(effects.submitted,s=>s.kind))
  assert(frame.enemyShots.every(s=>renderedKinds.has(s.kind)),'all current hostile shots have a renderer')
  assert(effects.root.visible)
  effects.root.updateMatrixWorld()
  const {singularity,beams,columns,banks}=effects.phenomena
  assert.equal(beams.filter(x=>x.visible).length,1)
  assert.equal(banks.filter(x=>x.visible).length,2)
  assert.equal(columns.filter(x=>x.visible).length,1)
  const shells=effects.tracers.root.children[1]
  assert.equal(shells.count,2)
  const attr=shells.geometry.attributes
  assert.deepEqual(Array.from(attr.seeker.array.slice(0,2)),[0,1])
  assert.equal(attr.position.count,attr.alt_position.count)
  assert.notDeepEqual(attr.position.array,attr.alt_position.array)
  assert.notDeepEqual(attr.color.array,attr.alt_color.array)
  assert.equal(effects.tracers.root.children[2].count,7)
  if (!view) {
    const c=singularity.core.getWorldPosition(new Vector3())
    near(c.x,.31*w);near(c.y,.52*h)
    near(singularity.root.scale.x,.07*w)
    near(singularity.root.scale.y,.07*h/BLACK_HOLE_AXIS_RATIO)
    near(columns[0].position.x,.18*w)
    const beam=beams[0],angle=frame.enemyShots[1].angle
    const end=new Vector3(0,1,0).applyMatrix4(beam.matrixWorld)
    near((end.x/w-.37)*Math.sin(angle)-(1-end.y/h-.29)*Math.cos(angle),0)
    const mesh=effects.tracers.root.children[0]
    const pos=mesh.geometry.attributes.position,shape=mesh.geometry.attributes.shape
    const d=1-pos.getZ(2)/load('./raidView').raidCameraFocal(h)
    const dx=5*w,dy=-48*h,mag=Math.hypot(dx,dy)
    const radius=mag*.01*.073/shape.getZ(2)
    near((pos.getX(2)+pos.getX(3))/(2*d)-radius*dx/mag,(.37-.5)*w)
    near(-(pos.getY(2)+pos.getY(3))/(2*d)-radius*dy/mag,(.29-.5)*h)
  }
}
// Follow the actual mesh from a wing to the impact and back into the
// inactive pool. The wake reuses its buffer even through the apex.
{
  const fx=effects.special
  const strike={startX:51.48,startY:81.16,startLift:.48,targetX:67,targetY:24,targetLift:4,age:0,duration:.82}
  const wake=fx.wake.geometry.attributes.position
  const impact={x:strike.targetX,y:strike.targetY,lift:strike.targetLift}
  let priorZ=Infinity
  for(let i=0;i<=60;i++) {
    strike.age=strike.duration*i/60
    fx.update(chase,844,390,{strike})
    assert(fx.root.visible && fx.rocket.visible && !fx.core.visible)
    assert.equal(wake,fx.wake.geometry.attributes.position)
    assert(wake.array.every(Number.isFinite))
    assert(fx.rocket.position.z<priorZ)
    priorZ=fx.rocket.position.z
    const nose=new Vector3(0,1,0).applyQuaternion(fx.rocket.quaternion)
    if(i===0)assert(nose.y>0 && nose.z<0)
    if(i===60)assert(nose.y<0 && nose.z<0)
  }
  const contact=fx.rocket.position.clone()
  fx.update(chase,844,390,{flash:1.15,impact})
  assert(!fx.rocket.visible && !fx.wake.visible && fx.core.visible && fx.wave.visible)
  near(contact.distanceTo(fx.core.position),0)
  const radius=fx.wave.scale.x
  fx.update(chase,844,390,{flash:.7,impact})
  assert(fx.wave.scale.x>radius && fx.light.energy>0)
  fx.update(chase,844,390,{field:{age:1.15,depth:3,scaleX:8.44,scaleY:3.9,
    hole:{x:55,y:42,direction:1},captures:[{kind:'nuke',at:1,contact:{x:51,y:42}}]}})
  assert(fx.rocket.visible && !fx.core.visible && !fx.wave.visible && !fx.wake.visible)
  fx.update(chase,844,390,{})
  assert(!fx.root.visible && fx.light.energy===0)
  const {raidCameraFocal}=load('./raidView')
  const {CombatLightField}=load('./combatLighting')
  const lighting=new CombatLightField()
  const empty={time:1,paused:false,shots:[],muzzles:[],ripples:[]}
  const crowded={...empty,
    muzzles:[20,80].map(x=>({owner:{x,y:82,hp:1},at:0,x:1,y:1,kind:'laser'})),
    destructionEffects:[{x:14,y:30,kind:'explosion',width:55,progress:.1}],
    ripples:[{x:39,y:18,life:1,maxLife:1,size:10,color:'#ff9d30'}],
  }
  for(const [w,h,landscape] of [[390,844,false],[390,844,true],[768,1024,false],[900,700,true]]) {
    const s={...strike,targetLift:0,bank:-6}
    const {sampleChaseStrike}=load('./chaseStrikePath')
    const focal=raidCameraFocal(h)
    let apex=0
    for(let i=0;i<=60;i++){
      s.age=s.duration*i/60
      fx.update(undefined,w,h,{strike:s,landscape})
      assert(fx.root.visible && fx.rocket.visible && !fx.core.visible)
      const p=sampleChaseStrike(s,i/60,{})
      const {x,y,z}=fx.rocket.position
      const d=1-z/focal
      near(x/d+fx.root.position.x,p.x*w/100)
      near(h-fx.root.position.y-y/d,p.y*h/100)
      assert(z>0 && d>.5)
      apex=Math.max(z,apex)
      assert.equal(fx.wake.geometry.attributes.position,wake)
      assert(wake.array.every(Number.isFinite))
    }
    assert(apex>fx.rocket.position.z+.2*Math.min(w,h))
    const hit=fx.rocket.position.clone()
    fx.update(undefined,w,h,{impact:{...impact,lift:0},flash:.94,reduced:true,landscape})
    near(hit.distanceTo(fx.core.position),0)
    assert(!fx.rocket.visible && !fx.ejecta.visible && fx.wave.visible && fx.light.energy>0)
    lighting.update(w,h,new Matrix4(),crowded,fx.light)
    assert.equal(lighting.count,4)
    near(lighting.worldPositions[0],fx.light.point.x)
    near(lighting.worldPositions[1],fx.light.point.y)
    near(lighting.worldPositions[2],fx.light.point.z)
    near(lighting.colors.value[3],fx.light.energy)
    fx.update(undefined,w,h,{field:{age:1.15,scaleX:w/100,scaleY:h/100,
      hole:{x:55,y:42,direction:1},captures:[{kind:'nuke',at:1,contact:{x:51,y:42}}]}})
    assert(fx.rocket.visible && !fx.core.visible && !fx.wave.visible && !fx.wake.visible)
    fx.update(undefined,w,h,{})
    assert(!fx.root.visible && fx.light.energy===0)
    lighting.update(w,h,new Matrix4(),empty,fx.light)
    assert(lighting.colors.value.every(value=>value===0))
  }
}
for (const mode of ['vertical','landscape','chase']) {
  const shots=[shot('coreBlast',20),shot('spiegelKunai',21)]
  const view=mode==='chase'?chase:undefined
  if(view){
    view.update(2000,1,pilot,false,false,false,0,undefined,undefined,844/390)
    view.list(shots,'bolt')
  }
  effects.update(view,view?844:390,view?390:844,{...frame,landscape:mode==='landscape',shots,guestShots:[],enemyShots:[]})
  const rounds=effects.tracers.root.children[2]
  assert.equal(rounds.count,2,'one core volley draws a matching pair of tracer heads')
  const l=new Matrix4(),r=new Matrix4()
  rounds.getMatrixAt(0,l);rounds.getMatrixAt(1,r)
  assert(new Vector3().setFromMatrixPosition(l).distanceTo(new Vector3().setFromMatrixPosition(r))>2)
  assert.equal(effects.tracers.root.children[3].count,1)
}
const paintTest=['needle','laser','spread','scatter'].map((k,i)=>shot(k,i))
effects.update(undefined,390,844,{...frame,shots:paintTest,guestShots:[],enemyShots:[]})
const colorData=effects.tracers.root.children[0].geometry.attributes.tint
assert.deepEqual(paintTest.map((_,i)=>colorData.getW(i*4)),[0,0,1,2])
assert.ok(colorData.getY(12)>colorData.getX(12) && colorData.getY(12)>colorData.getZ(12))
assert.equal(colorData.updateRanges[0].count,paintTest.length*4*4,'upload the final projectile color and atlas index')
const bubble=shot('squidBubble')
effects.update(undefined,390,844,{...frame,shots:[],guestShots:[],enemyShots:[bubble],strikes:[],rift:null,solar:null})
assert(effects.root.visible && effects.submitted.has(bubble))
assert(!effects.tracers.root.children[0].visible,'no stale ribbons with standalone volumes')
const overflow=Array.from({length:MAX_FLIGHT_BOLTS+1},(_,i)=>shot('pulse',i))
effects.update(undefined,390,844,{...frame,shots:overflow,enemyShots:[],guestShots:[]})
assert.equal(effects.submitted.size,MAX_FLIGHT_BOLTS)
assert(!effects.submitted.has(overflow.at(-1)),'overflow falls back instead of disappearing')
effects.update(undefined,390,844,{...frame,shots:[],enemyShots:[],guestShots:[],strikes:[],rift:null,solar:null})
assert.equal(effects.submitted.size,0)
assert.equal(effects.root.visible,false)
let released=0
for(const mesh of effects.special.root.children) {
  mesh.geometry.addEventListener('dispose',()=>released++)
  mesh.material.addEventListener('dispose',()=>released++)
}
effects.dispose()
assert.equal(released,effects.special.root.children.length*2)
console.log('Flight effects passed across view changes, nozzle transforms, beam paths, guest shots and pool limits')
