import assert from 'node:assert/strict'
import { build } from 'esbuild'

const bundle = await build({
  stdin:{ resolveDir:process.cwd()+'/src/components/games/raid',contents:`
    export { Group, PerspectiveCamera, Raycaster, Vector3 } from 'three'
    export * from './carrierLaunch'
    export * from './carrierRecovery'
    export { getCarrierMission } from './carrierMission'
    export { launchReach, stance } from './mechStance'
    export * from './archangelFlight'
    export { buildRebornsHull } from './rebornsArmor'
    export { buildEpyon } from './epyonArmor'
    export { buildMechHull } from './mechBody'
    export { rigMechHull, poseMechHull } from './mechHullRig'
  `},bundle:true,write:false,format:'esm',platform:'browser',
})
const {
  Group,PerspectiveCamera,Raycaster,Vector3,sortieCarrier,CARRIER_LAUNCH_SECONDS:duration,
  CARRIER_DEPARTURE_START:departure,CARRIER_RECOVERY_SECONDS:recovery,getCarrierMission,
  archangelCue,archangelLane,ArchangelFlight,launchReach,stance,
  buildMechHull,buildEpyon,buildRebornsHull,rigMechHull,poseMechHull,
} = await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

assert.equal(sortieCarrier('coreLander'),'archangel')
for (const ship of ['rocket','coreLander','mesiah','fast','dreadnought']) {
  assert.equal(sortieCarrier(ship,'coreLander'),'archangel')
  assert.equal(sortieCarrier('coreLander',ship),'archangel')
}
assert.equal(sortieCarrier('rocket','dreadnought'),'mesiah')
assert.equal(sortieCarrier('rocket','mesiah'),'underway')
assert.equal(sortieCarrier('mesiah'),'underway')
for (const language of ['en','zh','ja','ko']) {
  assert.match(getCarrierMission(language,'campaign',true).approach,/ARCHANGEL/)
  assert.match(getCarrierMission(language,'campaign').approach,/MESIAH/)
}

assert.equal(archangelLane(false,false),1)
assert.equal(archangelLane(true,false),-1)
assert.equal(archangelLane(true,true),1)
const flight = new ArchangelFlight()
const point = new Vector3()
const sight = new Raycaster()
const camera = new PerspectiveCamera(35,1,1,20000)
const group = new Group()
const dock = archangelCue(0,0,false,false)
const parked = archangelCue(0,1e-8,false,false)
for (const key of ['track','contact','follow','close','clear','release','brace','drive']) assert.ok(Math.abs(parked[key]-dock[key])<1e-12)
for (const reduced of [false,true]) {
  for (const inbound of [false,true]) {
    const end = inbound ? recovery : duration
    let previous
    for(let frame=0;frame<=end*60;frame++){
      const t=frame/60
      const cue=archangelCue(inbound?0:t,inbound?end-t:0,false,reduced)
      for(const key of ['contact','follow','close','clear','release','brace','drive']) {
        assert.ok(cue[key]>=0 && cue[key]<=1,key)
        if(previous && !reduced)assert.ok(Math.abs(cue[key]-previous[key])<.05,key+' jumped')
      }
      assert.ok(cue.contact<=cue.follow)
      if(!inbound && t<departure)assert.equal(cue.track,dock.track)
      if(reduced)assert.equal(cue.close,0)
      if(previous)assert.ok(inbound ? cue.track<=previous.track : cue.track>=previous.track)
      previous=cue
    }
  }
}

