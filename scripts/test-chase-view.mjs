import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const src = name => readFileSync(new URL('../src/components/games/raid/'+name+'.ts',import.meta.url),'utf8')
const run = async code => import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(code, {
  compilerOptions: { module:ts.ModuleKind.ESNext, target:ts.ScriptTarget.ES2022 },
}).outputText).toString('base64'))
const { ChaseView, ChaseFlight, CHASE_FOV, chasePilotScale, SpaceCamera } = await run(
  [src('raidView'),src('spaceWorld').replace(/^import .*$/m,''),src('chaseFlight'),src('chaseView')].join('\n'))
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

pilot.x=50
const flight=new ChaseFlight(),view=new ChaseView(flight)
flight.begin(pilot,2,true)
const at=(t,x,y,paused=false,reduced=false,shared=false,launch,approach)=>{
  pilot.x=x
  flight.controlY=y
  view.update(t,2,pilot,paused,reduced,shared,1,launch,approach)
}
at(0,50,53)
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
at(180,50,53,false,false,false,undefined,0)
assert(view.deck<0)
at(200,50,53,false,false,false,undefined,1)
close(view.deck,0)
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
// A horizontal beam is dodgeable by climbing. Its warning uses the same
// transform as the damaging line at every screen aspect.
for (const [w,h] of [[844,390],[1024,768],[1920,1080]]) {
  view.reset()
  flight.controlY=53
  view.update(1,2,pilot,false,false,false,0,undefined,undefined,w/h)
  const beam={x:50,y:53,radius:3,kind:'beam',life:1,angle:0,vx:0,vy:0}
  const [line]=view.list([beam],'incoming')
  close(line.y,view.pilot(pilot).y)
  let ox,oy,sx,sy
  view.beamWarning({translate:(x,y)=>{ox=x;oy=y},scale:(x,y)=>{sx=x;sy=y}},w,h)
  close(ox+w*.5*sx,line.x*w/100)
  close(oy+w*.53*sy,line.y*h/100)
  const diagonal=view.beam(50,53,Math.PI/4,3)
  close(Math.tan(diagonal.angle),sy/sx)
  flight.controlY=32
  assert(view.pilot(pilot).y<line.y-10)
  assert.equal(beam.y,53)
  const ion=view.ion({x:pilot.x,width:2})
  close(ion.x,view.pilot(pilot).x)
  const nuke=view.nuke({startX:pilot.x,startY:pilot.y,targetX:50,targetY:20})
  close(nuke.startY,view.pilot(pilot).y)
  assert(nuke.targetY<nuke.startY)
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
flight.begin(pilot,2,false)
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
