import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const src = name => readFileSync(new URL('../src/components/games/raid/'+name+'.ts',import.meta.url),'utf8')
const moduleUrl = code => 'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(code, {
  compilerOptions: { module:ts.ModuleKind.ESNext, target:ts.ScriptTarget.ES2022 },
}).outputText).toString('base64')
const run = code => import(moduleUrl(code))
const raiserUrl = JSON.stringify(moduleUrl(src('raiserTransAm')
  .replace("'./justiceMotion'", JSON.stringify(moduleUrl(src('justiceMotion'))))))
const duelSource = src('duel')
  .replace("'./raiserTransAm'", raiserUrl)
  .replace("'./justiceMotion'", JSON.stringify(moduleUrl(src('justiceMotion'))))
  .replace("'./stageEncounters'", JSON.stringify(moduleUrl(src('stageEncounters'))))
const flightSource = src('chaseFlight')
  .replace("'./raiserTransAm'", raiserUrl)
  .replace("'./duel'", JSON.stringify(moduleUrl(duelSource)))
  .replace("'./dragoons'", JSON.stringify(moduleUrl(src('dragoons'))))
const { ChaseView, ChaseFlight, inChaseFiringArc, CHASE_FOV, chasePilotScale, SpaceCamera } = await run(
  [src('raidView'),src('spaceWorld').replace(/^import .*$/m,''),flightSource,src('chaseView')].join('\n'))
const close = (actual,expected) => assert.ok(Math.abs(actual-expected)<1e-6,actual+' vs '+expected)
const fighter = (x,y,id=13) => ({x,y,id,hp:40,radius:3,vx:0,vy:14})
const pilot = {x:50,y:82,ship:{speed:1},mesiahDrones:[],mesiahScoutDrones:[]}

for (const [w,h] of [[844,390],[1024,768],[1920,1080],[2460,1080]]) {
  const flight=new ChaseFlight(), view=new ChaseView(flight)
  flight.begin(pilot,1,true)
  const lens=new PerspectiveCamera(CHASE_FOV,w/h,1,20000)
  const f=h*.5/Math.tan(CHASE_FOV*Math.PI/360)
  for (const x of [4,50,96]) for (const y of [13,53,93]) {
    pilot.x=x
    flight.controlY=y
    close(flight.enemyLift({ ...fighter(x, 46), trainingTarget: true }), flight.lift)
    view.reset()
    view.update(123,1,pilot,false,false,false,0,undefined,undefined,w/h)
    const cx=view.eyeX(w),cy=view.eyeY(h)
    lens.position.set(cx,h-cy,f)
    lens.setViewOffset(w,h,w/2-cx,h/2-cy,w,h)
    lens.updateMatrixWorld()
    const wing=[-18,0,28,65,82,89,105].map(station=>Object.freeze(fighter(58,station,station+49)))
    const projected=view.list(wing,'enemy')
    assert.equal(projected.length,6,'craft behind the camera cannot wrap back on screen')
    let previous=0
    for (const point of projected) {
      const pos=new Vector3(cx+point.worldX*h,h-cy-point.worldY*h,(1-point.distance)*f).project(lens)
      close((pos.x+1)*50,point.x)
      close((1-pos.y)*50,point.y)
      assert(point.sizeFactor>previous,'fixed hull grows as it approaches')
      previous=point.sizeFactor
    }
    const hero=view.pilot(pilot)
    assert(hero.x>15 && hero.x<85 && hero.y<95 && hero.y>30)
    assert(chasePilotScale(w,h)>1)
    assert.equal(view.list(wing,'enemy')[0],projected[0])
    assert.equal(wing[0].y,-18)
  }
}