// Measure the real projected armour, including fin tips and stabilizers.
// Landscape rotates the logical playfield, chase uses an offset frustum.
for (const [mode,width,height] of [
  ['portrait',360,800],['portrait',390,844],['portrait',768,1024],['portrait',720,720],
  ['side',844,390],['side',1280,720],['side',1024,768],['side',960,384],
  ['chase',844,390],['chase',1920,1080],['chase',1024,768],
]) {
  const side=mode==='side',chase=mode==='chase'
  const w=side?height:width,h=side?width:height
  const update = cue => {
    camera.near=1
    camera.fov=chase?49:35
    camera.aspect=w/h
    camera.position.set(w*.5,h*(chase ? .54 : .5),h*.5/Math.tan(camera.fov*Math.PI/360))
    if(chase)camera.setViewOffset(w,h,0,camera.position.y-h*.5,w,h)
    else camera.clearViewOffset()
    flight.update(cue,camera,w,h,side,chase)
    flight.root.updateMatrixWorld(true)
  }
  update(dock)
  // Include the gun assemblies, both moving shoes and the lit geometry.
  // A turret tip can leave the frame even when the chassis still fits.
  let x0=1,y0=1,x1=-1,y1=-1
  flight.root.traverseVisible(mesh=>{
    if(!mesh.isMesh)return
    const attr=mesh.geometry.attributes.position
    for(let i=0;i<attr.count;i++){
      point.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld).project(camera)
      x0=Math.min(x0,point.x);x1=Math.max(x1,point.x)
      y0=Math.min(y0,point.y);y1=Math.max(y1,point.y)
    }
  })
  const label=mode+' '+width+'x'+height
  assert.ok(Math.max(-x0,x1,-y0,y1)<.995,label+' clips a tip '+[x0,x1,y0,y1])
  assert.ok(Math.max(x1-x0,y1-y0)>1.6,label+' too small')
  for(const paired of [false,true])for(const age of [0,5,6.1,6.7,-3.85,-4.3,-5.8]){
    const cue=archangelCue(age,age<0?recovery+age:0,paired,false)
    update(cue)
    for(const rail of flight.model.rails){
      const guides=rail.guides.lights
      assert.equal(guides.visible,(paired || rail.s===1) && cue.release>0)
      if(guides.visible){
        const {drawRange,attributes}=guides.geometry
        assert.ok(drawRange.count>0 && drawRange.count<=attributes.position.count)
        if(cue.release===1)assert.equal(drawRange.count,attributes.position.count)
      }
    }
    for(const s of paired ? [1,-1,1] : [1]){
      group.position.set(w/2,h/2,0)
      group.quaternion.identity()
      group.scale.setScalar(120/288)
      flight.seat(group,true,s)
      group.updateMatrixWorld()
      const shoe=flight.model.rails.find(r=>r.s===s).sled
      const sole=shoe.worldToLocal(point.set(0,-launchReach,0).applyMatrix4(group.matrixWorld))
      assert.ok(Math.abs(sole.x)<.001 && Math.abs(sole.y)<.06 && Math.abs(sole.z-1.3)<.01,label+' boot drift')
      const nose=point.set(0,0,-1).transformDirection(group.matrixWorld).transformDirection(shoe.matrixWorld.clone().invert())
      assert.ok(nose.y>.999,'suit must face the bow')
      point.copy(group.position).project(camera)
      assert.ok(Math.abs(point.x)<.96 && Math.abs(point.y)<.96,label+' lost a rider')
    }
  }
  // Sightlines to the pilot's boots, torso and head must all clear both
  // retracting guns, even while the close-up rotates behind the pilot.
  for(const paired of [false,true])for(const age of [2.7,3.2,3.6,4,4.5,5.2,5.9,-4.4,-5.2]){
    const cue=archangelCue(age,age<0?recovery+age:0,paired,false)
    update(cue)
    for(const rail of flight.model.rails){
      if(!paired && rail.s<0)continue
      for(const height of [2,15,27]){
        const target=rail.sled.localToWorld(point.set(0,0,height))
        sight.far=target.distanceTo(camera.position)
        sight.set(camera.position,target.sub(camera.position).normalize())
        for(const {guns} of flight.model.rails){
          assert.equal(sight.intersectObject(guns.turret,true).length,0,
            label+' obstructed at '+age+' in bay '+rail.s+' at height '+height)
        }
      }
    }
  }
  update(archangelCue(5,0,true,true))
  for(const {guns,guides} of flight.model.rails){
    assert.ok(guns.turret.position.z===0)
    assert.equal(guides.lights.visible,false)
  }
  update(undefined)
  assert.equal(flight.root.visible,false)
  assert.equal(flight.attached,0)
}
// Check the actual rigid joints. A correctly aligned pilot origin alone
// does not catch knees collapsing inward or a boot slipping on ignition.
for (const key of ['godGundam','spiegel','wingGundam','epyon','strikeFreedom','infiniteJustice','reborns']) {
  const body=key==='reborns' ? buildRebornsHull(null) : key==='epyon' ? buildEpyon(null) : buildMechHull(key==='spiegel',null,
    key==='strikeFreedom'||key==='infiniteJustice' ? key : key==='wingGundam')
  const rig=rigMechHull(body)
  for(const [landscape,chase] of [[false,false],[true,false],[false,true]]) {
    for(const age of [0,3.8,4.9,5.4,6.15,6.74,7.35,-3.8,-4.6,-6.1]){
      const cue=archangelCue(age,age<0?recovery+age:0,true,false)
      const draw={key,pilot:true,landscape,crouch:cue.contact,deckContact:cue.contact}
      poseMechHull(rig,draw,chase,0,0,0,false,0,undefined,undefined,cue)
      body.updateMatrixWorld(true)
      if(!cue.contact){
        assert.ok(rig.airborne>.99 && rig.frame.rotation.x<-.27,key+' pushes off')
        continue
      }
      for(const {side,knee,boot,thigh} of rig.sides){
        const sole=boot.localToWorld(new Vector3(0,-stance.sole,0))
        assert.ok(Math.abs(sole.x-side*39)<.001 && Math.abs(sole.z-side*12)<.001,key+' slipped')
        for(const x of [-7,7])for(const z of [-20,8]){
          const edge=boot.localToWorld(new Vector3(x,-stance.sole,z))
          assert.ok(Math.abs(edge.y+launchReach)<.001,key+' tilted sole')
        }
        const bend=-knee.rotation.x*180/Math.PI
        assert.ok(bend>=38 && bend<=52,key+' should stay braced on deck')
        if(age===0)assert.ok(bend<=41,key+' should stand taller at rest')
        if(age===5.4)assert.ok(bend>=49,key+' should load the knees before push-off')
        assert.ok(side*knee.getWorldPosition(new Vector3()).x>side*thigh.getWorldPosition(new Vector3()).x+10,key+' knee turned in')
      }
    }
    poseMechHull(rig,{key,pilot:true,landscape},chase,0,0)
    assert.equal(rig.airborne,1)
    assert.equal(rig.sides[0].thigh.rotation.order,'ZXY',key+' did not reset leg orientation')
  }
}
let meshes=0,freed=0
flight.root.traverse(o=>{
  if(!o.isMesh)return
  meshes++
  for (const resource of [o.geometry,o.material])resource.addEventListener('dispose',()=>freed++)
})
flight.dispose()
assert.equal(freed,meshes*2)
console.log('Archangel selection, timing, framing, rail alignment and disposal passed')
