import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const src = name => readFileSync(new URL('../src/components/games/raid/'+name+'.ts',import.meta.url),'utf8')
const run = async code => import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(code, {
  compilerOptions: { module:ts.ModuleKind.ESNext, target:ts.ScriptTarget.ES2022 },
}).outputText).toString('base64'))
const { ChaseView, raidCameraFocal, RAID_CAMERA_FOV, chasePilotScale } = await run(src('raidView')+'\n'+src('chaseView'))
const close = (actual,expected) => assert.ok(Math.abs(actual-expected)<1e-6,actual+' vs '+expected)
for (const [w,h] of [[844,390],[1024,768],[1920,1080],[2460,1080]]) {
  const view = new ChaseView()
  const camera = new PerspectiveCamera(RAID_CAMERA_FOV,w/h,1,20000)
  const f = raidCameraFocal(h)
  for (const x of [4,50,96]) for (const y of [13,60,82,93]) {
    const pilot = Object.freeze({x,y})
    view.reset()
    view.update(123,1,pilot,false,false,false,0)
    const cx=view.eyeX(w),cy=view.eyeY(h)
    camera.position.set(cx,h-cy,f)
    camera.setViewOffset(w,h,w/2-cx,h/2-cy,w,h)
    camera.updateMatrixWorld()
    for (const [sx,sy] of [[50,22],[x,y],[12,74],[86,95]]) {
      const ratio=view.range(sy)
      const pos=new Vector3(cx+(sx*w/100-cx)*ratio, h-cy+(cy-sy*h/100)*ratio,-(ratio-1)*f).project(camera)
      close((pos.x+1)*50,sx)
      close((1-pos.y)*50,sy)
    }
    assert(view.pitch(y/100)<-1 && view.pitch(y/100)>-Math.PI/2)
    assert(view.range(5)>view.range(28) && view.range(28)>=view.range(92))
    assert(chasePilotScale(w,h)>1)
    assert(view.fighterScale(5)<view.fighterScale(50))
    close(view.fighterScale(96),view.fighterSize)
  }
}
const view = new ChaseView()
const at = (t,x,y,paused=false,reduced=false,shared=false,launch,approach) =>
  view.update(t,1,{x,y},paused,reduced,shared,1,launch,approach)
close(view.fighterField(),0)
assert(view.fighterField(1)>0 && view.fighterField(0,.25)>0)
close(view.fighterField(1,.18),1)
at(0,50,82)
at(16,51,81)
assert(view.turn>0 && view.climb>0)
const frozen=[view.pan, view.tilt, view.distance]
at(64,51,81,true)
assert.deepEqual([view.pan,view.tilt,view.distance],frozen)
at(90,75,33,false,true)
assert.equal(view.turn,0)
assert.equal(view.climb,0)
close(view.distance,frozen[2])
at(110,50,82,false,false,false,0)
close(view.deck,0)
at(140,50,82,false,false,false,.5)
assert(view.deck>0 && view.deck<9.6)
at(160,50,82,false,false,false,1)
assert.equal(view.deck,undefined)
close(view.launchY(),82)
at(180,50,82,false,false,false,undefined,0)
assert(view.deck<0)
at(200,50,82,false,false,false,undefined,1)
close(view.deck,0)
at(220,5,13,false,false,true)
close(view.pan,0)
at(250,95,90,false,false,true)
close(view.pan,0)
console.log('Verified chase projection, controls, steady horizon, approach, launch, co-op and reduced motion.')