// A PC formation reads closer without zooming the pilot or separating
// combat effects from the hulls they belong to. Reuse the lens on resize.
{
  const flight=new ChaseFlight(), screen={matches:false}
  const lens=(()=>{
    globalThis.window={matchMedia:query=>{
      assert.match(query,/min-width: 1024px/)
      assert.match(query,/pointer: fine/)
      return screen
    }}
    try { return new ChaseView(flight) }
    finally { delete globalThis.window }
  })()
  const hero={...pilot,x:50,y:82,chaseY:53}
  flight.begin(hero,1,true)
  const frame=(desktop,shared=false,launch=undefined)=>{
    screen.matches=desktop
    lens.update(0,1,hero,false,false,shared,0,launch,undefined,16/9)
  }
  frame(false)
  const stations=[14,30,45], distances=stations.map(y=>lens.range(y))
  const pilotY=lens.pilot(hero).y, rear=lens.range(90)
  frame(true)
  close(lens.pilot(hero).y,pilotY)
  close(lens.range(90),rear)
  for (const [i,y] of stations.entries()) {
    const enemy=fighter(62,y)
    const [contact]=lens.list([enemy],'enemy')
    const gain=distances[i]/contact.distance
    assert(gain>1.13 && gain<1.18,'modest desktop magnification across the combat lane')
    const impact=lens.impact({...enemy,lift:flight.enemyLift(enemy)})
    close(contact.x,impact.x);close(contact.y,impact.y)
    const [bolt]=lens.list([{x:62,y,kind:'enemy',vx:0,vy:20}],'incoming')
    close(bolt.distance,contact.distance)
  }
  for(let y=-99;y<93;y++) assert(lens.range(y)>lens.range(y+1),'continuous approach')
  frame(false)
  close(lens.range(30),distances[1])
  frame(true,false,.5)
  close(lens.range(30),distances[1])
  frame(false,true)
  const sharedDepth=lens.range(30)
  frame(true,true)
  close(lens.range(30),sharedDepth)
}

pilot.x=50
const flight=new ChaseFlight(),view=new ChaseView(flight)
flight.begin(pilot,2,true)
const at=(t,x,y,paused=false,reduced=false,shared=false,launch,approach)=>{
  pilot.x=x
  flight.controlY=y
  view.update(t,2,pilot,paused,reduced,shared,1,launch,approach)
}
at(0,50,53)
{
// A scout can fire down the lane, never after a pass or from the wing tips.
assert(inChaseFiringArc(fighter(40,30),pilot))
for(const gunner of [fighter(50,85),fighter(50,82),fighter(50,60),fighter(5,50)]) {
  assert(!inChaseFiringArc(gunner,pilot))
}
const waves = new ChaseFlight()
const shooter = fighter(40,23)
const volley = () => [{x:40,y:23,vx:8,vy:40,kind:'enemy'},{x:40,y:23,vx:12,vy:40,kind:'enemy'}]
waves.begin(pilot,1,true)
const cross={...shooter,cruiseManeuver:'crossfire'}
waves.lockCrossfire(cross)
waves.controlY=25
waves.lockCrossfire(cross)
const crossing=volley()
waves.registerVolley(cross,crossing,0,pilot,[cross],true)
close(waves.shotLift(crossing[0],pilot.y),0)
const active=volley()
waves.registerVolley(shooter,active,0,pilot,[shooter],false)
close(active[0].vy,33.6)
close(active[1].vx/active[1].vy,.3)
close(waves.cockpitRadius(3.2),3.2*.63)
assert.equal(waves.fighterSlots(20,2),0)
waves.advanceFire(.22)
assert.equal(waves.fighterSlots(20,2),0,'a pair needs more spacing than a single')
waves.advanceFire(.04)
assert.equal(waves.fighterSlots(20,8),1)
assert.equal(waves.fighterSlots(20,14),0)
for(const script of [{isBoss:true},{isMiniBoss:true},{cruiseManeuver:'crossfire'}]){
  const attack=volley()
  waves.registerVolley({...shooter,...script},attack,0,pilot,[shooter],true)
  close(attack[1].vy,40)
  assert.equal(waves.fighterSlots(8,4),5)
}
waves.registerVolley(shooter,volley(),0,pilot,[shooter],false)
waves.begin(pilot,2,true)
assert.equal(waves.fighterSlots(8,0),8)
waves.begin(pilot,3,false)
close(waves.cockpitRadius(3.2),3.2)
assert.equal(waves.fighterSlots(20,12),20)
assert.equal(waves.chase,false)
waves.begin(pilot,4,false,true)
assert(waves.chase && !waves.enabled,'co-op keeps the shared collision plane')

// Both the distance and the rate of approach are continuous through entry.
for(const gate of [-6,0,14]) {
  const a=view.range(gate-.001), b=view.range(gate), c=view.range(gate+.001)
  assert(a>b && b>c)
  close(a-b,b-c)
}
const far = Object.freeze({x:58,y:-15,lift:6,vx:10,vy:21,size:4})
const [spark]=view.list([far],'effect')
close(spark.y,view.yAt(far.y,far.lift))
close(spark.vy,(spark.y-view.yAt(far.y-.42,6))*50)
close(spark.size,4*view.effectScale(spark))
assert(spark.size<.3 && spark.vy < 1)
const [distant,near]=view.list([{...fighter(50,-15),isBoss:true},{...fighter(50,38),isBoss:true}],'enemy')
assert(view.hullSize(distant,280,390)<view.hullSize(near,280,390))
assert(view.hullSize(near,800,390)<=390*.35)
const devil={isBoss:true,bossKind:'devil'}
const approach=view.hullSize(devil,800,390,2.96/11)
const battle=view.hullSize(devil,800,390,2.96/5.45)
assert(approach>390*.5 && battle>approach && battle>390*1.4)
assert(view.hullSize(devil,800,390,2.96)<=390*1.68)
close(view.hullSize(devil,1024,1080,2.96/5.45)/1080,battle/390)
}
const rocks=[{id:5,x:70,y:-4}]
const distantRock={...view.list(rocks,'rock',0)[0]}
const entry={...view.list(rocks,'rock',1)[0]}
assert.deepEqual(entry,view.list(rocks,'rock')[0])
assert(distantRock.sizeFactor < entry.sizeFactor && distantRock.distance > entry.distance)
close((distantRock.y-view.eyeY(100))*4,entry.y-view.eyeY(100))
close(flight.effectLift(70,-4,[],rocks),flight.rockLift(rocks[0]))
const rest=view.pilot(pilot).y
at(16,51,51)
assert(view.turn>0 && view.climb>0 && view.pilot(pilot).y<rest)
const frozen=[view.pan,view.tilt,view.distance]
at(64,51,51,true)
assert.deepEqual([view.pan,view.tilt,view.distance],frozen)
at(90,75,33,false,true)
close(view.turn,0);close(view.climb,0);close(view.distance,frozen[2])
at(110,50,53,false,false,false,0)
close(view.deck,0)
at(140,50,53,false,false,false,.5)
assert(view.deck>0 && view.deck<10.6)
at(160,50,53,false,false,false,1)
assert.equal(view.deck,undefined)
close(view.launchY(),73.7)
close(view.pitch(),-Math.PI/2)
close(view.launchY(),view.yAt(pilot.y,0))
close(view.deckLight,0)
assert(view.range(-6)>view.range(0)*2,'cruise contacts enter from beyond the front line')
at(180,50,53,false,false,false,undefined,0)
assert(view.deck<0)
close(view.exterior,1)
at(200,50,53,false,false,false,undefined,1)
close(view.deck,0)
close(view.exterior,0);close(view.deckLight,1)
at(220,5,13,false,false,true)
close(view.pan,0)
at(250,95,90,false,false,true)
close(view.pan,0)
close(view.fighterField(),0)
assert(view.fighterField(1)>0 && view.fighterField(0,.25)>0)
close(view.fighterField(1,.18),1)

// Different barrels converge on a single point in 3D, even if the camera
// moves in the meantime. Moving after a volley breaks its altitude solution.
at(300,50,53)
const target=fighter(51,20)
flight.sight(pilot,[target],0,0)
assert.equal(flight.target,target)
const emit=()=> {
  const s={x:50,y:82,vx:0,vy:-96,kind:'pulse'}
  flight.launch(s,pilot)
  flight.track(s,false,pilot,[target])
  return s
}
const rails=[-1,1].map(railSide=>{
  const shot={x:pilot.x,y:pilot.y,vx:0,vy:-155,kind:'laser',railSide}
  flight.launch(shot,pilot)
  return shot
})
assert(rails[0].x < pilot.x && rails[1].x > pilot.x)
for(const shot of rails)close(shot.x+(target.y-shot.y)*shot.vx/shot.vy,target.x)
const pair=[emit(),emit()]
assert(pair[0].x<50 && pair[1].x>50)
const hostile={x:50,y:20,vy:40,vx:0,kind:'enemy'}
flight.track(hostile,true,pilot,[target])
hostile.y=pilot.y
close(flight.shotLift(hostile),flight.lift)
at(320,53,22)
assert(flight.separation(hostile,pilot,flight.shotLift(hostile),flight.lift)>81)
for(const shot of pair){
  shot.x+=shot.vx*(target.y-shot.y)/shot.vy
  shot.y=target.y
  close(shot.x,target.x)
  close(flight.shotLift(shot),flight.enemyLift(target))
}
const [mark]=view.list([target],'enemy')
for(const point of view.list(pair,'bolt')){
  close(point.x,mark.x)
  close(point.y,mark.y)
  assert(point.tracer && point.tailDistance<point.distance)
}
// Enter recovery mid-bank, with the pilot well away from the centre lane.
const landingFlight=new ChaseFlight(), landingView=new ChaseView(landingFlight)
const returningPilot={...pilot,x:83,y:82}
landingFlight.begin(returningPilot,1,true)
landingFlight.controlY=28
landingView.update(0,1,returningPilot,false,false,false,0)
const previousPilot={...landingView.pilot(returningPilot)}
landingView.update(16,1,returningPilot,false,false,false,0,undefined,0)
close(landingView.deckOriginX(returningPilot,false),previousPilot.x)
close(landingView.deckOriginY(returningPilot,false),previousPilot.y)
// The simulated 2D launch path rises to Y=40. Its excursion must never
// move the chase camera's live-flight endpoint.
const {sampleCarrierLaunch,CARRIER_LAUNCH_SECONDS,CARRIER_DEPARTURE_START}=await run(src('carrierLaunch'))
let lastY=65,lastPitch=-1.43
for(let i=0;i<=612;i++){
  const t=i/60
  const pose=sampleCarrierLaunch(t,false,false,true)
  const progress=(t-CARRIER_DEPARTURE_START)/(CARRIER_LAUNCH_SECONDS-CARRIER_DEPARTURE_START)
  landingView.update(32+t*1000,2,pose,false,false,false,0,progress)
  const u=Math.min(1,(CARRIER_LAUNCH_SECONDS-t)/1.15)
  const origin=landingView.deckOriginY(pose,false)
  const y=origin+(landingView.launchY()-origin)*u*u*(3-2*u)
  assert(Math.abs(y-lastY)<.6 && Math.abs(landingView.pitch()-lastPitch)<.005)
  lastY=y;lastPitch=landingView.pitch()
}
close(lastY,73.7)
close(lastPitch,-Math.PI/2)
// Every charge shares one cross-section with the damaging beam. Verify
// muzzle registration, independent altitude dodging and the live sweep.
for (const [w,h] of [[844,390],[1024,768],[1920,1080]]) {
  view.reset()
  flight.controlY=53
  view.update(1,2,pilot,false,false,false,0,undefined,undefined,w/h)
  const boss={...fighter(43,20),isBoss:true,bossKind:'final'}
  flight.windup(boss,1)
  const [hull]=view.list([boss],'enemy')
  const beam={x:pilot.x,y:50,radius:3,kind:'beam',life:1,maxLife:1,vx:0,vy:0}
  flight.registerVolley(boss,[beam],0,pilot,[boss],true)
  const [line]=view.list([beam],'incoming')
  close(line.x,view.pilot(pilot).x)
  close(line.y,view.pilot(pilot).y)
  close(view.eyeX(w)+line.tailX*h/line.tailDistance,hull.x*w*.01)
  close(view.eyeY(h)+line.tailY*h/line.tailDistance,hull.y*h*.01)
  assert(line.tailDistance>line.distance && view.beams[0]===line)
  assert(flight.beamHits(beam,pilot,3.2))
  flight.controlY=32
  assert(view.pilot(pilot).y<line.y-10)
  assert(!flight.beamHits(beam,pilot,3.2),'climbing must clear a straight laser')
  close(beam.y,50)
  boss.x=55
  const moved=view.list([beam],'incoming')[0]
  close(view.eyeX(w)+moved.tailX*h/moved.tailDistance,view.xAt(boss.x,boss.y)*w*.01)
  close(moved.y,view.yAt(pilot.y,0))
  flight.controlY=53
  for(const angle of [0,Math.PI/4,-Math.PI/4,Math.PI*.75]){
    const sweep={...beam,x:50,y:53,angle}
    flight.registerVolley(boss,[sweep],0,pilot,[boss],true)
    const center=pilot.x
    for(const progress of [0,.25,.5,.75,1]){
      const mark=flight.beamTarget({},boss,50,53,angle,progress)
      sweep.life=1-progress
      const [hit]=view.list([sweep],'incoming')
      close(hit.x,view.xAt(mark.x,pilot.y))
      close(hit.y,view.yAt(pilot.y,mark.lift))
      assert.equal(flight.beamHits(sweep,pilot,3.2),progress===.5)
    }
    close(pilot.x,center)
  }
  const ion=view.ion({x:pilot.x,width:2})
  close(ion.x,view.pilot(pilot).x)
  const nuke=view.nuke({startX:pilot.x,startY:pilot.y,targetX:50,targetY:20})
  close(nuke.startY,view.pilot(pilot).y)
  assert(nuke.targetY<nuke.startY)
}
// The special launches at a fixed world-space socket and dives onto a live
// hull. Its last position must survive target destruction and pilot movement.
{
  const {beginChaseStrike,trackChaseStrike,sampleChaseStrike}=await run(src('chaseStrikePath'))
  const f=new ChaseFlight(),v=new ChaseView(f)
  const ship={...pilot,x:45,y:82}
  f.begin(ship,1,true)
  f.controlY=37
  const target={...fighter(63,24,2),isBoss:true},passed=fighter(50,85)
  const s={targetX:50,targetY:35,duration:.82,age:0}
  beginChaseStrike(s,f,ship,[passed,target],[],[])
  assert.equal(s.focusId,2)
  const launch=sampleChaseStrike(s,0,{})
  assert(Math.abs(launch.x-ship.x)<2 && Math.abs(launch.y-ship.y)<1 && Math.abs(launch.lift-f.lift)<1)
  target.x=72;target.y=28
  ship.x=25;f.controlY=77
  trackChaseStrike(s,f,[target],[],[])
  assert.deepEqual(sampleChaseStrike(s,0,{}),launch)
  const peak=sampleChaseStrike(s,.5,{})
  const hit=sampleChaseStrike(s,1,{})
  assert(peak.lift>Math.max(launch.lift,hit.lift)+7)
  assert(launch.y>peak.y && peak.y>hit.y)
  close(hit.x,target.x);close(hit.y,target.y);close(hit.lift,f.enemyLift(target))
  v.update(20,1,ship,false,false,false,0)
  const projected=v.list([target],'enemy')[0]
  close(v.impact(hit).x,projected.x);close(v.impact(hit).y,projected.y)
  trackChaseStrike(s,f,[passed],[],[])
  assert.deepEqual(sampleChaseStrike(s,1,{}),hit)
  const rock={x:61,y:18,id:2,hp:70}
  const alternate={targetX:44,targetY:43}
  beginChaseStrike(alternate,f,ship,[passed],[rock],[])
  assert.equal(alternate.focusKind,'rock')
  close(alternate.targetLift,f.rockLift(rock))
  for(const control of [13,33,53,73,93]) {
    f.controlY=control
    v.reset()
    v.update(100,1,ship,false,false,false,0)
    for(const lift of [-7,0,6,10]) {
      const test={...s,startLift:f.lift+.48,targetLift:lift,targetY:23}
      let apex=-Infinity
      for(let i=0;i<=60;i++) {
        const pos=sampleChaseStrike(test,i/60,{})
        assert(v.yAt(pos.y,pos.lift)>12,'a launch from a dive must stay below the HUD')
        apex=Math.max(apex,pos.lift)
      }
      assert(apex>lift && apex>test.startLift)
    }
  }
  f.begin(ship,2,false,true)
  const shared={targetX:44,targetY:43}
  beginChaseStrike(shared,f,ship,[target],[],[])
  close(shared.targetLift,0)
  assert.equal(shared.bank,undefined)
  // Classic pilots can move past a contact. Keep tracking a live target
  // behind them, then freeze its last visible position at the boundary.
  f.begin(ship,3,false)
  const flat={targetX:41,targetY:28}
  const hidden={...target,y:-9}
  beginChaseStrike(flat,f,ship,[hidden,passed],[],[])
  assert.equal(flat.focusId,passed.id)
  const mount=sampleChaseStrike(flat,0,{})
  assert(flat.bank>0 && Math.abs(mount.x-ship.x)<2)
  ship.x=82
  passed.x=58
  trackChaseStrike(flat,f,[passed],[],[])
  assert.deepEqual(sampleChaseStrike(flat,0,{}),mount)
  assert.deepEqual(sampleChaseStrike(flat,1,{}),{x:58,y:85,lift:0})
  passed.y=101
  trackChaseStrike(flat,f,[passed],[],[])
  assert.equal(flat.focusId,undefined)
  close(flat.targetY,85)
  const empty={targetX:44,targetY:30}
  beginChaseStrike(empty,f,ship,[hidden],[],[])
  assert(empty.bank<0)
  close(empty.targetY,30)
}
// Twin ports split about the commander's clamped aim, including at the walls.
for (const [bossAimX,center] of [[8,26],[50,50],[92,74]]) {
  const owner={bossAttackPattern:'twinBeam',bossAimX,radius:22}
  assert(flight.beamPort(owner,center-14)<0 && flight.beamPort(owner,center+14)>0)
}
// A co-op client must show the lane owned by the host, even when it is
// almost parallel to the flight gate.
for(const angle of [undefined,0,1e-7,Math.PI/4,-Math.PI/4,Math.PI*.75]) {
  const gate=view.sharedBeam(36,52,angle)
  const a=angle??Math.PI/2
  close((gate.x-36)*Math.sin(a)-(gate.y-52)*Math.cos(a),0)
  close((gate.x-50)*Math.cos(a)+(gate.y-82)*Math.sin(a),0)
}
const destruction={x:target.x,y:target.y,enemyId:target.id,tier:'fighter',seed:8,vx:0,vy:40}
const last=view.list([target],'enemy')[0]
const wreck=view.wreck(destruction,0)
close(wreck.x,last.x)
close(wreck.y,last.y)
close(wreck.distance,last.distance)
assert(view.wreck(destruction,.5).distance<wreck.distance)
close(view.wreck(destruction,2.3).fade,0)
const guideAt=fps=>{
  const shot=emit()
  for(let i=0;i<fps;i++) flight.guide(shot,target,1/fps)
  return flight.shotLift(shot)
}
close(guideAt(30),guideAt(120))
flight.controlY=53
const capital={...fighter(50,18),isBoss:true}
close(flight.windup(capital,.9),1.14)
assert(flight.inStrike(capital,pilot,pilot.x,pilot.y,8.5,7.5))
flight.controlY=32
assert(!flight.inStrike(capital,pilot,pilot.x,pilot.y,8.5,7.5))
const locked={x:50,y:17,vy:36,vx:0,kind:'boss'}
flight.track(locked,true,pilot,[capital],capital)
close(flight.shotLift(locked,pilot.y),0)
const hulk={x:48,y:40}
const debris=view.list([hulk],'debris')[0]
close(debris.y,view.yAt(40,0))
flight.begin(pilot,2,false)
close(flight.windup(capital,.9),.9)
assert(flight.inStrike(capital,pilot,pilot.x,pilot.y,8.5,7.5))
assert(!flight.inStrike(capital,pilot,pilot.x+12,pilot.y,8.5,7.5))
close(flight.shotLift(hostile),0)
close(flight.lift,0)
const space=new SpaceCamera()
space.setView(844,390,0,0,false,0,0,1,false,true)
space.setView(844,390,.04,0,false,0,0,1,false,true)
assert(space.positionKm[2]>0)
close(space.positionKm[1],0)
space.setView(844,390,.08,0,false)
space.setView(844,390,.12,0,false)
assert(space.positionKm[1]<0)
close(space.positionKm[2],0)
console.log('Verified flight-camera projection, firing convergence, climb avoidance, passing, hangar, co-op, sky travel and classic views.')
// Independent ship attitude, flight-axis integration and device aspect limits.
for (const fps of [30,60,120]) {
  const f=new ChaseFlight(), v=new ChaseView(f)
  const p={...pilot,x:50,y:82}
  f.begin(p,70,true)
  let frame=0
  const step=(dx,dy,lock=false)=>{
    const x=p.x, rail=p.y
    p.x+=dx/fps
    p.y=f.controlY+dy/fps
    f.finishMove(p,rail,1/fps,x)
    v.update(++frame*1000/fps,70,p,false,false,false,0)
    const axis=[v.pitch(),v.yaw(),v.turn,v.climb,v.sight.x,v.sight.y]
    const boss={...fighter(p.x+3,15),isBoss:true,radius:20}
    f.sight(p,lock?[boss]:[],0,0)
    assert.equal(f.target,lock?boss:undefined)
    assert.deepEqual([v.pitch(),v.yaw(),v.turn,v.climb,v.sight.x,v.sight.y],axis)
    const y=v.pilot(p).y
    assert(y>=57 && y<=82,'hull centre must stay in the frame during full-rate dives')
    return y
  }
  step(0,0)
  for(let i=0;i<fps*.5;i++)step(35,-35,i%2===0)
  close(p.x,50+35*(.5-(1-Math.exp(-31*.5))/31))
  close(f.controlY,53-(p.x-50))
  assert(v.turn>.73 && v.climb>.73 && v.pitch()>-Math.PI/2 && v.yaw()<0)
  assert(v.skyY>.08,'climb must lower the horizon and sky together')
  const bank=v.turn
  step(-35,35)
  assert(v.turn>0 && v.turn<=bank+.01,'reversal must not snap to the other side')
  for(let i=0;i<fps*.5;i++)step(-35,35)
  assert(v.turn<-.70 && v.climb<-.70 && v.pitch()<-Math.PI/2 && v.yaw()>0)
  assert(v.skyY<-.045,'dive must bring the horizon up')
  for(let i=0;i<fps;i++)step(0,170)
  close(f.controlY,93)
  for(let i=0;i<fps;i++)step(0,0,i%2===0)
  assert(Math.abs(v.turn)+Math.abs(v.climb)<.001,'ship must return to neutral even during lock changes')
  const hidden={...fighter(p.x,35),isBoss:true,radius:20}
  f.sight(p,[hidden],0,0,()=>1)
  assert.equal(f.target,undefined)
  p.y=f.controlY
  f.finishMove(p,62,1/fps,p.x,true)
  close(p.y,62)
  p.y=f.controlY
  f.finishMove(p,62,1/fps,p.x,false)
  close(p.y,62+18/fps)
  const near=Object.freeze(fighter(50,48))
  const before=v.list([near],'enemy')[0]
  const captured=v.capture({kind:'enemy',body:near,contact:near,at:1})
  assert.equal(v.contacts.get('enemy:'+near.id),captured.body)
  close(captured.body.sizeFactor,before.sizeFactor)
  close(captured.body.x,captured.contact.x)
  close(captured.body.y,captured.contact.y)
  assert.equal(near.y,48)
  const horizontal={x:50,y:93,vx:0,vy:0,radius:3,kind:'beam',life:1,angle:0}
  assert.equal(v.list([horizontal],'incoming').length,1,'beam must survive longitudinal culling')
}
const camera=await run([src('raidView'),src('planetFlightCamera').replace(/^import .*$/gm,'')].join('\n'))
const peak=(x,altitude=0)=>camera.projectChasePeak(x,altitude,2.39,844,390,view,{})
view.distance=0
const distant=peak(4)
view.distance=1
assert(peak(4).scale>distant.scale && peak(4).y>distant.y)
assert(peak(4,.2).y<peak(4).y)
view.distance+=camera.PLANET_FLIGHT_PERIOD/1.42
close(peak(4).scale,view.focal(390)/(4-1.42))
const views=await run([src('flightKeys'),src('mechArtwork'),src('flightView').replace(/^import .*$/gm,'')].join('\n'))
for(const key of ['coreLander','coreLanderBurning','godGundam','godGundamBurning','spiegel']) {
  assert.equal(views.supportsChase(key),true)
  for(const mode of ['vertical','landscape','chase'])
    assert.equal(views.resolveFlightView(mode,views.supportsChase(key)),mode)
}
assert.equal(views.resolveFlightView('chase',views.supportsChase('spriteOnly')),'landscape')
for(const key of ['fast','rocket','mesiah'])
  assert.equal(views.resolveFlightView('chase',views.supportsChase(key)),'chase')
console.log('Verified independent lock, smooth reversals, rift pull, 3D terrain projection and articulated mech cameras.')
